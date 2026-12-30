#!/usr/bin/env node

/**
 * Keyboard layout snapshot sync (Issue #620, Issue #719).
 *
 * This is the ONLY outbound step for `/keyboard`. It is deliberately
 * outside the Worker: the page imports the committed snapshot, parses
 * it at module load and never calls a third party at request time.
 *
 * Allowlist
 * ---------
 * Exactly two public repos and five paths are reachable:
 *
 *   rebuildup/key-map-kanata   win/kanata-jis.kbd            (pc-setup pin)
 *                              mac/kanata-us.kbd            (pc-setup pin)
 *   rebuildup/pc-setup         platforms/macos/kanata/install.sh
 *                              platforms/windows-11/keyboard/installKanata.ps1
 *                              platforms/macos/keyboard/onishi.json
 *
 * No environment variable can widen that set. No token is read: the
 * GitHub API is called unauthenticated, which is enough for two
 * repos at a daily-or-slower cadence. `redirect: 'error'` keeps
 * a redirect from moving the request outside the allowlist.
 *
 * Parse before write
 * ------------------
 * Every fetched byte is parsed in memory first. A Kanata file must
 * parse and must still produce the key count the diagram geometry
 * expects (72 macOS / 76 Windows); the hidutil JSON must pass the
 * bounded mapping parser; each installer must declare one ref and
 * its allowlisted configuration URL. If any check fails,
 * nothing is written and the process exits non-zero.
 *
 * "Latest" and "adopted"
 * ----------------------
 * Both Kanata files are fetched at the refs pinned by their installers.
 * The installers and hidutil mapping come from the same pc-setup commit.
 *
 * Failure vocabulary (Issue #719)
 * -------------------------------
 * A failed sync has to say WHICH kind of failure it was, because the
 * two demand different responses and neither may be reported as "the
 * upstream is unchanged":
 *
 *   - `unavailable` — a SOURCE STATE. The upstream no longer serves
 *     the allowlisted content (404, a repo that is gone, an
 *     installer that no longer declares the adopted `config_ref`).
 *     The committed snapshot stays exactly as it was; nothing is
 *     written, so its `syncedAt` does not advance and the page ages
 *     into its own explicit `stale` state.
 *   - `error` — a TRANSPORT or VALIDATION failure (timeout, 5xx,
 *     rate limit, a body that no longer parses, a key count that no
 *     longer matches the geometry). Nothing is written either.
 *
 * Neither state is ever reported as `unchanged`, and neither advances
 * the committed snapshot's freshness clock, so a failed run can never
 * make an old snapshot read as current.
 *
 * Output is status-only: counts, source ids and reason codes. The
 * fetched text is never printed.
 *
 * Test seam (Issue #719)
 * ----------------------
 * `syncKeyboardLayout()` takes its `fetch` implementation, its
 * snapshot root and its clock as arguments, so the whole path
 * (upstream input → snapshot diff → publish plan) can be driven by a
 * fixture without opening a socket. The CLI below is the same
 * function with the repo's own paths and the system clock.
 */

import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SOURCE_RULES, rawUrl, validateManifest } from '../../src/keyboard/load.ts';
import { parseKanata } from '../../src/keyboard/parse/kanata.ts';
import { parseOnishiJson } from '../../src/keyboard/parse/onishi.ts';
import { KEYBOARD_STALE_AFTER_DAYS } from '../../src/keyboard/types.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../');
const DEFAULT_SOURCES_ROOT = join(root, 'src/keyboard/sources');

export const SOURCES = Object.freeze({
	macKanata: {
		id: 'mac-kanata',
		...SOURCE_RULES['mac-kanata'],
		localPath: 'key-map-kanata/mac/kanata-us.kbd',
	},
	winKanata: {
		id: 'win-kanata',
		...SOURCE_RULES['win-kanata'],
		localPath: 'key-map-kanata/win/kanata-jis.kbd',
	},
	onishiJson: {
		id: 'onishi-json',
		...SOURCE_RULES['onishi-json'],
		localPath: 'pc-setup/platforms/macos/keyboard/onishi.json',
	},
	installer: {
		id: 'pc-setup-install',
		...SOURCE_RULES['pc-setup-install'],
		localPath: null,
	},
	winInstaller: {
		id: 'pc-setup-win-install',
		...SOURCE_RULES['pc-setup-win-install'],
		localPath: null,
	},
});

const MAX_SOURCE_BYTES = 64 * 1024;
const MAX_INSTALLER_BYTES = 128 * 1024;
const API_ROOT = 'https://api.github.com';
const USER_AGENT = 'my-web-2026-keyboard-sync';

/** The two outcomes a successful run can have. */
export const SYNC_OUTCOMES = Object.freeze({
	UPDATED: 'updated',
	UNCHANGED: 'unchanged',
});

/** The two kinds of failure, kept distinguishable (Issue #719). */
export const FAILURE_KINDS = Object.freeze({
	UNAVAILABLE: 'unavailable',
	ERROR: 'error',
});

/** A SOURCE STATE that makes the upstream content unusable. */
export class KeyboardSourceUnavailable extends Error {
	constructor(code) {
		super(code);
		this.name = 'KeyboardSourceUnavailable';
		this.code = code;
		this.kind = FAILURE_KINDS.UNAVAILABLE;
	}
}

/** A TRANSPORT or VALIDATION failure. Nothing is written either. */
export class KeyboardSyncError extends Error {
	constructor(code) {
		super(code);
		this.name = 'KeyboardSyncError';
		this.code = code;
		this.kind = FAILURE_KINDS.ERROR;
	}
}

function assert(condition, code) {
	if (!condition) throw new KeyboardSyncError(code);
}

async function fetchBytes(fetchImpl, url, limit, code) {
	let response;
	try {
		response = await fetchImpl(url, {
			headers: {
				accept: 'application/octet-stream',
				'user-agent': USER_AGENT,
			},
			redirect: 'error',
			signal: AbortSignal.timeout(20_000),
		});
	} catch {
		throw new KeyboardSyncError(`${code}-unreachable`);
	}
	// A 404 is a SOURCE STATE: the allowlisted path is no longer
	// served. 401 / 403 / 429 are an authentication or rate-limit
	// boundary and stay transport failures, so a transient 403 can
	// never publish "the upstream is gone".
	if (response.status === 404) throw new KeyboardSourceUnavailable(`${code}-not-found`);
	assert(response.status === 200, `${code}-status`);
	const declared = Number(response.headers.get('content-length') ?? '0');
	if (Number.isFinite(declared) && declared > limit)
		throw new KeyboardSyncError(`${code}-too-large`);
	const bytes = Buffer.from(await response.arrayBuffer());
	if (bytes.byteLength > limit) throw new KeyboardSyncError(`${code}-too-large`);
	return bytes;
}

async function latestCommit(fetchImpl, repo) {
	let response;
	try {
		response = await fetchImpl(`${API_ROOT}/repos/${repo}/commits?per_page=1`, {
			headers: {
				accept: 'application/vnd.github+json',
				'x-github-api-version': '2022-11-28',
				'user-agent': USER_AGENT,
			},
			redirect: 'error',
			signal: AbortSignal.timeout(20_000),
		});
	} catch {
		throw new KeyboardSyncError('github-api-unreachable');
	}
	if (response.status === 404) throw new KeyboardSourceUnavailable('github-api-not-found');
	if (response.status !== 200) {
		const limited =
			response.status === 429 ||
			(response.status === 403 && response.headers.get('x-ratelimit-remaining') === '0');
		throw new KeyboardSyncError(
			`github-api-status-${response.status}${limited ? '-rate-limited' : ''}`,
		);
	}
	let payload;
	try {
		payload = await response.json();
	} catch {
		throw new KeyboardSyncError('github-api-invalid-json');
	}
	const sha = Array.isArray(payload) ? payload[0]?.sha : undefined;
	assert(typeof sha === 'string' && /^[0-9a-f]{40}$/.test(sha), 'github-api-invalid-sha');
	return sha;
}

function sha256(bytes) {
	return createHash('sha256').update(bytes).digest('hex');
}

function installerValue(lines, assignment, literal) {
	const matches = lines.filter((line) => assignment.test(line));
	return matches.length === 1 ? matches[0].match(literal)?.[1] : undefined;
}

function parseInstaller(bytes, platform) {
	const lines = bytes.toString('utf8').split(/\r?\n/);
	const windows = platform === 'windows';
	const source = windows ? SOURCES.winKanata : SOURCES.macKanata;
	const code = windows ? 'win-installer' : 'installer';
	const ref = installerValue(
		lines,
		windows
			? /(?:^|[;{])\s*\$configRef\b/i
			: /(?:^|[;{])\s*(?:(?:local|export|readonly)\s+)?config_ref\s*\+?=/,
		windows ? /^\s*\$configRef\s*=\s*'([^']+)'\s*$/i : /^\s*config_ref="([^"]+)"\s*$/,
	);
	if (ref === undefined || !/^[0-9a-f]{40}$/.test(ref)) {
		throw new KeyboardSourceUnavailable(`${code}-missing-config-ref`);
	}
	const url = installerValue(
		lines,
		windows
			? /(?:^|[;{])\s*\$configUrl\b/i
			: /(?:^|[;{])\s*(?:(?:local|export|readonly)\s+)?config_url\s*\+?=/,
		windows ? /^\s*\$configUrl\s*=\s*"([^"]+)"\s*$/i : /^\s*config_url="([^"]+)"\s*$/,
	);
	if (
		url !== rawUrl(source, windows ? '$configRef' : '$config_ref') &&
		url !== rawUrl(source, ref)
	) {
		throw new KeyboardSourceUnavailable(`${code}-config-url-mismatch`);
	}
	return ref;
}

function validateKanata(bytes, platform, expectedKeys) {
	let parsed;
	try {
		parsed = parseKanata(bytes.toString('utf8'));
	} catch {
		throw new KeyboardSyncError(`${platform}-kanata-parse-failed`);
	}
	assert(parsed.defsrc.length === expectedKeys, `${platform}-kanata-key-count`);
	return parsed;
}

async function readPreviousManifest(sourcesRoot) {
	try {
		return JSON.parse(await readFile(join(sourcesRoot, 'manifest.json'), 'utf8'));
	} catch {
		return null;
	}
}

function previousSource(previous, id) {
	return Array.isArray(previous?.sources)
		? previous.sources.find((source) => source?.id === id)
		: undefined;
}

function recordFor(source, ref, bytes, previous, now) {
	const digest = sha256(bytes);
	const before = previousSource(previous, source.id);
	const unchanged = before?.ref === ref && before?.sha256 === digest;
	return {
		id: source.id,
		'repository': source['repository'],
		ref,
		path: source.path,
		role: source.role,
		url: rawUrl(source, ref),
		sha256: digest,
		bytes: bytes.byteLength,
		fetchedAt: unchanged && Number.isFinite(Date.parse(before.fetchedAt)) ? before.fetchedAt : now,
		...(source.platform ? { platform: source.platform } : {}),
		...(source.usedFor ? { usedFor: source.usedFor } : {}),
	};
}

async function writeAtomic(path, bytes) {
	await mkdir(dirname(path), { recursive: true });
	const tmp = `${path}.tmp-${process.pid}`;
	await writeFile(tmp, bytes);
	await rename(tmp, path);
}

async function bytesDiffer(path, expected) {
	try {
		return !(await readFile(path)).equals(expected);
	} catch {
		return true;
	}
}

/**
 * How old a committed snapshot is, in the page's own vocabulary.
 *
 * The rule is the one `src/keyboard/load.ts` applies: a snapshot older
 * than `KEYBOARD_STALE_AFTER_DAYS` renders as `stale`. The sync
 * reports the same value so an operator can see, without opening the
 * page, whether the committed bytes are still presented as current.
 */
export function freshnessOf(syncedAt, now) {
	const then = Date.parse(syncedAt);
	const at = now instanceof Date ? now.getTime() : Date.parse(now);
	if (!Number.isFinite(then) || !Number.isFinite(at)) {
		return { freshness: 'unknown', ageDays: null };
	}
	const ageDays = Math.max(0, Math.floor((at - then) / (24 * 60 * 60 * 1_000)));
	return { freshness: ageDays > KEYBOARD_STALE_AFTER_DAYS ? 'stale' : 'fresh', ageDays };
}

/**
 * Refresh the committed snapshot from the allowlisted upstream.
 *
 * The function is the whole sync: fetch → parse → diff → write. The
 * arguments are the only seams, so a fixture can drive the real path
 * without a socket and without touching the repo's own snapshot.
 *
 * @param {{fetchImpl?: Function, sourcesRoot?: string, now?: Date, dryRun?: boolean}} options
 * @returns {Promise<{
 *   outcome: 'updated' | 'unchanged',
 *   written: boolean,
 *   changedFiles: string[],
 *   manifest: object,
 *   freshness: 'fresh' | 'stale' | 'unknown',
 *   ageDays: number | null,
 * }>}
 * @throws {KeyboardSourceUnavailable} when the upstream no longer serves the content
 * @throws {KeyboardSyncError} when the transport or a validation fails
 */
export async function syncKeyboardLayout({
	fetchImpl = globalThis.fetch,
	sourcesRoot = DEFAULT_SOURCES_ROOT,
	now = new Date(),
	dryRun = false,
} = {}) {
	if (typeof fetchImpl !== 'function') {
		throw new KeyboardSyncError('no-fetch-implementation');
	}
	const nowIso = new Date(now).toISOString();

	const pcSetupRef = await latestCommit(fetchImpl, SOURCES.installer['repository']);
	const [installerBytes, winInstallerBytes] = await Promise.all([
		fetchBytes(fetchImpl, rawUrl(SOURCES.installer, pcSetupRef), MAX_INSTALLER_BYTES, 'installer'),
		fetchBytes(
			fetchImpl,
			rawUrl(SOURCES.winInstaller, pcSetupRef),
			MAX_INSTALLER_BYTES,
			'win-installer',
		),
	]);
	const adoptedRef = parseInstaller(installerBytes, 'macos');
	const winRef = parseInstaller(winInstallerBytes, 'windows');
	const [macBytes, winBytes, onishiBytes] = await Promise.all([
		fetchBytes(fetchImpl, rawUrl(SOURCES.macKanata, adoptedRef), MAX_SOURCE_BYTES, 'mac-kanata'),
		fetchBytes(fetchImpl, rawUrl(SOURCES.winKanata, winRef), MAX_SOURCE_BYTES, 'win-kanata'),
		fetchBytes(fetchImpl, rawUrl(SOURCES.onishiJson, pcSetupRef), MAX_SOURCE_BYTES, 'onishi-json'),
	]);

	validateKanata(macBytes, 'macos', 72);
	validateKanata(winBytes, 'windows', 76);
	try {
		parseOnishiJson(onishiBytes.toString('utf8'));
	} catch {
		throw new KeyboardSyncError('onishi-json-parse-failed');
	}

	const previous = await readPreviousManifest(sourcesRoot);
	const sources = [
		recordFor(SOURCES.macKanata, adoptedRef, macBytes, previous, nowIso),
		recordFor(SOURCES.winKanata, winRef, winBytes, previous, nowIso),
		recordFor(SOURCES.onishiJson, pcSetupRef, onishiBytes, previous, nowIso),
		recordFor(SOURCES.installer, pcSetupRef, installerBytes, previous, nowIso),
		recordFor(SOURCES.winInstaller, pcSetupRef, winInstallerBytes, previous, nowIso),
	];

	const manifest = {
		schemaVersion: 2,
		syncedAt: Number.isFinite(Date.parse(previous?.syncedAt)) ? previous.syncedAt : nowIso,
		sources,
		adoptions: [
			{
				sourceId: SOURCES.macKanata.id,
				declaredBySourceId: SOURCES.installer.id,
				declaredRef: adoptedRef,
				note: 'macOS の設定は pc-setup が指定した版です。',
			},
			{
				sourceId: SOURCES.winKanata.id,
				declaredBySourceId: SOURCES.winInstaller.id,
				declaredRef: winRef,
				note: 'Windows の設定は pc-setup が指定した版です。',
			},
		],
	};
	assert(validateManifest(manifest).ok, 'manifest-invalid');
	const manifestChanged = JSON.stringify(previous) !== JSON.stringify(manifest);

	// Only the files whose BYTES differ are rewritten. A source whose
	// content is unchanged keeps its file, so the diff a reviewer sees
	// names exactly what changed upstream.
	const changedFiles = [];
	const macDiffers = await bytesDiffer(join(sourcesRoot, SOURCES.macKanata.localPath), macBytes);
	const winDiffers = await bytesDiffer(join(sourcesRoot, SOURCES.winKanata.localPath), winBytes);
	const onishiDiffers = await bytesDiffer(
		join(sourcesRoot, SOURCES.onishiJson.localPath),
		onishiBytes,
	);
	if (macDiffers) changedFiles.push(SOURCES.macKanata.localPath);
	if (winDiffers) changedFiles.push(SOURCES.winKanata.localPath);
	if (onishiDiffers) changedFiles.push(SOURCES.onishiJson.localPath);
	if (manifestChanged) changedFiles.push('manifest.json');

	if (changedFiles.length === 0) {
		const { freshness, ageDays } = freshnessOf(previous?.syncedAt ?? nowIso, now);
		return {
			outcome: SYNC_OUTCOMES.UNCHANGED,
			written: false,
			changedFiles: [],
			manifest: previous,
			freshness,
			ageDays,
		};
	}

	const effective = { ...manifest, syncedAt: nowIso };
	if (dryRun) {
		const { freshness, ageDays } = freshnessOf(nowIso, now);
		return {
			outcome: SYNC_OUTCOMES.UPDATED,
			written: false,
			changedFiles,
			manifest: effective,
			freshness,
			ageDays,
		};
	}

	// Only the files whose bytes actually differ are rewritten, so a
	// refresh never touches a file the upstream did not change.
	if (macDiffers) {
		await writeAtomic(join(sourcesRoot, SOURCES.macKanata.localPath), macBytes);
	}
	if (winDiffers) {
		await writeAtomic(join(sourcesRoot, SOURCES.winKanata.localPath), winBytes);
	}
	if (onishiDiffers) {
		await writeAtomic(join(sourcesRoot, SOURCES.onishiJson.localPath), onishiBytes);
	}
	await writeAtomic(
		join(sourcesRoot, 'manifest.json'),
		Buffer.from(`${JSON.stringify(effective, null, 2)}\n`),
	);
	return {
		outcome: SYNC_OUTCOMES.UPDATED,
		written: true,
		changedFiles,
		manifest: effective,
		freshness: 'fresh',
		ageDays: 0,
	};
}

/**
 * Validate the COMMITTED snapshot offline (no network, no clock).
 *
 * This is the `keyboard:check` gate: it proves that the bytes the
 * page renders still match the provenance the manifest records, that
 * each recorded adoption ref is the one its source is fetched at,
 * and that the three saved sources still parse through the bounded
 * parsers the page uses.
 *
 * @param {{sourcesRoot?: string}} options
 * @returns {Promise<{ok: boolean, codes: string[], sources: number}>}
 */
export async function checkCommittedSnapshot({ sourcesRoot = DEFAULT_SOURCES_ROOT } = {}) {
	const codes = [];
	const manifest = await readPreviousManifest(sourcesRoot);
	if (manifest === null) {
		return { ok: false, codes: ['manifest-missing'], sources: 0 };
	}
	const validation = validateManifest(manifest);
	if (!validation.ok) {
		return {
			ok: false,
			codes: validation.codes,
			sources: Array.isArray(manifest.sources) ? manifest.sources.length : 0,
		};
	}
	const byId = new Map(manifest.sources.map((source) => [source.id, source]));

	for (const source of Object.values(SOURCES)) {
		if (source.localPath === null) continue;
		const record = byId.get(source.id);
		let bytes;
		try {
			bytes = await readFile(join(sourcesRoot, source.localPath));
		} catch {
			codes.push(`file-missing:${source.id}`);
			continue;
		}
		if (sha256(bytes) !== record.sha256) codes.push(`digest-mismatch:${source.id}`);
		if (bytes.byteLength !== record.bytes) codes.push(`bytes-mismatch:${source.id}`);
	}

	for (const [platform, source, expectedKeys] of [
		['macos', SOURCES.macKanata, 72],
		['windows', SOURCES.winKanata, 76],
	]) {
		try {
			const bytes = await readFile(join(sourcesRoot, source.localPath));
			const parsed = parseKanata(bytes.toString('utf8'));
			if (parsed.defsrc.length !== expectedKeys) codes.push(`key-count:${platform}`);
		} catch {
			codes.push(`parse-failed:${platform}`);
		}
	}
	try {
		const bytes = await readFile(join(sourcesRoot, SOURCES.onishiJson.localPath));
		parseOnishiJson(bytes.toString('utf8'));
	} catch {
		codes.push('parse-failed:onishi-json');
	}

	return { ok: codes.length === 0, codes, sources: manifest.sources?.length ?? 0 };
}

function describe(result) {
	const files = result.changedFiles.length;
	const sources = files - (result.changedFiles.includes('manifest.json') ? 1 : 0);
	return `${sources} source file(s), ${result.changedFiles.includes('manifest.json') ? 1 : 0} manifest`;
}

async function main(argv) {
	if (argv.includes('--check')) {
		const result = await checkCommittedSnapshot();
		if (!result.ok) {
			process.stderr.write(`keyboard-check: failed (${result.codes.join(', ')})\n`);
			return 1;
		}
		process.stdout.write(`keyboard-check: ok (${result.sources} sources verified)\n`);
		return 0;
	}

	const dryRun = argv.includes('--dry-run');
	try {
		const result = await syncKeyboardLayout({ dryRun });
		if (result.outcome === SYNC_OUTCOMES.UNCHANGED) {
			process.stdout.write(
				`keyboard-sync: unchanged (${result.manifest.sources.length} sources checked)\n`,
			);
			return 0;
		}
		if (dryRun) {
			process.stdout.write(
				`keyboard-sync: would update (dry run, nothing written; ${describe(result)})\n`,
			);
			return 0;
		}
		process.stdout.write(`keyboard-sync: updated (${describe(result)})\n`);
		return 0;
	} catch (error) {
		const kind = error?.kind === FAILURE_KINDS.UNAVAILABLE ? 'unavailable' : 'failed';
		const code = error?.code ?? 'unexpected';
		process.stderr.write(`keyboard-sync: ${kind} (${code})\n`);
		if (process.env.KEYBOARD_SYNC_DEBUG === '1' && error instanceof Error) {
			process.stderr.write(`${error.stack ?? error.message}\n`);
		}
		return 1;
	}
}

const invokedDirectly =
	process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (invokedDirectly) {
	process.exitCode = await main(process.argv.slice(2));
}

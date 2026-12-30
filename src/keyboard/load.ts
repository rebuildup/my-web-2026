/**
 * Page-level safe-state resolver for `/keyboard`.
 *
 * The page is a read of COMMITTED sources, so "fetch failure" is not
 * a request-time concern here. The two states it must still make
 * impossible are:
 *
 *   1. presenting a manifest whose provenance does not add up
 *      (wrong repository, a branch instead of a commit, a URL that
 *      does not match the recorded ref), and
 *   2. presenting old bytes as current.
 *
 * State 1 returns `unavailable`; state 2 returns `ready` with
 * `freshness: 'stale'`, because the last known good diagram is more
 * useful than an empty page as long as its age is stated.
 *
 * Manifest validation is a closed allowlist, not a shape check: the
 * five source ids, their repositories, paths and roles are fixed
 * here. A new source is a code change, which is the point.
 */

import { type KeyboardSourceBundle, buildKeyboardCatalog } from './catalog.ts';
import {
	KEYBOARD_STALE_AFTER_DAYS,
	type KeyboardPageData,
	type KeyboardSourceRecord,
} from './types.ts';

interface SourceRule {
	readonly 'repository': string;
	readonly path: string;
	readonly role: KeyboardSourceRecord['role'];
	readonly platform?: KeyboardSourceRecord['platform'];
	readonly usedFor?: KeyboardSourceRecord['usedFor'];
}

export const SOURCE_RULES = {
	'mac-kanata': {
		'repository': 'rebuildup/key-map-kanata',
		path: 'mac/kanata-us.kbd',
		role: 'pc-setup-adopted',
		platform: 'macos',
	},
	'win-kanata': {
		'repository': 'rebuildup/key-map-kanata',
		path: 'win/kanata-jis.kbd',
		role: 'pc-setup-adopted',
		platform: 'windows',
	},
	'onishi-json': {
		'repository': 'rebuildup/pc-setup',
		path: 'platforms/macos/keyboard/onishi.json',
		role: 'repository-latest',
		platform: 'macos',
	},
	'pc-setup-install': {
		'repository': 'rebuildup/pc-setup',
		path: 'platforms/macos/kanata/install.sh',
		role: 'repository-latest',
		usedFor: 'adoption-ref',
	},
	'pc-setup-win-install': {
		'repository': 'rebuildup/pc-setup',
		path: 'platforms/windows-11/keyboard/installKanata.ps1',
		role: 'repository-latest',
		usedFor: 'adoption-ref',
	},
} as const satisfies Readonly<Record<string, SourceRule>>;

const ADOPTION_PAIRS = {
	'mac-kanata': 'pc-setup-install',
	'win-kanata': 'pc-setup-win-install',
} as const;

const FULL_SHA = /^[0-9a-f]{40}$/;
const SHA_256 = /^[0-9a-f]{64}$/;

export function rawUrl(source: Pick<SourceRule, 'repository' | 'path'>, ref: string): string {
	return `https://raw.githubusercontent.com/${source['repository']}/${ref}/${source.path}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseTimestamp(value: unknown): number | null {
	if (typeof value !== 'string') return null;
	const parsed = Date.parse(value);
	return Number.isNaN(parsed) ? null : parsed;
}

export interface ManifestValidation {
	readonly ok: boolean;
	readonly codes: readonly string[];
}

/**
 * Validate the committed manifest against the closed source allowlist.
 *
 * Detail codes are stable identifiers (`source-url`, `adoption-ref`),
 * never manifest content, so a malformed manifest cannot inject text
 * into the page.
 */
export function validateManifest(manifest: unknown): ManifestValidation {
	const codes = new Set<string>();
	if (!isRecord(manifest)) return { ok: false, codes: ['manifest-shape'] };
	if (manifest.schemaVersion !== 2 || Object.hasOwn(manifest, 'adoption'))
		codes.add('schema-version');
	if (parseTimestamp(manifest.syncedAt) === null) codes.add('synced-at');

	const sources = manifest.sources;
	if (!Array.isArray(sources)) {
		codes.add('sources');
		return { ok: false, codes: [...codes] };
	}

	const byId = new Map<string, Record<string, unknown>>();
	for (const source of sources) {
		if (!isRecord(source)) {
			codes.add('source-shape');
			continue;
		}
		const id = source.id;
		if (typeof id !== 'string') {
			codes.add('source-id');
			continue;
		}
		if (!Object.hasOwn(SOURCE_RULES, id)) {
			codes.add('unknown-source');
			continue;
		}
		const rule: SourceRule = SOURCE_RULES[id as keyof typeof SOURCE_RULES];
		if (byId.has(id)) codes.add('duplicate-source');
		byId.set(id, source);

		if (source['repository'] !== rule['repository']) codes.add('source-repository');
		if (source.path !== rule.path) codes.add('source-path');
		if (source.role !== rule.role) codes.add('source-role');
		if (source.platform !== rule.platform) codes.add('source-platform');
		if (source.usedFor !== rule.usedFor) codes.add('source-used-for');
		if (typeof source.ref !== 'string' || !FULL_SHA.test(source.ref)) {
			codes.add('source-ref');
		}
		if (typeof source.sha256 !== 'string' || !SHA_256.test(source.sha256)) {
			codes.add('source-sha256');
		}
		if (
			typeof source.bytes !== 'number' ||
			!Number.isSafeInteger(source.bytes) ||
			source.bytes <= 0 ||
			source.bytes > (rule.usedFor ? 128 : 64) * 1024
		) {
			codes.add('source-bytes');
		}
		if (parseTimestamp(source.fetchedAt) === null) codes.add('source-fetched-at');
		if (source.note !== undefined && typeof source.note !== 'string') codes.add('source-note');

		if (typeof source.ref === 'string' && source.url !== rawUrl(rule, source.ref)) {
			codes.add('source-url');
		}
	}

	for (const id of Object.keys(SOURCE_RULES)) {
		if (!byId.has(id)) codes.add('missing-source');
	}

	const adoptions = manifest.adoptions;
	const seenAdoptions = new Set<string>();
	if (!Array.isArray(adoptions) || adoptions.length !== Object.keys(ADOPTION_PAIRS).length) {
		codes.add('adoption-shape');
	} else {
		for (const adoption of adoptions) {
			if (!isRecord(adoption)) {
				codes.add('adoption-shape');
				continue;
			}
			const { sourceId, declaredBySourceId, declaredRef, note } = adoption;
			if (typeof sourceId !== 'string' || !Object.hasOwn(ADOPTION_PAIRS, sourceId)) {
				codes.add('adoption-source');
				continue;
			}
			if (seenAdoptions.has(sourceId)) codes.add('adoption-source');
			seenAdoptions.add(sourceId);
			const installerId = ADOPTION_PAIRS[sourceId as keyof typeof ADOPTION_PAIRS];
			if (declaredBySourceId !== installerId) codes.add('adoption-declared-by');
			if (typeof declaredRef !== 'string' || declaredRef !== byId.get(sourceId)?.ref) {
				codes.add('adoption-ref');
			}
			if (typeof note !== 'string' || note.trim() === '') codes.add('adoption-note');
		}
	}
	for (const installerId of Object.values(ADOPTION_PAIRS)) {
		if (byId.get(installerId)?.ref !== byId.get('onishi-json')?.ref) {
			codes.add('installer-ref');
		}
	}

	return { ok: codes.size === 0, codes: [...codes].sort() };
}

async function validateSourceBytes(bundle: KeyboardSourceBundle): Promise<string[]> {
	const entries = [
		['mac-kanata', bundle.macKanata],
		['win-kanata', bundle.winKanata],
		['onishi-json', bundle.onishiJson],
	] as const;
	const checks = await Promise.all(
		entries.map(async ([id, text]) => {
			const record = bundle.manifest.sources.find((source) => source.id === id);
			const bytes = new TextEncoder().encode(text);
			if (record?.bytes !== bytes.byteLength) return 'source-bytes-mismatch';
			const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
			const hex = Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
			return hex === record.sha256 ? null : 'source-digest-mismatch';
		}),
	);
	return [...new Set(checks.filter((code) => code !== null))];
}

/**
 * Resolve the page state.
 *
 * `now` is injected so tests (and the route loader) can pin the
 * freshness clock. The caller must not call this during render on
 * both server and client with different clocks: pass the loader's
 * result through, as `/keyboard` does.
 */
export async function loadKeyboardPage(
	bundle: KeyboardSourceBundle,
	now: number,
): Promise<KeyboardPageData> {
	const validation = validateManifest(bundle.manifest);
	const detailCodes = validation.ok ? await validateSourceBytes(bundle) : validation.codes;
	if (detailCodes.length > 0) {
		return {
			status: 'unavailable',
			reason: 'invalid-manifest',
			message:
				'同期マニフェストの来歴を検証できませんでした。ページは古い内容を現在のものとして表示しません。',
			detailCodes,
		};
	}

	const catalog = buildKeyboardCatalog(bundle);
	if (catalog.platforms.length === 0) {
		return {
			status: 'unavailable',
			reason: 'no-sources',
			message: '表示できるキーボード設定がありません。',
			detailCodes: ['no-platforms'],
		};
	}

	const syncedAtMs = parseTimestamp(bundle.manifest.syncedAt) ?? now;
	const ageMs = Math.max(0, now - syncedAtMs);
	const ageDays = Math.floor(ageMs / (24 * 60 * 60 * 1_000));
	const freshness = ageDays > KEYBOARD_STALE_AFTER_DAYS ? 'stale' : 'fresh';

	return {
		status: 'ready',
		catalog,
		manifest: bundle.manifest,
		syncedAt: bundle.manifest.syncedAt,
		ageDays,
		freshness,
		staleAfterDays: KEYBOARD_STALE_AFTER_DAYS,
	};
}

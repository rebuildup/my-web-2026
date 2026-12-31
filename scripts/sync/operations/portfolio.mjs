import { execFileSync } from 'node:child_process';
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	renameSync,
	rmSync,
	writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
	parsePublicationRecords,
	parseSnapshot,
	publicationDigest,
	publishedRecords,
} from '../../../src/portfolio/notion/contract.ts';
import { CANONICAL_PRODUCTION_ORIGIN } from '../../prod/smoke-routes.mjs';
import { contentDigest } from '../portfolio-notion.mjs';
import { acquireSyncLock } from './ops.mjs';

const root = resolve(import.meta.dirname, '../../..');
const scratch = join(root, '.tmp/runs');
const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
const version = json(join(root, 'package.json')).version;
const selection = json(join(root, 'src/i18n/router/publication.json')).projects;
const snapshot = json(join(root, 'src/portfolio/notion/snapshot.json'));
const approved = parseSnapshot(snapshot)?.records.filter((r) => selection.includes(r.slug));
const repo = 'rebuildup/my-web-2026';
let stage = 'setup';

// 09:25 and 21:25 JST are 00:25 and 12:25 UTC. A wake or login
// catches up the latest missed slot, not every missed invocation.
export function scheduledSlot(now) {
	const halfDay = 12 * 3600000;
	const offset = 25 * 60000;
	return new Date(Math.floor((now.getTime() - offset) / halfDay) * halfDay + offset).toISOString();
}

function run(command, args) {
	return execFileSync(command, args, {
		cwd: root,
		encoding: 'utf8',
		stdio: ['ignore', 'pipe', 'pipe'],
		timeout: 300000,
		maxBuffer: 8 * 1024 * 1024,
		env: { ...process.env, INFISICAL_API_URL: 'https://secrets.rebuildup.dev/api' },
	});
}

function scoped(env, ...args) {
	return run('infisical', [
		'run',
		'--log-level=error',
		`--env=${env}`,
		'--',
		process.execPath,
		...args,
	]);
}

function checkRelease() {
	const git = (...args) => run('git', args).trim();
	if (
		git('describe', '--tags', '--exact-match', 'HEAD') !== `v${version}` ||
		git('status', '--porcelain') ||
		git('remote', 'get-url', 'origin').replace(/\.git$/, '') !== `https://github.com/${repo}`
	)
		throw new Error('release');
}

export function ingest(dir, records) {
	const file = join(dir, 'snapshot.json');
	writeFileSync(
		file,
		JSON.stringify({ ...snapshot, records, contentDigest: contentDigest(records) }),
		{ mode: 0o600 },
	);
	try {
		scoped('dev', 'scripts/sync/portfolio-notion.mjs', '--published-only', '--out', file);
	} catch (error) {
		const reason = String(error.stderr).match(
			/sync aborted: (published identity|published media|published cover|unavailable|media ingest)/,
		)?.[1];
		if (reason) stage = reason;
		throw error;
	}
	return json(file).records;
}

// Keep the production environment confined to the D1 driver. Neither
// the Notion process nor the notification command inherits it.
function read() {
	const output = scoped(
		'prod',
		'--input-type=module',
		'-e',
		`
		import {queryRows} from './scripts/d1/driver.mjs';
		const rows=queryRows('SELECT revision,generation,payload,previous_generation,previous_payload FROM portfolio_publication WHERE id = 1',{target:'production'});
		process.stdout.write(JSON.stringify(rows));`,
	);
	const rows = JSON.parse(output);
	if (!Array.isArray(rows) || rows.length > 1) throw new Error('row');
	return rows[0] ?? null;
}

function publish(dir, statement) {
	const file = join(dir, 'publication.json');
	writeFileSync(file, JSON.stringify([statement]), { mode: 0o600, flag: 'wx' });
	scoped(
		'prod',
		'--input-type=module',
		'-e',
		`
		import {executeBatch} from './scripts/d1/driver.mjs';
		executeBatch(process.argv[1],{target:'production'});`,
		file,
	);
}

async function verify(generation) {
	async function get(path) {
		const response = await fetch(`${CANONICAL_PRODUCTION_ORIGIN}${path}`, {
			redirect: 'error',
			cache: 'no-store',
			signal: AbortSignal.timeout(15000),
		});
		if (!response.ok) throw new Error('delivery');
		return response;
	}
	const health = await (await get('/api/v1/health')).json();
	if (health.status !== 'ok' || health.version !== version || health.service !== 'my-web-2026')
		throw new Error('version');
	await Promise.all(
		selection.map(async (slug) => {
			const html = await (await get(`/portfolio/${slug}`)).text();
			const tags = html.match(/<meta\b[^>]*\bname="portfolio-generation"[^>]*>/gi);
			if (tags?.length !== 1 || !tags[0].includes(`content="${generation}"`))
				throw new Error('generation');
		}),
	);
}

async function validated(value, expected) {
	const records = publishedRecords(value, approved);
	if (!records) {
		// Rebase eligibility requires the row's own digest label to
		// still match the payload. A rule-rejected payload whose
		// label lies about its content is corruption, not an old
		// generation — surface it as `digest` so the caller cannot
		// rebase over it. The schema-only parse keeps the digest
		// computable under a rule rejection.
		const parsed = parsePublicationRecords(value);
		if (parsed && expected !== undefined && (await publicationDigest(parsed)) !== expected)
			throw new Error('digest');
		throw new Error('publication');
	}
	const generation = await publicationDigest(records);
	if (expected !== undefined && generation !== expected) throw new Error('digest');
	return { records, generation };
}

/**
 * The generation the reader is expected to serve right now — the
 * same current → previous → bundle fallthrough `readPublication`
 * applies. The pre-publish delivery check must name THIS generation,
 * not `current.generation`: after a rebase the stored current payload
 * may be rejected by this release's rules while a valid previous
 * generation keeps serving, and verifying the bundle baseline instead
 * would stall every slot.
 */
async function servedGeneration(row) {
	for (const [payload, generation] of [
		[row?.payload, row?.generation],
		[row?.previous_payload, row?.previous_generation],
	]) {
		if (!payload || !generation) continue;
		try {
			await validated(JSON.parse(payload), generation);
			return generation;
		} catch {
			// Not servable — the reader falls through identically.
		}
	}
	return (await validated(approved)).generation;
}

export async function refresh({ read, ingest, publish, verify, rollback = false }) {
	stage = 'policy';
	if (
		!approved ||
		approved.length !== selection.length ||
		new Set(approved.map((r) => r.pageId)).size !== selection.length ||
		new Set(approved.map((r) => r.slug)).size !== selection.length
	)
		throw new Error('selection');
	stage = 'read';
	const row = await read();
	const revision = row?.revision ?? 0;
	if (row && (!Number.isSafeInteger(revision) || revision < 1 || !row.generation))
		throw new Error('revision');
	let current;
	let rebased = false;
	if (rollback) {
		// Rollback restores `previous_*`; the current row is only
		// carried forward verbatim as the next rollback target, so its
		// payload is never parsed or digest-checked — a corrupt
		// current generation must not block the restore it exists to
		// fix.
		current = { records: null, generation: row?.generation };
	} else {
		// A stored generation written under an older deployment's
		// approved set fails `publishedRecords` against this bundle
		// after a code release. That is a rebase, not corruption: the
		// baseline becomes the bundle itself and the stale row is
		// replaced by the next verified generation. Any other
		// validation failure still stops.
		try {
			current = await validated(row ? JSON.parse(row.payload) : approved, row?.generation);
		} catch (error) {
			if (!row || error?.message !== 'publication') throw error;
			rebased = true;
			current = await validated(approved);
		}
	}
	stage = 'delivery';
	// Rollback exists for the case where delivery does not serve the
	// recorded generation, so the pre-publish delivery check would make
	// the documented recovery unreachable. The D1 payload is still
	// digest-validated, the write stays CAS-fenced, and the restored
	// generation is verified after the commit.
	if (!rollback) await verify(await servedGeneration(row));
	stage = rollback ? 'rollback' : 'ingest';
	if (rollback && !row?.previous_generation) throw new Error('no previous generation');
	const value = rollback ? JSON.parse(row.previous_payload) : await ingest(current.records);
	stage = 'policy';
	const next = await validated(value, rollback ? row.previous_generation : undefined);
	if (
		!rollback &&
		next.records.some(
			(record, i) => Date.parse(record.editedAt) < Date.parse(current.records[i].editedAt),
		)
	)
		throw new Error('stale');
	// A rebased row still holds the stale generation, so "unchanged"
	// against the bundle baseline must still be written once to heal it.
	if (!rebased && next.generation === current.generation)
		return { result: 'unchanged', revision, generation: current.generation };
	if (!publish) return { result: 'change detected', revision, generation: next.generation };
	stage = 'publication';
	// The revision fences stale writers even across A -> B -> A. The first
	// publication retains the approved bundle as its rollback target. The
	// generation fence names the STORED label (`row.generation`), which
	// equals `current.generation` on a normal path and differs only on a
	// rebase — fencing on the baseline digest there would match nothing.
	const params = [next.generation, JSON.stringify(next.records), new Date().toISOString()];
	await publish(
		row
			? rebased
				? {
						// The stored generation predates this deployment's
						// approved set, so it must not become the rollback
						// target: `previous_*` is seeded with the bundle
						// baseline this release approves. The fence still
						// names the stored label plus revision.
						sql: `UPDATE portfolio_publication SET previous_generation=?,previous_payload=?,
			generation=?,payload=?,published_at=?,revision=revision+1 WHERE id=1 AND revision=? AND generation=?`,
						params: [
							current.generation,
							JSON.stringify(current.records),
							...params,
							revision,
							row.generation,
						],
					}
				: {
						sql: `UPDATE portfolio_publication SET previous_generation=generation,previous_payload=payload,
			generation=?,payload=?,published_at=?,revision=revision+1 WHERE id=1 AND revision=? AND generation=?`,
						params: [...params, revision, row.generation],
					}
			: {
					sql: `INSERT INTO portfolio_publication(id,revision,generation,payload,published_at,previous_generation,previous_payload)
			VALUES(1,1,?,?,?,?,?) ON CONFLICT(id) DO NOTHING`,
					params: [...params, current.generation, JSON.stringify(current.records)],
				},
	);
	stage = 'readback';
	const live = await read();
	if (
		live?.revision !== revision + 1 ||
		live.generation !== next.generation ||
		live.previous_generation !== current.generation
	)
		throw new Error('conflict');
	await validated(JSON.parse(live.payload), next.generation);
	stage = 'delivery';
	await verify(next.generation);
	return {
		result: rollback ? 'restored' : 'published',
		revision: live.revision,
		generation: next.generation,
		...(rebased ? { rebased: true } : {}),
	};
}

function statusEntry(path) {
	try {
		const value = json(path);
		if (
			!value ||
			typeof value.slot !== 'string' ||
			!Number.isFinite(Date.parse(value.slot)) ||
			scheduledSlot(new Date(value.slot)) !== value.slot ||
			!Number.isFinite(Date.parse(value.checkedAt)) ||
			typeof value.generation !== 'string' ||
			!value.generation ||
			!Number.isSafeInteger(value.revision) ||
			value.revision < 0 ||
			!['published', 'restored', 'unchanged'].includes(value.result)
		)
			return null;
		return value;
	} catch {
		return null;
	}
}

/**
 * Read-only operator view of the last scheduled run. Never writes and
 * never touches the network: stale means no status at all, a check older
 * than one full slot (even inside the current grace window), or the
 * current slot unverified after its 30 minute grace.
 */
export function publicationStatus(scratch, now = new Date()) {
	const last = statusEntry(join(scratch, 'portfolio-status.json'));
	const slot = scheduledSlot(now);
	const previousSlot = scheduledSlot(new Date(Date.parse(slot) - 1));
	return {
		slot,
		failed: existsSync(join(scratch, 'portfolio-failure')),
		stale:
			last?.slot !== slot &&
			(last?.slot !== previousSlot || now.getTime() >= Date.parse(slot) + 30 * 60000),
		checkedAt: last?.checkedAt ?? null,
		generation: last?.generation ?? null,
		revision: last?.revision ?? null,
		lastChange: last?.lastChange ?? null,
	};
}

/**
 * One scheduled slot: lock, skip an already-checked slot, run the
 * refresh, record status atomically and notify once per failure
 * episode. `runRefresh(dir)` owns the release gate and the refresh
 * dependencies; `notify(stage)` owns the operator alert.
 */
export async function runSlot({
	scratch,
	execute,
	rollback = false,
	now = new Date(),
	runRefresh,
	notify,
}) {
	stage = 'setup';
	const slot = scheduledSlot(now);
	mkdirSync(scratch, { recursive: true });
	const lock = acquireSyncLock(join(scratch, 'portfolio.lock'));
	if (!lock) return rollback ? 1 : 0;
	const status = join(scratch, 'portfolio-status.json');
	const marker = join(scratch, 'portfolio-failure');
	let dir;
	let previous = null;
	try {
		if (execute) {
			previous = statusEntry(status);
			if (!rollback && !existsSync(marker) && previous?.slot === slot) return 0;
		}
		dir = mkdtempSync(join(scratch, 'portfolio-'));
		const result = await runRefresh(dir);
		const entry = { slot, checkedAt: new Date().toISOString(), ...result };
		if (execute) {
			// A no-op keeps the last verified change visible; a real
			// publish or restore replaces it, and a re-verified newer
			// revision is recorded as observed, not claimed locally.
			if (result.result === 'published' || result.result === 'restored')
				entry.lastChange = {
					slot,
					checkedAt: entry.checkedAt,
					revision: result.revision,
					generation: result.generation,
					result: result.result,
				};
			else if (result.revision > 0 && previous?.revision !== result.revision)
				entry.lastChange = {
					slot,
					checkedAt: entry.checkedAt,
					revision: result.revision,
					generation: result.generation,
					result: 'observed',
				};
			else if (previous?.lastChange) entry.lastChange = previous.lastChange;
			const tmp = join(dir, 'status.json');
			writeFileSync(tmp, JSON.stringify(entry));
			renameSync(tmp, status);
			if (existsSync(marker)) rmSync(marker);
		}
		console.log(`portfolio: ${JSON.stringify(entry)}`);
		return 0;
	} catch {
		console.error(`portfolio: failed at ${stage}`);
		if (execute && !existsSync(marker)) {
			try {
				await notify(stage);
				writeFileSync(marker, stage);
			} catch {
				console.error('portfolio: notification failed');
			}
		}
		return 1;
	} finally {
		if (dir) rmSync(dir, { recursive: true, force: true });
		lock.release();
	}
}

async function main() {
	const flags = process.argv.slice(2).join(' ');
	if (flags === '--status') {
		const status = publicationStatus(scratch);
		console.log(`portfolio: ${JSON.stringify(status)}`);
		return status.failed || status.stale ? 1 : 0;
	}
	const rollback = flags === '--rollback --execute';
	const execute = flags === '--execute' || rollback;
	if (flags && !execute) return 2;
	return runSlot({
		scratch,
		execute,
		rollback,
		runRefresh: async (dir) => {
			if (execute) checkRelease();
			return refresh({
				read: execute ? read : () => null,
				verify: execute ? verify : () => {},
				ingest: (records) => ingest(dir, records),
				publish: execute
					? (statement) => {
							checkRelease();
							publish(dir, statement);
						}
					: null,
				rollback,
			});
		},
		notify: (stage) =>
			run('gh', [
				'issue',
				'comment',
				'1787',
				'--repo',
				repo,
				'--body',
				`作品同期の ${stage} で停止しました。公開世代を再照合し、定期実行で再試行します。`,
			]),
	});
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
	process.exitCode = await main();

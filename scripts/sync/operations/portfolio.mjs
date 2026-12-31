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
	if (!records) throw new Error('publication');
	const generation = await publicationDigest(records);
	if (expected !== undefined && generation !== expected) throw new Error('digest');
	return { records, generation };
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
	const current = await validated(row ? JSON.parse(row.payload) : approved, row?.generation);
	stage = 'delivery';
	await verify(current.generation);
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
	if (next.generation === current.generation)
		return { result: 'unchanged', revision, generation: current.generation };
	if (!publish) return { result: 'change detected', revision, generation: next.generation };
	stage = 'publication';
	// The revision fences stale writers even across A -> B -> A. The first
	// publication retains the approved bundle as its rollback target.
	const params = [next.generation, JSON.stringify(next.records), new Date().toISOString()];
	await publish(
		row
			? {
					sql: `UPDATE portfolio_publication SET previous_generation=generation,previous_payload=payload,
			generation=?,payload=?,published_at=?,revision=revision+1 WHERE id=1 AND revision=? AND generation=?`,
					params: [...params, revision, current.generation],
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
	};
}

async function main() {
	const flags = process.argv.slice(2).join(' ');
	const rollback = flags === '--rollback --execute';
	const execute = flags === '--execute' || rollback;
	if (flags && !execute) return 2;
	mkdirSync(scratch, { recursive: true });
	const lock = acquireSyncLock(join(scratch, 'portfolio.lock'));
	if (!lock) return rollback ? 1 : 0;
	const status = join(scratch, 'portfolio-status.json');
	const marker = join(scratch, 'portfolio-failure');
	const slot = scheduledSlot(new Date());
	let dir;
	try {
		if (
			execute &&
			!rollback &&
			!existsSync(marker) &&
			existsSync(status) &&
			json(status).slot === slot
		)
			return 0;
		if (execute) checkRelease();
		dir = mkdtempSync(join(scratch, 'portfolio-'));
		const result = await refresh({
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
		const entry = { slot, checkedAt: new Date().toISOString(), ...result };
		if (execute) {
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
				run('gh', [
					'issue',
					'comment',
					'1787',
					'--repo',
					repo,
					'--body',
					`作品同期の ${stage} で停止しました。公開世代を再照合し、定期実行で再試行します。`,
				]);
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

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
	process.exitCode = await main();

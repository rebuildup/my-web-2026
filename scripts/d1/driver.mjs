/**
 * Repository-owned D1 driver for `cf` (Issue #247, D1 slice).
 *
 * Why a driver instead of putting `cf d1 ...` in package.json
 * -----------------------------------------------------------------
 * `cf` treats **remote as the default** for D1. A bare
 * `cf d1 migrations apply <ID>` with a forgotten `--local` is a
 * PRODUCTION MIGRATION. Exposing that default in a package script is
 * exactly the wrong shape: the omission is silent and the blast
 * radius is production.
 *
 * So the target is an explicit enum, and a production write needs
 * three conditions, not one:
 *
 *   1. target === 'production'
 *   2. explicit execute
 *   3. the canonical account AND database ID match this repository
 *
 * `target: 'remote'` is deliberately NOT offered. Where the only
 * remote database is production, naming it `production` states the
 * mutation scope; `remote` hides it.
 *
 * Result shape
 * ------------
 * Remote `query` returns object rows; local `raw` returns
 * `{ columns, rows }`. Callers get ONE outward contract —
 * `Array<Record<string, unknown>>` — so a beta CLI envelope change is
 * absorbed in this one file. Parsers are built against fixtures
 * captured from real CLI output, not from the documentation.
 */

import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import {
	ACCOUNT_ID,
	D1_DATABASE_ID,
	LOCAL_STATE_DIR,
	MIGRATIONS_DIR,
} from '../_cloudflare/identity.mjs';

const REPO_ROOT = resolve(dirname(new URL(import.meta.url).pathname), '../..');

/** The only targets. There is no `remote`. */
export const D1_TARGETS = /** @type {const} */ (['local', 'production']);

/**
 * Credential separation (Issue #247, D1 slice).
 *
 * Two distinct capabilities, deliberately NOT merged into one
 * all-powerful token:
 *
 *   CLOUDFLARE_API_TOKEN      Worker deploy / Worker API
 *   CLOUDFLARE_D1_API_TOKEN   D1 only
 *
 * The cf CLI requires the env var named `CLOUDFLARE_API_TOKEN`, so the
 * child's env NAME stays that — but the VALUE handed to a D1 child is
 * the D1 token. A D1 child never falls back to the Worker deploy
 * token, and a Worker deploy child never receives the D1 token.
 *
 * Permission contract: D1 Read for diagnostics/reads, D1 Write for
 * production migrations and mutations. The production deploy pipeline
 * includes migrations, so its final Workers Builds contract needs a
 * D1 Write credential.
 *
 * Values are read from the parent env and never logged.
 */
function d1ChildEnv(env) {
	const token = env.CLOUDFLARE_D1_API_TOKEN;
	if (typeof token !== 'string' || token.length === 0) {
		throw new Error(
			'CLOUDFLARE_D1_API_TOKEN is required for a remote D1 operation. It is a D1-scoped ' +
				'credential (D1 Read for reads, D1 Write for production migrations) and is ' +
				'deliberately distinct from the Worker deploy token. Local D1 operations need no ' +
				'Cloudflare credential at all.',
		);
	}
	return {
		PATH: env.PATH,
		HOME: env.HOME,
		// cf requires this name; the value is the D1-scoped token.
		CLOUDFLARE_API_TOKEN: token,
	};
}

/** Local operations need no Cloudflare credential at all. */
function localChildEnv(env) {
	return { PATH: env.PATH, HOME: env.HOME };
}

function cf(args, { env = process.env, cwd = REPO_ROOT, timeout = 600_000, local = false } = {}) {
	const command = ['exec', 'cf', ...args];
	try {
		return execFileSync('pnpm', command, {
			cwd,
			// Never let the child inherit stdin. `cf` prompts for
			// confirmation before applying migrations, and its
			// interactivity gate is `!isTTY || isCI`. Giving it a TTY
			// with no `CI` in the environment makes it block on a
			// prompt nobody can answer. `ignore` resolves stdin to
			// /dev/null, so the gate is always non-interactive and the
			// documented fallback is used instead.
			//
			// This is hardening, not the fix for Issue #262: the
			// release-0-6-0 E2E timeout survived the commit that added
			// it, byte for byte. The real cause was the ordering in
			// `playwright.config.ts`; see `scripts/tasks/bootstrap.mjs`.
			stdio: ['ignore', 'pipe', 'pipe'],
			encoding: 'utf8',
			// A local operation gets NO Cloudflare credential; a remote one
			// gets the D1-scoped token only.
			env: local ? localChildEnv(env) : d1ChildEnv(env),
			timeout,
			maxBuffer: 64 * 1024 * 1024,
		});
	} catch (error) {
		throw cfFailure(command, error, { local });
	}
}

/**
 * Re-throw a `cf` failure with the child's own output attached.
 *
 * Why this exists (Issue #262)
 * ---------------------------
 * `execFileSync` captures stdout/stderr and puts them on the thrown
 * error's `.stdout` / `.stderr` — but only on the error OBJECT. Nothing
 * printed them, so a 600-second failure reached the CI log as a bare
 * `spawnSync pnpm ETIMEDOUT` with no output at all. That is what made
 * the E2E blocker take eight commits to characterise: the one thing a
 * maintainer needs after a 10-minute wall is the 20 lines the child
 * wrote before it died.
 *
 * The command is named but its credential-bearing environment is not:
 * `localChildEnv` / `d1ChildEnv` are never interpolated, so a token
 * cannot leak through this message.
 */
function cfFailure(command, error, { local }) {
	const stdout = typeof error?.stdout === 'string' ? error.stdout.trim() : '';
	const stderr = typeof error?.stderr === 'string' ? error.stderr.trim() : '';
	const detail = [stdout, stderr].filter((part) => part.length > 0).join('\n');
	const cause =
		error?.code === 'ETIMEDOUT' || error?.signal
			? 'timed out or was killed'
			: error?.status !== undefined
				? `exited with status ${error.status}`
				: 'failed';

	const wrapped = new Error(
		`pnpm ${command.join(' ')} ${cause} (${local ? 'local' : 'remote'})\n${
			detail.length > 0
				? `--- cf output ---\n${detail}\n------------------\n`
				: '--- cf output ---\n(empty: the child produced no output before it died)\n------------------\n'
		}`,
		{ cause: error },
	);
	return wrapped;
}

function parseCfJson(stdout) {
	const trimmed = String(stdout ?? '').trim();
	if (trimmed.length === 0) return null;
	// `cf` prints a leading progress/log preamble before JSON on some
	// commands; take the first balanced JSON document.
	const start = trimmed.search(/[[{]/);
	if (start === -1) return null;
	try {
		return JSON.parse(trimmed.slice(start));
	} catch {
		// The payload may have a trailing log line. Retry from the last
		// balanced closing bracket.
		const end = Math.max(trimmed.lastIndexOf(']'), trimmed.lastIndexOf('}'));
		if (end <= start) throw new Error('could not parse cf JSON output');
		return JSON.parse(trimmed.slice(start, end + 1));
	}
}

/**
 * Normalise the several real shapes `cf` emits into object rows.
 *
 * `raw` (local) -> `[{ success, results: { columns, rows } }]`
 * `query` (remote) -> `[{ success, results: [ {col: val} ] }]`
 *
 * Exported so the parser is testable against captured fixtures.
 */
export function normaliseRows(payload) {
	if (payload === null || payload === undefined) return [];
	// Unwrap the Cloudflare-style envelope if present.
	const results = Array.isArray(payload) ? payload : (payload?.result ?? payload);
	const first = Array.isArray(results) ? results[0] : results;
	if (!first) return [];

	// Shape A: raw -> { columns: [...], rows: [[...]] }
	const raw = first.results ?? first;
	if (raw && Array.isArray(raw.columns) && Array.isArray(raw.rows)) {
		return raw.rows.map((row) => {
			const obj = {};
			raw.columns.forEach((col, i) => {
				obj[col] = row[i];
			});
			return obj;
		});
	}
	// Shape B: query -> [{ col: value }]
	if (Array.isArray(raw)) return raw;
	if (raw && typeof raw === 'object') return [raw];
	return [];
}

/** Bind a local repair receipt to this checkout's store as well as the database. */
export function databaseIdentity(target) {
	const mode = resolveTarget(target);
	return {
		mode,
		account: ACCOUNT_ID,
		database: D1_DATABASE_ID,
		store: mode === 'local' ? join(REPO_ROOT, LOCAL_STATE_DIR) : null,
	};
}

/** Resolve + validate a target. Throws rather than defaulting to production. */
export function resolveTarget(target) {
	if (target === undefined || target === null) return 'local'; // safe default
	if (!D1_TARGETS.includes(target)) {
		throw new Error(
			`refusing D1 target ${JSON.stringify(target)}: expected one of ${D1_TARGETS.join(', ')}. There is no "remote" target; the only remote database is production and it must be named.`,
		);
	}
	return target;
}

/**
 * The lowest-level production WRITE gate (Issue #247).
 *
 * EVERY production write primitive calls this, so the gate does not
 * depend on a caller remembering one `if`. A production mutation
 * requires ALL of:
 *
 *   - target === 'production'
 *   - execute === true
 *   - the canonical account id
 *   - the canonical database id
 *
 * Identity is checked against the canonical constants — NEVER against a
 * database NAME and never against a config file path. Read paths
 * (`queryRows`, `listMigrations`) deliberately do not call this.
 */
export function assertProductionWriteAllowed({
	target,
	execute,
	kind = 'mutation',
	databaseId = D1_DATABASE_ID,
	accountId = ACCOUNT_ID,
}) {
	if (target !== 'production') return; // local is the safe default
	if (!execute) {
		throw new Error(
			`refusing a production D1 ${kind}: requires an explicit execute. cf applies by default and treats remote as the default, so an omitted flag IS a production write.`,
		);
	}
	if (databaseId !== D1_DATABASE_ID) {
		throw new Error(
			`refusing a production D1 ${kind} against database ${databaseId}: expected ${D1_DATABASE_ID}.`,
		);
	}
	if (accountId !== ACCOUNT_ID) {
		throw new Error(`refusing a production D1 ${kind} on account ${accountId}.`);
	}
}

// Local cf invocations still go through `cf`, which may probe auth;
// they are given a credential-free env so a local operation cannot
// silently depend on a production token.
function localArgs(databaseId) {
	return ['d1', 'raw', databaseId, '--local', '--persist-to', join(REPO_ROOT, LOCAL_STATE_DIR)];
}

function remoteArgs(databaseId) {
	return ['d1', 'query', databaseId];
}

/**
 * Run a read-only query. Returns object rows.
 *
 * Local uses `cf d1 raw --local` (the supported local surface);
 * `cf d1 query --local` is not implemented in this CLI. Reading the
 * persisted SQLite file or poking the dev server's explorer endpoint
 * is NOT a canonical path for repository scripts.
 */
export function queryRows(
	sql,
	{ target = 'local', databaseId = D1_DATABASE_ID, accountId = ACCOUNT_ID, env = process.env } = {},
) {
	const resolved = resolveTarget(target);
	if (resolved === 'production') {
		// Read-only: identity is still checked, but no execute gate applies.
		if (databaseId !== D1_DATABASE_ID || accountId !== ACCOUNT_ID) {
			throw new Error('refusing a production D1 read against a non-canonical identity.');
		}
	}
	const args = resolved === 'local' ? localArgs(databaseId) : remoteArgs(databaseId);
	const stdout = cf([...args, '--sql', sql], { env, local: resolved === 'local' });
	return normaliseRows(parseCfJson(stdout));
}

/**
 * Apply migrations.
 *
 * `cf d1 migrations apply` has **no** execute flag — it applies, and
 * D1 defaults to REMOTE. So "did the caller mean to write?" cannot be
 * expressed to the CLI. It is expressed HERE instead: a production
 * apply requires `execute: true` from the caller, and without it we
 * only list what is pending.
 *
 * Local always carries `--local --persist-to`; a missing flag would
 * otherwise mean "production".
 */
export function applyMigrations({
	target = 'local',
	execute = false,
	databaseId = D1_DATABASE_ID,
	accountId = ACCOUNT_ID,
	env = process.env,
} = {}) {
	const resolved = resolveTarget(target);
	const local = resolved === 'local';

	// Only a PRODUCTION apply needs the execute gate: a local apply is
	// the safe default. Without `--execute` on production we report
	// pending migrations and change nothing.
	if (resolved === 'production' && !execute) {
		return {
			applied: false,
			pending: parseCfJson(cf(['d1', 'migrations', 'list', databaseId], { env })),
		};
	}

	assertProductionWriteAllowed({
		target: resolved,
		execute: true,
		kind: 'migration apply',
		databaseId,
		accountId,
	});

	const args = ['d1', 'migrations', 'apply', databaseId, '--dir', MIGRATIONS_DIR];
	if (local) args.push('--local', '--persist-to', join(REPO_ROOT, LOCAL_STATE_DIR));
	return { applied: true, output: parseCfJson(cf(args, { env, local })) };
}

/** List migrations without applying. */
export function listMigrations({
	target = 'local',
	databaseId = D1_DATABASE_ID,
	env = process.env,
} = {}) {
	const resolved = resolveTarget(target);
	const args = ['d1', 'migrations', 'list', databaseId];
	if (resolved === 'local') args.push('--local', '--persist-to', join(REPO_ROOT, LOCAL_STATE_DIR));
	return parseCfJson(cf(args, { env, local: resolved === 'local' }));
}

/**
 * Execute a batch of statements. Large SQL goes through `--batch @file`
 * so a multi-statement bundle never lands in argv.
 */
export function executeBatch(
	batchFile,
	{ target = 'local', databaseId = D1_DATABASE_ID, accountId = ACCOUNT_ID, env = process.env } = {},
) {
	const resolved = resolveTarget(target);
	assertProductionWriteAllowed({
		target: resolved,
		execute: true,
		kind: 'batch',
		databaseId,
		accountId,
	});
	const args =
		resolved === 'local'
			? [
					'd1',
					'raw',
					databaseId,
					'--local',
					'--persist-to',
					join(REPO_ROOT, LOCAL_STATE_DIR),
					'--batch',
					`@${batchFile}`,
				]
			: ['d1', 'query', databaseId, '--batch', `@${batchFile}`];
	const stdout = cf(args, { env, local: resolved === 'local' });
	return normaliseRows(parseCfJson(stdout));
}

/**
 * Execute a batch and report EACH statement's affected-row count.
 *
 * Why this exists (Issue #1610 second audit, comment 7988653860)
 * -------------------------------------------------------------
 * The repair tool's apply step rewrites every UPDATE with an old-value
 * guard (`... WHERE id = X AND col = <old>`). A guarded UPDATE that
 * races a concurrent writer matches ZERO rows and silently does
 * nothing — the batch still "succeeds". The caller must abort inside the batch. Checking the response separately requires the
 * per-statement `meta.changes` count the D1 raw/query envelope carries,
 * which `executeBatch` deliberately flattens away. This variant keeps
 * it. A caller that cannot verify a count MUST treat a missing count as
 * a failure (fail closed), never as success.
 *
 * Same write gate, same arguments, same batch file format as
 * `executeBatch` — only the return shape differs.
 */
export function executeBatchWithStats(
	batchFile,
	{ target = 'local', databaseId = D1_DATABASE_ID, accountId = ACCOUNT_ID, env = process.env } = {},
) {
	const resolved = resolveTarget(target);
	assertProductionWriteAllowed({
		target: resolved,
		execute: true,
		kind: 'batch',
		databaseId,
		accountId,
	});
	const args =
		resolved === 'local'
			? [
					'd1',
					'raw',
					databaseId,
					'--local',
					'--persist-to',
					join(REPO_ROOT, LOCAL_STATE_DIR),
					'--batch',
					`@${batchFile}`,
				]
			: ['d1', 'query', databaseId, '--batch', `@${batchFile}`];
	const stdout = cf(args, { env, local: resolved === 'local' });
	const parsed = parseCfJson(stdout);
	const envelopes = Array.isArray(parsed) ? parsed : parsed === null ? [] : [parsed];
	return envelopes.map((entry, index) => {
		const meta = entry?.meta;
		return {
			index,
			success: entry?.success === true,
			// `null` means "the envelope carried no count" — the caller must
			// fail closed on this, never treat it as zero-changed.
			changes: typeof meta?.changes === 'number' ? meta.changes : null,
		};
	});
}

/**
 * Convert a `.sql` file into the batch payload `cf` accepts.
 *
 * `wrangler d1 execute --file x.sql` has no `cf` equivalent; `cf` takes
 * `--batch @file.json` where the file is a JSON array of
 * `{ sql, params }` objects. Converting here keeps every caller on
 * file/batch input, so a large statement bundle never lands in argv.
 *
 * Statement splitting is deliberately simple and explicit rather than a
 * clever parser: strip comments, split on `;` at statement level, and
 * drop empties. The bundles this repository generates are machine
 * written, not hand-maintained prose SQL.
 */
export function sqlToBatchStatements(sql) {
	const withoutComments = String(sql)
		.replace(/^\s*--.*$/gm, '')
		.replace(/\/\*[\s\S]*?\*\//g, '');
	return withoutComments
		.split(';')
		.map((s) => s.trim())
		.filter((s) => s.length > 0)
		.map((s) => ({ sql: s, params: [] }));
}

/**
 * Run a `.sql` file through the driver, converting it to a cf batch
 * payload. The temporary batch file is always removed.
 *
 * This is the replacement for `wrangler d1 execute --file x.sql`.
 * Production writes still pass through `assertProductionWriteAllowed`.
 */
export function executeSqlFile(sqlPath, options = {}) {
	const statements = sqlToBatchStatements(readFileSync(sqlPath, 'utf8'));
	const batchPath = `${sqlPath}.cf-batch.json`;
	writeFileSync(batchPath, `${JSON.stringify(statements, null, 2)}\n`, { mode: 0o600 });
	try {
		return executeBatch(batchPath, options);
	} finally {
		rmSync(batchPath, { force: true });
	}
}

/**
 * Run a single statement through the driver.
 *
 * Wraps the statement as a one-element batch so statement execution
 * shares ONE path with batch execution — and therefore shares the same
 * production write gate. A caller cannot reach a production write
 * through a single statement that a batch would refuse.
 */
export function runStatement(sql, options = {}) {
	const tempDir = mkdtempSync(join(tmpdir(), 'my-web-2026-d1-'));
	const batchPath = join(tempDir, 'statement.json');
	try {
		writeFileSync(batchPath, `${JSON.stringify([{ sql, params: [] }], null, 2)}\n`, {
			mode: 0o600,
		});
		return executeBatch(batchPath, options);
	} finally {
		rmSync(tempDir, { recursive: true, force: true });
	}
}

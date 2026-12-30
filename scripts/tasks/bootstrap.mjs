/**
 * Prepare the local D1 state, THEN hand off to the preview server.
 *
 * Why this exists (Issue #262)
 * -----------------------------
 * `release-0-6-0` had a red E2E gate on every commit. The failing call
 * was `applyMigrations({ target: 'local' })` from `tests/browser/global-setup.ts`:
 * `spawnSync pnpm ETIMEDOUT` after the full 600s budget, with not one
 * line of child output. Reproduced locally — it is not a CI-only
 * failure.
 *
 * The cause is an ordering assumption, not a timing one.
 * `tests/browser/global-setup.ts` and `playwright.config.ts` both asserted that
 * `globalSetup` runs BEFORE the webServer. Playwright does the
 * opposite. In `playwright@1.63.0` `lib/runner/index.js`:
 *
 *     function createGlobalSetupTasks(config) {
 *       return [
 *         createRemoveOutputDirsTask(),
 *         ...createPluginSetupTasks(config),        // <- webServer plugin setup
 *         ...config.globalTeardowns.map(...),
 *         ...config.globalSetups.map(...),          // <- globalSetup runs AFTER
 *       ];
 *     }
 *
 * The webServer plugin's `setup()` starts `vite preview` and waits for
 * its URL before any `globalSetup` file is loaded. So the migration
 * was running against a `.tmp/d1state` that workerd was already serving
 * from, and it never returned.
 *
 * The fix is to stop relying on an ordering Playwright does not
 * provide. `webServer.command` is the only hook that is guaranteed to
 * precede the server, so the mutation moves here: migrate, seed, and
 * only then exec the server. The server cannot bind until the state is
 * ready, which is what the old comments always claimed.
 *
 * Fail closed
 * -----------
 * If the migration or the seed fails, this process exits non-zero
 * WITHOUT starting the server. The URL never becomes ready, so
 * Playwright fails the run. A broken bootstrap can never present as a
 * green E2E — the specs would have nothing to talk to.
 *
 * Known limitation — media rendering is NOT verifiable here
 * ---------------------------------------------------------
 * `pnpm preview` serves the PRODUCTION build, whose
 * `worker.config.json` carries
 * `MEDIA_PUBLIC_BASE_URL=https://rebuildup.dev/media`. Every
 * `<img src>` the preview renders is therefore an absolute
 * production URL, so the browser fetches bytes from production —
 * never from the local R2 this bootstrap just seeded (Issue #903,
 * measured in `docs/verification/design/903-portfolio-media-rendering.md`).
 * A preview-based visual check proves layout and copy; it proves
 * NOTHING about media rendering. Media rendering is verified on the
 * dev harness (`pnpm dev`, where `MY_WEB_2026_DATA_SOURCE` selects
 * the relative `/media` base) — see the same document for the
 * measured comparison. Whether preview should gain a same-origin
 * media path is an owner decision; until then this limitation is
 * the contract, not a bug to patch around.
 *
 * Usage
 * -----
 *     node scripts/tasks/bootstrap.mjs [--port=3000] [-- <server cmd>…]
 *
 * Everything after `--` is the server command. It defaults to
 * `pnpm preview --port=<port>`, which is what `playwright.config.ts`
 * relies on. The override exists so the bootstrap's own regression
 * test can drive a trivial server while still exercising the real
 * migration path.
 */

import { execFileSync, spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyMigrations, runStatement } from '../d1/driver.mjs';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../');

const argv = process.argv.slice(2);
const separator = argv.indexOf('--');
const flags = separator === -1 ? argv : argv.slice(0, separator);
const serverArgv = separator === -1 ? [] : argv.slice(separator + 1);

const portFlag = flags.find((arg) => arg.startsWith('--port='));
const port = portFlag ? portFlag.slice('--port='.length) : '3000';
const server = serverArgv.length > 0 ? serverArgv : ['pnpm', 'preview', `--port=${port}`];

// Dedicated fixture ids — the only rows this provisioning may rewrite.
// `INSERT OR IGNORE` on the user leaves any pre-existing identity (real
// or fixture) alone; the api-key row is replaced under its own id so a
// re-run's fresh plaintext always matches the stored digest.
const CONSUMER_FIXTURE_USER_ID = 'e2e-home-consumer-user';
const CONSUMER_FIXTURE_KEY_ID = 'e2e-home-consumer-key';
const CONSUMER_KEY_SCOPES = Object.freeze({
	reactions: ['read', 'write'],
	access_counter: ['read', 'write'],
});

function sqlString(value) {
	return `'${String(value).replaceAll("'", "''")}'`;
}

/**
 * Provision a process-only synthetic consumer key in the isolated local
 * D1 (`.tmp/d1state`) and return its plaintext for the child env.
 *
 * The row mirrors `scripts/bootstrap-home/api-key.mjs`: Better Auth's
 * api-key plugin verifies `sha256(plaintext)` base64url against
 * `apikey.key`, and the home reads `reactions` / `access_counter`
 * scopes from `permissions`. The reference identity is a dedicated
 * non-admin fixture user — the api-key table requires `referenceId`.
 */
function provisionHomeConsumerKey() {
	const key = `mk_home_${randomBytes(16).toString('hex')}`;
	const digest = createHash('sha256').update(key).digest('base64url');
	const now = Date.now();
	runStatement(
		`INSERT OR IGNORE INTO user (id, name, email, emailVerified, createdAt, updatedAt, role, banned)
		 VALUES (${sqlString(CONSUMER_FIXTURE_USER_ID)}, 'Home Consumer Fixture',
		         ${sqlString('e2e-home-consumer@localhost')}, 1, ${now}, ${now}, 'user', 0)`,
		{ target: 'local' },
	);
	runStatement(
		`INSERT INTO apikey (id, configId, name, start, referenceId, prefix, \`key\`, enabled,
		                     rateLimitEnabled, rateLimitTimeWindow, rateLimitMax, requestCount,
		                     remaining, createdAt, updatedAt, permissions)
		 VALUES (${sqlString(CONSUMER_FIXTURE_KEY_ID)}, 'default', 'e2e-home-self-consumption',
		         ${sqlString(key.slice(0, 6))}, ${sqlString(CONSUMER_FIXTURE_USER_ID)}, 'mk_home_',
		         ${sqlString(digest)}, 1, 0, 60000, 60, 0, NULL, ${now}, ${now},
		         ${sqlString(JSON.stringify(CONSUMER_KEY_SCOPES))})
		 ON CONFLICT(id) DO UPDATE SET \`key\` = excluded.\`key\`, updatedAt = excluded.updatedAt
		 WHERE apikey.referenceId = excluded.referenceId AND apikey.name = excluded.name`,
		{ target: 'local' },
	);
	return key;
}

/**
 * A failing bootstrap must say WHY. `applyMigrations` throws with the
 * child's output attached (see `cf()` in `scripts/d1/driver.mjs`); printing it here
 * keeps the reason in the CI log rather than behind an opaque exit
 * code.
 */
function bootstrap(step, error) {
	process.stderr.write(`\n[e2e bootstrap] FAILED during ${step}\n`);
	process.stderr.write(`${error?.stack ?? error}\n`);
	process.stderr.write(
		'\nThe local D1 state was NOT prepared, so the preview server was not\n' +
			'started. Playwright will fail this run. That is intentional: a gate\n' +
			'that cannot reach its own database must be red, not green.\n',
	);
	process.exit(1);
}

try {
	// 1. Migrations — creates the portfolio / reactions / auth schema on
	//    a fresh local state and is a no-op afterwards (cf tracks
	//    applied migrations in `d1_migrations`).
	applyMigrations({ target: 'local', execute: true });
} catch (error) {
	bootstrap('local D1 migration', error);
}

try {
	// 2. Skeleton seed — `INSERT OR IGNORE`, so re-runs are no-ops. The
	//    portfolio list / detail routes need at least one public +
	//    published row to render non-empty.
	execFileSync('node', ['scripts/seed/portfolio.mjs'], {
		cwd: REPO_ROOT,
		stdio: 'inherit',
		env: process.env,
	});
} catch (error) {
	bootstrap('portfolio skeleton seed', error);
}

// 3. A synthetic home consumer key — only for the DEFAULT preview
//    server. An overridden `serverArgv` (the regression test's trivial
//    server) gets the migrated+seeded schema without the key so this
//    path stays preview-only. The plaintext is generated in-process,
//    handed to the child via env, and never printed or persisted: the
//    D1 row holds only its SHA-256 digest, exactly like
//    `scripts/bootstrap-home/api-key.mjs` provisions the real key.
let consumerKey;
if (serverArgv.length === 0) {
	try {
		consumerKey = provisionHomeConsumerKey();
	} catch (error) {
		bootstrap('home consumer API key provisioning', error);
	}
}

// 4. The server may start now, and only now.
process.stdout.write(`[e2e bootstrap] local D1 ready; starting: ${server.join(' ')}\n`);

const child = spawn(server[0], server.slice(1), {
	cwd: REPO_ROOT,
	stdio: 'inherit',
	env: {
		...process.env,
		...(consumerKey
			? {
					CLOUDFLARE_VITE_FORCE_LOCAL: 'true',
					MY_WEB_2026_CONSUMER_API_KEY: consumerKey,
				}
			: {}),
	},
});

// Playwright kills the webServer process group, not this wrapper, so
// forward the signals it uses to tear the server down.
for (const signal of ['SIGINT', 'SIGTERM']) {
	process.on(signal, () => child.kill(signal));
}

child.on('error', (error) => {
	process.stderr.write(`[e2e bootstrap] could not start the server: ${error.message}\n`);
	process.exit(1);
});

child.on('exit', (code, signal) => {
	if (signal) {
		process.stderr.write(`[e2e bootstrap] server terminated by ${signal}\n`);
		process.exit(1);
	}
	process.exit(code ?? 0);
});

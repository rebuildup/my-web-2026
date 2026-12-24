import { defineConfig, devices } from '@playwright/test';

import { isLocalOrigin } from './scripts/_local/origin.mjs';

/**
 * Playwright configuration for my-web-2026.
 *
 * Tests cover these surfaces today:
 *   1. `tests/browser/smoke.spec.ts` — HTTP + home composition.
 *   2. `tests/browser/prod/smoke.spec.ts` — production-only smoke, runs via
 *      `pnpm run e2e:prod` (= `PLAYWRIGHT_BASE_URL=https://rebuildup.dev
 *      playwright test tests/browser/prod/smoke.spec.ts`). Triggers the GH
 *      Actions `production smoke` workflow on `workflow_dispatch`. The
 *      Issue #500 representative-route group in that file also runs
 *      offline via `pnpm run e2e:prod:local`, which keeps
 *      `PLAYWRIGHT_BASE_URL` on localhost so nothing resolves the
 *      production hostname.
 *   3. `tests/browser/tools/index.spec.ts` — `/tools` index page contract.
 *   4. `tests/browser/tools/prototype.spec.ts` — `/tools/prototype` iframe
 *      contract against the **built** Tool artifact.
 *   5. `tests/browser/security/csrf.spec.ts` — boundary CSRF contract over real HTTP
 *      (same-origin write accepted, cross-site write refused).
 *   6. `tests/browser/admin/authorization.spec.ts` — admin route / API-key scope
 *      matrix in a real browser (Issue #441).
 *
 * The webServer block below spins up `pnpm preview` (= `vite preview`
 * against `dist/client/`) automatically when `PLAYWRIGHT_BASE_URL`
 * points at localhost. `pnpm preview` is required because the
 * Tool iframe spec asserts that the same-origin Tool artifact at
 * `/tools/<slug>/app/index.html` is reachable from the host — the
 * artifact only exists in `dist/client/` (produced by
 * `scripts/build/tools.mjs` after `vite build`), NOT under the dev
 * server. The CI workflow runs `pnpm run validate:integration` (which
 * includes `pnpm run build`) before invoking `pnpm run e2e`, so the
 * `dist/` tree is guaranteed to be present when Playwright starts.
 *
 * For any deployed URL (the canonical production URL
 * `https://rebuildup.dev`, or the debug-only `*.workers.dev` URL)
 * the block is omitted so the deployed Worker is assumed already live.
 *
 * Chromium only at 0.1.0. Firefox / WebKit land when a feature needs
 * them. Playwright's own browser binaries are installed via
 * `pnpm run e2e:install`; CI runs that step in the bootstrap.
 *
 * Canonical production URL policy: ADR-0014 / Issue #43. The
 * `*.workers.dev` URL is debug / infra only and is NOT documented
 * as canonical.
 */
const PORT = Number(process.env.PLAYWRIGHT_PORT ?? 3000);
const LOCAL_SMOKE = process.env.E2E_LOCAL_PROD_SMOKE === '1';
// `e2e:prod:local` is a deliberately local-only rehearsal: force the
// localhost origin even if a parent shell/CI job still exports a production
// `PLAYWRIGHT_BASE_URL`. The wrapper script also overwrites it; this is the
// config-side fail-safe for anyone invoking Playwright directly.
const BASE_URL = LOCAL_SMOKE
	? `http://127.0.0.1:${PORT}`
	: (process.env.PLAYWRIGHT_BASE_URL ?? `http://127.0.0.1:${PORT}`);

// The local D1 state (`.tmp/d1state`) must be migrated and seeded
// BEFORE the preview server starts serving from it. That work runs in
// `scripts/tasks/bootstrap.mjs`, wired in as the `webServer.command`
// below — NOT in `globalSetup`.
//
// The reason is ordering, and the ordering is not what the two hooks'
// names suggest. Playwright runs the webServer plugin's `setup()` —
// which boots the server and waits for its URL — and only then loads
// any `globalSetup` file. See `createGlobalSetupTasks` in
// `playwright@1.63.0` `lib/runner/index.js`. Migrating from
// `globalSetup` therefore runs a schema migration against a state
// directory workerd is already serving, which is how
// `release-0-6-0` spent eight commits on a 600s `spawnSync pnpm
// ETIMEDOUT` (Issue #262).
export default defineConfig({
	testDir: './tests/browser',
	// `globalSetup` no longer prepares anything — it VERIFIES that the
	// pre-server bootstrap produced the schema the specs need, and
	// throws if it did not. Production runs against
	// `https://rebuildup.dev`, which already owns its D1 and has no
	// local state directory to check, so it is skipped there.
	globalSetup: isLocalOrigin(BASE_URL) ? './tests/browser/global-setup.ts' : undefined,
	timeout: 30_000,
	expect: { timeout: 5_000 },
	fullyParallel: true,
	retries: process.env.CI ? 2 : 0,
	// The local preview and browser specs share `.tmp/d1state`. A second
	// Playwright worker can write it while `seo-status.spec.ts` seeds or
	// cleans its rows, which returns SQLITE_BUSY from the local D1 driver.
	// Keep local runs serial; remote smoke targets a separate database.
	workers: process.env.CI ? (isLocalOrigin(BASE_URL) ? 1 : 2) : undefined,
	reporter: process.env.CI ? [['github'], ['list']] : 'list',
	use: {
		baseURL: BASE_URL,
		trace: 'on-first-retry',
		screenshot: 'only-on-failure',
	},
	projects: [
		{
			name: 'chromium',
			use: { ...devices['Desktop Chrome'] },
		},
	],
	// `tests/browser/prod/*.spec.ts` (production-only specs targeting the canonical
	// production origin `https://rebuildup.dev`) only run via the
	// dedicated production scripts — `pnpm run e2e:prod` (Smoke #2),
	// `pnpm run e2e:prod:transition` (Smoke #1), or
	// `pnpm run e2e:prod:portfolio` (post-publication G15) — or the
	// GH Actions `production smoke` workflow, which the operator
	// triggers manually after `pnpm run deploy:production`. When the
	// local preview webServer is up, ignore the `tests/browser/prod/` specs
	// so the regular `pnpm run e2e` (CI on push, local dev) does not
	// DNS-fail against a domain that may not be deployed yet.
	//
	// ONE documented exception: `pnpm run e2e:prod:local`, which sets
	// `E2E_LOCAL_PROD_SMOKE=1` and runs the production spec file
	// against the LOCAL preview build. It is safe precisely because
	// `tests/browser/prod/smoke.spec.ts` navigates to the `baseURL` this config
	// resolves (here: `http://127.0.0.1:3000`) instead of a hardcoded
	// production origin, and because its Issue #43 group — which does
	// hardcode the canonical origin, including the one deliberate write
	// in the file, the anonymous reaction mutation — disarms itself
	// unless the run is explicitly canonical, and local mode never is. It
	// exists so the Issue #500 representative-route contract is
	// reproducible offline and its verification screenshot can be
	// captured without reading production.
	// `tests/browser/prod/portfolio.spec.ts` stays ignored either way: it is the
	// separate G15 post-publication contract and needs published entries
	// plus production media.
	//
	// `portfolio.spec.ts`, `portfolio-markdown-xss.spec.ts` and
	// `seo-status.spec.ts` likewise target a local D1 binding: they seed
	// rows into the local D1 (`draft` / `unlisted` / `archived`
	// visibility rows, the Issue #451 XSS corpus, and the Issue #419
	// status probes) and assert against them. The local D1 file is not
	// addressable from a remote Worker deployment, so a full
	// `PLAYWRIGHT_BASE_URL=https://rebuildup.dev pnpm exec playwright
	// test` (no file filter) would seed the local file, read the
	// deployed page, and fail every assertion on a 404 — a failure
	// signature that reads as "production portfolio is broken" when
	// nothing is. All three files are therefore filtered out of the
	// non-local path. Each also skips itself in-file, so a
	// file-filtered invocation (`playwright test <file>`, which is how
	// the production scripts name their spec) cannot seed a row against
	// a deployed origin either.
	//
	// Issue #415: `tests/browser/compat/**` is owned by
	// `playwright.compat.config.ts` (Chromium / Firefox / WebKit) and is
	// always ignored here, so the two suites never run each other and the
	// default chromium-only gate keeps its current cost.
	//
	// Issue #417: `tests/browser/viewport/**` is owned by
	// `playwright.viewport.config.ts` (one engine, four viewport
	// widths). Same reason — the viewport grid is its own question, and
	// running it here would multiply the required gate by 16 cells.
	testIgnore: [
		'**/compat/**',
		'**/viewport/**',
		// Issue #392: the Storybook axe audit measures Storybook, not the
		// application preview this config starts. It has its own config
		// (`playwright.storybook.config.ts`), so the two suites never run
		// each other — and this suite never fails here because no
		// Storybook is listening.
		'**/storybook.spec.ts',
		...(isLocalOrigin(BASE_URL)
			? LOCAL_SMOKE
				? ['**/prod/portfolio.spec.ts']
				: ['**/prod/**']
			: [
					// Issue #728. `seo-status.spec.ts` and
					// `portfolio-markdown-xss.spec.ts` are NOT ignored here
					// on purpose: they carry their own guard
					// (`scripts/_local/only-spec.mjs`), and a file that is
					// silently NOT COLLECTED looks exactly like a file
					// that verified something. Letting them load means a
					// full-suite run against a deployed origin FAILS with
					// a message that names the cause, unless the run
					// acknowledges the lost coverage
					// (`E2E_LOCAL_ONLY_ACK=1`).
					'**/portfolio.spec.ts',
				]),
	],
	// The local project spins up the preview server automatically.
	// `pnpm preview` is required because the Tool iframe spec reaches
	// into `dist/client/tools/<slug>/app/` (the collected Tool artifact)
	// and the dev server does NOT serve those static files. The CI
	// workflow already ran `pnpm run build` (= `vite build` +
	// `scripts/build/tools.mjs` + `scripts/check-client/bundle.mjs`)
	// before this step, so the `dist/` tree is guaranteed to be present.
	// For local dev, run `pnpm run build` before `pnpm run e2e` (or rely
	// on `reuseExistingServer: !CI` if a preview is already up). Local
	// previews use `pnpm preview` (= `vite preview` against
	// `dist/client/`), NOT `pnpm dev`.
	//
	// `scripts/tasks/bootstrap.mjs` migrates + seeds `.tmp/d1state` and then
	// execs `pnpm preview --port=${PORT}`. It is here rather than in
	// `globalSetup` because this is the only hook guaranteed to run
	// before the server binds. If the migration fails, the bootstrap
	// exits non-zero without starting the server, the URL never becomes
	// ready, and Playwright fails the run — the gate stays red rather
	// than quietly running against an unprepared database (Issue #262).
	webServer: isLocalOrigin(BASE_URL)
		? {
				command: `node scripts/tasks/bootstrap.mjs --port=${PORT}`,
				url: BASE_URL,
				timeout: 60_000,
				reuseExistingServer: !process.env.CI,
			}
		: undefined,
});

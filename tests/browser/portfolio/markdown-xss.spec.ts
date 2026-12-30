import { expect, test } from '@playwright/test';
import {
	assertLocalOnlySpecMaySkip,
	isLocalBaseUrl,
	localOnlyAcknowledged,
} from '../../../scripts/_local/only-spec.mjs';
import { runStatement } from '../../../scripts/d1/driver.mjs';
import {
	MARKDOWN_XSS_FIXTURE_COLUMNS,
	MARKDOWN_XSS_FIXTURE_SLUG,
	markdownXssFixtureRowValues,
} from '../../../tests/fixtures/markdown/xss.ts';

/**
 * Browser-level XSS boundary for the article corpus (Issue #451,
 * re-scoped by Issue #1781).
 *
 * Scope
 * -----
 *   1. `src/portfolio/markdown/security.test.tsx` — renderer level.
 *   2. `tests/contract/media/markdown-xss.test.ts` — Worker HTTP level.
 *   3. This file — the only layer that can answer "did a payload
 *      actually EXECUTE?", because it is a real browser.
 *
 * Issue #1781 made the fixture slug unreachable: the release
 * publication selection (`src/i18n/router/publication.json`) serves
 * only its `projects` slugs, and `markdown-xss-fixture` is not one of
 * them, so `GET /portfolio/<slug>` answers 404 before the loader
 * runs. The corpus is still seeded into the LOCAL D1 binding — that
 * is the point of this file now: it proves the refusal holds even
 * when a published-looking `portfolio_project` row exists, and that
 * no payload byte reaches a document a browser could execute.
 * Renderer-level escaping of the corpus stays covered by the
 * renderer unit tests named above.
 *
 * The corpus is the shared one (`tests/fixtures/markdown/xss.ts`),
 * seeded through `scripts/d1/driver.mjs#runStatement`, which is the
 * same write path (and the same production-write gate) the rest of
 * the E2E suite uses.
 *
 * Local-only, twice over. The fixture row lives in the local D1
 * file (`.tmp/d1state`), which a remote Worker cannot read, so this
 * file is meaningless — and actively misleading — against a deployed
 * origin. Two mechanisms keep it local:
 *
 *   1. `playwright.config.ts` lists this file in the non-local
 *      `testIgnore`, next to `portfolio.spec.ts`, so a full
 *      `PLAYWRIGHT_BASE_URL=https://rebuildup.dev pnpm exec playwright
 *      test` never collects it.
 *   2. The `test.skip` below repeats the check in-file, because an
 *      explicitly named file (`playwright test <file>`, the form the
 *      production scripts use) is not protected by `testIgnore`, and
 *      because a skip is louder than a silently missing test. It is a
 *      describe-level modifier, which Playwright evaluates in the
 *      `beforeAll` phase *before* the suite's own `beforeAll` hook, so
 *      the non-local run never seeds anything either.
 *
 * The guard must not be replaced by pointing the seed at a remote
 * database: this file is the only E2E spec that writes a
 * `portfolio_project` row, and production data is not its fixture.
 */

const SLUG = MARKDOWN_XSS_FIXTURE_SLUG;

// Same condition as `playwright.config.ts`: the local preview server.
// `PLAYWRIGHT_BASE_URL` defaults to `http://127.0.0.1:<port>`.
//
// Issue #728: the predicate lives in `scripts/_local/only-spec.mjs` so
// the guard and the predicate cannot disagree, and a run pointed at a
// non-local origin FAILS unless it acknowledges the lost coverage
// (`E2E_LOCAL_ONLY_ACK=1`). A silently skipped spec is
// indistinguishable from a spec that verified something.
const LOCAL_BASE_URL = isLocalBaseUrl(process.env.PLAYWRIGHT_BASE_URL);
assertLocalOnlySpecMaySkip({
	baseUrl: process.env.PLAYWRIGHT_BASE_URL,
	acknowledged: localOnlyAcknowledged(process.env),
});

const sqlLiteral = (value: string | number | null) =>
	value === null
		? 'NULL'
		: typeof value === 'number'
			? String(value)
			: `'${String(value).replaceAll("'", "''")}'`;

function d1Local(sql: string): void {
	runStatement(sql, { target: 'local' });
}

function seedFixture(): void {
	const columns = MARKDOWN_XSS_FIXTURE_COLUMNS.join(', ');
	const values = markdownXssFixtureRowValues().map(sqlLiteral).join(', ');
	// `INSERT OR REPLACE`, not DELETE + INSERT: Playwright runs this
	// file's tests in parallel (`fullyParallel`), so every worker runs
	// this `beforeAll`. A delete-then-insert pair races with itself on
	// the `portfolio_project.slug` UNIQUE index; a single atomic upsert
	// is idempotent under concurrency, the same reason
	// `browser/portfolio/page.spec.ts` uses `INSERT OR IGNORE`.
	d1Local(`INSERT OR REPLACE INTO portfolio_project (${columns}) VALUES (${values})`);
}

test.describe('portfolio article — XSS boundary (Issue #451 / #1781)', () => {
	// Serial on purpose. Every test in this file reads the SAME row out
	// of the local D1 file, and `afterAll` deletes it. Under
	// `fullyParallel` each worker gets its own `beforeAll`/`afterAll`,
	// so the first worker to finish deletes the row the others are
	// still asserting on. Serial keeps one worker, so the seed and the
	// cleanup each run exactly once.
	test.describe.configure({ mode: 'serial' });

	test.skip(
		!LOCAL_BASE_URL,
		'local-only spec: the fixture row is seeded into the local D1 file, which a deployed origin cannot read',
	);

	test.beforeAll(() => {
		seedFixture();
	});

	test.afterAll(() => {
		d1Local(`DELETE FROM portfolio_project WHERE slug = ${sqlLiteral(SLUG)}`);
	});

	test('the unpublished fixture slug is refused even though its D1 row exists', async ({
		page,
	}) => {
		const res = await page.goto(`/portfolio/${SLUG}`);
		expect(res?.status()).toBe(404);

		// Let any deferred handler run before reading the marker: if a
		// payload ever did reach the document, this is where it would
		// have fired.
		await page.waitForLoadState('networkidle');
		const fired = await page.evaluate(() => (window as { __xssFired?: unknown }).__xssFired);
		expect(fired).toBeUndefined();
	});

	test('no corpus payload reaches the refused document', async ({ page }) => {
		const res = await page.goto(`/portfolio/${SLUG}`);
		expect(res?.status()).toBe(404);
		const html = await res.text();
		// The corpus never reaches a document: no article region, no
		// payload marker, no executable markup anywhere in the response.
		expect(html).not.toContain('portfolio-detail');
		expect(html).not.toContain('__xssFired');
		expect(await page.locator('article#portfolio-detail').count()).toBe(0);
	});
});

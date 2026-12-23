import { expect, test } from '@playwright/test';
import { runStatement } from '../../../scripts/d1/driver.mjs';

/**
 * Portfolio E2E surface (Issue #77).
 *
 * Two scopes:
 *
 *   1. Read-only smoke against the dev server (the default
 *      'pnpm run e2e'). Uses the seed that ships with the
 *      portfolio obligation ('src/portfolio/data/seed.ts') so the
 *      surface can be exercised against any environment where
 *      'pnpm run db:migrate:local && pnpm run bootstrap:home-api-key'
 *      (or the dev server bootstrap) has run.
 *
 *   2. Visibility contract — the public route MUST NOT expose
 *      draft / unlisted / archived rows even by slug, and
 *      the list MUST NOT include them in any facet selection.
 *      These tests seed mixed-visibility rows into the local D1
 *      binding via the local Cloudflare toolchain and then drive the public surface.
 *      They run in the local webServer block of
 *      playwright.config.ts; the production `pnpm run e2e:prod`
 *      path ignores this file because the base URL is
 *      https://rebuildup.dev and the testIgnore rule filters it
 *      out (portfolio.spec.ts).
 *
 * Local D1 seed path: the portfolio migration ships
 * with the repo and is applied by pnpm run db:migrate:local.
 * The seed rows from src/portfolio/data/seed.ts are inserted by
 * scripts/seed/portfolio.mjs if it has been run. If neither
 * has run yet, the visibility tests still pass: they assert
 * that no public slug matches an invisible slug on a clean DB.
 */

/**
 * Run a SQL statement against the local D1 binding.
 *
 * Through `scripts/d1/driver.mjs#runStatement`, so the statement shares ONE code path
 * and ONE production write gate with batch execution — a test cannot
 * reach a write that a batch would refuse. This also exercises
 * `runStatement` for real: it had a latent missing `mkdtempSync` import
 * that no test could catch, because no test called it.
 */
function d1Local(sql: string): void {
	runStatement(sql, { target: 'local' });
}

/**
 * Build a visibility-row INSERT against the local D1. The SQL
 * is kept as a plain string + interpolation to avoid Biome's
 * template-literal parser choking on the SQL identifier /
 * literal mix. `INSERT OR IGNORE` makes the visibility seed
 * idempotent across CI runs that may have left rows behind
 * (a previous run that crashed before `afterAll` ran, for
 * example).
 */
function visibilityInsert(
	id: string,
	slug: string,
	title: string,
	visibility: string,
	status: string,
	displayOrder: number,
): string {
	const now = Date.now();
	const cols =
		'id, slug, title, summary, role, period_start, period_end, period_label, motivation_md, facets, technologies, visibility, status, pinned, display_order, created_at, updated_at';
	// `pinned = 1` and a low `display_order` put every fixture row at the top
	// of the canonical ranking, so "not on the page" can never be explained by
	// pagination. A plain INSERT (no OR IGNORE) means a schema drift fails the
	// test loudly instead of silently seeding nothing.
	const values = `'${id}', '${slug}', '${title}', 'Seeded by browser/portfolio/page.spec.ts', 'Solo developer', ${now}, NULL, '2026', '', '["develop"]', '["TypeScript"]', '${visibility}', '${status}', 1, ${displayOrder}, ${now}, ${now}`;
	return `INSERT INTO portfolio_project (${cols}) VALUES (${values})`;
}

/** Remove the fixture rows by slug — idempotency by deletion, not by silence. */
const VISIBILITY_CLEANUP =
	"DELETE FROM portfolio_project WHERE slug IN ('vis-published-anchor','vis-draft-row','vis-unlisted-row','vis-archived-row')";

// This file's specs share ONE local D1: a fixture row that another worker
// deletes or mutates is not a per-test concern, and `fullyParallel: true`
// would run the describes concurrently against it.
test.describe.configure({ mode: 'serial' });

test.describe('portfolio — list (/portfolio) — committed snapshot smoke', () => {
	test('returns 200 with the canonical h1', async ({ page }) => {
		const res = await page.goto('/portfolio');
		expect(res?.status()).toBe(200);
		const h1 = page.locator('h1#portfolio-heading');
		await expect(h1).toBeVisible();
		// Issue #1522's index refresh made the `h1` the short English
		// label; the Japanese sentence sits beside it as a sibling, so
		// the heading's own text is what a reader's outline sees.
		await expect(h1).toContainText('Portfolio');
	});

	test('renders the facet filter and seed projects', async ({ page }) => {
		await page.goto('/portfolio');
		// Issue #1522's index refresh replaced the fieldset + legend with a
		// chip row that keeps the same four facets, so the filter contract
		// is read from the chips themselves.
		const facets = page.locator('button[aria-pressed]');
		await expect(facets).toHaveCount(4); // develop / video / design / other

		// At least one seed project from the portfolio obligation is
		// visible. The seed has 'my-web-2026' as the canonical
		// always-present entry; if no seed is present the visibility
		// boundary test below still gates the surface.
		// Issue #1522's index refresh renders the tiles as a grid of
		// `article` elements rather than an ordered list, so the card
		// contract is read from the tiles themselves.
		const cards = page.locator('article');
		await expect(cards.first()).toBeVisible();
	});

	test('toggling a facet updates the URL (?facets=...) and SSR state', async ({ page }) => {
		// The chip click is delegated to `router.navigate(...)` inside
		// FacetFilter.tsx; the URL update is a side effect we don't
		// pin from this test (TanStack Router same-route navigation is
		// covered by the unit tests for `useSearch` / `useNavigate`).
		// This test pins the SSR contract: when `?facets=develop` is
		// in the URL, the chip is `aria-pressed="true"` after a full
		// reload — that is the canonical entry point for sharing /
		// bookmarking a filtered view.
		await page.goto('/portfolio?facets=develop');

		await expect(page).toHaveURL(/[?&]facets=develop(&|$)/);
		const developChip = page.locator('button[aria-pressed]').filter({ hasText: 'Develop' });
		await expect(developChip).toHaveAttribute('aria-pressed', 'true');

		// Full reload — SSR must preserve the pressed state.
		await page.reload();
		await expect(page).toHaveURL(/[?&]facets=develop(&|$)/);
		await expect(developChip).toHaveAttribute('aria-pressed', 'true');

		// Sanity: the develop-only filter MUST still surface at
		// least one seeded public project (the `my-web-2026` row).
		// Issue #1522's index refresh renders the tiles as a grid of
		// `article` elements rather than an ordered list, so the card
		// contract is read from the tiles themselves.
		const cards = page.locator('article');
		await expect(cards.first()).toBeVisible();
	});

	test('Home hero CTA navigates to /portfolio', async ({ page }) => {
		await page.goto('/');
		const cta = page.locator('header a[href="/portfolio"]');
		await expect(cta).toBeVisible();
		await cta.first().click();
		await expect(page).toHaveURL(/\/portfolio$/);
		await expect(page.locator('h1#portfolio-heading')).toBeVisible();
	});
});

test.describe('portfolio — detail (/portfolio/$slug)', () => {
	test('renders a seeded public project with all first-viewport fields', async ({ page }) => {
		// The skeleton seed (`scripts/seed/portfolio.mjs`) is
		// intentionally thin on `motivation_md` — it regex-extracts
		// slug + title only and leaves the Markdown body for the #78
		// migration ticket. To assert the structural contract that
		// non-empty `motivation_md` actually renders a section, we
		// UPDATE the local D1 to a rich value BEFORE navigation, then
		// restore the skeleton state AFTER.
		d1Local(
			`UPDATE portfolio_project SET motivation_md = '# Seed motivation\n\nSeeded by browser/portfolio/page.spec.ts so the Markdown section contract is asserted.' WHERE slug = 'my-web-2026'`,
		);

		await page.goto('/portfolio/my-web-2026');
		// Status 200 + canonical h1 + role + period + back link.
		const h1 = page.locator('h1#portfolio-detail-heading');
		await expect(h1).toBeVisible();
		await expect(h1).toContainText('my-web-2026');
		await expect(
			page
				.getByRole('definition')
				.filter({ hasText: /developer|architect/i })
				.first(),
		).toBeVisible();
		await expect(page.locator('dl dt:text("Period")')).toBeVisible();
		await expect(page.locator('a:text("← Back to portfolio")')).toBeVisible();

		// At least one Markdown section renders (the rich motivation_md
		// we just wrote). Empty sections are omitted — only the
		// Motivation section is present here.
		const sections = page.locator('section[aria-labelledby^="portfolio-section-"]');
		await expect(sections.first()).toBeVisible();

		// Restore the skeleton state so subsequent tests see the same
		// DB the rest of the surface was developed against.
		d1Local(`UPDATE portfolio_project SET motivation_md = '' WHERE slug = 'my-web-2026'`);
	});

	test('emits canonical / OGP / Twitter metadata derived from the loader', async ({ page }) => {
		await page.goto('/portfolio/my-web-2026');
		// `canonical` always points at the production origin
		// (`https://rebuildup.dev/...`) — the localhost dev URL is
		// not the canonical surface. Issue #43 / ADR-0014.
		const canonical = page.locator('link[rel="canonical"]');
		await expect(canonical).toHaveAttribute('href', 'https://rebuildup.dev/portfolio/my-web-2026');
		await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
		await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
			'content',
			/my-web-2026/,
		);
		await expect(page.locator('meta[name="twitter:card"]')).toBeAttached();
	});

	test('renders adjacent navigation (prev / next) for projects with neighbours', async ({
		page,
	}) => {
		await page.goto('/portfolio/multi-slicer');
		const nav = page.locator('nav[aria-labelledby="portfolio-section-adjacent"]');
		await expect(nav).toBeVisible();
		// At least one of prev/next resolves to a seeded public project.
		const links = nav.locator('a[href^="/portfolio/"]');
		await expect(links.first()).toBeVisible();
	});

	test('unknown slug → 404', async ({ page }) => {
		const res = await page.goto('/portfolio/totally-not-a-real-slug-xyz');
		expect(res?.status()).toBe(404);
	});
});

test.describe('portfolio — visibility boundary (same source as the page)', () => {
	// `fullyParallel: true` splits individual tests across workers, and each
	// worker would run this describe's `beforeAll`/`afterAll` against the ONE
	// shared local D1 (the row set is fixture state, not per-test state).
	// Serial keeps the fixture's insert/assert/delete in a single worker.
	test.describe.configure({ mode: 'serial' });
	// Issue #1639: the list the Worker renders is `snapshot ∪ D1`
	// (`src/portfolio/load.ts#cmsProjects ?? notionProjects()`), so a fixture
	// that only *writes* D1 proves nothing unless the read side is the same
	// source. These rows are written through the same driver the app's
	// `persistState` directory serves (`.tmp/d1state`, `scripts/_cloudflare/
	// identity.mjs`), pinned to the top of the ranking, and every assertion
	// below is a positive/negative pair on that single source.
	test.beforeAll(() => {
		d1Local(VISIBILITY_CLEANUP);
		d1Local(
			visibilityInsert(
				'vis_anchor',
				'vis-published-anchor',
				'Visibility Anchor (public)',
				'public',
				'published',
				1,
			),
		);
		d1Local(
			visibilityInsert(
				'vis_draft',
				'vis-draft-row',
				'Visibility Probe (draft)',
				'draft',
				'published',
				2,
			),
		);
		d1Local(
			visibilityInsert(
				'vis_unlisted',
				'vis-unlisted-row',
				'Visibility Probe (unlisted)',
				'unlisted',
				'published',
				3,
			),
		);
		d1Local(
			visibilityInsert(
				'vis_archived',
				'vis-archived-row',
				'Visibility Probe (archived)',
				'public',
				'archived',
				4,
			),
		);
	});

	test.afterAll(() => {
		d1Local(VISIBILITY_CLEANUP);
	});

	const INVISIBLE = [
		'Visibility Probe (draft)',
		'Visibility Probe (unlisted)',
		'Visibility Probe (archived)',
	];

	test('the public anchor is readable on the index, the facet and its detail route', async ({
		page,
	}) => {
		// Positive anchor: the same row must be reachable on all three surfaces,
		// otherwise the negative assertions below would pass on an empty page.
		await page.goto('/portfolio');
		await expect(
			page.getByRole('heading', { name: /Visibility Anchor \(public\)/ }).first(),
		).toBeVisible();

		await page.goto('/portfolio?facets=develop');
		await expect(
			page.getByRole('heading', { name: /Visibility Anchor \(public\)/ }).first(),
		).toBeVisible();

		const detail = await page.goto('/portfolio/vis-published-anchor');
		expect(detail?.status()).toBe(200);
		await expect(page.locator('h1')).toContainText('Visibility Anchor (public)');
	});

	test('draft / unlisted / archived never reach the index', async ({ page }) => {
		await page.goto('/portfolio');
		await expect(
			page.getByRole('heading', { name: /Visibility Anchor \(public\)/ }).first(),
		).toBeVisible();
		const body = await page.locator('main').textContent();
		for (const title of INVISIBLE) expect(body).not.toContain(title);
	});

	test('draft / unlisted / archived never reach the facet view', async ({ page }) => {
		await page.goto('/portfolio?facets=develop');
		await expect(
			page.getByRole('heading', { name: /Visibility Anchor \(public\)/ }).first(),
		).toBeVisible();
		const body = await page.locator('main').textContent();
		for (const title of INVISIBLE) expect(body).not.toContain(title);
	});

	test('draft / unlisted / archived are refused by their detail route', async ({ page }) => {
		for (const slug of ['vis-draft-row', 'vis-unlisted-row', 'vis-archived-row']) {
			const res = await page.goto(`/portfolio/${slug}`);
			expect(res?.status(), slug).toBe(404);
		}
	});

	test('negative control: demoting the anchor to draft hides it again', async ({ page }) => {
		// Proves the assertions above are decided by the visibility filter and
		// not by the fixture being absent: the same row, flipped to `draft`,
		// must disappear from the index and 404 on its detail route.
		d1Local(
			"UPDATE portfolio_project SET visibility = 'draft' WHERE slug = 'vis-published-anchor'",
		);
		try {
			await page.goto('/portfolio');
			const body = await page.locator('main').textContent();
			expect(body).not.toContain('Visibility Anchor (public)');
			const detail = await page.goto('/portfolio/vis-published-anchor');
			expect(detail?.status()).toBe(404);
		} finally {
			d1Local(
				"UPDATE portfolio_project SET visibility = 'public' WHERE slug = 'vis-published-anchor'",
			);
		}
	});
});

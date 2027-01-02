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
		await expect(h1).toHaveText('制作物');
		await expect(
			page.locator('nav[aria-label="見方 / Views"] [aria-current="page"]'),
		).toContainText('すべて');
	});

	test('renders the four-view hub and the published projects', async ({ page }) => {
		await page.goto('/portfolio');
		// The single-view navigation and multiple-facet controls are exclusive.
		const faces = page.locator('nav[aria-label="見方 / Views"] a');
		await expect(faces).toHaveCount(4);

		// Issue #1781 — the index lists the release selection only:
		// the three published works render, nothing else does.
		const tiles = page.locator('[data-portfolio-view="all"] > li');
		await expect(tiles).toHaveCount(3);
		await expect(page.locator('main')).toContainText('宇部高専キャンパスマップ');
		await expect(page.locator('main')).toContainText('REEL 2025');
	});

	test('toggling a facet updates the URL (?facets=...) and SSR state', async ({ page }) => {
		await page.goto('/portfolio');
		await expect(page.getByTestId('analytics-consent')).toBeVisible();
		await page.getByText('種類を複数選ぶ').click();
		await page.getByRole('link', { name: '開発を追加' }).click();

		await expect(page).toHaveURL(/[?&]facets=develop(&|$)/);
		await expect(page.locator('nav[aria-label="見方 / Views"]')).toHaveCount(0);
		// The active filter is stated in words, with the way back beside it.
		await expect(page.getByText(/絞り込み: 開発/)).toBeVisible();

		// Full reload — SSR must preserve the filter.
		await page.reload();
		await expect(page).toHaveURL(/[?&]facets=develop(&|$)/);
		await expect(page.locator('nav[aria-label="見方 / Views"]')).toHaveCount(0);
		await expect(page.getByText(/絞り込み: 開発/)).toBeVisible();

		// Sanity: the develop-only filter surfaces the published
		// develop-facet work (`ube-kosen-map`).
		const cards = page.locator('[data-portfolio-view="all"] > li');
		await expect(cards.first()).toBeVisible();
		await expect(page.locator('main')).toContainText('宇部高専キャンパスマップ');
		await page.getByRole('link', { name: '映像を追加' }).click();
		await expect(page).toHaveURL(/facets=develop(?:%2C|,)video/);
		await expect(page.getByText(/絞り込み: 開発 \/ 映像/)).toBeVisible();
		await page.goBack();
		await expect(page).toHaveURL(/[?&]facets=develop(&|$)/);
		await expect(page.getByRole('link', { name: '映像を追加' })).toBeVisible();
		await page.goForward();
		await expect(page.getByRole('link', { name: '映像を外す' })).toBeVisible();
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
	for (const width of [390, 1280]) {
		test(`legacy article fragments reach the published body at ${width}px`, async ({ page }) => {
			await page.setViewportSize({ width, height: 900 });
			for (const slug of ['ube-kosen-map', 'reel-2025', 'ugoita']) {
				await page.goto(`/portfolio/${slug}#portfolio-section-body`);
				const body = page.locator('#portfolio-section-body');
				await expect(body).toBeInViewport();
				await expect(body).toHaveAttribute('aria-label', '作品本文');
			}
		});
	}
	test('renders a published project with all first-viewport fields', async ({ page }) => {
		// Issue #1781 — `ugoita` is a bundled-snapshot (Notion) record,
		// so the assertion does not depend on local D1 seed rows. Its
		// authored body renders the Markdown sections.
		await page.goto('/portfolio/ugoita');
		// Status 200 + canonical h1 + 担当 + 時期 metadata.
		const h1 = page.locator('h1#portfolio-detail-heading');
		await expect(h1).toBeVisible();
		await expect(h1).toContainText('動いたっ');
		await expect(
			page.getByRole('definition').filter({ hasText: 'イラストのアニメーション制作' }),
		).toBeVisible();
		await expect(page.locator('dl dt:text("時期")')).toBeVisible();
		// Issue #1740 — the way back is the breadcrumb alone: no in-page
		// back link, no rights notice and no review-state marker. The
		// generated thumbnail still is gone; the selected video plays.
		await expect(page.locator('nav[aria-label="パンくず"] a[href="/portfolio"]')).toHaveCount(1);
		await expect(page.locator('main a[href="/portfolio"]')).toHaveCount(0);
		await expect(page.locator('main [data-evidence-status]')).toHaveCount(0);
		await expect(page.locator('main')).not.toContainText(
			/権利情報 未確認|掲載は記録された公開判断/,
		);
		await expect(page.locator('main iframe[src*="vcUXmDwI7PQ"]')).toBeInViewport({ ratio: 0.5 });

		// The authored body renders at least one section; empty
		// sections are omitted.
		const sections = page.locator('section[aria-labelledby^="portfolio-section-"]');
		await expect(sections.first()).toBeVisible();
	});

	for (const width of [390, 1280]) {
		test(`a video work opens its player without a preceding still at ${width}px`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 900 });
			await page.goto('/portfolio');
			await page.getByTestId('analytics-consent-deny').click();
			// 映像 view → search REEL → open REEL 2025.
			await page.locator('nav[aria-label="見方 / Views"] a').filter({ hasText: '映像' }).click();
			await expect(page).toHaveURL(/view=video/);
			await page.getByRole('searchbox', { name: '作品名' }).fill('REEL');
			await page.getByRole('button', { name: '検索', exact: true }).click();
			await expect(page).toHaveURL(/q=REEL/);
			const listUrl = page.url();
			await page.locator('[data-portfolio-view] a[href="/portfolio/reel-2025"]').first().click();
			await expect(page).toHaveURL(/\/portfolio\/reel-2025/);
			// The selected video must be centre-visible WITHOUT any
			// scroll: the deduplicated still and the removed notice no
			// longer push it below the fold, and nothing may overlay
			// its centre.
			const player = page.locator('main iframe[src*="8erghVxQKgg"]');
			await expect
				.poll(() =>
					player.evaluate((el) => {
						const b = el.getBoundingClientRect();
						return document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2) === el;
					}),
				)
				.toBe(true);
			await expect(player).toBeInViewport({ ratio: 0.5 });
			await expect(page.locator('main img[alt*="YouTubeサムネイル"]')).toHaveCount(0);
			await expect(page.locator('main')).not.toContainText('YouTubeサムネイル');
			// Back restores the filtered list exactly.
			await page.goBack({ waitUntil: 'domcontentloaded' });
			await expect(page).toHaveURL(listUrl);
			// The breadcrumb parent is the keyboard way back to the list.
			await page.goto('/portfolio/ugoita');
			const parent = page.locator('nav[aria-label="パンくず"] a[href="/portfolio"]');
			await expect(parent).toHaveCount(1);
			await parent.press('Enter');
			await expect(page).toHaveURL(/\/portfolio$/);
		});
	}

	test('emits canonical / OGP / Twitter metadata derived from the loader', async ({ page }) => {
		await page.goto('/portfolio/ugoita');
		// `canonical` always points at the production origin
		// (`https://rebuildup.dev/...`) — the localhost dev URL is
		// not the canonical surface. Issue #43 / ADR-0014.
		const canonical = page.locator('link[rel="canonical"]');
		await expect(canonical).toHaveAttribute('href', 'https://rebuildup.dev/portfolio/ugoita');
		await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
		await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /動いたっ/);
		await expect(page.locator('meta[name="twitter:card"]')).toBeAttached();
	});

	test('renders adjacent navigation (prev / next) for projects with neighbours', async ({
		page,
	}) => {
		// `ugoita` is a bundled-snapshot (Notion) record, so the assertion
		// does not depend on the Issue #76 skeleton seed rows — those are
		// local fixtures that must not leak into production-parity checks.
		await page.goto('/portfolio/ugoita');
		const nav = page.locator('nav[aria-labelledby="portfolio-section-adjacent"]');
		await expect(nav).toBeVisible();
		// At least one of prev/next resolves to a published project.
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
		'Visibility Anchor (public)',
		'Visibility Probe (draft)',
		'Visibility Probe (unlisted)',
		'Visibility Probe (archived)',
	];

	test('a public+published row outside the release selection never reaches the surface', async ({
		page,
	}) => {
		// Issue #1781 — `vis-published-anchor` passes every visibility
		// check yet is absent from `publication.json`, so the release
		// selection withholds it on all three surfaces. This is the
		// strongest form of the boundary: not "invisible rows are
		// hidden" but "only the selection publishes".
		await page.goto('/portfolio?view=development');
		await expect(page.getByRole('heading', { name: /Visibility Anchor \(public\)/ })).toHaveCount(
			0,
		);

		await page.goto('/portfolio?view=development&facets=develop');
		await expect(page.getByRole('heading', { name: /Visibility Anchor \(public\)/ })).toHaveCount(
			0,
		);

		const detail = await page.goto('/portfolio/vis-published-anchor');
		expect(detail?.status()).toBe(404);
	});

	test('the published selection is what the index actually lists', async ({ page }) => {
		// Positive control: if the selection filter became "de-index
		// everything", every negative assertion above would pass on an
		// empty page. The three published works must render.
		await page.goto('/portfolio');
		const body = await page.locator('main').textContent();
		expect(body).toContain('宇部高専キャンパスマップ');
		expect(body).toContain('REEL 2025');
	});

	test('draft / unlisted / archived never reach the index', async ({ page }) => {
		await page.goto('/portfolio');
		const body = await page.locator('main').textContent();
		for (const title of INVISIBLE) expect(body).not.toContain(title);
	});

	test('draft / unlisted / archived never reach the facet view', async ({ page }) => {
		await page.goto('/portfolio?view=development&facets=develop');
		await expect(page.locator('main')).toContainText('宇部高専キャンパスマップ');
		const body = await page.locator('main').textContent();
		for (const title of INVISIBLE) expect(body).not.toContain(title);
	});

	test('draft / unlisted / archived / unselected are refused by their detail route', async ({
		page,
	}) => {
		for (const slug of [
			'vis-draft-row',
			'vis-unlisted-row',
			'vis-archived-row',
			'vis-published-anchor',
		]) {
			const res = await page.goto(`/portfolio/${slug}`);
			expect(res?.status(), slug).toBe(404);
		}
	});
});

import { expect, test } from '@playwright/test';

/**
 * `/stack` route E2E (Issue #381).
 *
 * What this spec pins:
 *   1. the page renders 200 with its canonical heading and the
 *      committed stack sections;
 *   2. every item carries at least one evidence link that opens
 *      externally with `rel="noopener noreferrer"`;
 *   3. the undetermined contract holds — the GitHub Actions entry
 *      renders 「未確定」 rather than a guessed version;
 *   4. canonical + Open Graph metadata are the ones the route head
 *      declares.
 */

test.describe('stack — /stack reference', () => {
	test('renders the canonical heading and the committed sections', async ({ page }) => {
		const res = await page.goto('/stack');
		expect(res?.status()).toBe(200);

		await expect(page.locator('h1')).toHaveText('開発スタック / Stack');

		for (const section of [
			'runtime',
			'data',
			'styling',
			'quality',
			'biome',
			'delivery',
			'component-integration',
			// Issue #1297 — rejected/deferred alternatives live in their
			// own Exploration section, outside the adopted stack list.
			'exploration',
		]) {
			const list = page.locator(`[data-testid="stack-items-${section}"]`);
			await expect(list).toBeVisible();
			expect(await list.locator('li').count()).toBeGreaterThan(0);
		}

		// Spot-check committed entries.
		await expect(page.locator('[data-testid="stack-item-cloudflare-workers"]')).toContainText(
			'Cloudflare Workers',
		);
		await expect(page.locator('[data-testid="stack-item-biome"]')).toContainText('Biome');

		// Issue #383 — the delivery section names the real gate commands
		// and the sole production deploy authority.
		await expect(page.locator('[data-testid="stack-item-gate-fast"]')).toContainText(
			'validate:fast',
		);
		await expect(page.locator('[data-testid="stack-item-workers-builds"]')).toContainText(
			'Cloudflare Workers Builds',
		);
		await expect(page.locator('[data-testid="stack-item-infisical"]')).toContainText('Infisical');
	});

	test('renders the Biome settings table from biome.json and the code samples (Issue #382)', async ({
		page,
	}) => {
		await page.goto('/stack');

		// The settings table is resolved from the committed biome.json
		// at request time — the values the file declares must appear.
		// Issue #1297 — the dump is reference data, so it sits inside
		// a collapsed Disclosure; open it before reading the cells.
		const settings = page.locator('[data-testid="stack-settings-biome-config"]');
		await expect(settings).toBeVisible();
		await settings.locator('summary').click();
		await expect(settings).toContainText('formatter.lineWidth');
		await expect(settings).toContainText('100');
		await expect(settings).toContainText('javascript.formatter.trailingCommas');
		await expect(settings).toContainText('linter.rules.recommended');

		// The before/after pair and the compression comparison render
		// as labelled code blocks.
		const samples = page.locator('[data-testid="stack-samples-biome-format-sample"]');
		await expect(samples).toContainText('変換前');
		await expect(samples).toContainText('Biome 適用後');
		await expect(samples.locator('[data-code-block]')).toHaveCount(2);

		const comparison = page.locator('[data-testid="stack-samples-biome-compression-decision"]');
		await expect(comparison).toContainText('1行圧縮案');
		await expect(comparison.locator('[data-code-block]')).toHaveCount(2);
	});

	test('every evidence link opens externally and safely', async ({ page }) => {
		await page.goto('/stack');

		const evidenceLinks = page.locator('a[target="_blank"]');
		expect(await evidenceLinks.count()).toBeGreaterThan(0);
		for (const el of await evidenceLinks.all()) {
			await expect(el).toHaveAttribute('rel', 'noopener noreferrer');
			await expect(el).toHaveAttribute('href', /^https:\/\//);
		}
	});

	test('renders undetermined items as 未確定, never a guess', async ({ page }) => {
		await page.goto('/stack');

		const gha = page.locator('[data-testid="stack-item-github-actions"]');
		await expect(gha).toContainText('未確定');
	});

	test('distinguishes the component-integration check verdicts (Issue #510)', async ({ page }) => {
		await page.goto('/stack');

		// The example section cites the real CurrentProjects wiring.
		const preview = page.locator('[data-testid="stack-item-current-projects-preview"]');
		await expect(preview).toContainText('CurrentProjects.stories');

		// pass / not applicable verdicts are rendered as distinct
		// literal tokens, each carrying its data-status attribute.
		await expect(page.locator('[data-testid="stack-check-preview-same-sources"]')).toHaveAttribute(
			'data-status',
			'pass',
		);
		await expect(
			page.locator('[data-testid="stack-check-preview-route-identical-output"]'),
		).toHaveAttribute('data-status', 'not-applicable');
		// github-merge-parity is verified by src/home/now/loader/parity.test.ts;
		// other-locale-render is not-applicable (no per-locale routes exist).
		await expect(page.locator('[data-testid="stack-check-github-merge-parity"]')).toHaveAttribute(
			'data-status',
			'pass',
		);
		await expect(page.locator('[data-testid="stack-check-other-locale-render"]')).toHaveAttribute(
			'data-status',
			'not-applicable',
		);
	});

	test('sticky section index links every section and tracks position (Issue #1320)', async ({
		page,
	}) => {
		await page.goto('/stack');

		// `visibility: hidden` keeps the strip out of the a11y tree
		// until hydration measures scroll position, so select by
		// attribute rather than role.
		const spy = page.locator('nav[aria-label="Section index"]');
		await expect(spy).toBeAttached();

		// The strip is a wayfinding device: one anchor per committed
		// section, targeting the same ids the hero index uses.
		for (const section of [
			'runtime',
			'data',
			'styling',
			'quality',
			'biome',
			'delivery',
			'component-integration',
			'exploration',
		]) {
			await expect(spy.locator(`a[href="#stack-section-${section}"]`)).toHaveCount(1);
		}

		// At the top of the page the hero owns the reading band, so
		// the strip stays hidden; once a section heading crosses the
		// band it appears and marks that section current. The band is
		// the middle ~45%→30% slice of the viewport, so centre the
		// `biome` heading inside it deterministically.
		await expect(spy).toHaveAttribute('data-section-spy', 'hidden');
		await page.evaluate(() => {
			const el = document.getElementById('stack-section-biome');
			if (!el) return;
			const top = el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.375;
			window.scrollTo(0, top);
		});
		await expect(spy).toHaveAttribute('data-section-spy', 'visible', { timeout: 10_000 });
		await expect(spy.locator('a[aria-current="location"]')).toHaveAttribute(
			'href',
			'#stack-section-biome',
		);
	});

	test('emits the contracted canonical and Open Graph metadata', async ({ page }) => {
		await page.goto('/stack');
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
			'href',
			'https://rebuildup.dev/stack',
		);
		await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'website');
		await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
			'content',
			'https://rebuildup.dev/stack',
		);
	});
});

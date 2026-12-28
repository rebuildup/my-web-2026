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

		await expect(
			page.getByRole('heading', { level: 1, name: '開発スタック / Stack', exact: true }),
		).toBeVisible();
		await expect(
			page.getByText(
				'根拠へのリンクは GitHub の main ブランチを参照するため、配備時の版とは異なる場合があります。',
			),
		).toBeVisible();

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
		const formatDetails = page.getByTestId('stack-item-details-biome-format-sample');
		await formatDetails.locator('summary').click();
		const samples = formatDetails.getByTestId('stack-samples-biome-format-sample');
		await expect(samples).toBeVisible();
		await expect(samples).toContainText('変換前');
		await expect(samples).toContainText('Biome 適用後');
		await expect(samples.locator('[data-code-block]')).toHaveCount(2);

		const comparisonDetails = page.getByTestId('stack-item-details-biome-compression-decision');
		await comparisonDetails.locator('summary').click();
		const comparison = comparisonDetails.getByTestId('stack-samples-biome-compression-decision');
		await expect(comparison).toBeVisible();
		await expect(comparison).toContainText('1行圧縮案');
		await expect(comparison.locator('[data-code-block]')).toHaveCount(2);
	});

	test('every evidence link opens externally and safely', async ({ page }) => {
		await page.goto('/stack');

		const evidenceLinks = page.locator('ul[aria-label="根拠 source"] a');
		expect(await evidenceLinks.count()).toBeGreaterThan(0);
		for (const el of await evidenceLinks.all()) {
			await expect(el).toHaveAttribute('target', '_blank');
			await expect(el).toHaveAttribute('rel', 'noopener noreferrer');
			await expect(el).toHaveAttribute('href', /^https:\/\//);
		}
	});

	test('renders undetermined items as 未確定, never a guess', async ({ page }) => {
		await page.goto('/stack');

		const gha = page.locator('[data-testid="stack-item-github-actions"]');
		await expect(gha).toContainText('未確定');
	});

	test('shows the Now page evidence and qualified check statuses when opened', async ({ page }) => {
		await page.goto('/stack');

		const section = page.getByTestId('stack-section-component-integration');
		await expect(section.getByRole('heading', { name: '「現在地」のデータと表示' })).toBeVisible();
		const now = section.getByRole('link', { name: '現在地を見る', exact: true });
		await expect(now).toBeVisible();
		await expect(now).toHaveAttribute('href', '/now');

		const component = section.getByTestId('stack-item-details-current-projects-component');
		const source = component.getByRole('link', { name: 'Page.tsx', exact: true });
		await expect(source).toBeHidden();
		await component.locator('summary').click();
		await expect(component.getByText(/NowPage はプロジェクトの紹介/)).toBeVisible();
		await expect(source).toBeVisible();
		await expect(source).toHaveAttribute(
			'href',
			'https://github.com/rebuildup/my-web-2026/blob/main/src/routes/now/Page.tsx',
		);

		const preview = section.getByTestId('stack-item-details-current-projects-preview');
		await preview.locator('summary').click();
		const checks = preview.getByRole('list', { name: '検証状況', exact: true });
		await expect(checks.getByRole('listitem')).toHaveCount(2);
		const identical = checks.getByTestId('stack-check-preview-route-identical-output');
		await expect(identical.getByText('not applicable', { exact: true })).toBeVisible();
		await expect(identical).toHaveAttribute('data-status', 'not-applicable');
		const parity = checks.getByTestId('stack-check-github-merge-parity');
		await expect(parity.getByText('not run', { exact: true })).toBeVisible();
		await expect(parity).toHaveAttribute('data-status', 'not-run');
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

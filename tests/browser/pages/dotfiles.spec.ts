import { expect, test } from '@playwright/test';

/**
 * `/projects/dotfiles` — public introduction to `rebuildup/dotfiles`
 * (Issue #621).
 *
 * What this spec pins:
 *   - the route renders from the COMMITTED snapshot (no request-time
 *     GitHub call), so the page is available with the network down;
 *   - the authored boundary sections and every allowlisted README
 *     section are present;
 *   - the canonical URL and the page title are the published contract;
 *   - the README excerpt is rendered as text + links, never as raw
 *     Markdown/HTML;
 *   - the layout does not overflow horizontally at phone width.
 *
 * The status/robots half of the same route is proved by
 * `browser/seo-status.spec.ts` (`public-projects-dotfiles`), which reads
 * the shared SEO contract instead of restating the status here.
 */

const CANONICAL = 'https://rebuildup.dev/projects/dotfiles';
const GITHUB_REPO = 'https://github.com/rebuildup/dotfiles';
const PINNED_README =
	/^https:\/\/github\.com\/rebuildup\/dotfiles\/blob\/[0-9a-f]{40}\/README\.md$/;
const README_HEADINGS = [
	'設計原則',
	'リポジトリ構成',
	'エージェントランチャー',
	'エージェント設定の固定',
	'設計判断と調査',
];

test.describe('projects/dotfiles — committed snapshot rendering (#621)', () => {
	test('renders the introduction and its provenance', async ({ page }) => {
		const response = await page.goto('/projects/dotfiles');
		expect(response?.status()).toBe(200);

		await expect(page).toHaveTitle('dotfiles — rebuildup.dev');
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', CANONICAL);

		await expect(page.getByRole('heading', { level: 1, name: 'dotfiles' })).toBeVisible();
		await expect(
			page.getByText(
				'開発環境の設定をどう管理し、別のマシンでも使えるようにしているかを紹介します。',
			),
		).toBeVisible();

		const excerpt = page.getByRole('region', { name: '上流 README の抜粋' });
		const provenance = page.getByRole('region', { name: 'このページについて' });
		await excerpt
			.locator('summary')
			.filter({ hasText: /README の抜粋を読む（\d+ 節）/ })
			.click();
		await provenance
			.locator('summary')
			.filter({ hasText: /README @ [0-9a-f]{7} · 最終確認/ })
			.click();
		for (const heading of README_HEADINGS) {
			await expect(excerpt.getByRole('heading', { level: 3, name: heading })).toBeVisible();
		}

		const structure = page.getByRole('region', { name: '構造' });
		await expect(structure.getByRole('heading', { name: 'ユーザー設定' })).toBeVisible();
		await expect(
			structure.getByRole('link', { name: 'rebuildup/pc-setup', exact: true }),
		).toBeVisible();

		await expect(provenance.getByText('README commit', { exact: true })).toBeVisible();
		await expect(provenance.getByText('last verified', { exact: true })).toBeVisible();
		await expect(
			provenance.getByRole('link', { name: /^README\.md @ [0-9a-f]{7}$/ }),
		).toHaveAttribute('href', PINNED_README);
	});

	test('links from About to dotfiles and back, separating the published and latest README', async ({
		page,
	}) => {
		await page.goto('/about');
		const dotfiles = page.getByRole('link', { name: '開発環境の設定（dotfiles）', exact: true });
		await expect(dotfiles).toHaveAttribute('href', '/projects/dotfiles');
		await dotfiles.click();
		await expect(page).toHaveURL(/\/projects\/dotfiles$/);
		await expect(page.getByRole('link', { name: '掲載時の README', exact: true })).toHaveAttribute(
			'href',
			PINNED_README,
		);
		await expect(
			page.getByRole('link', { name: 'GitHub で最新版を見る', exact: true }),
		).toHaveAttribute('href', GITHUB_REPO);
		await expect(
			page.getByRole('link', { name: 'キーボード配列を見る', exact: true }),
		).toHaveAttribute('href', '/keyboard');
		const about = page.getByRole('link', { name: '自己紹介に戻る', exact: true });
		await expect(about).toHaveAttribute('href', '/about');
		await about.click();
		await expect(page).toHaveURL(/\/about$/);
	});

	test('renders README content as text and links, never as executable markup', async ({ page }) => {
		await page.goto('/projects/dotfiles');
		const html = await page.content();
		expect(html).not.toContain('<script>alert');
		expect(html).not.toContain('javascript:');
		expect(html).not.toContain('~/.gitconfig');
		expect(html).not.toContain('secrets.example');

		// The allowlisted excerpt must not leak raw Markdown syntax into
		// the rendered text.
		const main = page.locator('main');
		await expect(main).not.toContainText('## Layout');
		await expect(main).not.toContainText('```');
	});

	test('stays inside the viewport at phone width', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto('/projects/dotfiles');
		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - window.innerWidth,
		);
		expect(overflow).toBeLessThanOrEqual(1);
		await expect(page.getByRole('heading', { level: 1, name: 'dotfiles' })).toBeVisible();
	});
});

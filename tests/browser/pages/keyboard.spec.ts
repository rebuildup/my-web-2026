import { expect, test } from '@playwright/test';

/**
 * Keyboard reference — `/keyboard` (Issue #620).
 *
 * What this spec pins:
 *   1. the page renders 200 with its canonical heading;
 *   2. the committed snapshot is visible (macOS 12 layers, Windows 13 layers and 76 keys);
 *   3. platform and layer switching work with both pointer and keyboard
 *      (roving tabindex / Arrow keys);
 *   4. selecting a key exposes the raw Kanata form and the separated
 *      tap / hold branches;
 *   5. at phone width the document does not scroll horizontally and
 *      the diagram's own scroll region is the only overflow;
 *   6. provenance is on the page — repository, pinned ref and the
 *      pc-setup adoption status;
 *   7. canonical + Open Graph metadata are the ones the contract lists.
 */

test.describe('keyboard — /keyboard reference', () => {
	test('renders the canonical heading and the committed snapshot', async ({ page }) => {
		const res = await page.goto('/keyboard');
		expect(res?.status()).toBe(200);

		await expect(page.locator('h1')).toHaveText('キーボード配列');
		await expect(page.getByText('現在、配列を表示できません')).toHaveCount(0);

		const platforms = page.getByRole('tablist', { name: 'プラットフォーム' });
		await expect(platforms.getByRole('tab', { name: /macOS/ })).toHaveAttribute(
			'aria-selected',
			'true',
		);
		await expect(platforms.getByRole('tab', { name: /Windows/ })).toBeVisible();

		await expect(
			page.getByRole('tablist', { name: 'macOS のレイヤー' }).getByRole('tab'),
		).toHaveCount(12);
		await expect(
			page.getByRole('tablist', { name: 'Windows のレイヤー' }).getByRole('tab'),
		).toHaveCount(0);
	});

	test('switches platform and layer with pointer', async ({ page }) => {
		await page.goto('/keyboard');

		await page.getByRole('tab', { name: /Windows/ }).click();
		await expect(
			page.getByRole('tablist', { name: 'Windows のレイヤー' }).getByRole('tab'),
		).toHaveCount(13);
		await expect(page.locator('button[data-keyboard-key]')).toHaveCount(76);
		await expect(page.locator('button[data-keyboard-key="無変換"]')).toBeVisible();

		await page.getByRole('tab', { name: /^大西配列/ }).click();
		await expect(page.locator('button[data-keyboard-key="Space"]')).toBeVisible();
	});

	test('at phone width the hub → key selection updates the detail (Issue #1603 re-audit)', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto('/keyboard');

		// HUB selection: switch the platform, then pick a layer.
		await page.getByRole('tab', { name: /Windows/ }).click();
		const layerTabs = page.getByRole('tablist', { name: 'Windows のレイヤー' });
		await expect(layerTabs.getByRole('tab')).toHaveCount(13);
		await expect(page.locator('button[data-keyboard-key]')).toHaveCount(76);

		// Key selection: the detail panel answers with the key's own
		// action (raw form; tap / hold branches when the action is a
		// tap-hold).
		const detail = page.locator('[data-keyboard-detail]');
		await page.locator('button[data-keyboard-key="無変換"]').click();
		await expect(detail).toBeVisible();
		await expect(detail.locator('code').first()).not.toBeEmpty();
		const firstDetail = await detail.textContent();
		expect(firstDetail?.length).toBeGreaterThan(0);

		// A second key updates the detail — the panel tracks the
		// selection instead of staying on the first answer.
		await page.locator('button[data-keyboard-key="Space"]').click();
		await expect(detail).toBeVisible();
		const secondDetail = await detail.textContent();
		expect(secondDetail).not.toBe(firstDetail);
		await expect(detail).toContainText('@spco');
		await expect(detail).toContainText('HUB');
		await expect(detail).toContainText('tap 170ms / hold 180ms');
	});

	test('switches platform and layer with Arrow keys', async ({ page }) => {
		await page.goto('/keyboard');

		const macTab = page.getByRole('tab', { name: /macOS/ });
		await macTab.focus();
		await macTab.press('ArrowRight');
		await expect(page.getByRole('tab', { name: /Windows/ })).toHaveAttribute(
			'aria-selected',
			'true',
		);

		await page.getByRole('tab', { name: /macOS/ }).click();
		const onishiTab = page.getByRole('tab', { name: /^大西配列/ });
		await onishiTab.focus();
		await onishiTab.press('ArrowRight');
		await expect(page.getByRole('tab', { name: /^QWERTY/ })).toHaveAttribute(
			'aria-selected',
			'true',
		);
	});

	test('shows raw form plus separated tap / hold branches', async ({ page }) => {
		await page.goto('/keyboard');
		await page.locator('button[data-keyboard-key="Space"]').click();

		const detail = page.locator('[data-keyboard-detail]');
		await expect(detail).toBeVisible();
		await expect(detail.getByText('tap', { exact: true })).toBeVisible();
		await expect(detail.getByText('hold', { exact: true })).toBeVisible();
		await expect(detail).toContainText('tap 170ms / hold 180ms');
		await expect(detail.locator('code').first()).toContainText('@spco');
		await expect(detail).toContainText('tap-hold');
	});

	test('is readable at phone width without page-level horizontal scroll', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto('/keyboard');
		await expect(page.locator('h1')).toBeVisible();

		const overflow = await page.evaluate(() => ({
			document: document.documentElement.scrollWidth - document.documentElement.clientWidth,
			diagram: (() => {
				// The diagram's own scroll region is a labelled
				// `role="region"` element (`overflow-x: auto`), not a
				// `role="group"` element — the old selector matched
				// nothing, so this assertion read 0 and could not
				// distinguish "the diagram scrolls" from "the diagram
				// is missing". `ScrollRegion` renders `div[role=region]`
				// (a `<section>` is not on the keyboard-walk contract's
				// interactive tag list).
				const region = document.querySelector(
					'section[aria-label*="キー配置"], div[role="region"][aria-label*="キー配置"]',
				);
				return region ? region.scrollWidth - region.clientWidth : 0;
			})(),
		}));
		expect(overflow.document).toBeLessThanOrEqual(1);
		expect(overflow.diagram).toBeGreaterThan(0);
	});

	test('records provenance and the pc-setup adoption status', async ({ page }) => {
		await page.goto('/keyboard');
		const sources = page.locator('section[aria-labelledby$="-sources"]');
		await expect(sources).toContainText('mac/kanata-us.kbd');
		await sources.locator('summary').filter({ hasText: '出典と最終同期の一覧' }).click();

		const config = sources.getByRole('row').filter({ hasText: 'win/kanata-jis.kbd' });
		const configLink = config.getByRole('link', { name: 'rebuildup/key-map-kanata' });
		await expect(configLink).toBeVisible();
		const href = await configLink.getAttribute('href');
		const ref = href?.match(
			/^https:\/\/github\.com\/rebuildup\/key-map-kanata\/blob\/([a-f0-9]{40})\/win\/kanata-jis\.kbd$/,
		)?.[1];
		if (!ref) throw new Error(`Expected a commit-pinned Windows config link, got ${href}`);
		await expect(config.locator('code[title]')).toHaveAttribute('title', ref);
		await expect(config.locator('code[title]')).toHaveText(ref.slice(0, 12));

		const installerPath = 'platforms/windows-11/keyboard/installKanata.ps1';
		const installer = sources.getByRole('row').filter({ hasText: installerPath });
		await expect(installer.getByText(installerPath, { exact: true })).toBeVisible();
		await expect(installer.getByRole('link', { name: 'rebuildup/pc-setup' })).toHaveAttribute(
			'href',
			/^https:\/\/github\.com\/rebuildup\/pc-setup\/blob\/[a-f0-9]{40}\/platforms\/windows-11\/keyboard\/installKanata\.ps1$/,
		);
	});

	test('emits the contracted canonical and Open Graph metadata', async ({ page }) => {
		await page.goto('/keyboard');
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
			'href',
			'https://rebuildup.dev/keyboard',
		);
		await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'website');
		await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
			'content',
			'https://rebuildup.dev/keyboard',
		);
		await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
			'content',
			/キーボード配列/,
		);
	});
});

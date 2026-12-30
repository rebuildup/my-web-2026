import { expect, test } from '@playwright/test';

/**
 * Issue #1489 — the fixed companion must yield its resting corner to
 * the restored reaction card, which carries its own Melty
 * illustration (`data-pet-illustration` inside `data-pet-safe-area`).
 * A surface with its own illustration keeps the whole viewport clear,
 * so the sprite is hidden while the card is on screen and returns
 * when it is not. The companion mounts after hydration, so the
 * assertion lives in the browser. The 1280px viewport keeps the
 * reserved corner corridor, so the sprite is visible whenever no
 * illustration or content covers its rest position.
 */
const SPRITE = '[data-testid="pet-companion"]';

test('the fixed pet leaves the reaction card to its own illustration on /', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/', { waitUntil: 'domcontentloaded' });
	const sprite = page.locator(SPRITE);
	const card = page.locator('[data-reactions-target]');
	// The heading and share link stay on the page if optional
	// reactions are unavailable. An info button does not.
	const heading = card.getByRole('heading', {
		name: 'このページへのリアクション',
		exact: true,
	});
	const info = card.getByRole('button', { name: 'リアクションの記録について', exact: true });
	const unavailable = card.getByText('現在、リアクションを利用できません。', { exact: true });
	await expect(sprite).toBeAttached({ timeout: 15000 });
	await expect(sprite).toBeVisible();
	await expect(card.locator('img[src="/pets/melty/idle.webp"]')).toBeVisible();
	await expect(heading).toBeVisible();
	await expect(info.or(unavailable)).toBeVisible();
	// While the card's own illustration is on screen the companion
	// stays out of the way entirely.
	await heading.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
	await expect(sprite).toBeHidden();
	await expect(card.getByRole('link', { name: 'Xで共有', exact: true })).toBeVisible();
	// And it comes back once the illustrated surface leaves the
	// viewport.
	await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
	await expect(sprite).toBeVisible();
});

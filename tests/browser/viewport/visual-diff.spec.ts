/**
 * Visual-diff controls for the viewport gate (Issue #417).
 *
 * 「意図的破損のsnapshotに赤いdiffが出る」 is an acceptance criterion,
 * so it has to be demonstrated, not asserted in prose. This spec runs
 * three controls against the real `/` surface, each writing one JSON
 * record under `.tmp/viewport-controls/` that
 * `scripts/make-viewport-diff/grid-report.mjs` renders into the
 * committed grid:
 *
 *   1. `stability` — capture the page twice with nothing changed. The
 *      diff must stay inside `STABLE_MAX_RATIO`. This is the
 *      誤検知 guard: if an unchanged page produced a diff, every
 *      other cell in the report would be unreadable, so the failure
 *      mode is "the harness lies", not "the page moved".
 *   2. `breakage` — inject one deliberately broken layout rule and
 *      re-capture. The diff must exceed `MIN_BREAKAGE_RATIO`, the red
 *      overlay must show where it moved, AND the geometry judge in
 *      `./contract.ts` must reject the same page. The second half
 *      matters: a pixel gate that goes red while the layout contract
 *      still passes would mean the two layers disagree about what
 *      "broken" is.
 *   3. `viewport-shift` — the same page at 390px, against a 390px-wide
 *      CROP of the 1440px layout. Two viewports of different widths
 *      cannot be compared as whole rasters (`comparePng` refuses a
 *      size mismatch rather than comparing a corner), so the desktop
 *      side is cropped to the phone's raster size. The diff must
 *      exceed the floor, i.e. the responsive layout really does change
 *      between the two ends of the roster. A harness that reported
 *      "no difference" here would satisfy control 1 forever while
 *      detecting nothing.
 *
 * Why no committed pixel baseline
 * -------------------------------
 * A baseline captured on one host cannot be compared against another
 * host's capture without turning font and platform differences into
 * failures, which is the 誤検知 the Issue forbids. Both sides of
 * every comparison here are produced by the same browser build in the
 * same run, so a non-zero diff is attributable to the page. Committing
 * cross-machine baselines is recorded as an open decision in the PR
 * rather than half-implemented here.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { type Page, expect, test } from '@playwright/test';
import sharp from 'sharp';
import {
	MIN_BREAKAGE_RATIO,
	STABLE_MAX_RATIO,
	comparePng,
} from '../../../scripts/_viewport/diff.mjs';
import {
	VIEWPORTS,
	VIEWPORT_ROUTES,
	assertViewportLayout,
	observeCurrentDocument,
} from './contract.ts';

const SHOT_DIR = join('.tmp', 'viewport-screenshots');
const CONTROL_DIR = join('.tmp', 'viewport-controls');

/** The surface every control runs against — the Home roster entry. */
const HOME = VIEWPORT_ROUTES.find(
	(route) => route.path === '/',
) as (typeof VIEWPORT_ROUTES)[number];
const PHONE = VIEWPORTS[0];
const DESKTOP = VIEWPORTS[VIEWPORTS.length - 1];

/**
 * The injected breakage. One rule, unmistakable in a diff: the content
 * column AND the home ad slots (Issue #925 second pass — the mixed ad
 * units can occupy the first viewport at 390px, so a `main`-only
 * break can land below the capture and diff to zero) are forced to a
 * fixed 1600px, wider than every viewport in the roster. It is the
 * classic responsive defect this gate exists to catch — a
 * desktop-sized grid with no narrow-viewport fallback — expressed as
 * a single declaration so the control cannot drift into testing
 * something else.
 */
const BREAKAGE_CSS =
	'main, [data-testid="home-hero"], [data-testid="home-ad-leaderboard"], [data-testid="home-ad-linkcard"], [data-testid="home-ad-carousel"], [data-testid="home-ad-video"], [data-testid="home-ad-playable"], [data-testid="home-ad-rect"], [data-testid="home-ad-install"], [data-testid="home-ad-product"], [data-testid="home-ad-native"] { width: 1600px !important; max-width: none !important; }';

function recordControl(record: Record<string, unknown>): void {
	mkdirSync(CONTROL_DIR, { recursive: true });
	writeFileSync(join(CONTROL_DIR, `${record.id}.json`), `${JSON.stringify(record, null, 2)}\n`);
}

test.beforeAll(() => {
	mkdirSync('.tmp', { recursive: true });
	mkdirSync(SHOT_DIR, { recursive: true });
});

/** Capture options shared by every control so the rasters are comparable. */
const CAPTURE = {
	fullPage: false,
	animations: 'disabled' as const,
	caret: 'hide' as const,
};

/**
 * The analytics consent surface (Issue #495) is a fixed overlay that
 * mounts on every page after hydration. It is identical in both sides
 * of a comparison, so it cancels out pixel-for-pixel — but it also
 * enlarges the total raster, and on a 390px viewport its panel covers
 * enough of the page to dilute the deliberate `main` break below the
 * 1% floor (0.55% in CI run 39307989172, both retries). These controls
 * measure the roster layout, not the consent surface (that surface has
 * its own tests), so both captures are taken with it hidden. The style
 * has to be re-injected after every navigation; it is not persisted by
 * the browser.
 */
const HIDE_CONSENT_CSS =
	'[data-testid="analytics-consent"], [data-testid="analytics-consent-toggle"] { display: none !important; }';

/**
 * Freeze every animation and transition for the control captures.
 *
 * The stability control asserts that re-capturing an unchanged page
 * produces the same raster. The Home roster entry carries the pet
 * companion (Issue #274), a `position: fixed` overlay that reacts to
 * scroll and pointer movement, and the hero/ads run finite entrance
 * animations, so two captures can land on different animation phases.
 * Until Issue #1534 the controls captured with
 * `prefers-reduced-motion: reduce`, whose contract stopped motion
 * entirely; that contract is gone — every animation now plays
 * unconditionally — so the controls freeze motion explicitly instead.
 * The freeze is a capture-harness detail, not a page change: it is
 * injected, never shipped, and the breakage and viewport-shift
 * controls below still have to exceed their floors.
 */
const FREEZE_MOTION_CSS =
	'*, *::before, *::after { animation: none !important; transition: none !important; }';

/**
 * Settle the document before a raster is taken.
 *
 * The Home hero flow renders its cover strips as `loading="lazy"
 * decoding="async"` images at `opacity: 0.14` across the whole first
 * viewport. `waitUntil: 'load'` plus a fixed 300ms pause does NOT
 * cover them: measured on this roster, ~15 of 74 images are still
 * in flight at +300ms, and WHICH ones have decoded varies run to run
 * — so two captures of an unchanged page diff wherever a strip
 * happened to land mid-decode (CI run 49822802063, ratios
 * 0.034–0.060 against `STABLE_MAX_RATIO` 0.002). `img.complete` is
 * not enough either: it reports the FETCH, while `decoding="async"`
 * leaves the raster decode to the compositor, so a capture can still
 * land mid-decode (measured locally: ratios 0.31–0.53 with `complete`
 * waited, 0.0000 across repeated runs once `decode()` is awaited).
 * Promoting every image to eager, waiting for the fetches and
 * webfonts, then awaiting `decode()` makes the raster a function of
 * the page, not of scheduler timing. The wait is bounded: a hung
 * asset fails the capture instead of silently returning a raster
 * whose image state can change mid-test.
 */
async function settleCapture(page: Page): Promise<void> {
	// SSR also starts idle. Wait for the hydrated controls before checking the
	// sprite: CSS cannot stop the greeting timer from replacing the image.
	await page
		.getByTestId('analytics-consent')
		.or(page.getByTestId('analytics-consent-toggle'))
		.first()
		.waitFor({ state: 'attached', timeout: 15_000 });
	const restingPet = page.getByTestId('pet-companion').locator('img[src="/pets/melty/idle.webp"]');
	await restingPet.waitFor({ state: 'attached', timeout: 15_000 });
	await page.evaluate(() => {
		for (const image of document.images) {
			if (image.loading === 'lazy') image.loading = 'eager';
		}
	});
	await page.waitForFunction(
		() =>
			document.fonts.status === 'loaded' &&
			Array.from(document.images).every((image) => image.complete),
		undefined,
		{ timeout: 15_000 },
	);
	// `decode()` resolves once the bitmap is rasterised; raced against
	// a timer so a pathological asset cannot hang the evaluate call.
	await page.evaluate(() =>
		Promise.race([
			Promise.all(Array.from(document.images).map((image) => image.decode().catch(() => {}))),
			new Promise((resolve) => setTimeout(resolve, 10_000)),
		]),
	);
	// CSS `background-image` fetches are invisible to `document.images`:
	// the Home hero cover strips are `<span>` tiles whose bitmaps are
	// requested by the CSS loader (initiatorType `css`), so the waits
	// above can return while those rasters are still in flight — two
	// captures then diff exactly where a tile happened to land
	// mid-decode. Collect every computed background URL and wait until
	// the resource timeline reports a completed response for each.
	const backgroundUrls = await page.evaluate(() => {
		const urls = new Set<string>();
		for (const element of document.querySelectorAll('*')) {
			for (const match of getComputedStyle(element).backgroundImage.matchAll(
				/url\(["']?([^"')]+)["']?\)/g,
			)) {
				const url = match[1];
				if (url && !url.startsWith('data:')) urls.add(url);
			}
		}
		return [...urls];
	});
	if (backgroundUrls.length > 0) {
		await page.waitForFunction(
			(urls: string[]) =>
				urls.every((url) =>
					performance
						.getEntriesByName(url)
						.some((entry) => (entry as PerformanceResourceTiming).responseEnd > 0),
				),
			backgroundUrls,
			{ timeout: 15_000 },
		);
	}
	await restingPet.evaluate((image: HTMLImageElement) => image.decode(), undefined, {
		timeout: 15_000,
	});
}

/**
 * Freeze animated GIFs at their first frame for every capture in this
 * suite.
 *
 * `FREEZE_MOTION_CSS` stops CSS animations and transitions, but an
 * animated image's frames are decoded by the image pipeline, not the
 * animation engine — the Home hero repeats each cover tile twice, so
 * one animated cover produces two diff bands whose phase depends on
 * when each capture lands (measured locally and on CI: ratios
 * 0.006–0.022 against `STABLE_MAX_RATIO` 0.002, always inside the
 * hero/works tile regions). Serving the GIF's first frame as a PNG
 * keeps the tile visually identical while making the raster a function
 * of the page, not of decode timing. Non-image or unreadable bodies
 * fall back to the original response.
 */
async function freezeAnimatedGifs(page: Page): Promise<void> {
	await page.route('**/*.gif*', async (route) => {
		try {
			const response = await route.fetch();
			const body = await response.body();
			const png = await sharp(body, { animated: false }).png().toBuffer();
			await route.fulfill({
				response,
				body: png,
				headers: { ...response.headers(), 'content-type': 'image/png' },
			});
		} catch {
			await route.continue();
		}
	});
}

/** Navigate to the control surface and establish the shared capture state. */
async function openControlSurface(page: Page): Promise<void> {
	await page.goto(HOME.path, { waitUntil: 'load' });
	await page.addStyleTag({ content: `${HIDE_CONSENT_CSS}\n${FREEZE_MOTION_CSS}` });
	await settleCapture(page);
}

/**
 * The stability control asserts that re-capturing an unchanged page
 * produces the same raster. Motion is frozen by `FREEZE_MOTION_CSS`
 * (see its comment): since Issue #1534 there is no reduced-motion
 * opt-out, so the harness — not the visitor preference — supplies the
 * determinism this control needs. The expectation itself is unchanged,
 * and the breakage and viewport-shift controls below still have to
 * exceed their floors.
 */
test.describe('visual-diff controls', () => {
	test.use({ viewport: { width: PHONE.width, height: PHONE.height } });
	test.beforeEach(async ({ page }) => {
		await freezeAnimatedGifs(page);
	});

	test('an unchanged page compares equal to its own re-capture', async ({ page }) => {
		await openControlSurface(page);
		const baseline = await page.screenshot(CAPTURE);

		await page.reload({ waitUntil: 'load' });
		await page.addStyleTag({ content: `${HIDE_CONSENT_CSS}\n${FREEZE_MOTION_CSS}` });
		await settleCapture(page);
		const current = await page.screenshot(CAPTURE);

		const result = await comparePng(baseline, current);
		recordControl({
			id: 'stability',
			label: `${HOME.path} @${PHONE.width}px — 無変更の再キャプチャ`,
			expectation: `差分率 ≤ ${STABLE_MAX_RATIO}`,
			ratio: result.ratio,
			changedPixels: result.changedPixels,
			totalPixels: result.totalPixels,
			viewport: PHONE,
			verdict: result.stable ? 'stable' : 'unstable',
		});

		expect(
			result.ratio,
			`an unchanged ${HOME.path} capture must not differ from its re-capture`,
		).toBeLessThanOrEqual(STABLE_MAX_RATIO);
	});

	test('a deliberately broken layout produces a red diff the judge also rejects', async ({
		page,
	}) => {
		await openControlSurface(page);
		const baseline = await page.screenshot(CAPTURE);
		writeFileSync(join(SHOT_DIR, 'control-baseline-390.png'), baseline);

		await page.addStyleTag({ content: BREAKAGE_CSS });
		await page.waitForTimeout(300);
		const broken = await page.screenshot(CAPTURE);
		const result = await comparePng(baseline, broken);
		writeFileSync(join(SHOT_DIR, 'control-broken-390.png'), broken);
		writeFileSync(join(SHOT_DIR, 'control-diff-390.png'), result.overlayPng);

		// The geometry layer must agree with the pixel layer. Without
		// this line a red diff could come from a benign animation while
		// the layout contract stayed green.
		//
		// Measured in place, NOT through `observeLayout()`: that helper
		// navigates, which would throw away the injected stylesheet and
		// judge the healthy page instead of the broken one.
		const observation = await observeCurrentDocument(page, `${HOME.path}#broken`, 200);
		const rejected = (() => {
			try {
				assertViewportLayout(HOME, PHONE, observation);
				return null;
			} catch (error) {
				return error instanceof Error ? (error.message.split('\n')[0] ?? '') : String(error);
			}
		})();

		recordControl({
			id: 'breakage',
			label: `${HOME.path} @${PHONE.width}px — 意図的破損（main とヒーロー広告カードを 1600px に固定）`,
			expectation: `差分率 ≥ ${MIN_BREAKAGE_RATIO}`,
			ratio: result.ratio,
			changedPixels: result.changedPixels,
			totalPixels: result.totalPixels,
			viewport: PHONE,
			verdict: result.broken ? 'red-diff' : 'no-diff',
			judgeRejected: rejected !== null,
			judgeDetail: rejected,
			baselinePath: 'control-baseline-390.png',
			currentPath: 'control-broken-390.png',
			overlayPath: 'control-diff-390.png',
		});

		expect(rejected, 'the layout judge must reject the broken page').not.toBeNull();
		expect(
			result.ratio,
			'the deliberate layout break must show up as a diff above the breakage floor',
		).toBeGreaterThanOrEqual(MIN_BREAKAGE_RATIO);
	});

	test('the two ends of the roster do not look the same', async ({ page }) => {
		await openControlSurface(page);
		await page.setViewportSize({ width: PHONE.width, height: PHONE.height });
		await settleCapture(page);
		const phone = await page.screenshot(CAPTURE);

		writeFileSync(join(SHOT_DIR, 'control-phone-390.png'), phone);
		await page.setViewportSize({ width: DESKTOP.width, height: DESKTOP.height });
		await settleCapture(page);
		// Cropped to the phone raster so both sides of the comparison
		// are 390x844. The desktop layout centres a max-width column,
		// so this crop is mostly gutter — which is exactly the
		// difference the control is asserting.
		const desktopCrop = await page.screenshot({
			...CAPTURE,
			clip: { x: 0, y: 0, width: PHONE.width, height: PHONE.height },
		});
		writeFileSync(join(SHOT_DIR, 'control-desktop-crop-1440.png'), desktopCrop);

		const result = await comparePng(phone, desktopCrop);
		writeFileSync(join(SHOT_DIR, 'control-diff-viewport-shift.png'), result.overlayPng);
		recordControl({
			id: 'viewport-shift',
			label: `${HOME.path} — ${PHONE.width}px と ${DESKTOP.width}px（${PHONE.width}px に切り出し）の比較`,
			expectation: `差分率 ≥ ${MIN_BREAKAGE_RATIO}`,
			ratio: result.ratio,
			changedPixels: result.changedPixels,
			totalPixels: result.totalPixels,
			viewport: PHONE,
			verdict: result.broken ? 'red-diff' : 'no-diff',
			baselinePath: 'control-phone-390.png',
			currentPath: 'control-desktop-crop-1440.png',
			overlayPath: 'control-diff-viewport-shift.png',
		});

		expect(
			result.ratio,
			`${HOME.path} must render differently at ${PHONE.width}px and ${DESKTOP.width}px`,
		).toBeGreaterThanOrEqual(MIN_BREAKAGE_RATIO);
	});
});

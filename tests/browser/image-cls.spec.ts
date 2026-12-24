import { type Page, expect, test } from '@playwright/test';
import {
	BOX_EPSILON_PX,
	CLS_BUDGET,
	CPU_THROUGHPLE_RATE,
	IMAGE_CLS_ROUTE,
	IMAGE_RESPONSE_DELAY_MS,
	LAYOUT_SHIFT_INIT_SCRIPT,
	LAZY_SCOPE_FIXTURE,
	LAZY_SCOPE_IMAGE,
	LAZY_SCOPE_IMG_SELECTOR,
	LAZY_SCOPE_REGION_SELECTOR,
	LAZY_SCOPE_SENTINEL_SELECTOR,
	LAZY_SCOPE_SIZE,
	readDocumentBox,
	readLayoutShift,
	regionSentinelOffset,
	sleep,
	stripImageReservation,
} from '../../scripts/lib/runtime/image-cls.mjs';

/**
 * Image CLS regression surface (Issue #486).
 *
 * The unit tests in `PortfolioMedia.client.test.tsx` assert the DOM
 * half of the reservation contract (the `width` / `height`
 * attributes exist). This spec asserts the half that only a real
 * layout engine can answer: with a late, throttled image fetch, does
 * the reserved box actually keep its height, and does anything below
 * it move?
 *
 * Target: `/design-system/fixtures` (IMAGE_CLS_ROUTE), its `#design-system-image`
 * section (「画像の枠」), which renders the PRODUCTION
 * `PortfolioMediaFigure` with fixture rows. `/portfolio`
 * itself cannot be used — `composeMediaUrl` returns `null` until the
 * R2 public custom domain is bound, and `MEDIA_PUBLIC_BASE_URL` is a
 * production-only var, so every local render there takes the
 * placeholder branch and proves nothing about the `<img>`.
 *
 * Conditions (delay / CPU throttle / budget) live in
 * `scripts/lib/runtime/image-cls.mjs`, which this gate is now the only
 * consumer of (the evidence renderer was removed in Issue #1619).
 *
 * Scope: local runs only in practice — the section ships with this
 * change, and `playwright.config.ts` runs every non-`prod-*` spec
 * against whatever `PLAYWRIGHT_BASE_URL` points at.
 */

type Measurement = {
	cls: { total: number; scoped: number; entries: unknown[]; error: string | null };
	boxBefore: { width: number; height: number } | null;
	boxAfter: { width: number; height: number } | null;
	sentinelBefore: { x: number; y: number } | null;
	sentinelAfter: { x: number; y: number } | null;
	decodedBefore: boolean;
	/** region-top → sentinel offset, before and after the decode. */
	offsetBefore: number;
	offsetAfter: number;
};

/**
 * Fail loudly when a box could not be measured.
 *
 * A missing bounding box means the locator resolved nothing, and a
 * spec that then compares `undefined` heights would quietly pass on
 * `NaN` comparisons. The measurement is the deliverable here, so a
 * measurement that did not happen is an error, not a 0.
 */
function requireBoxes(measurement: Measurement): {
	before: { width: number; height: number };
	after: { width: number; height: number };
	sentinelBefore: { x: number; y: number };
	sentinelAfter: { x: number; y: number };
} {
	const { boxBefore, boxAfter, sentinelBefore, sentinelAfter } = measurement;
	if (!boxBefore || !boxAfter || !sentinelBefore || !sentinelAfter) {
		throw new Error(`image CLS measurement produced no boxes: ${JSON.stringify(measurement)}`);
	}
	return { before: boxBefore, after: boxAfter, sentinelBefore, sentinelAfter };
}

/**
 * Drive one measurement pass.
 *
 * `stripReservation` emulates the pre-#486 rendering (see
 * `stripImageReservation`). The strip runs AFTER the page has loaded
 * and IMMEDIATELY BEFORE the box is read, for two reasons:
 *
 *   1. React re-applies the inline `aspect-ratio` during hydration, so
 *      a strip performed against the pre-hydration DOM can be
 *      silently undone a few milliseconds later.
 *   2. A decoded image carries its own ratio, so stripping after the
 *      bytes land is a no-op — a measurement that would report "no
 *      regression" for a component that never had a reservation.
 *
 * `decodedBefore` records which of those two the run actually hit. It
 * is asserted, not logged: measuring a box that is already decoded is
 * the failure mode that makes a CLS gate decorative.
 */
async function measure(
	page: Page,
	options: { stripReservation?: boolean } = {},
): Promise<Measurement> {
	await page.addInitScript({ content: LAYOUT_SHIFT_INIT_SCRIPT });
	// Delay only the fixture raster the lazy cell requests. The rest of
	// the page (HTML, CSS, the eager cover) is untouched so the
	// measurement isolates the lazy path.
	await page.route(`**${LAZY_SCOPE_IMAGE}`, async (route) => {
		await sleep(IMAGE_RESPONSE_DELAY_MS);
		await route.continue();
	});

	const client = await page.context().newCDPSession(page);
	await client.send('Emulation.setCPUThrottlingRate', { rate: CPU_THROUGHPLE_RATE });

	// NO fragment in the measurement URL. `#design-system-image` scrolls
	// the lazy cell into range during the initial navigation, so Chromium
	// starts the fetch before the run controls anything and the
	// "before decode" state below is gone. The scroll is done explicitly
	// below instead.
	await page.goto(IMAGE_CLS_ROUTE);
	const img = page.locator(LAZY_SCOPE_IMG_SELECTOR);
	await img.waitFor({ state: 'attached' });

	// Let the web fonts settle BEFORE the lazy fetch is triggered.
	// Doing it afterwards would spend part of IMAGE_RESPONSE_DELAY_MS
	// waiting on a font download, and the "before decode" read would
	// land after the image had already decoded. `figureSentinelGap`
	// makes this belt-and-braces rather than load-bearing.
	await page.evaluate(() => document.fonts.ready.then(() => true));

	// Scrolling is what makes the lazy fetch start; the response is
	// then held for IMAGE_RESPONSE_DELAY_MS.
	await img.scrollIntoViewIfNeeded();

	if (options.stripReservation) {
		const state = await stripImageReservation(page);
		expect(state, 'the lazy <img> was not found — the measurement would be vacuous').not.toBeNull();
		expect(state?.src, 'the lazy <img> has no src to strip').not.toBeNull();
		expect(state?.hasWidth, 'width attribute came back (hydration re-applied it?)').toBe(false);
		expect(state?.hasHeight, 'height attribute came back (hydration re-applied it?)').toBe(false);
		expect(state?.aspectRatio, 'inline aspect-ratio came back').toBe('');
		expect(state?.decoded, 'the image decoded before the strip — nothing was measured').toBe(false);
	}

	// The box must be readable while the bytes are still in flight: a
	// 0px-tall box here is exactly the regression.
	const decodedBefore = await img.evaluate(
		(node) => node instanceof HTMLImageElement && node.complete && node.naturalWidth > 0,
	);
	// Document coordinates, not viewport coordinates — see
	// `readDocumentBox`: a scroll delta is not a layout shift.
	const boxBefore = await readDocumentBox(img);
	const sentinel = page.locator(LAZY_SCOPE_SENTINEL_SELECTOR);
	const sentinelBefore = await readDocumentBox(sentinel);
	const regionBefore = await readDocumentBox(page.locator(LAZY_SCOPE_REGION_SELECTOR));

	await page.waitForFunction(
		(selector) => {
			const node = document.querySelector(selector);
			return node instanceof HTMLImageElement && node.complete && node.naturalWidth > 0;
		},
		LAZY_SCOPE_IMG_SELECTOR,
		{ timeout: 20_000 },
	);

	const boxAfter = await readDocumentBox(img);
	const sentinelAfter = await readDocumentBox(sentinel);
	const regionAfter = await readDocumentBox(page.locator(LAZY_SCOPE_REGION_SELECTOR));
	// Let the compositor settle so the load-time shift, if any, has
	// been delivered to the observer before it is read.
	await sleep(250);
	const cls = await readLayoutShift(page);
	await client.send('Emulation.setCPUThrottlingRate', { rate: 1 });

	return {
		cls,
		boxBefore,
		boxAfter,
		sentinelBefore,
		sentinelAfter,
		decodedBefore,
		offsetBefore: regionSentinelOffset(regionBefore, sentinelBefore),
		offsetAfter: regionSentinelOffset(regionAfter, sentinelAfter),
	};
}

test.describe('image layout contract (/design-system/fixtures — image box)', () => {
	test('every fixture cell renders the component that ships in production', async ({ page }) => {
		const res = await page.goto(`${IMAGE_CLS_ROUTE}#design-system-image`);
		expect(res?.status()).toBe(200);
		await expect(page.locator('h1#design-system-fixtures-title')).toBeVisible();
		for (const id of [LAZY_SCOPE_FIXTURE, 'eager-cover', 'placeholder', 'unknown-size']) {
			await expect(page.locator(`[data-cls-fixture="${id}"]`)).toHaveCount(1);
		}
	});

	test('the <img> declares its intrinsic size and lazy-loads (width/height / loading / srcset)', async ({
		page,
	}) => {
		await page.goto(`${IMAGE_CLS_ROUTE}#design-system-image`);

		const lazy = page.locator(LAZY_SCOPE_IMG_SELECTOR);
		await expect(lazy).toHaveAttribute('width', String(LAZY_SCOPE_SIZE.width));
		await expect(lazy).toHaveAttribute('height', String(LAZY_SCOPE_SIZE.height));
		await expect(lazy).toHaveAttribute('loading', 'lazy');
		await expect(lazy).toHaveAttribute('decoding', 'async');
		await expect(lazy).toHaveAttribute('alt', /CLS fixture/);

		// `srcset` / `sizes` are measured, not assumed: this repository
		// has no variant pipeline behind them (see
		// `docs/verification/perf/README.md`), so the element must NOT
		// claim a rendition set that nothing would ever produce. When a
		// pipeline is added, this assertion is the line that changes.
		expect(await lazy.getAttribute('srcset')).toBeNull();
		expect(await lazy.getAttribute('sizes')).toBeNull();

		const eager = page.locator('[data-cls-fixture="eager-cover"] img');
		await expect(eager).toHaveAttribute('loading', 'eager');
		await expect(eager).toHaveAttribute('width', '1600');
		await expect(eager).toHaveAttribute('height', '900');

		// A row with no measured size degrades to "no reservation"
		// rather than to `width="0"` or a forced (distorting) ratio.
		const unknown = page.locator('[data-cls-fixture="unknown-size"] img');
		expect(await unknown.getAttribute('width')).toBeNull();
		expect(await unknown.getAttribute('height')).toBeNull();

		// The placeholder frame reserves the same ratio the image used,
		// so the error swap cannot change the box.
		const placeholder = page.locator('[data-cls-fixture="placeholder"] figure[role="img"]');
		await expect(placeholder).toHaveCount(1);
		expect(await placeholder.evaluate((node) => getComputedStyle(node).aspectRatio)).toMatch(
			/1600\s*\/\s*900/,
		);
	});

	test('a late lazy image keeps its reserved height — no layout shift (#486 AC1)', async ({
		page,
	}) => {
		const measurement = await measure(page);
		const boxes = requireBoxes(measurement);

		expect(measurement.cls.error).toBeNull();
		// The measurement only counts if the box was read before the
		// bytes landed.
		expect(measurement.decodedBefore).toBe(false);

		// The box already has its final height BEFORE the bytes arrive…
		expect(boxes.before.height).toBeGreaterThan(BOX_EPSILON_PX);
		// …is unchanged by the decode…
		expect(Math.abs(boxes.after.height - boxes.before.height)).toBeLessThanOrEqual(BOX_EPSILON_PX);
		// …and the content below it is not pushed by it.
		expect(Math.abs(measurement.offsetAfter - measurement.offsetBefore)).toBeLessThanOrEqual(
			BOX_EPSILON_PX,
		);

		expect(measurement.cls.scoped).toBeLessThanOrEqual(CLS_BUDGET);
	});

	test('the measurement can still detect the regression (false-green guard)', async ({ page }) => {
		// Without this test the gate above is worthless: a spec that
		// reports 0 because nothing was ever measured would pass the
		// same way. Stripping the reservation reproduces the pre-#486
		// DOM, and the SAME conditions must then produce a shift.
		const measurement = await measure(page, { stripReservation: true });
		const boxes = requireBoxes(measurement);

		expect(measurement.cls.error).toBeNull();
		expect(measurement.decodedBefore).toBe(false);

		// The broken rendering collapses the box while the image is in
		// flight and then grows it back to the same height.
		//
		// Issue #1323 — #1295 gave every cover a 1px hairline border,
		// so the stripped box collapses to its border box (2px), not
		// to 0. The guard's claim is unchanged: no RESERVED height
		// remains — the floor is the frame, not space the image will
		// need, so it is measured rather than hard-coded.
		const collapsedFloorPx = await page.locator(LAZY_SCOPE_IMG_SELECTOR).evaluate((node) => {
			const style = getComputedStyle(node);
			return Number.parseFloat(style.borderTopWidth) + Number.parseFloat(style.borderBottomWidth);
		});
		expect(boxes.before.height).toBeLessThanOrEqual(collapsedFloorPx + BOX_EPSILON_PX);
		expect(boxes.after.height).toBeGreaterThan(boxes.before.height + 1);

		// And the sentinel below it was pushed down by that growth.
		expect(measurement.offsetAfter).toBeGreaterThan(measurement.offsetBefore + 1);
		expect(measurement.cls.scoped).toBeGreaterThan(0);
	});
});

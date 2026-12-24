import { expect, test } from '@playwright/test';
import { keyLinesFor, PAGES } from '../../../scripts/layout/key-lines.mjs';

/**
 * The coordinate contract, asserted in CI (Issue #1657).
 *
 * `scripts/layout/audit-check.mjs` measures every public surface and
 * prints the numbers the verification documents quote, but nothing ran
 * it: it was a `package.json` script with no caller — in `validate:fast`
 * (offline, read-only), in `validate:integration` (no preview server) or
 * in this suite. A gate nobody runs is not a gate, and the property it
 * guards is the one the owner rejected the released build over: a list
 * page drawing its content off Home's edge.
 *
 * This spec gives the same declaration a caller that CI already starts:
 * Playwright's `webServer` boots the preview build, so the coordinates
 * are measured against the bytes that would ship. The surface list and
 * the key-line expression are imported from `scripts/layout/key-lines.mjs`
 * — the spec and the measurement cannot describe the contract
 * differently.
 *
 * Measured here: 1280 and 390, the two widths the owner reviews and the
 * two the portfolio canvas spec already pins (1440 is an arithmetic twin
 * of 1280 — `keyLinesFor` derives both from the same expression — and is
 * covered by the captured artefact).
 *
 * What this spec decides (machine-checked)
 *   - every visible `<h2>` sits on one of the two documented key lines,
 *   - a surface declared `sections: true` has at least one, so the
 *     assertion above is never true of the empty set,
 *   - a surface declared `sections: false` still has none (a title that
 *     appears without the declaration being updated fails here),
 *   - no surface scrolls horizontally.
 *
 * What this spec does not decide (human evaluation)
 *   - whether the composition on those coordinates reads well; that is
 *     the capture review (evidence branch) and the owner's read.
 */

const WIDTHS = [
	{ name: '1280', width: 1280, height: 900 },
	{ name: '390', width: 390, height: 844 },
];

for (const vp of WIDTHS) {
	test.describe(`key lines at ${vp.name}`, () => {
		test.use({ viewport: { width: vp.width, height: vp.height } });

		for (const subject of PAGES) {
			test(`${subject.path} ${subject.sections ? 'places' : 'has no'} section titles on a documented key line`, async ({
				page,
			}) => {
				await page.goto(subject.path);
				await page.evaluate(() => document.fonts.ready);

				const measured = await page.evaluate(() => {
					const headings = [...document.querySelectorAll('h2')].filter((h) => {
						const r = h.getBoundingClientRect();
						// The 1x1 sr-only box is a landmark name, not a section title.
						return r.width > 1 && r.height > 1;
					});
					return {
						xs: headings.map((h) => Math.round(h.getBoundingClientRect().x)),
						overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
					};
				});

				expect(
					measured.overflow,
					`${subject.path} must not scroll horizontally`,
				).toBeLessThanOrEqual(1);

				if (!subject.sections) {
					expect(
						measured.xs,
						`${subject.path} is declared title-free: ${subject.why}`,
					).toHaveLength(0);
					return;
				}

				const { allowed } = keyLinesFor(vp.width);
				expect(measured.xs.length, `${subject.path} must carry a section title`).toBeGreaterThan(0);
				const offKey = measured.xs.filter((x) => !allowed.some((k) => Math.abs(x - k) <= 1));
				expect(
					offKey,
					`${subject.path}: every section title sits on one of ${allowed.join('/')}`,
				).toEqual([]);
			});
		}
	});
}

/**
 * The coordinate contract every public surface obeys (Issue #1657).
 *
 * One declaration, read by BOTH the measurement (`scripts/layout/audit-check.mjs`)
 * and the regression spec (`tests/browser/layout/key-lines.spec.ts`), so a
 * surface can never be described one way in a report and asserted another
 * way in CI.
 */

/** The page gutter ramp, declared once on `:root` (`panda.config.ts`). */
export function gutterFor(width) {
	return width >= 1024 ? 32 : width >= 768 ? 24 : 16;
}

/**
 * The two documented key lines, derived from the SAME expression the
 * tokens use: `max-width: min(<measure>, calc(100% - var(--gutter) * 2))`.
 *
 * `measureX` is the reading measure (`sizes.measure`, 800px) and `pageX`
 * the page canvas (`sizes.page`, 1024px). Below 800px wide both collapse
 * onto the gutter, which is what makes 390 report x=16 for every page.
 */
export function keyLinesFor(width) {
	const gutter = gutterFor(width);
	const measureX = Math.round((width - Math.min(800, width - gutter * 2)) / 2);
	const pageX = Math.round((width - Math.min(1024, width - gutter * 2)) / 2);
	return { gutter, measureX, pageX, allowed: [...new Set([gutter, measureX, pageX])] };
}

/**
 * The audited surfaces, each declaring whether it owns SECTION titles.
 *
 * `sections: true` means "this page carries at least one `<h2>` inside
 * `<main>`, and every one of them must sit on a documented key line";
 * `sections: false` means "this page has no section titles BY CONTRACT",
 * and the entry has to say why. Both directions are asserted, because a
 * page that silently lost its section titles used to pass this gate
 * vacuously: with no `<h2>` there was nothing to place on a key line, so
 * "every title is on a key line" was true of the empty set. That is the
 * fail-open shape the gate exists to prevent — the owner's finding was
 * precisely that a LIST page drew its content off Home's edge, and the
 * worst-hit list page has no `<h2>` at all.
 */
export const PAGES = [
	{
		path: '/',
		sections: false,
		why: 'Home composes its own shell: its panels are labelled by the hero and the section marks, and the two h2 it ships are 1x1 sr-only landmark names; its coordinates are pinned by the Home evidence captures and the hero composition, not by a section-title key line',
	},
	{ path: '/about', sections: true },
	// The catalogue / detail surfaces (Issue #1657): a LIST page is
	// audited on the same coordinate gate as prose, because the owner's
	// finding was that a list drew its text a gutter right of Home —
	// the width of a reading column is a type decision, the EDGE it
	// starts on is the page's.
	{ path: '/contact', sections: true },
	{
		path: '/portfolio',
		sections: false,
		why: 'one <h1> plus a view label owns the catalogue; its canvas is pinned to 1024 @1280/1440 and 358 @390 by tests/browser/portfolio/views.spec.ts, which is a stricter assertion than a key-line match on a section title',
	},
	{ path: '/portfolio/my-web-2026', sections: true },
	{ path: '/tools', sections: true },
	{
		path: '/tools/prototype',
		sections: false,
		why: 'the Tool owns the viewport inside its iframe (Issue #911); the host supplies chrome only, so there is no host-side section title to place',
	},
	// The long-tail content pages joined the gate with the /stack
	// heading-scale fix (Issue #1618 / #1595): `#1618` retired the
	// 40px page title, and a page that kept its own face was only
	// findable by opening it. These are the pages the owner reviews on
	// PC 1280 / SP 390, so the gate now covers exactly that set.
	{ path: '/stack', sections: true },
	{ path: '/now', sections: true },
	{ path: '/activity', sections: true },
	{ path: '/keyboard', sections: true },
	{ path: '/links', sections: true },
	{ path: '/commission', sections: true },
	{ path: '/privacy', sections: true },
	{ path: '/projects/dotfiles', sections: true },
	// '/design-system' is deliberately NOT audited for the coordinate
	// gate: it is a specimen sheet (a matrix of swatch / type / spacing
	// rows on its own composition grid, x=533 @1280), not a public
	// content page, and Issue #1321 owns the decision about how small
	// the public specimen should become. Asserting a reading-measure key
	// line on a matrix would either weaken the gate for every real page
	// or force the specimen into a column its content does not have.
	// Line-break / overflow gates on it are covered by the design-system
	// contract test instead.
];

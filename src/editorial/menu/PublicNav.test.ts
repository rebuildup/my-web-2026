import { describe, expect, it } from 'vitest';
import { NAV_STRIP_QUERY, PUBLIC_NAV_ITEMS, isActiveRoute } from './PublicNav.tsx';

/**
 * `isActiveRoute` — pure predicate powering the nav's `aria-current`
 * attribute (Issue #168).
 *
 * The contract:
 *   - `/` is active only when the current path is exactly `/`
 *     (otherwise every page would highlight Home as well).
 *   - `/<segment>` is active when the current path is exactly the
 *     segment OR starts with `/<segment>/`. This covers both
 *     `/tools` and `/tools/prototype`.
 *
 * The predicate is the public, observable part of the nav — the
 * rest of the component is presentational chrome over it. Keeping
 * the predicate pure and exported lets the entire surface be unit
 * tested without rendering React.
 */
describe('isActiveRoute — public nav active-route predicate', () => {
	it('highlights / only when the path is exactly /', () => {
		expect(isActiveRoute('/', '/')).toBe(true);
		expect(isActiveRoute('/portfolio', '/')).toBe(false);
		expect(isActiveRoute('/tools', '/')).toBe(false);
		expect(isActiveRoute('/about', '/')).toBe(false);
		expect(isActiveRoute('/contact', '/')).toBe(false);
		expect(isActiveRoute('/admin', '/')).toBe(false);
	});

	it('highlights /portfolio for the list and the slug detail', () => {
		expect(isActiveRoute('/portfolio', '/portfolio')).toBe(true);
		expect(isActiveRoute('/portfolio/aurorae', '/portfolio')).toBe(true);
		expect(isActiveRoute('/portfolio/aurorae/deep', '/portfolio')).toBe(true);
	});

	it('does NOT highlight /portfolio for /portfolioxyz (no separator)', () => {
		// Prefix-matching must require the `/` separator so
		// `/portfolioxyz` does not falsely light up Portfolio.
		expect(isActiveRoute('/portfolioxyz', '/portfolio')).toBe(false);
	});

	it('highlights /tools for the index and any tool slug', () => {
		expect(isActiveRoute('/tools', '/tools')).toBe(true);
		expect(isActiveRoute('/tools/prototype', '/tools')).toBe(true);
		expect(isActiveRoute('/tools/text-counter', '/tools')).toBe(true);
	});

	it('highlights /about and /contact for the exact segment', () => {
		expect(isActiveRoute('/about', '/about')).toBe(true);
		expect(isActiveRoute('/contact', '/contact')).toBe(true);
		expect(isActiveRoute('/about/me', '/about')).toBe(true);
		expect(isActiveRoute('/contact/me', '/contact')).toBe(true);
	});

	it('does not cross-match unrelated segments', () => {
		expect(isActiveRoute('/tools', '/portfolio')).toBe(false);
		expect(isActiveRoute('/about', '/contact')).toBe(false);
		expect(isActiveRoute('/portfolio', '/about')).toBe(false);
	});

	it('PUBLIC_NAV_ITEMS covers the documented canonical roster', () => {
		const targets = PUBLIC_NAV_ITEMS.map((i) => i.to);
		expect(targets).toEqual(['/', '/portfolio', '/tools', '/about', '/contact', '/design-system']);
	});
});

/**
 * Issue #777 — the desktop strip's collapse rule.
 *
 * The bug the rule exists to prevent is a *text-size* bug: at the
 * reader's 110% text size the six-item strip needed more room than the
 * 1024px bar had, and `flex-wrap` split it into two rows. A viewport
 * `@media` query cannot see that, because its `em` resolves against the
 * initial font size and keeps reporting the same pixel width while the
 * labels grow. The rule must therefore be a CONTAINER query measured in
 * `em`; this test pins both halves of that decision so a future edit
 * cannot quietly reintroduce the viewport variant.
 */
describe('NAV_STRIP_QUERY — desktop strip collapse rule', () => {
	it('is a container query, so it tracks the nav font size rather than the viewport', () => {
		expect(NAV_STRIP_QUERY).toMatch(/^@container\s*\(min-width:\s*[\d.]+em\)$/);
	});

	it('is not a @media query and is not expressed in px', () => {
		expect(NAV_STRIP_QUERY).not.toContain('@media');
		expect(NAV_STRIP_QUERY).not.toContain('px');
	});

	it('collapses below the width the six-item roster needs at 100% text size', () => {
		// 44em >= the measured 673px of chrome (six labels + brand + row
		// gap + editorial padding), so the strip is never asked to fit
		// in less room than its own contents need.
		const em = Number(NAV_STRIP_QUERY.match(/\(min-width:\s*([\d.]+)em\)/)?.[1]);
		expect(em).toBeGreaterThanOrEqual(42);
	});
});

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Divider } from './Divider.tsx';

/**
 * Issue #1582 — the Divider contract, pinned on the SSR markup.
 *
 * Panda folds each declaration into a deterministic atomic class, so
 * the style contract can be asserted on the markup the browser
 * receives (the same technique Grid.test.tsx uses for the Split
 * minmax(0, …) clamp, Issue #1552):
 *
 *   - `w_100%` — the content-width contract: the rule fills its
 *     parent and nothing in the class set can reach past the content
 *     column (no viewport units, no negative margins);
 *   - `bd-bs-w_1px` / `bd-bs-c_border.subtle` — the Home-baseline
 *     hairline (1px solid border.subtle);
 *   - `<hr>` vs `<div aria-hidden="true">` — the semantic/decorative
 *     accessibility switch.
 */
describe('Divider (Issue #1582)', () => {
	it('renders a semantic <hr> by default', () => {
		const html = renderToStaticMarkup(<Divider />);
		expect(html).toMatch(/^<hr[\s>]/);
		expect(html).not.toContain('aria-hidden');
	});

	it('keeps the rule inside the content width (width: 100%, no full-bleed)', () => {
		const html = renderToStaticMarkup(<Divider />);
		expect(html).toContain('w_100%');
		// No viewport-relative sizing that could escape the Container.
		expect(html).not.toContain('100vw');
	});

	it('draws the Home-baseline hairline (1px solid border.subtle)', () => {
		const html = renderToStaticMarkup(<Divider />);
		expect(html).toContain('bd-bs-w_1px');
		expect(html).toContain('border-block-start-style_solid');
		expect(html).toContain('bd-bs-c_border.subtle');
	});

	it('renders an aria-hidden <div> (never <hr>) when decorative', () => {
		const html = renderToStaticMarkup(<Divider decorative />);
		expect(html).toMatch(/^<div[\s>]/);
		expect(html).toContain('aria-hidden="true"');
		expect(html).not.toContain('<hr');
		// The visual contract is identical in both modes.
		expect(html).toContain('w_100%');
		expect(html).toContain('bd-bs-c_border.subtle');
	});

	it('passes through className and data-* attributes', () => {
		const html = renderToStaticMarkup(<Divider className="extra" data-testid="divider-1" />);
		expect(html).toContain('extra');
		expect(html).toContain('data-testid="divider-1"');
	});
});

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Container } from './Container.tsx';

/**
 * Container width-variant contract (Issue #1517, DS-1; re-anchored to
 * the Home coordinate by Issue #1657).
 *
 * Container owns the page horizontal coordinate through three semantic
 * variants resolving to the shared fluid measure TOKENS. The gates this
 * file pins cheaply (SSR markup):
 *
 *   - every render carries a `data-container-variant` hook so browser
 *     measurement (and the verification record) can select a variant
 *     without guessing class names;
 *   - each variant resolves to a DISTINCT class set — a variant that
 *     silently collapsed onto another's styles fails here;
 *   - the capped variants carry the TOKEN max-width and no
 *     `padding-inline`, while the uncapped one carries the padding:
 *     that asymmetry IS the #1657 fix. A `max-width` plus a
 *     `padding-inline` subtracts the gutter twice as soon as a surface
 *     nests two wrappers, which is how `/portfolio` measured 736px and
 *     drew its text at x=272 while Home drew 800px at x=240.
 *
 * Why the token name and not a pixel value: a style VALUE must be
 * statically readable by Panda. `maxWidth: MEASURE_WIDTH` (an imported
 * TypeScript constant) rendered the class into the DOM and emitted no
 * rule, leaving `max-width: none` — invisible without a browser. The
 * resolved pixel widths at 1280 / 1440 / 390 are measured (not
 * asserted here); see `docs/domain/surface/page-coordinates.md`.
 */

function classes(variant?: 'default' | 'wide' | 'fullBleed') {
	const markup = renderToStaticMarkup(
		variant === undefined ? (
			<Container>probe</Container>
		) : (
			<Container variant={variant}>probe</Container>
		),
	);
	const classAttr = /class="([^"]*)"/.exec(markup)?.[1] ?? '';
	return {
		markup,
		classAttr,
		classes: new Set(classAttr.split(/\s+/).filter(Boolean)),
	};
}

describe('Container width variants', () => {
	it('exposes a data-container-variant hook for every variant', () => {
		expect(renderToStaticMarkup(<Container>x</Container>)).toContain(
			'data-container-variant="default"',
		);
		expect(renderToStaticMarkup(<Container variant="wide">x</Container>)).toContain(
			'data-container-variant="wide"',
		);
		expect(renderToStaticMarkup(<Container variant="fullBleed">x</Container>)).toContain(
			'data-container-variant="fullBleed"',
		);
	});

	it('resolves each variant to a distinct class set', () => {
		const defaultRendered = classes();
		const wide = classes('wide');
		const fullBleed = classes('fullBleed');

		expect(defaultRendered.classes).not.toEqual(wide.classes);
		expect(defaultRendered.classes).not.toEqual(fullBleed.classes);
		expect(wide.classes).not.toEqual(fullBleed.classes);

		// Centring is shared by every variant.
		for (const rendered of [defaultRendered, wide, fullBleed]) {
			expect(rendered.classAttr).toContain('mx_auto');
			expect(rendered.classAttr).toContain('w_100%');
		}
	});

	it('caps default and wide with the fluid measure token, not a bare measure', () => {
		// A bare `max-w_{sizes.measure}` is the retired #1517 shape: it
		// caps at 800px but leaves the viewport gutter to a separate
		// padding rule, so a 390px viewport had no gutter at all.
		expect(classes().classAttr).toContain('max-w_{sizes.measure-fluid}');
		expect(classes('wide').classAttr).toContain('max-w_{sizes.page-fluid}');
		for (const rendered of [classes(), classes('wide')]) {
			expect(rendered.classAttr).not.toContain('max-w_{sizes.measure}');
			expect(rendered.classAttr).not.toContain('max-w_{sizes.page}');
			// The gutter must NOT also be a padding on a capped variant.
			expect(rendered.classAttr).not.toContain('px_4');
		}
	});

	it('keeps the gutter as padding only on the uncapped fullBleed variant', () => {
		const fullBleed = classes('fullBleed');
		expect(fullBleed.classes).toContain('max-w_none');
		expect(fullBleed.classAttr).toContain('px_4');
	});

	it('declares no gutter variable of its own (the root owns it)', () => {
		// Issue #1657: `--gutter` lives on `:root`. A per-element
		// declaration made the fluid token invalid at computed-value
		// time on those elements, and every capped container silently
		// fell back to `max-width: none`.
		for (const rendered of [classes(), classes('wide'), classes('fullBleed')]) {
			expect(rendered.markup).not.toContain('--gutter');
		}
	});
});

import type { ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { css } from '../../../../styled-system/css';
import { cardFloatClass } from '../type/shared-styles.ts';
import { SectionToneContext } from '../type/tone-styles.ts';
import { Panel, type PanelPadding, type PanelVariant } from './Panel.tsx';

/**
 * Panel — the Home-basis card contract (Issue #1554).
 *
 * The DEFAULT face of a Panel must be exactly the card Home
 * hand-rolls: a flat `bg.surface` face with `radius md` and
 * Home-rhythm padding, no hairline and no shadow
 * (`src/routes/index.tsx` — WorkLink frame span, WorkThumbnail
 * frame). So the assertions pin the RESOLVED face, not the prop
 * names: the default class set must equal the utilities
 * `css({ backgroundColor: 'bg.surface', padding: '6',
 * borderRadius: 'md' })` emits, and the `frame` / `float` escape
 * hatches must each add exactly one utility the default does NOT
 * carry (the hairline / the resting shadow).
 *
 * Static markup, no DOM: same reason as `StateMark.test.tsx` — the
 * workerd pool has no DOM to query, and the primitive needs nothing
 * but `react-dom/server`.
 */

function markup(props: ComponentProps<typeof Panel> = {}): string {
	return renderToStaticMarkup(<Panel {...props} />);
}

/** The Panda utility classes the browser will paint. */
function classesOf(props: ComponentProps<typeof Panel> = {}): string[] {
	const className = markup(props).match(/class="([^"]*)"/)?.[1] ?? '';
	return className.split(/\s+/).filter(Boolean);
}

function diffClasses(props: ComponentProps<typeof Panel>): string[] {
	const base = classesOf();
	return classesOf(props).filter((token) => !base.includes(token));
}

/** The Home flat-card face, resolved through the same engine Panel uses. */
const HOME_FLAT_CARD_FACE = new Set(
	css({ backgroundColor: 'bg.surface', padding: '6', borderRadius: 'md' })
		.split(/\s+/)
		.filter(Boolean),
);

describe('Panel default face — Home basis (Issue #1554)', () => {
	it('resolves the default face to the flat Home card: bg.surface, padding 6, radius md, nothing else', () => {
		// src/routes/index.tsx WorkLink frame span paints exactly
		// `backgroundColor: 'bg.surface'` + `borderRadius: 'md'`; the
		// Explore card (the Home obligation,
		// src/home/ExploreSection.tsx) pads with `6`. The default
		// Panel face must be that set of utilities — no hairline, no
		// shadow, no extra decoration.
		expect(new Set(classesOf())).toEqual(HOME_FLAT_CARD_FACE);
	});

	it('keeps the defaults pinned to the Home face even when spelled out', () => {
		// Guards against the defaults drifting away from the recipe
		// row that documents them.
		expect(classesOf()).toEqual(classesOf({ variant: 'surface', padding: '6', radius: 'md' }));
	});

	it('carries neither the hairline nor the resting shadow by default', () => {
		// Home cards are hairline-free and shadow-free (WorkLink /
		// WorkThumbnail frames carry no border, no box-shadow). The
		// opt-in escape hatches must add utilities the default does
		// NOT paint — if the default grew a border or a shadow of its
		// own, this would fail.
		const frame = css({ borderWidth: '1px', borderStyle: 'solid', borderColor: 'border.subtle' })
			.split(/\s+/)
			.filter(Boolean);
		const float = cardFloatClass.split(/\s+/).filter(Boolean);
		const defaultClasses = new Set(classesOf());
		for (const token of [...frame, ...float]) {
			expect(defaultClasses.has(token)).toBe(false);
		}
		// And the escape hatches resolve to exactly those utilities.
		expect(new Set(diffClasses({ frame: true }))).toEqual(new Set(frame));
		expect(new Set(diffClasses({ float: true }))).toEqual(new Set(float));
	});

	it('adds hairline and shadow independently when both escape hatches are on', () => {
		expect(new Set(diffClasses({ frame: true, float: true }))).toEqual(
			new Set([...diffClasses({ frame: true }), ...diffClasses({ float: true })]),
		);
	});
});

describe('Panel closed vocabulary (Issue #1554 keeps it closed)', () => {
	const VARIANTS: readonly PanelVariant[] = [
		'surface',
		'subtle',
		'plain',
		'inverse',
		'field.design',
		'field.code',
		'field.writing',
	];

	it('gives every variant a distinct resolved face on the page ground', () => {
		const faces = VARIANTS.map((variant) => classesOf({ variant }).sort().join(' '));
		expect(new Set(faces).size).toBe(VARIANTS.length);
	});

	it('offers exactly the Home-rhythm padding steps, each distinct', () => {
		// The closed padding set IS the Home rhythm (gaps 1/2/3/4/6
		// plus the 6-10 section band at md) — `16`/`24`/`32` sat
		// outside it, `3` sat missing from it.
		const PADDINGS: readonly PanelPadding[] = ['1', '2', '3', '4', '6', '10'];
		const faces = PADDINGS.map((padding) => classesOf({ padding }).sort().join(' '));
		expect(new Set(faces).size).toBe(PADDINGS.length);
		for (const padding of PADDINGS) {
			// `6` is the default (the Explore card's padding); every
			// other step must resolve to a different face.
			if (padding === '6') {
				expect(classesOf({ padding })).toEqual(classesOf());
			} else {
				expect(classesOf({ padding }).sort().join(' ')).not.toBe(classesOf().sort().join(' '));
			}
		}
	});

	it('keeps the sm/md radius ladder Home uses (cards md, small frames sm)', () => {
		const sm = classesOf({ radius: 'sm' }).sort().join(' ');
		const md = classesOf({ radius: 'md' }).sort().join(' ');
		const lg = classesOf({ radius: 'lg' }).sort().join(' ');
		expect(new Set([sm, md, lg]).size).toBe(3);
	});
});

describe('Panel tone pairing (layout-system.md §4.3, unchanged by #1554)', () => {
	function inTone(
		tone: ComponentProps<typeof SectionToneContext.Provider>['value'],
		props: ComponentProps<typeof Panel>,
	): string {
		return renderToStaticMarkup(
			<SectionToneContext.Provider value={tone}>
				<Panel {...props} />
			</SectionToneContext.Provider>,
		);
	}

	it('throws when surface renders on the inverse plate', () => {
		// plate-on-plate: a programming error, not a styling choice.
		expect(() => inTone('inverse', { variant: 'surface' })).toThrow(
			/panelVariantAllowedOnTone|not allowed|layout-system/,
		);
		expect(() => inTone('inverse', { variant: 'subtle' })).toThrow(Error);
	});

	it('still allows field.* on every tone, including inverse', () => {
		for (const variant of ['field.design', 'field.code', 'field.writing', 'plain'] as const) {
			expect(() => inTone('inverse', { variant })).not.toThrow();
			expect(() => inTone('ground', { variant })).not.toThrow();
		}
	});

	it('re-binds ink inside field.* panels through the tone scope wrapper', () => {
		// The rebind is an inline CSS custom property on an inner
		// wrapper — the only channel that survives Panda's property
		// filtering (tone-styles.ts toneRebinds).
		const html = markup({ variant: 'field.code' });
		expect(html).toMatch(/style="[^"]*--colors-/);
		// ground-tone variants never wrap: the subtree inherits as-is.
		expect(markup({ variant: 'surface' })).not.toMatch(/style="[^"]*--colors-/);
	});
});

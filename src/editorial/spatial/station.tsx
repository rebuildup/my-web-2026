import { type ReactNode, useEffect, useRef, useState } from 'react';
import { css, cx } from '../../../styled-system/css';
import { focusRing } from '../primitives/shared-styles';
import type { SectionTone } from '../primitives/tone-styles';
import { toneRebinds } from '../primitives/tone-styles';

/**
 * StationMark + SpatialRail + FieldRibbon + FieldBand — the spatial
 * chrome of the wave-4 compositions (Issue #1384,
 * `docs/visual/spatial-direction-2026.md`).
 *
 * The spine replaces the horizontal nav bar the 1379 review rejected
 * for "cutting the continuity": a hairline runs down the viewport's
 * left edge and every section carries a station — a dot on the line,
 * a mono `H.02 — STATE` label and a quiet sub-label. The station
 * that currently owns the reading band lights up, so the page always
 * answers "where am I" without a chrome bar.
 *
 * All of it is decorative chrome: `aria-hidden`,
 * `pointer-events: none`, and hidden below `lg` — on narrow
 * viewports the spine would spend the measure the content needs, and
 * the sections' own headings already carry the wayfinding.
 */

/** Vertical position of the rail inside the viewport, in px from the left edge. */
const RAIL_LEFT_PX = 20;

/**
 * The custom property this overlay publishes for the document's scroll
 * compensation (`src/styles.css` `scroll-padding`). Declared HERE, not
 * imported, because `scripts/check-a11y-focus-visible.mjs` closes the
 * chain only when the overlay's OWN file publishes the offset it
 * occupies (SC 2.4.11). The rail hugs the LEFT edge, so the document
 * reserves the strip in the left slot of `scroll-padding`; the
 * fallback reserves nothing on pages without the rail.
 */
const FOCUS_OFFSET_PROPERTY = '--spatial-rail-offset';

const railStyle = /*#__PURE__*/ css({
	position: 'fixed',
	left: `${RAIL_LEFT_PX - 1}px`,
	top: '0',
	// `height` rather than `bottom: 0`: the rail is TOP-anchored chrome,
	// and naming `bottom` would classify it as a bottom overlay, which
	// the focus-compensation contract (and this rail) does not need.
	height: '100%',
	width: '2px',
	backgroundColor: 'border.subtle',
	zIndex: '20',
	pointerEvents: 'none',
	display: { base: 'none', lg: 'block' },
});

/**
 * The continuous hairline. Render once per spatial page, anywhere —
 * it is `position: fixed`.
 */
export function SpatialRail() {
	useEffect(() => {
		const root = document.documentElement;
		root.style.setProperty(FOCUS_OFFSET_PROPERTY, `${RAIL_LEFT_PX + 1}px`);
		return () => {
			root.style.removeProperty(FOCUS_OFFSET_PROPERTY);
		};
	}, []);

	return (
		<div className={railStyle} aria-hidden="true" data-spatial-rail="">
			{/* Proposal A (poster-plate): the rail's head is a print
			    registration mark — the crosshair a printer uses to
			    align colour plates, where Proposal B stakes a survey
			    mark on its transect. */}
			<svg
				viewBox="0 0 12 12"
				aria-hidden="true"
				className={css({
					position: 'absolute',
					left: '-5px',
					top: '-1px',
					width: '12px',
					height: '12px',
				})}
			>
				<circle
					cx="6"
					cy="6"
					r="4.5"
					fill="none"
					stroke="var(--colors-accent-field-code)"
					strokeWidth="1.2"
				/>
				<line
					x1="6"
					y1="0"
					x2="6"
					y2="12"
					stroke="var(--colors-accent-field-code)"
					strokeWidth="1"
				/>
				<line
					x1="0"
					y1="6"
					x2="12"
					y2="6"
					stroke="var(--colors-accent-field-code)"
					strokeWidth="1"
				/>
			</svg>
		</div>
	);
}

const stationWrapStyle = /*#__PURE__*/ css({
	position: 'absolute',
	left: `${RAIL_LEFT_PX - 5}px`,
	top: '12',
	display: { base: 'none', lg: 'block' },
	pointerEvents: 'none',
	zIndex: '15',
});

const stationDotStyle = /*#__PURE__*/ css({
	position: 'absolute',
	left: '0',
	top: '2px',
	width: '10px',
	height: '10px',
	borderRadius: 'full',
	backgroundColor: 'bg.canvas',
	borderWidth: '2px',
	borderStyle: 'solid',
	borderColor: 'border.strong',
	// The active station fills with ink — same "current" vocabulary
	// the section spy uses, no hue.
	'[data-active="true"] &': { backgroundColor: 'bg.accent', borderColor: 'bg.accent' },
});

const stationLabelStyle = /*#__PURE__*/ css({
	position: 'absolute',
	left: '18px',
	top: '-7px',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.22em',
	textTransform: 'uppercase',
	whiteSpace: 'nowrap',
	color: 'text.muted',
	'[data-active="true"] &': { color: 'text.default' },
});

const stationNoStyle = /*#__PURE__*/ css({
	position: 'absolute',
	left: '18px',
	top: '12px',
	fontFamily: 'mono',
	fontSize: '2xs',
	letterSpacing: '0.14em',
	color: 'text.muted',
});

export interface StationMarkProps {
	/** Station code, e.g. `H.02`. */
	code: string;
	/** Station name, e.g. `STATE`. Rendered uppercase mono. */
	label: string;
	/** Quiet sub-label, e.g. `/ LIVE` or `№T-01–08`. */
	no?: string;
	/**
	 * Anchor target the station points at — optional; stations are
	 * decorative wayfinding, never the page's only navigation.
	 */
	href?: string;
	/**
	 * Ink rebinding for stations sitting on a toned section — pass
	 * the section's `tone` so the mark reads on field/inverse
	 * surfaces. Defaults to the page ladder.
	 */
	tone?: SectionTone;
}

/**
 * One station on the spine. It lights up while its section owns the
 * reading band — the same `-30% / -55%` band `SectionSpy` uses, so
 * "current section" means the same thing everywhere on the site.
 */
export function StationMark({ code, label, no, href, tone = 'ground' }: StationMarkProps) {
	const ref = useRef<HTMLElement | null>(null);
	const [active, setActive] = useState(false);

	useEffect(() => {
		const el = ref.current;
		if (el === null || typeof IntersectionObserver === 'undefined') return;
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) setActive(entry.isIntersecting);
			},
			{ rootMargin: '-30% 0px -55% 0px', threshold: 0 },
		);
		observer.observe(el);
		return () => observer.disconnect();
	}, []);

	const inner = (
		<>
			<span className={stationDotStyle} aria-hidden="true" />
			<span className={stationLabelStyle} aria-hidden="true">
				{code} — {label}
			</span>
			{no ? (
				<span className={stationNoStyle} aria-hidden="true">
					{no}
				</span>
			) : null}
		</>
	);

	const body =
		tone === 'ground' ? (
			inner
		) : (
			<span style={toneRebinds(tone)} className={css({ display: 'contents' })}>
				{inner}
			</span>
		);

	const shared = {
		className: cx(stationWrapStyle, css({ textDecoration: 'none', _focusVisible: focusRing })),
		'data-active': active,
		'aria-hidden': 'true' as const,
		'data-station': code,
	};

	if (href) {
		return (
			<a {...shared} ref={ref as never} href={href}>
				{body}
			</a>
		);
	}
	return (
		<div {...shared} ref={ref as never}>
			{body}
		</div>
	);
}

/** Section tones that may carry a field surface. */
export type SpatialFieldTone = Extract<SectionTone, `field.${string}`> | 'inverse' | 'sunken';

/**
 * The CSS custom property each field tone resolves to. Written as a
 * var() reference so the value follows the appearance binding the
 * semantic layer already computed — no raw colour literal.
 */
const FIELD_SURFACE_VAR: Record<SpatialFieldTone, string> = {
	'field.design': 'var(--colors-accent-field-design)',
	'field.code': 'var(--colors-accent-field-code)',
	'field.writing': 'var(--colors-accent-field-writing)',
	// `field.tool` has no approved field step (colors.md): its tone is
	// the sunken band, so the ribbon reads the same surface.
	'field.tool': 'var(--colors-bg-subtle)',
	inverse: 'var(--colors-bg-inverse)',
	sunken: 'var(--colors-bg-subtle)',
};

/**
 * FieldRibbon — a classification colour-field that bleeds across a
 * section boundary (the Field Ledger half of the adopted direction,
 * `docs/visual/spatial-direction-2026.md` §3.2).
 *
 * Rendered as a child of `SpatialSection`, absolutely positioned so
 * its top edge sits ABOVE the section's own box (`overlap` is
 * negative by default): the next section's field visibly "eats" the
 * previous section's bottom edge through a diagonal `clip-path`, so
 * a boundary reads as colour erosion, not a wall.
 *
 * The band is decorative chrome — content never lives inside it —
 * so it is `aria-hidden` and `pointer-events: none`. Its ink is the
 * measured `mono.ink.onColour` role via `toneRebinds`, the same
 * rebinding `Panel variant="field.*"` applies.
 */
export interface FieldRibbonProps {
	/** Field tone — the closed classification vocabulary. */
	tone: SpatialFieldTone;
	/** Distance the band's top edge reaches above the section box. */
	overlap?: string;
	/** Band height. */
	height?: string;
	/** Diagonal cut of the top edge, as a clip-path polygon. */
	clipPath?: string;
}

export function FieldRibbon({
	tone,
	overlap = '-140px',
	height = '240px',
	clipPath = 'polygon(0 26%, 100% 0, 100% 100%, 0 100%)',
}: FieldRibbonProps) {
	return (
		<div
			aria-hidden="true"
			className={css({
				position: 'absolute',
				left: '0',
				right: '0',
				top: overlap,
				height,
				zIndex: '5',
				pointerEvents: 'none',
			})}
			style={{
				...toneRebinds(tone),
				backgroundColor: FIELD_SURFACE_VAR[tone],
				clipPath,
			}}
		/>
	);
}

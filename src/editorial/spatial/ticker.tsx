import { css } from '../../../styled-system/css';
import { SPATIAL_TICKER_MOTION, usePrefersReducedMotion } from '../reduced-motion';

/**
 * SpatialTicker — the ink strip ticker of the poster grammar
 * (Issue #1384; the `hero-strip` / `INDEX —` band of the 1379
 * compositions).
 *
 * A full-bleed monochrome band carrying a mono uppercase ledger of
 * names — works on `/`, plates on `/portfolio`. The track loops
 * forever via the `spatialTicker` keyframes; the list is duplicated
 * once so the -50 % translate wraps seamlessly.
 *
 * Two honest degradations, both required by the motion contract:
 *
 *   - reduced motion → the track renders ONE static copy with no
 *     `animation-name`; the ledger is still fully readable (the
 *     resting document carries the information, never the loop),
 *   - the band is `aria-hidden` chrome — every name it repeats is
 *     published by the sections it separates, so a screen reader
 *     loses nothing by skipping the loop.
 */
export interface SpatialTickerProps {
	/** Ledger items, already formatted (`my-web-2026`, `№001 seishun`, …). */
	readonly items: readonly string[];
	/** Quiet leading label rendered before the first item. */
	readonly label?: string;
}

const bandStyle = /*#__PURE__*/ css({
	position: 'relative',
	overflow: 'hidden',
	backgroundColor: 'bg.inverse',
	color: 'text.inverse',
	paddingBlock: '3',
});

const trackStyle = /*#__PURE__*/ css({
	display: 'flex',
	width: 'max-content',
	whiteSpace: 'nowrap',
	fontFamily: 'mono',
	fontSize: 'sm',
	letterSpacing: '0.1em',
});

const itemStyle = /*#__PURE__*/ css({
	paddingInline: '8',
	display: 'inline-flex',
	alignItems: 'center',
	gap: '4',
});

const separatorStyle = /*#__PURE__*/ css({
	fontStyle: 'normal',
	color: 'accent.field.code',
});

const labelStyle = /*#__PURE__*/ css({
	paddingInline: '8',
	color: 'text.inverse',
	opacity: '0.65',
	fontSize: 'xs',
	letterSpacing: '0.24em',
	textTransform: 'uppercase',
});

export function SpatialTicker({ items, label }: SpatialTickerProps) {
	const reducedMotion = usePrefersReducedMotion();
	if (items.length === 0) return null;
	const copies = reducedMotion ? 1 : 2;
	// The loop declaration lives in THIS region on purpose:
	// `check-reduced-motion.mjs` pairs it with the `data-motion`
	// hook and the preference read inside the same top-level
	// declaration. `styles.css` carries the
	// `[data-motion="spatial-ticker"]` backstop for markup produced
	// without a client preference read.
	const trackMotionStyle = reducedMotion
		? undefined
		: css({ animation: 'spatialTicker 52s linear infinite reverse' });
	return (
		<div className={bandStyle} data-spatial-ticker="" aria-hidden="true">
			<div
				className={trackMotionStyle ? `${trackStyle} ${trackMotionStyle}` : trackStyle}
				data-motion={SPATIAL_TICKER_MOTION}
			>
				{Array.from({ length: copies }, (_, copy) => (
					// The band-level `aria-hidden` already hides every
					// copy; per-copy flags would only duplicate it (and
					// trip the focusable-element rule on the spans).
					<span key={copy === 0 ? 'first' : 'second'} className={css({ display: 'contents' })}>
						{label ? <span className={labelStyle}>{label}</span> : null}
						{items.map((item, index) => (
							<span key={`${copy}-${index}`} className={itemStyle}>
								{item}
								<i className={separatorStyle}>◆</i>
							</span>
						))}
					</span>
				))}
			</div>
		</div>
	);
}

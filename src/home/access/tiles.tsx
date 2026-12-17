import { type CSSProperties, useEffect, useId, useState } from 'react';
import { css, cx } from '../../../styled-system/css';
import { liveIndicator } from '../../editorial/primitives/controls/compact-surfaces';
import { useControlHoverMotion } from '../../editorial/primitives/controls/control-hover';
import {
	eyebrowMonoSm,
	eyebrowMonoXsLoose,
	noteMonoSm,
	noteMonoXs,
	rowCenterGap2Min,
} from '../../editorial/primitives/type/shared-styles.ts';
import {
	COUNTER_DRAW_MOTION,
	COUNTER_LIVE_MOTION,
	usePrefersReducedMotion,
} from '../../editorial/reduced-motion.ts';
import type { HomeFormat, HomeLocale } from '../text/format.ts';
import { createHomeFormat } from '../text/format.ts';
import { DIGIT_EFFECTS, type DigitEffect, type InkSweep, milliseconds } from './digit-effects';
import {
	DIGIT_INK_PASS_LIMIT,
	DIGIT_OUTLINES,
	DIGIT_PLANS,
	DIGIT_VIEW_BOX,
} from './digit-outlines';
import type { HomeCounterData } from './load.ts';

export interface CounterTileProps {
	data: HomeCounterData;
	/**
	 * Opt-in locale for the instant / count formatting (Issue #430).
	 * Defaults to `'en'`, which is what this section shipped before
	 * the adapter existed.
	 */
	locale?: HomeLocale;
	/**
	 * Injectable clock for the relative "last hit" label. Defaults to
	 * `Date.now`; previews and tests pass a fixed clock so the
	 * rendered instant is deterministic.
	 */
	now?: () => number;
	/**
	 * Force the reduced-motion answer instead of asking the OS
	 * (Issue #403). Production passes nothing and the live
	 * `prefers-reduced-motion` preference decides; the Storybook
	 * fixture and the unit tests pass an explicit boolean so one
	 * document can show both modes on one machine.
	 */
	reducedMotion?: boolean;
	/**
	 * Footer-compact presentation: the same count with the section
	 * chrome (eyebrow, large display digits, stacked metadata rows)
	 * reduced to a single quiet strip.
	 */
	compact?: boolean;
	/** Configure the decorative construction and ink sweep for each digit. */
	digitEffect?: DigitEffect;
}

/**
 * Number of digit slots the odometer-style counter renders. The
 * display is always exactly this wide; smaller counts are left-
 * padded with zeros (`0 → "0000000"`, `1234 → "0001234"`). Counts
 * that exceed this width render as their natural decimal expansion
 * (no truncation, no scientific notation — the layout grows).
 *
 * Why 7: an odometer with 7 digits covers up to 9,999,999 page
 * views, which is plenty for the current personal-site scale; mechanical
 * counters traditionally come in 6- or 7-digit sizes and 7 looks
 * right next to the editorial typography. Override via a future
 * ADR if a different count is needed.
 */
const DIGIT_SLOTS = 7;

/**
 * CounterTile — KPI row for the access counter section.
 *
 * Renders the page-view counter the home consumes from
 * `/api/v1/access/count/:key` (Ticket F, branch 38). Per the
 * layout-system §5.2 (Dashboard / Data) family rules: importance →
 * area mapping. The count is the primary importance, so it gets the
 * dominant visual weight (display-large mono type). Delta and period
 * are secondary metadata stacked below; the last-hit timestamp is
 * tertiary context.
 *
 * Section shape: this component renders the KPI rows directly —
 * no card wrapper, no border, no internal padding. The home's
 * shared `<SectionHeading variant="spread">` in `composer.tsx`
 * places the content in the 8/12 right column on the same grid as
 * the Capabilities and Status sections; a card wrapper would
 * duplicate the visual frame those sections don't have. The row
 * `gap` is `10` (40 px) — same inter-row beat as StatusTiles
 * (also a Dashboard / Data family section).
 *
 * The count is a fixed-width sequence of inline SVG paths — one per
 * decimal digit — padded with leading zeros. Each glyph has a hand-
 * drawn contour and a construction plan (`digit-outlines.ts`). The
 * production effect builds on pointer press and replays a fill sweep
 * on hover; story variants can also build the paths automatically.
 * No image request or decode is part of this strip. The parent
 * `role="img"` carries the grouped numeric value for assistive
 * technology; each SVG is decorative.
 *
 * Disabled state (no consumer API key) renders the same rows with a
 * muted `—` placeholder (text, not glyph paths) so the section does not
 * disappear but the digit machinery stays out of the way.
 *
 * Locale (Issue #430): the period date, the relative "last hit"
 * span, and the grouped count are rendered through the home format
 * adapter, so the same instant reads per locale. The surrounding
 * metadata copy ("page views", "last hit:", "since") stays English
 * until an approved translation exists; only the value is localised.
 *
 * Reduced motion (Issue #403): construction and ink sweeps are
 * decoration over a value. With motion reduced, `DigitStrip` omits
 * the animated guide and mask layers and renders the final contours;
 * the slot count, label, and metadata remain the same.
 */
export function CounterTile({
	data,
	locale,
	now,
	reducedMotion,
	compact,
	digitEffect = DIGIT_EFFECTS.counter,
}: CounterTileProps) {
	const systemPrefersReducedMotion = usePrefersReducedMotion();
	const reduceMotion = reducedMotion ?? systemPrefersReducedMotion;
	const format = createHomeFormat({ locale, now });
	const lastHitLabel = format.formatRelative(data.last_hit);
	const periodLabel = formatPeriod(data.first_hit, format);
	const deltaLabel = formatDelta(data, format);
	const enabled = data.enabled;
	if (compact) {
		// The footer strip is the snapshot's quiet composition (Issue
		// #1516 task 3): period label, the live dot + digit strip on a
		// two-track grid, and ONE meta line — no "page views" label and
		// no delta row, which is what made the strip read as clutter.
		return (
			<div
				data-testid="home-access-tile"
				className={css({
					display: 'flex',
					flexDirection: 'column',
					gap: '2',
					minWidth: '0',
					alignItems: 'flex-start',
				})}
			>
				{enabled && periodLabel ? <span className={css(noteMonoXs)}>{periodLabel}</span> : null}
				<div className={css({ width: 'fit-content', maxWidth: '100%' })}>
					<div className={css(rowCenterGap2Min)}>
						{enabled ? <LiveDot reducedMotion={reduceMotion} /> : null}
						{enabled ? (
							<DigitStrip
								count={data.count}
								format={format}
								reducedMotion={reduceMotion}
								compact
								effect={digitEffect}
							/>
						) : (
							<span
								aria-label="counter disabled"
								className={css({
									fontFamily: 'mono',
									fontSize: 'md',
									fontWeight: '700',
									lineHeight: '1',
									letterSpacing: '-0.04em',
									color: 'text.muted',
								})}
							>
								—
							</span>
						)}
					</div>
				</div>
				<span className={css(noteMonoXs)}>
					{enabled
						? data.last_hit !== null
							? `last hit: ${lastHitLabel}`
							: null
						: 'Page views unavailable'}
				</span>
			</div>
		);
	}
	return (
		<div
			data-testid="home-access-tile"
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '10',
				minWidth: '0',
			})}
		>
			<div
				className={css({
					display: 'flex',
					alignItems: 'baseline',
					justifyContent: 'space-between',
					gap: '4',
					flexWrap: 'wrap',
				})}
			>
				<span className={css(eyebrowMonoXsLoose)}>04 / KPI · {data.key}</span>
				{enabled ? <span className={css(noteMonoXs)}>{periodLabel}</span> : null}
			</div>
			<div
				className={css({
					display: 'flex',
					alignItems: 'baseline',
					gap: '4',
					flexWrap: 'wrap',
				})}
			>
				{enabled ? (
					<>
						<LiveDot reducedMotion={reduceMotion} />
						<DigitStrip
							count={data.count}
							format={format}
							reducedMotion={reduceMotion}
							effect={digitEffect}
						/>
					</>
				) : (
					<span
						aria-label="counter disabled"
						className={css({
							fontFamily: 'mono',
							fontSize: { base: '4xl', lg: '6xl' },
							fontWeight: '700',
							lineHeight: '1',
							letterSpacing: '-0.04em',
							color: 'text.muted',
						})}
					>
						—
					</span>
				)}
				<span className={css(eyebrowMonoSm)}>{enabled ? 'page views' : 'counter disabled'}</span>
			</div>
			<div
				className={css({
					display: 'flex',
					alignItems: 'baseline',
					gap: '6',
					flexWrap: 'wrap',
				})}
			>
				{enabled && deltaLabel ? <span className={css(noteMonoSm)}>{deltaLabel}</span> : null}
				{enabled && data.last_hit !== null ? (
					<span className={css(noteMonoSm)}>last hit: {lastHitLabel}</span>
				) : null}
				{!enabled ? (
					<span className={css(noteMonoSm)}>Page views are unavailable in this environment.</span>
				) : null}
			</div>
		</div>
	);
}

/**
 * Format `count` into the fixed-width digit strip.
 *
 *   - `count <= 9_999_999` → pad to `DIGIT_SLOTS` with leading zeros
 *     (`0 → "0000000"`, `1234 → "0001234"`).
 *   - `count > 9_999_999` → render the natural decimal expansion
 *     without padding; the strip expands to fit.
 *
 * The result is a string of digit characters; the caller maps each
 * character to its SVG contour in `DIGIT_OUTLINES`.
 */
function padCount(count: number): string {
	const raw = count.toString();
	if (raw.length >= DIGIT_SLOTS) return raw;
	return raw.padStart(DIGIT_SLOTS, '0');
}

/**
 * Render the page-view count as a fixed-width sequence of SVG paths.
 * `count` is the raw integer (not a pre-formatted string),
 * so the formatter can decide how to pad it without locale
 * complications (commas would break the fixed-width odometer look).
 *
 * The construction keyframes in `panda.config.ts` draw guides, anchors,
 * edges and fill masks with a per-slot stagger. The reduced-motion
 * opt-out has two layers: the render-time branch emits no path animation
 * declarations, and the scoped `data-motion` rule in `src/styles.css`
 * neutralizes server-rendered markup under the OS preference.
 *
 * `data-motion={COUNTER_DRAW_MOTION}` is the hook the stylesheet
 * pairs with this element (`MOTION_HOOK_ATTRIBUTE` in
 * `src/editorial/reduced-motion.ts` is the attribute's one owner; JSX
 * writes the name literally, the value comes from the constant).
 */
function DigitStrip({
	count,
	format,
	reducedMotion,
	compact = false,
	effect,
}: {
	count: number;
	format: HomeFormat;
	reducedMotion: boolean;
	compact?: boolean;
	effect: DigitEffect;
}) {
	const digits = padCount(count);
	// Literal argument to `css()` so Panda's extractor sees the
	// declaration unconditionally; the reduced-motion branch emits no
	// class at all rather than an animation the stylesheet must
	// neutralise (Issue #1516 task 1).
	const motion = reducedMotion ? '' : css({ animation: 'var(--digit-motion)' });
	return (
		<div
			role="img"
			aria-label={`${format.formatCount(count)} page views`}
			data-motion={COUNTER_DRAW_MOTION}
			// The applied motion state as a DOM fact, not a test hook: the
			// reduced-motion capture script reads it next to
			// `getComputedStyle(...).animationName` in a real browser, and a
			// reviewer can check the same pairing by hand. Same idea as the
			// `data-state` grid on `/design-system`.
			data-motion-state={
				reducedMotion
					? 'reduced'
					: effect.construction
						? 'animated'
						: effect.hover || effect.hoverFill
							? 'hover'
							: 'light'
			}
			className={css({
				display: 'inline-flex',
				alignItems: 'baseline',
				gap: compact ? '0' : '1',
				color: 'text.default',
			})}
		>
			{[...digits].map((char, index) => (
				<DigitSlot
					key={`${index}-${char}`}
					char={char}
					index={index}
					effect={effect}
					reducedMotion={reducedMotion}
					motion={motion}
					compact={compact}
				/>
			))}
		</div>
	);
}

function LiveDot({ reducedMotion }: { reducedMotion: boolean }) {
	return (
		<span
			aria-hidden="true"
			data-motion={COUNTER_LIVE_MOTION}
			className={cx(
				css(liveIndicator),
				// Literal declarations for the same reason the outline
				// draw keeps them literal: Panda extracts the utility
				// classes by reading this object at build time, and the
				// reduced-motion branch must contribute NOTHING rather
				// than an animation the stylesheet has to neutralise.
				reducedMotion
					? ''
					: css({
							animationName: 'counterPulse',
							animationDuration: '2400ms',
							animationTimingFunction: 'ease-in-out',
							animationIterationCount: 'infinite',
						}),
			)}
		/>
	);
}

function DigitSlot({
	char,
	index,
	effect,
	reducedMotion,
	motion,
	compact = false,
}: {
	char: string;
	index: number;
	effect: DigitEffect;
	reducedMotion: boolean;
	motion: string;
	compact?: boolean;
}) {
	const mask = useId();
	const [hoverRun, setHoverRun] = useState(0);
	const [buildRun, setBuildRun] = useState(0);
	const plan = DIGIT_PLANS[char];
	const construction = reducedMotion ? undefined : effect.construction;
	const build =
		construction && (construction.auto === true || buildRun > 0) ? construction : undefined;
	const hover = reducedMotion ? undefined : effect.hover;
	const fillReplay = !reducedMotion && effect.hoverFill === true;
	const hoverable = Boolean(hover || fillReplay);
	const pop = useControlHoverMotion(reducedMotion);
	const popEnabled = (hoverable || Boolean(construction)) && !reducedMotion;
	const duration = build ? milliseconds(build.durationMs, 840) : 0;
	const scale = duration / 840;
	const manual = buildRun > 0;
	const delay = manual ? 0 : index * milliseconds(build?.staggerMs, 70);
	const fill = effect.fill ?? {};
	const fillTime = milliseconds(fill.durationMs, 600);
	const fillStart = delay + duration + milliseconds(fill.delayMs, 0);
	const restingColor = fill.trail?.color ?? fill.color ?? 'currentColor';
	const active = hoverRun > 0 && hover;
	const replay = hoverRun > 0 && fillReplay && !build;
	// Hover is only the trigger: once started, the sweep plays to its
	// end even if the pointer leaves. `hoverRun` unmounts the effect
	// layers after the longest configured pass plus a small buffer.
	const hoverInkMs = hover
		? milliseconds(hover.delayMs, 0) +
			milliseconds(hover.durationMs, 380) +
			(hover.trail ? milliseconds(hover.trail.delayMs, 0) : 0)
		: 0;
	const replayMs = fillReplay
		? 160 + fillTime + (fill.trail ? milliseconds(fill.trail.delayMs, 0) : 0)
		: 0;
	const hoverTotalMs = Math.max(hoverInkMs, replayMs) + 200;
	useEffect(() => {
		if (hoverRun === 0) return;
		const timer = setTimeout(() => setHoverRun(0), hoverTotalMs);
		return () => clearTimeout(timer);
	}, [hoverRun, hoverTotalMs]);
	const stage = (timeline: string, dash = 1, ink = 1) => ({
		className: motion,
		style: { '--digit-motion': timeline, '--dash': dash, '--ink': ink } as CSSProperties,
	});
	const draw = (start: number, time: number, clear: number, dash: number, ink: number) =>
		stage(
			`counterDraw ${time * scale}ms linear ${delay + start * scale}ms both, counterClear ${210 * scale}ms ease-out ${clear}ms forwards`,
			dash,
			ink,
		);
	const sweep = (id: string, startMs: number, durationMs: number) => (
		<mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="140">
			{plan.passes
				.map(({ sweep: sweepPath, clip, start, end }) => (
					<path
						key={start}
						clipPath={clip ? `url(#${mask}-${start})` : undefined}
						d={sweepPath}
						fill="none"
						stroke="white"
						strokeWidth="36"
						strokeLinejoin="round"
						pathLength={1}
						strokeDasharray="1"
						{...stage(
							`counterFill ${((end - start) * durationMs) / 600}ms linear ${startMs + (start * durationMs) / 600}ms both`,
						)}
					/>
				))
				.slice(0, DIGIT_INK_PASS_LIMIT)}
			<path
				d="M0 0H100V140H0Z"
				fill="white"
				{...stage(`counterFinish ${durationMs}ms step-end ${startMs}ms both`)}
			/>
		</mask>
	);
	const ink = (id: string, pass: InkSweep, start: number, time: number, face: boolean) => (
		<>
			{sweep(id, start, time)}
			<path
				data-digit-face={face ? '' : undefined}
				d={DIGIT_OUTLINES[char]}
				fill={pass.color ?? 'currentColor'}
				fillRule="evenodd"
				mask={`url(#${id})`}
			/>
			{pass.trail && (
				<>
					{sweep(`${id}-trail`, start + milliseconds(pass.trail.delayMs, 0), time)}
					<path
						d={DIGIT_OUTLINES[char]}
						fill={pass.trail.color}
						fillRule="evenodd"
						mask={`url(#${id}-trail)`}
					/>
				</>
			)}
		</>
	);
	return (
		<span
			data-digit={char}
			ref={popEnabled ? pop.rootRef : undefined}
			onPointerEnter={
				popEnabled
					? (event) => {
							pop.onPointerEnter(event);
							if (hoverable && event.pointerType !== 'touch') setHoverRun((run) => run + 1);
						}
					: undefined
			}
			onPointerLeave={popEnabled ? pop.onPointerLeave : undefined}
			onPointerDown={
				construction
					? (event) => {
							if (event.button !== 0) return;
							setBuildRun((run) => run + 1);
						}
					: undefined
			}
			className={css({
				display: 'inline-flex',
				minWidth: '0',
				cursor: construction ? 'pointer' : undefined,
			})}
		>
			<span
				className={css({
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					overflow: 'hidden',
					paddingBlock: compact ? '4px' : '10px',
					marginBlock: compact ? '-4px' : '-10px',
				})}
			>
				<span data-btn-char className={css({ display: 'inline-block' })}>
					<svg
						key={buildRun}
						viewBox={DIGIT_VIEW_BOX}
						aria-hidden="true"
						data-motion={COUNTER_DRAW_MOTION}
						data-digit-construction={build ? 'true' : 'false'}
						className={css({
							display: 'block',
							width: compact ? '16px' : { base: '26px', lg: '34px' },
							maxWidth: '100%',
							height: 'auto',
						})}
					>
						{build && (
							<g fill="none" stroke={build.guideColor ?? 'currentColor'} strokeWidth="1.6">
								<path
									opacity="0"
									d={plan.axes}
									strokeDasharray="140"
									{...draw(0, 310, delay + 650 * scale, 140, 0.45)}
								/>
								{plan.rings && (
									<path
										opacity="0"
										d={plan.rings}
										strokeDasharray="240"
										{...draw(65, 320, delay + 650 * scale, 240, 0.5)}
									/>
								)}
								<path
									opacity="0"
									d={plan.points}
									stroke={build.vertexColor ?? 'currentColor'}
									strokeLinecap="round"
									{...stage(
										`counterVertex ${180 * scale}ms ease-out ${delay + 360 * scale}ms both, counterClear ${210 * scale}ms ease-out ${delay + 810 * scale}ms forwards`,
									)}
								/>
								<path
									opacity="0"
									d={plan.edges}
									stroke={build.outlineColor ?? 'currentColor'}
									strokeWidth="2"
									strokeDasharray="110"
									{...draw(500, 320, fillStart + fillTime * 0.62, 110, 1)}
								/>
							</g>
						)}
						{(build || active || replay) &&
							plan.passes
								.map(({ clip, start }) =>
									clip ? (
										<clipPath key={start} id={`${mask}-${start}`}>
											<path d={clip} />
										</clipPath>
									) : null,
								)
								.slice(0, DIGIT_INK_PASS_LIMIT)}
						{build ? (
							ink(`${mask}-base`, fill, fillStart, fillTime, true)
						) : replay ? (
							<>
								<path
									d={DIGIT_OUTLINES[char]}
									fill="none"
									stroke={construction?.outlineColor ?? 'currentColor'}
									strokeWidth="2"
								/>
								{ink(
									`${mask}-replay`,
									{ color: fill.color, trail: fill.trail },
									160,
									fillTime,
									false,
								)}
							</>
						) : (
							<path
								data-digit-face=""
								d={DIGIT_OUTLINES[char]}
								fill={restingColor}
								fillRule="evenodd"
							/>
						)}
						{active &&
							ink(
								`${mask}-hover`,
								active,
								milliseconds(active.delayMs, 0),
								milliseconds(active.durationMs, 380),
								false,
							)}
					</svg>
				</span>
			</span>
		</span>
	);
}
/**
 * Format the "since {first_hit}" period label. Returns an empty string
 * when `firstHit` is null (i.e. no hits have been recorded yet) so the
 * parent can omit the span.
 *
 * The date itself is rendered by the format adapter, so the same
 * instant reads as the locale's own date ("Jan 5, 2026" / "2026/01/05"
 * / "2026. 1. 5.") instead of a machine ISO slice.
 */
function formatPeriod(firstHit: number | null, format: HomeFormat): string {
	if (firstHit === null) return '';
	return `since ${format.formatDate(firstHit)}`;
}

/**
 * Build the "delta since last hit" label. The reactions API dedupes
 * hits within a short window, so the delta semantics are:
 *
 *   - count == 0  → no hits yet; no delta to show
 *   - count == 1  → one hit recorded; show "+1 today"
 *   - count > 1   → show "+N total" (the counter has no per-period
 *                   rollup; the period is conveyed by the
 *                   "since {first_hit}" label above)
 *
 * Returns an empty string when no delta is meaningful so the parent
 * can omit the span.
 *
 * The count is grouped by the format adapter (presentation only — the
 * stored value is untouched).
 */
function formatDelta(data: HomeCounterData, format: HomeFormat): string {
	if (!data.enabled) return '';
	if (data.count <= 0) return '';
	if (data.count === 1) return '+1 since launch';
	return `+${format.formatCount(data.count)} since launch`;
}

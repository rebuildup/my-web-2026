import type { ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { FigStamp, Tape } from './parts/marks.tsx';
import { FieldPaper } from './parts/paper.tsx';

/**
 * Specimen sheets and survey instruments (Issue #1266, proposal K —
 * FIELD NOTES, wave 4).
 *
 * The first kit (`surfaces` / `marks` / `paper` / `entry` /
 * `specimen` / `postcard` / `researcher` / `reveal`) gave the site
 * ONE observation-log grammar. This module extends it for the lower
 * routes, whose purposes each ask for a different instrument:
 *
 *   - `SpecimenSheet` — the mounted sheet a page's evidence is
 *     pinned to: a ruled `FieldPaper` card with an eyebrow / meta /
 *     `FIG.n` header strip, tape on a corner, and an optional
 *     `MeasurementScale` ruler along the foot. Used for the stack
 *     kit manifest, the keyboard dissection sheet, the design
 *     system's token shelf and the activity journal.
 *   - `StampMark` — the rubber stamp: a bordered mono label the
 *     researcher thumps on a document (VERIFIED, INTAKE CLOSED,
 *     ARCHIVED). It always carries its own words; callers that
 *     render it next to the same sentence may wrap it
 *     `aria-hidden` — the stamp is reinforcement, never the only
 *     carrier.
 *   - `ContourField` — the abstract diagrammatic device: hand-drawn
 *     contour lines (topographic survey marks) laid as a decorative
 *     field behind a hero. `aria-hidden`, `pointer-events: none`.
 *   - `MeasurementScale` — the ruler strip with minor / major ticks
 *     and numbered stations, for the foot of a specimen sheet.
 *
 * Display-only: no binding, no route, no peer obligation.
 */

export type SpecimenSheetTape = 'top-left' | 'top-right' | 'both' | false;

export interface SpecimenSheetProps {
	/** Mono caps eyebrow over the sheet, e.g. `FIELD KIT — MANIFEST`. */
	eyebrow?: string;
	/** Optional sheet title (rendered as an `h3`-level heading). */
	title?: string;
	/** Heading level for the sheet title; `h3` suits sheets under a section h2. */
	titleLevel?: 'h2' | 'h3' | 'h4';
	/** `id` for the sheet title when it must be addressable. */
	titleId?: string;
	/** Right-aligned mono meta line (counts, dates, units). */
	meta?: string;
	/** Plate number stamped on the header's trailing edge. */
	fig?: string;
	/** Tape corner(s). Default `top-left`. */
	tape?: SpecimenSheetTape;
	/** Hand-placed tilt in degrees (default −0.4). */
	rotate?: number;
	/** Draw the measurement ruler along the sheet's foot. */
	scale?: boolean;
	children?: ReactNode;
	className?: string;
	as?: 'div' | 'article' | 'section' | 'aside' | 'figure';
}

export function SpecimenSheet({
	eyebrow,
	title,
	titleLevel = 'h3',
	titleId,
	meta,
	fig,
	tape = 'top-left',
	rotate = -0.4,
	scale = false,
	children,
	className,
	as = 'div',
}: SpecimenSheetProps) {
	const TitleTag = titleLevel;
	return (
		<FieldPaper
			as={as}
			className={cx(
				css({
					padding: '0',
					overflow: 'hidden',
					transform: `rotate(${rotate}deg)`,
				}),
				className,
			)}
		>
			{tape === 'top-left' || tape === 'both' ? (
				<Tape position="top-left" rotate={-6} width="72px" />
			) : null}
			{tape === 'top-right' || tape === 'both' ? (
				<Tape position="top-right" rotate={5} width="72px" />
			) : null}
			<div
				className={css({
					display: 'flex',
					flexDirection: 'column',
					gap: '4',
					padding: { base: '5', md: '6' },
				})}
			>
				{eyebrow || title || meta || fig ? (
					<header
						className={css({
							display: 'flex',
							alignItems: 'flex-start',
							justifyContent: 'space-between',
							gap: '4',
							flexWrap: 'wrap',
						})}
					>
						<div className={css({ display: 'flex', flexDirection: 'column', gap: '1' })}>
							{eyebrow ? (
								<p
									className={css({
										margin: '0',
										fontFamily: 'mono',
										fontSize: 'xs',
										letterSpacing: '0.1em',
										textTransform: 'uppercase',
										color: 'text.muted',
									})}
								>
									{eyebrow}
								</p>
							) : null}
							{title ? (
								<TitleTag
									id={titleId}
									className={css({
										margin: '0',
										fontFamily: 'heading',
										fontSize: 'lg',
										fontWeight: '700',
										lineHeight: '1.3',
										color: 'text.default',
										textWrap: 'balance',
									})}
								>
									{title}
								</TitleTag>
							) : null}
						</div>
						<div
							className={css({
								display: 'flex',
								alignItems: 'baseline',
								gap: '3',
								flexWrap: 'wrap',
							})}
						>
							{meta ? (
								<span
									className={css({
										fontFamily: 'mono',
										fontSize: 'xs',
										letterSpacing: '0.06em',
										color: 'text.muted',
									})}
								>
									{meta}
								</span>
							) : null}
							{fig ? <FigStamp fig={fig} /> : null}
						</div>
					</header>
				) : null}
				{children}
			</div>
			{scale ? (
				<div
					aria-hidden="true"
					className={css({
						borderBlockStartWidth: '1px',
						borderBlockStartStyle: 'solid',
						borderBlockStartColor: 'note.grid',
						paddingBlock: '2',
						paddingInline: { base: '5', md: '6' },
					})}
				>
					<MeasurementScale />
				</div>
			) : null}
		</FieldPaper>
	);
}

/**
 * StampMark — the rubber stamp. A bordered mono label thumped onto
 * the sheet at a slight angle; `flag` picks one of the three
 * observation colours (always alongside the stamp's own text, so the
 * hue is reinforcement — WCAG 1.4.1).
 */
export function StampMark({
	children,
	flag,
	rotate = -4,
	className,
}: {
	children: ReactNode;
	flag?: 'important' | 'reference' | 'done';
	/** Rotation in degrees (default −4). */
	rotate?: number;
	className?: string;
}) {
	// Literal token paths per flag — Panda resolves `{colors.*}`
	// references statically (same rule as `MarginNote`).
	const flagColor =
		flag === 'important'
			? ('note.flag.important' as const)
			: flag === 'reference'
				? ('note.flag.reference' as const)
				: flag === 'done'
					? ('note.flag.done' as const)
					: null;
	return (
		<span
			className={cx(
				css({
					display: 'inline-block',
					fontFamily: 'mono',
					fontSize: 'xs',
					fontWeight: '700',
					letterSpacing: '0.14em',
					textTransform: 'uppercase',
					whiteSpace: 'nowrap',
					color: flagColor ?? 'text.default',
					borderWidth: '1px',
					borderStyle: 'solid',
					borderColor: flagColor ?? 'border.strong',
					borderRadius: '2px',
					paddingInline: '2',
					paddingBlock: '1',
					transform: `rotate(${rotate}deg)`,
					opacity: '0.9',
				}),
				className,
			)}
		>
			{children}
		</span>
	);
}

/**
 * ContourField — the surveyor's contour lines, an abstract
 * diagrammatic device for hero grounds. Pure decoration:
 * `aria-hidden`, never receives pointer events, drawn in the muted
 * ink at low strength so it reads as pencil under the content.
 */
export function ContourField({ className }: { className?: string }) {
	return (
		<svg
			aria-hidden="true"
			viewBox="0 0 900 640"
			preserveAspectRatio="xMidYMid slice"
			className={cx(
				css({
					position: 'absolute',
					inset: '0',
					width: '100%',
					height: '100%',
					pointerEvents: 'none',
					color: 'text.muted',
					opacity: '0.4',
				}),
				className,
			)}
		>
			<g
				fill="none"
				stroke="currentColor"
				strokeWidth="1.1"
				strokeLinecap="round"
				strokeLinejoin="round"
			>
				<path d="M96 132 C 210 44, 430 58, 548 148 C 664 236, 690 396, 596 498 C 502 600, 296 622, 168 540 C 44 462, 8 214, 96 132 Z" />
				<path d="M168 196 C 258 128, 420 140, 500 214 C 580 288, 578 420, 502 486 C 424 554, 276 560, 196 496 C 118 434, 88 260, 168 196 Z" />
				<path d="M242 262 C 312 214, 428 224, 486 282 C 544 340, 540 432, 486 482 C 432 532, 322 532, 266 480 C 212 430, 176 308, 242 262 Z" />
				<path d="M330 330 C 380 296, 452 304, 488 348 C 524 392, 516 452, 478 488 C 440 524, 366 520, 330 482 C 296 446, 286 362, 330 330 Z" />
				<path d="M700 60 C 780 96, 812 190, 780 268 C 748 346, 664 392, 588 372 C 512 352, 470 282, 496 208 C 522 134, 622 26, 700 60 Z" />
				<path d="M742 118 C 796 148, 816 214, 792 276 C 768 338, 706 372, 650 356 C 594 340, 560 288, 578 230 C 596 172, 690 90, 742 118 Z" />
				<path d="M60 430 C 120 380, 210 388, 254 442 C 298 496, 282 580, 216 606 C 150 632, 62 566, 60 430 Z" />
			</g>
		</svg>
	);
}

/**
 * MarginSketch — the surveyor's traverse line, routed through the
 * page MARGINS only (design-fix round, Issue #1266).
 *
 * `ContourField` draws its rings across the whole sheet, which on
 * `/activity` put a thin curve through the lede and the
 * 「記録の要約」 panel. This device keeps the same hand-drawn
 * pencil character but confines every mark to the outer gutters:
 * the line enters at the top-left margin, drops the left gutter,
 * crosses the foot margin and climbs the right gutter — the same
 * path a traverse survey takes around a plot, never across it.
 *
 * `preserveAspectRatio="none"` keeps the bands proportional to the
 * viewport: the drawn gutters stay inside ~4 % of each edge, which
 * at `xl` and up is always outside the centred measure (the same
 * clearance contract `Spine` keeps). Below `xl` the page margins are
 * too narrow to hold the line without touching content, so the
 * sketch is not rendered — the page reads as a clean sheet.
 *
 * Decorative only: `aria-hidden`, `pointer-events: none`, muted ink
 * at partial strength. `vector-effect: non-scaling-stroke` keeps
 * the stroke a constant 1.5 px under the non-uniform scale.
 */
export function MarginSketch({ className }: { className?: string }) {
	return (
		<svg
			aria-hidden="true"
			viewBox="0 0 1440 900"
			preserveAspectRatio="none"
			className={cx(
				css({
					position: 'absolute',
					inset: '0',
					width: '100%',
					height: '100%',
					pointerEvents: 'none',
					color: 'text.muted',
					opacity: '0.55',
					display: { base: 'none', xl: 'block' },
				}),
				className,
			)}
		>
			<g
				fill="none"
				stroke="currentColor"
				strokeWidth="1.5"
				strokeLinecap="round"
				strokeLinejoin="round"
				vectorEffect="non-scaling-stroke"
			>
				{/* The traverse: down the left gutter, across the foot,
				    up the right gutter. */}
				<path d="M40 -10 C 30 160, 60 320, 44 480 C 32 620, 58 760, 46 910" />
				<path d="M46 880 C 300 868, 700 892, 1080 872 C 1240 862, 1360 880, 1400 868" />
				<path d="M1400 868 C 1412 700, 1388 540, 1404 380 C 1416 240, 1390 100, 1402 -10" />
				{/* Survey ticks — the little crosses a chainman drops
				    along the line. */}
				<path d="M30 200 l 20 0 M40 200 l 0 20" />
				<path d="M52 560 l 20 0 M62 560 l 0 20" />
				<path d="M1370 300 l 20 0 M1380 300 l 0 20" />
				<path d="M1392 640 l 20 0 M1402 640 l 0 20" />
				{/* Closing witness mark at the foot centre. */}
				<path d="M716 886 l 8 8 M724 886 l -8 8" />
			</g>
		</svg>
	);
}

/**
 * MeasurementScale — the ruler a surveyor lays along a plate:
 * minor ticks every station, major ticks with numbers. Decorative
 * (`aria-hidden`); `preserveAspectRatio="none"` lets it stretch to
 * the sheet's width without redrawing.
 */
export function MeasurementScale() {
	const width = 640;
	const height = 22;
	const minorEvery = 16;
	const majorEvery = 80;
	const ticks: ReactNode[] = [];
	for (let x = minorEvery; x < width; x += minorEvery) {
		const major = x % majorEvery === 0;
		ticks.push(
			<line
				key={x}
				x1={x}
				y1={height - (major ? 14 : 8)}
				x2={x}
				y2={height}
				stroke="currentColor"
				strokeWidth={major ? 1.2 : 0.8}
			/>,
		);
		if (major) {
			ticks.push(
				<text
					key={`${x}-n`}
					x={x}
					y={height - 16}
					fontSize="8"
					fontFamily="monospace"
					fill="currentColor"
					textAnchor="middle"
				>
					{x / 10}
				</text>,
			);
		}
	}
	return (
		<svg
			aria-hidden="true"
			viewBox={`0 0 ${width} ${height}`}
			preserveAspectRatio="none"
			className={css({
				display: 'block',
				width: '100%',
				height: '22px',
				color: 'text.muted',
			})}
		>
			<line
				x1="0"
				y1={height - 0.5}
				x2={width}
				y2={height - 0.5}
				stroke="currentColor"
				strokeWidth="0.8"
			/>
			{ticks}
		</svg>
	);
}

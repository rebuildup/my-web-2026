import { type ReactNode, useId } from 'react';
import { css, cx } from '../../../styled-system/css';
import { focusRing } from '../primitives/type/shared-styles.ts';
import { SCREENING_ROOM_MOTION, usePrefersReducedMotion } from '../reduced-motion';

/**
 * screening/film — the Screening Room proposal's film-strip vocabulary
 * (Issue #1266, proposal J).
 *
 * Everything here is display-only: perforation strips, film-frame
 * cards, timecode chips, scene-break bands and the projector-light
 * sweep. No obligation data lives in this module — callers pass the
 * narrow shapes they already own.
 *
 * Motion contract: every animated element carries
 * `data-motion={SCREENING_ROOM_MOTION}` and the component reads
 * `usePrefersReducedMotion()` at render time, so the reduced-motion
 * document emits no `animation-name` at all. The stylesheet backstop
 * selector lives in `src/styles.css` next to the other hooks.
 */

/**
 * Deterministic pseudo-timecode (`HH:MM:SS:FF`) derived from a seed.
 * Decorative only — callers render it `aria-hidden` next to the real
 * label it ornaments. The arithmetic is fixed so server and client
 * markup agree byte-for-byte.
 */
export function screeningTimecode(seed: number): string {
	const safe = Math.abs(Math.trunc(seed));
	const frames = (safe * 37 + 11) % 24;
	const seconds = (safe * 13 + frames) % 60;
	const minutes = (safe * 7 + seconds) % 60;
	const hours = (safe * 3 + minutes) % 24;
	const pad = (n: number) => String(n).padStart(2, '0');
	return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}:${pad(frames)}`;
}

/**
 * A mono timecode chip. `aria-hidden` by default: the chip decorates
 * a label that already carries the meaning, and a screen reader
 * announcing "zero zero colon …" adds noise, not information.
 */
export function TimecodeChip({
	seed,
	className,
}: {
	seed: number;
	className?: string;
}) {
	return (
		<span
			aria-hidden="true"
			className={cx(
				css({
					fontFamily: 'mono',
					// `sm`, not `xs` (vision-review round 2): the chip sits
					// on the darkest plate in the system — the inverse
					// bands and the `rgba(10,10,12)` film matte — where
					// the smaller step sank into the ground.
					fontSize: 'sm',
					letterSpacing: '0.08em',
					fontVariantNumeric: 'tabular-nums',
					color: 'inherit',
					// No `opacity` here: the chip already inherits the
					// plate's ink, and a second alpha step compounded
					// under muted parents (`c_inherit op_0.85` on
					// `text.muted` eyebrows) sank below the 4.5:1
					// contrast floor (axe color-contrast, Issue #1266).
					// Full-strength inherit matches the sibling label
					// text, which already passes.
					whiteSpace: 'nowrap',
				}),
				className,
			)}
		>
			{screeningTimecode(seed)}
		</span>
	);
}

/**
 * Sprocket / perforation strip — the rail a film strip runs through.
 * Rendered as an inline SVG `<pattern>` so it stretches to any width
 * and inherits `currentColor` (the caller picks the ink step). Always
 * decorative: `aria-hidden`, no role.
 */
export function FilmPerforation({ className }: { className?: string }) {
	const patternId = useId();
	return (
		<svg
			aria-hidden="true"
			focusable="false"
			className={className}
			preserveAspectRatio="none"
			viewBox="0 0 240 24"
		>
			<defs>
				<pattern id={patternId} width="30" height="24" patternUnits="userSpaceOnUse">
					<rect x="6" y="7" width="18" height="10" rx="3" fill="currentColor" />
				</pattern>
			</defs>
			<rect width="240" height="24" fill={`url(#${patternId})`} />
		</svg>
	);
}

export interface FilmFrameProps {
	/** Resolved public image URL — callers drop rows without one. */
	src: string;
	alt: string;
	width?: number | null;
	height?: number | null;
	/** Timecode seed — deterministic, see `screeningTimecode`. */
	timecodeSeed: number;
	/** Optional caption under the frame (title / meta). */
	caption?: ReactNode;
	/**
	 * Optional title card burned onto the frame's lower edge — a
	 * gradient scrim plus ink, for covers too dark for the caption
	 * below to identify the shot (vision-review round 2: the
	 * attract reel's third frame was a near-black cover). When set,
	 * the timecode chip relocates to the upper-right corner so the
	 * two never share the lower band — on a 120px reel frame the
	 * chip is nearly as wide as the image, so no amount of scrim
	 * padding could clear it (vision-review round 3, mobile FIX).
	 */
	overlay?: ReactNode;
	/** When set, the whole frame is one link to the work. */
	href?: string;
	/** Aspect ratio override; defaults to a portrait "poster" frame. */
	aspectRatio?: string;
	loading?: 'eager' | 'lazy';
	className?: string;
	'data-testid'?: string;
}

/**
 * FilmFrame — one "shot" of the Screening Room world: a portrait
 * image window edged by sprocket perforations, with a timecode chip
 * in the lower-right corner (upper-right when an `overlay` title
 * card owns the lower band). The perforation colour is inherited so
 * the same frame reads on sunken and inverse surfaces.
 */
export function FilmFrame({
	src,
	alt,
	width,
	height,
	timecodeSeed,
	caption,
	overlay,
	href,
	aspectRatio = '2 / 3',
	loading = 'lazy',
	className,
	'data-testid': testId,
}: FilmFrameProps) {
	const frame = (
		<span
			className={cx(
				css({
					display: 'flex',
					flexDirection: 'column',
					gap: '1',
					color: 'inherit',
					textDecoration: 'none',
				}),
				className,
			)}
			data-testid={testId}
		>
			<span
				className={css({
					display: 'flex',
					flexDirection: 'column',
					padding: '1',
					backgroundColor: 'bg.subtle',
					borderWidth: '1px',
					borderStyle: 'solid',
					borderColor: 'border.subtle',
					borderRadius: 'sm',
					// The holes read as the muted ink of whatever surface
					// the frame sits on — `text.muted` rebinds inside
					// inverse-tone sections, so the perforation stays
					// visible on every plate.
					color: 'text.muted',
				})}
			>
				<FilmPerforation className={css({ display: 'block', width: '100%', height: '10px' })} />
				<span
					className={css({
						position: 'relative',
						display: 'block',
						overflow: 'hidden',
						backgroundColor: 'bg.canvas',
						// The timecode chip inherits this ink; fixed white
						// on its fixed dark plate in both appearances.
						color: 'neutral.0',
					})}
					style={{ aspectRatio }}
				>
					<img
						src={src}
						alt={alt}
						width={width ?? undefined}
						height={height ?? undefined}
						loading={loading}
						decoding="async"
						className={css({
							display: 'block',
							width: '100%',
							height: '100%',
							objectFit: 'cover',
						})}
					/>
					<TimecodeChip
						seed={timecodeSeed}
						className={cx(
							css({
								position: 'absolute',
								insetInlineEnd: '2',
								padding: '1',
								backgroundColor: 'rgba(10, 10, 12, 0.72)',
								borderRadius: 'sm',
							}),
							// With a title scrim the chip moves to the
							// upper-right corner: the scrim owns the
							// lower band, and on narrow reel frames
							// the chip is nearly frame-wide, so the two
							// corners would still collide. Without an
							// overlay the chip keeps its lower-right
							// seat (unchanged on every other surface).
							overlay ? css({ insetBlockStart: '2' }) : css({ insetBlockEnd: '2' }),
						)}
					/>
					{overlay ? (
						<span
							// Decorative duplicate of `caption` — the real
							// text already renders under the frame, so the
							// title card stays out of the accessibility
							// tree.
							aria-hidden="true"
							className={css({
								position: 'absolute',
								insetInline: '0',
								insetBlockEnd: '0',
								// Clear of the timecode chip's corner.
								paddingInlineEnd: '14',
								paddingBlock: '2',
								paddingInlineStart: '2',
								backgroundImage: 'linear-gradient(180deg, transparent, rgba(8, 8, 10, 0.85))',
								// Fixed plate ink, same contract as the
								// timecode chip: the scrim is dark in both
								// appearances.
								color: 'neutral.0',
								fontFamily: 'sans',
								fontSize: 'xs',
								fontWeight: '600',
								lineHeight: '1.3',
							})}
						>
							{overlay}
						</span>
					) : null}
				</span>
				<FilmPerforation className={css({ display: 'block', width: '100%', height: '10px' })} />
			</span>
			{caption ? (
				<span
					className={css({
						fontFamily: 'sans',
						fontSize: 'sm',
						fontWeight: '600',
						lineHeight: '1.4',
						// `text.default`, not `inherit`: the frame's own ink
						// is the perforation colour, and the caption must
						// follow the surrounding surface's tone rebind.
						color: 'text.default',
					})}
				>
					{caption}
				</span>
			) : null}
		</span>
	);

	if (!href) return frame;
	return (
		<a
			href={href}
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '2',
				color: 'inherit',
				textDecoration: 'none',
				_focusVisible: focusRing,
			})}
		>
			{frame}
		</a>
	);
}

/**
 * SceneBreak — the "場面転換" band between acts. An inverse surface
 * (near-black in light appearance, near-white in dark — the concept's
 * day/evening screening-room inversion) carrying a scene ordinal, an
 * optional label, a travelling light sweep and a timecode.
 */
export function SceneBreak({
	scene,
	label,
	timecodeSeed,
	className,
}: {
	scene: number;
	label?: string;
	timecodeSeed: number;
	className?: string;
}) {
	const reducedMotion = usePrefersReducedMotion();
	// The sweep class is only applied when motion is allowed; the
	// `data-motion` hook stays on the element either way so the
	// stylesheet backstop in `src/styles.css` can name it.
	const sweepStyle = css({ animation: 'screeningSweep 4.5s linear infinite' });
	return (
		<div
			aria-hidden="true"
			className={cx(
				css({
					position: 'relative',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					gap: '6',
					paddingBlock: '3',
					paddingInlineStart: '6',
					// The band's right end is full-bleed, so the fixed
					// PetCompanion (bottom-right corner) covers the
					// timecode whenever the band rests at the viewport's
					// lower edge — measured on `/about`'s SCENE 01 band
					// (vision-review round 2). The page wrapper's own
					// corridor (`petSafeAreaStyle`) already insets the
					// band at `md`/`lg`, so the extra inset only has to
					// clear the sprite's ACTIVE pose (~120 px from the
					// inline end) where the corridor drops to zero
					// (`xl`). Below `md` the accepted trailing-edge
					// cost stands (Issue #1162).
					paddingInlineEnd: { base: '6', md: '24', xl: '36' },
					backgroundColor: '#120f1c',
					color: '#e4dff0',
					borderBlockWidth: '1px',
					borderBlockStyle: 'solid',
					borderBlockColor: 'rgba(223, 214, 255, 0.14)',
					overflow: 'hidden',
				}),
				className,
			)}
		>
			<span
				className={css({
					fontFamily: 'mono',
					// `md`, matching the masthead / attract-band legends:
					// the scene label is the band's readable text, and
					// `sm` sank on the inverse plate (vision-review
					// round 2).
					fontSize: 'md',
					letterSpacing: '0.14em',
					textTransform: 'uppercase',
					whiteSpace: 'nowrap',
				})}
			>
				SCENE {String(scene).padStart(2, '0')}
				{label ? ` — ${label}` : ''}
			</span>
			{/* The projector-light sweep: a soft warm bar crossing the
			    band once per cycle. Decorative only — the band carries
			    no state, so reduced motion simply never emits the
			    animation name. */}
			<span
				className={cx(
					css({
						position: 'absolute',
						insetBlock: '0',
						width: '30%',
						backgroundImage:
							'linear-gradient(90deg, transparent, rgba(245, 158, 11, 0.35), transparent)',
						pointerEvents: 'none',
					}),
					reducedMotion ? undefined : sweepStyle,
				)}
				data-motion={SCREENING_ROOM_MOTION}
			/>
			<TimecodeChip seed={timecodeSeed} />
		</div>
	);
}

/**
 * GrainOverlay — the film-grain veil. A fixed, non-interactive layer
 * of SVG noise (`/v2/j/grain.svg`, generated for this proposal) that
 * sits above the page ground and below nothing else: it is
 * `pointer-events: none` and `aria-hidden`, and its opacity is low
 * enough to never carry meaning. It is static — grain that moves is
 * motion the reduced-motion contract would have to gate, and a still
 * grain reads as film stock without animating.
 */
export function GrainOverlay({ className }: { className?: string }) {
	return (
		<div
			aria-hidden="true"
			className={cx(
				css({
					position: 'fixed',
					inset: '0',
					zIndex: '40',
					pointerEvents: 'none',
					opacity: '0.05',
					backgroundImage: 'url(/v2/j/grain.svg)',
					backgroundRepeat: 'repeat',
					backgroundSize: '180px 180px',
				}),
				className,
			)}
		/>
	);
}

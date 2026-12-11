import type { CSSProperties, ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { BinderClip, Pin, Tape, type TapeEdge } from './decor';
import { WORKSHOP_INK_REBINDS } from './ink';
import { workshopTextures } from './surfaces/textures.ts';

/**
 * workshop/artifact — the treatments that turn content into a thing
 * resting ON the bench: a pinned print, a taped note, a polaroid on
 * the mat. The wrapper owns the physical cues (paper ground, cast
 * shadow, fastener, slight tilt); the children own the content and
 * keep their own semantics, so a link inside stays a link and a
 * heading inside stays a heading.
 *
 * DOM order is the reading order: decorations are `aria-hidden` and
 * absolutely positioned, so screen readers and keyboard users meet
 * the content first and the fasteners never.
 *
 * Panda note: `css()` values must be static, so the resting tilt is
 * carried by the `--ws-tilt` custom property (set through `style`)
 * rather than interpolated into the class. The hover/focus-within
 * "pick it up" pose replaces the whole transform, which is also what
 * makes the gesture work under `prefers-reduced-motion` — the global
 * floor collapses the transition and the emphasis stays instant.
 */

export type ArtifactFastener = 'tape' | 'pin' | 'clip' | 'none';

export interface PinnedArtifactProps {
	children?: ReactNode;
	/** Which fastener plants the artifact. Default `tape`. */
	fastener?: ArtifactFastener;
	/** Tape corner / pin corner. Default `top-left`. */
	edge?: TapeEdge;
	/** Slight resting tilt in degrees — the bench is never level. */
	tilt?: number;
	/** Paper tone: `paper` (sheet) or `paperShade` (card stock). */
	tone?: 'paper' | 'paperShade';
	className?: string;
	/** Extra inline style (e.g. camera parallax depth). */
	style?: CSSProperties;
	'data-testid'?: string;
}

const ARTIFACT_TONE_CLASS: Record<NonNullable<PinnedArtifactProps['tone']>, string> = {
	paper: css({ backgroundColor: 'workshop.paper' }),
	paperShade: css({ backgroundColor: 'workshop.paperShade' }),
};

const artifactTiltStyle = (tilt: number): CSSProperties =>
	({ '--ws-tilt': `${tilt}deg` }) as CSSProperties;

/**
 * A sheet of paper pinned or taped to the bench. `position: relative`
 * so the fastener anchors to the sheet, not the page.
 */
export function PinnedArtifact({
	children,
	fastener = 'tape',
	edge = 'top-left',
	tilt = -1.2,
	tone = 'paper',
	className,
	style,
	'data-testid': testId,
}: PinnedArtifactProps) {
	return (
		<div
			data-testid={testId}
			className={cx(
				css({
					position: 'relative',
					borderRadius: '2px',
					// The cast shadow is what sells "resting on a surface":
					// soft, offset down-right, never a border.
					boxShadow: '0 10px 24px rgba(11, 16, 32, 0.22), 0 2px 6px rgba(11, 16, 32, 0.14)',
					padding: { base: '4', md: '5' },
					// Subtle physical tilt on tablet/desktop only — on narrow
					// mobile viewports rotating a full-width plate pushes its
					// corners outside 390px and causes horizontal overflow.
					transform: { base: 'none', md: 'rotate(var(--ws-tilt, 0deg))' },
					// Lift on hover/focus-within — the "pick it up" gesture.
					// The transition is decoration; the resting shadow
					// already carries the depth cue, and the global
					// reduced-motion floor collapses the transition.
					transition: 'transform 160ms ease, box-shadow 160ms ease',
					_hover: {
						transform: { base: 'translateY(-3px)', md: 'rotate(0deg) translateY(-6px)' },
						boxShadow: '0 22px 40px rgba(11, 16, 32, 0.3), 0 4px 10px rgba(11, 16, 32, 0.18)',
					},
					_focusWithin: {
						transform: { base: 'translateY(-3px)', md: 'rotate(0deg) translateY(-6px)' },
						boxShadow: '0 22px 40px rgba(11, 16, 32, 0.3), 0 4px 10px rgba(11, 16, 32, 0.18)',
					},
				}),
				ARTIFACT_TONE_CLASS[tone],
				className,
			)}
			style={{ ...WORKSHOP_INK_REBINDS, ...artifactTiltStyle(tilt), ...style }}
		>
			{fastener === 'tape' ? <Tape edge={edge} /> : null}
			{fastener === 'pin' ? <Pin color="red" /> : null}
			{fastener === 'clip' ? (
				<span
					aria-hidden="true"
					className={css({
						position: 'absolute',
						top: '-8px',
						left: '50%',
						transform: 'translateX(-50%)',
					})}
				>
					<BinderClip />
				</span>
			) : null}
			{children}
		</div>
	);
}

export interface PolaroidProps {
	/** Image source — a real cover or tool preview, never a placeholder. */
	src: string;
	alt: string;
	width?: number;
	height?: number;
	/** Handwritten-style caption under the print. */
	caption?: string;
	className?: string;
	style?: CSSProperties;
}

/**
 * A polaroid print — the cover photograph treatment used on the
 * bench and the gallery wall. White border, caption strip, tape on
 * top. The `<img>` keeps its own alt contract; the caption is plain
 * text beneath it.
 */
export function Polaroid({ src, alt, width, height, caption, className, style }: PolaroidProps) {
	return (
		<PinnedArtifact fastener="tape" edge="top-left" tilt={-1.6} className={className} style={style}>
			<img
				src={src}
				alt={alt}
				width={width}
				height={height}
				loading="lazy"
				decoding="async"
				className={css({
					display: 'block',
					width: '100%',
					height: 'auto',
					backgroundColor: 'bg.subtle',
				})}
			/>
			{caption ? (
				<p
					className={css({
						margin: '2 0 0',
						paddingBlockStart: '2',
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.04em',
						color: 'text.default',
						textAlign: 'center',
					})}
				>
					{caption}
				</p>
			) : null}
		</PinnedArtifact>
	);
}

export interface NoteCardProps {
	children?: ReactNode;
	/** Sticky-note colour — one of the tool identifier tones. */
	color?: 'paper' | 'tape' | 'toolYellow';
	className?: string;
	style?: CSSProperties;
}

const NOTE_COLOR_CLASS: Record<NonNullable<NoteCardProps['color']>, string> = {
	paper: css({ backgroundColor: 'workshop.paper' }),
	tape: css({ backgroundColor: 'workshop.tape' }),
	toolYellow: css({ backgroundColor: 'workshop.toolYellow' }),
};

const NOTE_GRAPH_CLASS = css({ backgroundImage: workshopTextures.graph });

/**
 * A sticky note / memo — graph-paper or tinted card with a push pin.
 * Used for memos, status scribbles and bench labels.
 */
export function NoteCard({ children, color = 'paper', className, style }: NoteCardProps) {
	return (
		<div
			className={cx(
				css({
					position: 'relative',
					padding: '4',
					borderRadius: '2px',
					boxShadow: '0 6px 14px rgba(11, 16, 32, 0.2)',
					fontFamily: 'sans',
					fontSize: 'sm',
					lineHeight: '1.55',
					color: 'text.default',
					transform: { base: 'none', md: 'rotate(1.4deg)' },
				}),
				NOTE_COLOR_CLASS[color],
				NOTE_GRAPH_CLASS,
				className,
			)}
			style={{ ...WORKSHOP_INK_REBINDS, ...style }}
		>
			<Pin color="red" />
			{children}
		</div>
	);
}

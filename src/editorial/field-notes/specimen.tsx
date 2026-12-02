import type { ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { FigStamp, MarginNote, Tape } from './marks';
import { Reveal } from './reveal';

/**
 * SpecimenFigure — a "cut-out photograph" mounted in the notebook
 * (Issue #1266, proposal K).
 *
 * The treatment is the field-notes grammar applied to a real image:
 * a `note.stock` mat (the white border of a mounted print), a tape
 * strip, a `FIG.n` stamp, an optional margin annotation with the
 * committed sketch arrow, and a half-degree hand-placed tilt. The
 * `<img>` keeps its own `alt` — the figure is content, the tape and
 * stamps around it are decoration (`aria-hidden`).
 *
 * `href` turns the whole specimen into the link a collector follows
 * to the case study — the same contract the hero plates already
 * keep (one artifact, one destination).
 */
export interface SpecimenFigureProps {
	/** Plate number, e.g. `FIG.01`. */
	fig: string;
	src: string;
	alt: string;
	width?: number;
	height?: number;
	/** Visible caption under the plate. */
	caption?: string;
	/** Mono meta line beside the FIG stamp (date / place / role). */
	meta?: string;
	/** Optional link — the specimen sheet's destination. */
	href?: string;
	/** `data-testid` for the specimen link (e2e / integration hooks). */
	linkTestId?: string;
	/** Extra `data-*` attributes for the specimen link (`slug` → `data-slug`). */
	linkData?: Record<string, string>;
	/** Hand-placed tilt in degrees (default −0.8). */
	rotate?: number;
	/** Show the tape strip (default true). */
	tape?: boolean;
	/** Margin annotation text, with the sketch arrow pointing at the plate. */
	annotation?: string;
	/** Extra content inside the figure (lists, links). */
	children?: ReactNode;
	className?: string;
	/** Image loading strategy; `eager` for above-the-fold plates. */
	loading?: 'eager' | 'lazy';
}

export function SpecimenFigure({
	fig,
	src,
	alt,
	width,
	height,
	caption,
	meta,
	href,
	linkTestId,
	linkData,
	rotate = -0.8,
	tape = true,
	annotation,
	children,
	className,
	loading = 'lazy',
}: SpecimenFigureProps) {
	const plate = (
		<>
			<div
				className={css({
					position: 'relative',
					backgroundColor: 'note.stock',
					borderWidth: '1px',
					borderStyle: 'solid',
					borderColor: 'border.subtle',
					borderRadius: '2px',
					padding: '3',
					boxShadow: 'sm',
					transform: `rotate(${rotate}deg)`,
				})}
			>
				{tape ? <Tape position="top-left" rotate={-6} width="64px" /> : null}
				<img
					src={src}
					alt={alt}
					width={width}
					height={height}
					loading={loading}
					decoding="async"
					className={css({
						display: 'block',
						width: '100%',
						height: 'auto',
						borderWidth: '1px',
						borderStyle: 'solid',
						borderColor: 'note.grid',
						backgroundColor: 'bg.subtle',
					})}
				/>
			</div>
			<div
				className={css({
					display: 'flex',
					alignItems: 'baseline',
					justifyContent: 'space-between',
					gap: '3',
					flexWrap: 'wrap',
					marginBlockStart: '3',
				})}
			>
				<FigStamp fig={fig} />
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
			</div>
			{caption ? (
				<figcaption
					className={css({
						marginBlockStart: '2',
						fontFamily: 'sans',
						fontSize: 'sm',
						lineHeight: '1.6',
						color: 'text.muted',
						textWrap: 'pretty',
					})}
				>
					{caption}
				</figcaption>
			) : null}
			{children}
		</>
	);

	const linkDataAttrs = Object.fromEntries(
		Object.entries(linkData ?? {}).map(([key, value]) => [`data-${key}`, value]),
	);
	const body = (
		<figure className={cx(css({ margin: '0', minWidth: '0', position: 'relative' }), className)}>
			{href ? (
				<a
					href={href}
					data-testid={linkTestId}
					{...linkDataAttrs}
					className={css({
						display: 'block',
						color: 'inherit',
						textDecoration: 'none',
						_focusVisible: {
							outline: '2px solid {colors.border.focus}',
							outlineOffset: '4px',
						},
					})}
				>
					{plate}
				</a>
			) : (
				plate
			)}
			{annotation ? <Annotation text={annotation} /> : null}
		</figure>
	);

	return <Reveal>{body}</Reveal>;
}

/**
 * The margin annotation — pencil note plus the committed sketch
 * arrow, absolutely placed in the figure's right margin on wide
 * layouts and in flow on narrow ones.
 */
function Annotation({ text }: { text: string }) {
	return (
		<div
			aria-hidden="true"
			className={css({
				display: { base: 'none', md: 'block' },
				position: 'absolute',
				top: '8',
				right: '-180px',
				width: '160px',
			})}
		>
			<MarginNote flag="reference">{text}</MarginNote>
			{/* The sketch arrow is INLINE svg (not <img>) so `currentColor`
			    resolves against the page ink and follows the theme. */}
			<svg
				aria-hidden="true"
				viewBox="0 0 120 64"
				className={css({
					display: 'block',
					width: '72px',
					height: 'auto',
					marginBlockStart: '1',
					marginInlineStart: 'auto',
					color: 'text.muted',
				})}
			>
				<g
					fill="none"
					stroke="currentColor"
					strokeWidth="1.6"
					strokeLinecap="round"
					strokeLinejoin="round"
				>
					<path d="M8 10 C 30 8, 52 14, 70 30" />
					<path d="M62 24 L72 32 L60 36" />
				</g>
			</svg>
		</div>
	);
}

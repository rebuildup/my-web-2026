import type { ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { FigStamp, MarginNote, Tape } from './parts/marks.tsx';
import { Reveal } from './parts/reveal.tsx';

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
	/** Margin annotation text — printed inside the specimen frame footer (never floating into the outer binding spine). */
	annotation?: string;
	/** Extra content inside the figure (lists, links). */
	children?: ReactNode;
	className?: string;
	/** Image loading strategy; `eager` for above-the-fold plates. */
	loading?: 'eager' | 'lazy';
	/** Bounded plate proportion for tight above-the-fold spreads. */
	plateScale?: 'default' | 'lead' | 'supporting' | 'square';
	/** Compact mat padding and footer rhythm for dense first-view spreads. */
	compact?: boolean;
}

const imageBaseClass = css({
	display: 'block',
	width: '100%',
	height: 'auto',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'note.grid',
	backgroundColor: 'bg.subtle',
});

const imageLeadClass = css({
	display: 'block',
	width: '100%',
	height: 'auto',
	maxHeight: { base: '220px', lg: '285px' },
	objectFit: 'contain',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'note.grid',
	backgroundColor: 'bg.subtle',
});

const imageSupportingClass = css({
	display: 'block',
	width: '100%',
	height: 'auto',
	maxHeight: { base: '160px', lg: '180px' },
	objectFit: 'contain',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'note.grid',
	backgroundColor: 'bg.subtle',
});

const imageSquareClass = css({
	display: 'block',
	width: '100%',
	height: 'auto',
	maxHeight: { base: '280px', lg: '360px' },
	objectFit: 'contain',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'note.grid',
	backgroundColor: 'bg.subtle',
});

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
	plateScale = 'default',
	compact = false,
}: SpecimenFigureProps) {
	const imageClass =
		plateScale === 'lead'
			? imageLeadClass
			: plateScale === 'supporting'
				? imageSupportingClass
				: plateScale === 'square'
					? imageSquareClass
					: imageBaseClass;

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
					padding: compact ? '2' : '3',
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
					className={imageClass}
				/>
				{annotation ? (
					<div
						className={css({
							display: 'flex',
							alignItems: 'baseline',
							justifyContent: 'space-between',
							gap: '3',
							flexWrap: 'wrap',
							marginBlockStart: '2',
							paddingBlockStart: '2',
							borderBlockStartWidth: '1px',
							borderBlockStartStyle: 'solid',
							borderBlockStartColor: 'note.grid',
						})}
					>
						<FigStamp fig={fig} />
						<MarginNote flag="reference" className={css({ fontSize: 'xs' })}>
							{annotation}
						</MarginNote>
					</div>
				) : null}
			</div>
			{!annotation || meta ? (
				<div
					className={css({
						display: 'flex',
						alignItems: 'baseline',
						justifyContent: 'space-between',
						gap: '3',
						flexWrap: 'wrap',
						marginBlockStart: compact ? '2' : '3',
					})}
				>
					{!annotation ? <FigStamp fig={fig} /> : null}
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
			) : null}
			{caption ? (
				<figcaption
					className={css({
						marginBlockStart: compact ? '1' : '2',
						fontFamily: 'sans',
						fontSize: 'sm',
						fontWeight: '600',
						lineHeight: '1.5',
						color: 'text.default',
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
		</figure>
	);

	return <Reveal>{body}</Reveal>;
}

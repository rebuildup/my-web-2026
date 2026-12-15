import type { ReactNode } from 'react';
import { css, cx } from '../../../../styled-system/css';
import { PageSection, type PageSectionProps } from '../../primitives/blocks/PageSection.tsx';
import { FigStamp } from './marks.tsx';

/**
 * Field-notes surfaces (Issue #1266, proposal K — FIELD NOTES).
 *
 * The observation-log world: the whole site reads as one bound field
 * notebook. This module owns its notebook ground — paper fill, graph
 * ruling, grain and binding spine — and a plain semantic canvas ground
 * for surfaces that use the shared page-background token. It also owns
 * the chapter grammar (`FieldSection` / `FieldHeading`) every route
 * composes. Hand-placed marks (tape, FIG stamp, margin note) live in
 * `./marks`, the stock sheet in `./paper`, and the entry / specimen /
 * postcard / researcher compositions in their own files.
 *
 * Ownership: this directory is display-only. It reads no binding, no
 * route and no peer obligation — the same leaf-display rule
 * `editorial` already lives under; each surface passes its own data
 * in as props.
 */

/**
 * The outer ground for a route. `notebook` is the default FIELD NOTES
 * treatment; `canvas` uses the shared semantic page background without
 * notebook textures or binding decoration.
 *
 * Render this as the OUTERMOST wrapper of a route's content. It does
 * not own `<main>` — the route's composition does.
 */
export function FieldLog({
	children,
	className,
	viewport = true,
	ground = 'notebook',
}: {
	children?: ReactNode;
	className?: string;
	/**
	 * `false` drops the `100dvh` floor — for hosts that already own the
	 * viewport contract (e.g. the tools placeholder column, which is a
	 * `100dvh` flex track of its own).
	 */
	viewport?: boolean;
	/** Page ground; the default preserves the FIELD NOTES notebook treatment. */
	ground?: 'notebook' | 'canvas';
}) {
	const usesNotebookGround = ground === 'notebook';
	return (
		<div
			className={cx(
				fieldLogClassName(viewport),
				usesNotebookGround ? notebookGroundClassName : canvasGroundClassName,
				className,
			)}
		>
			{usesNotebookGround ? (
				<>
					{/* Paper grain — a tooth over the paper, never information. */}
					<div aria-hidden="true" className={grainClassName} />
					<Spine />
				</>
			) : null}
			{children}
		</div>
	);
}

const fieldLogClassName = (viewport: boolean) =>
	css({
		position: 'relative',
		// At least one viewport tall so the selected ground, not the body
		// background, fills an overscroll or a short page. `viewport={false}`
		// leaves the floor to the host's own layout contract.
		minBlockSize: viewport ? '100dvh' : '0',
		color: 'text.default',
		isolation: 'isolate',
	});

const notebookGroundClassName = css({
	backgroundColor: 'note.paper',
	backgroundImage: {
		base: 'url(/v2/k/grid-light.svg)',
		_dark: 'url(/v2/k/grid-dark.svg)',
	},
});

const canvasGroundClassName = css({ backgroundColor: 'bg.canvas' });

const grainClassName = css({
	position: 'absolute',
	inset: '0',
	zIndex: '-1',
	pointerEvents: 'none',
	backgroundImage: 'url(/v2/k/grain.svg)',
	backgroundRepeat: 'repeat',
	opacity: '0.55',
});

/**
 * The binding spine — the gutter shadow and stitch marks of the
 * bound notebook. Vision-review fix (Issue #1266 v2): the spine used
 * to ride the horizontal centre of the spread, which put a dark band
 * across body text, hero images, thumbnails and colour specimens on
 * every route. It is now a MARGIN motif: it lives in the outer gutter
 * beside the canonical 1024 px measure, anchored to the viewport's
 * inline end, and only renders at `xl` and up — below that the page
 * margins are too narrow to hold it without touching content, so the
 * page reads as a single unbound sheet.
 */
function Spine() {
	return (
		<div aria-hidden="true" className={spineClassName}>
			<div className={spineEdgeStartClassName} />
			<div className={spineEdgeEndClassName} />
			<div className={spineStitchClassName} />
		</div>
	);
}

const spineClassName = css({
	position: 'absolute',
	top: '0',
	bottom: '0',
	// `clamp()` keeps the strip inside the gutter at every wide
	// viewport: at `xl` (1280 px) the 1024 px measure leaves a 128 px
	// margin per side, and the strip's inline-end edge never comes
	// closer than ~20 px to the screen edge nor ~36 px to the measure.
	right: 'clamp(20px, 3vw, 48px)',
	width: '44px',
	display: { base: 'none', xl: 'block' },
	pointerEvents: 'none',
});

const spineEdgeStartClassName = css({
	position: 'absolute',
	top: '0',
	bottom: '0',
	left: '0',
	width: '16px',
	backgroundImage: {
		base: 'linear-gradient(to right, rgba(20, 18, 12, 0), rgba(20, 18, 12, 0.07))',
		_dark: 'linear-gradient(to right, rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.5))',
	},
});

const spineEdgeEndClassName = css({
	position: 'absolute',
	top: '0',
	bottom: '0',
	right: '0',
	width: '16px',
	backgroundImage: {
		base: 'linear-gradient(to left, rgba(20, 18, 12, 0.07), rgba(20, 18, 12, 0))',
		_dark: 'linear-gradient(to left, rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0))',
	},
});

const spineStitchClassName = css({
	position: 'absolute',
	top: '0',
	bottom: '0',
	left: '50%',
	width: '12px',
	transform: 'translateX(-50%)',
	backgroundImage: {
		base: 'url(/v2/k/stitch-light.svg)',
		_dark: 'url(/v2/k/stitch-dark.svg)',
	},
	backgroundRepeat: 'repeat-y',
	backgroundPosition: 'center',
	backgroundSize: '12px 96px',
	opacity: '0.6',
});

/**
 * A chapter of the log — the notebook grammar's section. Renders the
 * shared `PageSection` rhythm (so padding / tone / separator stay
 * owned by the layout system) and puts the chapter heading on top:
 * a mono `CH.n —` eyebrow, the bilingual title, an optional lede and
 * an optional `FIG.n` plate number on the trailing edge.
 *
 * `labelledBy` defaults to `${id}-heading`; pass it explicitly when
 * the section id and the heading id must differ.
 */
export interface FieldSectionProps extends Omit<PageSectionProps, 'children'> {
	/** Chapter eyebrow, e.g. `CH.02 — Site status`. */
	eyebrow?: string;
	/** Chapter title (h2). */
	title?: string;
	/** English rendering of the title. */
	titleEn?: string;
	/** Optional lede under the title. */
	description?: string;
	/** Optional figure number, e.g. `FIG.02`. */
	fig?: string;
	children?: ReactNode;
}

export function FieldSection({
	eyebrow,
	title,
	titleEn,
	description,
	fig,
	labelledBy,
	id,
	children,
	...sectionProps
}: FieldSectionProps) {
	const headingId = labelledBy ?? (id ? `${id}-heading` : undefined);
	return (
		<PageSection labelledBy={headingId} id={id} {...sectionProps}>
			{eyebrow || title ? (
				<FieldHeading
					id={headingId}
					eyebrow={eyebrow}
					title={title}
					titleEn={titleEn}
					description={description}
					fig={fig}
				/>
			) : null}
			{children}
		</PageSection>
	);
}

/**
 * The chapter heading block. `eyebrow` is the mono chapter line,
 * `title`/`titleEn` the bilingual h2, `fig` the plate number a
 * field notebook prints in the margin.
 */
export function FieldHeading({
	id,
	eyebrow,
	title,
	titleEn,
	description,
	fig,
}: {
	id?: string;
	eyebrow?: string;
	title?: string;
	titleEn?: string;
	description?: string;
	fig?: string;
}) {
	return (
		<header
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '3',
				marginBlockEnd: '8',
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
				{fig ? <FigStamp fig={fig} /> : null}
			</div>
			{title ? (
				<h2
					id={id}
					className={css({
						margin: '0',
						fontFamily: 'heading',
						fontSize: '2xl',
						fontWeight: '700',
						lineHeight: '1.15',
						letterSpacing: '-0.025em',
						textWrap: 'balance',
						color: 'text.default',
					})}
				>
					{titleEn ? (
						<>
							<span className={css({ display: 'block' })}>{title}</span>{' '}
							<span className={css({ display: 'block', color: 'text.muted' })}>{titleEn}</span>
						</>
					) : (
						title
					)}
				</h2>
			) : null}
			{description ? (
				<p
					className={css({
						margin: '0',
						fontFamily: 'sans',
						fontSize: 'md',
						lineHeight: '1.6',
						color: 'text.muted',
						textWrap: 'pretty',
						maxWidth: '640px',
					})}
				>
					{description}
				</p>
			) : null}
		</header>
	);
}

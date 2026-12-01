import type { ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { focusRingMedia } from '../primitives/shared-styles';

/**
 * SpatialPlate — the poster-plate frame of the adopted direction
 * (Issue #1384, `docs/visual/spatial-direction-2026.md`; the
 * publish-poster grammar from #1373/#1379).
 *
 * A plate is a hairline-bordered mount: 8 px paper padding, the
 * media inside, a mono caption row underneath, and the ledger `№`
 * badge pinned to the top-right corner. It is the unit every
 * "evidence" surface hangs — hero exhibits, selected works, ledger
 * rows' thumbnails — so a work reads as a printed plate, not a
 * card in a grid.
 *
 * The frame is semantic tokens only (`border.subtle`, `bg.surface`,
 * `text.*`), so inside a `tone="inverse"` or `field.*` section the
 * PageSection rebinding carries the plate's ink for free — no
 * per-tone variant needed.
 *
 * `href` makes the WHOLE plate the link (cover + caption move
 * together, like the hero evidence rail's lead plate); without it
 * the plate is a static figure.
 */
export interface SpatialPlateProps {
	/** Ledger number printed on the badge and caption, e.g. `003`. */
	index?: string;
	/** Work title in the caption row. */
	title?: string;
	/** Right-hand caption meta — facet, role, year… keep it mono. */
	meta?: string;
	/** Case-study / detail link; the whole plate becomes the anchor. */
	href?: string;
	/** Extra classes for placement (rotation, span, absolute crop). */
	className?: string;
	/** Media — an `<img>` or a `PortfolioMediaFigure`; editorial stays peer-free. */
	children?: ReactNode;
	/** `data-*` hooks for tests/e2e. */
	[key: `data-${string}`]: string | number | boolean | undefined;
}

const plateStyle = /*#__PURE__*/ css({
	display: 'block',
	position: 'relative',
	padding: '2',
	backgroundColor: 'bg.surface',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	color: 'inherit',
	textDecoration: 'none',
	transition: 'border-color 160ms ease, background-color 160ms ease',
	_hover: {
		borderColor: 'accent.field.code',
		backgroundColor: 'bg.subtle',
	},
	_focusVisible: focusRingMedia,
});

const plateNoStyle = /*#__PURE__*/ css({
	position: 'absolute',
	top: '-1px',
	right: '-1px',
	padding: '1',
	paddingInline: '2',
	fontFamily: 'mono',
	fontSize: '2xs',
	letterSpacing: '0.1em',
	color: 'accent.field.code',
	backgroundColor: 'bg.canvas',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
});

const plateCaptionStyle = /*#__PURE__*/ css({
	display: 'flex',
	justifyContent: 'space-between',
	gap: '3',
	paddingBlock: '1',
	paddingInline: '1',
	fontFamily: 'mono',
	fontSize: '2xs',
	letterSpacing: '0.14em',
	color: 'text.muted',
});

const plateCaptionTitleStyle = /*#__PURE__*/ css({
	fontWeight: '400',
	color: 'text.default',
});

export function SpatialPlate({
	index,
	title,
	meta,
	href,
	className,
	children,
	...rest
}: SpatialPlateProps) {
	const hasCaption = title !== undefined || meta !== undefined;
	const inner = (
		<>
			{children}
			{hasCaption ? (
				<span className={plateCaptionStyle}>
					<span className={plateCaptionTitleStyle}>{title}</span>
					{meta ? <span>{meta}</span> : null}
				</span>
			) : null}
			{index ? (
				<span className={plateNoStyle} aria-hidden="true">
					№{index}
				</span>
			) : null}
		</>
	);
	const cls = cx(plateStyle, className);
	if (href) {
		return (
			<a {...rest} data-spatial-plate="" href={href} className={cls}>
				{inner}
			</a>
		);
	}
	return (
		<figure {...rest} data-spatial-plate="" className={cls} style={{ margin: 0 }}>
			{inner}
		</figure>
	);
}

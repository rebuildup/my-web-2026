import type { ReactNode } from 'react';
import { css } from '../../../../styled-system/css';
import { Container } from '../layout/Container.tsx';

/**
 * PageClosing — the standard end of a public page (Issue #1657).
 *
 * Why a primitive
 * ---------------
 * Before #1657 every public page ended differently: `/portfolio` put
 * the reaction widget in a second `Container` inside its own measure
 * track (so the widget and the article above it disagreed on both
 * width and left edge), `/contact` wrapped it in a padded band,
 * `/tools` and `/projects/dotfiles` rendered it bare at the viewport
 * edge, and `/about` reached it through the footer's slot. The
 * owner's production review measured the result: the same widget, four
 * widths, none of them Home's.
 *
 * Home is the reference. There the widget is a direct child of the
 * reading column (`src/routes/index.tsx`), so it sits on the 800px
 * measure, at the page's end, directly after the last section. This
 * primitive is that coordinate, once: one measure, one vertical
 * beat, and the page's own content in the slots.
 *
 * Ownership
 * ---------
 * The primitive owns the COORDINATE and the beat — never the widget,
 * the copy or the consent behaviour. Both slots are passed in by the
 * route that renders them, so `editorial` stays a leaf: it imports no
 * reaction widget (`src/home/reactions/**`) and no privacy notice
 * (`src/home/privacy/**`), and neither of those obligations has to
 * know where on the page it lands.
 *
 * Do not grow a second closing band next to this one. A page that
 * needs the widget also needs the notice line under it (the widget
 * writes a cookie; the notice is the sentence that says so), and both
 * belong to the same column.
 */
export interface PageClosingProps {
	/** The reaction widget (`src/home/reactions/widget.tsx`). */
	readonly reactions?: ReactNode;
	/**
	 * The data-retention pointer (`PrivacyNoticeCompact bare`). Rendered
	 * one short beat under the widget, so it reads as the footnote to
	 * the surface that caused it rather than as a second band.
	 */
	readonly notice?: ReactNode;
	/**
	 * `true` when the caller already composes on a measured column — a
	 * page frame whose centre track is the reading measure
	 * (`PAGE_MEASURE_GRID`, `/portfolio`'s own grid). The band then
	 * inherits that column instead of opening a second `Container`,
	 * which would subtract another gutter (Issue #1657: nesting is what
	 * produced the 736px widget in the first place).
	 *
	 * Every other page leaves it unset: the band establishes the
	 * reading measure itself (`Container` default).
	 */
	readonly measuredByParent?: boolean;
	/** `data-testid` hook for browser measurement. */
	readonly testId?: string;
}

export function PageClosing({
	reactions,
	notice,
	measuredByParent = false,
	testId,
}: PageClosingProps) {
	const body = (
		<>
			{reactions}
			{notice === undefined ? null : <div className={css({ marginBlockStart: '4' })}>{notice}</div>}
		</>
	);
	return (
		<div
			data-page-closing=""
			data-page-closing-measure={measuredByParent ? 'parent' : 'self'}
			data-testid={testId}
			className={css({
				// The same page-end beat `/contact` carried before the
				// primitive existed, on Home's ladder: a short beat above
				// the widget, the page's closing breath below it.
				paddingBlockStart: { base: '6', md: '8' },
				paddingBlockEnd: { base: '6', md: '10' },
			})}
		>
			{measuredByParent ? body : <Container>{body}</Container>}
		</div>
	);
}

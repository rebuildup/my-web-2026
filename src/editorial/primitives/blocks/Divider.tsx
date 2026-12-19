import { css, cx } from '../../../../styled-system/css';

/**
 * Divider — the standalone content-width hairline (Issue #1582).
 *
 * Why a primitive
 * --------------
 * `PageSection`'s `separator` prop let a section carry a divider as a
 * side effect, and that hairline stretched FULL-BLEED past the content
 * column to the viewport edges — recorded as a design error in the
 * #1562 review. A divider a page explicitly places must instead be an
 * independent element that obeys the content width it is put in.
 * (Removing `separator` itself is Issue #1562's scope, not this file's.)
 *
 * The contract
 * ------------
 *   - **Content width, never full-bleed.** The rule is `width: 100%`
 *     of the parent — inside a `Container` that is exactly the
 *     content column. No negative margins, no viewport units, no
 *     width cap of its own: the placement context owns the measure,
 *     the divider simply fills it.
 *   - **Home-baseline look.** The same minimal hairline Home uses
 *     (footer rule, hero index rail — `src/routes/index.tsx`,
 *     `src/home/hero.tsx`): `1px solid` in `border.subtle`. No
 *     gradient, no shadow, no ornament.
 *   - **Spacing belongs to the parent.** `margin: 0`; the rhythm
 *     comes from the surrounding Flow/Stack gap, exactly like the
 *     hairlines Home draws as section borders.
 *
 * Accessibility
 * -------------
 *   - Default renders a semantic `<hr>` (implicit `role="separator"`):
 *     a thematic break between content blocks that assistive tech
 *     should announce.
 *   - `decorative` renders an `aria-hidden="true"` `<div>` instead:
 *     a purely visual rule that carries no document structure, so it
 *     must stay out of the accessibility tree.
 */
export interface DividerProps {
	/**
	 * Render as a purely visual rule (`<div aria-hidden="true">`)
	 * instead of a semantic `<hr>`. Use when the line only decorates
	 * and separates no meaningful content.
	 */
	decorative?: boolean;
	className?: string;
	/** Pass-through `data-*` attributes for E2E/integration selectors. */
	[key: `data-${string}`]: string | number | boolean | undefined;
}

export function Divider({ decorative = false, className, ...rest }: DividerProps) {
	const ruleClassName = cx(
		css({
			// Content-width contract (Issue #1582): 100% of the parent,
			// nothing that can reach past the content column.
			width: '100%',
			margin: '0',
			// Home-baseline hairline: 1px solid border.subtle.
			border: 'none',
			borderBlockStartWidth: '1px',
			borderBlockStartStyle: 'solid',
			borderBlockStartColor: 'border.subtle',
		}),
		className,
	);
	if (decorative) {
		return <div aria-hidden="true" className={ruleClassName} {...rest} />;
	}
	return <hr className={ruleClassName} {...rest} />;
}

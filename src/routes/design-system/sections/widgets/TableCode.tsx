import { css } from '../../../../../styled-system/css';
import { TableCodeFixture } from '../../../../editorial/blocks/table.tsx';
import { Disclosure } from '../../../../editorial/primitives/controls/Disclosure.tsx';
import { vStackGap10 } from '../../../../editorial/primitives/type/shared-styles.ts';

/**
 * Table / code readability — the `/design-system` mirror of the
 * Issue #407 fixture.
 *
 * The section renders the shipped fixture itself rather than a copy of
 * it, so the public screen and the Storybook story and the Chromium
 * capture (`scripts/capture-a11y-table-code.mjs`) are the same DOM.
 *
 * Issue #1266 round-5 design review — the four fixture states are the
 * chapter's repetitive full pattern, so they fold into a disclosure:
 * the section entry carries the specimen strip and the contract
 * sentence, and the complete 正常 / 空 / 失敗 / 縮小 set is one click
 * away. The capture harness renders `TableCodeFixture` directly (not
 * this page), so the measured DOM is unchanged.
 *
 * At 375 px the four fixture states are where the Issue's completion
 * condition is visible: each table and each code block keeps its scroll
 * inside its own box, so the page itself never scrolls sideways, and
 * the caption plus `scope` keep the structure available to assistive
 * technology.
 *
 * The copy is verification copy — public WCAG 2.2 criterion names and
 * what the shipped component provides for each. No product fact.
 */
export function TableCode() {
	return (
		<div className={css(vStackGap10)}>
			<Disclosure summary="4 状態の fixture を表示 — 正常 / 空 / 失敗 / 縮小">
				<TableCodeFixture />
			</Disclosure>
		</div>
	);
}

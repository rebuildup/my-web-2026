import { css } from '../../../../../styled-system/css';
import { vStackGap10 } from '../../../../editorial/primitives/type/shared-styles.ts';
import { CJK_MODES, CjkLineBreakShowcase } from '../../../../editorial/type/break.tsx';

/**
 * CJK line-break verification blocks — the `/design-system` mirror of
 * the Issue #431 fixture.
 *
 * The showcase renders the three opt-in levels in sequence
 * (shipped default → `lang` → `lang` + CJK typography) so a reader
 * can diff them without leaving the page, and
 * `scripts/cjk-line-break-measure.mjs` measures the very same DOM:
 * the wrapper carries `data-cjk-showcase`, and each locale wrapper
 * carries `data-cjk-sample` / `data-cjk-mode` / `lang`.
 *
 * Issue #1266 round-31 (g02) — each MODE is one comparison unit, so
 * the units are framed: every showcase after the first opens with a
 * hairline top rule plus a full beat of air, making the ①/②/③
 * boundaries visible at a glance on the now full-measure section.
 * The divider lives on this route's wrapper only — the shared
 * `CjkLineBreakShowcase` DOM the harness and Storybook measure is
 * unchanged.
 *
 * The copy is verification copy (see `src/editorial/type/break.tsx`
 * for the full contract): no product facts, and no published text is
 * changed by rendering it here.
 */
export function CjkLineBreak() {
	return (
		<div className={css(vStackGap10)}>
			{CJK_MODES.map((spec, index) => (
				<div
					key={spec.mode}
					className={css(
						index > 0
							? {
									borderBlockStartWidth: '1px',
									borderBlockStartStyle: 'solid',
									borderBlockStartColor: 'border.subtle',
									paddingBlockStart: '10',
								}
							: {},
					)}
				>
					<CjkLineBreakShowcase spec={spec} />
				</div>
			))}
		</div>
	);
}

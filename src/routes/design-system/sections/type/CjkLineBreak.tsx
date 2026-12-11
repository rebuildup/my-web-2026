import { css } from '../../../../../styled-system/css';
import { Disclosure } from '../../../../editorial/primitives/controls/Disclosure.tsx';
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
 * Issue #1266 round-5 design review — the shipped default stays
 * visible as the chapter's working specimen; the two opt-in levels
 * (the same four locales rendered twice more) fold into a
 * disclosure, so the comparison is one click away without tripling
 * the section's scroll. The DOM is unchanged — the measure harness
 * opens the details before it reads the samples.
 *
 * The copy is verification copy (see `src/editorial/cjk-line-break.tsx`
 * for the full contract): no product facts, and no published text is
 * changed by rendering it here.
 */
export function CjkLineBreak() {
	const [defaultMode, ...optInModes] = CJK_MODES;
	return (
		<div className={css(vStackGap10)}>
			{defaultMode ? <CjkLineBreakShowcase key={defaultMode.mode} spec={defaultMode} /> : null}
			{optInModes.length > 0 ? (
				<Disclosure summary="opt-in の 2 段階を表示 — lang のみ / lang + CJK タイポグラフィ">
					<div className={css(vStackGap10)}>
						{optInModes.map((spec) => (
							<CjkLineBreakShowcase key={spec.mode} spec={spec} />
						))}
					</div>
				</Disclosure>
			) : null}
		</div>
	);
}

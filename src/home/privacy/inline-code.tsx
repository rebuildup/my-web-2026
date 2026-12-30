import type { ReactNode } from 'react';
import { css } from '../../../styled-system/css';

/**
 * The registry's published sentences mark identifiers the way their source
 * does — `mw_actor_id`, `reactions.actor_id`, `/admin/**`, `access_counters` —
 * with backticks. Rendered as plain text, those backticks reached the screen as
 * literal grave accents on `/privacy` and in the footer notice, which is the
 * authoring notation leaking into the reader's view (Issue #1559).
 *
 * The distinction the author wrote is a TYPOGRAPHIC one (identifier vs prose),
 * so it is rendered as a real `<code>` element instead of being stripped: the
 * words are unchanged, and the copy-approval gate still sees the same
 * sentences in `src/privacy/data-lifecycle.ts`.
 *
 * Unbalanced backticks are not a display decision — they are an authoring
 * defect in the data — so the text renders unchanged rather than turning the
 * rest of the sentence into a code span.
 */
const codeSpanClass = css({
	fontFamily: 'mono',
	fontSize: '0.92em',
	color: 'text.default',
	overflowWrap: 'anywhere',
});

export function inlineCode(text: string): ReactNode {
	let nodes: ReactNode[] | undefined;
	let cursor = 0;
	while (cursor < text.length) {
		const start = text.indexOf('`', cursor);
		if (start === -1) break;
		const end = text.indexOf('`', start + 1);
		if (end === -1) return text;
		nodes ??= [];
		nodes.push(
			text.slice(cursor, start),
			<code key={start} className={codeSpanClass}>
				{text.slice(start + 1, end)}
			</code>,
		);
		cursor = end + 1;
	}
	if (!nodes) return text;
	nodes.push(text.slice(cursor));
	return nodes;
}

/**
 * One bilingual `ja` + `lang="en"` passage pair, the unit every registry
 * sentence renders as. Both halves go through {@link inlineCode}: the English
 * sentences carry the same identifiers.
 */
export function BilingualPassage({ ja, en }: { ja: string; en: string }) {
	return (
		<>
			{inlineCode(ja)}
			<span lang="en"> {inlineCode(en)}</span>
		</>
	);
}

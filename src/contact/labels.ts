import type { Purpose } from './schema.ts';

/**
 * Visitor-facing purpose labels (split from `schema.ts` for Issue
 * #1009): the page needs only this map, and importing it from the
 * schema module would bundle the whole Zod contract — internal field
 * names included — into the client JavaScript. `Purpose` stays a
 * type-only edge, so `schema.ts` never enters the client graph.
 *
 * Wording (Issue #1558): each purpose answers the visitor's question
 * 「何の用件でここへ行くのか」 in the words they would use, not in the
 * internal enum's words. A route's purpose is the reason it is on the
 * page, so the label is a short answer, not a noun phrase about the
 * owner's process.
 *
 * There is one map, not a JA/EN pair: `/contact` renders Japanese, the
 * handles are already Latin text, and an unrendered English duplicate
 * is payload the visitor never reads. A second locale adds its map when
 * the surface actually ships in it.
 */
export const PURPOSE_LABEL_JA: Record<Purpose, string> = {
	recruitment: '採用・仕事の相談',
	technical: '技術的な話題・不具合の報告',
	distribution: '公開した作品について',
	'commission-intake': '制作依頼の窓口',
	other: 'その他の連絡',
};

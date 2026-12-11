import { css } from '../../../../styled-system/css';

/**
 * TitleRuns — phrase-aware title rendering for `/portfolio`
 * (Issue #1266 round-4, g04 defect).
 *
 * The review caught 「宇部高専祭ウェブサイト2025」 breaking
 * 「ウェブサ／イト」 mid-word. `word-break: auto-phrase` already
 * applies site-wide, but it is a heuristic: when the phrase
 * segmenter does not fire (or the line is tight), the line breaker
 * is still free to split inside a katakana loanword. This helper
 * removes the dependence: the title is tokenised into script runs
 * — 漢字・ひらがな / カタカナ / ASCII — and each run renders as an
 * `inline-block`, an atomic box the line breaker cannot enter. A
 * break can then only happen BETWEEN runs, so 「ウェブサイト」
 * stays whole in every browser, with or without phrase analysis.
 *
 * Runs are short words by construction (script transitions are the
 * only split points), so an atomic run can never exceed a line
 * measure at any shipped title size; `overflow-wrap: break-word`
 * on `body` remains the last-resort guard for pathological input.
 * Titles without CJK return the plain string untouched.
 */

const KATAKANA = /[゠-ヿㇰ-ㇿ]/;
const CJK = /[㐀-䶿一-鿿豈-﫿぀-ゟ]/;
const WORD = /[A-Za-z0-9]/;

type RunKind = 'katakana' | 'cjk' | 'word' | 'other';

function kindOf(ch: string): RunKind {
	if (KATAKANA.test(ch)) return 'katakana';
	if (CJK.test(ch)) return 'cjk';
	if (WORD.test(ch)) return 'word';
	return 'other';
}

/**
 * Split a title into atomic runs. Whitespace stays a plain text
 * node (it is a legitimate break opportunity); every other
 * character joins the run of its script class — punctuation and
 * symbols ride with the preceding run so 「/」「—」 never orphan.
 */
function runsOf(text: string): { kind: RunKind | 'space'; text: string }[] {
	const runs: { kind: RunKind | 'space'; text: string }[] = [];
	for (const ch of text) {
		if (/\s/.test(ch)) {
			runs.push({ kind: 'space', text: ch });
			continue;
		}
		const kind = kindOf(ch);
		const last = runs[runs.length - 1];
		// 'other' (punctuation / symbols) rides with the run it
		// follows so 「/」「—」 never orphan onto their own box.
		const mergeKind =
			kind === 'other' ? (last && last.kind !== 'space' ? last.kind : 'other') : kind;
		if (last && last.kind !== 'space' && last.kind === mergeKind) {
			last.text += ch;
		} else {
			runs.push({ kind: mergeKind, text: ch });
		}
	}
	return runs;
}

const atomicRunClass = css({ display: 'inline-block' });

export function TitleRuns({ text }: { text: string }) {
	// Fast path: no CJK → the string renders byte-exact as before.
	if (!/[぀-ヿ㐀-鿿]/.test(text)) return <>{text}</>;
	return (
		<>
			{runsOf(text).map((run, index) =>
				run.kind === 'space' ? (
					// biome-ignore lint/suspicious/noArrayIndexKey: runs are positional by construction
					<span key={index}>{run.text}</span>
				) : (
					// biome-ignore lint/suspicious/noArrayIndexKey: runs are positional by construction
					<span key={index} className={atomicRunClass}>
						{run.text}
					</span>
				),
			)}
		</>
	);
}

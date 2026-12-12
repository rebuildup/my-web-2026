import { Fragment } from 'react';

/**
 * Work titles wrap at SCRIPT boundaries, never mid-word (round-4
 * defect review, Issue #1266): 「宇部高専祭ウェブサイト2025」 used
 * to break 「ウェブサ｜イト」 inside the loanword because the UA's
 * phrase breaker (`word-break: auto-phrase`) is not honoured by
 * every engine, so CJK text falls back to breaking anywhere.
 *
 * The fix is the classic Japanese-web pairing: `word-break:
 * keep-all` on the heading forbids breaks inside a "word", and a
 * `<wbr>` is emitted between maximal script runs — kanji+hiragana
 * (okurigana stays attached to its stem), katakana, latin/digits,
 * anything else. The title can then only break where a reader
 * would look for one: 宇部高専祭 | ウェブサイト | 2025. A run
 * wider than the column itself still wraps via the base layer's
 * `overflow-wrap: break-word` — the last-resort rescue, not the
 * everyday rule.
 */
type TitleRunClass = 'jp' | 'kana' | 'latin' | 'other';

function titleRunClass(char: string): TitleRunClass {
	const cp = char.codePointAt(0) ?? 0;
	// Han ideographs + hiragana letters: one "word" class, so
	// okurigana (書き, 作り方) never separates from its stem.
	if (
		(cp >= 0x4e00 && cp <= 0x9fff) ||
		(cp >= 0x3400 && cp <= 0x4dbf) ||
		(cp >= 0x3041 && cp <= 0x3096)
	) {
		return 'jp';
	}
	// Katakana incl. the prolonged sound mark (ー) and half-width forms.
	if ((cp >= 0x30a1 && cp <= 0x30fa) || cp === 0x30fc || (cp >= 0xff66 && cp <= 0xff9d)) {
		return 'kana';
	}
	if ((cp >= 0x41 && cp <= 0x5a) || (cp >= 0x61 && cp <= 0x7a) || (cp >= 0x30 && cp <= 0x39)) {
		return 'latin';
	}
	return 'other';
}

function splitTitleRuns(text: string): string[] {
	const runs: string[] = [];
	let current = '';
	let currentClass: TitleRunClass | null = null;
	for (const char of text) {
		const cls = titleRunClass(char);
		if (cls === currentClass) {
			current += char;
		} else {
			if (current) runs.push(current);
			current = char;
			currentClass = cls;
		}
	}
	if (current) runs.push(current);
	return runs;
}

/**
 * The title text with `<wbr>` break opportunities at every script
 * boundary — pair it with `wordBreak: 'keep-all'` on the heading so
 * those are the ONLY places a line may break.
 */
export function TitleRuns({ text }: { text: string }) {
	// Each key carries the run's offset into the source text, so a
	// repeated run still gets a stable, non-positional identity.
	let offset = 0;
	const parts = splitTitleRuns(text).map((run, index) => {
		const key = `${offset}:${run}`;
		offset += run.length;
		return { index, key, run };
	});
	return (
		<>
			{parts.map(({ index, key, run }) => (
				<Fragment key={key}>
					{index > 0 ? <wbr /> : null}
					{run}
				</Fragment>
			))}
		</>
	);
}

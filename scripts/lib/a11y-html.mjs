/**
 * The small HTML/JSX scanners the static a11y gates share.
 *
 * Six `check-a11y*` scripts each carried a private copy of `matchBrace` (and
 * four of them a private `findTagEnd`, two a private `parseAttributes`) — the
 * same scanners, copy-pasted, so a fix to one (an escaped quote, a `>` inside
 * a JSX expression) never reached the rest. They live here now; each gate
 * imports what it needs and re-exports it for its own test.
 */

/** Index of the `}` that closes the `{` at `start`, honouring quotes. */
export function matchBrace(text, start) {
	let depth = 0;
	let quote = null;
	for (let index = start; index < text.length; index += 1) {
		const char = text[index];
		if (quote) {
			if (char === '\\') {
				index += 1;
				continue;
			}
			if (char === quote) quote = null;
			continue;
		}
		if (char === '"' || char === "'" || char === '`') {
			quote = char;
			continue;
		}
		if (char === '{') depth += 1;
		if (char === '}') {
			depth -= 1;
			if (depth === 0) return index;
		}
	}
	return -1;
}

/** Index of the `>` that closes the tag opened at `start`, honouring `{}`. */
export function findTagEnd(code, start) {
	let depth = 0;
	let quote = null;
	for (let index = start; index < code.length; index += 1) {
		const char = code[index];
		if (quote) {
			if (char === '\\') {
				index += 1;
				continue;
			}
			if (char === quote) quote = null;
			continue;
		}
		if (char === '"' || char === "'" || char === '`') {
			quote = char;
			continue;
		}
		if (char === '{') {
			depth += 1;
			continue;
		}
		if (char === '}') {
			depth -= 1;
			continue;
		}
		if (char === '>' && depth === 0) return index;
	}
	return -1;
}

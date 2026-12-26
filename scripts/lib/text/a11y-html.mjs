import { readdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The small HTML/JSX scanners the static a11y gates share.
 *
 * Six `check-a11y*` scripts each carried a private copy of `matchBrace` (and
 * four of them a private `findTagEnd`, two a private `parseAttributes`) — the
 * same scanners, copy-pasted, so a fix to one (an escaped quote, a `>` inside
 * a JSX expression) never reached the rest. They live here now; each gate
 * imports what it needs and re-exports it for its own test.
 */

/** The only source suffix that can render markup in this repository. */
const TSX_SUFFIX = '.tsx';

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

/** Attribute tokens of a tag body: a bare name, name="value", or a {...spread}. */ export function parseAttributes(
	text,
) {
	const attributes = [];
	let index = 0;
	while (index < text.length) {
		const char = text[index];
		if (/\s/.test(char)) {
			index += 1;
			continue;
		}
		if (char === '{') {
			// A spread (`{...props}`) or a bare expression container.
			const end = matchBrace(text, index);
			if (end === -1) break;
			index = end + 1;
			continue;
		}
		let nameEnd = index;
		while (nameEnd < text.length && /[A-Za-z0-9_:.-]/.test(text[nameEnd])) nameEnd += 1;
		if (nameEnd === index) {
			index += 1;
			continue;
		}
		const name = text.slice(index, nameEnd);
		index = nameEnd;
		let cursor = index;
		while (cursor < text.length && /\s/.test(text[cursor])) cursor += 1;
		if (text[cursor] !== '=') {
			attributes.push({ name, kind: 'boolean', value: 'true' });
			continue;
		}
		cursor += 1;
		while (cursor < text.length && /\s/.test(text[cursor])) cursor += 1;
		const valueChar = text[cursor];
		if (valueChar === '"' || valueChar === "'") {
			const end = text.indexOf(valueChar, cursor + 1);
			const stop = end === -1 ? text.length : end;
			attributes.push({ name, kind: 'string', value: text.slice(cursor + 1, stop) });
			index = stop + 1;
			continue;
		}
		if (valueChar === '{') {
			const end = matchBrace(text, cursor);
			const stop = end === -1 ? text.length : end;
			attributes.push({ name, kind: 'expression', value: text.slice(cursor + 1, stop) });
			index = stop + 1;
			continue;
		}
		let end = cursor;
		while (end < text.length && !/\s/.test(text[end])) end += 1;
		attributes.push({ name, kind: 'string', value: text.slice(cursor, end) });
		index = end;
	}
	return attributes;
}

/**
 * Every `.tsx` file under `directory`, recursively.
 *
 * Four static a11y gates scan the shipped `.tsx` sources — the image `alt`
 * gate, the video `caption` gate, the live-region gate and the text-`size`
 * gate — and each carried this walker. Three filtered by a local
 * `SCAN_SUFFIX` constant that was `'.tsx'` in all of them, and the fourth
 * spelled the suffix inline, so a gate that grew a second suffix would have
 * silently scanned a different file set from its siblings. The suffix is part
 * of the answer ("which files can render markup"), so it lives here.
 *
 * Plain `readdirSync`: the caller has already decided the directory exists
 * (it is `src/`, or a subdirectory of it), and a gate that silently scanned
 * nothing would be worse than one that failed.
 *
 * @param {string} directory directory to walk
 * @returns {string[]} paths of the `.tsx` files below it
 */
export function collectTsxFiles(directory) {
	const files = [];
	for (const entry of readdirSync(directory, { withFileTypes: true })) {
		const path = join(directory, entry.name);
		if (entry.isDirectory()) {
			files.push(...collectTsxFiles(path));
			continue;
		}
		if (!entry.name.endsWith(TSX_SUFFIX)) continue;
		files.push(path);
	}
	return files;
}

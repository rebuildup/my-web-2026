/**
 * One Markdown document reader for the preview-parity checks (Issue #1621).
 *
 * Every `scripts/parity/**` test compares a committed document against the
 * preview data that restates it, and each one needs the same three
 * questions answered: which `##` headings does the document declare, what
 * is each section's body, and which bullets does a body carry. The three
 * readers were copied into each test, so the fence handling — the part
 * that decides whether a `##` inside a code block counts — could drift
 * from one check to the next. They live here instead.
 *
 * The readers are deliberately textual: the parity checks compare the
 * document AS COMMITTED, not an evaluated module.
 */

/**
 * The document's `##` headings, in order.
 *
 * `###` sub-headings are NOT included (the character after `##` must be
 * a space), and a heading inside a fenced code block is not a heading —
 * the fence state is tracked so a fence in the document cannot invent
 * one.
 *
 * @param {string} markdown whole document
 * @returns {string[]} heading text, in document order
 */
export function documentHeadings(markdown) {
	const headings = [];
	let inFence = false;
	for (const line of markdown.split('\n')) {
		if (/^\s*```/.test(line)) {
			inFence = !inFence;
			continue;
		}
		if (inFence) continue;
		const match = /^## (.+)$/.exec(line);
		if (match) headings.push(match[1]);
	}
	return headings;
}

/**
 * The document split into sections, keyed by heading.
 *
 * The body of a section is everything up to the next `##` heading; the
 * `###` sub-headings stay inside the body, because a sub-heading is
 * part of the section it belongs to.
 *
 * @param {string} markdown whole document
 * @returns {Map<string, { heading: string, body: string[] }>}
 */
export function documentSections(markdown) {
	const sections = new Map();
	let current = null;
	let inFence = false;
	for (const line of markdown.split('\n')) {
		if (/^\s*```/.test(line)) {
			inFence = !inFence;
			if (current) current.body.push(line);
			continue;
		}
		if (!inFence) {
			const heading = /^## (.+)$/.exec(line);
			if (heading) {
				current = { heading: heading[1], body: [] };
				sections.set(heading[1], current);
				continue;
			}
		}
		if (current) current.body.push(line);
	}
	return sections;
}

/**
 * The bullet lines of one section body, `- ` prefix stripped.
 *
 * @param {string[]} body section body lines
 * @returns {string[]} bullet text
 */
export function sectionBullets(body) {
	return body.filter((line) => /^- /.test(line)).map((line) => line.slice(2));
}

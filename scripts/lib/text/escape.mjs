/**
 * The two escapers the operator scripts each wrote for themselves
 * (Issue #1621).
 *
 * `escapeHtml` — text placed into an HTML report page.
 * `escapeRegExp` — text placed into a `RegExp` source.
 *
 * Both answer the same question ("how does this value have to be written for
 * the grammar that will read it"), both had been copied file-by-file, and
 * both are one line of policy, so they share a module.
 *
 * ---
 *
 * Why this module exists
 * ----------------------
 * Twenty-eight `scripts/**` modules each built an HTML report page, and each
 * carried its own private `escapeHtml` (or `escapeXml`, or `htmlEscape`).
 * They were not the same function. Four variants existed across those copies:
 *
 *   - `& < > "` (the majority),
 *   - `& < >` only,
 *   - `& < > " '`,
 *   - a numeric-reference form.
 *
 * A report that escaped three characters and one that escaped five produced
 * different pages from the same measurement, and which one a new report got
 * depended on which sibling it was copied from. The character set is a
 * property of "this text is going into HTML", not of the report, so it lives
 * here and every report imports it.
 *
 * Two deliberate decisions
 * ------------------------
 * `'` is escaped as `&#39;` even though a text node does not need it: the
 * same value is often interpolated into a single-quoted attribute a few lines
 * later, and a reviewer cannot be asked to prove it never is. Escaping all
 * five characters is the state that cannot be wrong, and `&#39;` renders as
 * `'` in both text and attribute position.
 *
 * A missing value renders as the empty string, never as the word `null` or
 * `undefined`. The report generators build rows from measurements that are
 * sometimes absent, and a page that prints `undefined` is a defect the escape
 * function can absorb without hiding anything: the cell is empty either way.
 */

/** The five characters that can change HTML structure, and their entities. */
const HTML_ESCAPES = {
	'&': '&amp;',
	'<': '&lt;',
	'>': '&gt;',
	'"': '&quot;',
	"'": '&#39;',
};

/**
 * Escape a value for HTML text content or an attribute value.
 *
 * @param {unknown} value text to place into HTML; `null` / `undefined`
 *   become the empty string
 * @returns {string} the escaped text
 */
export function escapeHtml(value) {
	return String(value ?? '').replace(/[&<>"']/g, (character) => HTML_ESCAPES[character]);
}

/**
 * Escape the characters that carry meaning in a `RegExp` source.
 *
 * `new RegExp(escapeRegExp(userText))` matches `userText` literally; without
 * this, a title containing `(` or `+` would throw or match something else.
 * Four scripts needed it (the project-introduction snapshot check, the a11y
 * axe runner, the OGP card contract check and the route-quality coverage
 * check); three wrote `replace(/…/g, '\\$&')` and one `replaceAll(…)`.
 *
 * @param {string} value text to quote
 * @returns {string} the same text, safe to embed in a pattern source
 */
export function escapeRegExp(value) {
	return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * The one SQL-literal quoter for the data-writing scripts (Issue #1621).
 *
 * Four modules built D1 statement text — the portfolio migration, the legacy
 * media migration, the production publish driver and the media uploader — and
 * each carried its own private copy of this function under three different
 * names (`sqlEscape`, `sqlLiteral`, `escapeSql`). All four were byte-identical,
 * which is the only reason this is a cleanup rather than an incident report:
 * one of them edited alone would have produced statements that quote strings
 * differently from the other three.
 *
 * Two facts belong here rather than in a caller:
 *
 *   - SQLite escapes a quote by doubling it (`''`), not with a backslash. A
 *     copy written from C or MySQL habits would corrupt every apostrophe in a
 *     title.
 *   - the absence of a value has a literal (`NULL`), and it is NOT the string
 *     `'NULL'`.
 *
 * What this function does NOT do is decide that a value is a number, a
 * boolean or an identifier. A caller that wants `0` / `1` or a bare column name
 * writes that itself, because only the caller knows which one it means.
 */

/**
 * Quote a value as a SQLite string literal, or `NULL` when it is absent.
 *
 * @param {unknown} value value to quote; `null` / `undefined` become `NULL`
 * @returns {string} a `'…'` literal with quotes doubled, or `NULL`
 */
export function sqlLiteral(value) {
	if (value === null || value === undefined) return 'NULL';
	return `'${String(value).replace(/'/g, "''")}'`;
}

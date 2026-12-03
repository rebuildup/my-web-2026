/**
 * `/activity` display dates (Issue #1266 round-5 design review).
 *
 * The archive used to print the raw ISO slice (`2026-07-18`) next to
 * Japanese copy — machine text on a JA surface. Every recorded
 * instant now renders through ONE formatter: `ja-JP` day numbers in
 * UTC, the same convention `src/keyboard/format.ts` `formatDate`
 * established, so the page's dates read `2026/07/18` everywhere.
 *
 * Honest-data rule is unchanged: `dateLabel` (an authored period
 * like `2025-09 - present`) still wins at the call site — this
 * module only formats `at` / `observedAt` instants a source
 * recorded. An unparsable value falls back to its leading day
 * slice so a malformed source degrades to text, never a throw.
 */

const DAY_FORMAT = new Intl.DateTimeFormat('ja-JP', {
	year: 'numeric',
	month: '2-digit',
	day: '2-digit',
	timeZone: 'UTC',
});

/** `2026-11-10T09:00:00.000Z` → `2026/11/10`; day-only input works too. */
export function formatActivityDate(iso: string): string {
	const ms = Date.parse(iso);
	if (!Number.isFinite(ms)) return iso.slice(0, 10);
	return DAY_FORMAT.format(new Date(ms));
}

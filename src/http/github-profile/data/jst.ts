/**
 * Asia/Tokyo (JST, UTC+9, no DST) timestamp helpers shared by the
 * GitHub-profile SVG surfaces. Kept dependency-free so the render
 * contract (`./render-contract.json`) can fingerprint this file
 * without pulling in an unrelated renderer.
 */

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** Render an instant's calendar fields in JST (UTC+9 fixed offset). */
function jstParts(iso: string | number): {
	year: number;
	month: number;
	day: number;
	hour: number;
	minute: number;
} | null {
	const ms = typeof iso === 'number' ? iso : Date.parse(iso);
	if (Number.isNaN(ms)) return null;
	const shifted = new Date(ms + JST_OFFSET_MS);
	return {
		year: shifted.getUTCFullYear(),
		month: shifted.getUTCMonth() + 1,
		day: shifted.getUTCDate(),
		hour: shifted.getUTCHours(),
		minute: shifted.getUTCMinutes(),
	};
}

function pad2(n: number): string {
	return n < 10 ? `0${n}` : String(n);
}

function monthShort(year: number, month: number, day: number): string {
	return new Date(Date.UTC(year, month - 1, day)).toLocaleString('en-US', {
		month: 'short',
		timeZone: 'UTC',
	});
}

/** `Nov 22, 2026 · 15:11 JST` style stamp for a feed item. */
export function formatJst(iso: string): string {
	const parts = jstParts(iso);
	if (!parts) return iso;
	return `${monthShort(parts.year, parts.month, parts.day)} ${parts.day}, ${parts.year} · ${pad2(parts.hour)}:${pad2(parts.minute)} JST`;
}

/** `Nov 24 · 16:37 JST` — row-level stamp; the panel header carries the year. */
export function formatJstCompact(iso: string): string {
	const parts = jstParts(iso);
	if (!parts) return iso;
	return `${monthShort(parts.year, parts.month, parts.day)} ${parts.day} · ${pad2(parts.hour)}:${pad2(parts.minute)} JST`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function jstRangeLabel(fromIso: string, toIso: string): string {
	const from = jstParts(fromIso);
	const to = jstParts(toIso);
	if (!from || !to) return '';
	const fromLabel = `${MONTHS[from.month - 1]} ${from.day}`;
	const toLabel = `${MONTHS[to.month - 1]} ${to.day}, ${to.year}`;
	return fromLabel === toLabel ? toLabel : `${fromLabel} – ${toLabel} · JST`;
}

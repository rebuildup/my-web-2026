/**
 * GitHub profile "bands" — the visual-led redesign (Issue #1216,
 * ADR-0026 direction, visual doc §18).
 *
 * The README's dynamic sections are three unboxed SVG bands:
 *
 *   Band 1 `identity`  — profile head: real avatar, name, Discord-
 *     style presence card, then the GitHub-native stat strip
 *     (streak flame + readme-stats card metrics: stars / commits /
 *     PRs / issues / contributed-to) and the top-languages bar.
 *     Rank and all-time totals stay as a quiet footnote — context,
 *     not the headline.
 *   Band 2 `activity-map` — "output": per-repository 30-day commit
 *     bars with exact PR counts (unmeasured ≠ zero) beside a
 *     GitHub-pulse-style strip of recent public events on an
 *     observation-anchored time axis.
 *   Band 3 `stack`     — technology lanes grouped by activity area
 *     (`stack.ts`, generated `stack-icons.ts`).
 *
 * Honesty contract (same as `now.ts` / ADR-0025): ratios are linear,
 * counts are exact numerals beside every scaled mark, an absent
 * upstream renders `—` / an explicit empty state, and a missing
 * activity snapshot is labelled unavailable — never confused with
 * measured zero activity. Observation instants are printed inside
 * the image so cached copies stay honest.
 *
 * Rendering is deterministic for a given input: `now` arrives as
 * an argument, no clock, no randomness, no fetch at render time.
 */

import { GitHubActivitySnapshotBody } from '../activity/schema';
import { escapeXml, truncate } from './card';
import {
	type CanvasSpec,
	ICON,
	SPACE,
	type TypeName,
	canvasSpec,
	contentWidth,
	gridOverlay,
	gridRight,
	gridX,
	iconCenterY,
	snap,
	typeTable,
} from './design';
import type { ProfileCardModel } from './model';
import { ENTRANCE_STYLE, type MotionAnim, motionAttrs, motionGroup } from './motion';

export const BAND_WIDTH = 800;
export const BAND_MOBILE_WIDTH = 400;

const FONT = "-apple-system,'Segoe UI',Helvetica,Arial,sans-serif";
const MONO = "ui-monospace,'SF Mono',Menlo,monospace";

export interface Theme {
	readonly bg: string;
	readonly panel: string;
	readonly panel2: string;
	readonly line: string;
	readonly fg: string;
	readonly muted: string;
	readonly faint: string;
	readonly discord: string;
}

const THEMES: Record<'dark' | 'light', Theme> = {
	dark: {
		bg: '#0d1117',
		panel: '#161b22',
		panel2: '#232b38',
		line: '#2d333f',
		fg: '#e6edf3',
		muted: '#bcc6d4',
		faint: '#9aa7b8',
		discord: '#7983f5',
	},
	light: {
		bg: '#ffffff',
		panel: '#f6f8fa',
		panel2: '#eaeef2',
		line: '#d1d9e0',
		fg: '#1f2328',
		muted: '#525c68',
		faint: '#68717d',
		discord: '#5865f2',
	},
};

const SEM: Record<string, { dark: string; light: string }> = {
	accent: { dark: '#58a6ff', light: '#0969da' },
	green: { dark: '#3fb950', light: '#1a7f37' },
	purple: { dark: '#bc8cff', light: '#8250df' },
	orange: { dark: '#d29922', light: '#9a6700' },
	red: { dark: '#f85149', light: '#cf222e' },
	pink: { dark: '#f778ba', light: '#bf3989' },
};

// ---- feed event encoding (Band 2 pulse) ----
const TYPE_COLOR: Record<string, keyof typeof SEM> = {
	PushEvent: 'accent',
	PullRequestEvent: 'purple',
	IssuesEvent: 'green',
	IssueCommentEvent: 'green',
	PullRequestReviewEvent: 'purple',
	CreateEvent: 'orange',
	DeleteEvent: 'red',
	WatchEvent: 'pink',
	ForkEvent: 'pink',
	ReleaseEvent: 'orange',
};

function observedJst(iso: string | null | undefined): string {
	if (!iso) return 'unknown time';
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return 'unknown time';
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone: 'Asia/Tokyo',
		month: 'short',
		day: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
		hour12: false,
	}).formatToParts(d);
	const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
	return `${get('month')} ${get('day')} · ${get('hour')}:${get('minute')} JST`;
}

/**
 * Resolved per-render palette: the single place that knows how a
 * theme name becomes concrete colors. Renderers receive a `skin`
 * instead of re-deriving `THEMES`/`SEM` lookups.
 */
export interface Skin {
	readonly T: Theme;
	readonly sem: (k: string) => string;
	readonly typeColor: (t: string) => string;
}

export function skinFor(theme: 'dark' | 'light'): Skin {
	const T = THEMES[theme];
	const isDark = theme === 'dark';
	const sem = (k: string) => SEM[k][isDark ? 'dark' : 'light'];
	return { T, sem, typeColor: (t) => sem(TYPE_COLOR[t] ?? 'accent') };
}

const esc = escapeXml;

/**
 * Licensed icon glyphs — Lucide (ISC) stroke paths on a 24×24
 * viewBox and the Simple Icons Discord mark (CC0). No hand-drawn
 * stand-ins: every icon is the upstream path data, normalized to
 * the same viewBox and rendered through one helper.
 */
const LUCIDE_INNER: Record<string, string> = {
	flame:
		'<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
	commit:
		'<circle cx="12" cy="12" r="3"/><line x1="3" x2="9" y1="12" y2="12"/><line x1="15" x2="21" y1="12" y2="12"/>',
	pr: '<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7"/><line x1="6" x2="6" y1="9" y2="21"/>',
	star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
	issues: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="1"/>',
	create:
		'<path d="M4 22h14a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v4"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M3 15h6"/><path d="M6 12v6"/>',
	del: '<path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
	folder:
		'<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
	'trending-up':
		'<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
	user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
	'git-fork':
		'<circle cx="12" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><circle cx="18" cy="6" r="3"/><path d="M18 9v2c0 .6-.4 1-1 1H7c-.6 0-1-.4-1-1V9"/><path d="M12 12v3"/>',
	activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
	bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
	layers:
		'<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
};

/** Lucide glyph centered on (cx, cy), `size` px square. `anim`
 * attaches an entrance role (Issue #1359, §27) — geometry untouched. */
function lucide(
	name: string,
	cx: number,
	cy: number,
	size: number,
	color: string,
	anim?: MotionAnim,
): string {
	const inner = LUCIDE_INNER[name];
	if (!inner) return '';
	return `<svg x="${cx - size / 2}" y="${cy - size / 2}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"${anim ? motionAttrs(anim) : ''}>${inner}</svg>`;
}

/** Simple Icons Discord mark (viewBox 0 0 24 24, fill). */
const DISCORD_LOGO =
	'<path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"/>';

/** Discord brand status colors (the real client palette). */
const DISCORD_STATUS_COLOR: Record<string, string> = {
	Online: '#23a55a',
	Idle: '#f0b232',
	'Do Not Disturb': '#f23f43',
};

// ---- models ----

export interface BandLang {
	readonly name: string;
	readonly pct: number;
	readonly color: string;
}

export interface BandStats {
	readonly currentStreak: number | null;
	readonly longestStreak: number | null;
	readonly totalContributions: number | null;
	readonly contributedTo: number | null;
	/** "top X%" — lower is better (vendor calculateRank contract). */
	readonly rankLevel: string | null;
	readonly rankPercentile: number | null;
	readonly topLangs: readonly BandLang[] | null;
	/** All-time GitHub stats-card metrics (readme-stats fetchStats). */
	readonly totalStars: number | null;
	readonly totalCommits: number | null;
	readonly totalPRs: number | null;
	readonly totalIssues: number | null;
	/**
	 * Participated scope (Issue #1262, contract §2.1): repos the
	 * account contributed to but does not own, the stars those repos
	 * carry, and their language composition. `null` when the
	 * snapshot's participated aggregation was not measured — the
	 * surface hides the lane rather than printing a zero.
	 */
	readonly participatedRepos: number | null;
	readonly participatedStars: number | null;
	readonly participatedLangs: readonly BandLang[] | null;
	/**
	 * Owned + participated merged by language name (disjoint scopes,
	 * contract §2.1) — the "total development area" primary view for
	 * `/top-languages` (Issue #1262 review). `null` when neither
	 * scope was measured.
	 */
	readonly combinedLangs: readonly BandLang[] | null;
}

export interface Band1Model {
	readonly theme: 'dark' | 'light';
	readonly mobile: boolean;
	/** GitHub avatar as a `data:` URI, when the fetch succeeded. */
	readonly avatarDataUri: string | null;
	readonly presenceLabel: string;
	readonly presenceDetail: string | null;
	readonly presenceOk: boolean;
	readonly presenceObservedAt: string | null;
	/** Newest GitHub-side observation (`model.github.observedAt`) —
	 * the activity snapshot's own stamp, shown on the GitHub column
	 * so each identity carries its own freshness. */
	readonly githubObservedAt: string | null;
	readonly stats: BandStats;
	readonly generatedAt: string;
}

export interface BandRepoRow {
	readonly name: string;
	/** `null` = the Search API did not measure this repo — distinct
	 * from a measured zero, which renders an empty track. */
	readonly commits: number | null;
	readonly prs: number | null;
	readonly dim: boolean;
}

export interface BandEvent {
	readonly repoId: string;
	readonly type: string;
	readonly at: string;
}

export interface Band2Model {
	readonly theme: 'dark' | 'light';
	readonly mobile: boolean;
	readonly windowDays: number;
	/** False when no valid snapshot exists — the band says so instead
	 * of implying measured zero activity. */
	readonly snapshotAvailable: boolean;
	readonly sourceStatus: { readonly public: string; readonly private: string } | null;
	readonly totalCommits: number;
	readonly totalPrs: number;
	readonly repoCount: number;
	readonly rows: readonly BandRepoRow[];
	readonly feed72: readonly BandEvent[];
	readonly observedAt: string | null;
	/** The instant the 72h window ends — the snapshot's own observation
	 * time (or render `now` when no snapshot exists). The pulse strip
	 * buckets against this, never against wall-clock now. */
	readonly axisNowMs: number;
	readonly generatedAt: string;
}

// ---- shared helpers ----

function countLabel(c: number): string {
	return c >= 1000 ? `${(c / 1000).toFixed(1)}k` : String(c);
}

/** One language-mix row for the legend — name + share, the same
 * top-N + Other remainder the bar draws so legend and bar can never
 * disagree about the mix. */
interface LangMixRow {
	readonly name: string;
	readonly pct: number;
	readonly swatch: string;
}

function langMixRows(langs: readonly BandLang[]): readonly LangMixRow[] {
	const rows: LangMixRow[] = langs.slice(0, 3).map((l) => ({
		name: l.name,
		pct: l.pct,
		swatch: l.color,
	}));
	const namedPct = rows.reduce((a, l) => a + l.pct, 0);
	const otherPct = Math.max(0, 100 - namedPct);
	if (otherPct > 0.3) rows.push({ name: 'Other', pct: otherPct, swatch: '#8b949e' });
	return rows;
}

/** Per-char advance estimate for flowing legend text — narrower than
 * textWidth's flat 0.56em for the glyphs that dominate these strings
 * (spaces, punctuation, digits), so gaps between leaders stay even. */
function flowWidth(text: string, fontSize: number): number {
	let width = 0;
	for (const ch of text) {
		const code = ch.codePointAt(0) ?? 0;
		const wide =
			(code >= 0x1100 && code <= 0x11ff) ||
			(code >= 0x2e80 && code <= 0xa4cf) ||
			(code >= 0xac00 && code <= 0xd7af) ||
			(code >= 0xf900 && code <= 0xfaff) ||
			(code >= 0xff00 && code <= 0xffef) ||
			(code >= 0x20000 && code <= 0x3fffd);
		if (wide) {
			width += fontSize;
		} else if (ch === ' ') {
			width += fontSize * 0.3;
		} else if (/[A-Z]/.test(ch)) {
			width += fontSize * 0.66;
		} else if (/[mwMW]/.test(ch)) {
			width += fontSize * 0.85;
		} else if (/[iljtf.,;:'|()[\]{}]/.test(ch)) {
			width += fontSize * 0.34;
		} else if (/[%+#&]/.test(ch)) {
			// wide punctuation — '%' especially is ~0.85em in the UI
			// sans; leaving it in the narrow class made legend items
			// drift together ('C++ 7.7%' → 'Other' gap collapsed)
			width += fontSize * 0.68;
		} else if (/[0-9]/.test(ch)) {
			width += fontSize * 0.56;
		} else {
			width += fontSize * 0.52;
		}
	}
	return width;
}

function freshnessText(observedAt: string | null): string {
	return observedAt ? `last synced ${observedJst(observedAt)}` : 'never synced';
}

/** Flow-aware fit for single-line captions — prefers a word boundary
 * so an over-long phrase degrades to '…never…', never a mid-word
 * slice. Same advance estimate as the layout math, so what fits here
 * is what the row reserved. */
function fitFlow(text: string, maxW: number, fontSize: number): string {
	if (flowWidth(text, fontSize) <= maxW) return text;
	const words = text.split(' ');
	let out = '';
	for (const w of words) {
		const cand = out ? `${out} ${w}` : w;
		if (flowWidth(`${cand}…`, fontSize) > maxW) break;
		out = cand;
	}
	return out ? `${out}…` : '…';
}

// ---- shared render helpers (kept verbatim from the previous
// composition — the J redesign reuses the same text/icon contract) ----

/**
 * The only way this module draws type: a TYPE role from the shared
 * contract (`design.ts`) plus position/fill/anchor. Renderers never
 * pass a raw font-size — the 11px legibility floor is enforced here.
 */
export function bandText(
	spec: CanvasSpec,
	role: TypeName,
	x: number,
	y: number,
	fill: string,
	content: string,
	opts: {
		readonly anchor?: 'start' | 'end' | 'middle';
		readonly mono?: boolean;
		readonly ls?: number;
		readonly weight?: number;
		/** Entrance role (Issue #1359, §27) — opacity/transform only,
		 * the base presentation stays the final state. */
		readonly anim?: MotionAnim;
	} = {},
): string {
	const r = typeTable(spec)[role];
	const fam = opts.mono || ('mono' in r && r.mono) ? MONO : FONT;
	return `<text x="${x}" y="${y}" text-anchor="${opts.anchor ?? 'start'}" font-family="${fam}" font-size="${r.size}" font-weight="${opts.weight ?? r.weight}" fill="${fill}" letter-spacing="${opts.ls ?? r.track}"${opts.anim ? motionAttrs(opts.anim) : ''}>${esc(content)}</text>`;
}

/**
 * Module head — the shared anatomy every band section uses: a
 * title-role label on the content axis, observation/meta on the
 * right edge. Sections separate by SPACE, never by stacked rules.
 */
function moduleHead(
	spec: CanvasSpec,
	x: number,
	y: number,
	label: string,
	right: string | null,
	T: Theme,
	/** right edge for the meta caption — defaults to the canvas margin;
	 * peer modules on a shared row pass their own right edge so the
	 * caption never claims the neighbour's column */
	rightEdge?: number,
	/** Entrance role for the whole head (Issue #1359, §27). */
	anim?: MotionAnim,
	/** Licensed Lucide glyph leading the title (visual doc §28) —
	 * the module's motif marker. The title shifts right by the icon
	 * box + s2; an unknown name degrades to no icon AND no shift. */
	icon?: string,
): string {
	const TT = typeTable(spec);
	const ly = snap(spec, y + TT.title.lh - 4);
	const hasIcon = icon !== undefined && LUCIDE_INNER[icon] !== undefined;
	let s = '';
	let tx = x;
	if (hasIcon && icon) {
		s += lucide(icon, x + ICON.sm / 2, iconCenterY(ly, TT.title.size), ICON.sm, T.muted);
		tx = x + ICON.sm + SPACE.s2;
	}
	s += bandText(spec, 'title', tx, ly, T.muted, label.toUpperCase());
	if (right) {
		s += bandText(spec, 'caption', rightEdge ?? spec.width - spec.margin, ly, T.faint, right, {
			anchor: 'end',
		});
	}
	return anim ? motionGroup(anim, s) : s;
}

const OWNER_NAME = 'rebuildup';
/** The owner's primary public handle (docs/personal/owner.md) — the
 * Discord-side profile name. Authored identity, NOT snapshot data:
 * the presence snapshot carries no display name, so the card never
 * claims this is the account's Discord username. */
const DISCORD_NAME = 'samuido';
/** One-line role descriptor under the handle — the masthead's only
 * prose. Desktop carries the full claim set; the 400px canvas only
 * has ~300px beside the avatar, so mobile falls back to a shorter
 * form when the full line would clip. */
const OWNER_TAGLINE = 'After Effects tools · Web apps · Motion design';
const OWNER_TAGLINE_MOBILE = 'After Effects · Web apps · Motion';

/** Avatar seal — the profile's protagonist mark (proposal J):
 * a thin ringed CIRCLE rather than a rounded tile, so the
 * portrait reads as an identity seal, not a card thumbnail. */
function avatarSeal(
	x: number,
	y: number,
	size: number,
	avatarDataUri: string | null,
	T: Theme,
	clipId: string,
): string {
	const cx = x + size / 2;
	const cy = y + size / 2;
	const r = size / 2;
	if (avatarDataUri) {
		return (
			`<clipPath id="${clipId}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>` +
			`<image href="${avatarDataUri}" x="${x}" y="${y}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clipId})"/>` +
			`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${T.line}"/>`
		);
	}
	// No portrait fetched: a neutral ringed circle, never a letter
	// stand-in and never a second glyph pretending to be a face.
	return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${T.panel2}" stroke="${T.line}"/>`;
}

// ---- identity — proposal J "INDEX" masthead (visual doc §29.9) ----
//
// One protagonist: the circular avatar seal, the handle in `hero`,
// one prose line, the GitHub freshness stamp, then a single Discord
// row — brand chip + platform name + handle + status. No panels, no
// second hero, no decorative color: the only hue is the Discord
// brand mark and the status dot (semantic state).

/** Discord brand chip — rounded square in the brand indigo with the
 * white Simple Icons mark, the same badge composition the approved
 * mobile recut uses ('Discord · samuido' reads as platform + account,
 * never a fused string). */
const DISCORD_BRAND = '#5865f2';

function discordChip(x: number, y: number, s: number, anim?: MotionAnim): string {
	const pad = s * 0.22;
	const inner = s - pad * 2;
	return (
		`<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${(s * 0.28).toFixed(1)}" fill="${DISCORD_BRAND}"${anim ? motionAttrs(anim) : ''}/>` +
		`<svg x="${(x + pad).toFixed(1)}" y="${(y + pad).toFixed(1)}" width="${inner.toFixed(1)}" height="${inner.toFixed(1)}" viewBox="0 0 24 24">${DISCORD_LOGO.replace('/>', ' fill="#ffffff"/>')}</svg>`
	);
}

/** The Discord presence row: chip, 'Discord · samuido', status dot
 * and one honest status+sync phrase. Unmeasured presence degrades to
 * 'unknown · never synced' — never a guessed state. */
function discordRow(
	spec: CanvasSpec,
	x: number,
	baselineY: number,
	model: Band1Model,
	T: Theme,
	anim?: MotionAnim,
): string {
	const TT = typeTable(spec);
	// the 400px re-grid tightens chip + gaps — the status phrase must
	// still carry the full 'unknown · never synced' honesty copy
	const s = spec.mobile ? 16 : 20;
	const gap = spec.mobile ? SPACE.s1 : SPACE.s2;
	const chipY = baselineY - s + 6;
	let out = discordChip(x, chipY, s, anim);
	let tx = x + s + gap;
	out += bandText(spec, 'label', tx, baselineY, T.faint, 'Discord', { weight: 500, anim });
	tx += flowWidth('Discord', TT.label.size) + gap;
	out += bandText(spec, 'label', tx, baselineY, T.faint, '·', { anim });
	tx += flowWidth('·', TT.label.size) + SPACE.s1;
	out += bandText(spec, 'label', tx, baselineY, T.fg, DISCORD_NAME, { weight: 600, anim });
	tx += flowWidth(DISCORD_NAME, TT.label.size) + gap;
	const dotCy = iconCenterY(baselineY, TT.label.size);
	const statusFill = model.presenceOk
		? (DISCORD_STATUS_COLOR[model.presenceLabel] ?? T.faint)
		: '#80848e';
	// the dot needs ~4px of air on BOTH sides — flush against
	// 'samuido' it reads as a third separator glyph, not a status mark
	out += `<circle cx="${(tx + 7.5).toFixed(1)}" cy="${dotCy.toFixed(1)}" r="3.5" fill="${statusFill}"${anim ? motionAttrs(anim) : ''}/>`;
	tx += 15;
	const detail = model.presenceDetail ? ` · ${model.presenceDetail}` : '';
	const statusTxt = model.presenceOk
		? `${model.presenceLabel}${detail}`
		: model.presenceLabel === 'Offline'
			? 'offline'
			: 'unknown';
	const full = `${statusTxt} · ${freshnessText(model.presenceObservedAt)}`;
	const avail = spec.width - spec.margin - tx;
	out += bandText(spec, 'label', tx, baselineY, T.muted, fitFlow(full, avail, TT.label.size), {
		anim,
	});
	return out;
}

/** Identity masthead — avatar seal + handle + tagline + GitHub
 * freshness + Discord row, proposal J composition on both canvases
 * (the 400px re-grid keeps the same vertical stack, never a scaled
 * desktop). Returns the fragment and its content bottom. */
function mastheadBody(
	spec: CanvasSpec,
	y0: number,
	model: Band1Model,
	T: Theme,
	motion: boolean,
): { svg: string; bottom: number } {
	const TT = typeTable(spec);
	const m = spec.margin;
	const as = spec.mobile ? 52 : 56;
	const ax = m;
	const ay = y0;
	const anim = (role: MotionAnim['role'], delay: number): MotionAnim | undefined =>
		motion ? { role, delay } : undefined;
	const tile = avatarSeal(ax, ay, as, model.avatarDataUri, T, 'b1iav');
	let s = motion ? motionGroup({ role: 'pop', delay: 0 }, tile) : tile;
	const nx = ax + as + SPACE.s4;
	const nameY = snap(spec, ay + as / 2 + TT.hero.size * 0.34);
	s += bandText(spec, 'hero', nx, nameY, T.fg, OWNER_NAME, {
		anim: anim('rise', 0.08),
	});
	// the full tagline when it fits the mobile column, else the short
	// form — same three domains, never clipped mid-word
	const tagRole = spec.mobile ? 'label' : 'body';
	const avail = spec.width - spec.margin - nx;
	const tagTxt =
		!spec.mobile || flowWidth(OWNER_TAGLINE, TT[tagRole].size) <= avail
			? OWNER_TAGLINE
			: OWNER_TAGLINE_MOBILE;
	s += bandText(spec, tagRole, nx, snap(spec, nameY + (spec.mobile ? 20 : 24)), T.muted, tagTxt, {
		anim: anim('rise', 0.16),
	});
	const freshTxt = model.githubObservedAt
		? `GitHub data synced ${observedJst(model.githubObservedAt)}`
		: 'GitHub data never synced';
	const freshY = snap(spec, nameY + (spec.mobile ? 42 : 46));
	s += bandText(spec, 'caption', nx, freshY, T.faint, freshTxt, {
		anim: anim('rise', 0.24),
	});
	const rowY = snap(spec, freshY + (spec.mobile ? 28 : 30));
	s += discordRow(spec, nx, rowY, model, T, anim('settle', 0.5));
	return { svg: s, bottom: snap(spec, rowY + 12) };
}

/** Identity section — dispatches on the model's canvas.
 * `accountStats` (default true) keeps the vitals + language blocks
 * for the compat `/profile` composition; the standalone `/identity`
 * surface passes false and gets the masthead alone (Issue #1286 —
 * stats stay owned by `/vitals` + `/top-languages`). */
export function drawIdentitySection(
	model: Band1Model,
	y0: number,
	opts: { accountStats?: boolean; motion?: boolean } = {},
): { svg: string; bottom: number } {
	const accountStats = opts.accountStats ?? true;
	const motion = opts.motion === true;
	const spec = canvasSpec(model.mobile);
	const { T } = skinFor(model.theme);
	const mast = mastheadBody(spec, y0, model, T, motion);
	if (!accountStats) return mast;
	let s = mast.svg;
	let y = mast.bottom + SPACE.s10;
	const vit = vitalsBody(spec, y, model.stats, T, motion);
	s += vit.svg;
	y = vit.bottom + SPACE.s10;
	const langs = langsBody(spec, y, model.stats, T, motion ? 0.9 : undefined);
	s += langs.svg;
	return { svg: s, bottom: langs.bottom };
}

export function renderBand1Svg(model: Band1Model, opts: { grid?: boolean } = {}): string {
	const spec = canvasSpec(model.mobile);
	const { T } = skinFor(model.theme);
	const sec = drawIdentitySection(model, SPACE.s6, { accountStats: false, motion: true });
	const H = snap(spec, sec.bottom + SPACE.s4) + (opts.grid && model.mobile ? 28 : 0);
	let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${spec.width}" height="${H}" viewBox="0 0 ${spec.width} ${H}" font-family="${FONT}">`;
	// §27 entrance contract: the `<style>` block lives inside the
	// standalone SVG document so `<img>`/Camo delivery carries it
	svg += ENTRANCE_STYLE;
	svg += `<rect width="${spec.width}" height="${H}" fill="${T.bg}"/>`;
	svg += sec.svg;
	if (opts.grid) svg += gridOverlay(spec, H);
	svg += '</svg>';
	return svg;
}

// ---- Standalone data-source surfaces (Issue #1244) ----
//
// The contract's per-domain surfaces: each renders ONE snapshot's
// worth of data on its own canvas so cache freshness, failure
// isolation and payload size follow the data boundary — a stale
// streak never stalls the language bar, and the README (or any
// consumer) can compose them independently. `/profile` stays the
// compat composition of the same models.

export interface StatsSurfaceModel {
	readonly theme: 'dark' | 'light';
	readonly mobile: boolean;
	readonly stats: BandStats;
}

function statsSurfaceShell(
	model: StatsSurfaceModel,
	body: string,
	bottom: number,
	opts: { grid?: boolean },
): string {
	const spec = canvasSpec(model.mobile);
	const { T } = skinFor(model.theme);
	const H = snap(spec, bottom + SPACE.s4) + (opts.grid && model.mobile ? 28 : 0);
	let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${spec.width}" height="${H}" viewBox="0 0 ${spec.width} ${H}" font-family="${FONT}">`;
	// §27 entrance contract — shared by the VITALS and TOP LANGUAGES
	// standalone surfaces (the only callers of this shell)
	svg += ENTRANCE_STYLE;
	svg += `<rect width="${spec.width}" height="${H}" fill="${T.bg}"/>`;
	svg += body;
	if (opts.grid) svg += gridOverlay(spec, H);
	svg += '</svg>';
	return svg;
}

/** Compact account figure for hero slots — exact numerals up to a
 * million, one-decimal `M` beyond so schema-bounded values can never
 * overflow the canvas. `—` marks unmeasured, never a fake zero. */
function heroValue(v: number | null): string {
	if (v === null) return '—';
	if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
	return v.toLocaleString('en-US');
}

/** VITALS body — proposal J composition (visual doc §29.9): two
 * hero figures (current streak, all-time contributions) with the
 * unit bound to the numeral, the rank percentile as plain context
 * text under contributions, then the remaining account totals as
 * one quiet detail line. Desktop splits the heroes across the
 * column grid; the 400px re-grid stacks them and drops the detail
 * line to a 2×2 stat grid. Neutral ink everywhere — no decorative
 * text color, no dividers except the mobile hero→grid rule that
 * carries real grouping. */
function vitalsBody(
	spec: CanvasSpec,
	y0: number,
	st: BandStats,
	T: Theme,
	motion: boolean,
): { svg: string; bottom: number } {
	const TT = typeTable(spec);
	const m = spec.margin;
	const w = contentWidth(spec);
	const anim = (role: MotionAnim['role'], delay: number): MotionAnim | undefined =>
		motion ? { role, delay } : undefined;
	let s = '';

	// rank context — 'rank B+ · top 45% of all-time model inputs':
	// the percentile binds to its population on BOTH canvases — the
	// 400px re-grid has the room (~280px < 368px column), and the
	// scope tail is honesty copy, not decoration
	const rankParts: string[] = [];
	if (st.rankLevel) rankParts.push(`rank ${st.rankLevel}`);
	if (st.rankPercentile !== null) {
		rankParts.push(`top ${st.rankPercentile.toFixed(0)}% of all-time model inputs`);
	} else if (rankParts.length > 0) {
		rankParts.push('all-time model inputs');
	}
	const rankTxt = rankParts.length > 0 ? rankParts.join(' · ') : '—';

	// participated scope footnote — shown only when the snapshot
	// measured it, so an absent aggregation never prints a fake zero.
	// One clause binds stars to their repo scope explicitly: sitting
	// under '179 stars on owned repos' it must never read as the same
	// magnitude ('53,555 stars across 28 contributed repos').
	const footTxt =
		st.participatedRepos !== null && st.participatedStars !== null
			? `${st.participatedStars.toLocaleString('en-US')} stars across ${st.participatedRepos.toLocaleString('en-US')} contributed repos`
			: st.participatedRepos !== null
				? `${st.participatedRepos.toLocaleString('en-US')} contributed repos`
				: st.participatedStars !== null
					? `${st.participatedStars.toLocaleString('en-US')} stars across contributed repos`
					: '';

	if (!spec.mobile) {
		const gx2 = gridX(spec, 6);
		const groups: readonly {
			label: string;
			x: number;
			v: number | null;
			unit: string;
			sub: string;
			rank?: boolean;
		}[] = [
			{
				label: 'CURRENT STREAK',
				x: m,
				v: st.currentStreak,
				unit: 'days',
				sub: 'consecutive days with commits',
			},
			{
				label: 'CONTRIBUTIONS',
				x: gx2,
				v: st.totalContributions,
				unit: 'all time',
				sub: '',
				rank: true,
			},
		];
		const labelY = snap(spec, y0 + 30);
		const numY = snap(spec, y0 + 102);
		const subY = snap(spec, y0 + 142);
		groups.forEach((g, gi) => {
			const d = 0.05 + gi * 0.1;
			s += bandText(spec, 'label', g.x, labelY, T.faint, g.label, {
				ls: 1.3,
				weight: 700,
				anim: anim('fade', d),
			});
			const hv = heroValue(g.v);
			s += bandText(spec, 'heroNum', g.x, numY, T.fg, hv, {
				anim: anim('rise', 0.16 + gi * 0.1),
			});
			const unitX = g.x + flowWidth(hv, TT.heroNum.size) * 1.06 + SPACE.s4;
			s += bandText(spec, 'label', unitX, numY, T.muted, g.unit, {
				weight: 500,
				anim: anim('fade', 0.3 + gi * 0.1),
			});
			if (g.rank) {
				s += bandText(spec, 'label', g.x, subY, T.muted, rankTxt, {
					anim: anim('fade', 0.42),
				});
			} else {
				s += bandText(spec, 'caption', g.x, subY, T.faint, g.sub, {
					anim: anim('fade', 0.4 + gi * 0.1),
				});
			}
		});
		// detail line — one quiet row of account totals; the
		// participated scope rides the right edge when it fits,
		// else drops to its own baseline rather than overlap
		const detailY = snap(spec, y0 + 186);
		const dparts: string[] = [];
		const add = (v: number | null, unit: string) =>
			dparts.push(`${v === null ? '—' : v.toLocaleString('en-US')} ${unit}`);
		add(st.totalCommits, 'commits');
		add(st.totalPRs, 'PRs');
		add(st.totalIssues, 'issues');
		add(st.totalStars, 'stars on owned repos');
		const leftTxt = dparts.join(' · ');
		s += bandText(spec, 'strong', m, detailY, T.fg, leftTxt, {
			anim: anim('rise', 0.5),
		});
		let bottom = detailY;
		if (footTxt) {
			const sameLine =
				flowWidth(leftTxt, TT.strong.size) + SPACE.s6 + flowWidth(footTxt, TT.caption.size) <= w;
			const fy = sameLine ? detailY : snap(spec, detailY + TT.caption.lh + SPACE.s1);
			s += bandText(spec, 'caption', m + w, fy, T.faint, footTxt, {
				anchor: 'end',
				anim: anim('fade', 0.56),
			});
			bottom = Math.max(bottom, fy);
		}
		return { svg: s, bottom: snap(spec, bottom + SPACE.s4) };
	}

	// mobile re-grid — the two heroes stack full-width, the detail
	// totals become a 2×2 grid under one meaningful rule
	const groups: readonly {
		label: string;
		v: number | null;
		unit: string;
		sub: string;
		rank?: boolean;
		ly: number;
		ny: number;
		sy: number;
	}[] = [
		{
			label: 'CURRENT STREAK',
			v: st.currentStreak,
			unit: 'days',
			sub: 'consecutive days with commits',
			ly: y0 + 8,
			ny: y0 + 58,
			sy: y0 + 84,
		},
		{
			label: 'CONTRIBUTIONS',
			v: st.totalContributions,
			unit: 'all time',
			sub: '',
			rank: true,
			ly: y0 + 128,
			ny: y0 + 178,
			sy: y0 + 202,
		},
	];
	groups.forEach((g, gi) => {
		const d = 0.05 + gi * 0.1;
		s += bandText(spec, 'label', m, snap(spec, g.ly), T.faint, g.label, {
			ls: 1.2,
			weight: 700,
			anim: anim('fade', d),
		});
		const hv = heroValue(g.v);
		s += bandText(spec, 'heroNum', m, snap(spec, g.ny), T.fg, hv, {
			anim: anim('rise', 0.16 + gi * 0.1),
		});
		const unitX = m + flowWidth(hv, TT.heroNum.size) * 1.06 + SPACE.s4;
		s += bandText(spec, 'label', unitX, snap(spec, g.ny), T.muted, g.unit, {
			weight: 500,
			anim: anim('fade', 0.3 + gi * 0.1),
		});
		if (g.rank) {
			s += bandText(spec, 'label', m, snap(spec, g.sy), T.muted, rankTxt, {
				anim: anim('fade', 0.42),
			});
		} else {
			s += bandText(spec, 'caption', m, snap(spec, g.sy), T.faint, g.sub, {
				anim: anim('fade', 0.4 + gi * 0.1),
			});
		}
	});

	// the rule between hero and totals carries real grouping — the
	// 2×2 grid below is a different information unit, not a
	// continuation of the figures above
	const hy = snap(spec, y0 + 226);
	const ruleAnim = anim('fade', 0.5);
	s += `<line x1="${m}" y1="${hy}" x2="${m + w}" y2="${hy}" stroke="${T.line}" opacity="0.7"${ruleAnim ? motionAttrs(ruleAnim) : ''}/>`;
	const cells: readonly { label: string; v: number | null }[] = [
		{ label: 'commits', v: st.totalCommits },
		{ label: 'pull requests', v: st.totalPRs },
		{ label: 'issues', v: st.totalIssues },
		{ label: 'stars on owned repos', v: st.totalStars },
	];
	const x2 = m + Math.floor(w / 2) + SPACE.s2;
	const numY1 = snap(spec, hy + 24);
	const numY2 = snap(spec, numY1 + 36);
	cells.forEach((c, i) => {
		const cx = i % 2 === 0 ? m : x2;
		const ny = i < 2 ? numY1 : numY2;
		const d = 0.56 + i * 0.05;
		s += bandText(spec, 'stat', cx, ny, c.v === null ? T.faint : T.fg, heroValue(c.v), {
			weight: 700,
			anim: anim('pop', d),
		});
		s += bandText(spec, 'caption', cx, snap(spec, ny + 17), T.faint, c.label, {
			weight: 500,
			anim: anim('fade', d + 0.04),
		});
	});
	let bottom = numY2 + 20;
	if (footTxt) {
		const fy = snap(spec, bottom + SPACE.s2);
		s += bandText(spec, 'caption', m, fy, T.faint, footTxt, {
			anim: anim('fade', 0.85),
		});
		bottom = fy + TT.caption.lh;
	}
	return { svg: s, bottom: snap(spec, bottom + SPACE.s2) };
}

/** VITALS — the account-figures surface (github_stats_snapshot),
 * proposal J composition (visual doc §29.9). Unmeasured figures
 * render `—`; an absent rank prints `—` rather than a fake sweep. */
export function renderVitalsSvg(model: StatsSurfaceModel, opts: { grid?: boolean } = {}): string {
	const spec = canvasSpec(model.mobile);
	const { T } = skinFor(model.theme);
	const body = vitalsBody(spec, SPACE.s6, model.stats, T, true);
	return statsSurfaceShell(model, body.svg, body.bottom, opts);
}

/** One scope's segmented language bar — pill track + per-segment
 * rects inside a rounded clip so the ends stay clean, each segment
 * `drawx`-growing in bar order on entrance. */
function langScopeBar(
	spec: CanvasSpec,
	x: number,
	y: number,
	w: number,
	h: number,
	rows: readonly LangMixRow[],
	T: Theme,
	motionBase?: number,
): string {
	const clipId = `tl${Math.round(x)}-${Math.round(y)}-${Math.round(w)}`;
	let s = `<clipPath id="${clipId}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}"/></clipPath>`;
	s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${T.panel2}"${motionBase !== undefined ? motionAttrs({ role: 'fade', delay: motionBase }) : ''}/>`;
	let cx = x;
	rows.forEach((r, i) => {
		const sw = (w * r.pct) / 100;
		if (sw <= 0) return;
		const anim =
			motionBase !== undefined
				? motionAttrs({ role: 'drawx', delay: motionBase + 0.08 + i * 0.06 })
				: '';
		s += `<rect x="${cx.toFixed(1)}" y="${y}" width="${sw.toFixed(1)}" height="${h}" fill="${r.swatch}"${r.name === 'Other' ? ' opacity="0.9"' : ''} clip-path="url(#${clipId})"${anim}/>`;
		cx += sw;
	});
	return s;
}

/** Flowing legend — dot + 'Name pct%' items in bar order, wrapping
 * to the next baseline inside the caller's width. */
function langLegend(
	spec: CanvasSpec,
	x: number,
	y: number,
	maxW: number,
	rows: readonly LangMixRow[],
	T: Theme,
	motionBase?: number,
): { svg: string; bottom: number } {
	const TT = typeTable(spec);
	let s = '';
	let lx = x;
	let ly = y;
	rows.forEach((r, i) => {
		const txt = `${r.name} ${r.pct.toFixed(1)}%`;
		const itemW = 12 + flowWidth(txt, TT.label.size) + 16;
		if (lx > x && lx + itemW > x + maxW) {
			lx = x;
			ly = snap(spec, ly + TT.label.lh + 2);
		}
		const anim =
			motionBase !== undefined
				? { role: 'rise' as const, delay: motionBase + 0.3 + i * 0.05 }
				: undefined;
		s += `<circle cx="${(lx + 3).toFixed(1)}" cy="${(ly - TT.label.size * 0.32).toFixed(1)}" r="3.5" fill="${r.swatch}"${anim ? motionAttrs(anim) : ''}/>`;
		s += bandText(spec, 'label', lx + 12, ly, T.muted, txt, { anim });
		lx += itemW;
	});
	return { svg: s, bottom: snap(spec, ly + TT.label.lh) };
}

/** TOP LANGUAGES body — proposal J composition (visual doc §29.9):
 * each measured scope is one horizontal band — scope label, wide
 * segmented bar, one legend row — stacked ALL → OWNED →
 * PARTICIPATED so the populations compare on the same axis. The
 * 400px re-grid puts the label above a full-width bar; desktop
 * keeps the label in a left column beside it. An unmeasured scope
 * renders nothing rather than a fake zero. */
function langsBody(
	spec: CanvasSpec,
	y0: number,
	stats: BandStats,
	T: Theme,
	motionBase?: number,
): { svg: string; bottom: number } {
	const TT = typeTable(spec);
	const m = spec.margin;
	const w = contentWidth(spec);
	const scopes: { label: string; langs: readonly BandLang[] }[] = [];
	const comb = stats.combinedLangs;
	const owned = stats.topLangs;
	const part = stats.participatedLangs;
	if (comb && comb.length > 0 && owned && owned.length > 0 && part && part.length > 0) {
		scopes.push({ label: 'ALL REPOS', langs: comb });
	}
	if (owned && owned.length > 0) scopes.push({ label: 'OWNED REPOS', langs: owned });
	if (part && part.length > 0) scopes.push({ label: 'PARTICIPATED REPOS', langs: part });

	if (scopes.length === 0) {
		return {
			svg: bandText(spec, 'body', m, snap(spec, y0 + 20), T.faint, 'language data unavailable', {
				anim: motionBase !== undefined ? { role: 'fade', delay: motionBase } : undefined,
			}),
			bottom: snap(spec, y0 + 36),
		};
	}

	// the desktop label column clears the WIDEST scope label
	// including its tracked spacing — a fixed gutter let
	// 'PARTICIPATED REPOS' run under the bar's first segment (the
	// bar paints over the overflow, so the tail glyph silently
	// vanished)
	const scopeLabelW = spec.mobile
		? 0
		: Math.max(
				...scopes.map((sc2) => flowWidth(sc2.label, TT.label.size) + sc2.label.length * 1.2),
			);
	const bx = m + snap(spec, scopeLabelW + SPACE.s4);

	let s = '';
	let y = y0;
	let bottom = y0;
	scopes.forEach((sc, i) => {
		const rows = langMixRows(sc.langs);
		const mb = motionBase !== undefined ? motionBase + i * 0.15 : undefined;
		const labelAnim = mb !== undefined ? { role: 'rise' as const, delay: mb - 0.05 } : undefined;
		if (spec.mobile) {
			const labY = snap(spec, y + 10);
			s += bandText(spec, 'label', m, labY, T.faint, sc.label, {
				ls: 1.2,
				weight: 700,
				anim: labelAnim,
			});
			const barY = labY + 10;
			s += langScopeBar(spec, m, barY, w, 10, rows, T, mb);
			const leg = langLegend(spec, m, snap(spec, barY + 28), w, rows, T, mb);
			s += leg.svg;
			y = leg.bottom + 14;
			bottom = leg.bottom;
		} else {
			const labY = snap(spec, y + 22);
			const barY = labY - 13;
			s += bandText(spec, 'label', m, labY, T.faint, sc.label, {
				ls: 1.2,
				weight: 700,
				anim: labelAnim,
			});
			const bw = gridRight(spec, 9, 1) - bx;
			s += langScopeBar(spec, bx, barY, bw, 10, rows, T, mb);
			const leg = langLegend(spec, bx, snap(spec, labY + 13), spec.width - m - bx, rows, T, mb);
			s += leg.svg;
			bottom = Math.max(bottom, leg.bottom);
			y = labY + 36;
		}
	});
	const footY = snap(spec, bottom + SPACE.s2);
	s += bandText(spec, 'caption', m, footY, T.faint, 'share of repository language bytes', {
		anim: motionBase !== undefined ? { role: 'fade', delay: motionBase + 0.9 } : undefined,
	});
	return { svg: s, bottom: snap(spec, footY + TT.caption.lh + SPACE.s2) };
}

/** TOP LANGUAGES — repo language composition (bytes) per scope
 * (github_stats_snapshot), proposal J composition (visual doc
 * §29.9). Never the owner's personal change volume — the scope
 * labels and the footer caption keep that meaning explicit
 * (contract §3.2). */
export function renderTopLangsSvg(model: StatsSurfaceModel, opts: { grid?: boolean } = {}): string {
	const spec = canvasSpec(model.mobile);
	const { T } = skinFor(model.theme);
	const body = langsBody(spec, SPACE.s6, model.stats, T, 0.05);
	return statsSurfaceShell(model, body.svg, body.bottom, opts);
}

// ---- Band 2 ----

/** Feed verb → past-tense display word. Every GitHub event type the
 * public-events feed can carry maps to a human word — the raw
 * `*Event` name is an API internal and must never reach the SVG
 * (Issue #1286 review: `IssuesEvent` was the most common real type
 * and printed verbatim). */
const EVENT_VERB: Record<string, string> = {
	PushEvent: 'pushed',
	PullRequestEvent: 'PR',
	PullRequestReviewEvent: 'reviewed',
	PullRequestReviewCommentEvent: 'reviewed',
	IssuesEvent: 'issue',
	IssueCommentEvent: 'commented',
	CommitCommentEvent: 'commented',
	CreateEvent: 'created',
	DeleteEvent: 'deleted',
	ReleaseEvent: 'released',
	WatchEvent: 'starred',
	ForkEvent: 'forked',
};

/** Feed verb → plural noun for collapsed runs ('2 pushes'). */
const EVENT_NOUN: Record<string, string> = {
	PushEvent: 'pushes',
	PullRequestEvent: 'PRs',
	PullRequestReviewEvent: 'reviews',
	PullRequestReviewCommentEvent: 'reviews',
	IssuesEvent: 'issues',
	IssueCommentEvent: 'comments',
	CommitCommentEvent: 'comments',
	CreateEvent: 'creates',
	DeleteEvent: 'deletes',
	ReleaseEvent: 'releases',
	WatchEvent: 'stars',
	ForkEvent: 'forks',
};

/** Unknown event types degrade to a generic word, never the raw
 * API type name. */
const EVENT_FALLBACK_VERB = 'activity';
const EVENT_FALLBACK_NOUN = 'activities';

/** Absolute JST stamp for one event — a static SVG must never print
 * relative ages that silently rot after the observation instant. */
function eventStamp(at: string): string {
	// absolute stamp with date — 'Nov 24 02:46'. A bare '02:46' reads
	// as a duration; the date makes every event unambiguously placed.
	// Still absolute — a static SVG never prints relative ages.
	if (!at) return 'unknown time';
	return observedJst(at).replace(' JST', '').replace(' · ', ' ');
}

/** Collapse the feed's consecutive same-repo/same-type runs into
 * ledger rows ('2 pushes') — shared by both event layouts. */
function eventRuns(model: Band2Model): { repo: string; type: string; at: string; count: number }[] {
	const runs: { repo: string; type: string; at: string; count: number }[] = [];
	for (const e of model.feed72) {
		const repo = e.repoId.replace(/^rebuildup\//, '');
		const last = runs[runs.length - 1];
		if (last && last.repo === repo && last.type === e.type) {
			last.count += 1;
		} else {
			runs.push({ repo, type: e.type, at: e.at, count: 1 });
		}
	}
	return runs;
}

/** Tallest single-hour bucket in the 72h window — the pulse caption
 * quotes it so spike height is never a guessing game. */
function pulsePeak(model: Band2Model): number {
	const counts = new Array<number>(72).fill(0);
	for (const e of model.feed72) {
		const h = Math.floor((model.axisNowMs - Date.parse(e.at)) / 3600e3);
		const hh = Math.min(71, Math.max(0, h));
		counts[71 - hh] += 1;
	}
	return Math.max(0, ...counts);
}

/**
 * 72-hour activity pulse — proposal J sparkline: uniform buckets
 * across the window ending at the snapshot's own observation
 * instant (never render-now), neutral ink bars whose opacity
 * carries the count, one baseline. Zero hours draw nothing —
 * silence reads as silence. Desktop runs 48 buckets (1.5h each),
 * the 400px re-grid 24 (3h each) so bars stay readable.
 */
function pulseSpark(
	spec: CanvasSpec,
	x: number,
	y0: number,
	w: number,
	model: Band2Model,
	T: Theme,
	motion: boolean,
): { svg: string; bottom: number } {
	const buckets = spec.mobile ? 24 : 48;
	const binH = 72 / buckets;
	const counts = new Array<number>(buckets).fill(0);
	for (const e of model.feed72) {
		const ageH = (model.axisNowMs - Date.parse(e.at)) / 3600e3;
		if (!Number.isFinite(ageH)) continue;
		const clamped = Math.min(72, Math.max(0, ageH));
		const idx = Math.min(buckets - 1, Math.max(0, Math.floor((72 - clamped) / binH)));
		counts[idx] += 1;
	}
	const peak = Math.max(0, ...counts);
	const maxH = spec.mobile ? 38 : 44;
	const baseY = snap(spec, y0 + maxH + 10);
	const pitch = w / buckets;
	let s = '';
	counts.forEach((c, i) => {
		if (c === 0) return;
		const h = maxH * (c / peak);
		const bw = Math.max(2, pitch - 1.5);
		const anim = motion
			? motionAttrs({ role: 'drawy', delay: 0.7 + Math.min(0.2, i * 0.004) })
			: '';
		s += `<rect x="${(x + i * pitch + 1).toFixed(1)}" y="${(baseY - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="1" fill="${T.fg}" opacity="${(0.18 + 0.62 * (c / peak)).toFixed(3)}"${anim}/>`;
	});
	s += `<line x1="${x}" y1="${baseY}" x2="${x + w}" y2="${baseY}" stroke="${T.faint}"${motion ? motionAttrs({ role: 'fade', delay: 0.66 }) : ''}/>`;
	s += bandText(spec, 'caption', x, snap(spec, baseY + 16), T.faint, '72h ago', {
		anim: motion ? { role: 'fade', delay: 0.78 } : undefined,
	});
	s += bandText(spec, 'caption', x + w, snap(spec, baseY + 16), T.faint, 'now', {
		anchor: 'end',
		anim: motion ? { role: 'fade', delay: 0.78 } : undefined,
	});
	return { svg: s, bottom: snap(spec, baseY + (spec.mobile ? 30 : 26)) };
}

/**
 * Recent events ledger — proposal J rows. Desktop is a compact
 * three-part line (verb / repo / absolute stamp) inside the right
 * module; the 400px re-grid stacks each event as two lines
 * (action, then timestamp) so nothing reads as a miniaturized
 * table. Consecutive same-repo/same-type runs collapse ('2 pushes');
 * `+N more` keeps the window's tail honest.
 */
function eventsBody(
	spec: CanvasSpec,
	x: number,
	y0: number,
	w: number,
	model: Band2Model,
	T: Theme,
	motion: boolean,
): { svg: string; bottom: number } {
	const TT = typeTable(spec);
	if (model.feed72.length === 0) {
		return {
			svg: bandText(
				spec,
				'body',
				x,
				snap(spec, y0 + 20),
				T.faint,
				'no public events in the last 72h',
				{
					anim: motion ? { role: 'fade', delay: 0.1 } : undefined,
				},
			),
			bottom: snap(spec, y0 + 32),
		};
	}
	const runs = eventRuns(model);
	const maxRows = 4;
	const shown = runs.slice(0, maxRows);
	const pitch = spec.mobile ? 34 : 20;
	const firstBaseline = snap(spec, y0 + 22);
	let s = '';
	shown.forEach((r, i) => {
		const ry = firstBaseline + i * pitch;
		const anim = motion ? { role: 'rise' as const, delay: 0.8 + i * 0.06 } : undefined;
		const verb =
			r.count > 1
				? `${r.count} ${EVENT_NOUN[r.type] ?? EVENT_FALLBACK_NOUN}`
				: (EVENT_VERB[r.type] ?? EVENT_FALLBACK_VERB);
		let row = '';
		if (spec.mobile) {
			const action = `${verb} — ${r.repo}`;
			row += bandText(spec, 'label', x, ry, T.fg, truncate(action, w, TT.label.size), {
				weight: 600,
			});
			row += bandText(spec, 'caption', x + 2, snap(spec, ry + 15), T.faint, eventStamp(r.at));
		} else {
			const stampW = 104;
			row += bandText(spec, 'label', x, ry, T.fg, verb, { weight: 600 });
			const verbW = flowWidth(verb, TT.label.size);
			const repoX = x + verbW + SPACE.s4;
			const repoW = x + w - stampW - SPACE.s2 - repoX;
			row += bandText(spec, 'label', repoX, ry, T.muted, truncate(r.repo, repoW, TT.label.size), {
				weight: 500,
			});
			row += bandText(spec, 'caption', x + w, ry, T.faint, eventStamp(r.at), {
				anchor: 'end',
			});
		}
		s += anim ? motionGroup(anim, row) : row;
	});
	const shownEvents = shown.reduce((a, r) => a + r.count, 0);
	const remaining = model.feed72.length - shownEvents;
	const lastBaseline = firstBaseline + (shown.length - 1) * pitch;
	let bottom = lastBaseline + (spec.mobile ? 18 : 8);
	if (remaining > 0) {
		s += bandText(
			spec,
			'caption',
			x,
			lastBaseline + (spec.mobile ? 24 : pitch),
			T.muted,
			`+${remaining} more`,
			{
				anim: motion ? { role: 'fade', delay: 0.8 + shown.length * 0.06 } : undefined,
			},
		);
		bottom = snap(spec, lastBaseline + (spec.mobile ? 40 : pitch + 6));
	}
	return { svg: s, bottom: snap(spec, bottom + SPACE.s2) };
}

/**
 * Repo output records — proposal J rows. Desktop is a single-line
 * record per repo: name, proportional commit meter, exact
 * '{n} commits' / '{n} PRs' phrases with units bound to the numbers.
 * The 400px re-grid splits each record into two lines (name +
 * commits, then meter + PRs) so the meter keeps real width instead
 * of becoming a miniature column set. Aggregate rollups render in
 * the same structure, muted — never competing with named repos.
 * Unmeasured counts render `—`, never a fake zero.
 */
function repoRowsBody(
	spec: CanvasSpec,
	y0: number,
	w: number,
	model: Band2Model,
	T: Theme,
	motion: boolean,
): { svg: string; bottom: number } {
	const TT = typeTable(spec);
	const m = spec.margin;
	const maxC = Math.max(
		1,
		...model.rows.filter((r) => r.commits !== null).map((r) => r.commits ?? 0),
	);
	const hasCommits = model.rows.some((r) => (r.commits ?? 0) > 0);
	let s = '';
	let ry = snap(spec, y0 + (spec.mobile ? 16 : 24));
	let ri = 0;
	for (const r of model.rows) {
		const anim = motion ? { role: 'rise' as const, delay: 0.15 + ri * 0.06 } : undefined;
		ri += 1;
		let row = '';
		if (!spec.mobile) {
			const nameW = gridX(spec, 3) - m - SPACE.s4;
			const barX = gridX(spec, 3);
			const barW = gridRight(spec, 8, 1) - barX;
			const prsRight = gridRight(spec, 9, 1);
			const commitsRight = spec.width - spec.margin;
			const by = ry - 15;
			const bh = 12;
			if (r.dim) {
				row += bandText(spec, 'body', m, ry, T.muted, truncate(r.name, nameW, TT.body.size), {
					weight: 500,
				});
			} else {
				row += bandText(spec, 'strong', m, ry, T.fg, truncate(r.name, nameW, TT.strong.size));
			}
			if (r.commits !== null) {
				row += `<rect x="${barX}" y="${by}" width="${barW}" height="${bh}" rx="6" fill="${T.panel2}"/>`;
				if (r.commits > 0) {
					const bw = barW * (r.commits / maxC);
					row += `<rect x="${barX}" y="${by}" width="${Math.max(2, bw).toFixed(1)}" height="${bh}" rx="6" fill="${T.fg}" opacity="${(0.15 + 0.62 * (bw / barW)).toFixed(3)}"/>`;
				}
			}
			row += bandText(
				spec,
				'strong',
				commitsRight,
				ry,
				r.commits === null ? T.faint : T.fg,
				r.commits === null ? '—' : `${countLabel(r.commits)} commits`,
				{ anchor: 'end' },
			);
			row += bandText(
				spec,
				'label',
				prsRight,
				ry,
				T.faint,
				r.prs === null ? '—' : `${countLabel(r.prs)} PRs`,
				{ anchor: 'end', weight: 500 },
			);
			ry += 30;
		} else {
			// two-line mobile record: name + commits phrase, then
			// meter + PRs phrase — units stay bound to their numbers
			const commitsTxt = r.commits === null ? '—' : `${countLabel(r.commits)} commits`;
			const nameW = w - flowWidth(commitsTxt, TT.label.size) - SPACE.s4;
			if (r.dim) {
				row += bandText(spec, 'body', m, ry, T.muted, truncate(r.name, nameW, TT.body.size), {
					weight: 500,
				});
			} else {
				row += bandText(spec, 'strong', m, ry, T.fg, truncate(r.name, nameW, TT.strong.size));
			}
			row += bandText(spec, 'label', m + w, ry, r.commits === null ? T.faint : T.fg, commitsTxt, {
				anchor: 'end',
				weight: 700,
			});
			const ry2 = ry + 15;
			if (r.commits !== null) {
				const mw = 250;
				row += `<rect x="${m}" y="${ry2 - 6}" width="${mw}" height="8" rx="4" fill="${T.panel2}"/>`;
				if (r.commits > 0) {
					const bw = mw * (r.commits / maxC);
					row += `<rect x="${m}" y="${ry2 - 6}" width="${Math.max(2, bw).toFixed(1)}" height="8" rx="4" fill="${T.fg}" opacity="${(0.15 + 0.62 * (bw / mw)).toFixed(3)}"/>`;
				}
			}
			row += bandText(
				spec,
				'label',
				m + 264,
				ry2,
				T.faint,
				r.prs === null ? '—' : `${countLabel(r.prs)} PRs`,
				{ weight: 500 },
			);
			ry += 32;
		}
		s += anim ? motionGroup(anim, row) : row;
	}

	let bottom: number;
	if (model.repoCount > 0) {
		const totalY = spec.mobile ? snap(spec, ry + 8) : snap(spec, ry - 30 + 16);
		const totalTxt = `Total — ${countLabel(model.totalCommits)} commits · ${countLabel(model.totalPrs)} PRs · ${model.repoCount} active repos`;
		s += bandText(spec, 'strong', m, totalY, T.fg, totalTxt, {
			anim: motion ? { role: 'fade', delay: 0.55 } : undefined,
		});
		if (!spec.mobile && hasCommits) {
			s += bandText(
				spec,
				'caption',
				m + w,
				totalY,
				T.faint,
				`bar = commits · max ${countLabel(maxC)}`,
				{
					anchor: 'end',
					anim: motion ? { role: 'fade', delay: 0.58 } : undefined,
				},
			);
		}
		bottom = snap(spec, totalY + TT.strong.lh + SPACE.s2);
	} else {
		bottom = snap(spec, ry + SPACE.s2);
	}
	return { svg: s, bottom };
}

function sourceWarn(model: Band2Model): string {
	const bad = model.sourceStatus
		? [model.sourceStatus.public, model.sourceStatus.private].filter((v) => v !== 'ok')
		: [];
	return bad.length > 0 ? ` · source ${bad.join(' + ')} not ok` : '';
}

/** Head meta for the activity section — window + observation. On
 * mobile the degraded-source warning is NOT appended (it would
 * overflow into the title); callers print it as its own caption. */
export function activityHeadMeta(model: Band2Model, mobile: boolean): string {
	return mobile
		? `30d · ${observedJst(model.observedAt).replace(' · ', ' ')}`
		: `last ${model.windowDays} days · observed ${observedJst(model.observedAt)}${sourceWarn(model)}`;
}

/**
 * Activity section body — proposal J "REPO OUTPUT" composition
 * (visual doc §29.9): repo records with bound number+unit phrases,
 * the Total row with its scale note, then LAST 72 HOURS beside
 * RECENT EVENTS as peer modules on the column grid (desktop) or
 * stacked records (mobile re-grid). `sectioned` tells the composer
 * whether a section-level head ('GITHUB ACTIVITY') already carries
 * the window meta — the module head then drops its right caption.
 */
function activityBody(
	spec: CanvasSpec,
	model: Band2Model,
	T: Theme,
	y0: number,
	opts: { sectioned?: boolean; motion?: boolean },
): { svg: string; bottom: number } {
	const TT = typeTable(spec);
	const m = spec.margin;
	const w = contentWidth(spec);
	const motion = opts.motion === true;
	const sectioned = opts.sectioned === true;
	let s = '';
	const y = y0;

	if (!model.snapshotAvailable) {
		s += bandText(
			spec,
			'body',
			spec.width / 2,
			snap(spec, y + 40),
			T.faint,
			'no activity snapshot — the sync pipeline has not published data',
			{ anchor: 'middle', anim: motion ? { role: 'fade', delay: 0.1 } : undefined },
		);
		return { svg: s, bottom: snap(spec, y + 80) };
	}

	// REPO OUTPUT head — desktop carries window+observed+source meta
	// on one caption; mobile splits it across two right-edge lines
	// and parks the bar-scale note on its own left line
	const hasCommits = model.rows.some((r) => (r.commits ?? 0) > 0);
	const maxC = Math.max(
		1,
		...model.rows.filter((r) => r.commits !== null).map((r) => r.commits ?? 0),
	);
	let tableTop = y;
	if (!spec.mobile) {
		s += moduleHead(
			spec,
			m,
			y,
			'REPO OUTPUT',
			sectioned ? null : activityHeadMeta(model, false),
			T,
			undefined,
			motion ? { role: 'rise', delay: 0.05 } : undefined,
		);
		tableTop = snap(spec, y + 20);
	} else {
		const ly = snap(spec, y + TT.title.lh - 4);
		s += bandText(spec, 'title', m, ly, T.muted, 'REPO OUTPUT', {
			anim: motion ? { role: 'rise', delay: 0.05 } : undefined,
		});
		s += bandText(spec, 'caption', m + w, ly, T.faint, 'last 30 days', {
			anchor: 'end',
			anim: motion ? { role: 'fade', delay: 0.08 } : undefined,
		});
		const observed = `activity observed ${observedJst(model.observedAt)}${sourceWarn(model)}`;
		const ly2 = snap(spec, ly + TT.caption.lh);
		s += bandText(spec, 'caption', m + w, ly2, T.faint, observed, {
			anchor: 'end',
			anim: motion ? { role: 'fade', delay: 0.1 } : undefined,
		});
		tableTop = snap(spec, ly2 + TT.caption.lh + SPACE.s1);
		if (hasCommits) {
			s += bandText(
				spec,
				'caption',
				m,
				tableTop,
				T.faint,
				`bar = commits · max ${countLabel(maxC)}`,
				{
					anim: motion ? { role: 'fade', delay: 0.12 } : undefined,
				},
			);
			tableTop = snap(spec, tableTop + TT.caption.lh + SPACE.s1);
		}
	}
	const table = repoRowsBody(spec, tableTop, w, model, T, motion);
	s += table.svg;

	const peak = pulsePeak(model);
	const pulseCaption = `${model.feed72.length} events${peak > 0 ? ` · peak ${peak}/hr` : ''}`;
	let bottom: number;
	if (!spec.mobile) {
		// peer modules on the column grid — pulse cols 0–5, events
		// cols 6–11, one shared baseline row
		const by = snap(spec, table.bottom + SPACE.s6);
		const rightX = gridX(spec, 6);
		const leftRight = gridRight(spec, 5, 1);
		const rightW = spec.width - spec.margin - rightX;
		const leftW = leftRight - m;
		s += moduleHead(
			spec,
			m,
			by,
			'LAST 72 HOURS',
			pulseCaption,
			T,
			leftRight,
			motion ? { role: 'rise', delay: 0.6 } : undefined,
		);
		s += moduleHead(
			spec,
			rightX,
			by,
			'RECENT EVENTS',
			null,
			T,
			undefined,
			motion ? { role: 'rise', delay: 0.66 } : undefined,
		);
		const plotY = snap(spec, by + 16);
		const pulse = pulseSpark(spec, m, plotY, leftW, model, T, motion);
		const events = eventsBody(spec, rightX, plotY, rightW, model, T, motion);
		s += pulse.svg + events.svg;
		bottom = Math.max(pulse.bottom, events.bottom);
	} else {
		const py = snap(spec, table.bottom + SPACE.s4);
		s += moduleHead(
			spec,
			m,
			py,
			'LAST 72 HOURS',
			pulseCaption,
			T,
			undefined,
			motion ? { role: 'rise', delay: 0.6 } : undefined,
		);
		const pulse = pulseSpark(spec, m, snap(spec, py + 16), w, model, T, motion);
		s += pulse.svg;
		const ey = snap(spec, pulse.bottom + SPACE.s4);
		s += moduleHead(
			spec,
			m,
			ey,
			'RECENT EVENTS',
			null,
			T,
			undefined,
			motion ? { role: 'rise', delay: 0.66 } : undefined,
		);
		const events = eventsBody(spec, m, snap(spec, ey + 16), w, model, T, motion);
		s += events.svg;
		bottom = events.bottom;
	}
	return { svg: s, bottom: snap(spec, bottom + SPACE.s2) };
}

/** Activity section — dispatches on the model's canvas. */
export function drawActivitySection(
	model: Band2Model,
	y0: number,
	opts: { sectioned?: boolean; motion?: boolean } = {},
): { svg: string; bottom: number } {
	const spec = canvasSpec(model.mobile);
	const { T } = skinFor(model.theme);
	return activityBody(spec, model, T, y0, opts);
}

export function renderBand2Svg(model: Band2Model, opts: { grid?: boolean } = {}): string {
	const spec = canvasSpec(model.mobile);
	const { T } = skinFor(model.theme);
	const sec = drawActivitySection(model, SPACE.s4, { motion: true });
	const H = snap(spec, sec.bottom + SPACE.s6) + (opts.grid && model.mobile ? 28 : 0);
	let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${spec.width}" height="${H}" viewBox="0 0 ${spec.width} ${H}" font-family="${FONT}">`;
	svg += ENTRANCE_STYLE;
	svg += `<rect width="${spec.width}" height="${H}" fill="${T.bg}"/>`;
	svg += sec.svg;
	if (opts.grid) svg += gridOverlay(spec, H);
	svg += '</svg>';
	return svg;
}

// ---- model composition (pure, fail-closed) ----

type ActivitySnapshot = NonNullable<ReturnType<typeof parseSnapshot>>;

function parseSnapshot(payload: unknown) {
	const parsed = GitHubActivitySnapshotBody.safeParse(payload);
	return parsed.success ? parsed.data : null;
}

/**
 * Public feed events inside the trailing 72h of the snapshot's own
 * observation instant — the same window the pulse strip draws, so
 * the count caption and the axis can never disagree.
 */
function publicFeed72(snapshot: ActivitySnapshot, axisNow: number): BandEvent[] {
	return snapshot.feed
		.filter((e) => e.kind === 'public')
		.filter((e) => axisNow - Date.parse(e.at) < 72 * 3600e3)
		.sort((a, b) => (a.at < b.at ? 1 : -1))
		.map((e) => ({ repoId: e.repoId, type: e.type, at: e.at }));
}

/**
 * Assemble the Band 1 model. `stats` carries the GitHub-derived
 * figures (fetched + cached by the router, `null` fields render the
 * honest unavailable variant); `model` carries the validated
 * presence projection; `avatarDataUri` is the optional GitHub avatar
 * bytes the router inlined.
 */
export function composeBand1Model(input: {
	readonly theme: 'dark' | 'light';
	readonly mobile: boolean;
	readonly model: ProfileCardModel;
	readonly stats: BandStats;
	readonly avatarDataUri: string | null;
	readonly now: number;
}): Band1Model {
	const dp = input.model.discord;
	const presenceOk = dp.state === 'ok';
	return {
		theme: input.theme,
		mobile: input.mobile,
		avatarDataUri: input.avatarDataUri,
		// human status words, never telemetry jargon: a stale snapshot
		// reads "Offline · last synced …", a missing one "Status unknown"
		presenceLabel: presenceOk
			? dp.statusLabel
			: dp.state === 'stale'
				? 'Offline'
				: 'Status unknown',
		presenceDetail: presenceOk ? dp.detail : null,
		presenceOk,
		presenceObservedAt: dp.observedAt,
		githubObservedAt: input.model.github.observedAt ?? null,
		stats: input.stats,
		generatedAt: new Date(input.now).toISOString(),
	};
}

/**
 * Assemble the Band 2 model from the stored activity snapshot.
 * Schema failure → `snapshotAvailable: false` and empty rows/feed —
 * the band says the snapshot is missing rather than drawing measured
 * zeros. Per-repo `commits`/`prs` stay `null` when the Search API did
 * not measure them ("unmeasured" ≠ "zero").
 */
export function composeBand2Model(input: {
	readonly theme: 'dark' | 'light';
	readonly mobile: boolean;
	readonly activityPayload: unknown;
	readonly now: number;
}): Band2Model {
	const snapshot = parseSnapshot(input.activityPayload);
	const windowDays = snapshot?.windowDays ?? 30;
	const observedAt =
		snapshot?.sources.public.observedAt ?? snapshot?.sources.private.observedAt ?? null;
	const observedMs = observedAt ? Date.parse(observedAt) : Number.NaN;
	const axisNow = Number.isNaN(observedMs) ? input.now : observedMs;

	const empty = {
		theme: input.theme,
		mobile: input.mobile,
		windowDays,
		snapshotAvailable: snapshot !== null,
		sourceStatus: snapshot
			? {
					public: snapshot.sources.public.status,
					private: snapshot.sources.private.status,
				}
			: null,
		totalCommits: 0,
		totalPrs: 0,
		repoCount: 0,
		rows: [] as BandRepoRow[],
		feed72: [] as BandEvent[],
		observedAt,
		axisNowMs: axisNow,
		generatedAt: new Date(input.now).toISOString(),
	};
	if (!snapshot) return empty;

	const sumOrNull = (vals: readonly (number | null)[]): number | null => {
		const measured = vals.filter((v): v is number => v !== null);
		return measured.length > 0 ? measured.reduce((a, b) => a + b, 0) : null;
	};

	const pubAll = snapshot.repos
		.filter((r) => r.kind === 'public')
		.map((r) => ({
			name: r.name.replace(/^rebuildup\//, ''),
			commits: r.activity?.commits ?? null,
			prs: r.activity?.prs ?? null,
			events: r.activity?.events ?? 0,
			dim: false,
		}))
		.filter((r) => (r.commits ?? 0) + (r.prs ?? 0) + r.events > 0)
		.sort((a, b) => (b.commits ?? -1) - (a.commits ?? -1) || (b.prs ?? -1) - (a.prs ?? -1));
	const priv = snapshot.repos.filter((r) => r.kind !== 'public');
	const privCommits = sumOrNull(priv.map((r) => r.activity?.commits ?? null));
	const privPrs = sumOrNull(priv.map((r) => r.activity?.prs ?? null));
	const privEvents = priv.reduce((a, r) => a + (r.activity?.events ?? 0), 0);
	// mobile names three repos and lets the rollup bucket carry the
	// rest — a fourth named row cost a full meter row the 400px
	// canvas could not afford; desktop keeps five
	const topN = input.mobile ? 3 : 5;
	const rest = pubAll.slice(topN);
	const rows: BandRepoRow[] = [
		...pubAll.slice(0, topN),
		...(rest.length > 0
			? [
					{
						name: `Other public (${rest.length})`,
						commits: sumOrNull(rest.map((r) => r.commits)),
						prs: sumOrNull(rest.map((r) => r.prs)),
						dim: true,
					},
				]
			: []),
		...(privCommits !== null || privPrs !== null || privEvents > 0
			? [
					{
						name: 'Private repos',
						commits: privCommits,
						prs: privPrs,
						dim: true,
					},
				]
			: []),
	];
	const totalCommits = rows.reduce((a, r) => a + (r.commits ?? 0), 0);
	const totalPrs = rows.reduce((a, r) => a + (r.prs ?? 0), 0);
	const repoCount = pubAll.length + priv.length;

	return {
		...empty,
		snapshotAvailable: true,
		totalCommits,
		totalPrs,
		repoCount,
		rows,
		feed72: publicFeed72(snapshot, axisNow),
		axisNowMs: axisNow,
	};
}

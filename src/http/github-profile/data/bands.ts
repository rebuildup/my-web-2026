/**
 * GitHub profile "bands" — proposal L 「GAUGE」 instrument-panel
 * composition (Issue #1393 round 2, visual doc §29.11 C1–C12;
 * approved mock `docs/verification/github-profile/v29-proposals/l/`).
 *
 * The README's dynamic sections are standalone SVG surfaces, each a
 * measuring instrument rather than a text flow:
 *
 *   `identity`    — single unified person on the left (avatar seal
 *                   with bound Discord presence dot, handle, tagline,
 *                   GitHub sync stamp — no duplicate inline badge next
 *                   to the handle), separated by a quiet grid hairline
 *                   from the right Discord status/activity header +
 *                   fixed activity slot + non-duplicating auxiliary
 *                   profile stats (§29.17–§29.19); mobile re-grids
 *                   preserving role order, period/scope labels, and
 *                   fixed state height.
 *   `vitals`      — three co-primary hero instruments on desktop:
 *                   CURRENT STREAK, CONTRIBUTIONS, and enlarged
 *                   GITHUB RANK ring (§29.17 C8/C9), followed by
 *                   shared icon-led metric cells and participated
 *                   scope aligned to the same 12-column grid spine.
 *   `top-langs`   — three scope bands (ALL REPOS / OWNED /
 *                   PARTICIPATED), each a scope label + thick
 *                   segmented hue bar on a track + dot+name+share
 *                   legend row.
 *   `activity-map`— GITHUB ACTIVITY head, last-30-days repo rows
 *                   (name, commits meter = commits/max, PRs and
 *                   commits labels), Total row, then LAST 72 HOURS
 *                   (24×3h pulse buckets, peak tagged) beside
 *                   RECENT EVENTS ledger.
 *
 * Honesty contract (unchanged): ratios are linear, counts are exact
 * numerals beside every scaled mark, an absent upstream renders `—`
 * / an explicit empty state, and a missing activity snapshot is
 * labelled unavailable — never confused with measured zero
 * activity. Observation instants are printed inside the image so
 * cached copies stay honest.
 *
 * Rendering is deterministic for a given input: `now` arrives as
 * an argument, no clock, no randomness, no fetch at render time.
 */

import { GitHubActivitySnapshotBody } from '../../activity/schema.ts';
import {
	ENTRANCE_STYLE,
	type MotionAnim,
	SHEEN_GRADIENT_DEF,
	ambientAttrs,
	motionAttrs,
	motionGroup,
} from '../motion.ts';
import { escapeXml, truncate } from '../render/card.ts';
import { renderContractAttr } from '../render/contract.ts';
import {
	type CanvasSpec,
	ICON,
	SPACE,
	type TypeName,
	type TypeRole,
	canvasSpec,
	contentWidth,
	gridOverlay,
	gridX,
	gutterMid,
	iconCenterY,
	snap,
	typeTable,
} from '../render/design.ts';
import type { PresenceStatusKind, ProfileCardModel } from './model.ts';

export const BAND_WIDTH = 800;
export const BAND_MOBILE_WIDTH = 400;

const FONT = "-apple-system,'Segoe UI',Helvetica,Arial,sans-serif";

export interface Theme {
	readonly bg: string;
	readonly panel: string;
	readonly panel2: string;
	/** Recessed gauge/bar track tone — a meter's empty lane must
	 * stay visible against `bg` behind its fill. Deliberately NOT
	 * `panel2`: on the dark canvas panel2 sits ~1.3:1 on bg, which
	 * made every track nearly invisible (dark-theme audit P2).
	 * Panels/cards keep `panel`/`panel2`; only track lanes use this. */
	readonly track: string;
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
		track: '#2d333f',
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
		track: '#eaeef2',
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

// ---- feed event encoding (kept for skin parity with prior surfaces) ----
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
	/** GitHub contributionsCollection 1-year window total — the
	 * "last year" numerator of the contributions share meter
	 * (proposal L vitals). `null` when unmeasured. */
	readonly contributionsY1: number | null;
	/** Streak window start as the upstream reports it ('May 5,
	 * 2026') — rendered short ('May 5') in the streak context line. */
	readonly currentStreakStart: string | null;
	/** "top X%" — lower is better (vendor calculateRank contract). */
	readonly rankLevel: string | null;
	readonly rankPercentile: number | null;
	/** The rank model's measured inputs (snapshot `rank.inputs`,
	 * contract §3.1): the weighted-score fields the percentile is
	 * computed from. `null` when the snapshot carried no rank —
	 * the surface then says the inputs are unmeasured instead of
	 * printing a bare dash (§29.13 R4/R6). */
	readonly rankInputs: {
		readonly commits: number;
		readonly prs: number;
		readonly issues: number;
		readonly reviews: number;
		readonly repos: number;
		readonly stars: number;
		readonly followers: number;
	} | null;
	/** Auxiliary profile totals (Issue #1433 / §29.17 C3 right-side
	 * auxiliary stats in `/identity` — non-duplicating with `/vitals`
	 * and `/activity-map`). Optional on callers so legacy test fixtures
	 * stay valid; renderer falls back to `rankInputs` when omitted. */
	readonly ownedRepos?: number | null;
	readonly followers?: number | null;
	readonly reviewsY1?: number | null;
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

export type BandPresenceStatus = PresenceStatusKind | 'stale' | 'unavailable';

export interface Band1Model {
	readonly theme: 'dark' | 'light';
	readonly mobile: boolean;
	/** GitHub avatar as a `data:` URI, when the fetch succeeded. */
	readonly avatarDataUri: string | null;
	readonly presenceLabel: string;
	readonly presenceDetail: string | null;
	readonly presenceOk: boolean;
	/** Normalized Discord presence state so badges and avatar indicators
	 * honestly distinguish online / idle / dnd / offline / stale / unavailable. */
	readonly presenceStatus?: BandPresenceStatus;
	/** Ordered formatted Discord activities (supports multi-activity snapshots). */
	readonly presenceActivities?: readonly string[];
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

/** Per-char advance estimate for flowing legend text. */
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
		} else if (ch === '—' || ch === '–') {
			// em/en dash spans ~1em in the unified sans family
			width += fontSize * (ch === '—' ? 1.0 : 0.65);
		} else if (/[0-9]/.test(ch)) {
			// unified sans-serif tabular figures (§29.15 R1)
			width += fontSize * 0.55;
		} else {
			width += fontSize * 0.52;
		}
	}
	return width;
}

function trimBeforeEllipsis(text: string): string {
	return text.replace(/[\s—–·:,-]+$/, '');
}

/** Character-level ellipsis truncation calibrated to `flowWidth`,
 * used when an unbroken token (long filename, path, URL) exceeds
 * the remaining width on a line. */
function fitChars(text: string, maxW: number, fontSize: number): string {
	let out = '';
	for (const ch of text) {
		const cand = out + ch;
		if (flowWidth(`${cand}…`, fontSize) > maxW) break;
		out = cand;
	}
	const clean = trimBeforeEllipsis(out);
	return clean ? `${clean}…` : '…';
}

/** Flow-aware fit for single-line captions — prefers a word boundary
 * so normal phrases degrade cleanly to '…', and falls back to
 * character-level truncation when an unbroken token would otherwise
 * disappear or leave the line empty. */
function fitFlow(text: string, maxW: number, fontSize: number): string {
	if (flowWidth(text, fontSize) <= maxW) return text;
	const words = text.split(' ');
	let out = '';
	let nextIdx = 0;
	for (let i = 0; i < words.length; i++) {
		const w = words[i];
		const cand = out ? `${out} ${w}` : w;
		if (flowWidth(`${cand}…`, fontSize) > maxW) {
			nextIdx = i;
			break;
		}
		out = cand;
		nextIdx = i + 1;
	}
	if (!out) return fitChars(text, maxW, fontSize);
	const nextWord = words[nextIdx];
	if (nextWord && flowWidth(`${nextWord}…`, fontSize) > maxW * 0.65) {
		return fitChars(text, maxW, fontSize);
	}
	const clean = trimBeforeEllipsis(out);
	return clean ? `${clean}…` : '…';
}

/** Greedy word wrap into at most `widths.length` rows; each row is
 * capped by the matching width. Unbroken tokens that exceed a row's
 * width slice cleanly instead of vanishing, and the last row degrades
 * to an ellipsis via `fitFlow`. */
function wrapFlow(text: string, widths: readonly number[], fontSize: number): readonly string[] {
	const out: string[] = [];
	let rest = text.trim();
	for (let i = 0; i < widths.length && rest !== ''; i++) {
		const w = widths[i];
		const last = i === widths.length - 1;
		if (flowWidth(rest, fontSize) <= w) {
			out.push(rest);
			return out;
		}
		if (last) {
			out.push(fitFlow(rest, w, fontSize));
			return out;
		}
		const words = rest.split(' ');
		let line = '';
		let used = 0;
		for (const word of words) {
			const cand = line ? `${line} ${word}` : word;
			if (flowWidth(cand, fontSize) <= w) {
				line = cand;
				used += 1;
			} else {
				break;
			}
		}
		if (used === 0) {
			// Single unbroken token wider than line `i`: slice across rows.
			let slice = '';
			let idx = 0;
			const chars = Array.from(rest);
			for (; idx < chars.length; idx++) {
				const cand = slice + chars[idx];
				if (flowWidth(cand, fontSize) > w) break;
				slice = cand;
			}
			if (idx === 0) {
				out.push(fitChars(rest, w, fontSize));
				return out;
			}
			out.push(slice);
			rest = chars.slice(idx).join('').trimStart();
			continue;
		}
		out.push(words.slice(0, used).join(' '));
		rest = words.slice(used).join(' ');
	}
	return out;
}

// ---- shared render helpers ----

/**
 * The only way this module draws type: a TYPE role from the shared
 * contract (`design.ts`) plus position/fill/anchor. Renderers never
 * pass a raw font-size — the legibility floor is enforced here.
 *
 * Unified typeface contract (§29.9 P1 / §29.11 C5 / §29.15 R1):
 * every surface renders in the single sans-serif family (`FONT`).
 * Comparable and KPI figures opt into `font-variant-numeric:
 * tabular-nums` via `r.tabular` or `opts.tabular`, NEVER via a
 * monospace font swap.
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
		readonly tabular?: boolean;
		readonly ls?: number;
		readonly weight?: number;
		/** Entrance role (Issue #1359, §27) — opacity/transform only,
		 * the base presentation stays the final state. */
		readonly anim?: MotionAnim;
	} = {},
): string {
	const r = typeTable(spec)[role];
	const useTabular = opts.tabular ?? r.tabular === true;
	const styleParts: string[] = [];
	if (useTabular) styleParts.push('font-variant-numeric:tabular-nums');
	let clsAttr = '';
	if (opts.anim) {
		const d = Math.round(opts.anim.delay * 100) / 100;
		clsAttr = ` class="gp-${opts.anim.role}"`;
		styleParts.push(`animation-delay:${d}s`);
	}
	const styleAttr = styleParts.length > 0 ? ` style="${styleParts.join(';')}"` : '';
	const attrs = `x="${x}" y="${y}" text-anchor="${opts.anchor ?? 'start'}" font-family="${FONT}" font-size="${r.size}" font-weight="${opts.weight ?? r.weight}" fill="${fill}" letter-spacing="${opts.ls ?? r.track}"${clsAttr}${styleAttr}`;
	return `<text ${attrs}>${esc(content)}</text>`;
}

function unavailableBand(
	spec: CanvasSpec,
	T: Theme,
	label: string,
	offset = 0,
): { svg: string; bottom: number } {
	return {
		svg: `<g data-profile-unavailable="">${bandText(spec, 'body', spec.margin, snap(spec, offset + 28), T.muted, label)}</g>`,
		bottom: snap(spec, offset + 44),
	};
}

// ---- cohesive 16×16 geometric icon family (iconography-system skill) ----
// Single 1.6px rounded-stroke grammar across all metric and event marks.
// Color stays on the geometric mark; accompanying text remains neutral ink (P2/C6).

type IconName =
	| 'commit'
	| 'pr'
	| 'issue'
	| 'star'
	| 'repo'
	| 'users'
	| 'review'
	| 'activity'
	| 'lock'
	| 'comment'
	| 'branch'
	| 'delete'
	| 'fork';

const ICON_PATHS: Record<IconName, string> = {
	commit: '<circle cx="8" cy="8" r="2.8"/><path d="M1.5 8h3.7M10.8 8h3.7"/>',
	pr: '<circle cx="4.5" cy="4" r="1.8"/><circle cx="4.5" cy="12" r="1.8"/><circle cx="11.5" cy="12" r="1.8"/><path d="M4.5 5.8v4.4M8.5 4h1.5a1.5 1.5 0 0 1 1.5 1.5v4.7M9.6 2.6L8.2 4l1.4 1.4"/>',
	issue:
		'<circle cx="8" cy="8" r="5.6"/><circle cx="8" cy="8" r="1.5" fill="currentColor" stroke="none"/>',
	star: '<path d="M8 2.1l1.75 3.55 3.92.57-2.83 2.76.67 3.9L8 11.04l-3.51 1.84.67-3.9L2.33 6.22l3.92-.57z"/>',
	repo: '<path d="M3.2 2.8h9.6a1 1 0 0 1 1 1v9.4a1 1 0 0 1-1 1H3.2a1 1 0 0 1-1-1V3.8a1 1 0 0 1 1-1z"/><path d="M5.4 2.8v11.4M7.8 6.4h3.6M7.8 9.2h2.4"/>',
	users:
		'<circle cx="6.2" cy="5.4" r="2.3"/><path d="M2 13.2a4.2 4.2 0 0 1 8.4 0"/><circle cx="11.6" cy="6.2" r="1.7"/><path d="M11.6 9.6a3 3 0 0 1 2.7 3.2"/>',
	review:
		'<rect x="2.2" y="2.8" width="11.6" height="10.4" rx="1.6"/><path d="M5.2 8.2l1.9 1.9 3.7-3.9"/>',
	activity: '<path d="M1.8 8.5h2.7l1.8-4.5 3.2 8 1.9-3.5h2.8"/>',
	lock: '<rect x="3.5" y="7.2" width="9" height="6.2" rx="1.4"/><path d="M5.5 7.2V5.4a2.5 2.5 0 0 1 5 0v1.8"/>',
	comment:
		'<path d="M2.6 3.5h10.8a1 1 0 0 1 1 1v6.2a1 1 0 0 1-1 1H6.6L3.6 14v-2.3H2.6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1z"/>',
	branch:
		'<circle cx="4.5" cy="4" r="1.7"/><circle cx="4.5" cy="12" r="1.7"/><circle cx="11.5" cy="5.5" r="1.7"/><path d="M4.5 5.7v4.6M11.5 7.2c0 2.1-1.6 3.1-4.8 3.1H4.5"/>',
	delete: '<circle cx="8" cy="8" r="5.6"/><path d="M5.4 8h5.2"/>',
	fork: '<circle cx="4.5" cy="4" r="1.6"/><circle cx="11.5" cy="4" r="1.6"/><circle cx="8" cy="12" r="1.6"/><path d="M4.5 5.6v1a2 2 0 0 0 2 2h3a2 2 0 0 0 2-2v-1M8 8.6v1.8"/>',
};

function iconGlyph(
	name: IconName,
	x: number,
	cy: number,
	size: number,
	color: string,
	anim?: MotionAnim,
	extraAttrs = '',
): string {
	const top = cy - size / 2;
	const inner = ICON_PATHS[name].replaceAll('currentColor', color);
	const svg = `<svg x="${x.toFixed(1)}" y="${top.toFixed(1)}" width="${size}" height="${size}" viewBox="0 0 16 16" fill="none" stroke="${color}" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"${extraAttrs}>${inner}</svg>`;
	return anim ? motionGroup(anim, svg) : svg;
}

function eventIconName(type: string): IconName {
	switch (type) {
		case 'PushEvent':
			return 'commit';
		case 'PullRequestEvent':
		case 'PullRequestReviewEvent':
		case 'PullRequestReviewCommentEvent':
			return 'pr';
		case 'IssuesEvent':
			return 'issue';
		case 'IssueCommentEvent':
		case 'CommitCommentEvent':
			return 'comment';
		case 'CreateEvent':
		case 'ReleaseEvent':
			return 'branch';
		case 'DeleteEvent':
			return 'delete';
		case 'WatchEvent':
			return 'star';
		case 'ForkEvent':
			return 'fork';
		default:
			return 'commit';
	}
}

/** Attribute fragment for raw SVG elements (rect/circle/line) —
 * empty string when motion is off. */
function mAttr(motion: boolean, role: MotionAnim['role'], delay: number): string {
	return motion ? motionAttrs({ role, delay }) : '';
}

/** GAUGE module label — the tracked uppercase caption every
 * instrument head uses ('CURRENT STREAK', 'LAST 72 HOURS'). One
 * style across surfaces so modules read as peers (C11). */
function gaugeLabel(
	spec: CanvasSpec,
	x: number,
	y: number,
	label: string,
	T: Theme,
	opts: {
		readonly anchor?: 'start' | 'end' | 'middle';
		readonly anim?: MotionAnim;
	} = {},
): string {
	// Uppercase kicker tracking belongs to the `kicker` role, not to
	// each call site (§29.21: renderer never overrides scale values).
	return bandText(spec, 'kicker', x, y, T.faint, label.toUpperCase(), {
		anchor: opts.anchor,
		anim: opts.anim,
	});
}

/** Proportional meter on a track — the GAUGE fill form. The track
 * is always drawn (an unmeasured value simply has no fill, never a
 * fake zero-length claim); the fill grows `drawx` on entrance, and
 * optionally carries a restrained specular sheen clipped strictly to
 * the filled bar width (§29.20). */
function gaugeMeter(
	spec: CanvasSpec,
	x: number,
	y: number,
	w: number,
	h: number,
	frac: number | null,
	fill: string,
	T: Theme,
	motion: boolean,
	delay: number,
	sheenDelay?: number,
): string {
	const clipId = `gm${Math.round(x)}-${Math.round(y)}-${Math.round(w)}`;
	let s = `<clipPath id="${clipId}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}"/></clipPath>`;
	s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${T.track}"${mAttr(motion, 'fade', delay)}/>`;
	if (frac !== null && frac > 0) {
		const fw = Math.max(2, w * Math.min(1, frac));
		s += `<rect x="${x}" y="${y}" width="${fw.toFixed(1)}" height="${h}" rx="${h / 2}" fill="${fill}" clip-path="url(#${clipId})"${mAttr(motion, 'drawx', delay + 0.08)}/>`;
		if (motion && sheenDelay !== undefined && fw >= 18) {
			const fillClip = `${clipId}-f`;
			const sheenOp = T.bg === '#ffffff' ? '0.42' : '0.3';
			const sheenW = Math.min(54, Math.max(24, Math.round(fw * 0.42)));
			s += `<clipPath id="${fillClip}"><rect x="${x}" y="${y}" width="${fw.toFixed(1)}" height="${h}" rx="${h / 2}"/></clipPath>`;
			s += `<g clip-path="url(#${fillClip})"><rect x="${x}" y="${y}" width="${sheenW}" height="${h}" fill="url(#gp-sheen-grad)" opacity="0"${ambientAttrs('sheen', sheenDelay, `--gp-sheen-to:${Math.round(fw + 24)}px;--gp-sheen-op:${sheenOp}`)}/></g>`;
		}
	}
	return s;
}

/** Radial rank gauge — track ring + arc whose sweep is the
 * percentile fraction itself (mock: `arc = percentile/100`). A
 * null frac draws the bare track so an unmeasured rank never fakes
 * a sweep. When motion is enabled on a measured rank, a restrained
 * luminous gleam glides along ONLY the achieved arc (§29.20). */
function rankRing(
	cx: number,
	cy: number,
	r: number,
	sw: number,
	frac: number | null,
	arcColor: string,
	T: Theme,
	motion: boolean,
	delay: number,
): string {
	const CIRC = 2 * Math.PI * r;
	let s = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${T.track}" stroke-width="${sw}"${mAttr(motion, 'fade', delay)}/>`;
	if (frac !== null) {
		const arcLen = CIRC * Math.min(1, Math.max(0, frac));
		const arcOff = CIRC - arcLen;
		s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${arcColor}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${CIRC.toFixed(1)}" stroke-dashoffset="${arcOff.toFixed(1)}" transform="rotate(-90 ${cx} ${cy})"${motion ? motionAttrs({ role: 'drawarc', delay: delay + 0.1 }) : ''}/>`;
		if (motion && arcLen >= 24) {
			const gleamLen = Math.min(r * 0.62, arcLen * 0.35);
			const gleamColor = T.bg === '#ffffff' ? '#ffffff' : '#f3e8ff';
			const gleamSw = Math.max(3, sw - 1.8);
			const fromOff = gleamLen.toFixed(1);
			const toOff = (-(arcLen - gleamLen)).toFixed(1);
			s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${gleamColor}" stroke-width="${gleamSw.toFixed(1)}" stroke-linecap="round" stroke-dasharray="${gleamLen.toFixed(1)} ${CIRC.toFixed(1)}" stroke-dashoffset="${fromOff}" opacity="0" transform="rotate(-90 ${cx} ${cy})"${ambientAttrs('arcgleam', 1.9, `--gp-gleam-from:${fromOff};--gp-gleam-to:${toOff}`)}/>`;
		}
	}
	return s;
}

/** Shared hairline divider — one stroke vocabulary across every band
 * (§29.17 whole-system consistency, P3 meaningful dividers only). */
function hairline(
	x1: number,
	y1: number,
	x2: number,
	y2: number,
	T: Theme,
	opts: { readonly opacity?: number; readonly anim?: MotionAnim } = {},
): string {
	const op = opts.opacity ?? 0.55;
	return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${T.line}" opacity="${op}"${opts.anim ? motionAttrs(opts.anim) : ''}/>`;
}

/** Shared 2-line icon-led metric cell (icon + tabular numeral over
 * muted unit caption) — used by both `/identity` right auxiliary stats
 * and `/vitals` bottom strip so the two bands share one cell grammar. */
function metricCell(
	spec: CanvasSpec,
	T: Theme,
	x: number,
	numY: number,
	unitY: number,
	cell: {
		readonly v: number | null;
		readonly unit: string;
		readonly icon: IconName;
		readonly color: string;
	},
	anim: (role: MotionAnim['role'], delay: number) => MotionAnim | undefined,
	delay: number,
): string {
	const TT = typeTable(spec);
	let s = '';
	s += iconGlyph(
		cell.icon,
		x,
		iconCenterY(numY, TT.detail.size),
		ICON.sm + 1,
		cell.color,
		anim('rise', delay),
	);
	s += bandText(
		spec,
		'detail',
		x + 21,
		numY,
		cell.v === null || cell.v === undefined ? T.faint : T.fg,
		heroValue(cell.v),
		{ anim: anim('rise', delay) },
	);
	s += bandText(spec, 'caption', x + 21, unitY, T.faint, cell.unit, {
		weight: 500,
		anim: anim('fade', delay + 0.04),
	});
	return s;
}

const OWNER_NAME = 'rebuildup';
/** One-line role descriptor under the handle — the masthead's only
 * prose. Desktop carries the full claim set; the 400px canvas only
 * has ~300px beside the avatar, so mobile falls back to a shorter
 * form when the full line would clip. */
const OWNER_TAGLINE = 'After Effects tools · Web apps · Motion design';
const OWNER_TAGLINE_MOBILE = 'After Effects · Web apps · Motion';

/** Avatar seal — the profile's protagonist mark: a thin ringed
 * CIRCLE with a panel disc under the portrait. */
function avatarSeal(
	cx: number,
	cy: number,
	ringR: number,
	discR: number,
	avatarDataUri: string | null,
	T: Theme,
	clipId: string,
): string {
	if (avatarDataUri) {
		const size = discR * 2;
		return (
			`<clipPath id="${clipId}"><circle cx="${cx}" cy="${cy}" r="${discR}"/></clipPath>` +
			`<circle cx="${cx}" cy="${cy}" r="${ringR}" fill="none" stroke="${T.line}"/>` +
			`<circle cx="${cx}" cy="${cy}" r="${discR}" fill="${T.panel}"/>` +
			`<image href="${avatarDataUri}" x="${(cx - discR).toFixed(1)}" y="${(cy - discR).toFixed(1)}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clipId})"/>`
		);
	}
	// No portrait fetched: a neutral ringed circle, never a letter
	// stand-in and never a second glyph pretending to be a face.
	return (
		`<circle cx="${cx}" cy="${cy}" r="${ringR}" fill="none" stroke="${T.line}"/>` +
		`<circle cx="${cx}" cy="${cy}" r="${discR}" fill="${T.panel2}"/>`
	);
}

/** Resolve the normalized presence status from `Band1Model`, falling
 * back cleanly for legacy fixtures that only supply `presenceOk` +
 * `presenceLabel`. */
function resolvedPresenceStatus(model: Band1Model): BandPresenceStatus {
	if (model.presenceStatus) return model.presenceStatus;
	if (!model.presenceOk) {
		return model.presenceObservedAt ? 'stale' : 'unavailable';
	}
	switch (model.presenceLabel) {
		case 'Online':
			return 'online';
		case 'Idle':
			return 'idle';
		case 'Do Not Disturb':
			return 'dnd';
		case 'Offline':
			return 'offline';
		default:
			return 'unknown';
	}
}

/** Concise status word shown inside the inline Discord presence badge
 * (§29.17 C3: honestly distinguishes Online / Idle / DND / Offline vs
 * Unobserved — stale/missing snapshots never claim Offline or Online). */
function presenceBadgeWord(status: BandPresenceStatus): string {
	switch (status) {
		case 'online':
			return 'Online';
		case 'idle':
			return 'Idle';
		case 'dnd':
			return 'DND';
		case 'offline':
			return 'Offline';
		default:
			return 'Unobserved';
	}
}

/** Status glyph — shared between the avatar-bound presence dot and
 * the inline Discord presence badge so Online (filled green), Idle
 * (amber crescent), DND (red bar), Offline (hollow neutral ring), and
 * Unobserved (dashed faint ring) are unmistakably distinct even
 * without relying on color alone. */
function statusMark(
	cx: number,
	cy: number,
	r: number,
	status: BandPresenceStatus,
	T: Theme,
	cutout: boolean,
	motion = false,
): string {
	let s = '';
	if (motion && (status === 'online' || status === 'idle' || status === 'dnd')) {
		const liveColor =
			status === 'online'
				? DISCORD_STATUS_COLOR.Online
				: status === 'idle'
					? DISCORD_STATUS_COLOR.Idle
					: DISCORD_STATUS_COLOR['Do Not Disturb'];
		s += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}" fill="none" stroke="${liveColor}" stroke-width="1.8" opacity="0"${ambientAttrs('halo', 1.6)}/>`;
	}
	if (cutout) {
		s += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r + 2.2).toFixed(1)}" fill="${T.bg}"/>`;
	}
	if (status === 'online') {
		s += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}" fill="${DISCORD_STATUS_COLOR.Online}"/>`;
	} else if (status === 'idle') {
		s += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}" fill="${DISCORD_STATUS_COLOR.Idle}"/>`;
		s += `<circle cx="${(cx - r * 0.34).toFixed(1)}" cy="${(cy - r * 0.34).toFixed(1)}" r="${(r * 0.56).toFixed(1)}" fill="${T.bg}"/>`;
	} else if (status === 'dnd') {
		s += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}" fill="${DISCORD_STATUS_COLOR['Do Not Disturb']}"/>`;
		const bw = r * 1.15;
		const bh = Math.max(1.5, r * 0.34);
		s += `<rect x="${(cx - bw / 2).toFixed(1)}" y="${(cy - bh / 2).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="${(bh / 2).toFixed(1)}" fill="${T.bg}"/>`;
	} else if (status === 'offline') {
		s += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r - 0.8).toFixed(1)}" fill="${T.bg}" stroke="${T.muted}" stroke-width="1.8"/>`;
	} else {
		// stale / unavailable / unknown — visually distinct from confirmed offline
		s += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r - 0.8).toFixed(1)}" fill="${T.bg}" stroke="${T.faint}" stroke-width="1.4" stroke-dasharray="2.2 1.8"/>`;
	}
	return s;
}

/** Discord activity-zone header (§29.19) — integrates service
 * identification (Clyde mark + DISCORD) and explicit status word
 * (`Online` / `Idle` / `DND` / `Offline` / `Unobserved`) directly into
 * the right activity area alongside the independent Discord sync stamp,
 * eliminating the duplicate inline badge beside the handle while
 * preserving the avatar bottom-right status indicator. */
function discordHeader(
	spec: CanvasSpec,
	x: number,
	right: number,
	y: number,
	status: BandPresenceStatus,
	model: Band1Model,
	T: Theme,
	anim: (role: MotionAnim['role'], delay: number) => MotionAnim | undefined,
): string {
	const TT = typeTable(spec);
	const clydeS = 12;
	const clydeY = iconCenterY(y, TT.label.size) - clydeS / 2;
	const word = presenceBadgeWord(status);
	const live = status === 'online' || status === 'idle' || status === 'dnd';
	const clydeAnim = anim('fade', 0.26);
	let s = `<svg x="${x.toFixed(1)}" y="${clydeY.toFixed(1)}" width="${clydeS}" height="${clydeS}" viewBox="0 0 24 24"${clydeAnim ? motionAttrs(clydeAnim) : ''}>${DISCORD_LOGO.replace('/>', ` fill="${T.discord}"/>`)}</svg>`;
	s += gaugeLabel(spec, x + 17, y, 'DISCORD', T, { anim: anim('fade', 0.26) });
	s += bandText(spec, 'label', x + (spec.mobile ? 92 : 85), y, live ? T.fg : T.muted, `· ${word}`, {
		weight: live ? 600 : 500,
		anim: anim('fade', 0.28),
	});
	s += bandText(spec, 'caption', right, y, T.faint, discordStamp(model), {
		anchor: 'end',
		anim: anim('fade', 0.28),
	});
	return s;
}

function discordStamp(model: Band1Model): string {
	return model.presenceObservedAt ? `Synced ${observedJst(model.presenceObservedAt)}` : '';
}

function githubStamp(model: Band1Model): string {
	return model.githubObservedAt ? `GitHub synced ${observedJst(model.githubObservedAt)}` : '';
}

/** Resolve the right-column activity slot lines for EVERY Discord state
 * (§29.17–§29.19):
 *   - 1 activity      → word-wrapped across up to 2 reserved rows
 *   - 2+ activities   → line 1 = primary, line 2 = secondary (+N more if >2)
 *   - online/idle/dnd with no activity → 'No active activity' (distinct from unobserved)
 *   - confirmed offline                → 'No live activity' (paired with 'DISCORD · Offline')
 *   - stale / unavailable / unknown    → empty (the header says 'Unobserved')
 * Always fits inside the fixed 2-row reservation so canvas height is
 * strictly invariant across states. */
function resolveActivitySlot(
	model: Band1Model,
	status: BandPresenceStatus,
	widths: readonly [number, number],
	fontSize: number,
): { readonly active: boolean; readonly lines: readonly [string, string] } {
	const rawList =
		model.presenceActivities && model.presenceActivities.length > 0
			? model.presenceActivities
			: model.presenceDetail
				? [model.presenceDetail]
				: [];
	if (model.presenceOk && rawList.length > 0) {
		if (rawList.length === 1) {
			const wrapped = wrapFlow(rawList[0], widths, fontSize);
			return { active: true, lines: [wrapped[0] ?? '', wrapped[1] ?? ''] };
		}
		const l1 = fitFlow(rawList[0], widths[0], fontSize);
		const extra = rawList.length - 2;
		if (extra > 0) {
			const suffix = ` · +${extra} more`;
			const avail = Math.max(40, widths[1] - flowWidth(suffix, fontSize) - 2);
			const l2 = `${fitFlow(rawList[1], avail, fontSize)}${suffix}`;
			return { active: true, lines: [l1, l2] };
		}
		const l2 = fitFlow(rawList[1], widths[1], fontSize);
		return { active: true, lines: [l1, l2] };
	}
	if (status === 'offline') {
		return { active: false, lines: ['No live activity', ''] };
	}
	if (status === 'online' || status === 'idle' || status === 'dnd') {
		return { active: false, lines: ['No active activity', ''] };
	}
	return { active: false, lines: ['', ''] };
}

// ---- identity — §29.17–§29.19 single profile left + Discord activity & aux stats right ----

function identityBody(
	spec: CanvasSpec,
	y0: number,
	model: Band1Model,
	T: Theme,
	skin: Skin,
	motion: boolean,
): { svg: string; bottom: number } {
	const TT = typeTable(spec);
	const m = spec.margin;
	const right = spec.width - spec.margin;
	const anim = (role: MotionAnim['role'], delay: number): MotionAnim | undefined =>
		motion ? { role, delay } : undefined;
	const status = resolvedPresenceStatus(model);
	const ownedRepos = model.stats.ownedRepos ?? model.stats.rankInputs?.repos ?? null;
	const followers = model.stats.followers ?? model.stats.rankInputs?.followers ?? null;
	const reviewsY1 = model.stats.reviewsY1 ?? model.stats.rankInputs?.reviews ?? null;
	let s = '';

	if (!spec.mobile) {
		// ---- desktop: cols 0–6 single person | hairline x=464 | cols 7–11 Discord activity + aux stats ----
		const cx = m + 30; // 54
		const cy = y0 + 44; // 68
		const tile =
			avatarSeal(cx, cy, 30, 29, model.avatarDataUri, T, 'b1iav') +
			statusMark(cx + 21, cy + 21, 6.2, status, T, true, motion);
		s += motion ? motionGroup({ role: 'pop', delay: 0 }, tile) : tile;

		const nx = cx + 46; // 100
		const nameY = y0 + 32; // 56
		s += bandText(spec, 'hero', nx, nameY, T.fg, OWNER_NAME, {
			anim: anim('rise', 0.06),
		});
		s += bandText(spec, 'body', nx, nameY + 24, T.muted, OWNER_TAGLINE, {
			anim: anim('rise', 0.12),
		});
		s += bandText(spec, 'caption', nx, nameY + 46, T.faint, githubStamp(model), {
			anim: anim('fade', 0.18),
		});

		// Quiet vertical hairline on the 12-column grid gutter (col 7) —
		// separates role (identity left vs dynamic activity & aux stats
		// right) without boxing Discord into a separate profile card.
		const divX = gutterMid(spec, 7); // 464
		const rx = gridX(spec, 7); // 472
		const rw = right - rx; // 304
		s += hairline(divX, y0 - 4, divX, y0 + 90, T, { opacity: 0.55, anim: anim('fade', 0.22) });

		// Right top: integrated Discord status header + fixed-height activity slot
		const headY = y0 + 8; // 32
		let rPanel = discordHeader(spec, rx, right, headY, status, model, T, anim);
		const iconIndent = 18;
		const actAvail = rw - iconIndent;
		const slot = resolveActivitySlot(model, status, [actAvail, actAvail], TT.label.size);
		if (slot.active) {
			const row1Y = y0 + 25; // 49
			const row2Y = y0 + 42; // 66
			const singleLine = slot.lines[1] === '';
			const l1Y = singleLine ? y0 + 34 : row1Y;
			rPanel += iconGlyph(
				'activity',
				rx,
				iconCenterY(l1Y, TT.label.size),
				ICON.xs + 1,
				T.discord,
				anim('rise', 0.32),
				motion ? ambientAttrs('breath', 1.7) : '',
			);
			rPanel += bandText(spec, 'label', rx + iconIndent, l1Y, T.fg, slot.lines[0], {
				weight: 500,
				anim: anim('rise', 0.34),
			});
			if (!singleLine) {
				rPanel += bandText(spec, 'label', rx + iconIndent, row2Y, T.muted, slot.lines[1], {
					weight: 400,
					anim: anim('rise', 0.38),
				});
			}
		} else if (slot.lines[0]) {
			// Single-line honest state optically centred inside the fixed
			// activity zone — zero awkward void, clearly distinct from active.
			const emptyY = y0 + 34; // 58
			rPanel += bandText(
				spec,
				'label',
				rx,
				emptyY,
				status === 'offline' ? T.muted : T.faint,
				slot.lines[0],
				{
					weight: 400,
					anim: anim('fade', 0.34),
				},
			);
		}

		// Right bottom: horizontal hairline + 3 shared auxiliary profile stats
		// (owned repos / followers / reviews 1y — non-duplicating with vitals/activity-map).
		const auxRuleY = y0 + 52; // 76
		rPanel += hairline(rx, auxRuleY, right, auxRuleY, T, {
			opacity: 0.45,
			anim: anim('fade', 0.4),
		});
		const auxNumY = auxRuleY + 18; // 94
		const auxUnitY = auxRuleY + 32; // 108
		const auxCells: {
			v: number | null;
			unit: string;
			icon: IconName;
			color: string;
			x: number;
		}[] = [
			{ v: ownedRepos, unit: 'owned repos', icon: 'repo', color: skin.sem('accent'), x: rx },
			{ v: followers, unit: 'followers', icon: 'users', color: skin.sem('purple'), x: rx + 104 },
			{ v: reviewsY1, unit: 'reviews (1y)', icon: 'review', color: skin.sem('green'), x: rx + 206 },
		];
		auxCells.forEach((c, i) => {
			rPanel += metricCell(spec, T, c.x, auxNumY, auxUnitY, c, anim, 0.44 + i * 0.05);
		});
		s += motion ? motionGroup({ role: 'settle', delay: 0.24 }, rPanel) : rPanel;
		return { svg: s, bottom: auxUnitY + 8 };
	}

	// ---- mobile: single identity top + fixed activity middle + aux stats bottom ----
	const cx = m + 24; // 40
	const cy = y0 + 26; // 42
	const tile =
		avatarSeal(cx, cy, 24, 23, model.avatarDataUri, T, 'b1iav') +
		statusMark(cx + 17, cy + 17, 5.2, status, T, true, motion);
	s += motion ? motionGroup({ role: 'pop', delay: 0 }, tile) : tile;

	const nx = m + 60; // 76
	const nameY = y0 + 22; // 38
	s += bandText(spec, 'hero', nx, nameY, T.fg, OWNER_NAME, {
		anim: anim('rise', 0.06),
	});
	const availTag = right - nx;
	const tagTxt =
		flowWidth(OWNER_TAGLINE, TT.label.size) <= availTag ? OWNER_TAGLINE : OWNER_TAGLINE_MOBILE;
	s += bandText(spec, 'label', nx, nameY + 18, T.muted, tagTxt, {
		weight: 400,
		anim: anim('rise', 0.12),
	});
	const syncY = nameY + 35; // 73
	s += bandText(spec, 'caption', nx, syncY, T.faint, githubStamp(model), {
		anim: anim('fade', 0.18),
	});

	// Hairline + integrated Discord status header + fixed-height dynamic activity slot
	const divY = syncY + 9; // 82
	s += hairline(m, divY, right, divY, T, { opacity: 0.55, anim: anim('fade', 0.22) });
	const actHeadY = divY + 15; // 97
	let d = discordHeader(spec, m, right, actHeadY, status, model, T, anim);
	const mIndent = 17;
	const mAvail = contentWidth(spec) - mIndent;
	const mSlot = resolveActivitySlot(model, status, [mAvail, mAvail], TT.label.size);
	if (mSlot.active) {
		const r1Y = actHeadY + 16; // 113
		const r2Y = actHeadY + 32; // 129
		const single = mSlot.lines[1] === '';
		const l1Y = single ? actHeadY + 23 : r1Y;
		d += iconGlyph(
			'activity',
			m,
			iconCenterY(l1Y, TT.label.size),
			ICON.xs + 1,
			T.discord,
			anim('rise', 0.32),
			motion ? ambientAttrs('breath', 1.7) : '',
		);
		d += bandText(spec, 'label', m + mIndent, l1Y, T.fg, mSlot.lines[0], {
			weight: 500,
			anim: anim('rise', 0.34),
		});
		if (!single) {
			d += bandText(spec, 'label', m + mIndent, r2Y, T.muted, mSlot.lines[1], {
				weight: 400,
				anim: anim('rise', 0.38),
			});
		}
	} else if (mSlot.lines[0]) {
		d += bandText(
			spec,
			'label',
			m,
			actHeadY + 23,
			status === 'offline' ? T.muted : T.faint,
			mSlot.lines[0],
			{ weight: 400, anim: anim('fade', 0.34) },
		);
	}

	// Hairline + compact 3-item auxiliary stats strip
	const auxRuleY = actHeadY + 41; // 138
	d += hairline(m, auxRuleY, right, auxRuleY, T, { opacity: 0.45, anim: anim('fade', 0.4) });
	const auxY = auxRuleY + 17; // 155
	const mAux: {
		v: number | null;
		unit: string;
		icon: IconName;
		color: string;
		x: number;
	}[] = [
		{ v: ownedRepos, unit: 'owned repos', icon: 'repo', color: skin.sem('accent'), x: m },
		{ v: followers, unit: 'followers', icon: 'users', color: skin.sem('purple'), x: m + 138 },
		{ v: reviewsY1, unit: 'reviews (1y)', icon: 'review', color: skin.sem('green'), x: m + 250 },
	];
	mAux.forEach((c, i) => {
		const dl = 0.44 + i * 0.04;
		d += iconGlyph(
			c.icon,
			c.x,
			iconCenterY(auxY, TT.caption.size),
			ICON.xs + 1,
			c.color,
			anim('rise', dl),
		);
		const val = heroValue(c.v);
		d += bandText(spec, 'caption', c.x + 17, auxY, c.v === null ? T.faint : T.fg, val, {
			weight: 700,
			tabular: true,
			anim: anim('rise', dl),
		});
		const ux = c.x + 17 + flowWidth(val, TT.caption.size) + 4;
		d += bandText(spec, 'caption', ux, auxY, T.faint, c.unit, {
			anim: anim('fade', dl + 0.03),
		});
	});
	s += motion ? motionGroup({ role: 'settle', delay: 0.24 }, d) : d;
	return { svg: s, bottom: auxY + 5 };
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
	const skin = skinFor(model.theme);
	const T = skin.T;
	const mast = identityBody(spec, y0, model, T, skin, motion);
	if (!accountStats) return mast;
	let s = mast.svg;
	let y = mast.bottom + SPACE.s10;
	const vit = vitalsBody(spec, y, model.stats, T, skin, motion, true);
	s += vit.svg;
	y = vit.bottom + SPACE.s10;
	const langs = langsBody(spec, y, model.stats, T, motion, motion ? 0.9 : 0, true);
	s += langs.svg;
	return { svg: s, bottom: langs.bottom };
}

export function renderBand1Svg(model: Band1Model, opts: { grid?: boolean } = {}): string {
	const spec = canvasSpec(model.mobile);
	const { T } = skinFor(model.theme);
	const y0 = model.mobile ? SPACE.s4 : SPACE.s6;
	const sec = drawIdentitySection(model, y0, { accountStats: false, motion: true });
	const tailPad = model.mobile ? SPACE.s2 : SPACE.s4;
	const H = snap(spec, sec.bottom + tailPad) + (opts.grid && model.mobile ? 28 : 0);
	let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${spec.width}" height="${H}" viewBox="0 0 ${spec.width} ${H}" font-family="${FONT}"${renderContractAttr()}>`;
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
	// proposal L packs surfaces to the C1 budget — the tail pad is
	// s2 (the bodies already carry their own descender air)
	const H = snap(spec, bottom + SPACE.s2) + (opts.grid && model.mobile ? 28 : 0);
	let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${spec.width}" height="${H}" viewBox="0 0 ${spec.width} ${H}" font-family="${FONT}"${renderContractAttr()}>`;
	svg += ENTRANCE_STYLE;
	svg += SHEEN_GRADIENT_DEF;
	svg += `<rect width="${spec.width}" height="${H}" fill="${T.bg}"/>`;
	svg += body;
	if (opts.grid) svg += gridOverlay(spec, H);
	svg += '</svg>';
	return svg;
}

/** Compact account figure for hero slots — exact numerals up to a
 * million, one-decimal `M` beyond so schema-bounded values can never
 * overflow the canvas. `—` marks unmeasured, never a fake zero. */
function heroValue(v: number | null | undefined): string {
	if (v === null || v === undefined) return '—';
	if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
	return v.toLocaleString('en-US');
}

/** Streak window start shortened for the context line —
 * 'May 5, 2026' → 'May 5'. */
function streakStartShort(start: string | null): string | null {
	if (!start) return null;
	const head = start.split(',')[0]?.trim();
	return head && head !== '' ? head : null;
}

// ---- vitals — §29.15 unified sans instruments + icon-led metrics ----

/** Width of a measured figure for bound-unit placement. Uses the SAME
 * `flowWidth` metrics as every other text run plus the role's own
 * tracking — the renderer no longer keeps a second calibrated
 * numeral-width table (§29.21 token/implementation split). */
function measuredFigureWidth(text: string, role: TypeRole): number {
	return flowWidth(text, role.size) + Math.max(0, text.length - 1) * role.track;
}

/** Balanced streak flame silhouette (viewBox 0 0 24 28) optically
 * scaled and seated beside the hero streak numeral. */
const FLAME_MARK =
	'<path d="M12.8 1.8c.5 4.2-2.2 6.5-3.4 8.5-.7 1.2-1 2.4-.7 3.7-1.5-.9-2.2-2.4-2.1-4.3-2.6 2.1-4.1 5.1-4.1 8.4 0 5.1 4.2 8.7 9.5 8.7s9.5-3.8 9.5-9.1c0-5.4-3.2-10.9-8.7-15.9zm-.8 21.8c-2.6 0-4.5-1.8-4.5-4.3 0-1.9 1-3.3 2.5-4.5.3 1.4 1.1 2.4 2.3 2.9-.4-1.5.1-3.2 1.4-4.6 1.8 1.9 2.8 4 2.8 6.2 0 2.6-1.9 4.3-4.5 4.3z"/>';

function flameGlyph(
	x: number,
	baseline: number,
	height: number,
	fill: string,
	anim?: MotionAnim,
	extraAttrs = '',
): string {
	const w = (height * 24) / 28;
	const y = baseline - height + 1;
	const svg = `<svg x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${height}" viewBox="0 0 24 28" fill="${fill}" opacity="0.95"${extraAttrs}>${FLAME_MARK}</svg>`;
	return anim ? motionGroup(anim, svg) : svg;
}

interface GaugeCtx {
	readonly spec: CanvasSpec;
	readonly T: Theme;
	readonly skin: Skin;
	readonly motion: boolean;
	readonly anim: (role: MotionAnim['role'], delay: number) => MotionAnim | undefined;
}

function gaugeCtx(spec: CanvasSpec, T: Theme, skin: Skin, motion: boolean): GaugeCtx {
	return {
		spec,
		T,
		skin,
		motion,
		anim: (role, delay) => (motion ? { role, delay } : undefined),
	};
}

/** Streak instrument — label + balanced flame + unified sans hero
 * numeral + bound 'days' + honest longest-streak meter + context
 * caption (matches Contributions' exact bar-then-caption vertical
 * anatomy on both desktop and mobile). */
function streakInstrument(ctx: GaugeCtx, x: number, y0: number, st: BandStats): string {
	const { spec, T, skin, anim } = ctx;
	const TT = typeTable(spec);
	const mobile = spec.mobile;
	let s = '';
	s += gaugeLabel(spec, x, y0 + (mobile ? 4 : 2), 'CURRENT STREAK', T, {
		anim: anim('fade', 0.04),
	});
	const numY = y0 + (mobile ? 44 : 52);
	const flameH = mobile ? ICON.md : ICON.lg;
	const flameW = (flameH * 24) / 28;
	// Use `rise` (translateY only) on nested `<svg>` glyphs — Blink
	// resolves `transform-box: fill-box` on nested `<svg x y>` against
	// the outer origin, which caused `scale()` to drift mid-motion.
	const flameAmbient = ctx.motion && (st.currentStreak ?? 0) > 0 ? ambientAttrs('breath', 1.6) : '';
	s += flameGlyph(x, numY - 2, flameH, skin.sem('orange'), anim('rise', 0.08), flameAmbient);
	const numX = x + Math.round(flameW) + (mobile ? 8 : 10);
	const hv = heroValue(st.currentStreak);
	s += bandText(spec, 'heroNum', numX, numY, T.fg, hv, {
		anim: anim('pop', 0.12),
	});
	const unitX = numX + measuredFigureWidth(hv, TT.heroNum) + SPACE.s2;
	s += bandText(spec, 'unit', unitX, numY, T.muted, 'days', {
		anim: anim('fade', 0.2),
	});
	// Shared bar band aligned with CONTRIBUTIONS (desktop y0+70,
	// mobile y0+56), followed by the explanatory caption beneath it.
	const meterY = y0 + (mobile ? 56 : 70);
	const streak = st.currentStreak ?? null;
	const longest = st.longestStreak ?? null;
	// §29.13 R3: honest denominator — streak against the account's
	// own longest streak, never an arbitrary 365-day year.
	const frac =
		streak !== null && longest !== null && longest > 0 ? Math.min(1, streak / longest) : null;
	const meterW = mobile ? 196 : 138;
	s += gaugeMeter(spec, x, meterY, meterW, 6, frac, skin.sem('orange'), T, ctx.motion, 0.3, 1.6);
	const meterCap =
		streak === null
			? ''
			: longest !== null && longest > 0
				? `of ${longest.toLocaleString('en-US')}d longest`
				: 'of longest —';
	s += bandText(spec, 'caption', x + meterW + SPACE.s2, meterY + 5, T.faint, meterCap, {
		tabular: true,
		anim: anim('fade', 0.36),
	});
	const ctxParts = [mobile ? 'consecutive days' : 'consecutive days with commits'];
	const started = streakStartShort(st.currentStreakStart);
	if (started) ctxParts.push(`since ${started}`);
	s += bandText(spec, 'caption', x, meterY + (mobile ? 18 : 20), T.muted, ctxParts.join(' · '), {
		anim: anim('fade', 0.4),
	});
	return s;
}

/** Contributions instrument — unified sans hero + bound 'all time' +
 * last-year share meter + caption on the exact same vertical band as
 * Streak. Desktop pairs with the dedicated GITHUB RANK column. */
function contributionsInstrument(ctx: GaugeCtx, x: number, y0: number, st: BandStats): string {
	const { spec, T, skin, anim } = ctx;
	const TT = typeTable(spec);
	const mobile = spec.mobile;
	let s = '';
	// Mobile inter-section separation: Streak ends at y0+74 (+4
	// descender = y0+78); Contributions kicker sits at y0+100
	// (cap-top ~y0+90 -> 16px+ clear inter-section air vs 10px
	// intra-section gap, restoring Gestalt proximity).
	const base = mobile ? y0 + 92 : y0;
	s += gaugeLabel(spec, x, base + (mobile ? 4 : 2), 'CONTRIBUTIONS', T, {
		anim: anim('fade', 0.08),
	});
	const numY = base + (mobile ? 44 : 52);
	const hv = heroValue(st.totalContributions);
	s += bandText(spec, 'heroNum', x, numY, T.fg, hv, {
		anim: anim('pop', 0.16),
	});
	const unitX = x + measuredFigureWidth(hv, TT.heroNum) + SPACE.s2;
	s += bandText(spec, 'unit', unitX, numY, T.muted, 'all time', {
		anim: anim('fade', 0.24),
	});
	const meterY = base + (mobile ? 56 : 70);
	const y1 = st.contributionsY1 ?? null;
	const shareFrac =
		y1 !== null && st.totalContributions !== null && st.totalContributions > 0
			? y1 / st.totalContributions
			: null;
	const sharePct = shareFrac !== null ? (shareFrac * 100).toFixed(1) : null;
	const shareCap =
		y1 === null
			? mobile
				? '— last year'
				: '— in last year'
			: sharePct !== null
				? `${y1.toLocaleString('en-US')} last year · ${sharePct}% of all-time`
				: `${y1.toLocaleString('en-US')} last year · share —`;
	s += gaugeMeter(
		spec,
		x,
		meterY,
		mobile ? 236 : 228,
		6,
		shareFrac,
		skin.sem('accent'),
		T,
		ctx.motion,
		0.34,
		2.2,
	);
	s += bandText(spec, 'caption', x, meterY + (mobile ? 18 : 20), T.muted, shareCap, {
		tabular: true,
		anim: anim('fade', 0.42),
	});

	if (!mobile) {
		// Enlarged GITHUB RANK hero instrument (cols 8–11, x = 536..776,
		// §29.17 C8/C9): separated by a 12-column grid gutter hairline at
		// `gutterMid(spec, 8)` (x = 528) that aligns with the bottom
		// participated-scope divider. The ring itself is expanded from
		// r=23px to r=37px (+61% radius, 81px outer visual diameter) so
		// Rank reads immediately as a co-primary instrument beside Streak
		// and Contributions.
		const divX = gutterMid(spec, 8); // 528
		s += hairline(divX, y0 - 2, divX, y0 + 98, T, {
			opacity: 0.55,
			anim: anim('fade', 0.26),
		});
		const rx = gridX(spec, 8); // 536
		s += gaugeLabel(spec, rx, y0 + 2, 'GITHUB RANK', T, {
			anim: anim('fade', 0.14),
		});
		const ringR = 37;
		const ringSw = 7;
		const rcx = rx + 42; // 578
		const rcy = y0 + 56; // 76
		const pct = st.rankPercentile ?? null;
		const frac = pct !== null ? Math.min(1, Math.max(0, 1 - pct / 100)) : null;
		s += rankRing(rcx, rcy, ringR, ringSw, frac, skin.sem('purple'), T, ctx.motion, 0.32);
		s += bandText(spec, 'rankGrade', rcx, rcy + 9, T.fg, st.rankLevel ?? '—', {
			anchor: 'middle',
			anim: anim('pop', 0.56),
		});
		const tx = rcx + ringR + 17; // 632
		const standTxt =
			pct !== null ? `Top ${pct.toFixed(1)}%` : st.rankLevel ? `Rank ${st.rankLevel}` : 'rank —';
		s += bandText(spec, 'detail', tx, rcy - 4, T.fg, standTxt, {
			tabular: true,
			anim: anim('fade', 0.6),
		});
		s += bandText(
			spec,
			'caption',
			tx,
			rcy + 15,
			T.muted,
			st.rankInputs || pct !== null ? 'weighted standing' : '',
			{ anim: anim('fade', 0.64) },
		);
	}
	return s;
}

/** VITALS body — §29.15/§29.17: unified sans-serif + tabular numerals,
 * balanced 3×4-col streak/contributions/enlarged-rank instruments, and
 * shared icon-led metric cells + grid-aligned participated scope. */
function vitalsBody(
	spec: CanvasSpec,
	y0: number,
	st: BandStats,
	T: Theme,
	skin: Skin,
	motion: boolean,
	embedded = false,
): { svg: string; bottom: number } {
	if (
		[
			st.currentStreak,
			st.longestStreak,
			st.totalContributions,
			st.contributionsY1,
			st.rankLevel,
			st.rankPercentile,
			st.rankInputs,
			st.totalCommits,
			st.totalPRs,
			st.totalIssues,
			st.totalStars,
			st.participatedRepos,
			st.participatedStars,
		].every((value) => value === null || value === undefined)
	) {
		return unavailableBand(spec, T, 'GitHub statistics unavailable', embedded ? y0 : 0);
	}
	const ctx = gaugeCtx(spec, T, skin, motion);
	const TT = typeTable(spec);
	const m = spec.margin;
	const right = spec.width - spec.margin;
	let s = '';

	if (!spec.mobile) {
		s += streakInstrument(ctx, m, y0, st);
		s += contributionsInstrument(ctx, gridX(spec, 4), y0, st);

		// Hairline + 4 shared metricCell() units across cols 0–7 +
		// axis-aligned participated scope on cols 8–11 (shared x=528 spine).
		const ruleY = y0 + 110; // 130
		const numY = ruleY + 24; // 154
		const unitY = ruleY + 42; // 172
		const cells: { v: number | null; unit: string; icon: IconName; color: string; x: number }[] = [
			{ v: st.totalCommits, unit: 'commits', icon: 'commit', color: skin.sem('accent'), x: m },
			{
				v: st.totalPRs,
				unit: 'PRs',
				icon: 'pr',
				color: skin.sem('purple'),
				x: gridX(spec, 2),
			},
			{
				v: st.totalIssues,
				unit: 'issues',
				icon: 'issue',
				color: skin.sem('green'),
				x: gridX(spec, 4),
			},
			{
				v: st.totalStars,
				unit: 'stars owned',
				icon: 'star',
				color: skin.sem('orange'),
				x: gridX(spec, 6) - 4,
			},
		];
		s += hairline(m, ruleY, right, ruleY, T, { opacity: 0.7, anim: ctx.anim('fade', 0.46) });
		cells.forEach((c, i) => {
			s += metricCell(spec, T, c.x, numY, unitY, c, ctx.anim, 0.5 + i * 0.05);
		});

		const partRepos = st.participatedRepos ?? null;
		const partStars = st.participatedStars ?? null;
		if (partStars !== null || partRepos !== null) {
			const divX = gutterMid(spec, 8); // 528
			const px = gridX(spec, 8); // 536
			s += hairline(divX, ruleY + 10, divX, unitY + 2, T, {
				opacity: 0.45,
				anim: ctx.anim('fade', 0.66),
			});
			s += iconGlyph(
				'repo',
				px,
				iconCenterY(numY, TT.detail.size),
				ICON.sm,
				T.muted,
				ctx.anim('rise', 0.68),
			);
			if (partStars !== null) {
				const starNum = partStars.toLocaleString('en-US');
				s += bandText(spec, 'detail', px + 20, numY, T.muted, starNum, {
					anim: ctx.anim('rise', 0.68),
				});
				const starUnitX = px + 20 + flowWidth(starNum, TT.detail.size) + 6;
				s += bandText(spec, 'caption', starUnitX, numY, T.faint, 'stars', {
					weight: 500,
					anim: ctx.anim('fade', 0.7),
				});
				const scopeCap =
					partRepos !== null
						? `across ${partRepos.toLocaleString('en-US')} contributed repos`
						: 'across contributed repos';
				s += bandText(spec, 'caption', px + 20, unitY, T.faint, scopeCap, {
					weight: 500,
					anim: ctx.anim('fade', 0.72),
				});
			} else if (partRepos !== null) {
				s += bandText(spec, 'detail', px + 20, numY, T.muted, partRepos.toLocaleString('en-US'), {
					anim: ctx.anim('rise', 0.68),
				});
				s += bandText(spec, 'caption', px + 20, unitY, T.faint, 'contributed repos', {
					weight: 500,
					anim: ctx.anim('fade', 0.72),
				});
			}
		}
		return { svg: s, bottom: unitY + 10 };
	}

	// ---- mobile: stacked instruments + enlarged hero rank ring + 2×2 icon grid ----
	s += streakInstrument(ctx, m, y0, st);
	s += contributionsInstrument(ctx, m, y0, st);

	// Enlarged Rank row (§29.17 C8/C9) — r=28px (+56% over v31 r=18px),
	// 62px outer visual diameter with clear ring → grade → percentile → context hierarchy.
	const ruleY = y0 + 174; // 186
	const ringR = 28;
	const ringSw = 6;
	const rcx = m + 32; // 48
	const rcy = ruleY + 37; // 223
	const pct = st.rankPercentile ?? null;
	const frac = pct !== null ? Math.min(1, Math.max(0, 1 - pct / 100)) : null;
	s += hairline(m, ruleY, right, ruleY, T, { opacity: 0.7, anim: ctx.anim('fade', 0.42) });
	s += rankRing(rcx, rcy, ringR, ringSw, frac, skin.sem('purple'), T, motion, 0.44);
	s += bandText(spec, 'rankGrade', rcx, rcy + 8, T.fg, st.rankLevel ?? '—', {
		anchor: 'middle',
		anim: ctx.anim('pop', 0.62),
	});
	const rankX = rcx + ringR + 16; // 92
	const lvl = st.rankLevel ?? null;
	s += gaugeLabel(spec, rankX, rcy - 16, 'GITHUB RANK', T, {
		anim: ctx.anim('fade', 0.56),
	});
	const standTxt =
		pct !== null ? `Top ${pct.toFixed(1)}%` : lvl !== null ? `Rank ${lvl}` : 'rank —';
	s += bandText(spec, 'detail', rankX, rcy + 4, T.fg, standTxt, {
		tabular: true,
		anim: ctx.anim('fade', 0.62),
	});
	const subTxt = st.rankInputs || pct !== null ? 'weighted standing' : '';
	s += bandText(spec, 'caption', rankX, rcy + 21, T.muted, subTxt, {
		anim: ctx.anim('fade', 0.66),
	});

	// 2×2 icon-led primary metrics grid + participated scope row
	const gridRuleY = rcy + 37; // 260
	s += hairline(m, gridRuleY, right, gridRuleY, T, { opacity: 0.45, anim: ctx.anim('fade', 0.68) });
	const col2X = m + 188; // 204
	const mCells: {
		v: number | null;
		unit: string;
		icon: IconName;
		color: string;
		x: number;
		y: number;
	}[] = [
		{
			v: st.totalCommits,
			unit: 'commits',
			icon: 'commit',
			color: skin.sem('accent'),
			x: m,
			y: gridRuleY + 18,
		},
		{
			v: st.totalPRs,
			unit: 'PRs',
			icon: 'pr',
			color: skin.sem('purple'),
			x: col2X,
			y: gridRuleY + 18,
		},
		{
			v: st.totalIssues,
			unit: 'issues',
			icon: 'issue',
			color: skin.sem('green'),
			x: m,
			y: gridRuleY + 37,
		},
		{
			v: st.totalStars,
			unit: 'stars owned',
			icon: 'star',
			color: skin.sem('orange'),
			x: col2X,
			y: gridRuleY + 37,
		},
	];
	mCells.forEach((c, i) => {
		const d = 0.7 + i * 0.04;
		s += iconGlyph(
			c.icon,
			c.x,
			iconCenterY(c.y, TT.label.size),
			ICON.sm,
			c.color,
			ctx.anim('rise', d),
		);
		const val = heroValue(c.v);
		s += bandText(spec, 'label', c.x + 19, c.y, c.v === null ? T.faint : T.fg, val, {
			weight: 700,
			tabular: true,
			anim: ctx.anim('rise', d),
		});
		const ux = c.x + 19 + flowWidth(val, TT.label.size) + 4;
		s += bandText(spec, 'caption', ux, c.y, T.faint, c.unit, {
			anim: ctx.anim('fade', d + 0.03),
		});
	});

	const partStars = st.participatedStars ?? null;
	const partRepos = st.participatedRepos ?? null;
	let bottom = gridRuleY + 44;
	if (partStars !== null || partRepos !== null) {
		const footY = gridRuleY + 55; // 315
		s += iconGlyph(
			'repo',
			m,
			iconCenterY(footY, TT.caption.size),
			ICON.xs + 1,
			T.muted,
			ctx.anim('rise', 0.86),
		);
		if (partStars !== null) {
			// Match desktop's exact typographic weight: bold secondary
			// numeral followed by muted scope label.
			const starNum = partStars.toLocaleString('en-US');
			s += bandText(spec, 'caption', m + 19, footY, T.muted, starNum, {
				weight: 700,
				tabular: true,
				anim: ctx.anim('fade', 0.86),
			});
			const restX = m + 19 + flowWidth(starNum, TT.caption.size) + 5;
			const restTxt =
				partRepos !== null
					? `stars across ${partRepos.toLocaleString('en-US')} contributed repos`
					: 'stars across contributed repos';
			s += bandText(spec, 'caption', restX, footY, T.faint, restTxt, {
				tabular: true,
				anim: ctx.anim('fade', 0.88),
			});
		} else if (partRepos !== null) {
			const repoNum = partRepos.toLocaleString('en-US');
			s += bandText(spec, 'caption', m + 19, footY, T.muted, repoNum, {
				weight: 700,
				tabular: true,
				anim: ctx.anim('fade', 0.86),
			});
			const restX = m + 19 + flowWidth(repoNum, TT.caption.size) + 5;
			s += bandText(spec, 'caption', restX, footY, T.faint, 'contributed repos', {
				anim: ctx.anim('fade', 0.88),
			});
		}
		bottom = footY + 4;
	}
	return { svg: s, bottom: snap(spec, bottom) };
}

export function renderVitalsSvg(model: StatsSurfaceModel, opts: { grid?: boolean } = {}): string {
	const spec = canvasSpec(model.mobile);
	const skin = skinFor(model.theme);
	const y0 = spec.mobile ? 12 : 20;
	const body = vitalsBody(spec, y0, model.stats, skin.T, skin, true);
	return statsSurfaceShell(model, body.svg, body.bottom, opts);
}

// ---- top-langs — proposal L 「GAUGE」 scope bands ----

/** One scope's segmented language bar — rounded track + per-segment
 * rects clipped to it, each segment `drawx`-growing in bar order. */
function langScopeBar(
	spec: CanvasSpec,
	x: number,
	y: number,
	w: number,
	h: number,
	rows: readonly LangMixRow[],
	T: Theme,
	motion: boolean,
	delay: number,
	sheen = false,
): string {
	const clipId = `tl${Math.round(x)}-${Math.round(y)}-${Math.round(w)}`;
	let s = `<clipPath id="${clipId}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}"/></clipPath>`;
	s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${T.track}"${mAttr(motion, 'fade', delay)}/>`;
	let cx = x;
	rows.forEach((r, i) => {
		const sw = (w * r.pct) / 100;
		if (sw <= 0) return;
		const isLast = i === rows.length - 1;
		const segW = Math.max(isLast ? sw : sw - 2, 2);
		s += `<rect x="${cx.toFixed(1)}" y="${y}" width="${segW.toFixed(1)}" height="${h}" fill="${r.swatch}"${r.name === 'Other' ? ' opacity="0.55"' : ''} clip-path="url(#${clipId})"${mAttr(motion, 'drawx', delay + 0.08 + i * 0.06)}/>`;
		cx += sw;
	});
	if (motion && sheen && rows.length > 0) {
		const sheenOp = T.bg === '#ffffff' ? '0.36' : '0.24';
		const sheenW = Math.min(84, Math.max(40, Math.round(w * 0.16)));
		s += `<g clip-path="url(#${clipId})"><rect x="${x}" y="${y}" width="${sheenW}" height="${h}" fill="url(#gp-sheen-grad)" opacity="0"${ambientAttrs('sheen', 1.8, `--gp-sheen-to:${Math.round(w + 24)}px;--gp-sheen-op:${sheenOp}`)}/></g>`;
	}
	return s;
}

/** Flowing legend — dot + 'Name pct%' items in bar order, wrapping
 * to the next baseline inside the caller's width (desktop). */
function langLegend(
	spec: CanvasSpec,
	x: number,
	y: number,
	maxW: number,
	rows: readonly LangMixRow[],
	T: Theme,
	motion: boolean,
	delay: number,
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
		const a = motion ? { role: 'rise' as const, delay: delay + 0.24 + i * 0.04 } : undefined;
		s += `<circle cx="${(lx + 3).toFixed(1)}" cy="${iconCenterY(ly, TT.label.size).toFixed(1)}" r="3.5" fill="${r.swatch}"${r.name === 'Other' ? ' opacity="0.55"' : ''}${a ? motionAttrs(a) : ''}/>`;
		s += bandText(spec, 'label', lx + 12, ly, T.muted, txt, { tabular: true, anim: a });
		lx += itemW;
	});
	return { svg: s, bottom: snap(spec, ly + 6) };
}

/** Mobile legend — crisp 2-column grid (col 0 at `x`, col 1 at
 * `x + 188`) so swatches align vertically across all three scopes. */
function langLegendMobile(
	spec: CanvasSpec,
	x: number,
	y: number,
	maxW: number,
	rows: readonly LangMixRow[],
	T: Theme,
	motion: boolean,
	delay: number,
): { svg: string; bottom: number } {
	const TT = typeTable(spec);
	const colW = Math.floor(maxW / 2);
	let s = '';
	let ly = y;
	for (let start = 0; start < rows.length; start += 2) {
		const chunk = rows.slice(start, start + 2);
		chunk.forEach((r, j) => {
			const i = start + j;
			const lx = x + j * colW;
			const txt = `${r.name} ${r.pct.toFixed(1)}%`;
			const a = motion ? { role: 'rise' as const, delay: delay + 0.24 + i * 0.04 } : undefined;
			s += `<circle cx="${(lx + 3).toFixed(1)}" cy="${iconCenterY(ly, TT.label.size).toFixed(1)}" r="3" fill="${r.swatch}"${r.name === 'Other' ? ' opacity="0.55"' : ''}${a ? motionAttrs(a) : ''}/>`;
			s += bandText(spec, 'label', lx + 11, ly, T.muted, txt, { tabular: true, anim: a });
		});
		ly = snap(spec, ly + 16);
	}
	return { svg: s, bottom: ly };
}

/** TOP LANGUAGES body — three scope bands (ALL REPOS primary,
 * OWNED / PARTICIPATED comparison), each a scope label, thick
 * segmented hue bar on a visible track, and tabular legend row.
 * Desktop footer sits cleanly below the last legend baseline with
 * zero overlap (§29.15). */
function langsBody(
	spec: CanvasSpec,
	y0: number,
	stats: BandStats,
	T: Theme,
	motion: boolean,
	delay: number,
	embedded = false,
): { svg: string; bottom: number } {
	const m = spec.margin;
	const scopes: { label: string; langs: readonly BandLang[]; primary: boolean }[] = [];
	const comb = stats.combinedLangs;
	const owned = stats.topLangs;
	const part = stats.participatedLangs;
	if (comb && comb.length > 0 && owned && owned.length > 0 && part && part.length > 0) {
		scopes.push({ label: 'ALL REPOS', langs: comb, primary: true });
	}
	if (owned && owned.length > 0)
		scopes.push({ label: 'OWNED', langs: owned, primary: scopes.length === 0 });
	if (part && part.length > 0)
		scopes.push({ label: 'PARTICIPATED', langs: part, primary: scopes.length === 0 });

	if (scopes.length === 0) {
		return unavailableBand(spec, T, 'Language breakdown unavailable', embedded ? y0 : 0);
	}

	const FOOTER = 'share of repository language bytes';
	let s = '';

	if (!spec.mobile) {
		// Shared x=200 bar left axis with activity-map for a continuous
		// vertical spine across surfaces.
		const bx = m + 176; // 200
		const bw = spec.width - spec.margin - bx; // 576
		let lastLegendBottom = y0;
		scopes.forEach((sc, i) => {
			const rows = langMixRows(sc.langs);
			const mb = delay + i * 0.14;
			const barY = y0 + i * 40;
			const barH = sc.primary ? 12 : 10;
			s += bandText(spec, 'kicker', m, barY + barH - 1, sc.primary ? T.fg : T.faint, sc.label, {
				anim: motion ? { role: 'rise', delay: Math.max(0, mb - 0.04) } : undefined,
			});
			s += langScopeBar(spec, bx, barY, bw, barH, rows, T, motion, mb, sc.primary);
			const leg = langLegend(spec, bx, barY + barH + 15, bw, rows, T, motion, mb);
			s += leg.svg;
			lastLegendBottom = Math.max(lastLegendBottom, leg.bottom);
		});
		// Clear vertical separation below last legend row (never
		// overlapping PARTICIPATED's TypeScript swatch/label, §29.15)
		const footY = snap(spec, lastLegendBottom + 16);
		s += bandText(spec, 'caption', m, footY, T.faint, FOOTER, {
			anim: motion ? { role: 'fade', delay: delay + 0.65 } : undefined,
		});
		return { svg: s, bottom: snap(spec, footY + 4) };
	}

	// mobile re-grid — primary ALL REPOS slightly emphasized, 2-col
	// aligned legend beneath each full-width bar
	let lastLegendBottom = y0;
	scopes.forEach((sc, i) => {
		const rows = langMixRows(sc.langs);
		const mb = delay + i * 0.14;
		const labelY = y0 + 8 + i * 64;
		const barY = labelY + 5;
		const barH = sc.primary ? 11 : 9;
		s += bandText(spec, 'kicker', m, labelY, sc.primary ? T.fg : T.faint, sc.label, {
			anim: motion ? { role: 'rise', delay: Math.max(0, mb - 0.04) } : undefined,
		});
		const bw = contentWidth(spec);
		s += langScopeBar(spec, m, barY, bw, barH, rows, T, motion, mb, sc.primary);
		const leg = langLegendMobile(spec, m, barY + barH + 14, bw, rows, T, motion, mb);
		s += leg.svg;
		lastLegendBottom = Math.max(lastLegendBottom, leg.bottom);
	});
	const footY = snap(spec, lastLegendBottom + 6);
	s += bandText(spec, 'caption', m, footY, T.faint, FOOTER, {
		anim: motion ? { role: 'fade', delay: delay + 0.65 } : undefined,
	});
	return { svg: s, bottom: snap(spec, footY + 4) };
}

/** TOP LANGUAGES — repo language composition (bytes) per scope.
 * Never the owner's personal change volume — the scope labels and
 * the footer caption keep that meaning explicit (contract §3.2). */
export function renderTopLangsSvg(model: StatsSurfaceModel, opts: { grid?: boolean } = {}): string {
	const spec = canvasSpec(model.mobile);
	const skin = skinFor(model.theme);
	const body = langsBody(spec, SPACE.s4, model.stats, skin.T, true, 0.04);
	return statsSurfaceShell(model, body.svg, body.bottom, opts);
}

// ---- activity-map — proposal L 「GAUGE」 output records + pulse ----

/** Feed verb → past-tense display word (Issue #1286: the raw
 * `*Event` API name must never reach the SVG). */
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

const EVENT_FALLBACK_VERB = 'activity';
const EVENT_FALLBACK_NOUN = 'activities';

/** Absolute JST stamp for one event — a static SVG must never print
 * relative ages that silently rot after the observation instant. */
function eventStamp(at: string): string {
	if (!at) return 'unknown time';
	return observedJst(at).replace(' JST', '').replace(' · ', ' ');
}

/** Collapse the feed's consecutive same-repo/same-type runs into
 * ledger rows ('2 pushes'). */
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

/** The 72h pulse buckets — 24 × 3h cells ending at the snapshot's
 * own observation instant (never render-now). Index 0 is the oldest
 * ('72h ago'), index 23 the newest ('now'). */
function pulseBuckets(model: Band2Model): readonly number[] {
	const counts = new Array<number>(24).fill(0);
	for (const e of model.feed72) {
		const ageH = (model.axisNowMs - Date.parse(e.at)) / 3600e3;
		if (!Number.isFinite(ageH)) continue;
		const clamped = Math.min(72, Math.max(0, ageH));
		const idx = Math.min(23, Math.max(0, Math.floor((72 - clamped) / 3)));
		counts[idx] += 1;
	}
	return counts;
}

/** LAST 72 HOURS pulse — 24 bucket bars on a baseline; zero buckets
 * draw a faint stub so silence reads as silence, the peak bucket
 * carries an orange dot (the module's own header names the peak). */
function pulseStrip(
	ctx: GaugeCtx,
	x: number,
	plotY: number,
	w: number,
	model: Band2Model,
): { svg: string; bottom: number } {
	const { spec, T, skin, motion } = ctx;
	const mobile = spec.mobile;
	const buckets = pulseBuckets(model);
	const peak = Math.max(0, ...buckets);
	const maxH = mobile ? 30 : 44;
	const baseY = snap(spec, plotY + (mobile ? 30 : 48));
	const pitch = w / 24;
	let s = '';
	buckets.forEach((c, i) => {
		const bx = x + i * pitch + (mobile ? 0.5 : 1);
		const bw = pitch - (mobile ? 1 : 2);
		if (c === 0) {
			s += `<rect x="${bx.toFixed(1)}" y="${(baseY - 2).toFixed(1)}" width="${bw.toFixed(1)}" height="2" rx="1" fill="${T.faint}" opacity="0.45"${mAttr(motion, 'fade', 0.6 + i * 0.004)}/>`;
			return;
		}
		const h = Math.max(4, maxH * (c / peak));
		const op = (0.34 + 0.6 * (c / peak)).toFixed(3);
		s += `<rect x="${bx.toFixed(1)}" y="${(baseY - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="1.5" fill="${skin.sem('accent')}" opacity="${op}"${mAttr(motion, 'drawy', 0.6 + Math.min(0.22, i * 0.009))}/>`;
	});
	s += `<line x1="${x}" y1="${baseY}" x2="${x + w}" y2="${baseY}" stroke="${T.faint}" opacity="0.7"${mAttr(motion, 'fade', 0.58)}/>`;
	if (peak > 0) {
		const pi = buckets.indexOf(peak);
		const px = x + pi * pitch + pitch / 2;
		const py = baseY - maxH - 5;
		const pr = mobile ? 2.5 : 3;
		if (motion) {
			s += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${pr}" fill="none" stroke="${skin.sem('orange')}" stroke-width="1.6" opacity="0"${ambientAttrs('halo', 1.8)}/>`;
		}
		s += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${pr}" fill="${skin.sem('orange')}"${mAttr(motion, 'pop', 0.86)}/>`;
	}
	const axisY = baseY + (mobile ? 14 : 15);
	s += bandText(spec, 'caption', x, axisY, T.faint, '72h ago', {
		anim: motion ? { role: 'fade', delay: 0.72 } : undefined,
	});
	s += bandText(spec, 'caption', x + w, axisY, T.faint, 'now', {
		anchor: 'end',
		anim: motion ? { role: 'fade', delay: 0.72 } : undefined,
	});
	// True bottom clears the '72h ago' / 'now' descenders on both
	// canvases so the mobile hairline can never slice RECENT EVENTS.
	return { svg: s, bottom: snap(spec, axisY + (mobile ? 4 : 6)) };
}

/** RECENT EVENTS ledger — collapsed runs with semantic 12px
 * event-type icons (colored mark, neutral ink verb per P2/C6),
 * repo name, and tabular absolute JST stamp. */
function eventsLedger(
	ctx: GaugeCtx,
	x: number,
	headY: number,
	w: number,
	model: Band2Model,
): { svg: string; bottom: number } {
	const { spec, T, skin, motion } = ctx;
	const TT = typeTable(spec);
	const mobile = spec.mobile;
	if (model.feed72.length === 0) {
		return {
			svg: bandText(
				spec,
				'body',
				x,
				snap(spec, headY + 20),
				T.faint,
				'no public events in the last 72h',
				{
					anim: motion ? { role: 'fade', delay: 0.1 } : undefined,
				},
			),
			bottom: snap(spec, headY + 32),
		};
	}
	const runs = eventRuns(model);
	const maxRows = mobile ? 4 : 5;
	const shown = runs.slice(0, maxRows);
	const pitch = mobile ? 16 : 20;
	const firstBaseline = snap(spec, headY + (mobile ? 16 : 20));
	let s = '';
	shown.forEach((r, i) => {
		const ry = firstBaseline + i * pitch;
		const a = motion ? { role: 'rise' as const, delay: 0.64 + i * 0.05 } : undefined;
		const verb =
			r.count > 1
				? `${r.count} ${EVENT_NOUN[r.type] ?? EVENT_FALLBACK_NOUN}`
				: (EVENT_VERB[r.type] ?? EVENT_FALLBACK_VERB);
		const stampW = mobile ? 104 : 96;
		const verbX = x + 17;
		const repoX = x + (mobile ? 104 : 102);
		let row = iconGlyph(
			eventIconName(r.type),
			x,
			iconCenterY(ry, TT.label.size),
			ICON.xs,
			skin.typeColor(r.type),
		);
		row += bandText(spec, 'label', verbX, ry, T.fg, verb, { weight: 600, tabular: true });
		row += bandText(
			spec,
			'label',
			repoX,
			ry,
			T.muted,
			truncate(r.repo, x + w - stampW - SPACE.s2 - repoX, TT.label.size),
			{ weight: 400 },
		);
		row += bandText(spec, 'caption', x + w, ry, T.faint, eventStamp(r.at), {
			anchor: 'end',
			tabular: true,
		});
		s += a ? motionGroup(a, row) : row;
	});
	const shownEvents = shown.reduce((a, r) => a + r.count, 0);
	const remaining = model.feed72.length - shownEvents;
	const lastBaseline = firstBaseline + (shown.length - 1) * pitch;
	let bottom = lastBaseline + 6;
	if (remaining > 0) {
		const moreY = lastBaseline + pitch;
		s += bandText(spec, 'caption', x + 17, moreY, T.muted, `+${remaining} more in window`, {
			tabular: true,
			anim: motion ? { role: 'fade', delay: 0.64 + shown.length * 0.05 } : undefined,
		});
		bottom = moreY + 6;
	}
	return { svg: s, bottom: snap(spec, bottom) };
}

/** Repo output records — name + proportional commit meter on a
 * track + bound tabular '{n} commits' / '{n} PRs' phrases; private
 * aggregate carries a subtle lock glyph for immediate visual
 * recognition. Unmeasured counts render 'commits —' / 'PRs —'. */
function repoRowsBody(
	ctx: GaugeCtx,
	firstRy: number,
	model: Band2Model,
): { svg: string; bottom: number } {
	const { spec, T, skin, motion } = ctx;
	const TT = typeTable(spec);
	const m = spec.margin;
	const mobile = spec.mobile;
	const maxC = Math.max(
		1,
		...model.rows.filter((r) => r.commits !== null).map((r) => r.commits ?? 0),
	);
	let s = '';
	let ry = firstRy;
	let ri = 0;
	for (const r of model.rows) {
		const a = motion ? { role: 'rise' as const, delay: 0.12 + ri * 0.05 } : undefined;
		ri += 1;
		let row = '';
		const isPrivate = r.dim && r.name === 'Private repos';
		if (!mobile) {
			// Shared x=200 bar left axis with top-langs (m=24, +176=200)
			const nameX = isPrivate ? m + 16 : m;
			const nameW = 176 - SPACE.s4 - (isPrivate ? 16 : 0);
			const barX = m + 176;
			const barW = 350;
			const prsEnd = m + 640;
			const commitsEnd = spec.width - spec.margin;
			const nameBaseline = ry + 5;
			if (isPrivate) {
				row += iconGlyph('lock', m, iconCenterY(nameBaseline, TT.body.size), ICON.xs, T.muted);
			}
			row += bandText(
				spec,
				'body',
				nameX,
				nameBaseline,
				r.dim ? T.muted : T.fg,
				truncate(r.name, nameW, TT.body.size),
				{ weight: r.dim ? 500 : 600 },
			);
			if (r.commits !== null) {
				const by = ry - 10;
				const bh = 12;
				row += `<rect x="${barX}" y="${by}" width="${barW}" height="${bh}" rx="6" fill="${T.track}"/>`;
				if (r.commits > 0) {
					const bw = barW * (r.commits / maxC);
					// Named repos wear accent blue; aggregate rollup rows
					// (`Other public`, `Private repos`) keep exact honest
					// scale in neutral slate so the catch-all bucket never
					// visually upstages named projects.
					const fill = r.dim ? T.muted : skin.sem('accent');
					const op = r.dim ? '0.45' : (0.34 + 0.6 * (bw / barW)).toFixed(3);
					const fw = Math.max(2, bw);
					row += `<rect x="${barX}" y="${by}" width="${fw.toFixed(1)}" height="${bh}" rx="6" fill="${fill}" opacity="${op}"${mAttr(motion, 'drawx', 0.12 + ri * 0.05 + 0.04)}/>`;
					if (motion && ri === 1 && !r.dim && fw >= 24) {
						const sheenOp = T.bg === '#ffffff' ? '0.38' : '0.26';
						const sheenW = Math.min(72, Math.max(32, Math.round(fw * 0.2)));
						row += `<clipPath id="act-top-f"><rect x="${barX}" y="${by}" width="${fw.toFixed(1)}" height="${bh}" rx="6"/></clipPath>`;
						row += `<g clip-path="url(#act-top-f)"><rect x="${barX}" y="${by}" width="${sheenW}" height="${bh}" fill="url(#gp-sheen-grad)" opacity="0"${ambientAttrs('sheen', 2.0, `--gp-sheen-to:${Math.round(fw + 24)}px;--gp-sheen-op:${sheenOp}`)}/></g>`;
					}
				}
			}
			const commitsTxt = r.commits === null ? 'commits —' : `${countLabel(r.commits)} commits`;
			row += bandText(
				spec,
				'strong',
				commitsEnd,
				nameBaseline,
				r.commits === null ? T.faint : T.fg,
				commitsTxt,
				{
					anchor: 'end',
					tabular: true,
				},
			);
			row += bandText(
				spec,
				'label',
				prsEnd,
				nameBaseline,
				T.faint,
				r.prs === null ? 'PRs —' : `${countLabel(r.prs)} PRs`,
				{ anchor: 'end', weight: 500, tabular: true },
			);
			ry += 30;
		} else {
			// Mobile 2-line repo record: tight 4px intra-row gap (title ->
			// bar) vs 10px inter-row gap (bar -> next title) for clear
			// Gestalt grouping; PRs shares the exact right margin axis
			// with commits (`anchor="end"`).
			const rightEdge = spec.width - spec.margin;
			const commitsTxt = r.commits === null ? 'commits —' : `${countLabel(r.commits)} commits`;
			const nameX = isPrivate ? m + 16 : m;
			const nameW = rightEdge - nameX - flowWidth(commitsTxt, TT.label.size) - SPACE.s4;
			if (isPrivate) {
				row += iconGlyph('lock', m, iconCenterY(ry, TT.body.size), ICON.xs, T.muted);
			}
			row += bandText(
				spec,
				'body',
				nameX,
				ry,
				r.dim ? T.muted : T.fg,
				truncate(r.name, nameW, TT.body.size),
				{ weight: r.dim ? 500 : 600 },
			);
			row += bandText(
				spec,
				'label',
				rightEdge,
				ry,
				r.commits === null ? T.faint : T.fg,
				commitsTxt,
				{
					anchor: 'end',
					weight: 700,
					tabular: true,
				},
			);
			const barY = ry + 6;
			if (r.commits !== null) {
				const mw = 276;
				row += `<rect x="${m}" y="${barY}" width="${mw}" height="7" rx="3.5" fill="${T.track}"/>`;
				if (r.commits > 0) {
					const bw = mw * (r.commits / maxC);
					const fill = r.dim ? T.muted : skin.sem('accent');
					const op = r.dim ? '0.45' : (0.34 + 0.6 * (bw / mw)).toFixed(3);
					const fw = Math.max(2, bw);
					row += `<rect x="${m}" y="${barY}" width="${fw.toFixed(1)}" height="7" rx="3.5" fill="${fill}" opacity="${op}"${mAttr(motion, 'drawx', 0.12 + ri * 0.05 + 0.04)}/>`;
					if (motion && ri === 1 && !r.dim && fw >= 24) {
						const sheenOp = T.bg === '#ffffff' ? '0.38' : '0.26';
						const sheenW = Math.min(60, Math.max(28, Math.round(fw * 0.22)));
						row += `<clipPath id="act-top-f"><rect x="${m}" y="${barY}" width="${fw.toFixed(1)}" height="7" rx="3.5"/></clipPath>`;
						row += `<g clip-path="url(#act-top-f)"><rect x="${m}" y="${barY}" width="${sheenW}" height="7" fill="url(#gp-sheen-grad)" opacity="0"${ambientAttrs('sheen', 2.0, `--gp-sheen-to:${Math.round(fw + 24)}px;--gp-sheen-op:${sheenOp}`)}/></g>`;
					}
				}
			}
			row += bandText(
				spec,
				'caption',
				rightEdge,
				ry + 16,
				T.faint,
				r.prs === null ? 'PRs —' : `${countLabel(r.prs)} PRs`,
				{ anchor: 'end', weight: 500, tabular: true },
			);
			ry += 32;
		}
		s += a ? motionGroup(a, row) : row;
	}

	let bottom = ry;
	if (model.repoCount > 0) {
		const totalY = ry + (mobile ? 8 : 14);
		const totalTxt = `Total — ${countLabel(model.totalCommits)} commits · ${countLabel(model.totalPrs)} PRs · ${model.repoCount} active repos`;
		s += bandText(spec, mobile ? 'label' : 'strong', m, totalY, T.fg, totalTxt, {
			weight: mobile ? 700 : undefined,
			tabular: true,
			anim: motion ? { role: 'fade', delay: 0.48 } : undefined,
		});
		if (!mobile) {
			s += bandText(
				spec,
				'caption',
				spec.width - spec.margin,
				totalY,
				T.faint,
				`bar = commits · max ${countLabel(maxC)}`,
				{
					anchor: 'end',
					tabular: true,
					anim: motion ? { role: 'fade', delay: 0.5 } : undefined,
				},
			);
			bottom = totalY + 8;
		} else {
			// Left-aligned directly under Total so the repo-chart scale
			// note never stacks on top of LAST 72 HOURS's right-aligned
			// bucket caption.
			const scaleY = totalY + 15;
			s += bandText(
				spec,
				'caption',
				m,
				scaleY,
				T.faint,
				`bar = commits · max ${countLabel(maxC)}`,
				{
					tabular: true,
					anim: motion ? { role: 'fade', delay: 0.5 } : undefined,
				},
			);
			bottom = scaleY + 4;
		}
	}
	return { svg: s, bottom: snap(spec, bottom) };
}

function sourceWarn(model: Band2Model): string {
	const bad = model.sourceStatus
		? [model.sourceStatus.public, model.sourceStatus.private].filter((v) => v !== 'ok')
		: [];
	return bad.length > 0 ? ' · partial data' : '';
}

/** Head meta for the activity surface — window + observation. On
 * mobile a degraded source replaces the timestamp with 'partial
 * data' (the full stamp would overflow into the title). */
export function activityHeadMeta(model: Band2Model, mobile: boolean): string {
	const warn = sourceWarn(model);
	if (mobile) {
		return warn !== ''
			? `30d${warn}`
			: `30d · ${observedJst(model.observedAt).replace(' · ', ' ')}`;
	}
	return `last ${model.windowDays} days · observed ${observedJst(model.observedAt)}${warn}`;
}

/** Pulse header caption — bucket scale + peak bucket size, anchored
 * directly above the LAST 72 HOURS histogram it describes (§29.15). */
function pulseScaleHeader(model: Band2Model): string {
	const buckets = pulseBuckets(model);
	const peak = Math.max(0, ...buckets);
	return `per 3h bucket${peak > 0 ? ` · peak ${peak}` : ''}`;
}

/** RECENT EVENTS header caption — total event count in the 72h
 * window, anchored directly above the event ledger it summarizes. */
function eventsHeader(model: Band2Model): string {
	return `${model.feed72.length} events in 72h`;
}

/**
 * Activity section body — GITHUB ACTIVITY surface head, repo output
 * records, Total row, then LAST 72 HOURS beside RECENT EVENTS as
 * peer modules (desktop) or stacked full-width modules (mobile),
 * each carrying its own correctly attributed right caption.
 */
function activityBody(
	spec: CanvasSpec,
	model: Band2Model,
	T: Theme,
	skin: Skin,
	y0: number,
	opts: { sectioned?: boolean; motion?: boolean; embedded?: boolean },
): { svg: string; bottom: number } {
	if (!model.snapshotAvailable) {
		return unavailableBand(spec, T, 'Activity unavailable', opts.embedded ? y0 : 0);
	}
	const ctx = gaugeCtx(spec, T, skin, opts.motion === true);
	const { motion } = ctx;
	const m = spec.margin;
	const right = spec.width - spec.margin;
	const mobile = spec.mobile;
	const sectioned = opts.sectioned === true;
	let s = '';

	let headY = y0;
	if (!sectioned) {
		headY = snap(spec, y0 + (mobile ? 8 : 14));
		s += bandText(spec, 'surface', m, headY, T.fg, 'GITHUB ACTIVITY', {
			anim: motion ? { role: 'rise', delay: 0.04 } : undefined,
		});
		s += bandText(spec, 'caption', right, headY, T.faint, activityHeadMeta(model, mobile), {
			anchor: 'end',
			tabular: true,
			anim: motion ? { role: 'fade', delay: 0.08 } : undefined,
		});
	}

	const firstRy = sectioned
		? snap(spec, y0 + (mobile ? 12 : 16))
		: snap(spec, headY + (mobile ? 18 : 26));
	const table = repoRowsBody(ctx, firstRy, model);
	s += table.svg;

	if (!mobile) {
		const py = snap(spec, table.bottom + SPACE.s6);
		const pulseW = 360;
		const eventsX = m + 406; // 430
		const eventsW = right - eventsX; // 346
		// Each module header carries its OWN right-edge caption (§29.15)
		s += gaugeLabel(spec, m, py, 'LAST 72 HOURS', T, {
			anim: motion ? { role: 'rise', delay: 0.56 } : undefined,
		});
		s += bandText(spec, 'caption', m + pulseW, py, T.faint, pulseScaleHeader(model), {
			anchor: 'end',
			tabular: true,
			anim: motion ? { role: 'fade', delay: 0.58 } : undefined,
		});
		s += gaugeLabel(spec, eventsX, py, 'RECENT EVENTS', T, {
			anim: motion ? { role: 'rise', delay: 0.6 } : undefined,
		});
		s += bandText(spec, 'caption', right, py, T.faint, eventsHeader(model), {
			anchor: 'end',
			tabular: true,
			anim: motion ? { role: 'fade', delay: 0.62 } : undefined,
		});
		const plotY = snap(spec, py + 16);
		const pulse = pulseStrip(ctx, m, plotY, pulseW, model);
		const events = eventsLedger(ctx, eventsX, py, eventsW, model);
		s += pulse.svg + events.svg;
		return { svg: s, bottom: snap(spec, Math.max(pulse.bottom, events.bottom) + SPACE.s1) };
	}

	// mobile re-grid — hairline cleanly separates repo table from
	// LAST 72 HOURS, matching the hairline before RECENT EVENTS.
	const pulseRuleY = snap(spec, table.bottom + 6);
	s += hairline(m, pulseRuleY, right, pulseRuleY, T, {
		opacity: 0.7,
		anim: motion ? { role: 'fade', delay: 0.54 } : undefined,
	});
	const py = snap(spec, pulseRuleY + 16);
	s += gaugeLabel(spec, m, py, 'LAST 72 HOURS', T, {
		anim: motion ? { role: 'rise', delay: 0.56 } : undefined,
	});
	s += bandText(spec, 'caption', right, py, T.faint, pulseScaleHeader(model), {
		anchor: 'end',
		tabular: true,
		anim: motion ? { role: 'fade', delay: 0.58 } : undefined,
	});
	const pulse = pulseStrip(ctx, m, snap(spec, py + 10), contentWidth(spec), model);
	s += pulse.svg;
	// Clear separation: rule sits 6px below pulse.bottom ('72h ago'
	// descender), RECENT EVENTS baseline sits 16px below rule (~7px
	// above cap-height) — zero hairline interference (§29.15).
	const ruleY = snap(spec, pulse.bottom + 6);
	const ey = snap(spec, ruleY + 16);
	s += hairline(m, ruleY, right, ruleY, T, {
		opacity: 0.7,
		anim: motion ? { role: 'fade', delay: 0.6 } : undefined,
	});
	s += gaugeLabel(spec, m, ey, 'RECENT EVENTS', T, {
		anim: motion ? { role: 'rise', delay: 0.62 } : undefined,
	});
	s += bandText(spec, 'caption', right, ey, T.faint, eventsHeader(model), {
		anchor: 'end',
		tabular: true,
		anim: motion ? { role: 'fade', delay: 0.64 } : undefined,
	});
	const events = eventsLedger(ctx, m, ey, contentWidth(spec), model);
	s += events.svg;
	return { svg: s, bottom: snap(spec, events.bottom + SPACE.s1) };
}

/** Activity section — dispatches on the model's canvas. */
export function drawActivitySection(
	model: Band2Model,
	y0: number,
	opts: { sectioned?: boolean; motion?: boolean } = {},
): { svg: string; bottom: number } {
	const spec = canvasSpec(model.mobile);
	const skin = skinFor(model.theme);
	return activityBody(spec, model, skin.T, skin, y0, { ...opts, embedded: true });
}

export function renderBand2Svg(model: Band2Model, opts: { grid?: boolean } = {}): string {
	const spec = canvasSpec(model.mobile);
	const skin = skinFor(model.theme);
	const { T } = skin;
	const y0 = model.mobile ? 12 : SPACE.s4;
	const sec = activityBody(spec, model, T, skin, y0, { motion: true });
	const H = snap(spec, sec.bottom + SPACE.s2) + (opts.grid && model.mobile ? 28 : 0);
	let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${spec.width}" height="${H}" viewBox="0 0 ${spec.width} ${H}" font-family="${FONT}"${renderContractAttr()}>`;
	svg += ENTRANCE_STYLE;
	svg += SHEEN_GRADIENT_DEF;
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
	const presenceStatus: BandPresenceStatus = presenceOk
		? (dp.status ??
			(dp.statusLabel === 'Online'
				? 'online'
				: dp.statusLabel === 'Idle'
					? 'idle'
					: dp.statusLabel === 'Do Not Disturb'
						? 'dnd'
						: dp.statusLabel === 'Offline'
							? 'offline'
							: 'unknown'))
		: dp.state;
	const presenceActivities = presenceOk ? (dp.activities ?? (dp.detail ? [dp.detail] : [])) : [];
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
		presenceStatus,
		presenceActivities,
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

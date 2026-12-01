/**
 * GitHub profile "bands" — proposal L 「GAUGE」 instrument-panel
 * composition (Issue #1393 round 2, visual doc §29.11 C1–C12;
 * approved mock `docs/verification/github-profile/v29-proposals/l/`).
 *
 * The README's dynamic sections are standalone SVG surfaces, each a
 * measuring instrument rather than a text flow:
 *
 *   `identity`    — avatar seal + handle + tagline + GitHub sync
 *                   stamp on the left; on desktop the Discord
 *                   presence is a RIGHT-SIDE auxiliary module on a
 *                   quiet panel inside the masthead band (§26.2 /
 *                   C3), on mobile an open-row flow under the
 *                   profile text.
 *   `vitals`      — two hero instruments: CURRENT STREAK (flame
 *                   glyph + hero numeral + 'days' + context +
 *                   365-day meter) and CONTRIBUTIONS (hero +
 *                   'all time' + last-year share meter + rank
 *                   ring whose arc sweeps the percentile), then a
 *                   hairline detail strip of bound number+unit
 *                   stats and the participated-scope muted line.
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

import { GitHubActivitySnapshotBody } from '../activity/schema';
import { escapeXml, truncate } from './card';
import {
	type CanvasSpec,
	SPACE,
	type TypeName,
	canvasSpec,
	contentWidth,
	gridOverlay,
	gridRight,
	gridX,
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
		} else if (/[0-9]/.test(ch)) {
			// digits now render in the mono data face (§29.13 R1) —
			// estimate at the mono advance so fit decisions stay
			// conservative
			width += fontSize * 0.6;
		} else {
			width += fontSize * 0.52;
		}
	}
	return width;
}

/** Flow-aware fit for single-line captions — prefers a word
 * boundary so an over-long phrase degrades to '…', never a
 * mid-word slice. */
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

/** Greedy word wrap into at most `widths.length` rows; each row is
 * capped by the matching width. The last row degrades to an
 * ellipsis via `fitFlow` when it overflows. */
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
		const words = rest.split(' ');
		let line = '';
		let used = 0;
		for (const word of words) {
			const cand = line ? `${line} ${word}` : word;
			if (line === '' || flowWidth(`${cand}…`, fontSize) <= w) {
				line = cand;
				used += 1;
			} else {
				break;
			}
		}
		if (used === 0) {
			out.push(fitFlow(rest, w, fontSize));
			return out;
		}
		const taken = words.slice(0, used).join(' ');
		rest = words.slice(used).join(' ');
		if (last || rest === '') {
			out.push(last && rest !== '' ? fitFlow(taken, w, fontSize) : taken);
			return out;
		}
		out.push(taken);
	}
	return out;
}

// ---- shared render helpers ----

/**
 * Data-face run splitter (§29.13 R1, contract in `design.ts` TYPE):
 * a maximal token that STARTS with a digit and contains only
 * word/punctuation characters is a measured value and renders in
 * the mono face; everything else stays in the role's family. The
 * preceding-character rule keeps identifiers whole — '2026' inside
 * 'my-web-2026' is preceded by '-' and stays sans, while '18,970'
 * or '47.2%' after a space or '(' becomes a mono run. Returns null
 * when the string carries no measured run (the common case), so
 * plain prose pays nothing.
 */
const DATA_TOKEN = /[0-9][0-9A-Za-z.,:%+×\-–—'’]*/g;
const IDENT_PREV = /[A-Za-z0-9-]/;

function dataRuns(text: string): readonly { t: string; data: boolean }[] | null {
	const spans: [number, number][] = [];
	for (const m of text.matchAll(DATA_TOKEN)) {
		const prev = m.index > 0 ? text[m.index - 1] : '';
		if (!IDENT_PREV.test(prev)) spans.push([m.index, m.index + m[0].length]);
	}
	if (spans.length === 0) return null;
	const runs: { t: string; data: boolean }[] = [];
	let pos = 0;
	for (const [a, b] of spans) {
		if (a > pos) runs.push({ t: text.slice(pos, a), data: false });
		runs.push({ t: text.slice(a, b), data: true });
		pos = b;
	}
	if (pos < text.length) runs.push({ t: text.slice(pos), data: false });
	return runs;
}

/**
 * The only way this module draws type: a TYPE role from the shared
 * contract (`design.ts`) plus position/fill/anchor. Renderers never
 * pass a raw font-size — the legibility floor is enforced here.
 * Measured runs inside prose render mono via `dataRuns` (§29.13 R1);
 * a role already marked `mono` (or an explicit `mono` opt) renders
 * the whole string in the data face and skips the split.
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
	const monoAll = opts.mono === true || r.mono === true;
	const fam = monoAll ? MONO : FONT;
	const attrs = `x="${x}" y="${y}" text-anchor="${opts.anchor ?? 'start'}" font-family="${fam}" font-size="${r.size}" font-weight="${opts.weight ?? r.weight}" fill="${fill}" letter-spacing="${opts.ls ?? r.track}"${opts.anim ? motionAttrs(opts.anim) : ''}`;
	if (!monoAll) {
		const runs = dataRuns(content);
		if (runs) {
			// tspans without x/y stay inside the parent's text chunk,
			// so text-anchor still positions the whole run as one
			const inner = runs
				.map((run) =>
					run.data
						? `<tspan font-family="${MONO}">${esc(run.t)}</tspan>`
						: `<tspan>${esc(run.t)}</tspan>`,
				)
				.join('');
			return `<text ${attrs}>${inner}</text>`;
		}
	}
	return `<text ${attrs}>${esc(content)}</text>`;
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
		readonly ls?: number;
		readonly anim?: MotionAnim;
	} = {},
): string {
	return bandText(spec, 'label', x, y, T.faint, label.toUpperCase(), {
		anchor: opts.anchor,
		ls: opts.ls ?? 1.2,
		weight: 700,
		anim: opts.anim,
	});
}

/** Proportional meter on a track — the GAUGE fill form. The track
 * is always drawn (an unmeasured value simply has no fill, never a
 * fake zero-length claim); the fill grows `drawx` on entrance. */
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
): string {
	const clipId = `gm${Math.round(x)}-${Math.round(y)}-${Math.round(w)}`;
	let s = `<clipPath id="${clipId}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}"/></clipPath>`;
	s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${T.track}"${mAttr(motion, 'fade', delay)}/>`;
	if (frac !== null && frac > 0) {
		const fw = Math.max(2, w * Math.min(1, frac));
		s += `<rect x="${x}" y="${y}" width="${fw.toFixed(1)}" height="${h}" rx="${h / 2}" fill="${fill}" clip-path="url(#${clipId})"${mAttr(motion, 'drawx', delay + 0.08)}/>`;
	}
	return s;
}

/** Radial rank gauge — track ring + arc whose sweep is the
 * percentile fraction itself (mock: `arc = percentile/100`). A
 * null frac draws the bare track so an unmeasured rank never fakes
 * a sweep. */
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
		s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${arcColor}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${CIRC.toFixed(1)}" stroke-dashoffset="${arcOff.toFixed(1)}" transform="rotate(-90 ${cx} ${cy})"${motion ? motionAttrs({ role: 'drawarc', delay: delay + 0.1 }, `--gp-arc-from:${CIRC.toFixed(1)};--gp-arc-to:${arcOff.toFixed(1)}`) : ''}/>`;
	}
	return s;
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

/** Avatar seal — the profile's protagonist mark: a thin ringed
 * CIRCLE with a panel disc under the portrait (proposal L). */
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

/** Discord brand chip — rounded square in the brand indigo with
 * the white Simple Icons mark (blurple is the module's identity
 * cue, C4/P4). */
const DISCORD_BRAND = '#5865f2';

function discordChip(x: number, y: number, s: number, anim?: MotionAnim): string {
	const pad = s * 0.12;
	const inner = s - pad * 2;
	return (
		`<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${(s * 0.27).toFixed(1)}" fill="${DISCORD_BRAND}"${anim ? motionAttrs(anim) : ''}/>` +
		`<svg x="${(x + pad).toFixed(1)}" y="${(y + pad).toFixed(1)}" width="${inner.toFixed(1)}" height="${inner.toFixed(1)}" viewBox="0 0 24 24">${DISCORD_LOGO.replace('/>', ' fill="#ffffff"/>')}</svg>`
	);
}

/** The one-line status phrase the Discord module prints — human
 * status words, never telemetry jargon. */
function discordStatusWord(model: Band1Model): string {
	if (model.presenceOk) return model.presenceLabel;
	return model.presenceLabel === 'Offline' ? 'offline' : 'unknown';
}

function discordStamp(model: Band1Model): string {
	return model.presenceObservedAt
		? `Discord synced ${observedJst(model.presenceObservedAt)}`
		: 'Discord never synced';
}

function githubStamp(model: Band1Model): string {
	return model.githubObservedAt
		? `GitHub data synced ${observedJst(model.githubObservedAt)}`
		: 'GitHub data never synced';
}

/** Discord status dot fill — brand status colors when measured,
 * neutral grey otherwise (never a guessed state). */
function discordDotFill(model: Band1Model, T: Theme): string {
	if (!model.presenceOk) return '#8b949e';
	return DISCORD_STATUS_COLOR[model.presenceLabel] ?? T.faint;
}

/** The Discord module's activity slot — ONE composition contract
 * on both canvases (§29.13 R2): a header row (brand chip + handle +
 * status dot/word) over a body row (activity lines in the text
 * column | sync stamp right). Unmeasured presence never prints a
 * bare '—' (§29.13 R6): it renders the labelled state — 'no current
 * activity' when the presence WAS observed and carried no detail,
 * 'activity not observed' when the snapshot itself is absent or
 * stale. A measured detail wraps into the two reserved rows and
 * overflows to an ellipsis — the reservation never reflows the
 * panel height (§26.2 / C12). */
function discordActivityLines(
	model: Band1Model,
	widths: readonly [number, number],
): readonly [string, string] {
	if (!model.presenceDetail) {
		return [model.presenceOk ? 'no current activity' : 'activity not observed', ''];
	}
	const lines = wrapFlow(model.presenceDetail, widths, 12);
	return [lines[0] ?? '', lines[1] ?? ''];
}

// ---- identity — proposal L 「GAUGE」 masthead (visual doc §29.11) ----

function identityBody(
	spec: CanvasSpec,
	y0: number,
	model: Band1Model,
	T: Theme,
	motion: boolean,
): { svg: string; bottom: number } {
	const TT = typeTable(spec);
	const m = spec.margin;
	const anim = (role: MotionAnim['role'], delay: number): MotionAnim | undefined =>
		motion ? { role, delay } : undefined;
	let s = '';

	if (!spec.mobile) {
		// ---- desktop: avatar seal + text column + Discord panel ----
		const cx = m + 24; // 48
		const cy = y0 + 46; // 70 — avatar and panel share band centre
		const tile = avatarSeal(cx, cy, 27, 26, model.avatarDataUri, T, 'b1iav');
		s += motion ? motionGroup({ role: 'pop', delay: 0 }, tile) : tile;
		const nx = cx + 48; // 96
		const nameY = cy - 8; // 62
		s += bandText(spec, 'hero', nx, nameY, T.fg, OWNER_NAME, {
			ls: -0.6,
			anim: anim('rise', 0.08),
		});
		s += bandText(spec, 'body', nx, nameY + 26, T.muted, OWNER_TAGLINE, {
			anim: anim('rise', 0.16),
		});
		s += bandText(spec, 'caption', nx, nameY + 56, T.faint, githubStamp(model), {
			anim: anim('rise', 0.24),
		});

		// Discord auxiliary module — quiet panel on cols 7–11,
		// vertically centred in the masthead band (§26.2 / C3).
		// Internal composition (§29.13 R2): ONE contract — a header
		// row (brand chip + handle + status dot/word on one baseline)
		// over a body row (activity lines in the handle's text column
		// | sync stamp pinned right). The text column starts at
		// nameX so chip and prose share one left edge discipline.
		const px = gridX(spec, 7); // 472
		const pw = gridRight(spec, 11, 1) - px; // 304
		const py = y0 - 2; // 22
		const ph = 96;
		const innerR = px + pw - 14; // 762
		let panel = `<rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="10" fill="${T.panel}" stroke="${T.line}"/>`;
		const chipS = 30;
		panel += discordChip(px + 16, py + 14, chipS, anim('pop', 0.3));
		const nameX = px + 58;
		const nameBase = py + 34; // 56
		panel += bandText(spec, 'strong', nameX, nameBase, T.fg, DISCORD_NAME, {
			anim: anim('rise', 0.34),
		});
		// status dot + word INLINE after the handle — the header row
		// is one composed line, not a name row plus a status row
		const statusX = nameX + flowWidth(DISCORD_NAME, TT.strong.size) + 12;
		const dotCx = statusX + 3;
		const dotCy = nameBase - TT.strong.size * 0.34;
		const dotAnim = anim('fade', 0.4);
		panel += `<circle cx="${dotCx.toFixed(1)}" cy="${dotCy.toFixed(1)}" r="3.5" fill="${discordDotFill(model, T)}"${dotAnim ? motionAttrs(dotAnim) : ''}/>`;
		panel += bandText(spec, 'label', statusX + 12, nameBase, T.muted, discordStatusWord(model), {
			weight: 400,
			anim: anim('fade', 0.42),
		});
		// body row — activity lines in the text column, sync stamp
		// pinned to the right edge on the second baseline
		const actX = nameX;
		const stampTxt = discordStamp(model);
		const stampW = flowWidth(stampTxt, TT.caption.size) + 10;
		const row1Y = py + 56; // 78
		const row2Y = py + 76; // 98
		const avail1 = innerR - 8 - actX;
		const avail2 = innerR - 8 - actX - stampW - 8;
		const [l1, l2] = discordActivityLines(model, [avail1, avail2]);
		if (l1 !== '') {
			panel += bandText(spec, 'label', actX, row1Y, T.faint, l1, {
				weight: 400,
				anim: anim('rise', 0.46),
			});
		}
		if (l2 !== '') {
			panel += bandText(spec, 'label', actX, row2Y, T.faint, l2, {
				weight: 400,
				anim: anim('rise', 0.5),
			});
		}
		panel += bandText(spec, 'caption', innerR, row2Y, T.faint, stampTxt, {
			anchor: 'end',
			anim: anim('fade', 0.54),
		});
		s += motion ? motionGroup({ role: 'settle', delay: 0.28 }, panel) : panel;
		return { svg: s, bottom: py + ph + 4 };
	}

	// ---- mobile: open-row flow under the profile text ----
	const cx = m + 24; // 40
	const cy = y0 + 18; // 42
	const tile = avatarSeal(cx, cy, 26, 25, model.avatarDataUri, T, 'b1iav');
	s += motion ? motionGroup({ role: 'pop', delay: 0 }, tile) : tile;
	const nx = m + 66; // 82 — the text column the Discord row joins
	const nameY = cy + 6; // 48
	s += bandText(spec, 'hero', nx, nameY, T.fg, OWNER_NAME, {
		anim: anim('rise', 0.08),
	});
	const availTag = spec.width - spec.margin - nx;
	const tagTxt =
		flowWidth(OWNER_TAGLINE, TT.label.size) <= availTag ? OWNER_TAGLINE : OWNER_TAGLINE_MOBILE;
	s += bandText(spec, 'label', nx, nameY + 19, T.muted, tagTxt, {
		weight: 400,
		anim: anim('rise', 0.16),
	});
	const syncY = nameY + 40; // 88
	s += bandText(spec, 'caption', nx, syncY, T.faint, githubStamp(model), {
		anim: anim('rise', 0.24),
	});
	// Discord open row — the SAME composition contract as the
	// desktop panel (§29.13 R2): header line (chip + handle +
	// status dot/word), then a body line (activity in the handle's
	// text column | sync stamp right). The 400px canvas drops the
	// 'Discord' prefix from the stamp — the brand chip already
	// identifies the module, and the reclaimed width keeps the
	// activity state readable.
	const chipS = 20;
	const chipY = syncY + 18; // 106
	const dBase = chipY + 14; // 120
	let d = discordChip(nx, chipY, chipS, anim('pop', 0.3));
	const dNameX = nx + chipS + SPACE.s2; // 110
	d += bandText(spec, 'label', dNameX, dBase, T.fg, DISCORD_NAME, {
		weight: 600,
		anim: anim('rise', 0.34),
	});
	const dotCx = dNameX + flowWidth(DISCORD_NAME, TT.label.size) + 9;
	const dotAnimM = anim('fade', 0.4);
	d += `<circle cx="${dotCx.toFixed(1)}" cy="${(dBase - TT.label.size * 0.34).toFixed(1)}" r="3.5" fill="${discordDotFill(model, T)}"${dotAnimM ? motionAttrs(dotAnimM) : ''}/>`;
	d += bandText(spec, 'label', dotCx + 9, dBase, T.muted, discordStatusWord(model), {
		weight: 400,
		anim: anim('fade', 0.42),
	});
	const actY = chipY + 40; // 146
	const stampTxt = model.presenceObservedAt
		? `synced ${observedJst(model.presenceObservedAt)}`
		: 'never synced';
	const stampW = flowWidth(stampTxt, TT.caption.size) + 10;
	const avail = spec.width - spec.margin - 8 - dNameX - stampW - 8;
	let actTxt: string;
	if (model.presenceDetail) {
		actTxt = fitFlow(model.presenceDetail, avail, TT.label.size);
	} else {
		// same labelled-state contract as the desktop panel: an
		// observed-but-empty presence says 'no current activity',
		// an absent/stale snapshot says 'activity not observed';
		// a narrow canvas degrades to an ellipsis, never a bare '—'
		const state = model.presenceOk ? 'no current activity' : 'activity not observed';
		const fitted = fitFlow(state, avail, TT.label.size);
		actTxt = fitted === '…' ? 'activity —' : fitted;
	}
	d += bandText(spec, 'label', dNameX, actY, T.faint, actTxt, {
		weight: 400,
		anim: anim('rise', 0.46),
	});
	d += bandText(spec, 'caption', spec.width - spec.margin, actY, T.faint, stampTxt, {
		anchor: 'end',
		anim: anim('fade', 0.5),
	});
	s += motion ? motionGroup({ role: 'settle', delay: 0.28 }, d) : d;
	return { svg: s, bottom: actY + 10 };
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
	const mast = identityBody(spec, y0, model, T, motion);
	if (!accountStats) return mast;
	let s = mast.svg;
	let y = mast.bottom + SPACE.s10;
	const vit = vitalsBody(spec, y, model.stats, T, skin, motion);
	s += vit.svg;
	y = vit.bottom + SPACE.s10;
	const langs = langsBody(spec, y, model.stats, T, motion, motion ? 0.9 : 0);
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
	let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${spec.width}" height="${H}" viewBox="0 0 ${spec.width} ${H}" font-family="${FONT}">`;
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

// ---- vitals — proposal L 「GAUGE」 instruments ----

/** The streak flame — a thematic mark for the streak instrument.
 * Path coords are relative to the module origin `(x, y0)`; desktop
 * and mobile carry their own silhouette from the approved mock. */
const FLAME_DESKTOP =
	'M10 16c2 6-5 8-5 14a5 5 0 0 0 10 0c0-4-2-6-3-8 1 3 3 4 3 4-1-5-2-8 0-12-1 3-3 4-5 2z';
const FLAME_MOBILE =
	'M6 22c2 6-5 8-5 14a5 5 0 0 0 10 0c0-4-2-6-3-8 1 3 3 4 3 4-1-5-2-8 0-12-1 3-3 4-5 2z';

function flameGlyph(spec: CanvasSpec, x: number, y0: number, fill: string): string {
	const d = spec.mobile ? FLAME_MOBILE : FLAME_DESKTOP;
	return `<g transform="translate(${x},${y0})"><path d="${d}" fill="${fill}" opacity="0.95"/></g>`;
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

/** Streak instrument — label + flame + hero numeral + 'days' +
 * context + 365-day meter. Offsets are relative to the shared
 * `y0` (the instruments' common top). */
function streakInstrument(ctx: GaugeCtx, x: number, y0: number, st: BandStats): string {
	const { spec, T, skin, anim } = ctx;
	const TT = typeTable(spec);
	const mobile = spec.mobile;
	let s = '';
	s += gaugeLabel(spec, x, y0 + (mobile ? 6 : 4), 'CURRENT STREAK', T, {
		anim: anim('fade', 0.05),
	});
	const numY = y0 + (mobile ? 58 : 68);
	const numX = x + (mobile ? 32 : 40);
	s += flameGlyph(spec, x, y0, skin.sem('orange'));
	const hv = heroValue(st.currentStreak);
	s += bandText(spec, 'heroNum', numX, numY, T.fg, hv, {
		ls: -2,
		anim: anim('pop', 0.16),
	});
	const unitX = numX + flowWidth(hv, TT.heroNum.size) * 1.1 + SPACE.s6;
	s += bandText(spec, 'unit', unitX, numY, T.muted, 'days', {
		anim: anim('fade', 0.3),
	});
	const ctxParts = [mobile ? 'consecutive days' : 'consecutive days with commits'];
	const started = streakStartShort(st.currentStreakStart);
	if (!mobile && started) ctxParts.push(`since ${started}`);
	s += bandText(spec, 'caption', x, y0 + (mobile ? 78 : 94), T.faint, ctxParts.join(' · '), {
		anim: anim('fade', 0.4),
	});
	const meterY = y0 + (mobile ? 88 : 108);
	const streak = st.currentStreak ?? null;
	const longest = st.longestStreak ?? null;
	// §29.13 R3: the meter's denominator must be defensible — the
	// streak is measured against the account's OWN longest streak
	// (progress toward the record), never an arbitrary '365-day
	// year'. A missing numerator or denominator draws the bare
	// track and the caption carries the labelled state instead.
	const frac =
		streak !== null && longest !== null && longest > 0 ? Math.min(1, streak / longest) : null;
	s += gaugeMeter(spec, x, meterY, 200, 6, frac, skin.sem('orange'), T, ctx.motion, 0.5);
	const meterCap =
		streak === null
			? 'streak unmeasured'
			: longest !== null && longest > 0
				? mobile
					? `of longest · ${longest.toLocaleString('en-US')}d`
					: `of longest streak · ${longest.toLocaleString('en-US')}d`
				: mobile
					? 'of longest —'
					: 'of longest streak —';
	s += bandText(spec, 'caption', x + 208, meterY + 5, T.faint, meterCap, {
		anim: anim('fade', 0.58),
	});
	return s;
}

/** Contributions instrument — hero + 'all time' + last-year share
 * meter. Desktop also carries the rank ring on the right. */
function contributionsInstrument(ctx: GaugeCtx, x: number, y0: number, st: BandStats): string {
	const { spec, T, skin, anim } = ctx;
	const TT = typeTable(spec);
	const mobile = spec.mobile;
	let s = '';
	// mobile offsets continue below the stacked streak instrument —
	// the §29.13 R4 input lines added a row, so the block packs
	// tighter to hold the C1 mobile budget (surface ≤ 328px)
	const base = mobile ? y0 + 56 : y0;
	s += gaugeLabel(spec, x, base + (mobile ? 58 : 4), 'CONTRIBUTIONS', T, {
		anim: anim('fade', 0.1),
	});
	const numY = base + (mobile ? 104 : 68);
	const hv = heroValue(st.totalContributions);
	s += bandText(spec, 'heroNum', x, numY, T.fg, hv, {
		ls: -2,
		anim: anim('pop', 0.22),
	});
	const unitX = x + flowWidth(hv, TT.heroNum.size) * 1.1 + SPACE.s6;
	s += bandText(spec, 'unit', unitX, numY, T.muted, 'all time', {
		anim: anim('fade', 0.34),
	});
	// desktop meter sits 2px higher so the share caption's baseline
	// aligns with the first rank-input line without grazing the bar
	const meterY = base + (mobile ? 114 : 90);
	const y1 = st.contributionsY1 ?? null;
	const shareFrac =
		y1 !== null && st.totalContributions !== null && st.totalContributions > 0
			? y1 / st.totalContributions
			: null;
	// §29.13 R3: this IS a true proportion (last-year window over the
	// all-time total), so the caption binds numerator + denominator +
	// unit explicitly — 'N last year · P% of all-time'. An
	// unmeasured numerator keeps the dash but stays labelled; an
	// unmeasurable share says 'share —' rather than implying 0%.
	const sharePct = shareFrac !== null ? (shareFrac * 100).toFixed(1) : null;
	const shareCap =
		y1 === null
			? mobile
				? '— last year'
				: '— in last year'
			: sharePct !== null
				? mobile
					? `${y1.toLocaleString('en-US')} last year · ${sharePct}% of all-time`
					: `${y1.toLocaleString('en-US')} in last year · ${sharePct}% of all-time`
				: mobile
					? `${y1.toLocaleString('en-US')} last year · share —`
					: `${y1.toLocaleString('en-US')} in last year · share —`;
	s += gaugeMeter(
		spec,
		x,
		meterY,
		mobile ? 240 : 232,
		6,
		shareFrac,
		skin.sem('accent'),
		T,
		ctx.motion,
		0.56,
	);
	// desktop: the caption shares its baseline with the first input
	// line (x-disjoint columns) so the stack stays inside the
	// instrument's bottom air before the detail rule
	s += bandText(spec, 'caption', x, meterY + 18, T.faint, shareCap, {
		anim: anim('fade', 0.64),
	});

	if (!mobile) {
		// rank instrument — right column of the contributions
		// instrument (§29.13 R4): the arc sweeps the percentile, the
		// level sits inside the ring, and the population + the
		// model's measured inputs are bound on the caption stack —
		// 'of all-time model inputs' names WHAT is compared, the
		// two enumeration lines name WHICH fields the weighted
		// score consumes (snapshot rank.inputs, contract §3.1).
		const rcx = spec.width - spec.margin - 40; // 736
		const rcy = y0 + 38; // 62
		const pct = st.rankPercentile ?? null;
		const frac = pct !== null ? Math.min(1, Math.max(0, pct / 100)) : null;
		s += rankRing(rcx, rcy, 26, 5, frac, skin.sem('purple'), T, ctx.motion, 0.6);
		s += bandText(spec, 'strong', rcx, rcy + 5, T.fg, st.rankLevel ?? '—', {
			anchor: 'middle',
			weight: 800,
			anim: anim('pop', 1.0),
		});
		s += bandText(
			spec,
			'label',
			rcx,
			rcy + 26 + 16,
			T.fg,
			pct !== null ? `${pct.toFixed(1)} percentile` : 'percentile —',
			{ anchor: 'middle', weight: 700, anim: anim('fade', 1.05) },
		);
		const right = spec.width - spec.margin;
		s += bandText(spec, 'caption', right, rcy + 56, T.faint, 'of all-time model inputs', {
			anchor: 'end',
			anim: anim('fade', 1.08),
		});
		// input enumeration — two balanced lines that stay inside
		// the caption column; 'inputs unmeasured' replaces them
		// honestly when the snapshot carried no rank inputs
		const inputs = st.rankInputs;
		if (inputs) {
			s += bandText(spec, 'caption', right, rcy + 70, T.faint, 'commits·PRs·issues', {
				anchor: 'end',
				anim: anim('fade', 1.1),
			});
			s += bandText(spec, 'caption', right, rcy + 86, T.faint, 'reviews·repos·stars·followers', {
				anchor: 'end',
				anim: anim('fade', 1.12),
			});
		} else {
			s += bandText(spec, 'caption', right, rcy + 70, T.faint, 'inputs unmeasured', {
				anchor: 'end',
				anim: anim('fade', 1.1),
			});
		}
	}
	return s;
}

/** VITALS body — proposal L composition: two hero instruments,
 * the rank ring, then the hairline detail strip (bound
 * number+unit stats + the scope muted line).
 * `y0` is the shared instrument top (SPACE.s6 desktop /
 * SPACE.s4 mobile for the standalone surface). */
function vitalsBody(
	spec: CanvasSpec,
	y0: number,
	st: BandStats,
	T: Theme,
	skin: Skin,
	motion: boolean,
): { svg: string; bottom: number } {
	const ctx = gaugeCtx(spec, T, skin, motion);
	const TT = typeTable(spec);
	const m = spec.margin;
	let s = '';

	if (!spec.mobile) {
		s += streakInstrument(ctx, m, y0, st);
		s += contributionsInstrument(ctx, gridX(spec, 6), y0, st);

		// detail strip — hairline + three bound number+unit stat
		// cells on a 172px pitch (§29.13 R5 tightened it from 200 so
		// the merged stars clause can carry BOTH figures), then the
		// participated scope as ONE muted phrase on the label row
		// (Issue #1264: never a second metric lane). The merged
		// clause keeps owned and participated stars bound to their
		// scopes in a single phrase even when `fitFlow` has to
		// ellipsise the tail.
		const ruleY = y0 + 128; // 152
		const right = spec.width - spec.margin;
		const cells: { v: number | null; unit: string; color: string }[] = [
			{ v: st.totalCommits, unit: 'commits', color: skin.sem('accent') },
			{ v: st.totalPRs, unit: 'PRs', color: skin.sem('purple') },
			{ v: st.totalIssues, unit: 'issues', color: skin.sem('green') },
		];
		s += `<line x1="${m}" y1="${ruleY}" x2="${right}" y2="${ruleY}" stroke="${T.line}" opacity="0.7"${mAttr(motion, 'fade', 0.5)}/>`;
		cells.forEach((c, i) => {
			const x = m + i * 172;
			const d = 0.56 + i * 0.05;
			s += `<circle cx="${(x + 4).toFixed(1)}" cy="${(ruleY + 10).toFixed(1)}" r="3.5" fill="${c.color}"${mAttr(motion, 'pop', d)}/>`;
			s += bandText(
				spec,
				'detail',
				x + 14,
				ruleY + 16,
				c.v === null || c.v === undefined ? T.faint : T.fg,
				heroValue(c.v),
				{ anim: ctx.anim('pop', d) },
			);
			s += bandText(spec, 'caption', x + 14, ruleY + 34, T.faint, c.unit, {
				weight: 500,
				anim: ctx.anim('fade', d + 0.04),
			});
		});
		// stars scope muted phrase — measured parts only, never a
		// zero; reservation keeps it clear of the last cell. §29.13
		// R5: the desktop strip now binds BOTH star figures —
		// 'N stars owned' (own repos) · 'M across K contributed
		// repos' (participated scope) — the second 'stars' is
		// elided because the owned clause already carries the unit
		// (same convention as the mobile footnote).
		const partRepos = st.participatedRepos ?? null;
		const partStars = st.participatedStars ?? null;
		const totalStars = st.totalStars ?? null;
		const phraseParts: string[] = [];
		if (totalStars !== null) {
			phraseParts.push(`${totalStars.toLocaleString('en-US')} stars owned`);
		}
		if (partRepos !== null && partStars !== null) {
			phraseParts.push(
				`${partStars.toLocaleString('en-US')} across ${partRepos.toLocaleString('en-US')} contributed repos`,
			);
		} else {
			if (partRepos !== null) {
				phraseParts.push(`${partRepos.toLocaleString('en-US')} contributed repos`);
			}
			if (partStars !== null) {
				phraseParts.push(`${partStars.toLocaleString('en-US')} stars across contributed repos`);
			}
		}
		if (phraseParts.length > 0) {
			const last = cells[cells.length - 1];
			const lastX = m + (cells.length - 1) * 172;
			const lastW = Math.max(
				flowWidth(heroValue(last.v), TT.detail.size),
				flowWidth(last.unit, TT.caption.size),
			);
			const avail = right - (lastX + 14 + lastW) - SPACE.s2;
			const phrase = phraseParts.join(' · ');
			const txt =
				flowWidth(phrase, TT.caption.size) <= avail
					? phrase
					: fitFlow(phrase, avail, TT.caption.size);
			s += bandText(spec, 'caption', right, ruleY + 34, T.faint, txt, {
				anchor: 'end',
				weight: 500,
				anim: ctx.anim('fade', 0.85),
			});
		}
		return { svg: s, bottom: ruleY + 36 };
	}

	// ---- mobile: stacked instruments + rank row + stats line ----
	s += streakInstrument(ctx, m, y0, st);
	s += contributionsInstrument(ctx, m, y0, st);

	// rank row — hairline + compact ring + bound context stack
	// (§29.13 R4): percentile, population, then the model's measured
	// inputs on two caption lines, same contract as desktop
	const ruleY = y0 + 198; // 214
	const rcx = m + 22; // 38
	const rcy = ruleY + 32; // 246
	const pct = st.rankPercentile ?? null;
	const frac = pct !== null ? Math.min(1, Math.max(0, pct / 100)) : null;
	s += `<line x1="${m}" y1="${ruleY}" x2="${spec.width - spec.margin}" y2="${ruleY}" stroke="${T.line}" opacity="0.7"${mAttr(motion, 'fade', 0.5)}/>`;
	s += rankRing(rcx, rcy, 18, 4, frac, skin.sem('purple'), T, motion, 0.6);
	s += bandText(spec, 'label', rcx, rcy + 4, T.fg, st.rankLevel ?? '—', {
		anchor: 'middle',
		weight: 800,
		anim: ctx.anim('pop', 1.0),
	});
	const rankX = rcx + 30; // 68
	const lvl = st.rankLevel ?? null;
	// the ring already carries the level glyph — the text line binds
	// only the percentile so 'B+' is never printed twice; an
	// unmeasured rank says 'rank —', never a bare dash (R6)
	const l1 =
		pct !== null ? `${pct.toFixed(1)} percentile` : lvl !== null ? `rank ${lvl}` : 'rank —';
	s += bandText(spec, 'label', rankX, rcy - 4, T.fg, l1, {
		weight: 700,
		anim: ctx.anim('fade', 1.02),
	});
	s += bandText(spec, 'caption', rankX, rcy + 12, T.faint, 'of all-time model inputs', {
		anim: ctx.anim('fade', 1.06),
	});
	if (st.rankInputs) {
		s += bandText(spec, 'caption', rankX, rcy + 26, T.faint, 'commits·PRs·issues', {
			anim: ctx.anim('fade', 1.08),
		});
		s += bandText(spec, 'caption', rankX, rcy + 40, T.faint, 'reviews·repos·stars·followers', {
			anim: ctx.anim('fade', 1.1),
		});
	} else {
		s += bandText(spec, 'caption', rankX, rcy + 26, T.faint, 'inputs unmeasured', {
			anim: ctx.anim('fade', 1.08),
		});
	}

	// stats line — bound number+unit phrases in one strong row
	const statsY = rcy + 52; // 298
	const parts = [
		`${heroValue(st.totalCommits)} commits`,
		`${heroValue(st.totalPRs)} PRs`,
		`${heroValue(st.totalIssues)} issues`,
		`${heroValue(st.participatedRepos)} repos`,
	];
	s += bandText(spec, 'label', m, statsY, T.fg, parts.join(' · '), {
		weight: 600,
		anim: ctx.anim('rise', 0.7),
	});

	// owned + participated stars footnote — measured parts only,
	// owned first (the mobile mock's order)
	const footParts: string[] = [];
	const totalStars = st.totalStars ?? null;
	const partStars = st.participatedStars ?? null;
	const partRepos = st.participatedRepos ?? null;
	if (totalStars !== null) footParts.push(`${totalStars.toLocaleString('en-US')} stars owned`);
	if (partStars !== null) {
		footParts.push(`${partStars.toLocaleString('en-US')} across contributed repos`);
	} else if (partRepos !== null) {
		footParts.push(`${partRepos.toLocaleString('en-US')} contributed repos`);
	}
	let bottom = statsY + 8;
	if (footParts.length > 0) {
		const footY = statsY + 18; // 314
		s += bandText(spec, 'caption', m, footY, T.faint, footParts.join(' · '), {
			anim: ctx.anim('fade', 0.9),
		});
		bottom = footY + 4;
	}
	return { svg: s, bottom: snap(spec, bottom) };
}

export function renderVitalsSvg(model: StatsSurfaceModel, opts: { grid?: boolean } = {}): string {
	const spec = canvasSpec(model.mobile);
	const skin = skinFor(model.theme);
	const body = vitalsBody(spec, spec.mobile ? SPACE.s4 : SPACE.s6, model.stats, skin.T, skin, true);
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
		const a = motion ? { role: 'rise' as const, delay: delay + 0.3 + i * 0.05 } : undefined;
		s += `<circle cx="${(lx + 3).toFixed(1)}" cy="${(ly - TT.label.size * 0.32).toFixed(1)}" r="3.5" fill="${r.swatch}"${r.name === 'Other' ? ' opacity="0.55"' : ''}${a ? motionAttrs(a) : ''}/>`;
		s += bandText(spec, 'label', lx + 12, ly, T.muted, txt, { anim: a });
		lx += itemW;
	});
	// glyph bottom, not the line box — the footer baseline may sit
	// inside the row's leading without touching the letters
	return { svg: s, bottom: snap(spec, ly + 6) };
}

/** Mobile legend — items flow left-to-right but wrap after two
 * items per row (the approved re-grid keeps every scope's legend
 * inside two baselines). */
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
	let s = '';
	let ly = y;
	for (let start = 0; start < rows.length; start += 2) {
		const chunk = rows.slice(start, start + 2);
		let lx = x;
		chunk.forEach((r, j) => {
			const i = start + j;
			const txt = `${r.name} ${r.pct.toFixed(1)}%`;
			const itemW = 11 + flowWidth(txt, TT.label.size) + 14;
			if (lx > x && lx + itemW > x + maxW) {
				lx = x;
				ly = snap(spec, ly + 16);
			}
			const a = motion ? { role: 'rise' as const, delay: delay + 0.3 + i * 0.05 } : undefined;
			s += `<circle cx="${(lx + 3).toFixed(1)}" cy="${(ly - TT.label.size * 0.32).toFixed(1)}" r="3" fill="${r.swatch}"${r.name === 'Other' ? ' opacity="0.55"' : ''}${a ? motionAttrs(a) : ''}/>`;
			s += bandText(spec, 'label', lx + 11, ly, T.muted, txt, { anim: a });
			lx += itemW;
		});
		ly = snap(spec, ly + 16);
	}
	return { svg: s, bottom: ly };
}

/** TOP LANGUAGES body — proposal L: each measured scope is one
 * band — scope label, thick segmented hue bar on a track,
 * dot+name+share legend row — stacked ALL → OWNED → PARTICIPATED.
 * The 400px re-grid puts the label above a full-width bar and wraps
 * the legend two items per row. An unmeasured scope renders
 * nothing rather than a fake zero. */
function langsBody(
	spec: CanvasSpec,
	y0: number,
	stats: BandStats,
	T: Theme,
	motion: boolean,
	delay: number,
): { svg: string; bottom: number } {
	const TT = typeTable(spec);
	const m = spec.margin;
	const scopes: { label: string; langs: readonly BandLang[] }[] = [];
	const comb = stats.combinedLangs;
	const owned = stats.topLangs;
	const part = stats.participatedLangs;
	if (comb && comb.length > 0 && owned && owned.length > 0 && part && part.length > 0) {
		scopes.push({ label: 'ALL REPOS', langs: comb });
	}
	if (owned && owned.length > 0) scopes.push({ label: 'OWNED', langs: owned });
	if (part && part.length > 0) scopes.push({ label: 'PARTICIPATED', langs: part });

	if (scopes.length === 0) {
		return {
			svg: bandText(spec, 'body', m, snap(spec, y0 + 20), T.faint, 'language data unavailable', {
				anim: motion ? { role: 'fade', delay } : undefined,
			}),
			bottom: snap(spec, y0 + 36),
		};
	}

	const FOOTER = 'share of repository language bytes';
	let s = '';

	if (!spec.mobile) {
		// scope label column (x24) + bar column (x196 w580, the
		// approved mock geometry) + legend per scope on a 44px
		// pitch; the footer caption sits at the mock's y150 and
		// only drops lower if a legend ever wraps to a second row
		const bx = m + 172; // 196
		const bw = spec.width - spec.margin - bx; // 580
		let lastLegendBottom = y0;
		scopes.forEach((sc, i) => {
			const rows = langMixRows(sc.langs);
			const mb = delay + i * 0.15;
			const barY = y0 + 2 + i * 44;
			s += gaugeLabel(spec, m, barY + 9, sc.label, T, {
				ls: 1.1,
				anim: motion ? { role: 'rise', delay: mb - 0.05 } : undefined,
			});
			s += langScopeBar(spec, bx, barY, bw, 12, rows, T, motion, mb);
			const leg = langLegend(spec, bx, barY + 27, bw, rows, T, motion, mb);
			s += leg.svg;
			lastLegendBottom = Math.max(lastLegendBottom, leg.bottom);
		});
		const footY = Math.max(y0 + 126, lastLegendBottom + 2); // 150
		s += bandText(spec, 'caption', m, footY, T.faint, FOOTER, {
			anim: motion ? { role: 'fade', delay: delay + 0.9 } : undefined,
		});
		return { svg: s, bottom: snap(spec, footY + 2) };
	}

	// mobile re-grid — label above a full-width bar, legend wraps
	// two items per row so nothing clips the right margin
	const barH = 10;
	let lastLegendBottom = y0;
	scopes.forEach((sc, i) => {
		const rows = langMixRows(sc.langs);
		const mb = delay + i * 0.18;
		const labelY = y0 + 10 + i * 70;
		const barY = labelY + 6;
		s += gaugeLabel(spec, m, labelY, sc.label, T, {
			ls: 1.0,
			anim: motion ? { role: 'rise', delay: mb - 0.05 } : undefined,
		});
		const bw = contentWidth(spec);
		s += langScopeBar(spec, m, barY, bw, barH, rows, T, motion, mb);
		const leg = langLegendMobile(spec, m, barY + barH + 18, bw, rows, T, motion, mb);
		s += leg.svg;
		lastLegendBottom = Math.max(lastLegendBottom, leg.bottom);
	});
	const footY = lastLegendBottom + 8; // mock footer baseline 240
	s += bandText(spec, 'caption', m, footY, T.faint, FOOTER, {
		anim: motion ? { role: 'fade', delay: delay + 0.9 } : undefined,
	});
	return { svg: s, bottom: snap(spec, footY + 4) };
}

/** TOP LANGUAGES — repo language composition (bytes) per scope.
 * Never the owner's personal change volume — the scope labels and
 * the footer caption keep that meaning explicit (contract §3.2). */
export function renderTopLangsSvg(model: StatsSurfaceModel, opts: { grid?: boolean } = {}): string {
	const spec = canvasSpec(model.mobile);
	const skin = skinFor(model.theme);
	const body = langsBody(spec, spec.mobile ? SPACE.s4 : SPACE.s6, model.stats, skin.T, true, 0.05);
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
 * carries an orange dot (the header caption names the count). */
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
	const maxH = mobile ? 40 : 52;
	const baseY = snap(spec, plotY + (mobile ? 36 : 46));
	const pitch = w / 24;
	let s = '';
	buckets.forEach((c, i) => {
		const bx = x + i * pitch + (mobile ? 0.5 : 1);
		const bw = pitch - (mobile ? 1 : 2);
		if (c === 0) {
			s += `<rect x="${bx.toFixed(1)}" y="${(baseY - 2).toFixed(1)}" width="${bw.toFixed(1)}" height="2" rx="1" fill="${T.faint}" opacity="0.5"${mAttr(motion, 'fade', 0.7 + i * 0.004)}/>`;
			return;
		}
		const h = maxH * (c / peak);
		const op = (0.18 + 0.62 * (c / peak)).toFixed(3);
		s += `<rect x="${bx.toFixed(1)}" y="${(baseY - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="1.5" fill="${skin.sem('accent')}" opacity="${op}"${mAttr(motion, 'drawy', 0.7 + Math.min(0.2, i * 0.008))}/>`;
	});
	s += `<line x1="${x}" y1="${baseY}" x2="${x + w}" y2="${baseY}" stroke="${T.faint}"${mAttr(motion, 'fade', 0.66)}/>`;
	if (peak > 0) {
		const pi = buckets.indexOf(peak);
		const px = x + pi * pitch + pitch / 2;
		s += `<circle cx="${px.toFixed(1)}" cy="${(baseY - maxH - 5).toFixed(1)}" r="${mobile ? 2.5 : 3}" fill="${skin.sem('orange')}"${mAttr(motion, 'pop', 0.9)}/>`;
	}
	s += bandText(spec, 'caption', x, baseY + 16, T.faint, '72h ago', {
		anim: motion ? { role: 'fade', delay: 0.78 } : undefined,
	});
	s += bandText(spec, 'caption', x + w, baseY + 16, T.faint, 'now', {
		anchor: 'end',
		anim: motion ? { role: 'fade', delay: 0.78 } : undefined,
	});
	// mobile tail pad 10 (was 14) keeps the stacked re-grid inside
	// the C1 mobile ceiling — the caption baseline still clears
	// the baseline rule by a full grid step
	return { svg: s, bottom: snap(spec, baseY + (mobile ? 10 : 20)) };
}

/** RECENT EVENTS ledger — collapsed runs, verb + repo + absolute
 * stamp per row, '+N more in window' keeps the tail honest. */
function eventsLedger(
	ctx: GaugeCtx,
	x: number,
	headY: number,
	w: number,
	model: Band2Model,
): { svg: string; bottom: number } {
	const { spec, T, motion } = ctx;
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
	// mobile pitch 16 (was 18): the 13px ledger still keeps ~3px of
	// air between descender and next ascender, and the reclaimed
	// height pays for the module-separation rule the audit required
	const pitch = mobile ? 16 : 20;
	const firstBaseline = snap(spec, headY + (mobile ? 16 : 20));
	let s = '';
	shown.forEach((r, i) => {
		const ry = firstBaseline + i * pitch;
		const a = motion ? { role: 'rise' as const, delay: 0.8 + i * 0.06 } : undefined;
		const verb =
			r.count > 1
				? `${r.count} ${EVENT_NOUN[r.type] ?? EVENT_FALLBACK_NOUN}`
				: (EVENT_VERB[r.type] ?? EVENT_FALLBACK_VERB);
		const stampW = mobile ? 120 : 110;
		const repoX = x + (mobile ? 96 : 90);
		let row = bandText(spec, 'label', x, ry, T.fg, verb, { weight: 600 });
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
		});
		s += a ? motionGroup(a, row) : row;
	});
	const shownEvents = shown.reduce((a, r) => a + r.count, 0);
	const remaining = model.feed72.length - shownEvents;
	const lastBaseline = firstBaseline + (shown.length - 1) * pitch;
	// tail pad 6 on both canvases keeps the surface inside the C1
	// height ceiling — the tighter mobile ledger pitch above already
	// returned the audit's separation budget without growing it
	let bottom = lastBaseline + 6;
	if (remaining > 0) {
		const moreY = lastBaseline + pitch;
		s += bandText(spec, 'caption', x, moreY, T.muted, `+${remaining} more in window`, {
			anim: motion ? { role: 'fade', delay: 0.8 + shown.length * 0.06 } : undefined,
		});
		bottom = moreY + 6;
	}
	return { svg: s, bottom: snap(spec, bottom) };
}

/** Repo output records — name + proportional commit meter on a
 * track + bound '{n} commits' / '{n} PRs' phrases; aggregate rollups
 * render muted. Unmeasured counts render '—', never a fake zero.
 * `firstRy` is the first row's base y (mock: 56 desktop / 42
 * mobile). */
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
		const a = motion ? { role: 'rise' as const, delay: 0.15 + ri * 0.06 } : undefined;
		ri += 1;
		let row = '';
		if (!mobile) {
			const nameW = 186 - SPACE.s4;
			const barX = m + 186;
			const barW = 340;
			const prsEnd = m + 640;
			const commitsEnd = spec.width - spec.margin;
			const nameBaseline = ry + 5;
			row += bandText(
				spec,
				'body',
				m,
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
					row += `<rect x="${barX}" y="${by}" width="${Math.max(2, bw).toFixed(1)}" height="${bh}" rx="6" fill="${skin.sem('accent')}" opacity="${(0.15 + 0.62 * (bw / barW)).toFixed(3)}"${mAttr(motion, 'drawx', 0.15 + ri * 0.06 + 0.05)}/>`;
				}
			}
			// §29.13 R6: an unmeasured count keeps its unit bound —
			// 'commits —' / 'PRs —', never a bare dash the reader
			// cannot attribute to a field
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
				},
			);
			row += bandText(
				spec,
				'label',
				prsEnd,
				nameBaseline,
				T.faint,
				r.prs === null ? 'PRs —' : `${countLabel(r.prs)} PRs`,
				{ anchor: 'end', weight: 500 },
			);
			ry += 30;
		} else {
			// two-line mobile record: name + commits phrase, then
			// meter + PRs phrase — units stay bound to their numbers
			const commitsTxt = r.commits === null ? 'commits —' : `${countLabel(r.commits)} commits`;
			const nameW = spec.width - spec.margin - m - flowWidth(commitsTxt, TT.label.size) - SPACE.s4;
			row += bandText(
				spec,
				'body',
				m,
				ry,
				r.dim ? T.muted : T.fg,
				truncate(r.name, nameW, TT.body.size),
				{ weight: r.dim ? 500 : 600 },
			);
			row += bandText(
				spec,
				'label',
				spec.width - spec.margin,
				ry,
				r.commits === null ? T.faint : T.fg,
				commitsTxt,
				{
					anchor: 'end',
					weight: 700,
				},
			);
			const barY = ry + 7;
			if (r.commits !== null) {
				const mw = 240;
				row += `<rect x="${m}" y="${barY}" width="${mw}" height="8" rx="4" fill="${T.track}"/>`;
				if (r.commits > 0) {
					const bw = mw * (r.commits / maxC);
					row += `<rect x="${m}" y="${barY}" width="${Math.max(2, bw).toFixed(1)}" height="8" rx="4" fill="${skin.sem('accent')}" opacity="${(0.15 + 0.62 * (bw / mw)).toFixed(3)}"${mAttr(motion, 'drawx', 0.15 + ri * 0.06 + 0.05)}/>`;
				}
			}
			row += bandText(
				spec,
				'label',
				m + 252,
				ry + 14,
				T.faint,
				r.prs === null ? 'PRs —' : `${countLabel(r.prs)} PRs`,
				{ weight: 400 },
			);
			// 28px pitch (was 30): the two-line record still clears
			// its neighbour, and the reclaimed 10px pays for the
			// scale legend + module separation the audit required
			ry += 28;
		}
		s += a ? motionGroup(a, row) : row;
	}

	// Total row — same record structure, stronger ink; the scale
	// note rides the right edge on desktop only
	let bottom = ry;
	if (model.repoCount > 0) {
		// mock: total baseline = last row base + 14 (desktop) /
		// + 8 (mobile); the table's bottom edge reserves 8px under it
		const totalY = ry + (mobile ? 8 : 14);
		const totalTxt = `Total — ${countLabel(model.totalCommits)} commits · ${countLabel(model.totalPrs)} PRs · ${model.repoCount} active repos`;
		s += bandText(spec, mobile ? 'label' : 'strong', m, totalY, T.fg, totalTxt, {
			weight: mobile ? 700 : undefined,
			anim: motion ? { role: 'fade', delay: 0.55 } : undefined,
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
					anim: motion ? { role: 'fade', delay: 0.58 } : undefined,
				},
			);
			bottom = totalY + 8;
		} else {
			// mobile: the Total phrase already spans the full measure,
			// so the scale legend rides its own caption baseline
			// directly under the row — same wording as desktop
			const scaleY = totalY + 16;
			s += bandText(
				spec,
				'caption',
				spec.width - spec.margin,
				scaleY,
				T.faint,
				`bar = commits · max ${countLabel(maxC)}`,
				{
					anchor: 'end',
					anim: motion ? { role: 'fade', delay: 0.58 } : undefined,
				},
			);
			bottom = scaleY + 6;
		}
	}
	return { svg: s, bottom: snap(spec, bottom) };
}

function sourceWarn(model: Band2Model): string {
	const bad = model.sourceStatus
		? [model.sourceStatus.public, model.sourceStatus.private].filter((v) => v !== 'ok')
		: [];
	return bad.length > 0 ? ` · source ${bad.join(' + ')} not ok` : '';
}

/** Head meta for the activity surface — window + observation. On
 * mobile the degraded-source warning is NOT appended (it would
 * overflow into the title). */
export function activityHeadMeta(model: Band2Model, mobile: boolean): string {
	return mobile
		? `30d · ${observedJst(model.observedAt).replace(' · ', ' ')}`
		: `last ${model.windowDays} days · observed ${observedJst(model.observedAt)}${sourceWarn(model)}`;
}

/** Pulse header caption — event count + bucket width + peak bucket
 * size, all measured from the real feed. Desktop keeps this on the
 * shared header baseline (its side-by-side layout binds it to the
 * pulse column). */
function pulseCaption(model: Band2Model): string {
	const buckets = pulseBuckets(model);
	const peak = Math.max(0, ...buckets);
	return `${model.feed72.length} events · per 3h bucket${peak > 0 ? ` · peak ${peak}` : ''}`;
}

/** Mobile LAST 72 HOURS caption — describes the pulse strip itself
 * (bucket geometry), never the event ledger beside/below it. */
function pulseScaleCaption(model: Band2Model): string {
	return `${pulseBuckets(model).length} × 3h buckets`;
}

/** Mobile RECENT EVENTS caption — the ledger's own summary: window
 * event count plus the busiest 3h bucket, both measured. */
function eventsCaption(model: Band2Model): string {
	const peak = Math.max(0, ...pulseBuckets(model));
	return `${model.feed72.length} events${peak > 0 ? ` · peak ${peak}` : ''}`;
}

/**
 * Activity section body — proposal L composition: the GITHUB
 * ACTIVITY surface head (skipped when a composed section head
 * already carries it), repo output records, the Total row, then
 * LAST 72 HOURS beside RECENT EVENTS as peer modules on the
 * column grid (desktop) or stacked full-width modules (mobile
 * re-grid). `sectioned` tells the composer whether a section-level
 * head already carries the window meta.
 */
function activityBody(
	spec: CanvasSpec,
	model: Band2Model,
	T: Theme,
	skin: Skin,
	y0: number,
	opts: { sectioned?: boolean; motion?: boolean },
): { svg: string; bottom: number } {
	const ctx = gaugeCtx(spec, T, skin, opts.motion === true);
	const { motion } = ctx;
	const m = spec.margin;
	const mobile = spec.mobile;
	const sectioned = opts.sectioned === true;
	let s = '';

	if (!model.snapshotAvailable) {
		s += bandText(
			spec,
			'body',
			spec.width / 2,
			snap(spec, y0 + 40),
			T.faint,
			'no activity snapshot — the sync pipeline has not published data',
			{ anchor: 'middle', anim: motion ? { role: 'fade', delay: 0.1 } : undefined },
		);
		return { svg: s, bottom: snap(spec, y0 + 80) };
	}

	// surface head — 'GITHUB ACTIVITY' + window/observed meta; the
	// composed /profile path supplies its own section head instead
	let headY = y0;
	if (!sectioned) {
		headY = snap(spec, y0 + (mobile ? 8 : 14));
		s += bandText(spec, 'surface', m, headY, T.fg, 'GITHUB ACTIVITY', {
			anim: motion ? { role: 'rise', delay: 0.05 } : undefined,
		});
		s += bandText(
			spec,
			'caption',
			spec.width - spec.margin,
			headY,
			T.faint,
			activityHeadMeta(model, mobile),
			{
				anchor: 'end',
				anim: motion ? { role: 'fade', delay: 0.08 } : undefined,
			},
		);
	}

	// repo records — first row base follows the head (or the
	// composed section head when `sectioned`)
	const firstRy = sectioned
		? snap(spec, y0 + (mobile ? 12 : 16))
		: snap(spec, headY + (mobile ? 18 : 26));
	const table = repoRowsBody(ctx, firstRy, model);
	s += table.svg;

	if (!mobile) {
		// peer modules — pulse left (x24 w360), events right
		// (x430 w346), one shared baseline row (the approved mock
		// geometry, not strict 6/6 grid columns)
		const py = snap(spec, table.bottom + SPACE.s6);
		const pulseW = 360;
		const eventsX = m + 406; // 430
		const eventsW = spec.width - spec.margin - eventsX; // 346
		s += gaugeLabel(spec, m, py, 'LAST 72 HOURS', T, {
			ls: 1.2,
			anim: motion ? { role: 'rise', delay: 0.6 } : undefined,
		});
		s += gaugeLabel(spec, eventsX, py, 'RECENT EVENTS', T, {
			ls: 1.2,
			anim: motion ? { role: 'rise', delay: 0.66 } : undefined,
		});
		s += bandText(spec, 'caption', spec.width - spec.margin, py, T.faint, pulseCaption(model), {
			anchor: 'end',
			anim: motion ? { role: 'fade', delay: 0.62 } : undefined,
		});
		const plotY = snap(spec, py + 16);
		const pulse = pulseStrip(ctx, m, plotY, pulseW, model);
		const events = eventsLedger(ctx, eventsX, py, eventsW, model);
		s += pulse.svg + events.svg;
		return { svg: s, bottom: snap(spec, Math.max(pulse.bottom, events.bottom) + SPACE.s1) };
	}

	// mobile re-grid — pulse full width, then the events ledger.
	// Each module head carries its OWN right caption: the pulse
	// describes its bucket geometry, the ledger its event summary
	// (the old shared caption described the ledger while sitting on
	// the pulse head — the dark-theme audit's mislabel finding).
	const py = snap(spec, table.bottom + SPACE.s4);
	s += gaugeLabel(spec, m, py, 'LAST 72 HOURS', T, {
		ls: 1.2,
		anim: motion ? { role: 'rise', delay: 0.6 } : undefined,
	});
	s += bandText(spec, 'caption', spec.width - spec.margin, py, T.faint, pulseScaleCaption(model), {
		anchor: 'end',
		anim: motion ? { role: 'fade', delay: 0.62 } : undefined,
	});
	const pulse = pulseStrip(ctx, m, snap(spec, py + 16), contentWidth(spec), model);
	s += pulse.svg;
	// hairline + a full s6 gap keep the pulse axis labels ('72h ago'
	// / 'now') from touching the ledger head — the audit measured
	// ~12px of visual air where a module boundary needs ~20px+
	const ey = snap(spec, pulse.bottom + SPACE.s6);
	const ruleY = snap(spec, pulse.bottom + SPACE.s4);
	s += `<line x1="${m}" y1="${ruleY}" x2="${spec.width - spec.margin}" y2="${ruleY}" stroke="${T.line}" opacity="0.7"${mAttr(motion, 'fade', 0.64)}/>`;
	s += gaugeLabel(spec, m, ey, 'RECENT EVENTS', T, {
		ls: 1.2,
		anim: motion ? { role: 'rise', delay: 0.66 } : undefined,
	});
	s += bandText(spec, 'caption', spec.width - spec.margin, ey, T.faint, eventsCaption(model), {
		anchor: 'end',
		anim: motion ? { role: 'fade', delay: 0.68 } : undefined,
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
	return activityBody(spec, model, skin.T, skin, y0, opts);
}

export function renderBand2Svg(model: Band2Model, opts: { grid?: boolean } = {}): string {
	const spec = canvasSpec(model.mobile);
	const skin = skinFor(model.theme);
	const { T } = skin;
	const sec = activityBody(spec, model, T, skin, SPACE.s4, { motion: true });
	const H = snap(spec, sec.bottom + SPACE.s2) + (opts.grid && model.mobile ? 28 : 0);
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

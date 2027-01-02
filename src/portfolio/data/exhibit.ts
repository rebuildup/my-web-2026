import { parseYouTubeVideoId } from '../media/facade.ts';
import type { PortfolioProject } from './schema.ts';

/**
 * Some older public records have no structured stack. Match the
 * project's own implementation note before using the reviewed
 * catalogue notes. These describe the pictured edition, even when
 * today's repository has changed its name or implementation.
 */
const legacyTools = new Map<string, string>([
	['stretch-v01', 'After Effects / C++'],
	['stretch-v02', 'After Effects / C++'],
	['shinkansen', 'p5.js'],
	['sep-color', 'After Effects / C++'],
	['rgbdelay', 'After Effects / C++'],
	['prototype', 'Pixi.js / WebGL'],
	['my-web-2025', 'React / Next.js'],
	['m5-clock', 'M5Stack / C++'],
	['pomodoroom', 'React Bits（Dock）'],
	['liteglow', 'After Effects / C++'],
	['kosen-fes-2025', 'React / TypeScript / Vite'],
	['isogasii-editor', 'ChatGPT API'],
	['foldlayers', 'After Effects / AEGP / C++'],
	['flashbeat', 'Unity / C#'],
	['code-type', 'p5.js'],
	['border', 'After Effects'],
	['baramoji', 'After Effects / ExtendScript'],
	['multislicer', 'After Effects / C++'],
	['aulymo-v01', 'After Effects'],
	['aulymo-v02', 'After Effects / Premiere Pro'],
	['aulymo-v03', 'After Effects'],
]);

export function workTechnologies(project: PortfolioProject): readonly string[] {
	if (project.technologies.length > 0) return project.technologies;
	if (project.slug === 'ac-test') return ['Rust', 'cargo-compete', 'YAML'];
	const note = project.implementationMd
		?.match(/^### 技術構成[ \t]*\r?\n(?:[ \t]*\r?\n)*([^\r\n]+)/m)?.[1]
		?.trim();
	if (note && note.length <= 160 && !/^(?:#|[-*+]\s)|[<>\[\]]|:\/\//.test(note))
		return note.split(' / ');
	return legacyTools.get(project.slug)?.split(' / ') ?? [];
}

// On the compact index these product names and screenshots alone
// do not identify their different jobs. Keep the fuller description,
// technologies and period on the exhibit and work pages.
const purposes = new Map<string, string>([
	['ty-plus', 'プリセット管理'],
	['my-web-2026', '個人サイト'],
	['herdr-t3', '端末の操作画面'],
	['herdr-plugins', '端末の拡張機能'],
	['ae-a8n', 'AE操作の自動化'],
	['ae-test', 'AEの自動テスト'],
	['ae-devtools', 'AEの開発環境'],
	['react-compiler-marker-cli', '最適化の確認'],
	['looker', '録画・画像の整理'],
	['ac-test', '競技用テスト作成'],
	['ube-kosen-map', '立体キャンパス図'],
	['flashbeat-v02', 'リズムゲーム'],
]);

export function workPurpose(project: PortfolioProject): string | undefined {
	return project.facets.includes('develop') ? purposes.get(project.slug) : undefined;
}

// Keep first-person project notes intact. Descriptions in an index
// cannot rely on their original date, nearby screenshot or old host.
const introductions = new Map<string, string>([
	[
		'my-web-2025',
		'2025 年版の個人サイト。2026 年のリニューアル前に使っていた、作品とツールの公開サイトです。',
	],
	['prototype', '映像演出とともに文字を打つタイピングゲームです。'],
	[
		'pomodoroom',
		'作業時間を段階的に延ばせるタイマーです。メモや画像を置ける作業画面を作りました。',
	],
	['isogasii-demo', '単語にポインターを合わせると類義語が出る作文エディターの試作です。'],
	['isogasii-editor', 'ページ形式の文書を作る作文エディターです。利用には API キーが必要です。'],
	['sep-color', 'レイヤーの不透明な部分を、線や円で塗り分けるエフェクトです。'],
	['stretch-v01', '画像の一部を引き伸ばすエフェクトです。'],
	['stretch-v02', '画像を斜めにも引き伸ばせるようにした、Stretch の第 2 版です。'],
	['shinkansen', '曲に合わせた動きをコードで作り、映像に組み込みました。'],
	['aulymo-v03', '歌詞に自動で動きを付ける After Effects スクリプト「Aulymo」の更新版です。'],
]);
export function workIntroduction(project: PortfolioProject): string {
	return introductions.get(project.slug) ?? project.summary;
}

// Only promote an exact, author-linked repository from a case study.
// A reference to somebody else's dependency is not the work's source.
const repoBySlug = new Map<string, string>([
	['my-web-2025', 'my-web-2025'],
	['sep-color', 'Ae_sep_color'],
	['liteglow', 'LiteGlow'],
	['multislicer', 'Ae_MultiSlicer'],
]);

export function articleRepo(project: PortfolioProject): string | null {
	const repo = repoBySlug.get(project.slug);
	if (!repo) return null;
	const url = `https://github.com/rebuildup/${repo}`;
	return [project.implementationMd, project.evidenceMd].some((field) =>
		field?.includes(`](${url})`),
	)
		? url
		: null;
}

export function articleReadme(project: PortfolioProject): string | null {
	const repo = project.links.find((link) => {
		const match = /^https:\/\/github\.com\/rebuildup\/([\w.-]+)$/.exec(link.url);
		return (
			link.kind === 'repo' &&
			match &&
			match[1] !== '.' &&
			!match[1].includes('..') &&
			!reviewedDestination(link.url)?.notice
		);
	});
	if (!repo) return null;
	const url = `${repo.url}/blob/main/README.md`;
	return project.bodyBlocks?.some(
		(block) =>
			block.type === 'list' &&
			block.items.some((item) => /^\[README[^\]\r\n]*\]\(([^)\r\n]+)\)$/i.exec(item)?.[1] === url),
	)
		? url
		: null;
}

const renamedSources = new Map<string, string>([
	['https://github.com/rebuildup/herdr-t3', 'hoxay'],
	['https://github.com/rebuildup/herdr-plugins', 'hoxay-plugins'],
]);
export function currentRepo(url: string): { url: string; label: string } | undefined {
	const repo = renamedSources.get(url);
	return repo
		? { url: `https://github.com/rebuildup/${repo}`, label: `GitHub（現 ${repo}）` }
		: undefined;
}

export type ReviewedDestination = { url: string; label: string; notice?: string };

const reviewedDestinations = new Map<string, ReviewedDestination>([
	[
		'https://prototype.yusuke-kim.com/',
		{
			url: '/tools/prototype',
			label: 'ProtoType を遊ぶ（PC キーボード用）',
			notice:
				'旧サイトには接続できませんでした。スマートフォンではゲーム画面が一部切れます。Google と Adobe のフォントを読み込みます。',
		},
	],
	[
		'https://pomodoro.yusuke-kim.com/',
		{
			url: '/tools/pomodoro',
			label: '関連ツール：Pomodoro',
			notice:
				'当時の公開先には接続できませんでした。関連ツールの Pomodoro では、一時停止から再開すると残り時間を引き継ぎ、再読み込み後も保存された区間と残り時間から再開できます。',
		},
	],
	[
		'https://github.com/ido-bata/ty-plus/blob/main/docs/user-guide/installation/index.md',
		{
			url: 'https://github.com/ido-bata/ty-plus/blob/main/docs/user-guide/installation.md',
			label: 'ty-plus のインストール手順',
		},
	],
]);

export function reviewedDestination(href: string): ReviewedDestination | undefined {
	const key = /^https:\/\/[^/?#]+$/.test(href) ? `${href}/` : href;
	return reviewedDestinations.get(key) ?? currentRepo(href);
}

/**
 * Auto-generated link dumps inside a section body (Issue #1748
 * re-audit).
 *
 * The legacy migration wrote each record's media/link inventory into
 * the section bodies as `### Media` / `### Links` subsections of bare
 * markdown links — the same URLs the §07 Links list and the video
 * facade already render, sometimes the same video URL three times
 * under one embed (ugoita, alice, kaben, multislicer, …). A body that
 * is ONLY headings plus bare links carries no authored statement, so
 * when every URL it names is already covered by the record's own
 * links it projects as `null` and the section is omitted — the work
 * keeps its real prose wherever one exists. The rule is section-
 * agnostic: `evidence` was the first observed carrier, but the same
 * inventory dump reached `implementation` on the same records.
 */
const MD_HEADING_LINE = /^\s*#{1,6}\s+\S/;
const MD_BARE_LINK_LINE = /^\s*(?:[-*+]\s+|\d+[.)]\s+)?\[[^\]]*\]\([^)\s]+(?:\s+"[^"]*")?\)\s*$/;
const MD_LINK_URL = /\((https?:\/\/[^)\s]+)(?:\s+"[^"]*")?\)/g;

/**
 * Scope contract for every cleaner in this section (Issue #1748
 * re-audit / #1473): they exist ONLY for bodies whose provenance is
 * the provable legacy migration — the v1 `sections.*` markdown fields
 * written by `scripts/migrate-portfolio/from-2025.mjs` and the older
 * Notion section contract. Each rule names an artifact that migration
 * is known to have produced, and the counterexamples in
 * `exhibit.test.ts` / `cms-merge.test.ts` pin the boundary so authored
 * prose, lists and fenced code survive byte-exact.
 *
 * The v2 ordered-body contract (#1473) carries authored blocks in
 * author order; those bodies NEVER pass through this pipeline — the
 * ingest projects them verbatim and the merge must not re-apply
 * migration-artifact rules to them.
 */

/**
 * Fenced-code guard shared by every line-oriented cleaner below.
 *
 * The migration-artifact rules exist for PROSE residue — bare link
 * lists, pasted-twice titles — and must never touch the inside of a
 * ``` / ~~~ code fence: a repeated line or a bare URL inside a sample
 * is authored content, and rewriting it corrupts the example. Each
 * cleaner toggles `fenced` on fence lines and passes fenced lines
 * through untouched.
 */
const MD_FENCE_LINE = /^\s*(```|~~~)/;

function stepFence(line: string, fenced: { current: boolean }): boolean {
	// Returns true when the line sits inside a fence (or IS the fence
	// line itself) and must pass through unmodified.
	if (MD_FENCE_LINE.test(line.trim())) {
		fenced.current = !fenced.current;
		return true;
	}
	return fenced.current;
}

/** One comparable identity per URL: YouTube collapses to its video id. */
function evidenceUrlKey(raw: string): string {
	const videoId = parseYouTubeVideoId(raw);
	if (videoId !== null) return `yt:${videoId}`;
	try {
		const url = new URL(raw);
		url.hash = '';
		// x.com and twitter.com serve the same status; the legacy records
		// mix both spellings for one post (kosen-procon-pv, tegaki-anime).
		// The path identifies the status and the query is share tracking,
		// so both collapse to one key.
		if (TWITTER_HOSTS.has(url.hostname)) {
			return `tw:${url.pathname}`;
		}
		if (url.pathname !== '/' && url.pathname.endsWith('/')) {
			url.pathname = url.pathname.slice(0, -1);
		}
		return url.href;
	} catch {
		return raw.trim();
	}
}

const TWITTER_HOSTS = new Set([
	'x.com',
	'www.x.com',
	'twitter.com',
	'www.twitter.com',
	'mobile.twitter.com',
]);

export function isAutoGeneratedLinkDump(
	markdown: string | null,
	linkUrls: readonly string[],
): boolean {
	if (markdown === null) return false;
	const lines = markdown
		.split('\n')
		.map((line) => line.trim())
		.filter((line) => line.length > 0);
	if (lines.length === 0) return false;
	const content = lines.filter((line) => !MD_HEADING_LINE.test(line));
	if (content.length === 0 || !content.every((line) => MD_BARE_LINK_LINE.test(line))) {
		return false;
	}
	const covered = new Set(linkUrls.map(evidenceUrlKey));
	const urls = content.flatMap((line) =>
		[...line.matchAll(MD_LINK_URL)].map((match) => evidenceUrlKey(match[1])),
	);
	return urls.length > 0 && urls.every((url) => covered.has(url));
}

/**
 * Drop bare link lines that only repeat a URL the project's own Links
 * section already lists (Issue #1748 re-audit). Bodies that survived
 * `isAutoGeneratedLinkDump` still carry authored prose, but the legacy
 * records routinely open them with `- [GitHub](…)` / `- [npm](…)`
 * items naming the same canonical destinations the Links list renders
 * a section below — the visitor meets the same link twice for no added
 * information. Only a line whose ENTIRE content is one markdown link
 * is a candidate, so `[label](url) — description` prose and links to
 * destinations the Links list does not carry are untouched; a body
 * that would be emptied by the strip cannot reach this function
 * because it would already be a link dump.
 */
export function withoutCanonicalLinkItems(
	markdown: string,
	canonicalUrls: readonly string[],
): string {
	const covered = new Set(canonicalUrls.map(evidenceUrlKey));
	if (covered.size === 0) return markdown;
	const fenced = { current: false };
	let removed = false;
	const kept = markdown.split('\n').filter((line) => {
		if (stepFence(line, fenced)) return true;
		const trimmed = line.trim();
		if (!MD_BARE_LINK_LINE.test(trimmed)) return true;
		const urls = [...trimmed.matchAll(MD_LINK_URL)].map((match) => evidenceUrlKey(match[1]));
		const drop = urls.length > 0 && urls.every((url) => covered.has(url));
		if (drop) removed = true;
		return !drop;
	});
	if (!removed) return markdown;
	return kept
		.join('\n')
		.replace(/\n{3,}/g, '\n\n')
		.replace(/^\n+|\n+$/g, '');
}

/**
 * Rewrite a whole-line bare URL — the Notion bookmark residue the
 * migration left as `- https://… (video/youtube)` — into a markdown
 * link so the destination is actually clickable (stretch-v01,
 * flashbeat, aulymo-v02 rendered the URL as inert text). The
 * `(type/slug)` annotation is migration metadata, not content, and
 * is dropped. Runs BEFORE the canonical/repeat passes so a residue
 * line naming a §07 destination collapses like any other duplicate.
 */
const MD_BARE_URL_LINE =
	/^(\s*(?:[-*+]\s+|\d+[.)]\s+)?)(https?:\/\/[^\s)]+)(\s+\([a-z0-9]+\/[a-z0-9-]+\))?\s*$/i;

export function linkifyBareUrlLines(markdown: string): string {
	const fenced = { current: false };
	let changed = false;
	const out = markdown.split('\n').map((line) => {
		if (stepFence(line, fenced)) return line;
		const match = MD_BARE_URL_LINE.exec(line);
		if (!match) return line;
		changed = true;
		return `${match[1]}[${match[2]}](${match[2]})`;
	});
	return changed ? out.join('\n') : markdown;
}

/**
 * A body that is only headings carries no authored statement — the
 * legacy migration left `### Media` shells behind after its link
 * inventory was stripped (13 public evidence sections). Such a body
 * projects as no section at all.
 */
export function isHeadingOnlyBody(markdown: string): boolean {
	const content = markdown
		.split('\n')
		.map((line) => line.trim())
		.filter((line) => line.length > 0);
	return content.length > 0 && content.every((line) => MD_HEADING_LINE.test(line));
}

/**
 * Collapse the migration's repeated lines inside an authored body
 * (Issue #1748 re-audit, same root as the link dumps). Two shapes
 * recur: the SAME bare link line pasted twice (ch4nge / propose /
 * usoto / tokimeki / foldlayers — one video URL listed again further
 * down), and a title or rule pasted twice in a row (stretch-v01 /
 * flashbeat / aulymo-v02 / seishun / kosen-fes-2025). A bare link
 * line already seen anywhere earlier in the body is a repeat; any
 * other non-empty line identical to the previous non-empty line is
 * junk when adjacent, or — across a paragraph break — when the line
 * is label-like rather than a punctuated sentence. Prose that merely
 * mentions a URL inline is untouched.
 */
const SENTENCE_END = /[。．.!?！？]\s*$/;
export function withoutRepeatedLines(markdown: string): string {
	const seenLinks = new Set<string>();
	const fenced = { current: false };
	let previousContent = '';
	// Whether the previous kept line sits directly above with no blank
	// line between. Adjacent duplicates are always junk; a repeat after
	// a paragraph break is junk only when the line is label-like (the
	// observed artifact is the project TITLE pasted twice — a short
	// phrase with no sentence punctuation). A full sentence repeated
	// across a paragraph break can be an authored refrain and stays.
	let previousAdjacent = false;
	let removed = false;
	const kept = markdown.split('\n').filter((line) => {
		if (stepFence(line, fenced)) {
			previousContent = '';
			previousAdjacent = false;
			return true;
		}
		const trimmed = line.trim();
		if (trimmed.length === 0) {
			previousAdjacent = false;
			return true;
		}
		if (MD_BARE_LINK_LINE.test(trimmed)) {
			if (seenLinks.has(trimmed)) {
				removed = true;
				return false;
			}
			seenLinks.add(trimmed);
		} else if (
			trimmed === previousContent &&
			!MD_HEADING_LINE.test(trimmed) &&
			(previousAdjacent || !SENTENCE_END.test(trimmed))
		) {
			removed = true;
			return false;
		}
		previousContent = trimmed;
		previousAdjacent = true;
		return true;
	});
	if (!removed) return markdown;
	return kept
		.join('\n')
		.replace(/\n{3,}/g, '\n\n')
		.replace(/^\n+|\n+$/g, '');
}

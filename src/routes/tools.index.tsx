import { createFileRoute } from '@tanstack/react-router';
import { css } from '../../styled-system/css';
import { PublicNav } from '../editorial/menu';
import { breadcrumbsChrome } from '../editorial/menu/Breadcrumbs.styles.ts';
import { BreadcrumbJsonLd, Breadcrumbs } from '../editorial/menu/Breadcrumbs.tsx';
import { Badge } from '../editorial/primitives/controls/Badge.tsx';
import { ControlLink } from '../editorial/primitives/controls/ControlLink.tsx';
import { Panel } from '../editorial/primitives/feedback/Panel.tsx';
import { PageSection } from '../editorial/primitives/blocks/PageSection.tsx';
import { Container } from '../editorial/primitives/layout/Container.tsx';
import { listResetClassName } from '../editorial/primitives/layout/Flow.tsx';
import { Grid, GridItem } from '../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../editorial/primitives/media/Symbol.tsx';
import {
	ARROW_FORWARD_PATH,
	CODE_BRACKETS_PATH,
	INFO_PATH,
	OPEN_IN_NEW_PATH,
	SPORTS_ESPORTS_PATH,
} from '../editorial/primitives/media/materialSymbolPaths.ts';
import {
	CALCULATE_PATH,
	CODE_PATH,
	EDIT_NOTE_PATH,
	EXTENSION_PATH,
	FUNCTIONS_PATH,
	HISTORY_EDU_PATH,
	KEYBOARD_PATH,
	MAIL_PATH,
	MENU_BOOK_PATH,
	MIC_PATH,
	MOTION_PATH,
	MOVIE_PATH,
	PALETTE_PATH,
	QR_CODE_2_PATH,
	TEXT_FIELDS_PATH,
	TIMER_PATH,
} from '../editorial/primitives/media/materialSymbolToolPaths.ts';
import {
	gridMin,
	linkAccent,
	noteMonoSm,
	noteSansMd,
	noteSansSm,
	pageTitle,
} from '../editorial/primitives/type/shared-styles.ts';
import { PrivacyNoticeCompact } from '../home/privacy/compact.tsx';
import { getCompactPrivacyNotice } from '../home/privacy/load.ts';
import { getHomeReactions } from '../home/public.ts';
import { ReactionsWidget } from '../home/reactions/widget.tsx';
import { listToolIndexEntries } from '../tools/public.ts';
import type { ToolIndexEntry } from '../tools/public.ts';

/**
 * `/tools` — the Tool Registry index (Issues #195, #300, #785).
 *
 * Issue #195 (2026-09-29) flipped the show-all policy: the index lists
 * every manifest entry, not just the embeddable subset, so a visitor
 * sees the whole roadmap. `host_disabled` Tools render as a
 * non-interactive row with a 「準備中」 badge.
 *
 * Issue #1560 (2026-12) recomposes the page in the Home tone under the
 * approved round-3/round-4 rules (#1551, owner comment 7883927867): the
 * mechanical 「01 — / 02 —」 eyebrow numbering is gone, the hero's aside
 * count box is folded into the header as a quiet mono note, and the flat
 * 2-column equal-row card grid becomes a FACETED directory:
 *
 *   - The visit purpose is 「目的のツールへ即座に到達すること」. The page's
 *     operative split is by what the visitor wants to DO (つくる /
 *     書く・学ぶ / 日常の作業 / 遊ぶ), regrouping the page-local
 *     `TOOL_TAGS` classification for reach.
 *   - Two entry FACES carry the hierarchy (主役大 + 補助小): the featured
 *     facets lead with the Tool's real screen (the committed
 *     `/tool-previews/*.webp` captures — サムネイル主役) as whole-card
 *     links on the Home card basis; the compact facets are icon-led rows
 *     on one white Panel, so the page reads as a directory index instead
 *     of a wall of equal cards.
 *   - Rhythm: full-row card facet → half-row row-panels → full-row card
 *     facet. Panels differ in size with their content; no full-bleed
 *     lines; no new primitives (Panel / Grid / GridItem / ControlLink /
 *     Badge / MaterialSymbol only).
 */

export const Route = createFileRoute('/tools/')({
	loader: async () => {
		// Parallel reads (same shape as the #785 rebuild): the index
		// needs the registry split plus the page chrome data.
		const [{ available, planned }, reactions, privacyNotice] = await Promise.all([
			listToolIndexEntries(),
			getHomeReactions({ data: { target: 'tools-index' } }),
			// Issue #370 — compact data-notice pointer for the reaction
			// surface below (see `src/routes/about.tsx`).
			getCompactPrivacyNotice(),
		]);
		return { available, planned, reactions, privacyNotice };
	},
	head: () => {
		const title = 'Tools — my-web-2026';
		const description =
			'ブラウザで動く小さなツールの一覧。各ツールの内容と、開けるかどうかが分かります。';
		const url = 'https://rebuildup.dev/tools';
		return {
			meta: [
				{ title },
				{ name: 'description', content: description },
				{ property: 'og:type', content: 'website' },
				{ property: 'og:title', content: title },
				{ property: 'og:description', content: description },
				{ property: 'og:url', content: url },
				{ name: 'twitter:card', content: 'summary' },
			],
			// Issue #418: the index declares its own canonical so the Tool
			// registry has a preferred URL. Issue #420 makes the same link
			// the sitemap entry's target; the per-Tool shells stay
			// `noindex` and out of the sitemap (see `src/routes/index.tsx`).
			links: [{ rel: 'canonical', href: url }],
		};
	},
	component: ToolsIndexRoute,
});

/**
 * One glyph per Tool, so a card is identifiable before it is read.
 * The paths come from `material-symbol-tool-paths.ts`, the module that
 * belongs to THIS route alone (Issue #823): the Tools glyph set must
 * not be reachable from the client entry shell, or every route would
 * download path data it never draws. `extension` is the explicit
 * fallback for a manifest entry nobody has classified yet — a new Tool
 * renders, it just is not mislabelled.
 */
const TOOL_ICONS: Readonly<Record<string, string>> = {
	prototype: KEYBOARD_PATH,
	readmark: MENU_BOOK_PATH,
	'text-counter': TEXT_FIELDS_PATH,
	'color-palette': PALETTE_PATH,
	'sequential-png-preview': MOTION_PATH,
	svg2tsx: CODE_PATH,
	'business-mail-block': MAIL_PATH,
	'code-type-p5': MOVIE_PATH,
	fillgen: EDIT_NOTE_PATH,
	'qr-generator': QR_CODE_2_PATH,
	pomodoro: TIMER_PATH,
	'history-quiz': HISTORY_EDU_PATH,
	'pi-game': CALCULATE_PATH,
	'ae-expression': FUNCTIONS_PATH,
	'mic-level': MIC_PATH,
};

/** The glyph an unclassified Tool renders. */
const FALLBACK_TOOL_ICON = EXTENSION_PATH;

/**
 * Fine-grained category tags (Issue #1298 — the audit's 「カテゴリ手がかり
 * なし」 finding). The manifest carries no category field, so the tags are a
 * committed editorial classification living with the page that draws them —
 * same pattern as `TOOL_ICONS` above. A slug missing from the map renders no
 * tag rather than a guessed one. The FACETS below regroup these tags into
 * the page's four visit-purpose facets; the fine tag stays on the entry, so
 * the facet step and the entry step answer different questions.
 */
const TOOL_TAGS: Readonly<Record<string, string>> = {
	prototype: 'ゲーム',
	readmark: '文書',
	'text-counter': 'テキスト',
	'color-palette': 'カラー',
	'sequential-png-preview': 'メディア',
	svg2tsx: 'コード',
	'business-mail-block': 'ビジネス',
	'code-type-p5': '学習',
	fillgen: '教材',
	'qr-generator': 'ユーティリティ',
	pomodoro: '生産性',
	'history-quiz': '学習',
	'pi-game': 'ゲーム',
	'ae-expression': '動画',
	'mic-level': 'オーディオ',
};

/**
 * Screenshots, for the Tools whose screen explains them better than a
 * sentence does. Each file is generated by
 * `scripts/capture/design/previews.mjs` and recorded in
 * `quality/licensing/license-inventory.json`; the alt text describes the
 * captured screen.
 *
 * `readmark` returned with the Issue #786 fix: its then-sandboxed frame
 * used to stop on 「読み込み中…」 (an opaque-origin frame is denied every
 * storage API): a picture of a broken screen is worse than no picture, and
 * the owner's rule is that an image may not be faked. The fix was the
 * upstream storage-free redesign (rebuildup/readmark ADR-0008 — no
 * browser storage at all), which made its screen real again, so the
 * capture script shoots it like any other target. The no-image branch
 * still exists: the text block stays centred so a grid row stays even
 * without a frame.
 */
const TOOL_PREVIEWS: Readonly<
	Record<string, { src: string; alt: string; width: number; height: number }>
> = {
	prototype: {
		// `/tools/<slug>/` is the Tool's OWN artifact namespace: the
		// deploy-artifact gates compare the built `tools/**` file set
		// with the copied one exactly (`scripts/sync-cf/build-output.mjs`,
		// `scripts/verify/cf-output.mjs`), so a host-rendered
		// thumbnail must not sit in that tree — it made the sync count
		// 14 files against 13 built and failed `build:production`. The
		// preview lives in its own namespace instead.
		src: '/tool-previews/prototype.webp',
		alt: 'ProtoType のタイトル画面。中央に Game Start、左にゲーム・ランキング・サイト設定のメニューが並んでいる。',
		// The capture is the Tool FRAME's box, not the page: at the
		// script's 1440 × 900 context the frame is 811 px tall (900 minus
		// the 62 px nav and the 27 px breadcrumb band), and the 1200 px
		// width is that box scaled by 1200/1440. The numbers here are the
		// committed file's real dimensions, so a stale pair cannot
		// reserve the wrong box and shift the card on load.
		width: 1200,
		height: 676,
	},
	readmark: {
		// Same namespace reasoning as the entry above: a host-rendered
		// thumbnail must not sit inside the Tool's own artifact tree.
		src: '/tool-previews/readmark.webp',
		alt: 'readmark のライブラリ画面。冒頭に「この readmark は保存しません」という一行の明示があり、空の一覧に「まだ文書がありません」と import の案内が出ている。',
		// The capture is the Tool FRAME's box at the script's
		// 1440 × 900 context, scaled to 1200 px wide. The numbers are the
		// committed file's real dimensions (measured), so a stale pair
		// cannot reserve the wrong box and shift the card on load.
		width: 1200,
		height: 669,
	},
	'color-palette': {
		// Same namespace reasoning as the entries above: a host-rendered
		// thumbnail must not sit inside the Tool's own artifact tree.
		src: '/tool-previews/color-palette.webp',
		alt: 'Color Palette Generator の初期画面。左に Algorithm & Limits の設定欄（Algorithm / Count / Sort By と Hue・Sat スライダー）と Saved Palettes（No saved palettes.）、右に Generate Colors と Save Palette のボタン、Generated Palette（Click "Generate Colors" to begin.）と Export がある。',
		width: 1200,
		height: 669,
	},
	'qr-generator': {
		// Same namespace reasoning as the entries above: a host-rendered
		// thumbnail must not sit inside the Tool's own artifact tree.
		src: '/tool-previews/qr-generator.webp',
		alt: 'QR Generator の画面。左に入力設定・QRパラメータ・色の設定、右に生成結果パネル（初期状態はデータなし）が並ぶ。',
		width: 1200,
		height: 669,
	},
	'text-counter': {
		src: '/tool-previews/text-counter.webp',
		alt: 'Text Counter の画面。テキスト入力欄と、文字数・単語数・行数・バイト数・文字種別（かな・漢字など）の集計結果が並ぶ。',
		width: 1200,
		height: 669,
	},
	'sequential-png-preview': {
		src: '/tool-previews/sequential-png-preview.webp',
		alt: 'Sequential PNG Preview の画面。複数ファイル・フォルダ・ZIP の読み込みタブと、PNG ファイルをドロップする領域が並ぶ。',
		width: 1200,
		height: 669,
	},
	svg2tsx: {
		src: '/tool-previews/svg2tsx.webp',
		alt: 'SVG to TSX の画面。SVGの入力欄、変換オプションのトグル、TSXの出力ペインが並ぶ。',
		width: 1200,
		height: 669,
	},
	'business-mail-block': {
		src: '/tool-previews/business-mail-block.webp',
		alt: 'Business Mail Block Tool の画面。見出しと説明の下に「Business」バッジとブロック検索欄・カテゴリフィルタ、テンプレート・バリデーション・ガイドライン・カスタムブロックのタブ、左に「利用可能なブロック」の挨拶ブロック一覧、右に「メール作成エリア」が並ぶ。',
		width: 1200,
		height: 669,
	},
	'ae-expression': {
		src: '/tool-previews/ae-expression.webp',
		alt: 'AE Expression の画面。Tool 内のヘッダーの下にカテゴリ・難易度・詳細設定のフィルタが並び、その下にエクスプレッションの一覧（Wiggle、Loop Out、Time-based Rotation、Bounce など）がカードで並ぶ。',
		width: 1200,
		height: 669,
	},
	pomodoro: {
		src: '/tool-previews/pomodoro.webp',
		alt: 'Pomodoro の実行中の画面。左上に「Warm up」のフェーズ表示、その下にカウントダウン表示（14:58.75 のように減っている）、さらに下に作業／休憩のスケジュール一覧（Warm up 15 min / Short Break 3 min / Deep Work I 30 min など）が並ぶ。',
		width: 1200,
		height: 669,
	},
	'pi-game': {
		src: '/tool-previews/pi-game.webp',
		alt: 'Pi Memory Game の初期画面。タイトル「Pi Memory Game」と説明文、左に「全画面」ボタン、中央に「3 to Start」と数字の盤面（7 8 9 / 4 5 6 / 1 2 3）が並んでいる。',
		width: 1200,
		height: 669,
	},
	fillgen: {
		src: '/tool-previews/fillgen.webp',
		alt: '穴埋めプリントジェネレーターの初期画面。上に「+ ページ追加」ボタン付きのエディタ（ページ1）、下にプレビュー／HTML／React タブの出力欄がある。',
		width: 1200,
		height: 669,
	},
	'code-type-p5': {
		src: '/tool-previews/code-type-p5.webp',
		alt: 'Code Type p5 の再生中の画面。操作欄に「Play」「Edit Code」のボタンがあり、下のキャンバスにサンプルプログラム（Rust のソースコード）が色付きで描かれている。',
		width: 1200,
		height: 669,
	},
	'history-quiz': {
		src: '/tool-previews/history-quiz.webp',
		alt: 'History Quiz の出題中の画面。上部に第1回〜第5回のタブが並び、その下に「第1回 第二次世界大戦の終焉」の見出しと、空欄入りの問題文（枢軸国の敗北・日本の敗戦）が続く。',
		width: 1200,
		height: 669,
	},
	'mic-level': {
		// Same namespace reasoning as the entries above: a host-rendered
		// thumbnail must not sit inside the Tool's own artifact tree.
		src: '/tool-previews/mic-level.webp',
		alt: 'Mic Level Checker の初期画面。冒頭に Home / Tools / Mic Level Checker のパンくずとタイトル「Mic Level Checker」、説明文、プライバシーに関する注記（音声はこのブラウザ内だけで処理します / 録音・保存・アップロードは一切行いません / サーバーへ送信されることはありません / 音量解析はブラウザ内のみ）、「マイクを使用する」ボタンが並ぶ。',
		// The capture is the Tool FRAME's box at the script's
		// 1440 × 900 context, scaled to 1200 px wide. The numbers are
		// the committed file's real dimensions (measured), so a stale
		// pair cannot reserve the wrong box and shift the card on load.
		width: 1200,
		height: 669,
	},
};

/**
 * The page's visit-purpose facets. Each slug appears in exactly one facet;
 * `groupByFacets` sends a manifest entry this map does not know to an
 * 「その他」 group instead of dropping it, so the index can never silently
 * hide a shipped Tool. The grouping is a page-local editorial decision
 * (Issue #1560): it regroups `TOOL_TAGS` for reach, and the fine tag stays
 * on the entry.
 */
const TOOL_FACETS: readonly {
	readonly id: string;
	readonly icon: string;
	readonly label: string;
	readonly labelEn: string;
	readonly variant: 'featured' | 'compact';
	readonly span: 12 | { readonly md: 6 };
	readonly slugs: readonly string[];
}[] = [
	{
		id: 'create',
		icon: CODE_BRACKETS_PATH,
		label: 'つくる',
		labelEn: 'Create',
		variant: 'featured',
		span: 12,
		slugs: ['color-palette', 'sequential-png-preview', 'svg2tsx', 'code-type-p5', 'ae-expression'],
	},
	{
		id: 'write',
		icon: MENU_BOOK_PATH,
		label: '書く・学ぶ',
		labelEn: 'Write & learn',
		variant: 'compact',
		span: { md: 6 },
		slugs: ['text-counter', 'readmark', 'business-mail-block', 'fillgen', 'history-quiz'],
	},
	{
		id: 'daily',
		icon: INFO_PATH,
		label: '日常の作業',
		labelEn: 'Everyday',
		variant: 'compact',
		span: { md: 6 },
		slugs: ['qr-generator', 'pomodoro', 'mic-level'],
	},
	{
		id: 'play',
		icon: SPORTS_ESPORTS_PATH,
		label: '遊ぶ',
		labelEn: 'Play',
		variant: 'featured',
		span: 12,
		slugs: ['prototype', 'pi-game'],
	},
];

interface ToolFacetGroup {
	readonly id: string;
	readonly icon: string;
	readonly label: string;
	readonly labelEn: string;
	readonly variant: 'featured' | 'compact';
	readonly span: 12 | { readonly md: 6 };
	readonly tools: ToolIndexEntry[];
}

/**
 * Partition the registry's available list into the facet groups, keeping the
 * manifest's complete list intact (this route IS the enumeration surface —
 * ADR-0022 C-8): every entry lands in exactly one group and a slug no facet
 * knows forms the trailing 「その他」 group. Plain loops, so the only
 * unbounded enumerations on this page stay the two catalogue maps below.
 */
function groupByFacets(available: readonly ToolIndexEntry[]): ToolFacetGroup[] {
	const groups: ToolFacetGroup[] = [];
	for (const facet of TOOL_FACETS) {
		groups.push({
			id: facet.id,
			icon: facet.icon,
			label: facet.label,
			labelEn: facet.labelEn,
			variant: facet.variant,
			span: facet.span,
			tools: [],
		});
	}
	let other: ToolFacetGroup | null = null;
	for (const tool of available) {
		const index = TOOL_FACETS.findIndex((facet) => facet.slugs.includes(tool.slug));
		if (index === -1) {
			other ??= {
				id: 'other',
				icon: FALLBACK_TOOL_ICON,
				label: 'その他',
				labelEn: 'Other',
				variant: 'compact',
				span: { md: 6 },
				tools: [],
			};
			other.tools.push(tool);
		} else {
			groups[index].tools.push(tool);
		}
	}
	if (other) groups.push(other);
	return groups.filter((group) => group.tools.length > 0);
}

function ToolsIndexRoute() {
	const { available, planned, reactions, privacyNotice } = Route.useLoaderData();
	const facets = groupByFacets(available);
	return (
		<>
			<PublicNav />
			<Breadcrumbs className={breadcrumbsChrome} />
			<BreadcrumbJsonLd />
			{/* The header is text on Home's ground — the counts are a quiet
			    mono note in the header (the old hero aside repeated the
			    catalogue split as a boxed dl, a second inventory face the
			    entries below already answer). */}
			<main id="main" className={css({ paddingBlock: { base: '6', md: '10' } })}>
				<Container variant="wide">
					<div className={css({ display: 'grid', gap: { base: '6', lg: '8' } })}>
						<header className={css({ display: 'grid', gap: '2' })}>
							<h1 lang="ja" className={css(pageTitle)}>
								ツール
							</h1>
							<p lang="ja" className={css(noteSansMd, { maxWidth: '640px' })}>
								ブラウザだけで動く小さなツールを、開けるものと準備中のものに分けて並べています。各ツールは独立した
								repository で開発し、同じ origin から配信しています。
							</p>
							<p lang="ja" className={css(noteMonoSm)}>
								公開 {available.length} 本 ・ 準備中 {planned.length} 本
							</p>
						</header>
						{available.length === 0 && planned.length === 0 ? (
							<p lang="ja" className={css(noteSansMd)}>
								登録されているツールはまだありません。
							</p>
						) : null}
						{facets.length > 0 ? (
							// The facet enumeration — one section per visit purpose,
							// placed on the 12-column grid by the facet's own span
							// (full-row card facets, half-row row-panels). The facet
							// steps carry no per-entry targets; the entries inside
							// each section do, at their call site below.
							<Grid template="12" gap={{ base: '4', md: '6' }}>
								{facets.map((facet) => (
									<GridItem key={facet.id} span={facet.span}>
										<ToolsFacetSection facet={facet} />
									</GridItem>
								))}
							</Grid>
						) : null}
						{planned.length > 0 ? (
							<PageSection
								rhythm="body"
								labelledBy="tools-planned-heading"
								containerVariant="wide"
							>
								<h2 id="tools-planned-heading" lang="ja" className={facetHeading}>
									<MaterialSymbol
										d={TIMER_PATH}
										size={16}
										className={css({ color: 'text.muted', flexShrink: '0' })}
									/>
									準備中
									<span lang="en" className={css(noteMonoSm)}>
										In preparation · {planned.length} 件
									</span>
								</h2>
								<Panel padding="4" radius="md">
									<Grid as="ul" columns={1} columnGap="6" rowGap="4" className={listResetClassName}>
										{/* The waiting-Tool enumeration — the second unbounded
										    catalogue map of this page. A waiting row is
										    deliberately NOT a link (the prod-smoke row probe
										    treats any anchor on it as a misclassification), so it
										    cannot carry the per-entry pointer the facet maps
										    above bound themselves with. */}
										{planned.map((tool) => (
											<PlannedToolItem key={tool.slug} tool={tool} />
										))}
									</Grid>
								</Panel>
							</PageSection>
						) : null}
						<ReactionsWidget data={reactions} />
						{/* Issue #1298 — the legal pointer is page chrome, not a
						    closing band: `bare` renders the one notice line inside
						    the canonical container instead of a second full-width
						    padded section (same treatment as `about` on #1296). */}
						<div className={css({ paddingBlock: '8' })}>
							<Container>
								<PrivacyNoticeCompact {...privacyNotice} bare />
							</Container>
						</div>
					</div>
				</Container>
			</main>
		</>
	);
}

/**
 * One facet of the catalogue: a white Panel on Home's ground holding the
 * facet's entries. The face follows the facet's role (Issue #1560):
 *
 *   - `featured` — the whole-card face: each entry IS its real screen
 *     (the committed `/tool-previews/*.webp` capture, the identification
 *     mark the visit purpose names first), on the Home card basis (flat
 *     `bg.surface`, radius `md`, the shared control press/hover motion).
 *     The card fills top-down so two cards in a row share their top
 *     alignment; the entry keeps no box of its own beyond the card face
 *     (DS-3 — the panel is the face).
 *   - `compact` — the row face: icon tile + name + fine tag + one-line
 *     purpose + the entry arrow, so a facet with many Tools scans as a
 *     directory instead of repeating the large card.
 *
 * Both faces are one whole-entry `ControlLink` whose accessible name is
 * the entry's own visible text (WCAG 2.2 SC 2.5.3 Label in Name — the
 * `label-content-name-mismatch` defect Issue #718 fixed on the home
 * capability links; the axe scan on `/tools` caught it, Issue #785).
 */
function ToolsFacetSection({ facet }: { facet: ToolFacetGroup }) {
	const featured = facet.variant === 'featured';
	return (
		<PageSection
			rhythm="body"
			labelledBy={`tools-facet-${facet.id}`}
			containerVariant="wide"
		>
			<h2 id={`tools-facet-${facet.id}`} lang="ja" className={facetHeading}>
				<MaterialSymbol
					d={facet.icon}
					size={16}
					className={css({ color: 'text.muted', flexShrink: '0' })}
				/>
				{facet.label}
				<span lang="en" className={css(noteMonoSm)}>
					{facet.labelEn} · {facet.tools.length} 件
				</span>
			</h2>
			{featured ? (
				<Grid as="ul" columns={2} columnGap="4" rowGap="6" className={listResetClassName}>
					{facet.tools.map((tool) => (
						<ToolCard key={tool.slug} tool={tool} href={`/tools/${tool.slug}`} />
					))}
				</Grid>
			) : (
				<Panel padding="4" radius="md">
					<Grid as="ul" columns={1} columnGap="6" rowGap="4" className={listResetClassName}>
						{facet.tools.map((tool) => (
							<ToolRow key={tool.slug} tool={tool} href={`/tools/${tool.slug}`} />
						))}
					</Grid>
				</Panel>
			)}
		</PageSection>
	);
}

const facetHeading = css({
	margin: '0',
	display: 'flex',
	alignItems: 'center',
	gap: '2',
	fontFamily: 'heading',
	fontSize: 'lg',
	fontWeight: '700',
	lineHeight: '1.4',
	color: 'text.default',
});

const cardItem = css(gridMin);

/**
 * The featured card face (Issue #1554 Home basis, as `LinksPage` #1569
 * draws it): flat `bg.surface`, radius `md`, no hairline, no shadow —
 * the shared control interaction contract (`controlMotionClass`: the
 * 150ms step and the 1px activation press) comes from `ControlLink`;
 * the lift is the card's own spring translate. The title underline and
 * the CTA fattening are the hover affordances (Issue #887 — ink +
 * underline instead of a colour repaint).
 */
/** A featured card whose Tool has no committed capture centres its text block. */
const cardLinkStyles = {
	display: 'grid',
	alignContent: 'start',
	gap: '3',
	minWidth: '0',
	padding: '4',
	backgroundColor: 'bg.surface',
	borderRadius: 'md',
	transition: 'translate {durations.spring} {easings.spring}',
	_hover: {
		translate: '0 -3px',
		'& [data-tool-title]': {
			textDecoration: 'underline',
		},
		'& [data-tool-cta]': {
			// Issue #887: the CTA carries a PERMANENT underline (see
			// `cta` below), so hover only fattens it instead of
			// repainting an ink that no longer differs from the body.
			textDecorationThickness: '2px',
		},
	},
	_active: { translate: '0 0' },
} as const;

const cardLink = css(cardLinkStyles);

/**
 * Screenshot box. `width` / `height` attributes reserve the aspect ratio
 * before the bytes arrive (the same CLS rule `PortfolioMedia` documents
 * for Issue #486), the fill is `bg.subtle` rather than a border, and
 * `borderRadius` matches the media primitive. No `srcset`: this
 * repository has no image-variant pipeline, so inventing one here would
 * promise renditions the delivery surface cannot produce.
 */
const previewImage = css({
	display: 'block',
	width: '100%',
	height: 'auto',
	borderRadius: '6px',
	backgroundColor: 'bg.subtle',
});

/** A featured card whose Tool has no committed capture centres its text block. */
const cardLinkTextOnly = css({
	...cardLinkStyles,
	alignContent: 'center',
});

const titleRow = css({
	display: 'flex',
	alignItems: 'center',
	gap: '2',
	minWidth: '0',
});

const toolIcon = css({
	flexShrink: '0',
	color: 'text.muted',
});

const toolTitleBase = css.raw({
	fontFamily: 'heading',
	fontWeight: '700',
	color: 'text.default',
	lineHeight: '1.25',
	letterSpacing: '-0.01em',
	// Declared on the element rather than inside the card's `_hover`
	// block: the offset only has an effect once the hover rule draws the
	// underline, and a static declaration is one plain utility instead of
	// a second compound `:hover [data-tool-title]` selector (~78 B of
	// shared CSS for the same rendering).
	textUnderlineOffset: '3px',
});

const toolTitle = css(toolTitleBase, { fontSize: 'lg' });

const rowTitleText = css(toolTitleBase, { fontSize: 'md' });

const toolDescription = css({
	fontFamily: 'sans',
	fontSize: 'md',
	color: 'text.muted',
	lineHeight: '1.6',
});

/**
 * The card's CTA label. The ink + underline affordance is `linkAccent`
 * (DS-2 — the shared const `shared-styles.ts` owns it; this used to be
 * a byte-identical hand copy), with the label's own layout layered on
 * top. Hover fattening comes from the const's own `_hover` plus the
 * card-level `[data-tool-cta]` rule above.
 */
const cta = css(linkAccent, {
	display: 'inline-flex',
	alignItems: 'center',
	gap: '1',
	fontFamily: 'sans',
	fontSize: 'sm',
	fontWeight: '500',
});

/**
 * One icon tile (the compact row's leading mark), shared by every row.
 * `aspectRatio` (not a fixed block-size declaration) keeps the tile
 * square without pairing the surface fill with a block-size property —
 * the fill is the tile's classification, not a hand-drawn band.
 */
const iconTile = css({
	display: 'grid',
	placeItems: 'center',
	flexShrink: '0',
	width: '9',
	aspectRatio: '1',
	borderRadius: 'sm',
	backgroundColor: 'bg.subtle',
	color: 'text.default',
});

const rowItem = css(gridMin);

const rowLink = css({
	display: 'flex',
	alignItems: 'flex-start',
	gap: '3',
	minWidth: '0',
	paddingBlock: '1',
	_hover: {
		'& [data-tool-title]': {
			textDecoration: 'underline',
		},
	},
});

const rowBody = css({
	display: 'grid',
	gap: '1',
	minWidth: '0',
});

const rowDescription = css({
	fontFamily: 'sans',
	fontSize: 'sm',
	color: 'text.muted',
	lineHeight: '1.6',
});

const rowArrow = css({
	flexShrink: '0',
	marginInlineStart: 'auto',
	color: 'text.muted',
	rotate: '-45deg',
});

function ToolCard({ tool, href }: { tool: ToolIndexEntry; href: string }) {
	const icon = TOOL_ICONS[tool.slug] ?? FALLBACK_TOOL_ICON;
	const preview = TOOL_PREVIEWS[tool.slug];
	// No `data-tool-state` on an OPEN card: the attribute is the disabled
	// marker the prod-smoke row-classification probe reads
	// (`browser/prod/smoke.spec.ts`), and it treats "linked kind" as "carries
	// a /tools/<slug> anchor and NO state attribute". A state value on
	// this row would read there as a misclassified row even though
	// nothing is disabled.
	return (
		<li data-tool-slug={tool.slug} className={cardItem}>
			{/* The accessible name comes from the card's own content, NOT
			    from `aria-labelledby`/`aria-label`. The whole card is the
			    link, so its visible text is the name plus the description
			    plus 「開く」; pinning the name to the name alone is what
			    WCAG 2.2 SC 2.5.3 (Label in Name) forbids — the same
			    `label-content-name-mismatch` defect Issue #718 fixed on
			    the home capability links. The axe scan on `/tools`
			    caught it (Issue #785). */}
			<ControlLink href={href} className={preview ? cardLink : cardLinkTextOnly}>
				{preview ? (
					<img
						alt={preview.alt}
						className={previewImage}
						decoding="async"
						height={preview.height}
						loading="lazy"
						src={preview.src}
						width={preview.width}
					/>
				) : null}
				<span className={titleRow}>
					<MaterialSymbol className={toolIcon} d={icon} size={18} />
					<span data-tool-title className={toolTitle}>
						{tool.display_name}
					</span>
					{TOOL_TAGS[tool.slug] ? (
						<Badge className={css({ flexShrink: '0', fontFamily: 'mono' })}>
							{TOOL_TAGS[tool.slug]}
						</Badge>
					) : null}
				</span>
				<span className={toolDescription}>{tool.description_ja}</span>
				<span data-tool-cta className={cta}>
					開く
					{/* Issue #1298 — `open_in_new` marks that activating the
					    card leaves this index for the Tool's own
					    full-viewport surface, the same affordance an
					    external link carries. */}
					<MaterialSymbol d={OPEN_IN_NEW_PATH} size={16} />
				</span>
			</ControlLink>
		</li>
	);
}

function ToolRow({ tool, href }: { tool: ToolIndexEntry; href: string }) {
	const icon = TOOL_ICONS[tool.slug] ?? FALLBACK_TOOL_ICON;
	// Same no-`data-tool-state` rule as `ToolCard` above.
	return (
		<li data-tool-slug={tool.slug} className={rowItem}>
			<ControlLink href={href} className={rowLink}>
				<span className={iconTile}>
					<MaterialSymbol d={icon} size={20} />
				</span>
				<span className={rowBody}>
					<span className={titleRow}>
						<span data-tool-title className={rowTitleText}>
							{tool.display_name}
						</span>
						{TOOL_TAGS[tool.slug] ? (
							<Badge className={css({ flexShrink: '0', fontFamily: 'mono' })}>
								{TOOL_TAGS[tool.slug]}
							</Badge>
						) : null}
					</span>
					<span className={rowDescription}>{tool.description_ja}</span>
				</span>
				<MaterialSymbol className={rowArrow} d={ARROW_FORWARD_PATH} size={16} />
			</ControlLink>
		</li>
	);
}

function PlannedToolItem({ tool }: { tool: ToolIndexEntry }) {
	const icon = TOOL_ICONS[tool.slug] ?? FALLBACK_TOOL_ICON;
	return (
		<li data-tool-slug={tool.slug} data-tool-state="host_disabled" className={rowItem}>
			<span className={titleRow}>
				<span className={iconTile}>
					<MaterialSymbol d={icon} size={20} />
				</span>
				<span data-tool-title className={rowTitleText}>
					{tool.display_name}
				</span>
				{TOOL_TAGS[tool.slug] ? (
					<Badge className={css({ flexShrink: '0', fontFamily: 'mono' })}>
						{TOOL_TAGS[tool.slug]}
					</Badge>
				) : null}
				{/* `data-tool-badge` is the hook browser/tools/index.spec.ts
				    asserts a host_disabled row by (Issue #195); the
				    visible word stays Japanese. */}
				<Badge
					data-tool-badge="coming-soon"
					className={css({ flexShrink: '0', fontFamily: 'mono', letterSpacing: '0.06em' })}
				>
					準備中
				</Badge>
			</span>
			<span className={rowDescription}>{tool.description_ja}</span>
		</li>
	);
}

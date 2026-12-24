import { createFileRoute } from '@tanstack/react-router';
import { css, cx } from '../../styled-system/css';
import { breadcrumbsChrome } from '../editorial/menu/Breadcrumbs.styles.ts';
import { BreadcrumbJsonLd, Breadcrumbs } from '../editorial/menu/Breadcrumbs.tsx';
import { PageClosing } from '../editorial/primitives/blocks/PageClosing.tsx';
import { PageHero } from '../editorial/primitives/blocks/scaffold/PageHero.tsx';
import { PageSection } from '../editorial/primitives/blocks/scaffold/PageSection.tsx';
import { SectionHeading } from '../editorial/primitives/blocks/scaffold/SectionHeading.tsx';
import { Badge } from '../editorial/primitives/controls/Badge.tsx';
import { ControlLink } from '../editorial/primitives/controls/ControlLink.tsx';
import { Panel } from '../editorial/primitives/feedback/Panel.tsx';
import { Stack, listResetClassName } from '../editorial/primitives/layout/Flow.tsx';
import { Grid } from '../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../editorial/primitives/media/Symbol.tsx';
import {
	EDIT_NOTE_PATH,
	EXTENSION_PATH,
	MAIL_PATH,
} from '../editorial/primitives/media/materialSymbolNavPaths.ts';
import { OPEN_IN_NEW_PATH } from '../editorial/primitives/media/materialSymbolPaths.ts';
import {
	CALCULATE_PATH,
	CODE_PATH,
	FUNCTIONS_PATH,
	HISTORY_EDU_PATH,
	KEYBOARD_PATH,
	MENU_BOOK_PATH,
	MIC_PATH,
	MOTION_PATH,
	MOVIE_PATH,
	PALETTE_PATH,
	QR_CODE_2_PATH,
	TEXT_FIELDS_PATH,
	TIMER_PATH,
} from '../editorial/primitives/media/materialSymbolToolPaths.ts';
import { cardTitleClassName } from '../editorial/primitives/type/card-title.ts';
import {
	bodySansMd,
	eyebrowMonoSm,
	eyebrowMonoXs,
	noteSansMdPlain,
	noteSansSm,
	sizeTitle,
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
 * non-interactive item with a 「準備中」 badge.
 *
 * Issue #785 (owner instruction 2026-11-01) rebuilt the page twice; the
 * owner re-reviewed the released build on 2026-12-24 and rejected that
 * result from the other side: 「ツールカードが独立しておらず、説明が冗長、
 * コンテンツ幅が狭く一覧の利用目的を満たさない」. Issue #1560 rebuilds it
 * around the page's actual job — find a tool at a glance, open it:
 *
 *   - The intro is one line. The old hero spent a paragraph on
 *     "each Tool is an independent repository, served from the same
 *     origin" — build facts a visitor cannot act on — plus a
 *     CATALOGUE sidebar whose two counts the manifest already makes
 *     visible (every tile is available, so the split was a
 *     restatement).
 *   - The list runs on the WIDE page canvas (`containerVariant="wide"`,
 *     the #1657 coordinate): three tiles at `lg` instead of two inside
 *     the 800 px reading measure. A catalogue is an index surface, not
 *     long-form prose.
 *   - Each tile is an INDEPENDENT card: its own surface, hairline and
 *     radius on the `<li>`, so neighbours have a boundary and the gap
 *     reads as separation. The owner asked for this explicitly after
 *     the borderless pass; the §4.4 "never enclose" reading applies to
 *     prose lists, not to a grid of eleven screens.
 *   - The tile carries the real screen (every shipped Tool has a
 *     committed preview), the name, one clamped line of purpose and
 *     the category word. No 「開く」 label and no open-in-new glyph:
 *     the whole tile is the link, and a control that repeats what the
 *     card already says is the redundancy the review named.
 *   - 「準備中」 stays a separate band of NON-interactive tiles on a
 *     quieter surface: nothing there is a link, so nothing there can
 *     look pressable.
 */
export const TOOLS_INDEX_REACTIONS_TARGET = 'tools-index';

export const Route = createFileRoute('/tools/')({
	loader: async () => {
		// Issue #1005: the manifest read lives behind the server
		// boundary (`src/tools/public.ts`) — the client bundle and the
		// hydration payload only ever see `ToolIndexEntry` card fields.
		const { available, planned } = await listToolIndexEntries();
		const [reactions, privacyNotice] = await Promise.all([
			getHomeReactions({
				data: { target: TOOLS_INDEX_REACTIONS_TARGET },
			}),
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
 * Category tags (Issue #1298 — the audit's 「カテゴリ手がかりなし」
 * finding). The manifest carries no category field, so the tags are a
 * committed editorial classification living with the page that draws
 * them — same pattern as `TOOL_ICONS` above. A slug missing from the
 * map renders no tag rather than a guessed one.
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
 * used to stop on 「読み込み中…」 (an opaque-origin frame is denied
 * every storage API) and had no image here. ADR-0020 removed that
 * sandbox, so the current frame runs on the host origin; the Tool also
 * no longer uses browser storage at all (rebuildup/readmark ADR-0008),
 * the screen is real, and the capture is committed like any other.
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
		// width is that box scaled by 1200/1440. Restoring the chrome
		// (Issue #785) changed this ratio; the numbers here are the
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
		// 1440 × 900 context, scaled to 1200 px wide. The numbers are
		// the committed file's real dimensions (measured), so a stale
		// pair cannot reserve the wrong box and shift the card on load.
		width: 1200,
		height: 669,
	},
	'color-palette': {
		// Same namespace reasoning as the entries above: a host-rendered
		// thumbnail must not sit inside the Tool's own artifact tree.
		src: '/tool-previews/color-palette.webp',
		alt: 'Color Palette Generator の初期画面。左に Algorithm & Limits の設定欄（Algorithm / Count / Sort By と Hue・Sat スライダー）と Saved Palettes（No saved palettes.）、右に Generate Colors と Save Palette のボタン、Generated Palette（Click "Generate Colors" to begin.）と Export がある。',
		// The capture is the Tool FRAME's box at the script's
		// 1440 × 900 context, scaled to 1200 px wide. The numbers are
		// the committed file's real dimensions (measured), so a stale
		// pair cannot reserve the wrong box and shift the card on load.
		width: 1200,
		height: 669,
	},
	'qr-generator': {
		// Same namespace reasoning as the entries above: a host-rendered
		// thumbnail must not sit inside the Tool's own artifact tree.
		src: '/tool-previews/qr-generator.webp',
		alt: 'QR Generator の画面。左に入力設定・QRパラメータ・色の設定、右に生成結果パネル（初期状態はデータなし）が並ぶ。',
		// The capture is the Tool FRAME's box at the script's
		// 1440 × 900 context, scaled to 1200 px wide. The numbers are
		// the committed file's real dimensions (measured), so a stale
		// pair cannot reserve the wrong box and shift the card on load.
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

function ToolsIndexRoute() {
	const { available, planned, reactions, privacyNotice } = Route.useLoaderData();
	return (
		<>
			<Breadcrumbs className={breadcrumbsChrome} />
			<BreadcrumbJsonLd />
			{/* Issue #1560 — a `<main>` landmark, like every other public
			    page: the sections and the closing band are one main region,
			    and the breadcrumb chain stays chrome above it. */}
			<main id="main">
				{/* Issue #1560 — one line, then the tiles. The old hero spent a
			    paragraph on repository / same-origin facts and a CATALOGUE
			    sidebar on two counts the tiles already make visible. */}
				<PageSection
					labelledBy="tools-hero-title"
					containerVariant="wide"
					data-section="tools"
					rhythm="hero"
				>
					<Stack gap="2" className={css({ maxWidth: 'measure' })}>
						<span className={css(eyebrowMonoSm, { color: 'text.muted' })}>
							Tools · {available.length} 個
						</span>
						<h1
							id="tools-hero-title"
							className={css(sizeTitle, {
								fontFamily: 'heading',
								fontWeight: '700',
								lineHeight: '1.25',
								color: 'text.default',
								margin: '0',
								textWrap: 'balance',
							})}
						>
							ツール
						</h1>
						<p lang="ja" className={css(bodySansMd, { margin: '0', textWrap: 'pretty' })}>
							ブラウザだけで動く小さなツール。タイルを選ぶと、そのまま開きます。
						</p>
					</Stack>
				</PageSection>
				{available.length === 0 && planned.length === 0 ? (
					<PageSection containerVariant="wide">
						<p className={css(noteSansMdPlain)}>登録されているツールはまだありません。</p>
					</PageSection>
				) : null}
				{available.length > 0 ? (
					<PageSection labelledBy="tools-available-heading" containerVariant="wide">
						<SectionHeading id="tools-available-heading" title="使えるツール" />
						<Grid
							as="ul"
							columns={3}
							gap="6"
							equalRows
							className={cx(listResetClassName, css({ marginBlockStart: '6' }))}
						>
							{available.map((tool) => (
								<ToolTile key={tool.slug} tool={tool} />
							))}
						</Grid>
					</PageSection>
				) : null}
				{planned.length > 0 ? (
					<PageSection labelledBy="tools-planned-heading" tone="sunken" containerVariant="wide">
						<SectionHeading
							id="tools-planned-heading"
							title="準備中"
							description="公開に向けて準備しているツール。ここはまだ開けません。"
						/>
						<Grid
							as="ul"
							columns={3}
							gap="6"
							equalRows
							className={cx(listResetClassName, css({ marginBlockStart: '6' }))}
						>
							{planned.map((tool) => (
								<PlannedToolTile key={tool.slug} tool={tool} />
							))}
						</Grid>
					</PageSection>
				) : null}
				{/* Issue #1657 — the page end is the shared closing band. */}
				<PageClosing
					reactions={<ReactionsWidget data={reactions} />}
					notice={<PrivacyNoticeCompact {...privacyNotice} bare />}
				/>
			</main>
		</>
	);
}

/**
 * The tile is a `Panel` (C-5): a boxed `<li>` is the exact shape the
 * contract forbids — "a box is reserved for blocks that qualify as
 * §4.4 cards, and those render as Grid+Panel, never as a styled
 * `<li>`". A Tool tile qualifies twice over: it is an INTERACTION
 * (the whole card opens the Tool) and a CLASSIFICATION (a screen plus
 * a category word), and the owner asked for the enclosure after the
 * borderless pass: 「隣との境界と間隔が明確」.
 *
 * The list item stays a bare, chromeless `<li>` so list semantics and
 * the `[data-tool-slug]` hooks keep working; the Panel inside it owns
 * the surface, the hairline and the radius.
 */
const tilePanel = css({
	height: '100%',
	transitionProperty: 'border-color',
	transitionDuration: 'control',
	_hover: { borderColor: 'border.strong' },
	_focusWithin: { borderColor: 'border.focus' },
});

/** The planned tile is the same box, quieter, and never a control. */
const plannedPanel = css({
	height: '100%',
	// A dashed edge is the one non-colour signal that says "not a
	// control" without tinting the whole card a "disabled" grey.
	borderStyle: 'dashed',
});

/** The list item is chromeless; the Panel draws the card (C-5). */
const tileItem = css({ display: 'flex', minWidth: '0', height: '100%' });

/** The anchor fills the tile; layout only, no control chrome (C-6). */
const tileLink = css({
	display: 'flex',
	flexDirection: 'column',
	gap: '3',
	flexGrow: '1',
	minWidth: '0',
	borderRadius: 'sm',
	textDecoration: 'none',
	color: 'text.default',
});

/** The screen, at the ratio the committed captures were taken (1200×669). */
const tileFrame = css({
	display: 'block',
	width: '100%',
	aspectRatio: '16 / 9',
	objectFit: 'cover',
	borderRadius: 'sm',
	backgroundColor: 'bg.subtle',
});

/** No capture: the glyph face keeps the tile's rhythm instead of a hole. */
const tileIconFace = css({
	display: 'grid',
	placeItems: 'center',
	width: '100%',
	aspectRatio: '16 / 9',
	borderRadius: 'sm',
	backgroundColor: 'bg.subtle',
	color: 'text.muted',
});

const tileBody = css({
	display: 'flex',
	flexDirection: 'column',
	gap: '1',
	minWidth: '0',
});

const tileTitle = cx(
	cardTitleClassName,
	css({
		// Two lines, not one: a Tool name is the thing the visitor is
		// scanning for, and `商` truncated to `商…` is unreadable. The
		// clamp keeps the grid's rhythm without renaming the Tool.
		lineClamp: '2',
		overflowWrap: 'anywhere',
	}),
);

const tilePurpose = css(noteSansSm, { lineClamp: '2', overflowWrap: 'anywhere' });

const tileTag = css(eyebrowMonoXs, { color: 'text.muted' });

function ToolTile({ tool }: { tool: ToolIndexEntry }) {
	const icon = TOOL_ICONS[tool.slug] ?? FALLBACK_TOOL_ICON;
	const preview = TOOL_PREVIEWS[tool.slug];
	// No `data-tool-state` on an OPEN tile: the attribute is the disabled
	// marker the prod-smoke row-classification probe reads
	// (`tests/browser/prod/smoke.spec.ts`), and it treats "linked kind"
	// as "carries a /tools/<slug> anchor and NO state attribute".
	return (
		<li data-tool-slug={tool.slug} className={tileItem}>
			<Panel variant="surface" frame radius="lg" padding="3" className={tilePanel}>
				{/* The accessible name is the tile's own content (name + purpose
				    + category): WCAG 2.2 SC 2.5.3 forbids pinning a label that
				    is not part of the visible text (Issue #785 / #718). */}
				<ControlLink href={`/tools/${tool.slug}`} className={tileLink}>
					{preview ? (
						<img
							alt={preview.alt}
							className={tileFrame}
							decoding="async"
							height={preview.height}
							loading="lazy"
							src={preview.src}
							width={preview.width}
						/>
					) : (
						<span className={tileIconFace}>
							<MaterialSymbol d={icon} size={28} />
						</span>
					)}
					<span className={tileBody}>
						<span data-tool-title className={tileTitle}>
							{tool.display_name}
						</span>
						<span lang="ja" className={tilePurpose}>
							{tool.description_ja}
						</span>
						{TOOL_TAGS[tool.slug] ? <span className={tileTag}>{TOOL_TAGS[tool.slug]}</span> : null}
					</span>
				</ControlLink>
			</Panel>
		</li>
	);
}

function PlannedToolTile({ tool }: { tool: ToolIndexEntry }) {
	const icon = TOOL_ICONS[tool.slug] ?? FALLBACK_TOOL_ICON;
	return (
		<li data-tool-slug={tool.slug} data-tool-state="host_disabled" className={tileItem}>
			<Panel variant="subtle" radius="lg" padding="3" className={plannedPanel}>
				<span className={tileIconFace}>
					<MaterialSymbol d={icon} size={28} />
				</span>
				<span className={tileBody}>
					<span className={tileTitle}>{tool.display_name}</span>
					<span lang="ja" className={tilePurpose}>
						{tool.description_ja}
					</span>
					<span className={css({ display: 'flex', gap: '2', alignItems: 'center' })}>
						{TOOL_TAGS[tool.slug] ? <span className={tileTag}>{TOOL_TAGS[tool.slug]}</span> : null}
						{/* `data-tool-badge` is the hook tests/browser/tools/index.spec.ts
					    asserts a host_disabled tile by (Issue #195); the visible
					    word stays Japanese. */}
						<Badge data-tool-badge="coming-soon" className={css({ fontFamily: 'mono' })}>
							準備中
						</Badge>
					</span>
				</span>
			</Panel>
		</li>
	);
}

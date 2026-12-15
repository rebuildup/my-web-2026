import { Link, createFileRoute } from '@tanstack/react-router';
import { css } from '../../styled-system/css';
import {
	FieldLog,
	FieldSection,
	FigStamp,
	MeltyResearcher,
	SpecimenSheet,
	Tape,
} from '../editorial/field-notes';
import { PublicNav } from '../editorial/menu';
import { breadcrumbsChrome } from '../editorial/menu/Breadcrumbs.styles.ts';
import { BreadcrumbJsonLd, Breadcrumbs } from '../editorial/menu/Breadcrumbs.tsx';
import { PageSection } from '../editorial/primitives/blocks/PageSection.tsx';
import { Badge } from '../editorial/primitives/controls/Badge.tsx';
import { Container } from '../editorial/primitives/layout/Container.tsx';
import { listResetClassName } from '../editorial/primitives/layout/Flow.tsx';
import { Grid } from '../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../editorial/primitives/media/Symbol.tsx';
import { OPEN_IN_NEW_PATH } from '../editorial/primitives/media/materialSymbolPaths.ts';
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
	ledeSansLg,
	noteMonoSm,
	noteSansMdPlain,
	pageTitleFlush,
} from '../editorial/primitives/type/shared-styles.ts';
import { PrivacyNoticeCompact } from '../home/privacy/compact.tsx';
import { getCompactPrivacyNotice } from '../home/privacy/load';
import { getHomeReactions } from '../home/public';
import { ReactionsWidget } from '../home/reactions/widget';
import { listToolIndexEntries } from '../tools/public';
import type { ToolIndexEntry } from '../tools/public';

/**
 * `/tools` — the Tool Registry index (Issues #195, #300, #785).
 *
 * Issue #195 (2026-09-29) flipped the show-all policy: the index lists
 * every manifest entry, not just the embeddable subset, so a visitor
 * sees the whole roadmap. `host_disabled` Tools render as a
 * non-interactive item with a 「準備中」 badge.
 *
 * Issue #785 (owner instruction 2026-11-01) rebuilt the page twice. The
 * first pass restored the page chrome and turned each row into a link;
 * the owner rejected that layout (「ツールの表示のさせ方が悪い。ダサい。
 * むしろ分かりづらいため、現在の縦積みからグリッドシステムにのせかえた
 * 方がいい。画像の使い方が下手。バランスが悪い。」), so the shipped
 * arrangement is:
 *
 *   - The page sits on the documented section grid — `Container`, then
 *     `SectionHeading` (`src/editorial/layout-system.md` §3). No second
 *     grid is invented here.
 *   - The two kinds of Tool are two surfaces, because they answer two
 *     different questions. 「使えるツール」 is the decision surface:
 *     the hero's contact sheet (`SpecimenSheet`, round-3 review) —
 *     one tile per Tool carrying a cropped preview, the catalogue
 *     number, the name, the tag and a short purpose, the whole tile
 *     a link. 「準備中」 is the roadmap: a denser 2-column list with
 *     no links and no images.
 *   - A screenshot appears only where it is true of the WHOLE group.
 *     `readmark` had none while Issue #786 left its frame on
 *     「読み込み中…」 (the then-sandboxed frame was denied every storage
 *     API):
 *     a picture of a broken screen is worse than no picture, and the
 *     owner's rule is that an image may not be faked. The fix was the
 *     upstream storage-free redesign (rebuildup/readmark ADR-0008 —
 *     no browser storage at all), which made its screen real again, so
 *     the capture script shoots it like any other target. The
 *     no-image branch still exists: the text block is vertically
 *     centred so a grid row stays even without one.
 *
 * Layout — the card grid is `repeat(2, minmax(0, 1fr))` with the 24 px
 * gutter and the 40 px row beat the other public surfaces use
 * (`src/home/capabilities/grid.tsx`), and `grid-auto-rows: 1fr` so two
 * cards never have two different heights. Borders, shadows and
 * background tinting are not used to draw a card: `layout-system.md` §1
 * and §4 forbid a bordered box on a public surface, and design #764
 * measured that the 1 px border is what made the old surfaces read as
 * "card grid" rather than editorial whitespace.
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
 * `scripts/capture-tool-previews.mjs` and recorded in
 * `quality/asset-license-inventory.json`; the alt text describes the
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
		// with the copied one exactly (`scripts/sync-cf-build-output.mjs`,
		// `scripts/verify-cf-build-output.mjs`), so a host-rendered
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
		alt: 'Pomodoro の実行中の画面。暗い背景の中央に円形のタイマーリングとカウントダウン表示（14:58.80 のように減っている）、上部に「WARM UP」のフェーズ表示、下部にスケジュールの進行表示とドックのボタンが並ぶ。',
		// Round-3 follow-up (Issue #1266): re-captured at the pinned
		// release-pinned widget layout — the previous artefact predated the
		// re-pin and showed only the ring's arc with the countdown cut
		// off. The frame is the full `100dvh` viewport since #911, so
		// the committed file is 1200 × 750 (the 669 px siblings were
		// captured while chrome still subtracted from the frame).
		width: 1200,
		height: 750,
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
 * The entry's right column carries the catalogue's own SPLIT, not a
 * second list of it (Issue #1298 — the audit's 「hero の INVENTORY
 * sidebar が直後の全件リストと重複」 finding): two counts answer
 * "how big is the shelf and how is it divided" without repeating the
 * names the cards below already carry with screenshots.
 */
function ToolCounts({
	available,
	planned,
}: {
	readonly available: readonly ToolIndexEntry[];
	readonly planned: readonly ToolIndexEntry[];
}) {
	/* The two rows are written out, not mapped: the catalogue split is a
	   fixed pair, and C-8 counts every map call in this file against the
	   enumeration allowlist. */
	return (
		<dl
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '2',
				margin: '0',
			})}
		>
			<CountRow label="Available" count={available.length} />
			<CountRow label="In preparation" count={planned.length} />
		</dl>
	);
}

function CountRow({
	label,
	count,
}: {
	readonly label: string;
	readonly count: number;
}) {
	return (
		<div
			className={css({
				display: 'flex',
				alignItems: 'baseline',
				justifyContent: 'space-between',
				gap: '4',
				paddingBlock: '2',
				borderBottomWidth: '1px',
				borderBottomStyle: 'solid',
				borderBottomColor: 'border.subtle',
			})}
		>
			<dt
				className={css({
					fontFamily: 'mono',
					// Vision-review fix (Issue #1266 v2): the catalogue
					// split is the hero's quick answer — `sm` + default
					// ink keeps it readable at a glance.
					fontSize: 'sm',
					letterSpacing: '0.08em',
					textTransform: 'uppercase',
					color: 'text.default',
				})}
			>
				{label}
			</dt>
			<dd
				className={css({
					margin: '0',
					fontFamily: 'mono',
					fontSize: 'lg',
					fontWeight: '600',
					fontVariantNumeric: 'tabular-nums',
					color: 'text.default',
				})}
			>
				{count}
			</dd>
		</div>
	);
}

/**
 * The catalogue number a Tool carries everywhere it appears —
 * `T.01`…`T.nn` in the field tray above AND on the card below, so the
 * two surfaces read as one register (Issue #1266 design review).
 */
function toolNumber(index: number): string {
	return `T.${String(index).padStart(2, '0')}`;
}

/**
 * The contact sheet (round-3 review, Issue #1266): EVERY available
 * Tool is one tile on the mounted sheet — a cropped preview of the
 * real capture (or the typographic plate when no capture exists —
 * an image may never be faked), the catalogue number `T.n`, the
 * icon, the name, the category tag and a two-line purpose, all
 * inside the same `<a>` to the Tool's own `/tools/<slug>` page.
 *
 * This is the merge the review asked for: the old hero preview band
 * (screens only, no names-as-choices) and the lower card grid
 * (names-as-choices, no screen comparison) listed the same tools
 * twice. On the sheet they are ONE surface — 見比べる場所と選ぶ場所を
 * 一つに — so the sheet is both the page's protagonist and its
 * entry point. Tiles keep `data-tool-slug` on the `<li>` and
 * `data-tool-state` off (the same prod-smoke classification rule
 * `ToolCard` documented: a state attribute on an open row would read
 * as a misclassified row).
 *
 * The `<img>` is decorative (`alt=""`): the tile's own text carries
 * the Tool's name and purpose, and the capture's descriptive alt
 * still ships inside the Tool's own page. `loading="lazy"` — the
 * sheet sits below the lede, so the captures stream in as the reader
 * reaches them; `width` / `height` attributes still reserve each
 * frame's box before the bytes arrive (the same CLS rule the cards
 * documented).
 */
function ToolContactSheet({
	available,
}: {
	readonly available: readonly ToolIndexEntry[];
}) {
	if (available.length === 0) return null;
	return (
		<SpecimenSheet
			eyebrow="CONTACT SHEET — TOOL TRAY"
			title="使えるツール / Available"
			titleLevel="h2"
			titleId="tools-available-heading"
			meta={`${available.length} specimens`}
			fig="FIG.01"
			scale
		>
			<Grid as="ul" columns={3} gap="4" className={listResetClassName}>
				{available.map((tool, index) => (
					<ToolTile key={tool.slug} tool={tool} index={index + 1} />
				))}
			</Grid>
		</SpecimenSheet>
	);
}

/**
 * One tile of the contact sheet. The preview frame is a fixed `4 / 3`
 * window with `object-fit: cover` anchored at the top, so each tile
 * shows the capture's operation surface (controls, first result)
 * rather than the whole screen shrunk to a stamp — the crop IS the
 * comparison the review asked the sheet to make. A Tool without a
 * committed capture mounts the typographic plate instead (icon on
 * the stock ground), never a placeholder image.
 */
function ToolTile({ tool, index }: { tool: ToolIndexEntry; index: number }) {
	const icon = TOOL_ICONS[tool.slug] ?? FALLBACK_TOOL_ICON;
	const preview = TOOL_PREVIEWS[tool.slug];
	const tag = TOOL_TAGS[tool.slug];
	return (
		<li data-tool-slug={tool.slug} className={css(gridMin)}>
			{/* The accessible name comes from the tile's own content,
			    NOT from `aria-labelledby`/`aria-label` — the same
			    WCAG 2.2 SC 2.5.3 (Label in Name) rule `ToolCard`
			    documented: visible text is name + purpose + 「開く」. */}
			<Link to="/tools/$slug" params={{ slug: tool.slug }} className={tileLink}>
				<span className={tileFrame}>
					{preview ? (
						<img
							alt=""
							aria-hidden="true"
							className={tileImage}
							decoding="async"
							height={preview.height}
							loading="lazy"
							src={preview.src}
							width={preview.width}
						/>
					) : (
						<span className={tilePlate} aria-hidden="true">
							<MaterialSymbol d={icon} size={30} />
						</span>
					)}
				</span>
				<span className={tileBody}>
					<span className={titleRow}>
						{/* The catalogue number ties this tile to its
						    specimen number in the sheet header. */}
						<FigStamp fig={toolNumber(index)} />
						<MaterialSymbol className={toolIcon} d={icon} size={16} />
						<span data-tool-title className={toolTitle}>
							{tool.display_name}
						</span>
						{tag ? (
							<Badge className={css({ flexShrink: '0', fontFamily: 'mono' })}>{tag}</Badge>
						) : null}
					</span>
					<span className={toolDescription}>{tool.description_ja}</span>
					<span data-tool-cta className={cta}>
						開く
						{/* Issue #1298 — `open_in_new` marks that activating
						    the tile leaves this index for the Tool's own
						    full-viewport surface, the same affordance an
						    external link carries. */}
						<MaterialSymbol d={OPEN_IN_NEW_PATH} size={16} />
					</span>
				</span>
			</Link>
		</li>
	);
}

function ToolsIndexRoute() {
	const { available, planned, reactions, privacyNotice } = Route.useLoaderData();
	return (
		<FieldLog>
			<PublicNav />
			<Breadcrumbs className={breadcrumbsChrome} />
			<BreadcrumbJsonLd />
			{/* Issue #1341 — media-band hero (hero-protagonist vocabulary
			    §3.2/§3.4), re-vocabularied by the round-3 review
			    (Issue #1266): the page's protagonist is the tool
			    catalogue's own media, so the entry leads with the
			    CONTACT SHEET — every available Tool as one tile that
			    is both the screen comparison and the link into the
			    Tool's own page (the old band + lower card grid are
			    merged into it). The counts stay — they answer "how big
			    is the shelf" without repeating names. Tiles render for
			    every available Tool: a committed capture mounts the
			    cropped preview, and a Tool without one mounts the
			    typographic plate (an image may never be faked). */}
			<PageSection rhythm="hero" hero="statement" labelledBy="tools-hero-title">
				{/* Issue #1266 v2 — the catalogue entry carries the same
				    specimen grammar as every other field log: tape on the
				    corner of the shelf label. */}
				<div className={css({ position: 'relative' })}>
					<Tape position="top-right" rotate={5} width="72px" />
					{/* Same round-3 fix as the Previews band label: the page
				    stamp reads on the secondary ink, not muted. */}
					<p className={css({ ...noteMonoSm, color: 'mono.ink.secondary' })}>Tools</p>
					<h1 id="tools-hero-title" className={css({ ...pageTitleFlush, marginBlockStart: '4' })}>
						ツール
					</h1>
					<p className={css({ ...ledeSansLg, marginBlockStart: '6', maxWidth: '640px' })}>
						ブラウザだけで動く小さなツールを、開けるものと準備中のものに分けて並べています。各ツールは独立した
						repository で開発し、同じ origin から配信しています。
					</p>
					<div className={css({ marginBlockStart: '8', maxWidth: '20rem' })}>
						<ToolCounts available={available} planned={planned} />
					</div>
					{/* Round-3 review (Issue #1266): the contact sheet is
					    the protagonist AND the entry point — every tile
					    carries a cropped preview, the catalogue number,
					    the name and a short purpose, and links out to
					    the Tool's own page. The lower card grid that used
					    to re-list the same tools is merged INTO this
					    sheet: 見比べる場所と選ぶ場所を一つに. */}
					<ToolContactSheet available={available} />
					{/* Issue #1266 v2 vision review — the field-notes grammar
				    reaches this page as the researcher's observation
				    kit: Melty stationed at the shelf of specimens the
				    catalogue just showed. Decorative (`aria-hidden`
				    inside the component). */}
					<div className={css({ marginBlockStart: '8', maxWidth: '24rem' })}>
						<MeltyResearcher pose="record" fig="KIT.01" caption="調査員 MELTY — FIELD KIT" />
					</div>
				</div>
			</PageSection>
			{available.length === 0 && planned.length === 0 ? (
				<PageSection>
					<p className={css(noteSansMdPlain)}>登録されているツールはまだありません。</p>
				</PageSection>
			) : null}
			{planned.length > 0 ? (
				<FieldSection
					labelledBy="tools-planned-heading"
					eyebrow="CH.01 — Planned"
					title="準備中"
					description="公開に向けて準備しているツールです。開けるようになるまで、分かっている内容だけを載せています。"
					fig="FIG.02"
				>
					<Grid
						as="ul"
						columns={2}
						columnGap="6"
						rowGap="6"
						equalRows
						className={listResetClassName}
					>
						{planned.map((tool) => (
							<PlannedToolItem key={tool.slug} tool={tool} />
						))}
					</Grid>
				</FieldSection>
			) : null}
			{/* Design-fix round (Issue #1266): the widget rendered bare
			    inside `FieldLog`, so its left edge sat on the viewport
			    while every section above aligns to the canonical
			    measure. It now shares the body margins. */}
			<div className={css({ paddingBlock: '8' })}>
				<Container>
					<ReactionsWidget data={reactions} />
				</Container>
			</div>
			{/* Issue #1298 — the legal pointer is page chrome, not a
			    closing band: `bare` renders the one notice line inside
			    the canonical container instead of a second full-width
			    padded section (same treatment as `about` on #1296). */}
			<div className={css({ paddingBlock: '8' })}>
				<Container>
					<PrivacyNoticeCompact {...privacyNotice} bare />
				</Container>
			</div>
		</FieldLog>
	);
}

/**
 * The whole tile is the link. `height: 100%` lets it fill the `1fr`
 * row track, so tiles in a row share one height even when one has a
 * preview and its neighbour mounts the typographic plate.
 *
 * No background, border or shadow on the LINK itself: the affordance
 * is the 「開く」 label underlined at rest (Issue #887 — `text.accent`
 * is ink, so colour can no longer say "this is a link"), the title
 * underline on hover, and the focus ring — `layout-system.md` §5
 * forbids communicating state by tinting something that then looks
 * like a card. The FIELD NOTE paper the tile sits on (`FieldPaper`
 * inside `SpecimenSheet`) carries the sheet grammar; the tile does
 * not re-draw a second box.
 */
const tileLink = css({
	height: '100%',
	minWidth: '0',
	display: 'flex',
	flexDirection: 'column',
	gap: '3',
	color: 'inherit',
	textDecoration: 'none',
	borderRadius: 'sm',
	_focusVisible: {
		outline: '2px solid {colors.border.focus}',
		outlineOffset: '4px',
	},
	_hover: {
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
});

/**
 * The tile's preview window — a fixed `4 / 3` plate. The captures are
 * ~16/9, so `object-fit: cover` anchored at the top crops the frame's
 * bottom band and shows the operation surface at tile scale; the
 * `width` / `height` attributes on the `<img>` still reserve the
 * source aspect ratio while the frame itself is sized by CSS (no
 * CLS either way — the frame's box is what layout depends on).
 */
const tileFrame = css({
	display: 'block',
	aspectRatio: '4 / 3',
	overflow: 'hidden',
	borderRadius: 'sm',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	backgroundColor: 'note.stock',
});

const tileImage = css({
	display: 'block',
	width: '100%',
	height: '100%',
	objectFit: 'cover',
	objectPosition: 'top',
});

/**
 * The typographic plate a preview-less Tool mounts: the glyph at
 * plate scale on the stock ground, so the tile keeps the sheet's
 * rectangle without faking a screenshot.
 */
const tilePlate = css({
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'center',
	width: '100%',
	height: '100%',
	color: 'text.muted',
});

const titleRow = css({
	display: 'flex',
	alignItems: 'center',
	flexWrap: 'wrap',
	gap: '2',
	rowGap: '1',
	minWidth: '0',
});

const toolIcon = css({
	flexShrink: '0',
	color: 'text.muted',
});

const toolTitle = css({
	fontFamily: 'heading',
	fontSize: 'xl',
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

const toolDescription = css({
	fontFamily: 'sans',
	fontSize: 'sm',
	color: 'text.muted',
	lineHeight: '1.6',
	// The tile's purpose is a SHORT purpose (round-3 review): two
	// lines of the manifest description, clamped so every tile in the
	// sheet keeps one height regardless of copy length.
	lineClamp: '2',
});

const cta = css({
	display: 'inline-flex',
	alignItems: 'center',
	gap: '1',
	fontFamily: 'sans',
	fontSize: 'sm',
	fontWeight: '500',
	// Issue #887: `text.accent` is INK, so the CTA earns its link
	// affordance from a permanent underline (offset so it clears the
	// Japanese glyphs) rather than from a hue. Hover fattens it.
	color: 'text.accent',
	textDecoration: 'underline',
	textUnderlineOffset: '0.18em',
	textDecorationThickness: '1px',
});

/** The tile's text column under the preview frame. */
const tileBody = css({
	flex: '1 1 0%',
	minWidth: '0',
	display: 'flex',
	flexDirection: 'column',
	gap: '2',
});

const plannedItem = css({
	display: 'flex',
	flexDirection: 'column',
	gap: '2',
	minWidth: '0',
	paddingBlock: '1',
});

const plannedTitle = css({
	fontFamily: 'heading',
	fontSize: 'lg',
	fontWeight: '700',
	color: 'text.default',
	lineHeight: '1.3',
	letterSpacing: '-0.01em',
});

const plannedDescription = css({
	fontFamily: 'sans',
	fontSize: 'sm',
	color: 'text.muted',
	lineHeight: '1.6',
});

function PlannedToolItem({ tool }: { tool: ToolIndexEntry }) {
	const icon = TOOL_ICONS[tool.slug] ?? FALLBACK_TOOL_ICON;
	return (
		<li data-tool-slug={tool.slug} data-tool-state="host_disabled" className={plannedItem}>
			<span className={titleRow}>
				<MaterialSymbol className={toolIcon} d={icon} size={18} />
				<span className={plannedTitle}>{tool.display_name}</span>
				{TOOL_TAGS[tool.slug] ? (
					<Badge className={css({ flexShrink: '0', fontFamily: 'mono' })}>
						{TOOL_TAGS[tool.slug]}
					</Badge>
				) : null}
				{/* `data-tool-badge` is the hook e2e/tools-index.spec.ts
				    asserts a host_disabled row by (Issue #195); the
				    visible word stays Japanese. */}
				<Badge
					data-tool-badge="coming-soon"
					className={css({ flexShrink: '0', fontFamily: 'mono', letterSpacing: '0.06em' })}
				>
					準備中
				</Badge>
			</span>
			<span className={plannedDescription}>{tool.description_ja}</span>
		</li>
	);
}

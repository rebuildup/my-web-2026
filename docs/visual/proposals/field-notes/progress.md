# FIELD NOTES（観察帖）— 実装進捗

Issue #1266 / proposal K。ブランチ `1266-proposal-k`、worktree `my-web-2026-1266k`。

## 完了

- `note.*` セマンティックトークン追加（`src/editorial/semantic-tokens.ts`）:
  `paper` / `stock` / `grid` / `margin` / `tape` / `flag.{important,reference,done}`。
  light = コピー紙 + 赤罫線、dark = 「暗い実験ノート」。flag は必ず文字と併記（WCAG 1.4.1）。
- 生成テクスチャ `public/v2/k/`（grid-light/dark, grain, stitch-light/dark,
  tape-light/dark, arrow-sketch）を手書き SVG でコミット。
  `quality/asset-license-inventory.json` に `field-notes-textures` レコード追加
  （repository-generated / MIT、監査 PASS）。
- `src/editorial/field-notes/` ビジュアルキット新設（display-only、binding/route 非依存）:
  - `FieldLog` — ノート地面（紙色 + 方眼 + grain + 製本スパイン。`viewport={false}` で高さいっぱいを譲れる）
  - `FieldSection` / `FieldHeading` — 章見出し文法（`CH.n —` eyebrow + FIG スタンプ）
  - `FieldPaper` / `Tape` / `FigStamp` / `MarginNote` — 台紙・マスキングテープ・図版番号・欄外注
  - `ObservationEntry` — 採取日 → 観察 → 考察 の 3 拍カード
  - `SpecimenFigure` — 切り抜き写真（テープ + FIG + 欄外注 + sketch 矢印）
  - `Postcard` — 葉書面（連絡先 CTA 用）
  - `MeltyResearcher` — 調査員 Melty の inline ポーズ（observe/record/discover、gaze は reduced-motion で停止）
  - `Reveal` — 印画紙を押し込むスクロール登場（transition のみ、SSR/無 JS で最終状態）
- Home（`/`）: `src/home/fieldlog/Hero.tsx` 新設 — 「FIELD LOG — 本日の観察」の日付入り
  エントリ、採取物 SpecimenFigure（`home-hero-work` / `data-slug` フック維持）、
  MeltyResearcher、残り採取物の ObservationEntry、目次 EditorialIndex。
  `composer.tsx` を FieldLog で包み、Works/Status を FieldSection、Contact を Postcard に。
  7 セクション契約・h1・skip link・reactions/counter/status/ads/privacy は全て維持。
- Portfolio index: `FieldLog` ground + ヒーローに CH.00 スタンプ、
  Selected/Archive/Commission を FieldSection/FieldHeading + FIG スタンプ化。
- Portfolio detail: 表紙をテープ留めの標本シート化（Tape + FIG.01）、欄外に MarginNote。
- Tools index: FieldLog ground + 2 セクションを FieldSection 化。
  Tools detail: `ToolChrome`（404/blocked/disabled の 3 状態）を FieldLog 化。
  **埋め込み iframe 状態は chrome 無しのまま**（owner decision #911 維持）。
- その他公開ルート（about/now/stack/activity/contact/commission/keyboard/links/
  projects.dotfiles/design-system）: `FieldLog` で包んで全サイトを一冊のノートに。
- 併せて composition-contract の `heroVariant` 未宣言を修正:
  about/tools/stack/activity/now/keyboard の hero `PageSection` に `hero="statement"` を付与
  （CL-14 FAIL の解消。契約はもともと statement を宣言していた）。

## 検証

- `pnpm exec tsc --noEmit` — clean
- `pnpm exec biome check`（変更ファイル）— clean
- `node scripts/check-architecture.mjs` — OK
- `node scripts/check-reduced-motion.mjs` — OK（field-notes は animation を持たず、
  Reveal は transition のみで reduced-motion 下では hidden を arm しない）
- `node scripts/check-asset-licenses.mjs` — OK（field-notes-textures reviewed）
- `pnpm build` — OK
- `vitest run src/portfolio/components src/home` — 363 tests pass
- `composition:collect` + `composition:lint`（dev server + local D1 migrate 後）:
  13 ルート中 12 PASS。`portfolio-detail` のみ CL-6 FAIL — ローカル開発環境で
  `/media/...` のオブジェクトが存在せず画像が 404（portfolio index も CL-13 で
  21 枚の画像失敗を警告）。メディア実体がある環境では解消する見込み。コード起因ではない。

## 既知の残件 / ギャップ

- `src/home/hero.tsx`（旧 Hero）は `hero.stories.tsx` が参照するため残置。
  本番ルートからは未使用。
- portfolio-detail の CL-6 はローカルメディア不在による環境要因（上記）。
- 各ページの章番号・FIG 採番は手動。今後ページが増えたら採番規約の明文化が望ましい。
- e2e smoke（playwright）は未実行。契約フック（h1/section ids/testids）はコード上維持済み。

## Vision-review fix round（Issue #1266 v2 レビュー対応）

独立ビジョンレビュー（desktop light/dark・mobile light の first-view コンタクトシート）
の FIX 判定に対する修正ラウンド。

- **綴じ目スパイン（最重要）**: `FieldLog` の spine が画面中央を縦断し本文・画像・
  色見本を横切っていた。`xl` 以上でのみ描画し、ビューポート inline-end の外側
  ガター（1024px measure の外）に `clamp(20px, 3vw, 48px)` で退避。
  `lg` 以下では非表示（単ページの読み）。本文・画像・操作要素との交差を解消。
- **Portfolio index**: ヒーローの reactions widget がパンくず直下・h1 より前に
  あったのを、`PortfolioList` の `reactions` スロット経由でコピー列の lede 直下へ
  移動（portfolio → home の import edge を作らない ReactNode 注入）。
  メイン図版の `object-fit: cover` を `object-position: top` に変更し、
  画像内見出しの上端クリップを解消。コピー列を 4/12 → 5/12、壁を 8/12 → 7/12 に調整。
- **Contact**: `PageHero` の aside に実際の channel リンク一覧（`ChannelAside`）を追加し
  first view で連絡先へ到達可能に。eyebrow を `FIELD LOG — CH.00 · /contact` に、
  欄外に MarginNote を追加。
- **可読性**: `MarginNote` を xs → sm。`EditorialIndex` の項目番号を xs → sm。
  About hero の `Narrative` ラベルを sm + default ink に。tools の件数ラベルと
  サムネイル下キャプションを sm + default ink に。ObservationEntry の日付に
  「観察日」ラベルを付与。FieldLogHero の日付ヘッダーと採取物ラベルを xs → sm。
- **FIELD NOTES のリーチ**: tools index に `MeltyResearcher`（観察器材 KIT.01）を
  ヒーロー末尾に追加。design-system hero の eyebrow を章スタンプ化 + MarginNote
  （標本棚）追加。about hero eyebrow を `FIELD LOG — CH.00 · /about · profile` に。
- **ナビ統一**: home masthead の wordmark を `rebuildup` → `samuido`、ナビを
  `PUBLIC_NAV_ITEMS` の日本語 6 項目に統一（`PublicNav` と同一 roster、`/` は
  `aria-current="page"`）。e2e の「home に PublicNav を mount しない」契約は維持
  （カスタム masthead のまま、中身だけを揃えた）。

### 見送り（理由付き）

- **同意設定フローティングボタンの重なり**: `src/editorial/analytics/` の共有
  コンポーネントで K 固有の surface ではない。全ルート共通の chrome のため
  本ラウンドでは触らず、別 Issue での対応が妥当。
- **About mobile で Melty が skills 行の区切り線に接触**: `PetCompanion` は共有
  overlay で、`petSafeAreaStyle` は base viewport で corridor を意図的に予約しない
  設計（Issue #1162、約 20% の measure を削るコストを避ける判断済み）。K の
  surface ではないため文書化のみ。
- **contact のセクション間 gap**: `PageSection` の rhythm 契約（hero 32 / body 24）
  が規定する標準ビートであり、feature code が padding を手で詰めることは
  layout-system 契約違反。channel リンク自体は hero aside で first view に出した。

### 検証（fix round）

- `pnpm exec biome check --write`（変更 13 ファイル）— clean
- `pnpm typecheck` — clean
- `node scripts/check-architecture.mjs` — OK
- `vitest run`（contact/page, PortfolioDetail, list-scale, SectionHeading）— 27 tests pass
- `pnpm build` — OK
- Playwright 実測（127.0.0.1:3022）: spine は 1440px で x=1353–1397（measure 右端
  1232px より 121px 外側）、1280px で x=1198–1242（46px クリア）、1024px/390px では
  非描画。contact の channel リンクは y=543（first view 内）、portfolio は
  h1 y=296 → reactions y=771 の順。

### ラウンド 2（codex 再レビュー FIX 指摘への対応）

- **Portfolio hero wall のキャプション**: 3 枚でキャプション構造が不統一
  （メディア行に `caption` がある作品だけ figcaption が出ていた）だったのを、
  `PortfolioHeroWall` が `cover.caption ?? project.title` を必ず渡す形に統一。
  placeholder 枝も同じ `portfolioMediaCaptionStyle` の `<p>` を描く。
  折り返しの一字孤立（「…トップページ」の末尾「ジ」）は `text-wrap: pretty`
  だけでは auto-phrase の句読点分割で残ったため、キャプションに限り
  `word-break: normal` を opt-in（base 層の `auto-phrase` は本文向け実験、
  キャプションはラベルとして通常の CJK 分割 + pretty で単位折り返し）。
  strip の各 plate に `min-width: 10rem` を与え、狭幅では行送りに逃がす。
- **Home masthead の chrome 統一**: `composer.tsx` の masthead を `PublicNav`
  と同じ契約に揃えた — wordmark に同じ下線 affordance、リンクは同じ
  ink/weight/underline 文法で現在地（`/`）を weight 700 + 2px rule で強調、
  バー全体に `bg.canvas`（subpage の PublicNav strip と同じ地色）。
  モバイルは `<details>`/`<summary>` の Menu disclosure に置き換え、
  collapse 判定は `PublicNav` と同一の `NAV_STRIP_QUERY`（44em container
  query、クエリコンテナは全幅バー = PublicNav の `<nav>` と同じ箱）。
  e2e の「home に PublicNav を mount しない」契約は維持
  （`aria-label="Site"` のカスタム masthead のまま）。
- **薄いラベルの可読性**: `text.muted` が dark の `note.paper` 上で
  暗く読めなかった要素を `mono.ink.secondary`（副次墨）に引き上げ —
  AboutHero の eyebrow と 2 段落、PortfolioList の CH.00 スタンプ
  （`xs`→`sm`）とリード文、design-system の CH.00 スタンプと
  Sections インデックスのチップ（`xs`/400→`sm`/600）、共有
  `HeroCopy` の eyebrow（contact 等の FIELD LOG スタンプを含む）。
  キャプション（`portfolioMediaCaptionStyle`）と PortfolioList の
  説明文も同じく secondary ink へ。

### 検証（round 2）

- `pnpm exec biome check --write`（変更 8 ファイル）— clean
- `pnpm typecheck` — clean
- `node scripts/check-architecture.mjs` — OK
- `vitest run`（PortfolioMedia / views / list-scale）— 16 tests pass
- `pnpm build` — OK
- Playwright 実測（127.0.0.1:3022）: home masthead は 1440px で strip
  表示・`/` が fw700/2px、390px で Menu details（パネルに 6 リンク +
  EN eyebrow）、800px で strip 表示（PublicNav と同じ閾値）。
  portfolio hero wall は 4 枚全てにキャプションが付き、390/1440px・
  light/dark で一字孤立なし（最長「my-web-2026 公開版トップページ
  （rebuildup.dev）」が 3 行でクリーンに折り返し）。
  secondary ink の実測色: light rgb(64,64,71) / dark rgb(185,185,192)。

### ラウンド 3（codex 再々レビュー FIX 指摘への対応）

- **ヒーロー壁キャプションの語中切断**: 中央プレートで
  「公開版トップページ」が「公開」/「版トップページ」に裂けていた。
  原因は strip プレートのキャプション実測幅 ~122px に対し、接着した
  CJK ラン「公開版トップページ」が 126px あり `overflow-wrap:
  break-word` が語中で切ったこと。対応は 3 点:
  1. `PortfolioHeroWall` が各キャプション文字列の CJK 連続ラン
     （漢字・かな・カナ・ー）を WORD JOINER (U+2060) で接着する
     `keepCjkCaptionRunTogether` を追加 — ランは丸ごと次行へ逃げ、
     語中では切れない。ラテン・数字・CJK 約物の境界は通常の
     break opportunity を維持。
  2. プレートのキャプションを `PortfolioMediaFigure` の figcaption
     から独立した `<p>` に統一（cover / placeholder で同一要素）。
     `PortfolioMedia.tsx` は caption の「声」（face/size/ink/wrap）を
     `portfolioMediaCaptionVoice` として分離し、壁側は
     `heroPlateCaptionStyle` で独自の箱を持つ — `paddingInline` を
     `6`→`4` に締めて measure を 122px→138px に回復（`cx` での
     utility 上書きは stylesheet 順で `px_6` が勝つため不可）。
  3. 結果の折り返し: 「my-web-2026」/「公開版トップページ」/
     「（rebuildup.dev）」の 3 行。1440px・390px × light/dark の
     全組合せで語中切断ゼロを Range 実測で確認。
- **dark のかすれラベル**: tools index の「Previews」バンドラベルと
  ページスタンプ「Tools」、design-system の「Sections」索引ラベルが
  `text.muted`（dark で rgb(141,141,150)）のままだったのを
  `mono.ink.secondary`（dark rgb(185,185,192) / light rgb(64,64,71)、
  チップと同色）へ。チップ自体は round 2 で対応済み。
- **モバイルヘッダー段差**: home masthead の `paddingBlock: '4'`
  （16px）を `PublicNav` と同じ `{ base: '3', md: '4' }` に変更。
  390px で home header が 69px→61px となり、subpage の
  `nav[aria-label="Public"]`（61px）と一致。logoTop 16.5 / menuTop 12
  / menuH 36 が 5 ルート全てで同一に。
- **見送り（親指示）**: analytics-consent ピル（共有 chrome、別 Issue
  送り）と PetCompanion safe-area（Issue #1162 契約）は不変更。

### 検証（round 3）

- `pnpm exec biome check --write`（変更 5 ファイル）— clean
- `pnpm typecheck` — clean
- `node scripts/check-architecture.mjs` — OK
- `vitest run src/portfolio/components src/home` — 363 tests pass
- `pnpm build` — OK
- Playwright 実測（127.0.0.1:3022、Range 計測）:
  - portfolio hero wall キャプション: 1440/390px × light/dark で
    「公開版トップページ」が常に 1 行。全 3 サムネイルで語中切断なし
    （「Aeプラグイン FoldLayers」は空白位置でのみ分割）。
  - tools「Previews」「Tools」/ design-system「Sections」:
    computed color が dark rgb(185,185,192)・light rgb(64,64,71)
    （= mono.ink.secondary、Sections チップと同値）。
  - 390px ヘッダー: `/`・`/tools`・`/about`・`/portfolio`・`/contact`
    全て h=61、logoTop=16.5、menuTop=12、menuH=36 で一致。

## Wave 4 — 下層ルートの field-notes 深掘り（本文の平板解消）

v2 初版で全公開ルートは `FieldLog` の下地に載ったが、下層ページの本文は
`PageHero` / `SectionHeading` / `Panel` の平板な積み上げのままだった。
本ラウンドで「採集・標本・目録」の文法を本文へ展開した。

### 新規キット

- `src/editorial/field-notes/sheet.tsx`
  - `SpecimenSheet` — 罫線 `FieldPaper` カード。eyebrow / meta / `FIG.n`
    スタンプのヘッダ帯、角の `Tape`（`top-left` / `top-right` / `both`）、
    任意の `MeasurementScale`（下端の目盛り定規）を備える標本シート。
  - `ContourField` — ヒーロー全面に引く等高線スケッチ（装飾、`aria-hidden`）。
  - `MeasurementScale` / `StampMark` / `SpecimenSheetTape`。
- `src/editorial/field-notes/catalogue.tsx`
  - `IndexCard` — `/links` の参照棚を目録カード（索引番号 + 罫線 + tape）で
    レンダリングするためのカード primitive。
- 両者とも `index.ts` から export。ローダ・データ・`data-testid` /
  section id / h1 / nav は不変更。

### ルート別の変更

- `/now` — 両 enumeration を `FieldSection`（CH.01/CH.02 + FIG.01/02）で包み、
  各リストを `SpecimenSheet`（PLATE.01/02 + 目盛り）にマウント。
  `NowHero` に Tape + 「Live」`StampMark` + 日付入り `MarginNote`。
- `/stack` — ヒーローの atlas を `SpecimenSheet`（FIELD KIT — MANIFEST,
  FIG.00, scale）に格納し Tape を追加。各カテゴリを `FieldSection`
  （CH.n）+ `SpecimenSheet`（EQUIPMENT — …, KIT.nn.A）化。
- `/activity` — ハイライト帯に `ContourField` + 「Log」`StampMark`、
  全記録ジャーナルを `SpecimenSheet`（JOURNAL — FULL RECORD,
  PLATE.02, tape both）にマウント。
- `/keyboard` — ヒーローに「Specimen」`StampMark`、レイアウト図を
  `SpecimenSheet`（SPECIMEN UNDER STUDY, FIG.03）化、ライブ選択パネルも
  `SpecimenSheet`（SPECIMEN — LIVE SELECTION）に。
- `/links` — 各リンクを `IndexCard`（FIG.nn スタンプ付き）でレンダリング。
- `/contact` — verified channels を `SpecimenSheet`（CORRESPONDENCE —
  VERIFIED CHANNELS）+ channel ごとの `StampMark`（done/important flag）、
  outbound を `Postcard` で締める構成。
- `/commission` — ヒーローに「Intake closed」`StampMark`、Status 節に
  「Suspended」`StampMark`、全 5 節に FIG.00–05 スタンプ、services を
  `FieldPaper` カード（SVC.nn）化、Requirements/Contact を Tape 付き
  パネルに。
- `/design-system` — `FieldPlate` を `SpecimenSheet`（NOTEBOOK SPEC —
  TOKEN LAYER, FIG.00, scale）に、節 eyebrow を FIG スタンプ化、ヒーローに
  「Spec sheet」`StampMark`。
- `/projects/dotfiles` — ヒーローに `ContourField` + Tape + 「Archived」
  `StampMark`、repo-root 一覧パネルに Tape、provenance の `dl` を
  `SpecimenSheet`（CATALOGUE RECORD, PLATE.04）に、節 eyebrow を
  FIG.01–04 化。
- `/about` — ヒーローに Tape + 「Dossier」`StampMark`、7 章すべての
  eyebrow を FIG.01–07 スタンプ化。
- `/tools` index — ヒーローに Tape（FieldSection/Melty/preview band は
  既存のまま）。
- `/portfolio/$slug` — 詳細の各セクション eyebrow（01–07）を FIG スタンプ化。

### 検証（wave 4）

- `pnpm biome check --write src/` — clean
- `pnpm typecheck` — clean
- `pnpm build` — OK（tools artifact 15 件を含む）
- `vitest run src/editorial/field-notes src/about src/portfolio/components
  src/keyboard` — 151 tests pass
- Playwright（127.0.0.1:3022、`axe-public-routes.spec.ts`）— 21 pass。
  併せて manifest のタイトル宣言 2 件のドリフト（`/activity`、
  `/portfolio/my-web-2026`、#1319 以降の route 側改題に未追随）を
  `e2e/a11y/axe-manifest.ts` で修正。
- 全対象ルート curl 200（now / stack / about / contact / activity /
  keyboard / links / tools / design-system / commission / projects/dotfiles）。

## Design-fix round — design-director レビューの route 別 composition 修正

design-director レビューで THIN 5 / DEFECT 3 / ADEQUATE 1 と判定された
ルートに対し、loader・データ・`data-testid` / section id / h1 / nav を
変えずに composition のみを組み替えた。

### DEFECT 修正

- `/activity` — ヒーローの `ContourField` 等高線が本文テキストを横断して
  いたため、新デバイス `MarginSketch`（`sheet.tsx`、外周ガターのみを
  通る traverse 線、`xl` 以上のみ表示）に差し替え。`ContourField` 自体は
  `/projects/dotfiles` が継続使用。
- `/keyboard` — 2 カラム `lg` split（diagram + 21rem KeyDetail）が
  710px の図版 minWidth を削り右端キー列がクリップされていたため、
  `diagramGridStyle` を単一カラム化。図版が全幅を取り、KeyDetail は
  その下に積層。
- `/tools`（+ `/contact`、`/projects/dotfiles`）— `ReactionsWidget` が
  `FieldLog` 内で flush-left だったため、route 側で `Container` +
  `paddingBlock` ラッパに揃え、本文と同じ左右マージンに統一。

### THIN 再構成

- `/links` — サイト内ページをヒーロー aside 直下の site グループへ昇格
  （入口としての存在感）、外部グループは group ごとの dense index
  （`LinkGroupSection` / `LinkRow` / `IndexCard` の name+host の
  一列スキャン可能な行構成）に再構成。
- `/contact` — 使用可能な channel を first view の protagonist に
  （aside が channel 名 + リンクを先に列挙）。intro / right-note /
  card 誘導を correspondence sheet 1 つの構成に統合し、
  「依頼・訂正の手紙」はその下の secondary guidance（Postcard）に。
- `/commission` — scope 比較シート、方向性のある 6 ステップ flow
  （`COMMISSION_STEPS`）、見積もり情報を関連ステップ脇に配置。
  SectionHeading eyebrow を FIG.02–04 系に再採番。acceptance-hold
  スタンプと consult→delivery の流れは維持。
- `/portfolio/$slug` — ヒーロー cover を `#portfolio-fig-01` アンカー +
  Tape + FIG スタンプで参照可能に。motivation に FIG.01 への
  `MarginNote`、implementation に prose + `PlateAnnotation`
  （SpecimenSheet「PLATE REF — FIG.01」16/9 サムネイル + caption +
  anchor link）の Split、evidence は cover 以外の media を 16/9 の
  `PortfolioMediaFigure` 2 カラムで prose と隣接配置。
- `/stack` — chapter 別 composition に分化:
  - `data` — Worker→D1/R2/Static Assets の binding 関係図
    （`WorkerBindingMap`、wrangler.jsonc の binding 名を各 spoke に明記）
    を章の先頭に。
  - `runtime` / `styling` / `quality` / `exploration` — 交互項目を
    ledger row（kit 番号・名前・version badge が 1 行、prose は全幅）に。
  - `biome` — code samples を半カラムから全幅ブレイクアウトに移し、
    before/after の間に `↓ transform` の矢印。読みやすい幅を確保。
  - `delivery` / `component-integration` — 番号付き medallion +
    dashed survey line の pipeline row（/commission の ProcessStepRow
    と同じ文法）。
  - `cloudflare-workers` の version badge（`2026-09-07`）に
    `versionNote` を追加 — profile.yaml の runtime 記録日 =
    compatibility date であり version ではない旨を明記
    （`StackItem.versionNote` 新設、`stack.ts` + `StackItemRow`）。
- `/about` — 技術章の protagonist を WORK に：`WorksShowcase` を新設し、
  experience 各 project を cover（screen）+ role + `technologies`
  チップの plate として 2 カラム grid に。context 別 `SkillsList` は
  supporting density としてその下に（row padding / group gap を圧縮）。

### 検証（design-fix round）

- `pnpm exec biome check --write`（変更ファイル）— clean
- `pnpm typecheck` — clean
- `pnpm build` — OK
- `vitest run src/routes/stack src/about src/contact
  src/portfolio/components/PortfolioDetail.test.tsx
  src/editorial/field-notes` — 163 tests pass
- `node scripts/check-architecture.mjs` / `check-reduced-motion.mjs` /
  `check-asset-licenses.mjs` — OK
- Playwright（127.0.0.1:3022）:
  - `e2e/a11y/axe-public-routes.spec.ts` — 21 pass
  - `e2e/{contact,links,commission}.spec.ts` — 12 pass
    （`e2e/contact.spec.ts` は section 数 2→3 の意図的変更に追随更新）
  - `e2e/{about,activity,tools-index,projects-dotfiles}.spec.ts` — pass
  - `e2e/keyboard.spec.ts` の pointer/Arrow/詳細表示 3 件と
    `e2e/stack.spec.ts` の section-spy 1 件は、本 worktree の dev/preview
    サーバで hydration 追従前の click/scroll が捨てられる環境フレーク
    （stack 変更を stash した状態でも同じく失敗することを確認済み。
    手動検証では Windows 切替・キー選択・spy の visible 遷移すべて正常）。
- 実機確認（`.tmp/verify-fix.mjs`、スクリーンショット `.tmp/shots-fix/`）:
  overflowX=0 を全対象ルートで確認。stack の samples は全幅 914px、
  tools の reactions widget は本文と同じ左端 x=240、keyboard diagram は
  910px で右端クリップなし、contact の channel リンクは first view
  （y≈357/900）に出現。

## 追記 — Design-quality review 最終状態（goal §12/§13、2026-12-04）

owner 第2次差し戻し（§12.1）を受けた全14公開 route の full-page
デザイン完成度レビューを design-round-1〜28 反復し、
**design-round-28 で light g01–g05 全5シート PASS に到達**
（round-28 README + `k-light-g0{1..5}.md`、シート画像は同ディレクトリ
`sheets/` に commit — owner が GitHub 上で直接閲覧可能）。
各ラウンドの批評 markdown は `vision-review/design-round-N/` に
archive 済み。

- 収束までの主な構造変更: /commission の受付停止 protagonist 化と
  工程→見積もり情報の位置結合、/contact の連絡票一元化
  （宛先→用件→書き添え→送信前確認の field 順、{label}で相談する
  主操作の display 級化）、/links の SiteEntrances + 索引↔本文の
  同一記号対応 + 件数 nowrap、/now の FocusStageIndex rail と
  主図版化、/about の AboutInterest works linkage + lead-work plate
  （THROUGHLINES/動機/STACK フィールド）、/portfolio の ArchiveSplit
  token 修正（`26rem`/`16rem` → `24rem`/`20rem`、巨大灰色枠の根本原因
  解消）と domain index 化、/stack の章別主役図版、/activity の
  囲み罫コンテンツ外移動。
- 機械検査は最終 head でグリーン維持: round-28 axe/geometry audit
  （axe は `tools-color-palette` iframe 内部 baseline のみ、
  overflowX=0）。
- コード最終 head: `0139cc77`（fix）+ `1610b94a`（audit）+
  `46b8b861`（archive）+ 本シート commit。branch head は push 済み。
- 初代 first-view sheet batch（欠陥チェック系）の記録は
  `vision-review/round-4/` 等に保持 — 表示欠陥の非存在の証明であり、
  デザイン完成度の証明ではない（goal §12.1 の区別を維持）。

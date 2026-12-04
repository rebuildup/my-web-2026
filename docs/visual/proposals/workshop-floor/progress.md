# Proposal L — WORKSHOP FLOOR 実装ログ

Issue #1266 / branch `1266-proposal-l` / worktree `my-web-2026-1266l`。

## 完了

- **トークン**: `src/editorial/tokens.ts` に workshop 素材ランプ
  （wood / paper / mat / cork / tape / metal / lamp / tool 色）、
  `src/editorial/semantic-tokens.ts` に `workshop.*` セマンティック群
  （base/_dark 両対応）。
- **プリミティブ** `src/editorial/workshop/`:
  - `textures.ts` — 木目・紙・方眼・コルク・ペグボードの SVG data-URI
    （base/_dark 両バリアント内蔵）。
  - `decor.tsx` — `Tape` / `Pin` / `BinderClip`（テープは `maskImage`、
    Safari の `-webkit-mask-image` 非対応に注意）。
  - `artifact.tsx` — `PinnedArtifact` / `Polaroid` / `NoteCard`。
  - `shelf.tsx` — `Shelf` / `PegboardPanel` / `Corkboard`。
  - `melty.tsx` — `MeltyFigure`（既存 `public/pets/melty/*.webp` を
    pose 別にマップ）。
  - `camera.ts` — スクロールカメラフック。`prefers-reduced-motion` と
    coarse pointer では `--ws-cam` を書かない＝静止フレームがそのまま
    reduced-motion 形（2層ポリシーの component 側）。
  - `stage.tsx` — `WorkshopStage` / `BenchLayer`（back/mid/front、
    `--ws-cam` で視差）/ `BenchSurface`（奥行きのある作業台面）。
    Panda の `css()` は静的抽出が必須なので、深度ごとの transform は
    `BENCH_LAYER_CLASS` の3定数に分解。

### ルート別の世界観

- **Home** (`src/home/hero.tsx`, `composer.tsx`, `explore/`,
  `current/`): ヒーローは傾斜した作業台ジオラマ（`WorkshopStage` +
  `BenchLayer` 3層、`--ws-cam` でスクロールドリー）。セクションの
  `aria-labelledby` アンカーと順序は smoke/pet-companion spec の契約
  どおり維持。explore は方眼紙、current はカッティングマット。
- **Portfolio** (`PortfolioList.tsx`, `PortfolioDetail.tsx`): index は
  ヒーローウォール＋ Selected Works をコルクボードにピン留め、
  フィルタ／ビュー切替を棚へ、アーカイブを淡い木目に。detail は
  作業指示書（work order）— クリップ付きチケット、ピン留めカバー、
  方眼紙の本文、ペグボードのリンクレール。
- **Tools** (`tools.index.tsx`, `tools.$slug.tsx`): index は工具箱の
  中身 — ヒーローがペグボードの壁、棚卸数がクリップ留めの作業指示、
  プレビュー帯がコルクボード上のポラロイド（テープ留め・Melty 巡回）、
  使えるツールが棚の板、準備中が同じペグボードのフック。
  `$slug` の embeddable shell は owner 決定 #911（全画面 iframe・
  chrome 無し）を守り一切触れず、404 / host_disabled / blocked の
  プレースホルダのみ薄い作業台＋ピン留めチケット化。
- **Now** (`routes/now/NowHero.tsx`): ヒーローはカッティングマット、
  「いまの焦点」ロースターはコルクボード＋ Melty（working pose）。
- **Links** (`about/components/LinksPage.tsx`): 各グループが
  コルクボード上のピン留めクラスタ（掲示板）。
- **Contact / Commission** (`contact/page.tsx`,
  `contact/commission-page.tsx`): verified channel 一覧はカウンターの
  棚板、commission ヒーローは店先カウンターの木目。
- **About** (`about/components/AboutPage.tsx`): Experience subset を
  ポートフォリオと同じコルクボードにピン留め。
- **Activity** (`routes/activity/ActivityPage.tsx`): ヒーローは方眼の
  記録用紙、ハイライトはコルクボード、アーカイブは淡い木目の記録棚。
- **Stack** (`routes/stack/StackPage.tsx`): アトラス（部品一覧）は
  ペグボード。
- **Keyboard** (`keyboard/components/KeyboardPage.tsx`): 図面ヒーローは
  方眼紙。
- **Design system** (`routes/design-system/DesignSystemPage.tsx`):
  トークンシートはコルクの材料見本板。
- **Projects/dotfiles** (`projects/DotfilesIntroductionPage.tsx`):
  dotfiles リポジトリ紹介は設定ノートの方眼紙。

## 検証

- `pnpm typecheck` ✅
- `pnpm exec biome check`（全変更ファイル＋`pnpm lint:check` 全リポジトリ）✅
- `pnpm architecture:check` ✅
- `pnpm build` ✅ 全緑（`vite build` + `build-tools` 15ツール +
  `check-client-bundle` — submodule 初期化済みで完走）
- 未実行: e2e（smoke / pet-companion / tools-index / prod-smoke）—
  dev server 起動が必要。コードレビューで data-* フック・
  `aria-labelledby`・リンク構造・Label-in-Name は維持を確認済み。

## 残ギャップ

- 各ルートの視覚 QA（実際の見た目）は未実施 — コードと computed
  style のみで検証。
- `Tape` の `maskImage` は Safari での描画未検証（`-webkit` プレフィックス
  なし — 必要なら対応）。
- `about` のヒーロー（poster name）と `PortfolioDetail` 以外の
  detail 系、admin 系ルートは対象外（公開面のみ）。

## コミット

1. `feat(editorial): add workshop-floor material tokens and bench primitives`
2. `feat(home): dress the home surface as a workshop bench`
3. `feat(portfolio): place works on corkboard and shelves`
4. `docs(proposals): log workshop-floor implementation progress`
5. `feat(tools): furnish the toolbox index and placeholder bench`
6. `feat(surfaces): extend the workshop world to now, links, contact, about`
7. `feat(surfaces): dress the reference entries in workshop materials`

## axe 監査フォローアップ（修正ラウンド）

公開ルート全16面 × light/dark の axe 監査（`workshop-floor-axe-audit.json`）で
検出された3件を修正。

- **color-contrast（全ルート）**: `text.muted`（mono 調整値 #54555e / #8d8d96）は
  コルク・マット・木目などの中間色マテリアル上で WCAG AA 未満。対策は
  `tone-styles.ts` と同じ CSS 変数リバインド機構:
  - `workshopStep.inkDay #2e1f12` / `inkNight #f6efdf` を raw トークンに追加、
    semantic `workshop.inkMuted` を新設（最悪面 `wood` で day 5.33:1、
    dark `benchPale` で night 4.85:1）。
  - `workshop/ink.tsx` に `WORKSHOP_INK_REBINDS`（`--colors-text-muted` を
    `var(--colors-workshop-ink-muted)` に再バインド）と、レイアウトを変えない
    `display: contents` ラッパー `WorkshopInk` を追加。
  - プリミティブ（`Shelf`/`PegboardPanel`/`Corkboard`/`PinnedArtifact`/`NoteCard`）
    は `style` で直接リバインド。`PageSection` のテクスチャ適用セクションは
    子要素を `<WorkshopInk>` でラップ（composer status、CurrentProjects、
    commission hero、PortfolioDetail×2、PortfolioList×2、tools.index hero、
    ActivityPage archive、NowHero、StackPage、DesignSystemPage）。
    `tools.$slug` の `toolColumn` と home hero の `WorkshopStage` は `style` 直付け。
    graph paper（透明地・`workshop.paper` 下地）は muted が元々合格のため対象外。
- **link-name（/portfolio）**: `PortfolioHeroWall` のプレートリンクは
  `alt=""` かつキャプション無しのカバーで accessible name が空になっていた。
  `aria-label` 追加は figcaption の可視テキストを含まず
  `label-content-name-mismatch` を誘発するため、sr-only のプロジェクト
  タイトル span をリンク内容に含める方式に変更（両ルールを同時に満たす）。
- **mobile overflow（/projects/dotfiles, overflowX=66px）**: ブランチ由来の
  不具合と特定 — evidence-split ヒーローの `Grid template="12" gap="10"` は
  モバイルで 11×40px=440px のカラムギャップが `minmax(0,1fr)` トラックを
  全て 0px に潰し、span-12 アイテムがページを 66px 押し出していた。
  `columnGap={{ base: '4', lg: '10' }}` に変更して 0px に修正（実測確認）。

### 検証（修正後・dev server 実測）

- axe-core 4.14.0 を playwright で全16ルート × light/dark に再実行:
  color-contrast / link-name / label-content-name-mismatch すべて 0 件。
- `/projects/dotfiles` mobile (390px): `scrollWidth - clientWidth` = 0。
- `pnpm typecheck` ✅ / `pnpm exec biome check`（変更ファイル）✅ /
  `pnpm architecture:check` ✅ / `pnpm build` ✅

## Vision-review 修正ラウンド（FIX 対応）

3件の vision review（`vision-review/l-desktop-light-firstviews.md` /
`l-desktop-dark-firstviews.md` / `l-mobile-light-firstviews.md`）の FIX 判定を
受け、index / portfolio / tools / about / contact / design-system の
firstview を修正。

### 修正内容

- **index**: ヒーロー Grid の `columnGap`/`row gap` を base で縮小し
  モバイルの self-intro テキスト溢れを解消。SELECTED WORKS ラベルの
  `marginBlockEnd` とプリントキャプション・レールラベルを xs→sm に
  引き上げ。masthead のブランド表記を "samuido" + `PUBLIC_NAV_ITEMS`
  の JA ロスターに統一し、nav landmark は `aria-label="Site"` に変更
  （`e2e/nav.spec.ts` が `/` の `nav[aria-label="Public"]` を 0 件に
  pin しているため）。
- **portfolio**: ヒーローのコピーレールを 4/12→6/12、ウォールを 7/12→6/12
  に再配分し h1 の折返しを改善。lede を `text.muted`→`text.default`。
  `PortfolioMedia` に `frameObjectPosition` prop を追加しカバーの
  object-position を `top` に固定（被写体の顔/主題が crop で切れない）。
  SelectedWorks の eyebrow/meta を xs→sm。
- **tools**: 件数ラベル・Previews/Tools マーカー・プレビューキャプションを
  sm/md + `text.default`/600 に引き上げ。
- **about**: 本文を `text.default` に、aside ラベルを sm に。
  NarrativeIndex を `PinnedArtifact` でラップ。`EditorialIndex` の
  番号を xs→sm。
- **contact**: JA wayfinding 段落をチャネルリストの下へ移動。
  チャネル `PageSection` に負の `marginBlockStart` + `paddingBlockStart`
  でヒーローとの縦間隔を圧縮し、デスクトップではチャネルリンクが
  ファーストビュー内（y=870 / fold=900）に収まることを実測確認。
  `Shelf` に `marginBlockStart: '-4'`。
- **design-system**: 右レールを md、契約段落を `text.default`、
  セクション index ボタンを sm/500/`text.default`、ファミリーラベルと
  field token コードを sm に。`ColorSwatches` の mono ラベル/コード/
  キャプションと台帳・借用トークンの token path を sm に。

### 見送り（文書化）

- **モバイルの Melty マスコット重なり**: `src/editorial/pet/safe-area.ts`
  のベースブレークポイントが Issue #1162 で意図的に Melty 用の回廊を
  0 にしている設計上のトレードオフ。L 固有の欠陥ではないため据え置き。
- **同意ボタン（解析の設定）の視認性**: 共有 `AnalyticsConsentControl`
  （`__root.tsx`）が所有する要素で L の提案範囲外。
- **モバイル contact のチャネルリンク**: y=956 / fold=844 でファースト
  ビュー外。デスクトップは修正済み。モバイルはヒーロー情報量の関係で
  許容と判断。

### 検証

- `pnpm exec biome check`（変更12ファイル）✅
- `pnpm build` ✅
- axe-core 4.14.0 を playwright で変更6ルート × light/dark/desktop +
  mobile-light に再実行: violations 0 件
  （`workshop-floor-axe-audit.json` / `workshop-floor-geometry-audit.json`
  を再生成して同梱）。
- 実測: portfolio h1 は 3 行折返し、contact デスクトップのチャネル
  リンク y=870（fold=900 内）。

## Vision-review 修正ラウンド 2（round-2 FIX 対応）

`.tmp/v2/reviews-r2/` の 3 件の再レビュー（desktop light / dark /
mobile light、いずれも FIX）を受け、残存 3 欠陥を外科的に修正。
モバイルの指摘は共有の解析同意ピルのみで、提案範囲外として据え置き
（round-1 と同じ判断）。

### 修正内容

- **portfolio ヒーローの作品ボード**: strip が 3 枚均等（各 ~127px）
  で、figcaption の `paddingInline: 6` を引くと本文カラムが ~79px
  しかなく、"my-web-2026" / "rebuildup.dev" が語中で分断されていた
  （実測 6 行）。`PortfolioHeroWall` の strip を 2×2 グリッド
  （`STRIP_COUNT` 3→4）に変更しプレートを ~198px に拡幅、さらに
  `PortfolioMediaFigure` に `captionFlush` prop を追加してヒーロー
  壁のプレートだけ caption inset を `6`→`2` に。実測: デスクトップ
  caption 3 行・モバイル（147px プレート）でも 3 行で両トークンが
  各 1 行に収まる。captionFlush は `cx()` 合成ではなく完全なクラスと
  して定義（atomic 宣言の順序は cx では保証されないため）。
- **home ヒーロー右上の小ラベル**: 「Selected works」レールラベルが
  素材上で判読不能と指摘。裸の木目ベンチ直上にあり `text.muted`
  （workshop inkMuted #2e1f12）ではコントラスト不足に見えたため、
  `text.default`（全素材で 4.5:1 をクリアする ink role）+ weight 600
  に変更し、ポロライドのテープがベースラインに接しないよう
  `marginBlockEnd` を 6→8 に拡大。実測でテープ上端とテキスト下端の
  クリアランスを確認。
- **home masthead ナビの強調ルール統一**: `mastheadNavItems` が
  `textDecoration: none`・現在地強調なしだったのを、`PublicNav` の
  `NavLink` と同じ契約に揃えた — 全リンクに underline（offset
  0.18em、通常 1px / current 2px）、`/` 項目に `aria-current="page"`
  + weight 700 + `text.default`。ブランド "samuido" にも PublicNav
  と同じ rule-ink underline（hover で 2px/currentColor）。モバイル
  メニュー行には PublicNav パネルと同じ EN eyebrow span と active
  border を追加し parity を確保。`nav[aria-label="Public"]` を home
  で 0 件に pin する `e2e/nav.spec.ts` 契約は `Site` ランドマーク
  名で維持。

### 検証（round-2 修正後・dev server :3023 実測）

- `pnpm exec biome check`（変更4ファイル）✅
- `pnpm exec vitest run`（PortfolioMedia / src/home 配下 25 ファイル
  311 テスト）✅
- `pnpm build` ✅
- playwright 実測: portfolio hero plate 198px・caption 3 行、
  mobile 147px・caption 3 行。masthead は underline +
  `aria-current="page"`（ホーム、weight 700）を desktop light/dark・
  mobile menu の双方で確認。

## Vision-review 修正ラウンド 3/4（round-3 L desktop FIX 対応・最終マイクロ修正）

`.tmp/v2/reviews-r4/l-desktop-{light,dark}-firstviews.md` の残存 4 件
（J/K は全シート PASS、L mobile も PASS）を外科的に修正。
共有の解析同意ピルと PetCompanion safe-area（Issue #1162 契約）、
`--ws-cam` パララックス / reduced-motion 契約には触れていない。

### 修正内容

- **home ヒーロー「Selected works」ラベルの上端クリップ**:
  `WorkshopStage` の `overflow: hidden` が mid レイヤーの上端を切り、
  カメラ初期位置（`--ws-cam ≈ 0.4`）でレールラベルの上 ~14px が
  欠けて下端の切れ端だけが見えていた（`elementFromPoint` で実測:
  stage top y=190、ラベル box y=176–197、上部 ~19px が clip）。
  `BENCH_LAYER_CLASS.mid` に `paddingBlockStart: { base: '0',
  md: '10' }`（40px）を追加。レイヤーの正味上昇量は
  `46px − 0.015×height ≈ 33px`（`--ws-cam: 1`）なので全カメラ
  位置で収まる。`calc(var(--ws-cam)×…)` による可変パディングは
  スクロール連動のレイアウトシフトを生むため不採用、定数で
  実装。`md` 以上に限定したのはカメラが fine pointer でのみ動く
  ため — coarse pointer の phone では帯は死にスペースになる。
  mobile（PASS 済み）の描画は不変。
- **home MultiSlicer カードの日付**: `workMeta`
  （`src/portfolio/components/SelectedWorks.tsx`）が
  `periodLabel: "2025-05-02"` をそのまま provenance 行に出して
  いた。ISO 暦日そのものの `periodLabel` を `2025年5月2日` と
  描画する `periodLabelText` を追加（文字列から直接分解、
  `Date` パースなしで TZ による日付ずれを排除）。hero レールと
  Selected Works バンドは同一 formatter を共有するため両面で
  一貫。`/activity` の「期間ラベルをそのまま表示」契約や
  `PortfolioDetail` / `PortfolioArchive` の生ラベル表示には
  影響しない。
- **about 目次カードのテープ**: `PinnedArtifact` の既定
  `top-left` テープは回転後 ~31px 上方に達し、直上の
  「Narrative」ラベルの先頭文字に重なっていた。
  `edge="top-right"` に変更（home hero の index カードと同じ
  収まり）。テープ bbox 実測でラベル文字領域との水平距離を確認。
- **contact の薄い注記（dark）**: 「現在利用可能な
  channel」直下の SectionHeading description と
  `AuditDueNotice`（要再検証の注意書き）を `text.muted` から
  `mono.ink.secondary`（dark `#b9b9c0` / light `#404047`）へ。
  Shelf 上の channel 行は `WORKSHOP_INK_REBINDS` で既に
  `workshop.inkMuted` に再バインド済みのため対象外。

### 検証

- `pnpm exec panda codegen`（styled-system 再生成）✅
- `pnpm exec biome check --write`（変更4ファイル）✅
- `pnpm run typecheck`（tsc --noEmit）✅
- `pnpm exec vitest run src/contact/page.test.tsx`（13 tests）✅
- playwright 実測（:3023、desktop 1440 light/dark）:
  - home: 「Selected works」ラベル box y=216 > stage top 190、
    `elementFromPoint` が P 自身を返す（clip 解消）。cam=0.79
    までスクロールしても stage top より下を維持。
  - home: 「2025年5月2日 — Plugin developer」が SSR HTML に出力
    （loader data の生 `periodLabel` はデータ層なのでそのまま）。
  - about: テープはカード右上（x≥1201）に移動、「Narrative」
    テキスト上の elementFromPoint は P 自身を返す。
  - contact: description / notice の computed color が
    light `rgb(64,64,71)` / dark `rgb(185,185,192)`
    （= `mono.ink.secondary`）に変化。
  - mobile 390px: mid レイヤーの paddingBlockStart = 0px（不変）。

## 本文深化ラウンド（テキスト主体面の workshop 化 + CL-14 宣言）

ヒーロー以外がプレーンなテキスト面だった公開ルートを、bench → mat →
paper → artifact の文法で一段深くした。新デバイスは
`src/editorial/workshop/devices.tsx` に集約。

- **新デバイス**: `PegField`（ペグボード穴面）/ `JobTicket`
  （ミシン目付き作業指示書）/ `KeyCap`・`Faceplate`（キーボードの
  機械面プレート）/ `StencilTag`（刻印タグ）/ `RuleStrip`
  （メジャー目盛り）/ `MaterialSwatchRow`（材料見本列）。
- **新マテリアル**: `workshopTextures.metalBrush`（ヘアライン入り
  ブラシ金属、base/_dark）。
- **/now**: named projects を mat 地の `JobTicket` に、observed
  repos を `PegboardPanel` に載せ替え。
- **/stack**: アトラス節に `StencilTag`「tool wall」ラベル。
- **/design-system**: ヒーローに `MaterialSwatchRow`、Typography を
  graph paper、Interactive を pegboard、Status を cork に。
- **/about**: Identity を `PinnedArtifact`（clip）の maker's card、
  Interests を graph paper、Skills を pegboard に。Interests は
  `tone="sunken"` を外した — tone の `bg.subtle` と className の
  `workshop.paper` が同一要素に `background-color` を二重宣言し、
  勝者が stylesheet 順依存になるため。paper 面が同じ recessed
  の読みを担い、`WorkshopInk` が muted ink の AA を担保。
- **/keyboard**: ヒーローに `KeyCap` 散らし、レイアウト図を
  `Faceplate`（ブラシ金属・角ネジ・銘板ラベル）に収めた。
- **/contact**: ヒーローを benchPale の木目カウンター、
  channels 節の境に `RuleStrip`、各 channel 行を `Pin` 付きの
  オーダー伝票として再構成。
- **/commission**: hero を woodPale カウンター、各節を
  `WorkshopInk` + マテリアル面で深化。
- **/projects/dotfiles**: hero に `StencilTag`「specimen —
  crate 01」、provenance 節を `PinnedArtifact`（clip）、
  RepoRootPanel に `Pin`。
- **CL-14 hero protagonist 宣言**: contract が `statement` を
  宣言する7ルート（home / about / tools / stack / activity /
  now / keyboard）のカスタムヒーロー `PageSection` に
  `hero="statement"` を付与 — `data-hero` 未出力で CL-14 が
  fail していたのを解消。
- **axe 修正**: /contact の channels 節はヒーローの木目へ
  negative margin で潜り込むため、SectionHeading の muted eyebrow
  が woodPale 上で 3.97:1（AA 未満）に。`SectionHeading` を
  `WorkshopInk` でラップして `workshop.inkMuted` に再バインド。

### 検証（本ラウンド）

- `pnpm exec biome check src` ✅（712 files）
- `pnpm run typecheck` ✅
- `pnpm run build` ✅（vite + build-tools 15 + check-client-bundle）
- `pnpm exec vitest run`（contact / activity / now / keyboard /
  LinksPage 関連 15 files・130 tests）✅
- `node scripts/collect-composition.mjs --base-url=:3023` +
  `composition:lint` → **13 routes PASS, 0 failing**（tools に
  CL-12 warning 1件・非ブロッキング）
- axe spec（playwright, :3023）: /contact・/about PASS。
  /activity・/portfolio/my-web-2026 の2件は manifest 宣言タイトルと
  dev server のタイトル差（環境差・本変更と無関係）。

## 展開後リグレッション修正（axe コントラスト ×3 + モバイル横はみ出し ×2）

6fc7b554 の本文深化で新規に出た監査指摘を解消。

- **axe color-contrast（dark ×3 ルート）**: `/stack`・
  `/projects/dotfiles`・`/commission` の各1ノードは共通で
  `StencilTag`（`.py_1.5` の inline span、`--colors-text-muted`
  再バインド付き）。`text.default`(#f2f2ef) on
  `workshop.metal` dark step `#6d747c` = 4.21:1 で AA 未満。
  `workshopStep.metalDark` を `#646c74` に暗くし（≒4.76:1）、
  `Faceplate` の銘板ラベルなど metal 上の文字全般を同時に担保。
  `panda codegen` 済み。
- **ジオメトリ overflowX（mobile）**:
  - `/about` (+79px): `PinnedArtifact` の `top-right` テープが
    カード右端から約107px 張り出し、最終カラムのカードでは
    viewport 外へ。ヒーロー `PageSection` に `overflowX: 'clip'`
    を付与し、セクション端＝viewport 端でクリップ（デスクトップは
    テープが収まるため見た目不変、モバイルでは装飾テープが端で
    切れるのみ）。
  - `/stack` (+11px): `StencilTag` の `whiteSpace: 'nowrap'` が
    「tool wall — every part hangs labelled」を1行に保ち
    inline-flex がコンテナを越えた。nowrap を外し
    `maxWidth: '100%'` + `textWrap: 'balance'` で折返し許可
    （短いタグは見た目不変）。
  - `SectionSpy` の `li.flex-sh_0 > a.ff_mono.fs_sm` は監査の
    culprits に出るが `ScrollRegion`(overflow-x:auto) 内に収まり
    文書 overflow の原因ではないため変更なし。
- **検証**: `axe-detail-v2.mjs stack projects-dotfiles commission`
  → 違反なし。`audit-v2-l.mjs` 全ルート再採取 → axe は
  tools-color-palette iframe ベースライン（既知・許容）のみ、
  geometry mobile:about / mobile:stack とも overflowX=0。
  `biome check` / `typecheck` / `build` すべて ✅。

## デザインレビュー FIX ラウンド（l-light-g01..g05 の指摘対応）

5枚の light レビュー（THIN: about / contact / links /
portfolio-detail / stack、DEFECT: portfolio Selected works 08–10
の空枠、FIX: tools リアクション欄の左端、stack の日付バッジ）を
受けて構図を再編。loader・data・testid・h1・nav は不変。

- **/about**: 経験（Experience）を技術（Skills）の前に再配置し、
  `ExperienceCard` が cover 画像 + role + summary + 関連技術リンク
  （`skill.evidence.href === /portfolio/<slug>` で照合）を表示。
  `AboutHero` に `WorkRail`（cover サムネイル最大4枚、
  `url === null` の media は除外）。`SkillsList` を二段組
  ledger Grid に圧縮。`NARRATIVE_ORDER` / `AboutSectionSpy` /
  `e2e/about.spec.ts` の順序 assertion を同期。
- **/contact**: 唯一の active channel（GitHub Discussions）を
  主役ボード化。チャンネル行を PinnedArtifact 系の掲示面に昇格。
- **/links**: `site` グループを `EntranceSection`（entrance-scale
  の PinnedArtifact カード3列）に。外部グループは素材の異なる板へ
  （accounts=cork/赤ピン、development=pegboard/金属ピン、
  games=cork/ランプピン）— `GROUP_BOARD` map。`LinkRow` に
  `pinColor` 追加、URL は mono sm muted に降格。
  `links-group-<id>` アンカーは全維持。
- **/portfolio**: `SelectedWorks` の media 解決を
  `usableMedia()`（`url !== null` のみ）に統一。cover/extras/
  series 判定が null-url 行を「不在」として扱うため、空の灰色
  placeholder 枠が出ない。画像を持たない作品は新設の
  `SpecimenPlate`（PinnedArtifact paper に eyebrow・題・
  provenance・summary・case-study リンクを集約、
  `data-variant="specimen"` / `"feature-specimen"`）が枠を引き継ぐ。
- **/portfolio/$slug**: Implementation 節に「画面レール」を追加
  — 非 cover・公開可能な media を最大2枚、PinnedArtifact pin で
  prose の右カラム（7/5 split、`rhythm="feature"`）に掲示し、
  判断→成果が一続きで読める構成に。`stripProjectLinks()` で
  本文中の `[text](url)` が `project.links` と同一 URL を指す
  場合はリンクを解除しテキスト化 — 「成果」と「Links」の
  GitHub/Website 重複を解消（Links レールが唯一の canonical）。
- **/stack**: `RuntimeRelationMap`（lg+ の inline SVG 配線図）を
  runtime 節に追加 — Workers が TanStack Start→React の chain と
  Hono boundary を host、TypeScript が型付け、Vite が build、
  bindings (D1/R2/Static Assets) を併記。`StackItem.versionNote`
  を新設し `cloudflare-workers` に「Workers compatibility date」
  を付記（`2026-09-07` が裸の日付バッジだった問題を解消）。
  samples が2件の item（biome before/after、compression 比較）は
  「before ⇄ after」キャプション付きの2カラム比較面に。
- **/tools**: 一覧直下のリアクション案内ブロックの左端を一覧・
  注記と揃える margin 修正。
- **/now**: `NowFocus` の焦点ボードを二件の見比べ可能な
  side-by-side 構成に調整。

### 検証（本ラウンド）

- `pnpm exec tsc --noEmit` ✅ / `pnpm exec biome check`（変更ファイル）✅
- `pnpm run build` ✅（vite + build-tools 15 + check-client-bundle）
- `pnpm exec vitest run src/routes/stack src/contact src/about
  src/portfolio` → 37 files / 616 tests ✅
- `pnpm exec playwright test`（about / links / contact / now /
  stack / tools-index / portfolio）→ 48 passed, 1 skipped ✅
- `collect-composition.mjs --base-url=http://localhost:3023` +
  `composition:lint` → **13 routes PASS, 0 failing**
  （tools CL-12 warning 1件・既知の非ブロッキング）
- `audit-v2-l.mjs all` → axe: tools-color-palette iframe
  ベースライン（既知・許容）のみ、geometry desktop+mobile
  overflowX=0 全ルート ✅
- DOM 実測（:3023）: `stack-runtime-map` 表示、
  `stack-version-note-cloudflare-workers` = "Workers compatibility
  date"、detail implementation 節に screen figure、
  `/portfolio` の `data-variant` は feature/plate/series
  （dev では全 media が url を持つため specimen 経路は未発火 —
  url=null 環境での防御として実装）

## 追記 — Design-quality review 最終状態（goal §12/§13、2026-12-04）

owner 第2次差し戻し（§12.1）を受けた全公開 route の full-page
デザイン完成度レビューは design-round-1〜8 を反復後、コード変更を
伴わない現行状態の検証パス `design-round-verify` で
**light g01–g05 全5シート PASS を確認・archive 済み**
（`vision-review/design-round-verify/`、シート画像は同ディレクトリ
`sheets/` に commit — owner が GitHub 上で直接閲覧可能）。
各ラウンドの批評 markdown は `vision-review/design-round-N/` に
archive 済み。

- 収束までの主な構造変更: /commission の work-order JobTicket 6枚
  構成 + pinned packet、/contact の tag 帯・連絡先主役化、/links の
  material 別 board/grouping、/stack の RequestFlowMap/
  DataFlowMap + 章別リード構成、/activity の最新6件初期表示 +
  年/月グループ + ISO 日付 ja-JP 整形、/portfolio-detail の
  decision↔frame 対位 + 証拠ブロック別クリップ、/about の
  tape 重なり解消、/tools pomodoro サムネイル再撮影。
- 機械検査は最終 head でグリーン維持: round-17 までの axe/geometry
  audit JSON（axe は `tools-color-palette` iframe 内部 baseline のみ、
  overflowX=0）。
- コード最終 head: `4a6d16ea`（round-4 系 fix 以降コード変更なし、
  以降は audit/docs のみ）+ 本シート commit。branch head は push 済み。
- 初代 first-view sheet batch（欠陥チェック系、round-5 全 PASS）は
  `vision-review/round-5/` に記録 — 表示欠陥の非存在の証明であり、
  デザイン完成度の証明ではない（goal §12.1 の区別を維持）。

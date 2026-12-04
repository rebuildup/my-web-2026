# Proposal J — SCREENING ROOM 実装ログ

Issue #1266 / branch `1266-proposal-j`。コンセプト正本: `concept.md`。

## 完了

### 共有キット `src/editorial/screening/`（新規）
- `film.tsx` — `FilmPerforation`（インライン SVG スプロケット）、`FilmFrame`（ポスター風フィルムコマ＋タイムコードチップ）、`TimecodeChip` / `screeningTimecode`（決定的疑似タイムコード）、`SceneBreak`（場面転換バンド＋光スイープ）、`GrainOverlay`（フィルムグレインベール）。
- `chrome.tsx` — `ScreeningMasthead`（逆フィルム縁のマーキー帯）、`ScreeningPageHeader`（劇場プログラム型 h1 ヘッダ）、`ScreeningLegend`。
- `projectorist.tsx` — `Projectorist`: Melty を映写技師として配置。波長/スクロール方向/高速スクロールで `waving` / `look-*` / `run-*` / `idle` ポーズを切替（`petIdle`/`petReaction`/`petRun` キーフレーム再利用）。`prefers-reduced-motion` で静止第一フレーム。
- `index.ts` — バレル。

### モーション契約
- `src/editorial/reduced-motion.ts` に `SCREENING_ROOM_MOTION = 'screening-room'` を追加。
- `src/styles.css` に `[data-motion="screening-room"]` のレイヤー2 セレクタを追加。
- `panda.config.ts` に `screeningSweep` キーフレームを追加。

### 素材加工 `public/v2/j/`（新規）
- `grain.svg` — feTurbulence モノクロノイズタイル（GrainOverlay が使用）。
- `sprocket-tile.svg` — スプロケット穴タイル（ヒーローリールの縁として使用予定/装飾）。
- `changeover.svg` — 映画のチェンジオーバー キューマーク（場面転換の装飾）。
- ※ portfolio cover / tool preview の個別 webp 派生は未作成（cover は `/media/` の実行時 URL でプリベイク不可。フィルムコマ化は `FilmFrame` の SVG/Sprocket 合成レイヤで実装）。実映像フレーム抽出（`img/v2/j/frames/`）は対象動画が無いため未実施。

### Home `/`（新規 composition）
- `src/home/screening/home.tsx` — `ScreeningHome`: マストヘッド（NOW SHOWING＋ナビ）、ヒーロー「現在上映中」（h1/リードコピー/CTA/次回上映ティーザー＋Projectorist＋フィルムリール）、SceneBreak、レパートリー壁（`FilmFrame` ポスターカード）、CurrentProjects / ExploreSection / ステータス面（StatusTiles・ReactionsWidget・CounterTile・ambient signals）/広告スロット / EXIT 風コンタクトバンド / Footer / PetCompanion を新しい読み順で再構成。
- `src/routes/index.tsx` — loader は不変。`HomePage`+`SelectedWorks` band をやめ、`toScreeningWorks`（最大8件、cover 解決行のみ、`workMeta` 再利用）で `ScreeningWork[]` を渡す。`heroWorks`/`toHomeHeroWorks` は撤去。

### 維持した機能契約
- h1=`my-web-2026`（SiteMark+sr-only）、`section[aria-labelledby="hero-title"]` 内 `/about` リンク、`data-testid`（`home-hero`, `home-hero-lead`, `home-hero-about`, `home-hero-portfolio`, `home-hero-work`, `home-contact-link`）、セクション id（`works`/`current`/`explore`/`status`/`contact`）、SkipLink、reactions/counter/status tiles、privacy notice（Footer）、広告スロット、PetCompanion、同意バナー（root 側・不変）。

## 検証済み
- `pnpm exec biome check`（変更ファイル）: OK
- `pnpm typecheck`（tsc --noEmit）: OK
- `node scripts/check-architecture.mjs`: OK
- `node scripts/check-reduced-motion.mjs`: OK（screening-room フックのペア確認済み）

## 追記 — chrome 展開（第2段階）

### `/portfolio` index
- `ScreeningAttractBand`（legend "Now showing — Program", seed 5）を Breadcrumbs 直下に追加。
- `AttractReel`: 1 ページ目の cover 最大6件を `FilmFrame` の横スクロール（scroll-snap）リールとして配置し、各 `/portfolio/$slug` へリンク。見出し「予告編集 / Trailers」、section id=`attract-reel`。既存 `PortfolioList` 等の機能契約は不変。

### `/portfolio/$slug`
- `ScreeningAttractBand`（legend "Now showing", title=project.title, seed=slug の FNV 風ハッシュ）を追加。`PortfolioDetail` 本体・h1 契約は不変。

### `/tools` index
- `ScreeningAttractBand`（legend "Preview room", title "Tools"）+ `GrainOverlay` を追加。
- `/tools/<slug>` の embed shell は owner 決定（Issue #911）で chrome 無しのまま維持。disabled/blocked の ToolChrome 側も据え置き。

### その他の公開ルート（世界観 chrome のみ）
- `ScreeningAttractBand` + `GrainOverlay` を各ルートの PublicNav/Breadcrumbs 直下に追加（legend は映画館の区域名に対応）:
  - about → "Lobby" / now → "Now showing — Live" / stack → "Archive — Projection booth" / activity → "Archive — Activity" / keyboard → "Workshop" / links → "Directory" / contact → "Exit" / design-system → "Workshop — Specs" / projects.dotfiles → "Archive — Project"
- ページ本体（各 Page コンポーネント・h1・loader・JSON-LD）は一切変更していない。

### 資産台帳
- `quality/asset-license-inventory.json` に `screening-room-decor`（public/v2/j/*.svg 3点、repository-authored / MIT）を追加 → `pnpm assets:license:check` OK（WARN は既存 digits のみ）。

### 検証（第2段階）
- `pnpm exec biome check --write src/routes src/editorial/screening src/home/screening`: OK
- `pnpm exec tsc --noEmit`: OK（`src/routes/portfolio/index.tsx` の styled-system import 深さを修正: `../../../styled-system/css`）
- `node scripts/check-architecture.mjs`: OK
- `node scripts/check-reduced-motion.mjs`: OK
- `pnpm exec vitest run src/home src/portfolio src/editorial/screening`: 50 files / 772 tests 全 pass
- `pnpm build`: OK（vite build + 15 tools build + check-client-bundle）
- `pnpm assets:license:check`: OK
- `pnpm copy:i18n:check`: OK。`copy:approval:check` は base ref 必須の PR ゲートのためローカルでは未実施。

## 追記 — axe 監査指摘の修正（第3段階）

- **color-contrast（両テーマ）**: マーキー/eyebrow の warning 系テキストが 4.5:1 未満だった。
  - `src/editorial/tokens.ts` の `warning` スケールに `800: #92400e` / `900: #78350f` を追加。
  - `src/editorial/screening/chrome.tsx`（marquee・legend の2箇所）: `warning.500/_dark:warning.700` → `warning.800/_dark:warning.500`。
  - `src/home/screening/home.tsx`（「Now showing — 現在上映中」）: `warning.700/_dark:warning.300` → `warning.800/_dark:warning.300`。
  - `home.tsx` の `warning.600` は FilmPerforation（装飾 SVG・非テキスト）のため対象外。マーキーの琥珀色ルックは維持。
- **link-name（/portfolio、両テーマ）**: `src/portfolio/components/PortfolioHeroWall.tsx` の `portfolio-hero-plate` リンク（画像のみでアクセシブル名なし）に `aria-label={project.title}` を追加（K ブランチと同一の修正）。
- 検証: `tsc --noEmit` OK / `biome check` OK / `check-architecture.mjs` OK / `check-reduced-motion.mjs` OK / `vitest run src/portfolio src/editorial` 50 files・904 tests 全 pass。

## 未完了 / 既知のギャップ
- e2e（smoke.spec.ts 等）・Storybook・実機目視キャプチャは未実施。
- `public/v2/j/` の cover 派生 webp・実映像フレームは未作成（cover は `/media/` 実行時 URL のため）。
- `/tools/<slug>` embed shell は意図的に chrome 無し（Issue #911 owner 決定）。
- home ヒーローのセクション id が `works` を含む点は progress 記載どおり維持済み。

## 追記 — vision-review fix round（Issue #1266 v2 レビュー対応）

第1ラウンドのビジョンレビューで指摘された視覚欠陥への対応。全変更は Panda CSS のみ、機能契約（h1・loader・data-testid・JSON-LD）は不変。

### 可読性（小さな mono ラベル）
- `src/editorial/screening/chrome.tsx`: マストヘッドの NOW SHOWING マーキー、AttractBand の legend、`ScreeningLegend` を `xs`/`text.muted` → `sm`(+500/600)/`text.default` に引き上げ。ダークモードでの判読性を確保。
- `src/editorial/primitives/PageHero.tsx`: `asideLabel` を `xs`→`sm`。
- `src/editorial/primitives/EditorialIndex.tsx`（共有プリミティブ）: 連番を `sm`/600/`text.default`、メタを `sm` に。
- `src/routes/tools.index.tsx`: 件数ラベルを `CountRow`（"Now showing"/"Coming soon"、sm/600/`text.default`）化、セクション eyebrow を "01 — Now showing" / "02 — Coming soon" に。
- `src/routes/design-system/sections/ColorSwatches.tsx`: トークン名・キャプション・スウォッチラベルを `sm` 化（500 ステップは強調）。

### サブページの映画館語彙
- `src/routes/tools.index.tsx` `ToolPreviewBand`: `ScreeningLegend` ラベル + 上下 `FilmPerforation` レール、ツール名を `sm`/600/`text.default`。
- `src/about/components/AboutPage.tsx`: IdentitySection 前に `<SceneBreak scene={1} label="Programme" timecodeSeed={29} />`。
- `src/about/components/AboutHero.tsx`: aside ラベルを eyebrowMonoSm + "Narrative — programme"。
- `src/routes/design-system/DesignSystemPage.tsx`: `SectionIndex` に `<ScreeningLegend>Program — sections</ScreeningLegend>`、ボタンを minHeight 8・sm/600 に。

### `/portfolio` index
- `AttractReel` の各 `FilmFrame` に `caption={item.title}` を追加し、右端にスクロール可能を示すフェード（`bg.canvas` へのグラデーション、aria-hidden）。
- `ReactionsWidget` を AttractBand 直下から作品リストの**下**へ移動（`portfolio-list` ターゲットが何に反応するか明確化。Issue #1136 の Container 配置は維持）。

### `/contact`
- `PageHero` の aside に先頭 verified channel を「Now showing — exit」として表示（`NowShowingChannel`、`data-testid="contact-now-showing-link"`）。
- `PageSection` に `rhythm="compact"`（新規 beat: base 8 / lg 12）を追加し、channels セクションへ適用 — ヒーローから最初のリンクまでの空白を半拍に圧縮。

### `/` index
- マストヘッド title を `rebuildup`→`samuido`（サブページの PublicNav/ブランドと統一）。
- `MastheadNav` を 3 項目固定から `PUBLIC_NAV_ITEMS`（6 項目、labelEn）に統一、`sm`/600/opacity 0.9 に。
- ヒーロー右列の `Projectorist` を撤去し Melty の重複を解消（PetCompanion の bottom-right 1 体に集約）。

### `/portfolio/$slug` ヒーロープレート
- `PortfolioMediaFigure` に `frameObjectPosition` prop を追加し、`PortfolioHeroWall` の cover crop を `object-position: top` に — 中央クロップで切れていた表紙タイトル帯を保持。

### 検証（vision-review fix round）
- `pnpm exec biome check`（変更範囲）: OK
- `pnpm exec tsc --noEmit`: OK
- `pnpm exec vitest run`（home/portfolio/contact/about/editorial/screening）: 37 files / 530 tests 全 pass
- `node scripts/check-architecture.mjs` / `check-reduced-motion.mjs`: OK
- `pnpm copy:i18n:check` / `assets:license:check`: OK
- `pnpm build`: OK
- axe/geometry 監査 JSON を再生成（color-contrast 等の違反が解消されたことを反映）。
- Playwright スポットキャプチャ（6 ルート × desktop/mobile × light/dark、first view）を `.tmp/vision-fix/` に取得。目視評価はレビュー側で実施。

### 共有ファイルへの影響（スコープ確認）
- `src/editorial/primitives/EditorialIndex.tsx`・`PageHero.tsx`・`PageSection.tsx` は他提案/他ページも使う共有プリミティブ。変更はフォントサイズ引き上げと `compact` rhythm の**追加**のみで、既存 rhythm・既定値の見た目は不変（`compact` は opt-in）。
- 共有 analytics-consent ボタンの重なりは J 固有ではない共有所見として別途記録（本ラウンドでは未対応）。

## 追記 — vision-review fix round 2（第2ラウンド指摘対応）

第2ラウンドの codex ビジョンレビュー（`.tmp/v2/reviews-r2/j-*.md`、判定 FIX）で残った指摘への対応。すべて外科的な修正で、機能契約は不変。

### About 下端のマスコット × タイムコード重なり
- `src/editorial/screening/film.tsx` `SceneBreak`: バンドは全幅（`petSafeAreaStyle` の corridor は `md`/`lg` で 68/60px、`xl` で 0）なので、右端のタイムコードが fixed の PetCompanion（アクティブポーズで inline-end から約120px）に潜り込んでいた。`paddingInlineEnd` を `{ base:'6', md:'24', xl:'36' }` に変更し、コーナーを「booth 側の余白」として明示的に確保。`md`/`lg` はページ corridor が効くため控えめ、`xl` は corridor が消えるため広め。`base` は Issue #1162 の trailing-edge 許容コストを維持。
- Playwright 実測: `/about` の SCENE 01 バンドをペットの高さへスクロールした状態で chip 右端 1296px / ペット左端 1320px（1440px viewport）— 重なりなしを確認。

### タイムコード / レジェンドの判読性（ダーク帯）
- `TimecodeChip`: `fontSize xs→sm`、`opacity 0.72→0.85`（inverse バンドとフィルムマット上の暗色プレートで沈んでいた）。
- `SceneBreak` の `SCENE nn — label`: `sm→md`。`ScreeningMasthead` のマーキーと `ScreeningAttractBand` の legend / title も `sm→md` に揃え、帯のレジェンドを統一。

### Home マストヘッドのナビ統一
- `src/home/screening/home.tsx` `MastheadNav` を全面書き換え: EN ラベル・現在地表示なし・モバイルで3段折り返しだったものを、`PublicNav` と同じ契約に揃えた。
  - 同一 roster（`PUBLIC_NAV_ITEMS`）・日本語ラベル + バイリンガル `aria-label`・`isActiveRoute`/`aria-current="page"`・weight 700 + 2px underline の current 強調。
  - 折りたたみは `NAV_STRIP_QUERY`（44em コンテナクエリ）をマストヘッドバー自体に適用（`ScreeningMasthead` のバーに `containerType: 'inline-size'` を追加）— サブページと同じテキストフィット閾値で strip ⇄ Menu が切り替わる。
  - `Menu`/`Close` ボタン + ドロップダウンパネル（`aria-expanded`/`aria-controls`、Escape でトリガーへフォーカス復帰、ルート遷移で自動クローズ — `PublicNav` と同じ振る舞い）。パネルはバーの inline-end にアンカー（クラスタに `position: relative`）。ランドマーク名は `Site` のまま — e2e の chrome 契約（`/` は `nav[aria-label="Public"]` を持たない、`nav.spec.ts` / `compat|viewport/contract.ts`）を維持するため。
- 副次修正: バーが折り返した際に右クラスタが行頭に落ちていたのを `marginInlineStart: 'auto'` で inline-end に固定。

### ダークモードの弱コントラスト本文
- `text.muted` が暗背景に沈む指摘に対し、対象要素のみ `_dark` で `mono.ink.secondary`（dark `#b9b9c0`、light は `text.muted` のまま）へ: `SectionHeading` の description（About / Design System 等のセクション導入文全体）、`AboutHero` の prose、home の hero 副文と `subsectionDescriptionClassName`、design-system hero の rail/副文。inverse/field トーンの rebind はそのまま効く。

### Portfolio 予告リール 3 枚目（herdr-t3）
- 原因調査: リール3枚目は `herdr-t3` で、cover（`/media/portfolio/notion/b321f77b…png`）の平均輝度は約 3/255 — 実際にほぼ黒。1・3・4・5 枚目も暗め（24〜39）で 2 枚目のみ白（235）。
- 対応: `FilmFrame` に `overlay?: ReactNode` を追加 — 画像下端にグラデーション scrim + `neutral.0` インクのタイトルカード（`aria-hidden`、caption の装飾的複写）。`AttractReel` が `overlay={item.title}` を渡す。キャプション（フレーム下）は従来どおり残し、タイトルは二重に保証。

### 検証（vision-review fix round 2）
- `pnpm exec biome check`（変更 8 ファイル）: OK
- `pnpm exec tsc --noEmit`: OK
- `pnpm exec vitest run`（editorial/nav, SectionHeading, pet）: 83 tests pass
- `pnpm exec panda codegen` + `pnpm build`: OK
- Playwright 実測（`.tmp/j-*.mjs`）: desktop/mobile で strip⇄Menu の切替、パネルのアンカー位置（右端）、aria-current、オーバーレイ描画、About バンド×ペットの非重なりを確認。スクリーンショットは `.tmp/vision-fix/` に再取得済み。
- 注意: e2e の `nav[aria-label="Public"]` 契約を壊さないようマストヘッドのランドマーク名は `Site` を維持（上記）。

## 追記 — vision-review fix round 3（第3ラウンド指摘対応）

第3ラウンドの codex ビジョンレビュー（`.tmp/v2/reviews-r3/j-*.md`、デスクトップ PASS / モバイル FIX）で残った指摘への対応。

### Portfolio 予告リール: 作品名オーバーレイ × タイムコードの重なり（モバイル）
- 原因: `FilmFrame` のタイムコードチップは常に右下、`overlay` タイトル scrim は下端全幅。リールのフレームはモバイルで約120px幅しかなく、チップ（`HH:MM:SS:FF` + 余白）はほぼフレーム幅いっぱいに広がるため、`paddingInlineEnd: '14'` では右側をクリアできず、`my-web-2026` / `herdr-t3` のコマで両者が重なっていた。
- 対応: `src/editorial/screening/film.tsx` — `overlay` が指定されたフレームではタイムコードチップを**右上**（`insetBlockStart: '2'`）へ移し、タイトル scrim が下端バンドを専有する形にした。`overlay` のないフレーム（home のヒーローリール / レパートリー壁など）は従来どおり右下で、他サーフェスの見た目は不変。
- 実装メモ: Panda の静的抽出に合わせ、条件分岐は `css()` オブジェクト内のスプレッドではなく `cx(css(...), overlay ? css({insetBlockStart}) : css({insetBlockEnd}))` の2リテラルで記述。

### 引き続き deferred（本ラウンドでは未対応・契約上の理由あり）
- Home 本文への Melty マスコット重なり: `PetCompanion` の safe-area は Issue #1162 の契約であり、trailing-edge の許容コストとして deferred 済み。本ラウンドでも変更しない。
- 「解析の設定」（analytics-consent）ピルの重なり: 共有コンポーネントのため J 固有ではなく、別途対応事項として deferred。

### 検証（vision-review fix round 3）
- `pnpm exec biome check src/editorial/screening/film.tsx`: OK
- `pnpm exec panda codegen`: OK（`insetBlockStart` ユーティリティ生成確認）
- `pnpm exec tsc --noEmit`: OK
- Playwright 実測（`.tmp/j-r3-chip-check.mjs`、dev server :3021）: `/portfolio` のリール全6コマについてチップと scrim の bounding rect を取得 — モバイル 390px / デスクトップ 1440px ともに全件 `overlap: false`（チップ上端帯 505–535px / scrim 下端帯 600–663px で約65px分離）。スクリーンショットは `.tmp/j-r3-fix/` に保存。
- `pnpm build`: 実施（結果はコミット前に確認）。

## 追記 — Design expansion round（Issue #1266 proposal J、第2ラウンド）

オーナー指摘（浅いルートに attract band + grain を足しただけで本文が無変更）を受け、約12ルートをシネマ/上映の文法で**ページ全体の組版**に作り替えた。ローダー・データ・`data-testid`/セクション id/h1・`PublicNav`/`Breadcrumbs`・幾何 overflowX=0 の契約は不変。`/tools/$slug` 埋め込み殻は chrome なしのまま。

### キット拡張（`src/editorial/screening/programme.tsx` 新設）
- `CueTag` — 映写技師のキュー標（`CUE nn — label` + 任意タイムコードチップ）。実テキストなので `aria-hidden` ではない。
- `LeaderCountdown` — フィルムリーダーの "picture start" カウントダウン印（静的・装飾）。
- `PerforationRails` — 任意ブロックの上下にスプロケット帯を付ける汎用ラッパ（`FilmFrame` の画像契約を持ち込まない）。
- `FilmFramePlate` — 「ゲート」プレート（surface 塗り + hairline + 右上タイムコードチップ）。名簿・表・図版を上映面として囲む。
- `MarqueeWord` / `CreditLine` — 巨大ディスプレイ語（aria-hidden）とエンドロール行（名前—点線リーダー—mono メタ）。

### ルート別の組版
- `/now`: ヒーローに `LeaderCountdown`（seed 22）、focus 見出しに `CueTag`、focus グリッドと各 `FocusMedia` を `PerforationRails` で挟み、named/observed/closing の各セクション前に `SceneBreak`（scene 2–4）。
- `/stack`: ヒーローに「Projection booth」キュー、`StackAtlas` を `FilmFramePlate` 内に収め、各セクションに `CueTag`（`section.titleEn`）、`StackItemRow` に `SPEC nn` 行を追加。
- `/activity`: 「Screening log」「Showtimes ledger」のキュー、ハイライト帯を `PerforationRails` 内に、年見出しに `TimecodeChip`（年をシード）。
- `/keyboard`: ポスター図と booth コンソール（図+キー詳細）を `FilmFramePlate` で額装、「Booth poster」「Booth」キュー。
- `/links`: 各グループを `CreditLine` のエンドロール行に作り替え `PerforationRails` で挟み、末尾に `MarqueeWord` "Fin" + `LeaderCountdown`。
- `/contact`: 「Box office」キュー + channel 一覧を `PerforationRails` で挟む。
- `/commission`: attract band（"Private screening"）+ `GrainOverlay` を新規追加（従来 chrome なし）、6セクションにキュー、サービス群を rails 内、ソフトウェアを `FilmFramePlate` 内に。
- `/design-system`: 10セクション全てにキュー（キューシート化）。
- `/projects/dotfiles`: 「Print」キュー、README 抜粋 Disclosure を `FilmFramePlate` 内に、各セクションにキュー。
- `/about`: 7セクション（Programme/Notes/Repertoire/Showtimes/Ledger/Now showing/Coming soon）にキュー。
- `/tools`: ヒーローに「Preview room」キュー、棚（available/planned）を `PerforationRails` で挟む。
- `/portfolio/$slug`: 本文各セクション・Links・Adjacent にキュー。

### 検証
- `pnpm exec biome check`（変更18ファイル）: OK
- `pnpm run typecheck`（tsc --noEmit）: OK
- `pnpm build`: OK（tools 15件ビルド含む）
- `node scripts/check-reduced-motion.mjs`: OK（新規デバイスは全て静的・モーションなし）
- `node scripts/check-architecture.mjs`: OK
- Playwright 実測（dev server :3021、desktop 1280 / mobile 390）: 12ルート全て `overflow=false`、キュー/タイムコード描画を確認。スクリーンショットは `/tmp/1266*.png`。

## 追記 — axe color-contrast 回帰修正（d815eba7 後）

Design expansion round のコミット後に再生成した axe 監査で、ライト13ルート＋ダーク4ルートに `color-contrast` 違反が出た件への対応。詳細は axe-detail 実測（`.tmp/axe-detail-v2.mjs`）で切り分け。

### 原因と修正
- `TimecodeChip`（`src/editorial/screening/film.tsx`）の基底スタイルに `opacity: '0.85'` があり、`text.muted` の eyebrow 等の減光親の下で不透明度が乗算され、実効コントラスト 4.06–4.45（<4.5）に低下していた。→ 基底の `opacity` を削除し、`color: 'inherit'` を全強度に（兄弟ラベル文字と同じ扱いで既に合格域）。
- `FilmFramePlate` 右上のピン留めチップ（`src/editorial/screening/programme.tsx`）は常時ダークの `rgba(10,10,12,0.72)` スクリム上にあるのに `inherit` でライト面の暗色文字を引き継ぎ、実測 2.75:1。→ 固定ライトインク `color: 'neutral.0'`（`FilmFrame` の画像窓と同じプレートインク。スクリムは両 appearance で一定ダークなのでスキーム追従トークンは不適）+ `opacity: '0.9'` を明示。
- `/links` の `MarqueeWord` "Fin"（同ファイル）は 7% ゴースト文字で axe が 1.14:1 を検出。WCAG 1.4.3 の incidental-text 免除に相当する純装飾だが、実DOMテキストではどうやっても 3:1（大文字）に届かない。→ 単語を `::before` 生成コンテンツ（`content: 'attr(data-word)'`）で描画する形に変更。タイポグラフィ（clamp サイズ・heading 書体・トラッキング・大文字化・不透明度）は不変で、axe の color-contrast はDOMテキストのみを測るため装飾物として正しく監査対象外になる。props は `children: string` に限定（使用箇所は `Fin` のみ）。

### 検証
- `pnpm exec biome check`（変更2ファイル）: OK
- `pnpm run typecheck`（tsc --noEmit）: OK
- `node .tmp/axe-detail-v2.mjs`（j のみ、全16ルート×light/dark）: `tools-color-palette` iframe 内の既知ベースライン違反（2.84:1、ツール側HTML）のみ残存。他の全違反は解消。
- `node .tmp/audit-v2-j.mjs all`（j のみで axe + geometry 再生成）: axe JSON はクリーンに戻りコミット済み版と一致、geometry は全ルート `overflowX=0`（`/now` の `pos_absolute.inset-y_0` culprits は意図的な bleed 装飾で overflow なし）。

## 追記 — Design-fix round（Issue #1266 proposal J、THIN ページ再構成）

5系統のデザインレビュー（`j-light-g01`〜`g05`）で THIN 判定されたページを、ロード・データ・`data-testid`/セクション id/h1/nav の契約を変えずに再構成した。判定対象は `/commission`（THIN）、`/contact`（THIN）、`/links`（THIN）、`/portfolio/$slug`（THIN）、`/stack`（THIN）。`/about` は ADEQUATE だがレビュー指摘（代表作の見せ場・技術一覧の密度）に沿って併せて調整。STRONG 判定の `/index` `/activity` `/portfolio` `/design-system` `/keyboard` 系は無変更。

### `/commission` — 受付休止を主役に
- ステータス Panel 全体（`commission-status` testid・`commission-status-heading` id は維持）をヒーロー内へ移し、ページ最初のビューで「なぜこのページがあるか」を示す。従来はヒーローの一文と別セクションのパネルで同じ休止文を二度読ませていた。
- `<main>` の区画順を Services → Process → Requirements → Contact → Software に再配置（scope → estimate → contact の視線誘導、ソフトウェアクレジットは末尾）。
- Services を `SERVICE_FIELD_TONE`（development=field.code / video=field.design）付き `Panel` + `PerforationRails` + 2列 `Grid` に。
- Software のタイムコード重なりを解消: 6グループを `Grid columns={3}` の均等 3×2 にし、`TimecodeChip` は `FilmFramePlate` 下端の右寄せストリップへ移動（見出しに重ならない）。CueTag/eyebrow は表示順 01–05 に整合。

### `/contact` — Box office の主役化
- `PageHero` をやめ、`PageSection rhythm="hero" hero="statement"` + 12トラック `Grid` のカスタムヒーローに。右カラム（span 7/5）に新設 `BoxOfficeTicket` Panel — 唯一の連絡先 GitHub を初見で最も目に入る案内面として集約（`contact-now-showing-link` testid）。
- channel 台帳の直下に `ConditionsNote`（verified 表示の条件説明）を追加。`verifiedLabel()` / `UrlSegments()` を `ChannelRow` と共有化。
- `section[aria-labelledby]` は `contact-hero-title` と `channels-heading` の2つ、`contact-channels`・`li[data-channel-id]`・`contact-channel-link`・`contact-empty`・`contact-audit-due` の空状態分岐は不変。

### `/links` — サイト内導線と外部索引の分離
- 4グループ共通の `CreditLine`+`PerforationRails` 反復をやめ、`group.links.every(l => !l.external)` で構図を分岐。
- `site` グループ（全行がサイト内）は `SiteEntranceList`: 番号つき・ディスプレイ級タイトルの「入口」行（ページ最大の文字サイズ）。
- 外部グループは `ExternalAccountIndex`: 2列の密な name+account 索引。行は サービス名 — アカウント説明 — 右端に mono のホスト名のみ（URL は href に保持）。`links-group-*` testid と h1 は不変。

### `/portfolio/$slug` — ケーススタディ化
- 各 prose `PageSection` に `SECTION_TONES`（motivation=ground / architecture=sunken / constraints=ground / implementation=sunken / evidence=raised / retrospective=ground）を付与し、章ごとの面の強弱を変更。
- メディアを役割分担: `cover`=ヒーロー、`evidenceScreen`=最初の非 cover（なければ cover にフォールバック）、残りは implementation 本文の後に 2列 `PortfolioMediaFigure`（`frameAspectRatio="16 / 9"`・`frameObjectPosition="top"`・caption は alt フォールバック）。
- evidence 章は 12トラック grid で screen（span 5）+ リンク（span 7）を先に見せてから markdown。`EvidenceLinks` と共有 `PortfolioLinkAnchor`（Issue #871 の wrap props 維持）を新設。standalone links 章は `project.links` があり evidence 章がない場合のみ描画（`showLinksSection`）。

### `/stack` — 配信関係図とコード主役化
- runtime 章の冒頭に `RequestFlowDiagram`（`FilmFramePlate` 内）: Request → Cloudflare Worker（`src/server.ts` path dispatch）の分岐として Pages(TanStack Start SSR) / API boundary(Hono: `/api/v1` `/webhooks` `/oauth` `/integrations`) / Media(`/media/*` → R2) / Static assets(Workers Static Assets) / Data bindings(D1) をテキストノードで図示。`stack-items-*` の項目が所有する事実のみを再述。
- `samples` を持つ項目（biome-format-sample・biome-compression-decision）はサンプル Stack を Split の `gridColumn: '1 / -1'` で行全幅に逃がし、`CodeBlock` に新設の `wide` prop（640px measure cap 解除、overflow 契約は不変）を渡す。`stack-samples-*` の `data-code-block` 数=2、`stack-settings-biome-config` の collapsed Disclosure は不変。

### `/about` — 代表作ショーケースと技術一覧の密度
- Experience をテキスト台帳から `Grid columns={2} equalRows` のショーケースへ: 各作品カードは cover（`isCover` 優先、`PortfolioMediaFigure` `16/9` + `objectPosition: top`）+ facet/period + タイトル + `役割:` + summary をひとつのリンク面に。`/portfolio` への canonical 注記は維持。
- SkillsList を参照情報の密度へ: 項目を `paddingBlock 4→2`・gap `2→1` に締め、見出し書体を heading/bold から sans/600 へ、Badge ピルを mono のカテゴリ文字へ置換、evidence リンクを行末（`marginInlineStart: auto`）へ。グループ分け（context）と evidence の実リンクは不変。

### 付随修正
- `src/routes/{contact,projects.dotfiles,tools.index}.tsx`: 素の `ReactionsWidget` を `Container`+padding で包み、直下フッター注記と同じ左キー線に揃えた（g02 指摘）。
- `e2e/a11y/axe-manifest.ts`: `/activity` の期待タイトルを #1319 で変更済みの実タイトル「活動の記録 / Activity — rebuildup.dev」に追従（本ラウンド以前からの manifest ドリフト、axe スイートを赤くしていた）。
- `src/editorial/table-code.tsx`: `CodeBlock` に `wide?: boolean` を追加（既定は従来の 640px cap、`/portfolio` Markdown 経路は無変更）。

### 検証
- `pnpm exec biome check`（変更12ファイル）: OK
- `pnpm exec tsc --noEmit`: OK
- `pnpm exec vitest run src/about src/routes/stack src/contact src/portfolio/components/PortfolioDetail.test.tsx src/editorial/table-code.test.tsx`: 180 tests OK
- `pnpm run build`: OK
- Playwright（preview build）: `contact` `commission` `links` `stack` `about` `portfolio` `tools-index` `projects-dotfiles` 計52件 OK。`axe-public-routes` 21件 OK（変更ルート含む全公開ルート axe clean、tools-color-palette iframe の既知ベースラインのみ）。
- 実測（dev server :3021、desktop 1440 / mobile 390）: 全対象ルート `overflowX=0`。`/stack` の `data-code-scroll` は 960px 計測で長行のみ箱内スクロール（sw 1767 > cw 960、キーボード到達可能な focusable named region を維持）。
- 既知の pre-existing 赤（本差分と無関係・未着手）: `validate:fast` step1 `format:check` がコミット済みの `*.local.mjs` / 監査 JSON 群で落ちる、`check-table-code-a11y` が `src/routes/portfolio/index.tsx:252` のスクロールスナップリールを検出（#1266 既存コミット由来、STRONG ページのため今回は触らない）。

## 追記 — Design-quality review round 25 対応（j-light-g01〜g05）

### `/about` — 代表作を中盤の主場面へ（g01 THIN → FIX）
- `ShowcaseWork` を「興味」幕から「経験」幕へ移設: `showcaseWorkFor`（skills の evidence 引用数で選ぶ代表作、現状 multislicer）の cover を `FilmFrame` 16/10・12トラック 7/5 分割で全幅に据え、右列に summary + `制作姿勢 / Posture`（throughline 題名）+ `使った技術 / Built with`（引用 skill の decision）+ `制作過程 / Trail`（`project.links` を kind ラベル + host つき外部リンクで列挙、`about → portfolio` の import 禁止に触れないよう kind→表示語はローカル表 `PORTFOLIO_LINK_KIND_LABEL`）+ case study リンクを配置。
- `InterestsSection` は throughline のコンパクト索引（2列・sm 本文）に縮小。`ExperienceSection` は `tone="raised" rhythm="feature"` + `variant="default"` 全幅で、ShowcaseWork → `その他の公開作 — Reference stills`（残り作品を 2/3 列の密なカードへ。premiere 用の `featuredCardLinkStyle` は退役）→ /portfolio 注記の順。
- `CurrentSection`（現在）に `rhythm="feature"` + `variant="default"` 全幅 + 罫線 1 列・lg で xl 本文とし、大きな余白と焦点を回復。

### `/contact` — 確認履歴のレコード整列（g02 FIX）
- `ChannelRow` / ヘッダ行を `alignItems: baseline → start` に変更し、窓口名・確認結果・根拠 URL の上端を同一行に揃えた（URL が行左下に落ちる縦ずれを解消）。base は 2 列（窓口名が全幅、確認結果＋根拠が同じ行）でモバイルも横読みを維持。`contact-channel-*` / `contact-channels` testid は不変。

### `/links` — 外部索引の用途別組版（g03 THIN → FIX）
- `accounts` は name↔ID 照合行（`AccountServiceIndex`）を維持。
- `development` の `PurposeVisitIndex` を用途ブロックの段組みへ再構成: 用途（技術記事 / コンテスト記録 / プロフィール / エッセイ / コード）をブロック頭に据え、ブロック自体を base 1 列 → md 2 列 → lg 3 列のグリッドに。行は `番号 · タイトル … host` + 字下げ description のコンパクト形。連番は従来通りフラット在庫順。
- `games`（SHORTS リール）は per-cell 罫線を外し padding を締め、FIN へ抜ける軽い横並びに。

### `/now` — 冒頭を「いま進めていること」へ（g04 THIN → FIX）
- `NowHero` を rail/scene の 12 トラック分割から縦積み 1 答えへ: ページタイトル → 「いまの焦点 / In focus」 head → `NowProtagonist`（21/9 シネマフレーム）を一続きの構成にし、my-web-2026 の画面と「現在の取り組みのうち何か」が一つのまとまりとして読めるようにした。
- 名付けたプロジェクト章に `rhythm="feature"`（優先度＝面積・余白の weightBands を強調）。観測リポジトリ章は `ledger` 行の計測値（最終更新 / 直近窓）を `md` semibold へ一段上げ、見出しを読まずとも「新しさ」がレイアウトから分かるようにした。

### `/design-system` — CLS スペーサーのリズム圧縮（g02 指摘）
- `ImageCls` の lazy-offset スペーサーを `220vh → 80vh` に縮小。07 章の直前に既に数千 px のセクションが積まれており、Chromium の lazy 閾値（fast 回線 1250px）を大きく超えるため、ハッチ帯の閲覧リズムを削減しても `e2e/image-cls.spec.ts` の前提（lazy が初期遷移で eager 化しない）は維持される。`data-cls-spacer` / `data-cls-*` フックは不変。

### 検証
- `pnpm exec biome check`（変更7ファイル）: OK（format 自動修正済み）
- `pnpm exec tsc --noEmit`: OK
- `pnpm exec vitest run src/about/components/LinksPage.test.tsx src/routes/now src/home/current/CurrentProjects.test.tsx src/about/load.test.ts src/contact`: 82 tests OK
- dev server :3021 実測: `/about` `/links` `/now` `/contact` `/design-system` すべて 200。`/about` に `Signature work` / `Reference stills` / 各 portfolio リンク、`/links` に `links-group-{site,accounts,development,games}`、`/now` に `now-protagonist` / `now-named-section` / `now-observed-section` を確認。

## 追記 — Design-quality review 最終状態（goal §12/§13、2026-12-04）

owner 第2次差し戻し（§12.1: テキスト主体・下層ページへの表現展開不足・
first-view PASS と全ページ品質の混同禁止）を受け、全14公開 route の
full-page capture に対するデザイン完成度レビューへ移行し、
design-round-1〜31 を反復した。各ラウンドの批評 markdown は
`vision-review/design-round-N/` に archive 済み。

- **最終結果: design-round-31 で light g01–g05 全5シート PASS**
  （round-31 README + `j-light-g0{1..5}.md`、シート画像は同ディレクトリ
  `sheets/` に commit — owner が GitHub 上で直接閲覧可能）。
- 収束までの主な構造変更: /commission の ServiceBand/領域別再構成、
  /contact の黒パネル protagonist 化と確認履歴の視線接続、/links の
  SiteEntranceList/ExternalAccountIndex/PurposeVisitIndex による
  索引↔本文の空間対応、/now の NowHero 一続き構成と weightBands、
  /stack の RequestFlowDiagram + act-band 主役図 + spec ledger の
  disclosure 化、/about の ShowcaseWork（興味→技術→作品の連関を
  一画面に）、/portfolio/$slug の章別 tone + evidence 章の
  screen+links 先行 grid + evidence marker の inline style 化、
  /activity の LeadWork 全幅主役化、/tools の「Now showing」
  キュレーション、/projects/dotfiles の BoundaryMap→BoundaryHandoff。
- 機械検査は最終 head でグリーン維持: `screening-room-axe-audit-r31.json`
  / `screening-room-geometry-audit-r31.json`（axe は
  `tools-color-palette` iframe 内部 baseline のみ、overflowX=0）。
- コード最終 head: `c14addb9`（fix）+ `36564d86`（audit）+
  `3bf87830`（archive）+ 本シート commit。branch head は push 済み。
- 初代 first-view sheet batch（欠陥チェック系、round-4 全 PASS）は
  `vision-review/round-4/` に記録 — 表示欠陥の非存在の証明であり、
  デザイン完成度の証明ではない（goal §12.1 の区別を維持）。

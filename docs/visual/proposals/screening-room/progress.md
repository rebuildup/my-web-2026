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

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

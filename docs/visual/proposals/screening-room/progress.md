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

## 未完了 / 既知のギャップ
- `/portfolio` index・`/portfolio/$slug`、`/tools` — 未着手（既存 `PortfolioList`/`PortfolioDetail`/tools ルートは機能契約が重いため、共有キットの chrome 適用を検討中）。
- about/now/stack/activity/keyboard/links/contact/design-system/projects.dotfiles — 未着手。
- `pnpm build` 全体・vitest 関連スイート・目視キャプチャ — 未実施。
- `public/v2/j/` の cover 派生 webp・実映像フレーム — 未作成（上記理由）。

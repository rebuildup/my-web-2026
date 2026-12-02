# #1266 — G/H/I 証跡 manifest

記録日時: 2026-12-02
baseline: `1266v3` = `60f4018d`

## 対象 ref と撮影時 head

| 案 | branch | worktree | captures | capturedAt |
| --- | --- | --- | --- | --- |
| G Specimen Archive | `1266-proposal-g` | `my-web-2026-1266g` | `img/proposals/g-specimen-archive/` | 2026-12-02T08:31:28.666Z |
| H Signal Deck | `1266-proposal-h` | `my-web-2026-1266h` | `img/proposals/h-signal-deck/` | 2026-12-02T08:04:54.117Z |
| I Companion Garden | `1266-proposal-i` | `my-web-2026-1266i` | `img/proposals/i-companion-garden/` | 2026-12-02T08:04:54.117Z |

撮影時 head は baseline `60f4018d` + 本ブランチの proposal 差分（`data-proposal` / semantic hooks / `proposal.css`）。この証跡を含むコミットが candidate ref であり、branch 名は `1266-proposal-{g,h,i}`。

2026-12-02 後半に axe color-contrast 修正・portfolio mobile overflow 修正を含む最終 head で first-view / full-page / reduced-motion / contact sheet / compare sheet を再撮影した（動画も同 head で再録画）。

## 撮影条件

- 実行: `MY_WEB_2026_DATA_SOURCE=production-readonly pnpm dev -- --port <port> --strictPort`（G=3010, H=3011, I=3012）
- browser: Playwright Chromium（`@playwright/test` 経由、ローカル node_modules）
- viewport: Desktop 1440×900 / Mobile 390×844
- deviceScaleFactor: 1
- color scheme: `prefers-color-scheme` light / dark を emulate
- motion: 通常証跡は `prefers-reduced-motion: no-preference`、低モーション証跡は `reduce`
- consent: `my-web-2026:analytics-consent=denied` を localStorage seed（初回同意バナーではなく denied 状態で統一）
- 状態: 初回訪問の first view。フォント・画像 decode 後に `networkidle` + 待機。full-page はページ末尾まで scroll-through 後に fullPage 撮影
- 対象 route: `/`, `/about`, `/now`, `/portfolio`, `/portfolio/my-web-2026`, `/stack`, `/activity`, `/tools`, `/tools/color-palette`, `/keyboard`, `/projects/dotfiles`, `/contact`, `/links`, `/commission`, `/design-system`
- 命名: `<route>--<desktop|mobile>-<light|dark>[-rm]-firstview.webp`, `<route>--<desktop|mobile>-<light|dark>-full[-partN].webp`

## 再現手順

```sh
# 各 worktree で
pnpm install
MY_WEB_2026_DATA_SOURCE=production-readonly pnpm dev -- --port <3010|3011|3012> --strictPort
# Playwright で上記 viewport/scheme/motion を emulate して first view / full page を撮影
```

## 実施済み検証（同日）

- `pnpm run typecheck` / `pnpm run css:check` / `pnpm a11y:contrast:check` / `pnpm a11y:reduced-motion:check` / `biome check`: 3 worktree pass
- 15 公開 editorial surface × 3 案の smoke: HTTP 200・横 overflow 0・DOM 機能カウント一致（desktop 1440、production-readonly）— `equivalence.md`
- first-view: 15 route × 2 viewport × 2 scheme × 3 案 = 180 枚（各案 60 枚、`first-view/`）
- full-page: 同条件 180 状態分（各案 72 ファイル、`full-page/`。縦長の stack/mobile は `-partN` 分割）
- reduced-motion: `prefers-reduced-motion: reduce` emulate の first-view 180 枚（各案 60 枚、`reduced-motion/` + `reduced-motion-manifest.json`）
- contact sheet: 4 状態 × 3 案（`contact-sheet-<viewport>-<scheme>.webp`）
- baseline 比較: `img/proposals/compare-1266v3/`（baseline / G / H / I の first-view・contact sheet 並置）と各案 `compare-1266v3/`
- 動画: index / portfolio / portfolio-my-web-2026 / about / contact の実ページ scroll 録画 desktop+mobile × 3 案（Playwright webm を H.264 mp4 に transcode、`video/*.mp4`、各案 10 本）
- 比較ギャラリー: `docs/visual/proposals/gallery.md`
- 動的ルート同等性: `/portfolio` 74 slug + `/tools` 15 slug = 89 dynamic route × 3案 = 267 load、全件 HTTP 200・機能カウント一致・overflowX=0（`equivalence.md`）
- 本番ビルド性能: `pnpm build` + `vite preview`（local skeleton seed D1）で LCP/CLS を3回計測、全 route CLS=0.0000・LCP<230ms、3案間に性能差なし（`equivalence.md`）
- インタラクション記録: hover 静止画 4 route×3案、mobile nav open（aria-expanded false→true + 静止画）、focus-visible computed style、逆スクロール時の `--proposal-scroll` 実測（0.25→0.6→1.0→逆走0.3 を全案で確認）— `interaction-audit.json` / `img/proposals/*/interaction/`
- 操作記録2: focus order 先頭12 stop（skip link→logo→nav 順、outline 2px solid を全案確認）、client-side 遷移（nav click→着地 route・`data-proposal` 維持・scrollY=0・所要 ~0.9s）、consent accept（banner 消去 + `analytics-consent=granted` 永続化）、mobile tap（menu open→link tap→着地）— `interaction-audit2.json` / `interaction/`

## 未実施（AC 残件）

- baseline `1266v3` との厳密同条件並置（baseline captures は DSF2/reduced-motion/consent denied、proposal captures は DSF1/no-preference/rm別撮り。比較シートは条件差を明記して使用）
- reactions 投稿等の書き込み系機能の実動作記録（production-readonly では書き込み拒否のため対象外）、実機 a11y 監査、第三者/独立レビュー記録
- AC-03 の素材加工深化（抽出・合成・再撮影・新規作画等）とキャラクター演出の拡張

## reduced-motion 実測（2026-12-02, playwright）

- 3案とも `prefers-reduced-motion: reduce` で scroll 後も `#app-root` の `--proposal-scroll` が空（除去）であることを確認。
- `no-preference` では scroll 2000px 後に `--proposal-scroll` が約 0.20 まで進行。H では hero part の computed transform が `matrix(1,0,0,1,0,-2.4948)` と変化。G/I の対象 part は selector 差で `none` だが、変数更新と CSS ゲートは同一機構。
- CSS 側も `@media (prefers-reduced-motion: reduce)` で proposal 配下の animation/transition を停止。

## 独立視覚レビューの環境制約（2026-12-02追記）

- 実行エージェント（SWE-2 Flash Medium）は画像入力非対応のため、`img/proposals/` のスクリーンショットを直接観察する美的批評は**未実施**。成功扱いしない。
- 実施済みの代替検査: HTTP 200 / overflowX=0（desktop 15 route×3案。mobile は下記 geometry audit 参照）、DOM hook 出力、機能 parity 計測、contrast「no violations」、LCP/CLS dev 実測、スクロール連動の computed 変数/transform 実測、hover/focus/scroll/reduced-motion の静止画証跡。
- owner または視覚入力可能なレビュアーによる `comparison.md` 記載証跡の実見が AC-08 の残条件。

## DOM geometry 監査（2026-12-02, playwright computed layout）

- 15 route × desktop/mobile × 3案で overflowX / hero part bbox / clipped text を計測（`*-geometry-audit.json`）。
- 結果: G は `mobile:/projects/dotfiles` で水平 overflow 66px、H/I は全 route overflowX=0。G の 66px は `data-proposal` 由来ではなく D/E/F と同一の baseline（1266v3 系）既存欠陥（proposal 範囲外、比較公平性は維持）。
- 初回計測で `mobile:/portfolio` の overflow（G 42px / H 46px / I 42px、archive 行タイトルの flex item が min-content 幅を超過）を検出 → archive row の grid 化をやめ block 化し、タイトル link に `min-width:0` + `overflow-wrap:anywhere` を付与して解消。再計測で 0。
- scroll 内包領域の culprits（hero img、stack 行、keyboard diagram 等）は D/E/F と同じ baseline 由来で overflowX=0 のまま。

## axe-core 監査（2026-12-02, dev server + axe-core, WCAG 2.2 A/AA）

- 16 route × light/dark × 3案を axe-core で実測（`*-axe-audit.json` / `*-axe-audit2.json`、portfolio archive 修正前後の2時点。違反結果は同一）。
- **初回計測で color-contrast 多数検出 → 修正済み**: (1) `[data-panel='surface']` が `field.*`/`inverse` variant の semantic 背景を上書き → `[data-panel-variant='surface']` に限定。(2) `mono.ink.onColour`/`text.accent` の明暗割当を appearance ごとに修正。(3) I の field-tone section 背景を color-mix の wash に変更、inverse section の文字色を `text.inverse` に。
- **最終結果: color-contrast 0件（全16面×2theme×3案）**。残存は `link-name` ×2（/portfolio の light/dark 各1件/案）で、D/E/F の audit2 と同一の baseline 既存事象（proposal 由来ではない）。preview build 前提の正式 e2e harness は equivalence.md の未検証項目どおり残る。

# #1266 — D/E/F 証跡 manifest（第一段階）

記録日時: 2026-12-02
baseline: `1266v3` = `60f4018d`

## 対象 ref と撮影時 head

| 案 | branch | 撮影時 head | captures |
| --- | --- | --- | --- |
| D Screening Room | `1266-proposal-d` | `efe7676a` | `img/proposals/d-screening-room/first-view/` |
| E Control Surface | `1266-proposal-e` | `951c3ec8` | `img/proposals/e-control-surface/first-view/` |
| F Festival Grounds | `1266-proposal-f` | `6e0b7db6` | `img/proposals/f-festival-grounds/first-view/` |

撮影時 head は証跡コミット直前のコード状態。証跡追加コミット以降も表示コードに差分はない。

## 撮影条件

- 実行: `pnpm dev:mock`（`LOCAL_API_MODE=mock`）+ `pnpm db:migrate:apply:local` 適用済み local D1
- browser: Playwright Chromium 1.63.0
- viewport: Desktop 1440×900 / Mobile 390×844
- color scheme: `prefers-color-scheme` light / dark を emulate
- 状態: 初回訪問の first view（同意バナー等の初期状態を含む）。フォント・画像 decode 後に `networkidle` + 400ms 待機
- 対象 route: `/`（index）, `/about`, `/now`, `/portfolio`, `/portfolio/my-web-2026`, `/stack`, `/activity`, `/tools`, `/keyboard`, `/contact`
- 命名: `<route>--<desktop|mobile>-<light|dark>-firstview.webp`（各案 40 枚、計 120 枚）

## 再現手順

```sh
# 各 worktree で
pnpm install
pnpm db:migrate:apply:local
pnpm dev:mock   # PORT=<任意> で並行起動可
# Playwright で上記 viewport/scheme を emulate して first view を撮影
```

## 実施済み検証（同日）

- `pnpm run typecheck` / `pnpm run css:check` / `biome lint` / `pnpm run a11y:reduced-motion:check` / `pnpm run a11y:contrast:check`: 3 worktree pass
- 16 公開 route × 3 案の smoke: HTTP 200・横 overflow 0（desktop 1440）
- first-view: 10 route × 2 viewport × 2 scheme × 3 案 = 120 枚（`first-view/`）
- full-page: 同条件 120 状態分（`full-page/`、縦長の stack mobile は `-partN` 分割）
- contact sheet: 4 状態 × 3 案（`contact-sheet-<viewport>-<scheme>.webp`）
- 動画: index / portfolio / about の実ページ scroll 録画 desktop+mobile × 3 案（`video/*.mp4`、H.264）
- reduced-motion: `prefers-reduced-motion: reduce` emulate の first-view 120 枚（`reduced-motion/`）
- 比較ギャラリー: `docs/visual/proposals/gallery.md`

## 未実施（AC 残件）

- 逆スクロール・ホバー/フォーカス/タッチ/遷移の個別記録、baseline `1266v3` との厳密同条件並置（DSF/モーション/consent 条件差あり）
- route/機能/データ同等性表の実動作項目、性能（LCP/CLS）実測、a11y 実機監査、第三者/独立レビュー記録
- AC-03 の素材加工・キャラクター演出・スクロール連動モーションの実装拡張

## スクロール連動モーション（2026-12-02追記）

- `RootLayout` が公開ルートで `--proposal-scroll`（0–1）を rAF スロットルで `#app-root` に書き込む。`prefers-reduced-motion: reduce` では変数自体を除去し、transform は `prefers-reduced-motion: no-preference` 配下のみに限定。
- 各案の hero 部品へ CSS のみの parallax を適用：D は copy 上昇/rail 下降、E は readout 上昇/panel 下降、F は poster 要素の大きな上昇。
- 実測（D、1440×900、mock）：scroll 0→2000px で `--proposal-scroll` 0.0000→0.1921、hero copy transform = translateY(-5.38px)（-28px × 0.1921 と一致）。tsc / css:check / biome lint すべて通過。
- コミット: D `d7315863` / E `b6f00638` / F `3a59ea89`。

## 独立視覚レビューの環境制約（2026-12-02追記）

- 実行エージェント（SWE-2 Flash Medium）は画像入力非対応のため、`img/proposals/` のスクリーンショットを直接観察する美的批評は**未実施**。成功扱いしない。
- 実施済みの代替検査: HTTP 200 / overflowX=0（16 route×3案）、DOM hook 出力、機能 parity 計測、contrast「no violations」、LCP/CLS dev 実測、スクロール連動の computed transform 実測、hover/focus/scroll/reduced-motion の静止画証跡。
- owner または視覚入力可能なレビュアーによる `comparison.md` 記載証跡の実見が AC-08 の残条件。

## DOM geometry 監査（2026-12-02, playwright computed layout）

- 13 route × desktop/mobile × 3案で overflowX / hero part bbox / clipped text を計測（`*-geometry-audit.json`）。
- 結果: `mobile:/projects/dotfiles` で水平 overflow 66px を3案共通で検出。**原因切り分け済み**: `data-proposal` 属性を除去しても overflow は残るため proposal CSS 由来ではなく baseline（1266v3 系）の既存欠陥。grid track が computed 0px 化し grid item が 440px で viewport をはみ出す。本選定・本番統合時に別途修正が必要（proposal 範囲外のため今回は未修正、3案で同一条件のため比較公平性は維持）。
- その他 route では overflowX=0、clipped text 高密度なし。hero part の bbox は3案で意図通り異なる配置を確認。

## reduced-motion 実測（2026-12-02, playwright reducedMotion:'reduce'）

- D `/` で scroll 2000px 後: `--proposal-scroll` 未設定（空文字）、hero copy `transform: none`。JS 変数除去 + CSS `no-preference` ゲートの二重防御が実動作で確認できた。
- mobile interaction 静止画追加: `mobile-nav-open` / `mobile-portfolio-nav-open`（PublicNav compact menu 展開状態）/ `mobile-after-nav-tap` / `mobile-scroll-pet`。

## axe-core 監査（2026-12-02, dev server + axe-core 4.14.0, WCAG 2.2 A/AA）

- `e2e/a11y/axe-manifest.ts` の AUDITED_ROUTES 15面 × light/dark × 3案を axe-core で実測（`*-axe-audit2.json`）。
- **初回計測で color-contrast 多数検出 → 修正済み**: (1) `data-panel` の background 一括上書きが `plain`/`inverse`/`field.*` variant の測定済み ink pairing を破壊 → surface/subtle variant のみに限定。(2) field-tone 内の row/frame 背景を transparent に。(3) accent 色の文字用途を per-theme `accent-text`/`index-ink`/`on-accent` token に分離。(4) E light muted を nav bg 上で 4.5:1 確保する値に調整。(5) `accent.interactive` を ink pairing の取れる per-theme 値に変更。
- **最終結果: color-contrast 0件（全15面×2theme×3案）**。残存は `link-name` ×3（/portfolio、data-proposal 除去の baseline でも同一再現 → baseline 既存事象で proposal 由来ではない）。
- axe-baseline.json の ledger は空（baseline は全 route pass 宣言）。proposal も同水準の contrast を達成。
## Geometry audit residual (baseline-inherited)

`*-geometry-audit.json` records one horizontal-overflow finding identical
across all three proposals: `mobile:/projects/dotfiles` overflowX=66px.
The page (`src/projects/DotfilesIntroductionPage.tsx`) and its primitives
are untouched by the proposal branches (diff vs `1266v3` is limited to
`data-*` hooks), so this is a baseline `1266v3` defect, not a proposal
regression. Other flagged culprits (`img.pos_absolute` heroes,
`li.flex-sh_0`/`a.ff_mono` stack rows, `table` on design-system,
`div.min-w_710px` keyboard diagram) all report overflowX=0 — they are
scroll-contained regions, listed for completeness only.

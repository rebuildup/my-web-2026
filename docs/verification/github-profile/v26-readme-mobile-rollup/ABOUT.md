# v26 — mobile activity-map 集計行ラベル修正の before/after 証跡（Issue #1393）

PR #1416（`1393e`）の Proof 用証跡。独立画像レビューで確認した実
defect「mobile `activity-map` の `Other public (n)` が truncate
される」に対し、同一条件の変更前後を記録する。

## 変更内容

`src/http/github-profile/data/bands.ts` の `renderRepoTable` で、mobile
aggregate 行（`dim`、meter を描かない）だけ label 幅を named row
用の狭い name column ではなく、解放された bar zone 側へ広げた
（`dimNameW = commitsRight - x - 96`）。desktop は従来どおり
`nameW` を使うため無変更。

## 撮影方法

- 実ページ `https://github.com/rebuildup` を headless Chromium で
  読み込み、profile surface 4 種（identity / vitals /
  top-languages / activity-map）の **Camo リクエストだけ**を
  Playwright route で local real-data SVG render
  （`.tmp/realdata-{before,after}/svg`）へ差し替えた
- before/after は同一の production D1 snapshot dump
  （`.tmp/realdata/*.json`、observedAt = 2026-11-30 09:00 JST）から
  render しているため、データ差ではなく `bands.ts` の差だけが
  画像へ出る
- still は `scripts/capture-github/profile-readme.mjs` と同じ
  scroll-stitch 方式（viewport tile を実 scroll + 2s settle → 縦
  composite）で、stitch 後に profile surface 4 領域の ink 率を検査
- motion は Profile section への実 scroll 中 18 フレームを
  contact sheet 化（light のみ。theme は同一 renderer の配色差）

## 成果物

| path | 内容 |
|---|---|
| `before/readme-mobile-light.png` / `after/readme-mobile-light.png` | mobile 390px light の README 全体 still |
| `before/readme-mobile-dark.png` / `after/readme-mobile-dark.png` | mobile 390px dark 同上 |
| `before/readme-desktop-light.png` / `after/readme-desktop-light.png` | desktop 1280px light 同上（desktop 非退行 control） |
| `before/motion-mobile-light-sheet.png` / `after/motion-mobile-light-sheet.png` | mobile-light の登場時系列 18 フレーム sheet |
| `before/capture-report.json` / `after/capture-report.json` | status・画像数・broken・ink 率・override hit の機械記録 |
| `crops/activity-map-mobile-light-{before,after}.png` | activity-map mobile-light の拡大 crop |
| `surface-diff.json` | surface 領域限定の画素差・SVG byte 差・TTFB baseline |

`desktop-dark` / `desktop-light` motion も同一 harness で撮影済み
（`capture-report.json` に ink PASS と override hit を記録）だが、
本 PR では代表画像のみ commit する。desktop の SVG bytes は
before/after で完全一致（`surface-diff.json`）。

## 結果

- 全 variant で `status=200`、**broken 0**、profile surface
  **4/4 検出・ink 検査 PASS**（inkMin: desktop-light 0.069、
  mobile-light 0.074、mobile-dark 0.077）
- override hit は各 phase 24 件（4 surface × desktop/mobile ×
  light/dark が still + motion で要求されたもの）で、local SVG が
  実際に配信されたことを確認
- **before**: mobile `REPO OUTPUT` の aggregate 行が
  `Other public (4…` に truncate（`surface-diff.json` の
  `beforeHasTruncated: true`）
- **after**: 同じ行が `Other public (44)` と最後まで読める
  （`afterHasFull: true`）。`Private repos` も truncate されない
- SVG bytes: mobile light/dark は 15,063 → 15,062 B（ellipsis 1
  文字分の差）、desktop は 19,253 B で完全一致
- **surface 限定画素差**: desktop-light = 0、mobile-light =
  0.000151、mobile-dark = 0.000158。差分は mobile
  `activity-map` の aggregate label のみに局在し、identity /
  vitals / top-languages は 0
- **配信性能**: 公開経路は stored rendered surface の R2 read
  であり、今回の変更は refresh 時の renderer のみ。prod
  `rebuildup.dev` の warm TTFB（mobile light, 3 回計測）は
  identity 0.17–0.25s、vitals 0.16–0.33s、top-languages
  0.15–0.26s、activity-map 0.15–0.24s で、v0.20.0 post-deploy
  記録と同等。render 側の差分は truncate 幅の定数計算 1 行で、
  応答サイズは mobile で 1 B 減・desktop で不変

## 注意

- これは機械的証跡であり、#1393 のデザイン受入はユーザーの実画像
  レビューによる（§29.3）。本 Issue は受入まで open を維持する
- before/after は同一 snapshot dump 由来のため prod の最新値とは
  異なる場合があるが、before/after 比較としては同一条件が成立する

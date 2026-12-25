# release-0-26-4 frozen-candidate vs production captures (Issue #1731)

このブランチは **マージしません**。#1731 の恒久ゲートに従い、公開判断前に
実際の公開候補と現行本番を同一条件で比較するための実 PNG だけを固定して置きます。

## 対象（最終候補）

- **候補（candidate）**: `release-0-26-4` HEAD
  `fb97ff05a51fe2e13093d5a04097528e360212b3`（#1704 `00c60d586` + #1734
  `fb97ff05a` 統合後の最終 SHA）。
- **freeze run**: [51800692161](https://github.com/rebuildup/my-web-2026/actions/runs/51800692161)
  （`workflow_dispatch` / success）。
- **撮影対象ビルド**: 同 run の artifact
  `cf-build-output-fb97ff05a51fe2e13093d5a04097528e360212b3`。配信には
  `pnpm build` 済み `.cloudflare/output/v0` を `vite preview --mode development`
  （port 15981）で供した。供給物の `workers/default/assets/**` と
  `workers/default/bundle/index.js` は CI artifact と **byte 同一**
  （`diff -qr` / `cmp` で差分なし。`worker.config.json` のみ preview 用 path 差）。
  よって本セットは freeze 成果物そのものの配信確認になる。
- **データ**: candidate は `MY_WEB_2026_DATA_SOURCE=production-readonly`
  （remote D1/R2 read-only、書込み拒否）で描画。本番と同じ実データ・
  reactions 有効状態。
- **本番 baseline**: `https://rebuildup.dev`（撮影日 2026-12-26、撮影時点の
  現行 production）。

## 撮影条件（candidate / production で同一）

- Playwright `chromium`、`deviceScaleFactor: 1`、full-page PNG。
- viewport: PC 1280×900 / SP 390×900 の 2 幅（#1731 指定）。
- consent 状態: 両側で「同意する」を押下（同意済み状態で統一）。
- 画像は全件 `loading=eager` 化 + scroll 走査 + `decode()` 検証済み
  （全 PNG で `UNLOADED` 0 件）。
- CSS / Web Animations は撮影直前に `currentTime = 5000` で pause する決定的
  freeze を実施。`/tools/<slug>/app/` の iframe は animated layer を遅延 mount
  するため、freeze を 8 pass（250ms 間隔）繰り返して late mount 分も固定した
  （これにより `tools-slug` の背景 SVG 回転が prod/candidate で一致）。
- `/tools/prototype` の tool artifact は freeze build の
  `.cloudflare/output/v0/.../assets/tools/` をそのまま配信（手動補填なし）。
  iframe 内の `index.html` / `index-*.js` / `index-*.css` は本番と byte 同一。

## ファイル

`prod-<route>-<viewport>.png`（本番）と `cand-<route>-<viewport>.png`（候補）の
ペアで 15 surface × 2 viewport = 30 ペア、計 60 枚。加えて Home の作品〜
スキル帯（監督指摘の白い4面領域）を scroll 後 viewport で撮った
`*-home-pc1280-vp1400.png` / `*-home-pc1280-vp2400.png` を 4 枚添付。

| route tag | path |
| --- | --- |
| home | `/` |
| about | `/about` |
| activity | `/activity` |
| commission | `/commission` |
| contact | `/contact` |
| keyboard | `/keyboard` |
| links | `/links` |
| now | `/now` |
| portfolio | `/portfolio` |
| portfolio-slug | `/portfolio/my-web-2026` |
| privacy | `/privacy` |
| projects-dotfiles | `/projects/dotfiles` |
| stack | `/stack` |
| tools | `/tools` |
| tools-slug | `/tools/prototype` |

## 機械計測（参考・最終判断は監督の実目視）

全 30 ペアで PNG 寸法（width×height）が完全一致。差分画素率は
`max(|ΔR|,|ΔG|,|ΔB|) > 40` の画素 / 全画素で計測。

| pair | diff>10 | diff>40 |
| --- | ---: | ---: |
| about pc/sp | 0.000% / 0.000% | 0.000% / 0.000% |
| activity pc/sp | 0.000% / 0.000% | 0.000% / 0.000% |
| commission pc/sp | 0.000% / 0.000% | 0.000% / 0.000% |
| contact pc/sp | 0.000% / 0.000% | 0.000% / 0.000% |
| keyboard pc/sp | 0.000% / 0.000% | 0.000% / 0.000% |
| links pc/sp | 0.000% / 0.129% | 0.000% / 0.028% |
| now pc/sp | 0.000% / 0.000% | 0.000% / 0.000% |
| portfolio pc/sp | 0.050% / 0.000% | 0.032% / 0.000% |
| portfolio-slug pc/sp | 0.000% / 0.000% | 0.000% / 0.000% |
| privacy pc/sp | 0.000% / 0.000% | 0.000% / 0.000% |
| projects-dotfiles pc/sp | 0.000% / 0.000% | 0.000% / 0.000% |
| stack pc/sp | 0.000% / 0.000% | 0.000% / 0.000% |
| tools pc/sp | 0.000% / 0.349% | 0.000% / 0.073% |
| tools-slug pc/sp | 0.007% / 0.045% | 0.005% / 0.038% |
| home pc/sp | 0.321% / 1.125% | 0.243% / 0.775% |

残差の内訳（すべて実データ・live 表示由来で、構造差ではない）:

- `home` pc/sp: `section#github` の GitHub 活動画像と末尾 reactions widget の
  実データ差（撮影時点の本番値と read-only 参照値の差・描画タイミング差）。
  viewport 添付 `vp1400`（作品帯）は 0.014%、`vp2400`（GitHub/reactions 帯）は
  2.430% で、差分は当該データ領域に限定される。
- `tools-slug` pc/sp: iframe 内アプリ右上の **live 時計**の数字のみ
  （bbox は時計グリフに一致）。背景 SVG・レイアウトは一致。
- `tools` sp: 先頭カード `ae-expression` の thumbnail 上の小さな overlay/文字
  領域のみ（0.073%）。PC は 0.000%。
- `links` sp / `portfolio` pc: ごく小さい局所差（0.028% / 0.032%）。

ピクセル単位の同一性は保証しない — #1731 に従い監督が実 PNG を開いて
対象別に PASS/HOLD を記録する。

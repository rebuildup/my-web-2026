# Issue #1386 — poster-plate 再構成のデザイン対比エビデンス

`/`（home）と `/portfolio` を #1379 の spatial デザインスタディ
（`docs/verification/design/1379-spatial/poster-plate/`）に沿って
ポスター・プレート構成へ作り替えた実装と、デザインスタディ原案・
本番データ描画の**並置比較**を記録する。

## ファイル一覧

| ファイル | 内容 |
| --- | --- |
| `home--design--desktop.webp` | デザインスタディ `home.html` のデスクトップ全頁（1440px） |
| `portfolio--design--desktop.webp` | デザインスタディ `portfolio.html` のデスクトップ全頁 |
| `home--prod--desktop.webp` | 実装 `/` のデスクトップ全頁（production-readonly データ、1440px） |
| `home--prod--mobile.webp` | 実装 `/` のモバイル全頁（390px） |
| `portfolio--prod--desktop.webp` | 実装 `/portfolio` のデスクトップ全頁 |
| `portfolio--prod--mobile.png` | 実装 `/portfolio` のモバイル全頁（PNG のまま — WebP 変換がサイズ上限を超過） |
| `home--prod--scroll-hover.webm` | `/` のスクロール + ホバー通過動画（1440px） |
| `portfolio--prod--scroll-hover.webm` | `/portfolio` のスクロール + ホバー通過動画 |

## 撮影条件

- 実装側は `pnpm run dev:production-data`（`MY_WEB_2026_DATA_SOURCE=production-readonly`、
  port 3110）で起動し、実際の本番データで描画したもの。
- デザインスタディ側は `file://` で `poster-plate/home.html` /
  `portfolio.html` を開き、フォントとアセットは
  `docs/verification/design/1379-keyvisuals/_assets/` から解決。
- 静止画は全頁（`fullPage`）スクリーンショット。動画はページを
  24 等分でスクロールした後、作品プレートへホバーする一連の操作を
  Playwright の `page.video` で録画。

## 確認した欠陥と対応

1. **Melty が 1 ビューポートに 2 体出る** — スクロール購読が
   最終 emit より後に登録された actor が既定表示のまま残るのが原因。
   `SpatialBus` が emit ごとに全 actor の可視性を調停（claim が
   `0.5` に最も近い 1 体のみ表示）し、遅れて購読した actor にも
   即時再 emit するよう修正。スクロール掃引で `maxVis=1`、
   `zeroVisFrames=false` を確認。
2. **同意バナーがフローを押し下げる** — #1380 でマージ済みの
   in-flow 修正が本ブランチにも効いていることを描画で確認。
3. **a11y** — `position: fixed` レールに対する focus 補正
   （`--spatial-rail-offset` を scroll-padding へ供給）、
   論理プロパティ化（`border-inline-end-*`）、`writing-mode` の
   語彙登録、装飾画像の `aria-hidden` 明示、退役した `Hero` の
   `h1` → `h2` 降格（ページの `h1` は composer が唯一所有）を実施。
4. **reduced-motion 契約** — spatial reveal を `data-motion`
   フック（`SPATIAL_RISE_MOTION`）へ載せ替え、
   `check-reduced-motion` のペアリングを両レイヤで成立させた。

## 判定

- 両ルートとも production データで HTTP 200、サンプルした
  `/media/portfolio/**`・`/pets/melty/spatial-*.webp`・
  `/tool-previews/*.webp`・`/spatial/grain.png` はすべて 200。
- 静止画・動画は「デザインの意図（プレート構成・スクラブ・
  Melty の 1 体ルール）を本番データで再現できている」ことの
  視覚エビデンス。ピクセル一致ではなく構成一致の確認用。

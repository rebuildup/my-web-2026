# round10 — VL review (gemma-4-31b-it via requesty) + contact first-viewport fix

head at capture: A `c46b5578` / B `7a810959` / C `42fb96c8`
（fv 撮影は fix 後。`*-fv.png` は fix 前、`*-fv-v2.webp` は fix 後）

## VL findings → 検証結果

| 指摘 | 判定 | 対応 |
|---|---|---|
| A /activity fv「2023—26 が右端でクリップ」 | 誤検知 — `scrollWidth == clientWidth`、overflow 要素 0 | なし（意図的な bleed タイポ） |
| C /activity fv「floor plan の文字が読めない」 | 部分的に正しい — SVG plan の room 名は 3.5 units の意図的縮小 | 許容（図面としての縮小、nav 機能は保持） |
| A /contact fv「GitHub URL が右端でクリップ」 | 正しい — hero-address が y870–974 で fold 跨ぎ | **修正** `c46b5578` |
| B /contact fv「連絡 route が first view に無い」 | 正しい — hero-address y1025–1287 | **修正** `7a810959` |
| C /contact fv「contact route が first view に無い」 | 正しい — hero-address y1091–1203 | **修正** `42fb96c8` |
| A /home fv「EST. 2024 の縦書きが小さすぎ」 | 許容 — marginalia として意図的 | なし |
| B /home fv「中央〜右上の dead whitespace」 | 許容 — WORKS wall の散在構図（round5 で意図的ネガティブスペースと確認済み） | なし |
| C /home fv「headline が fold で切れている」 | fold の設計通り（続きがあることを示す） | なし |

## 修正内容（contact route を first viewport へ）

- **A** `c46b5578`: hero grid を `alignItems: 'start'` に（address が title の右に並ぶ）、hero minHeight 80vh→70vh → address y420–524
- **B** `7a810959`: desk の順序を h1 → PRIMARY SIGNAL route panel → bench instruments → contract copy に再構成、余白を圧縮 → address y566–821（パネル全体が fv 内）
- **C** `42fb96c8`: lobby grid の列順を入替（DIRECT LINE counter が 7fr のワイド列を先導）、`alignItems: 'start'` + 余白圧縮 → counter y537–649

計測は Playwright `getBoundingClientRect`（viewport 1280×900）。contact vitest 40/40 ×3、tsc/biome グリーン。

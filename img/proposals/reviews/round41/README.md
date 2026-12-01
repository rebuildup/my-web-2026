# reviews/round41 — cross-proposal contact sheet VL（最終 heads）

対象: `cross-proposal-firstview-desktop-light.webp`
（15ルート × baseline/A/B/C first-view、現行 head 再撮影版）。
レビュアー: mistral-large-4。

## スコア

| 案 | score | 評価 |
|---|---|---|
| A poster-plate | **9/10** | 「15ルート全てが同一の意図的 direction。dense headline、plate/frame border、accent plate の規律が route 横断で成立。唯一全 route で一貫する案」 |
| B field-ledger | **7/10** | registry/field-notes language は一貫。about の大きな灰色矩形・portfolio の疎な first-view・contact stamp の一回性を指摘 |
| C the-venue | **6/10** | content-light ページは elegant だが list-heavy ルート（portfolio/contact/activity）で grid/list treatment が弱い。design-system の rainbow stripe は独自 restraint を破ると指摘 |

## 指摘の DOM triage（全て実測済み）

- **C `/portfolio` "no cards at all"** — 誤読。first-view に
  `FEATURED — SPECIMEN 01` plate（y520, w896）と G.00–G.02
  facet 導線が存在。実カード群は y1327 以降（fold 下）。
  contact-sheet の 288px セルでは specimen plate が
  「文字だけの帯」に見える。
- **B `/about` "unfinished gray rectangle"** — 誤読。SHT.00
  DOSSIER plate (y269, 896×458) は name h1 + ROLE/LEAD/NOTE
  の DL + readout を持つ高密度 identity sheet。
  bg rgb(223,223,216) は sheet paper tone。
- **B `/portfolio` "sparse/dead white"** — SPECIMEN №001
  FEATURED card が y506 に存在（h100）。サムネイルは小さいが
  featured strip は fold 内。
- **C `/contact` `/activity` "sparse"** — venue grammar の
  whitespace-forward 設計。R.00–R.06 room 導線と内容は存在。
- **C `/design-system` "rainbow stripe"** — specimen page の
  意図的 ink probe（round16 で triage 済み、design-system
  は「その候補自身のグラフィック体系を実物で示す」面）。
- **A index "dense"** — nit のみ、実欠陥なし。

実欠陥ゼロ。証跡: 本ファイル + `cross-proposal-firstview-desktop-light.webp`。

# round11 — VL-driven hero rebalancing (home first-views)

head at capture: A `5d075c0c` / B `20980374` / C `0f3da910`

独立 VL レビュー（gemma-4-31b-it via requesty / pixtral-12b via mistral）
の home first-view 指摘に対し、検証可能な実欠陥のみ修正。

## 修正内容

- **A** `5d075c0c`: hero CTA row が fold 端 (y900) に接していた →
  spacing を締めて y884 に後退。plate overlap・余白は poster の
  意図的構図として維持。
- **B** `20980374`: 競合する焦点（縦書きモットー・sun・mascot）と
  fold 外の specimen plate を修正。モットー clamp 84→56px、
  PosterSun 0.5→0.2、Works index を filled primary door 化、
  hero grid top-align で plate を y435–813 に（旧 y543–921）。
- **C** `e377e67b` + `0f3da910`: lobby の二重 paddingBlock を除去、
  grid top-align で room doors を fold 内へ（y871–894 → y579–602）、
  wall text 64→56px、Gallery door を filled primary 化、
  PosterSun（青い円）を除去、floor plan の room ラベルを増補。

## VL 判定の内訳

| 指摘 | 判定 |
|---|---|
| B 縦書き文字が支配的・CTA 弱い | 正しい → 修正 |
| B specimen plate が fold で clip | 正しい → 修正（y813 まで） |
| C room doors が fold 外 | 正しい → 修正（y602） |
| C PosterSun「青い円」が arbitrary | 正しい → 除去 |
| C floor plan ラベルが小さい | 正しい → fontSize 増補 |
| A CTA が viewport 端に接する | 正しい → y884 に後退 |
| 「解析の設定」chip が邪魔 | 意図的 — Issue #495 で設計済みの fixed consent pill（全案共通・仕様必須） |
| mascot が decorative | 仕様必須のキャラクター演技（MeltyActor schedule）— 全案で保持 |
| 日本語 headline が長い/英語 subtitle 欠如 | 各案の文法上の意図的選択（owner 向け日本語 primary） |
| stage photos がぼやける | production media 資産側 — コードでは対処不可 |

スコア推移（pixtral-12b、異なるモデル間で直接比較不可）:
B v1≈4相当 → v2 6/10、C v1 6/10 → v4 6/10、A 6.5/10。
requesty gemma は free-tier 429 で今回未取得。

## 追補: mobile horizontal-overflow sweep (390px)

head at capture: A `143e996d` / B `6eb4cfa9` / C `6b79d9c6`

390×844 での全公開 route 横スクロール監査で検出・修正した残件:

- B `6eb4cfa9`: home nav strip・contact verifiedLabel・portfolio
  title link の overflow（前段）。
- A `7ca676a8` / C `718e6e38`: /portfolio archive title link の
  min-content はみ出し。
- A `143e996d`: /projects/dotfiles の grid item が内容 min-content で
  440px に膨張 → `<main>` に `overflowX: clip`。
- C `6b79d9c6`: /stack の `1fr` grid track が BENCH card の
  min-content で 706px に膨張 → `minmax(0, …fr)` 化。/projects/dotfiles
  は A と同じ clip 修正。

検証: 全 route scrollWidth == 390。`*-mobile-fix.webp` 3 点追加。

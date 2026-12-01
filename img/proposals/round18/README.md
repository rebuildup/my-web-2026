# round18 — detail exhibit 位置 + links/dotfiles VL 再評価

head at capture: A `b4b7e8c6` / B `47f9238b` / C `2f804bb6`

## VL 再評価（mistral-large-4、first-view）

| surface | score | prev |
|---|---|---|
| C /links | **8** | 6（floor-plan lane 修正が効いた） |
| A /projects/dotfiles | **7** | 6（badge 整列が効いた） |
| C /projects/dotfiles | **7** | 6（同上） |

## 修正

- **B `47f9238b`**: `/portfolio/[slug]` の EXHIBIT（case media）が
  spec rows・facets・link の**下**に置かれ、first viewport にほぼ
  収まっていなかった（DOM 実測: cover img top=1006px@900vh、
  VL「fold-cut」指摘は正しかった。途中計測の 736 は stale）。
  exhibit を case panel 内・summary 直下へ移動 → top=824px、
  fold 内に上部 ~76px が入る。document order は heading →
  summary → media のまま（SR 順も自然）。parallax ref 維持。

## 誤検出・意図的判定

- C /links「DIR.01 pill が中央に浮く」→ doorPlate は VenueRoom の
  全ページ共通 idiom（section 中央揃え = container 中央と一致）。
- C /links「breadcrumb ｜ vs eyebrow ·」→ `｜` は `/` のフォント
  誤読（Breadcrumbs は全案共通 `/` separator）。
- A dotfiles「上部 40% blank」「C dotfiles empty card + heavy rule」
  → PageSection hero rhythm（128px top pad）+ C の 10px picture-rail
  の組合せ。全 C ページ共通の entry rhythm で、サイト全体の
  空間文法。ページ個別の欠陥ではないと判定。
- C dotfiles「breadcrumb と meta row が別 path」→
  `ホーム / dotfiles`（route）vs `projects · dotfiles`（section
  label）は別軸の情報で意図的併記。

## 証跡

- `b-portfolio-detail-exhibit.webp` — exhibit 前移動後の detail
- `reviews/round18/` — c-links / a・c-dotfiles first-view

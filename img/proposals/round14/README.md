# round14 — /commission + /links VL review → CTA + defect fixes

head at capture: A `a8df0cf9` / B `7e31e44f` / C `6254ff8a`

first-viewport VL review (mistral-large-4) of `/commission` ×3 と
`/links` ×3。

## 修正

- **A `a8df0cf9` / B `7e31e44f` / C `6254ff8a`**: commission は
  intake 休止中で CTA が本文中の inline link のみ（VL 全案共通指摘
  「no CTA / unclear next step」）→ hero の suspended notice 直下に
  `Button as="a"` の primary（/contact）+ secondary（/portfolio）を追加。
  実測: A y866 / B y371 / C y684 に描画。
- **B `7e31e44f`**: TransectGauge readout が 14px バーからはみ出し
  「23% が端で clip」と誤認される配置 → top:8px→1px + lineHeight 12px
  でバー内に収める。
- **B `7e31e44f`**: /links 見出し「Links /GAZETTEER」の詰まりを
  marginInlineStart で修正。

## 誤検出判定

- A /links「□ tofu」→ group icon は inline SVG（path 正常）、
  computer glyph の誤認
- A /commission rail「M.00 — COMMISSION / PARKED」の改行崩れ →
  sheetTag の意図的折返し（モバイルでは static 化済み）
- C links のレビューは model stream 中断で未取得（再試行余地あり）
- consent chip / mascot / floor-plan micro labels = 仕様・idiom

`*-commission-cta.webp` 3 点追加。

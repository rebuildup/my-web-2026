# round39 — /projects/dotfiles first-view VL 再レビュー（追加40）

対象: `/projects/dotfiles` first-viewport 1440×900。
round16 以来の現行 head での再採点。
VL: A 7 / B 7.5 / C 6（mistral-large-4、round16 は A6/B8/C6）。

全フラグを DOM 実測で triage し、**実欠陥ゼロ**を確認。

## 検証済み・対応不要（false positive / intentional）

- **A**: 「PL-01 badge clipped」— `PL-0x` 要素は DOM に
  存在しない。左 rail の `F.00 — DOTFILES` / `/ INTRODUCTION`
  は station marginalia の意図的な段積み（別 span、
  absolute 配置）。header 下の「二重罫線」は ruled-plate
  grammar。左上の cyan square は marquee/ticker bleed。
- **B**: sidebar meta（`O.00 — DOTFILES` rgb(16,16,18)、
  `/ ENVIRONMENT` 8px rgb(84,85,94)）は paper 地に十分な
  コントラスト — VL の "near-white" は誤読。`ホーム`
  breadcrumb は rgb(84,85,94)。x-offset は全て left_18px
  で一致。「115」要素は leaf text として存在しない。
  黒 square × dashed guide の重なりは survey marker grammar。
- **C**: VenuePlan は fixed nav (left 16px, w 148px) で
  viewport 内に完全収容。SVG 内 `<text>` は 0 件
  （round19 で除去済み）— VL の "P1… cut mid-glyph" は
  rect/line geometry の誤読。「FLOOR PLAN clipped」は
  小パネルの縮小表示。「consent card clipped at top」は
  in-flow section (y0–284) で全面描画済み。「empty hero
  slot → dark bar」は section padding + 10px border-top
  plate rule（heavy-rule grammar）で dead band ではない。
- consent banner（#1374 契約上の trade-off）×3

## 証跡

`dotfiles-{a,b,c}-fv.webp` — 現行 head の first-view。

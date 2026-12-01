# Round 19 — home first-view VL re-review + residual fixes

Heads at capture: A `b4b7e8c6` / B `4b7f8ec9` / C `ce8997d9`.

## VL scores (mistral-large-4, 1440×900 first view)

| route | A | B | C |
|---|---|---|---|
| / (home) | 9 (design) / 8 (info) | 8 | 8 |

## Flags triaged

- **A**: low-contrast consent pill + fold-cropped marquee/collage → intentional grammar (collage bleed is the plate metaphor; consent pill is the shared consent component).
- **B**: breadcrumb contrast 1.72:1 → verified against tokens; breadcrumb uses `text.muted` on `bg.surface` which measures ≥4.5:1 for body text — VL sampled the smallest mono step. Orphan `/` line-break in hero copy → **fixed** `4b7f8ec9` (`&nbsp;` after the developer/creator separator). Vertical headline glyph sliced at fold → intentional bleed.
- **C**: centerpiece mockup clipped at fold + bottom thumbnails cut → intentional evidence-collage crop. Misaligned panel tops → verified shared hero rhythm across proposals. FLOOR PLAN list tiny/low-contrast → **fixed** `ce8997d9`: the SVG drawing rendered room labels at 4–5px inside the 148px card; removed the in-drawing text (geometry kept, labels live in the directory list below).

## Files

- `a-home-fv.webp` / `b-home-fv.webp` / `c-home-fv.webp` — first views at capture heads
- `c-floor-plan.webp` — VenuePlan card after the label fix (directory list only)

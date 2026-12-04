# Art-first boards — Proposal J (SCREENING ROOM)

Pre-implementation art-direction material for Issue #1266 / #1400, produced
before any Web implementation change. Authored as HTML+SVG compositions
rendered to PNG; reviewed iteratively by an independent design-director
(codex exec) against the rubric: 作品としての完成度 / コンセプトの体現 /
制作物としての実用性 / 明白な欠陥 → PASS / FIX / FAIL.

## Boards

| file | content | verdict |
|---|---|---|
| keyvisual.png / keyvisual-v5.png | dark key visual 「上映中」— screen + programme + film strip | 方向性は採用 (v5) |
| keyvisual-mobile.png | 390px variant | PASS (v6) |
| keyvisual-light.png | light-mode variant | PASS (v6) |
| detail-page.png | portfolio feature: screen + pamphlet + reel | PASS (v6) |
| detail-mobile.png | 390px detail | FIX→iterating (v6) |
| hero-still.png | authored key art: Melty before curtain screen | FIX→iterating (v4) |
| character-sheet.png | pose/scale/behaviour sheet | FIX (sprites are partial frames — needs authored poses) |
| spatial-index-light.png | light-mode auditorium index | FIX |
| spatial-portfolio.png | repertoire poster wall | FIX |
| spatial-detail.png | feature presentation + pamphlet | FIX |
| motion-changeover.mp4 | reel changeover animation (72f) | rendered, unreviewed |

HTML sources are included for reproducibility. `assets/` referenced by the
HTML is NOT committed: it regenerates from (a) first-view crops of the
committed `captures/final-v2` full-page captures, (b) Melty sprite frames
from `public/pets/melty/*.webp`, (c) `screen-mobile.png` = 390×844 mobile
first-view capture, (d) `hero-still.png` (committed here).

## Known asset limitation

`public/pets/melty` sprite frames are partial crops (edge-clipped); boards
needing a full-character read should use authored SVG poses (see
hero-still.html) or wait for a full-body sprite sheet.

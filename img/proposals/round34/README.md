# Round 34 — no-cover exhibit placeholder fix (B + C)

C list mid/bot VL segments scored 3/10: "5 of 6 cards render as
blank off-white rectangles… reads as failed lazy-load".

DOM verification: 33 of 75 works publish no cover media
(`coverOf` → null). C's Exhibit grid rendered a bare
`bg.subtle` 4:3 span — visually identical to a broken image.
A's ProjectCard and all facet views already render the honest
`MediaPlaceholder` ("no media" label, Issue #1048 contract).

## Fixes

- C `e3a3d295` — Exhibit no-cover branch now renders
  `MediaPlaceholder` inside the vitrine mat. `c-nomedia.webp`
  shows the labelled frame in the G.04 room.
- B `2898c6dd` — featured strip no-cover branch same treatment
  (dormant today: all 3 featured works publish covers; keeps the
  strip consistent with the facet views).

Verified: portfolio vitest 456/456 ×2, tsc clean ×2,
`no media` labels present in C DOM (99 across loaded pages).

# Round 33 — C /portfolio list segmented VL + floor-plan legibility

C portfolio list is 19011px (74 exhibits) — fullPage capture
impossible, reviewed as top/mid/bot viewport segments.

## VL findings (top segment)

- "GALLERY PLAN panel clipped / category list half-unreadable" —
  panel itself is fine (fixed, l=16 w=148, fully in-frame) but the
  directory type WAS genuinely small: codes 2xs(8px), labels
  xs(12px) muted. **Real fix**: `448f78c0` bumps codes→xs(12px),
  labels→sm(14px). Panel h 302→317px, still centered.
- Dead gaps around the G.00 tag and reaction band context —
  shared chrome rhythm, noted.
- "74 EXHIBITS tag floats unconnected" — wing directory header
  grammar, intentional.

`c-plan-zoom.webp` = post-fix plan panel close-up.

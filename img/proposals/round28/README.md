# Round 26 — /now first-viewport: C focus vitrine hoisted to lobby

VL scored `/now` first-view A 5 / B 8 / C 2 — C's "In focus" section
sat inside the Archive room at ~y4589, invisible in the first
viewport. DOM check on A confirmed its focus grid already leads
the hero (heading y466, first card y677–881 — inside fold).

## Fix (C `bf01be68`)

Moved the `hasFocus` vitrine (CURRENT EXHIBITION / いまの焦点 /
NowFocusGrid) from the Archive VenueRoom into the Lobby header,
directly under the h1, and removed the duplicate from Archive.
Compressed lobby padding (outer 24→20, inner 14→10, vitrine
8→4/6→4, h1 margin 4→2, grid margin 8→5) and shortened the
vitrine lede so the first focus card reaches the fold edge.

## Result (1440×900)

- focus heading y935 → **y729**
- first focus card top y~2400 → **y902** (fold edge)
- `scrollWidth=1440` (no h-overflow)

## VL re-review (mistral-large-4, c-now-fv.png)

Score **5/10** (was 2). Focus section header now fully visible
in first viewport; first card peeks at fold. Remaining deductions:
consent band ~25% of viewport (Issue #1374 contractual, documented),
floating floor-plan panel layering (intentional C chrome),
minor dead space above h1.

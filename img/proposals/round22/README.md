# Round 22 — /contact hero URL one-line fix

VL re-review of round 21 flagged the hero address wrapping mid-token
(`my-` / `web-2026`) inside the narrow column, plus top-edge misalignment
with the h1.

## Change (×3)

- **A `40626c79`** — hero grid restructured: the lead channel URL is now a
  full-measure grid row (`gridColumn: 1 / -1`) below the title columns and
  the channel-count marginalia, so it holds **one line at 3xl** (y715–767).
  The intent→route guide moved to its own row beneath it — primary route
  first, alternates below. Segment `<wbr>` breaks after each `/` remain as
  the narrow-viewport fallback.
- **B `805856b3`** — PRIMARY SIGNAL URL dropped 4xl→3xl; 64px mono needed
  ~1.4× the panel measure. Now one line at 40px with the same `<wbr>`
  fallback.
- **C `41d9f86c`** — hero is now a stacked desk: title block → full-width
  DIRECT LINE counter plate (URL one line at 3xl, y807–863) → floor guide.
  Same priority order as A: route first, alternates below.

## Verified

- URL line count measured via Range rects: A 1, B 1, C 1 (was 2–4).
- Address inside first viewport on all three (bottom ≤ 863 of 900).
- scrollWidth 390 mobile ×3; contact vitest 40/40 ×3; `tsc --noEmit` clean ×3.

## Files

- `a-contact-fv.webp` / `b-contact-fv.webp` / `c-contact-fv.webp`

# Round 29 — /portfolio/[slug] detail first-viewport: work into the fold

First VL pass on portfolio DETAIL pages (`/portfolio/foldlayers`,
1440×900): A 5 / B 4 / C 4 — shared deduction: the project work
itself was below or at the fold behind chrome + case text.

DOM-measured cover positions before: A img y809 (h1230),
B img y786 (h894), C img y605 (h569, already media-first).

## Fixes

- **A `4e8dd46e`**: the #1278 "media-led split" was documented as
  8/12 work + 4/12 identity but actually rendered as a vertical
  stack (vStackGap6 column). Implemented the real split —
  responsive grid `7fr media / 5fr copy` on lg, stacked copy-first
  on base for SR order. Hero padding 16→12, plate margin 10→6.
  Cover now y451 (was 809) — ~450px of work in fold.
- **B `76df93ba` + `f621fd11`**: case panel interior reorganised —
  identity cluster (title/summary/spec/facets/link) in 5fr beside
  the EXHIBIT plate in 7fr (was: stacked, exhibit at y786).
  `frameAspectRatio="4 / 3"` center-crops the square cover so the
  wordmark band lands inside the fold (SelectedWorks convention);
  panel padding lg 8→6. Cover now y629 h384.
- **C**: already vitrine-first (piece hangs before wall text) —
  img y605, ~295px visible; no code change needed.

## Verified

- scrollW=1440 desktop / 390 mobile × changed proposals
- portfolio vitest A 458 / B 456 green, tsc clean ×2

## VL re-review (mistral-large-4, final captures)

- A 5: media now visibly leads bottom ~40% of viewport; remaining
  deductions = contractual consent band, № badge corner tab
  (intentional plate grammar), left rail marginalia, copy column
  continuing below fold (normal for split heroes).
- B 4→6: "EXHIBIT — COVER / VIDEO" + cropped FOLD LAYERS mark now
  in fold; remaining = consent band (~31%), dead pink gap above
  card, title orphan wrap 「Aeプラグイ/ン」.
- C unchanged at 4: consent modal dominates; piece-first vitrine
  is intentional museum grammar.

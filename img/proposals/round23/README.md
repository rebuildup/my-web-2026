# Round 23 — /contact VL re-review fixes

VL first-viewport reviews of the round-22 contact heroes (mistral-large-4):
A 6→7, B 6, C 5→7 after fixes. Every flag DOM-verified before acting.

## Real defects fixed

- **Skip link painted mid-viewport ×3** (`611a5ae6` / `7cad78e1` /
  `a5f00cb1`) — `position:absolute; top:0` resolved against a positioned
  ancestor below the in-flow consent band, so `translateY(-200%)` left
  「本文へスキップ」 visible at y≈190–235 inside the first viewport.
  `position:fixed` pins it off-canvas until `:focus-visible` regardless of
  document flow. Verified: rect top −80 → −40 (fully hidden).
- **C hero fold clip** (`a5f00cb1`) — DIRECT LINE URL bottom ~863px was
  borderline against the 900px fold; counter/guide gaps 8→5 → bottom 851.
- **A dead right column** (`0535cc4c`) — VL measured ~45% empty beside the
  title block. The intent→route guide moved into that column under the
  channel-count marginalium; mobile keeps route order via grid `order`
  (title → URL → guide).
- **C dead measure** (`bca76714`) — lede 36→44rem, floor-guide rows lost
  their measure cap so intent/route spread edge to edge.
- **A hero dead band** (`e3395c85`) — 70vh min-height + 6rem padding left
  ~140px of slack between spread tag and title. Hero is content-driven
  (50vh floor, 4rem padding): URL now y683–735, band = ordinary air.
- **A marginalia copy** (`611a5ae6`) — "full addresses below" → "directory
  below" after the URL moved above it.

## Verified false positives

- "links to my-web-2025" (A + C) — href DOM-verified
  `github.com/rebuildup/my-web-2026`; VL misread at screenshot scale.
- "no active nav state" (A) — `aria-current` + weight 800 + 3px underline
  already present (PublicNav multi-channel treatment, WCAG 1.4.1).
- "stray `|` in breadcrumb" (C) — separator is `/`, misread glyph.
- "ghosted rectangles / teal square / `225`" (B/C) — proposal chrome:
  survey corner tick, access counter, grain overlay — intentional grammar.
- Consent band dominance — documented trade-off (Issue #1374: in-flow by
  contract, copy length contractual). VL scores penalize fresh-context
  captures; noted, not "fixed".

## Verified

- URL one line ×3; address bottom ≤ 851/900 (A 735 after trim).
- Skip link hidden rect −80→−40 ×3; scrollWidth 390 ×3.
- contact vitest 40/40 ×3; tsc clean.

Heads: A `e3395c85` / B `7cad78e1` / C `bca76714`.

## Files

- `a-contact-fv.webp` / `b-contact-fv.webp` / `c-contact-fv.webp`

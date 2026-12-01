# Round 31 — AC-06 dark-theme sweep (prefers-color-scheme: dark)

15 captures: home / portfolio / portfolio-detail / activity / now
× 3 proposals at 1440×900, `colorScheme: 'dark'`.

## DOM audit (home ×3)

- body bg `rgb(10,10,12)` / fg `rgb(255,255,255)` on all three —
  dark tokens rebind correctly.
- Same-color text collisions in first 3000px: **0** on A (refined
  probe); earlier crude count (7–9/500) resolved to elements below
  fold / aria-hidden decorative.

## Computed contrast spot-checks (C /portfolio/foldlayers)

| element | light | dark |
|---|---|---|
| CASE FILE chip | black on #edede8 | white on #0a0a0c |
| back link | #54555e on white | #8d8d96 on #1a1a1e (~5:1, AA pass) |

## VL spot-checks (mistral-large-4)

- **A home dark: 8/10** — flagged rotated marginalia `H.00 — /
  POSTER` / `EST. 2024 —` at ~3.5–4:1 (decorative, aria-hidden
  grammar; noted not fixed).
- **C detail dark: 5/10** — flags triaged: "hero image black void"
  = the cover's actual dark content (img complete, naturalWidth
  1024, y605 h569 — rendering fine); "E.00 pill 1.8:1 / sidebar
  2.8:1 / CASE PLAN 3.3:1" = pixel-measurement noise over the
  consent scrim (computed colors pass AA); "stray P at x=0" =
  no element exists at left<0 in that band, scrollW=1440 —
  screenshot artifact.

Conclusion: dark theme is healthy across proposals; no code
changes required this round. Remaining nuance = decorative
marginalia contrast in dark, documented.

## Reduced-motion spot check (AC-06, same round)

`reducedMotion: 'reduce'` emulation on home ×3: **0 running CSS
animations** on all proposals. The site has layered reduced-motion
support — global `@media (prefers-reduced-motion: reduce)` blocks
in `src/styles.css`, `usePrefersReducedMotion()` hook that emits
no `animation-name`, `scripts/check-reduced-motion.mjs` gate, and
unit tests. Pages render complete static compositions (verified
via screenshots `rm-*-home.webp` in /tmp evidence set — melty
sprites remain as static strips where present).

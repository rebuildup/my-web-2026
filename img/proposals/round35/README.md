# Round 35 — dark-mode contrast defect class fixed (×3)

Computed-style audit (colorScheme: dark) + VL dark sweep found a
real defect class the token system missed:

## 1. field.* tones: dark plates on colour fields

`field.*` TONE_REBINDS point all text ink at `mono.ink.onColour`
(always dark) but left `bg.surface/subtle/canvas` on the dark
ladder → any plate inside a colour-field room rendered
near-black-on-near-black in dark mode (C exhibit cards, didactic
labels — DOM-verified rgb(10,10,12) on rgb(26,26,30)).

Fix: pin the surface ladder to the light values inside field.*
tones. Light appearance pixel-identical (same values); dark mode
gets the same printed-label plates. Applied ×3:
A `26a9b76f` / B `b93f4b9c` / C `9e25d95c`.

## 2. Manual bg.inverse colophons (A + B)

/activity and /commission colophons painted `bg.inverse` manually
but let descendants keep semantic text colours — `pageTitleFlush`
h2 and TextLink rendered plate-coloured ink ON the plate:
**literally invisible in BOTH appearances** (verified computed
styles: #f2f2ef on #f2f2ef dark, #101012 on #101012 light).

Fix: content wrapped in `toneRebinds('inverse')` — the same
mechanism PageSection tone="inverse" uses — so every semantic
colour resolves to plate ink. Verified: h2 #f6f6f2-on-#101012
light / #0a0a0c-on-#f2f2ef dark.

vitest 94/94 ×2 + 448/448, tsc clean ×3.

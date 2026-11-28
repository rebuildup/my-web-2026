# v20 — /identity 2-アイデンティティ分割 evidence (2026-11-28, #1314)

Before = v0.17.0 production composition (person fragment, single
left-weighted column, 800×168 / 400×156). After = branch `1314`
`accountStats: false` split layout rendered from the same fixture
model (GitHub `rebuildup` left / Discord `samuido` right on the
shared 12-column grid; stacked re-grid on mobile).

## Files

- `identity-{before,after}-{dark,light}-{desktop,mobile}.png` —
  8 captures (2 compositions × 2 themes × 2 layouts).

## Composition delta

- Desktop: `GITHUB` service head (Octocat mark) anchors cols 0–5
  — avatar + `rebuildup` + tagline + per-column `last synced`;
  `DISCORD` service head (Clyde mark) anchors cols 6–11 — Clyde +
  `samuido` + status dot/word + fixed 2-line activity zone +
  `last synced`. The avatar-corner Discord dot is removed; the
  Discord column's status row is the single presence surface.
- Mobile: same two blocks re-gridded full-width (GitHub block →
  Discord block), same meaning units preserved.
- Fixed activity zone: `presenceDetail` wraps to ≤2 lines with
  ellipsis; unmeasured renders `—`. Canvas height is invariant to
  detail presence/length (test-pinned).
- Names are never confused: `samuido` is authored identity — the
  presence snapshot carries no display name and none is claimed.

## Heights (SVG viewBox)

| layout | before | after |
|---|---|---|
| desktop | 800×168 | 800×240 |
| mobile | 400×156 | 400×348 |

Height grows because the card now carries two complete identities
(GitHub + Discord) instead of one compressed masthead; it stays
within the band family range (vitals 196/240, activity-map
460/544). Mobile 348px reflects the stacked two-block structure —
the Discord block alone reserves head + name + status + 2-line
activity + stamp.

## Verification

- `bands.test.ts` — 17 tests pass, including new pins: service
  heads + both names + per-column sync stamps; fixed activity
  zone (identical viewBox with/without detail); `—` for
  unmeasured; compat `/profile` (`accountStats` default) unchanged.
- Rendered SVG text positions verified for all 4 variants
  (desktop 800×240, mobile 400×348); status dot sits in the
  Discord status row (desktop cx=413 cy=128, mobile cx=21 cy=236),
  never on the GitHub avatar.

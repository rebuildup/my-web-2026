# Proposal N 「SPARK」— v29 round-2 notes

Direction: **radial/field instruments**. The streak becomes a semicircle
day gauge (honest sweep: 210 of a 365-day year), languages become vertical
equalizer columns per scope with one shared hue legend, and the 72h window
becomes a real event scatter — every feed event plotted at its true age,
greedily lane-stacked. No bucket aggregation, no invented shape.

Mock generator: `gen.py` (desktop 800px only — mobile re-grid deferred).

## Measured heights (real data 2026-11-30)

| surface | desktop |
|---|---|
| identity | 140 |
| vitals | 196 |
| top-langs | 152 |
| activity-map | 454 |
| **total** | **942** |

Desktop total 942 ≤ 952 with 10px headroom. Mobile variant not produced.

## C1–C12 mapping

- **C1**: 942 total; every surface ≤ its H counterpart (vitals equal, rest
  under).
- **C2**: semicircle gauge + endpoint tick, rank ring, equalizer bars with
  per-bar % labels, proportional repo meters, event scatter dots — the
  most instrument-dense vitals/activity of the three proposals.
- **C3**: Discord module cols 7–11 quiet panel, vertically centred —
  same §26.2 anatomy; restyled interior only.
- **C4**: ORG gauge fill, PUR rank arc, hue equalizer columns, ACC event
  dots — all semantic. No tinted card grounds (that is M's signature).
- **C5/C6**: SANS + mono data only; semantic text colours.
- **C7**: hairlines only at real group boundaries (stats strip, scope
  baselines, pulse axis).
- **C8**: the scatter is the anti-J statement — 30 individually placed
  dots instead of a summarised chart; equalizer bars replace text legends
  per scope.
- **C9**: rank ring 'B+' + 'top 40%' + 'all-time model inputs' caption —
  same bound trio as L.
- **C10**: gauge caption binds 'of a 365-day year'; per-bar '%' labels sit
  on each equalizer bar; repo phrases keep units; scatter caption
  'one dot per event' declares the encoding.
- **C11**: same grid contract; intended motion: gauge sweep drawarc,
  equalizer bars growy staggered, scatter dots pop in age order, repo rows
  rise — once/forwards.
- **C12**: scatter positions are the real `activity.json` feed ages
  (61.05h … 0.02h); '—' for Discord activity; offline status real.

## Known weaknesses (honest)

- No mobile mock — C1 mobile unverified.
- The equalizer's per-bar '%' labels (11px) sit very close to bar tops;
  the shortest bars (~9% → ~14px tall) put the label nearly on the
  baseline — readable but dense; a real-render check is advised.
- The scatter's lane stacking is a layout convenience (x is true age,
  y is collision-avoidance, not a measured dimension) — documented in the
  'one dot per event' caption but a reviewer could read y-position as
  meaningful; it is not.
- Streak gauge denominator (365-day year) is a chosen reference, same
  caveat as L.

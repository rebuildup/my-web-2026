# Proposal M 「PLATE」— v29 round-2 notes

Direction: **instrument plates**. Modules sit on meaningful tinted grounds —
the Discord module becomes a blurple-tinted card (the brand surface itself
carries identification), vitals becomes two instrument plates, top-langs
becomes three donut compositions, and activity upgrades repo rows to dual
proportional meters plus an area-chart pulse with event-type glyphs.

Mock generator: `gen.py` (desktop 800px only — mobile re-grid deferred;
see README risk note).

## Measured heights (real data 2026-11-30)

| surface | desktop |
|---|---|
| identity | 140 |
| vitals | 200 |
| top-langs | 156 |
| activity-map | 448 |
| **total** | **944** |

Desktop total 944 ≤ 952 with 8px headroom. Mobile variant not produced —
the plate grammar (tinted card grounds, donuts) needs a deliberate re-grid
and was deprioritised behind L's mobile coverage.

## C1–C12 mapping

- **C1**: 944 total, 8px under ceiling; per-surface all ≤ H counterparts
  except vitals (+4 for the plate grounds).
- **C2**: donuts (rank-free but composition-bearing), dual commit/PR
  meters, area pulse with per-event dots, rank ring, streak flame + year
  meter, tinted plates as colour surfaces.
- **C3**: Discord card at cols 7–11 (x472–776, w304 h92) vertically
  centred in the 140px band; blurple spine + tinted ground make it read
  as a Discord module before any text (§26.2 anatomy preserved inside).
- **C4**: `D_PANEL #eef0ff` + `D_LINE #c9cdf7` + blurple spine is the
  strongest brand colour surface of the three proposals; PANEL plates on
  vitals; language hues on donuts; PUR/ACC/GRN/ORG semantic series.
- **C5/C6**: same two-family discipline (SANS + mono data); text colours
  unchanged semantic roles.
- **C7**: plate borders mark real module groupings only; the single
  hairline is the stats strip divider.
- **C8**: richness is plates, donuts, dual meters, area fill, glyph dots —
  zero added decorative labels.
- **C9**: rank ring inside the contributions plate: 'B+' in the arc,
  'top 40%' beneath, 'all-time model inputs' bound at the plate's bottom
  right — population stays attached to the figure.
- **C10**: dual meters each carry their own scale caption
  ('commits vs max 2.9k · PRs vs max 1.4k'); '18,970 in the last year'
  bound to the share bar; units in every phrase.
- **C11**: same margin/grid/baseline contract; intended motion: plates
  fade-rise as units, donut segments drawarc staggered per scope, dual
  meters drawx, pulse area draws then dots pop — once/forwards per §27.
- **C12**: '—' for absent Discord activity; real pulse data; donut shares
  computed from snapshot language bytes; dual-meter maxima are the real
  row maxima (2,876 commits / 1,448 PRs).

## Known weaknesses (honest)

- No mobile mock — C1 mobile compliance is unverified for this direction.
- Donut 'Other' segment at ~14–18% is visually small; the muted opacity
  helps but the segment may read as a gap at README scale.
- Dual meters double the ink in repo rows; at 800px the two 5px/8px bars
  are thin — legibility at actual GitHub render size should be checked in
  a real README embed before selection.
- The blurple-tinted card is the boldest colour move of the round; if the
  reviewer finds it too loud against the GitHub masthead, the fallback is
  L's neutral panel.

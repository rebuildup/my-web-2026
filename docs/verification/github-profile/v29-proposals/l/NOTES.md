# Proposal L 「GAUGE」— v29 round-2 notes

Direction: **instrument panel**. Every information unit carries a measuring
form — radial rank ring, proportional bars on tracks, a 24-bucket 72h pulse,
hue-coded language segments, a Discord brand module on a quiet panel. Dense
composition, not airy whitespace (the J failure mode).

Mock generator: `gen.py` (desktop 800px) + `mobile/gen.py` (400px re-grid).
Rendered: `*-desktop.png`, `mobile/*-mobile.png`, stacks in `.tmp/v29/`.

## Measured heights (real data 2026-11-30)

| surface | desktop | mobile |
|---|---|---|
| identity | 140 | 172 |
| vitals | 196 | 328 |
| top-langs | 160 | 256 |
| activity-map | 456 | 412 |
| **total** | **952** | **1168** |

Desktop total = 952 = the C1 ceiling exactly (H real-data baseline 952).
Mobile total = 1168 ≤ 1172. Both verified by summing the SVG `viewBox`
heights; stacks rendered at 800×952 and 400×1168.

## C1–C12 mapping

- **C1 compactness**: budgets allocated per surface up front; desktop lands
  exactly on the 952 ceiling, mobile 4px under 1172. No surface exceeds its
  H counterpart by more than 4px (top-langs +4 desktop for the legend row).
- **C2 造形品質**: streak flame glyph + hero numeral + year-share meter;
  contributions hero + last-year share bar + rank ring (arc = percentile
  39.8%); repo rows = proportional commit meters on tracks; 72h pulse =
  24×3h bucket bars with peak marker; languages = hue segments on tracks.
- **C3 Discord**: desktop module occupies cols 7–11 (x472–776, w304) as a
  quiet `PANEL`+`LINE` panel vertically centred in the 140px masthead band
  (§26.2 anatomy: Clyde chip + samuido + offline dot + fixed activity rows
  + right stamp). Mobile keeps the open-row flow (chip + handle + status,
  then activity '—' + stamp).
- **C4 色面/モチーフ**: Discord blurple chip, language-hue segment fills,
  tinted `PANEL` grounds on avatar/panel, semantic series colours on the
  four detail stats (dot markers). All colour carries data meaning.
- **C5 書体統一**: two families only — the platform SANS stack for text and
  `ui-monospace` for data numerals (the `data` role's `mono: true` in
  design.ts). No third family.
- **C6 文字色規律**: text colours are restricted to the semantic roles
  (INK/MUT/MUT2/FAINT). The only coloured text is the rank 'B+' ink and
  muted legend — no rainbow or decorative word colouring.
- **C7 区切り**: hairlines only where they group real units (stats strip,
  rank row on mobile, section splits). Panels mark the Discord module and
  avatar — both real groupings.
- **C8 非テキスト化**: richness comes from rings, arcs, bars, dots, hue
  segments, the pulse strip — not added labels. The '9' peak annotation was
  removed during audit (it collided with the section head) in favour of the
  dot marker + caption.
- **C9 rank 文脈**: ring carries 'B+' inside the arc; 'top 40%' sits under
  the ring; 'all-time model inputs' binds the population on the same
  baseline line (desktop right edge / mobile second line).
- **C10 数値+単位**: every numeral keeps its unit in the same phrase
  ('210 days', '40,187 all time', '26,974 commits', '18,970 in the last
  year', '53,555 across contributed repos'). Meters carry scale captions
  ('bar = commits · max 2.9k', 'of a 365-day year').
- **C11 空間/モーション**: 24px margins, 12-col grid (cols 0–5 / 6–11
  split), 4px baseline; module heads share one tracked-label style.
  Intended entrance choreography (not implemented in the mock): identity =
  fade+rise; vitals = hero numerals pop, rings drawarc, meters drawx;
  top-langs = segments drawx left-to-right per scope with 60ms stagger;
  activity = repo rows rise, pulse bars growy, events fade — all once,
  forwards, per §27.
- **C12 honesty**: Discord activity lines render '—' (presence has no
  activities); 'offline' is the real status; pulse uses the real 30-event
  feed (peak bucket 9/3h, peak 5/hr); all proportions computed from the
  snapshot (18,970/40,187, 210/365, commits/2,876 max).

## Known weaknesses (honest)

- The 'of a 365-day year' streak meter compares streak length to a
  calendar year — meaningful but a chosen reference frame, documented in
  the caption.
- Rank ring arc encodes the percentile (39.8%) literally; the ring is
  labelled '39.8 percentile · of all-time model inputs' — percentile is
  inherently population-relative, satisfying C9 without inventing a
  cohort count the snapshot does not carry.
- Desktop sits exactly at the 952 ceiling — zero slack for implementation
  drift (font metric differences could push a surface +1–2px).

# Round 20 — activity archive chronology strip

Goal-directed work: the objective names Activity's data representation as a
redesign target. All three proposals already aggregated records per year
(month columns / transect tapes / wing directory strips) but nothing showed
the archive's shape on ONE axis before the folded archive opens.

## Change

Each proposal plots every record's recorded `at` on a single time axis
between the first record and the observation date (`timeline.generatedAt`),
kind-coded via the shared category field colours (release→code,
article→writing, work→design):

- **A** `13ab7e21` — SP.01c 「通しの年表」: printed chronology rule, kind =
  registration diamonds on a hairline, year ticks above.
- **B** `9c1442ce` — SHEET 01c 「通しの基線」: survey transect tape, dashed
  baseline + square stakes, OBS diamond at the observation mark.
- **C** `a4a338b2` — corridor wall inside a vitrine: museum markers on the
  corridor floor line.

Honest-data: only items with parseable `at` are plotted; positions are
proportional, never interpolated. Hover `title` carries date + title.

## Implementation note

Kind colours are applied via inline `style` with `var(--colors-accent-field-*)`
because Panda `css()` cannot extract a runtime token lookup
(`background: KIND_VAR[kind]` emits a class with no rule — same defect class
as the round-12 B contribution bars).

## Verified

- 75 titled ticks render per proposal; computed backgrounds show the two
  live kind colours (article source is `unconfigured` → no article items).
- console/pageerror 0; `scrollWidth=390` mobile ×3; activity vitest 28/28 ×3;
  `tsc --noEmit` + `biome` clean ×3.

## Files

- `a-activity-chronology.webp` / `b-activity-chronology.webp` /
  `c-activity-chronology.webp` — the strip in context at 1440×900.

# Round 24 — /activity VL full-page review → kind form coding

VL full-page reviews of `/activity` at current heads (mistral-large-4):
A 6/10, B 7/10, C 6/10. The recurring real flag across all three:
**the chronology strip reads monochrome** — ~97% of the 74 records are
`work` kind, so the three-hue legend was unverifiable in practice.

## Change (×3)

Kind is now carried by **form as well as colour**, in each proposal's
own mark grammar:

- **A `bd31a12c`** — registration marks: ◆ release / ● article / ■ work
  (8px marks + matching legend swatches)
- **B `d19407f5`** — survey markers: ▲ triangle / ▮ stake / ◆ diamond
  (clip-path + rotated stake on the transect tape)
- **C `4a31886c`** — vitrine plinths: round / square / diamond
  (10px bordered markers on the corridor floor line)

## Verified false positives

- "76 vs 74 records" — DOM shows `74` consistently (hero, archive
  footer, year sums 17+33+23+1); VL merged the giant `2023—26` display
  with the count at screenshot scale.
- "clipped floating nav panel" (C) — the fixed VenuePlan sidebar;
  fullPage-screenshot artifact of `position:fixed`.
- "unloaded gray image" (A) / "38 broken imgs" — lazy-load artifacts;
  zero failed requests, zero zero-naturalWidth loaded images.
- "NEXT/PREV illegible" (C) — `EXIT — Contact / NEXT` door-plate
  marginalium (aria-hidden decorative micro-label), not pagination.
- "30d window vs 2023→2026 axis" (C) — honest distinct metrics
  (observation window / repo count / record count / record dates).
- "2024 ring vs empty timeline segment" (C) — density misread; work
  items plot their `periodStart` like every record.
- Right-edge flush type (A `2023—26`) — intentional full-bleed poster
  grammar; `scrollWidth == 1440`, nothing clipped.

## Verified

- Legend swatches computed per kind: A ◆/●/■, B ▲/▮/◆, C ○/□/◆
- activity vitest 28/28 ×3; `tsc --noEmit` clean ×3.

## Files

- `a-kind-forms.webp` / `b-kind-forms.webp` / `c-kind-forms.webp`
  (chronology strip close-ups)
- VL full-page captures: `../reviews/round24/*-activity-full.webp`

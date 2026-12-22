# v29-proposals — round-2 whole-composition design proposals (#1393)

Cumulative-requirements round per `docs/visual/github-profile-readme.md`
§29.11 (C1–C12). Three distinct composition directions, all mocked against
the **real production snapshot dumps** (`.tmp/realdata/{stats,activity,
presence}.json`, observed 2026-11-30) — no invented numbers.

| proposal | direction | desktop total | mobile total | mobile mock |
|---|---|---|---|---|
| **L 「GAUGE」** | instrument panel: rank ring, share bars, 24×3h pulse, Discord quiet panel | **952** (at ceiling) | **1168** (≤1172) | yes (`l/mobile/`) |
| **M 「PLATE」** | tinted plates: blurple Discord card, vitals plates, donut langs, dual meters + area pulse | **944** | — | no |
| **N 「SPARK」** | radial/field: semicircle streak gauge, equalizer langs, real event scatter | **942** | — | no |

C1 reference: H real-data implementation heights were desktop
140+196+156+460 = **952**, mobile 196+228+232+516 = **1172**.

## Proposals

- `l/` — GAUGE. `gen.py` → `identity.svg`, `vitals.svg`, `top-langs.svg`,
  `activity-map.svg` + `*-desktop.png`; `mobile/gen.py` → same four at
  400px + `*-mobile.png`. `NOTES.md` has the C1–C12 mapping.
- `m/` — PLATE. `gen.py` + desktop SVGs/PNGs. `NOTES.md`.
- `n/` — SPARK. `gen.py` + desktop SVGs/PNGs. `NOTES.md`.

## How the mocks were produced

- Python generators emit self-contained SVG strings (inline helpers only,
  no `<style>` blocks, no scripts — same constraint as the shipped
  renderers). Font stack: `-apple-system,'Segoe UI',Helvetica,Arial,
  sans-serif` + `ui-monospace,'SF Mono',Menlo,Consolas,monospace` for the
  `data` role numerals.
- Data extracted from the dumps: streak 210 / contributions 40,187 (y1
  18,970) / commits 26,974 · PRs 6,709 · issues 5,834 / rank B+ top 40%
  of all-time model inputs / language shares per scope computed from
  `languages.{owned,participated}` byte sizes / repo rows recomputed with
  the bands.ts aggregation rule (top-5 public + Other public (42) +
  Private repos) / 72h pulse from the real feed ages.
- PNGs rendered via `node .tmp/svg2png.mjs` (Playwright screenshot) and
  stacks via `node .tmp/stack-shot.mjs`; overlap/overflow audited with
  `node .tmp/audit-svg.mjs` (all surfaces clean at time of writing).

## Caveats for the reviewer

- M and N have **no mobile mocks** — their C1 mobile compliance is
  unverified; only L covers both canvases.
- All mocks are static SVGs; C11 motion is described per-surface in each
  NOTES.md as intended choreography, not implemented.
- Per-surface heights are the SVG `viewBox` heights; real-README stacking
  adds markdown gaps not accounted for here (same convention as prior
  rounds).

## Round-2 independent review (MiniMax-M3, pi CLI vision) — direction selected

Stacked renders reviewed: `l/stack-desktop.png` (800×952),
`l/mobile/stack-mobile.png` (400×1168), `m-stack.png` (800×944),
`n-stack.png` (800×942) — m/n stacks in `.tmp/v29/`.

| Proposal | R1 | R2 (post-fix) | Notes |
|---|---|---|---|
| `l/` GAUGE | REVISE | **selected** | strongest shared grid + legibility |
| `m/` PLATE | REVISE | REVISE | rank context, streak ratio, dual-meter key, donut legend crowding, blurple too loud |
| `n/` SPARK | REVISE | REVISE | lang bar heights not proportional, four unconnected visual grammars, scatter jitter undefined |

R1 findings against L and their adjudication:

- **rank population context (P1)**: FIXED — ring now reads
  `39.8 percentile` bound to `of all-time model inputs` on both
  canvases (percentile is population-relative by definition; no cohort
  count exists in the snapshot, so none was invented — C12).
- **streak meter ratio (P1)**: FIXED — fill opacity raised; pixel
  measurement of the render confirms the fill is exactly 115px of the
  200px track = 210/365 = 57.5% on both canvases.
- **pulse unit/marker undefined (P2)**: FIXED — header now reads
  `30 events · per 3h bucket · peak 9` and the peak bucket carries a
  `peak` tag.
- **secondary annotation contrast (P2)**: FIXED — `FAINT` raised from
  `#8b949e` to `#6e7781`.

R2 residual findings, adjudicated:

- **streak meter "~32%/64%" (P2 ×2)**: reviewer misread — pixel-level
  measurement of `vitals-desktop.png` shows the orange span is exactly
  x24–138 = 115px of the 200px track (57.5%). Not a defect.
- **mobile Discord not right-side (P2)**: scope misapplication — §26.2 /
  §29.11 C3 puts Discord right-side only on the DESKTOP masthead band;
  mobile contract is open-row flow, which `l/mobile/` implements.
- **`Other public (42)` vs `(44)` across canvases (P1 ×2)**: faithful to
  the renderer's aggregation — desktop names top-5 public repos so the
  rollup counts 42, mobile names top-3 so it counts 44; combined
  commit/PR totals are unchanged because the rollup always covers the
  same full set. Same adjudication as v28 R4. Not a defect.

**Direction: L 「GAUGE」** — instrument-panel composition. Proceeding to
implementation in `src/http/github-profile/data/bands.ts`.

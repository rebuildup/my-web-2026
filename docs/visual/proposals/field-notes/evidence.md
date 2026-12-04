# #1266 v2 — Proposal K `field-notes` 証跡 index

Scope: AC-03 (material provenance / processing) and AC-09 (evidence
index) for the FIELD NOTES proposal. Branch `1266-proposal-k`,
worktree `my-web-2026-1266k`.

## Documents

| File | Contents |
| --- | --- |
| `concept.md` | Proposal concept — the site as one bound field notebook; visual language, per-route structure, required material processing, technical policy. |
| `progress.md` | Implementation progress, verification log, and the three vision-review fix rounds (spine gutter retreat, caption/label contrast, CJK caption joining, masthead unification). |
| `materials.md` | AC-03 — asset provenance and processing table: authored SVG textures, real covers / tool previews / Melty sprites, `note.*` tokens, and the field-notes grammar as graphic material. |
| `materials/` | Full-resolution (native pixel, no downscale) PNG evidence of signature material moments — see below. |

## Routes covered by the proposal

Every public editorial route wraps its composition in `FieldLog`
(`src/editorial/field-notes/surfaces.tsx`): `/`, `/about`, `/now`,
`/portfolio`, `/portfolio/$slug`, `/stack`, `/activity`, `/tools`,
`/tools/$slug`, `/keyboard`, `/projects/dotfiles`, `/contact`,
`/links`, `/commission`, `/design-system`. Tools detail keeps the
embedded iframe chrome-less (owner decision #911); `FieldLog` wraps
only the column behind it (`viewport={false}`).

## Audit JSONs

| File | Result |
| --- | --- |
| `field-notes-axe-audit.json` | axe-core WCAG 2.2 A/AA over 16 routes × light/dark. Only finding: `color-contrast` ×1 node on `/tools/color-palette` in both schemes — the embedded tool iframe's internal content, outside proposal K's DOM (iframe-internal baseline exception; owner decision #911 keeps the iframe chrome-less). All other surfaces: 0 violations. |
| `field-notes-geometry-audit.json` | Computed-layout audit, desktop + mobile × all routes: `overflowX: 0` everywhere; culprits/clipped lists are baseline (1266v3-lineage) scroll-region items, not `data-proposal`-scoped defects. |

## Vision-review rounds

Under `vision-review/` — independent `codex exec -i` critique on
first-view contact sheets (`sheets/*.png` per round; captures in
`.tmp/captures-v2-all/k/` for round 1 and `.tmp/captures-v2-fv/k/`
for the final pass):

| Round | Location | Verdict |
| --- | --- | --- |
| 1 | `vision-review/` (README + `k-*.md` + `sheets/`) | FIX on all three sheets (desktop light / dark / mobile light) — spine crossing content, hero-wall caption clip, faint labels, missing chrome parity. |
| 2 | `vision-review/round-2/` | Re-review after fix round 1 → residual FIX items; fixes in progress.md "ラウンド 2". |
| 3 | `vision-review/round-3/` | Re-review after round-2 fixes → K items addressed (CJK caption joining, faint labels, masthead rhythm). |
| 4 (final pass) | `vision-review/round-4/` | Post-all-fix-rounds re-review: **K PASS on all sheets** (desktop light / dark / mobile light). Round 5 in the goal log was L-only; K's final pass is round 4. |
| design-r1 | `vision-review/design-round-1/` | Full-page design-quality review (goal §12): **FIX on all 5 sheets** — THIN pages `/contact` `/links` `/commission` `/portfolio/$slug` `/stack` + activity-curve and keyboard-clip defects; fixed in `fb5e2711`. |
| design-r1-polish | — | ADEQUATE pages deepened (`da41ab17`: about 3-density skill registers SK.01–17, dotfiles BoundaryLedger FIG.01b, tools field-tray + catalogue slips) + StampMark dark-contrast fix `ffc59a64`; audits refreshed as `*-audit-r2.json` (`7a155f30`). Round-2 re-review runs on the post-polish sheets. |

## Material evidence (`materials/`)

Full-resolution PNGs captured 2026-12-03 against the running dev
server `http://127.0.0.1:3022` (Playwright Chromium, 1440×900,
deviceScaleFactor 1, `prefers-color-scheme` emulated, analytics
consent seeded `denied`; script `.tmp/k-materials-capture.mjs` in
the main checkout):

| File | Moment |
| --- | --- |
| `index--desktop-light-firstview.png` | Home first view — dated "FIELD LOG — 本日の観察" header, mounted lead specimen (tape + FIG.01 + margin annotation), Melty research kit, OBS entry cards, 目次. |
| `index--desktop-dark-firstview.png` | Same first view in the dark "laboratory notebook" scheme. |
| `specimen-home-lead--desktop-light.png` | Close-up of the collected-specimen plate (element shot, native size). |
| `observation-entry--desktop-light.png` | Close-up of an `ObservationEntry` three-beat card. |
| `portfolio-detail-specimen-sheet--desktop-light-firstview.png` | Portfolio detail — the cover mounted as a specimen sheet (tape, FIG.01 on the mat, 標本シート margin note). |
| `portfolio-index--desktop-light-firstview.png` | Portfolio catalogue index — CH.n chapter grammar, Selected/Archive sections, FIG stamps. |
| `tools-index--desktop-light-firstview.png` | Tools index — Previews band of real tool captures, CH.01/CH.02 sections, Melty "FIELD KIT" card. |
| `about--desktop-light-firstview.png` | About — the same notebook ground and chapter grammar on a prose route. |
| `index--desktop-light-full.png` | Full-page home (1440×10901), scroll-through settle applied. |

## Design-quality final sheets (committed)

The authoritative final-state evidence — the five full-page contact
sheets that the design-quality reviewer PASSed at design-round-28 —
is committed under
`vision-review/design-round-28/sheets/` (`k-light-g01..g05.png`,
desktop 1440 light, all public editorial routes). Per-round verdict
markdown lives in `vision-review/design-round-N/`.

## Other capture locations

| Location | Contents |
| --- | --- |
| `img/v2/k-field-notes/capture-manifest.json` | Committed manifest for the v2 capture set (60 states: 15 routes × desktop/mobile × light/dark, firstview + full). PNGs themselves live in `.tmp/captures-v2-all/k/` (120 files, uncommitted scratch). |
| `img/v2/k-field-notes/reduced-motion-manifest.json` | Manifest for `prefers-reduced-motion: reduce` first-view captures. |
| `.tmp/captures-v2-all/k/` (main checkout) | 120 PNGs — every route × viewport × scheme × firstview/full. |
| `.tmp/captures-v2-fv/k/` (main checkout) | 18 PNGs — first-view set used for the final vision-review pass (round 4). |
| `.tmp/v2/sheets-r4/` + `.tmp/v2/reviews-r4/k-*.md` (main checkout) | Round-4 contact sheets and raw review output backing `vision-review/round-4/`. |

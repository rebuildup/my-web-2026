# Issue #1340 — first-view protagonist before/after captures

Hero protagonist redesign (Epic #1266 wave 3), canonical spec:
`docs/visual/hero-protagonist-vocabulary.md` §3.4.

- `before/` state: branch base `1266` @ `7a87dee4` (worktree
  `my-web-2026-1266int`, `MY_WEB_2026_DATA_SOURCE=production-readonly`)
- `after/` state: branch `1340` (worktree `my-web-2026-1340`, same data
  source)
- Matrix: 4 routes × {desktop 1440×900, mobile 390×844} × {light, dark}
  = 16 captures per state, 32 files total. Files are viewport (first
  view) screenshots at `deviceScaleFactor: 2`, WebP q90.
- Naming: `<route>--<viewport>-<scheme>-firstview--<state>.webp`
- Capture conditions: analytics consent denied via localStorage seed,
  `networkidle` wait, lazy images force-decoded before the shot.

## Per-route protagonist decision

| route | variant | protagonist |
| --- | --- | --- |
| `/about` | poster | the person — JA name at display scale (`clamp()`, larger than `pageTitleFlush`), latin name as second line, role as lead; narrative index stays the right column |
| `/now` | data-led + media | the live roster — `NowFocusGrid` cover cards promoted into the hero beside a narrow title rail; the wave-2 reading-row band below the fold removed |
| `/stack` | data-led | the engineering whole — `StackAtlas` renders the full section/item inventory data-led beside a 4-track title rail; `StackIndex`/`PageHero` entry removed |
| `/activity` | data-led + media | the edited highlights — title rail beside the highlight band inside one hero section; archive renumbered 01, closing band 02 |

Capture script: `.tmp/1340-wave3/capture-firstview.mjs` (Playwright,
same consent-denied seed and decode pass as the wave-2 matrix).

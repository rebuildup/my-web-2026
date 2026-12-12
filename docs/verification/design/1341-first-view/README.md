# Issue #1341 — first-view protagonist before/after captures

Hero protagonist redesign (Epic #1266 wave 3), canonical spec:
`docs/visual/hero-protagonist-vocabulary.md` §3.4.

- `before/` state: branch base `1266` @ `7a87dee4` (worktree
  `my-web-2026-1266int`, `MY_WEB_2026_DATA_SOURCE=production-readonly`)
- `after/` state: branch `1341` (worktree `my-web-2026-1341`, same data
  source)
- Matrix: 7 routes × {desktop 1440×900, mobile 390×844} × {light, dark}
  = 28 captures per state, 56 files total. Files are viewport (first
  view) screenshots, WebP q90.
- Naming: `<route>--<viewport>-<scheme>-firstview--<state>.webp`
  (`projects/dotfiles` is flattened to `projects-dotfiles`).

## Per-route protagonist decision

| route | variant | protagonist |
| --- | --- | --- |
| `/tools` | media-band | committed tool preview captures (`TOOL_PREVIEWS`) as a thumbnail band; the duplicated hero inventory aside removed |
| `/keyboard` | poster | the keyboard diagram itself — static poster of the default platform/layer; states without a drawable catalog keep statement |
| `/projects/dotfiles` | evidence-split | the committed repo-root listing in the hero's right column (was inside Boundary section) |
| `/commission` | statement + status | hero gains the parked-intake status line (same fact as StatusSection) |
| `/design-system` | field-tone | hero gains a plate of the three classification accent fields resolved from token data |
| `/contact` | statement (keep) | #1298 already removed the duplicated aside; the fail-closed contract sentence is the protagonist — recorded, unchanged |
| `/links` | statement (keep) | the group index aside IS the directory's evidence (#1163/#1298); unchanged |
| `/privacy` | n/a | no `/privacy` route exists — the published data-lifecycle notice lives in the home footer (`src/home/privacy-notice.tsx`), so there is no first view to redesign |

Capture script: `.tmp/capture-firstview.mjs` (Playwright, localStorage
analytics consent denied, `networkidle`).

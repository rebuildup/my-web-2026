# Round-5 captures — changed surfaces only

Round-5 added the MeltyActor resident to `/contact` and `/activity`
for all three proposals (home already had it). Per the spec's
"reuse existing evidence; verify changed surfaces first" rule, only
the two changed routes were re-captured — desktop 1440x900 @2x,
light scheme, first-view + full-page PNG→WebP.

Heads at capture time (2026-12-01):

| proposal | branch | head |
|---|---|---|
| poster-plate | `1266-proposal-a` | `9e316735` |
| field-ledger | `1266-proposal-b` | `1f959acd` |
| the-venue | `1266-proposal-c` | `7eda99c1` |

Files: `{a,b,c}-{contact,activity}-{fv,full}.webp` (12 files).
Consent banner was not dismissed in this pass; it overlays the
bottom of first-views identically across proposals (shared chrome,
not a proposal defect).

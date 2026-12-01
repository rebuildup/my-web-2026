# Round-5 captures — changed surfaces only

Round-5 added the MeltyActor resident to `/contact` and `/activity`
for all three proposals (home already had it). Per the spec's
"reuse existing evidence; verify changed surfaces first" rule, only
the two changed routes were re-captured — desktop 1440x900 @2x,
light scheme, first-view + full-page PNG→WebP.

Heads at capture time (2026-12-01 (recaptured after MeltyActor prop-sizing fix)):

| proposal | branch | head |
|---|---|---|
| poster-plate | `1266-proposal-a` | `437cc23f` |
| field-ledger | `1266-proposal-b` | `19922976` |
| the-venue | `1266-proposal-c` | `e9f113e5` |

Files: `{a,b,c}-{contact,activity}-{fv,full}.webp` (12 files) plus
`{a,b,c}-{contact,activity}-fv-dark.webp` first-views under
`prefers-color-scheme: dark` (6 files), `-fv-rm` reduced-motion
first-views (6 files) and `-fv-mobile` 390px first-views (6 files)
for the AC-06 state matrix on the changed surfaces.
Consent banner was not dismissed in this pass; it overlays the
bottom of first-views identically across proposals (shared chrome,
not a proposal defect).

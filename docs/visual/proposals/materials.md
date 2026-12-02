# Material provenance and processing — Proposal E `control-surface`

AC-03 evidence: which real assets the proposal surfaces and how the
design processes them. All assets are the owner's own published
material; nothing is stock or fabricated.

| Asset | Source / provenance | Processing in this proposal |
| --- | --- | --- |
| SiteMark (h1 identity mark) | Ported verbatim from my-web-2025 `SamuidoIcon.tsx` @ `27a2d02` (`src/home/mark.tsx`). Identity asset — palette kept verbatim per Issue #287, not recolored by the proposal. | Untouched. It reads as the theatre's readout bezel. |
| Melty companion (`public/pets/melty/*.webp`, 8 poses) | Owner's original sprite sheet, lazy-loaded companion (Issue #274), mounted on `/` and `/about`. | CSS instrument grade: `saturate(0.55) contrast(1.08)` — Melty rides along as crew: present, desaturated into the console palette, never competing with the readouts. |
| Work covers (`HomeHeroWork.coverUrl`, hero evidence rail) | Real portfolio project covers resolved through the portfolio obligation's media pipeline (ADR-0025 `works.json` manifest + R2 objects). | CSS grade on `[data-testid="home-hero-work"] img`: `saturate(0.55) contrast(1.06) brightness(1.02)` — console-feed treatment so evidence reads as instrument readouts. |
| Tool previews (`public/tool-previews/*.webp`) | Owner's published tool artwork. | Rendered inside `MediaFrame`; inherits the frame border/radius grammar and the hover push-in. |
| Typography / color fields | Proposal tokens only (`--proposal-*` in `proposal.css`). | Control-surface palette: console-dark ink, phosphor-teal accent (`--proposal-accent` / `--proposal-accent-text` for AA-safe text use). |

Intent: the first viewport pairs the SiteMark + bilingual statement
(copy column) with real work evidence (rail column); mid-page sections
reuse the same film grammar so works, character and decoration read as
one instrument panel rather than a generic portfolio.

# Material provenance and processing — Proposal F `festival-grounds`

AC-03 evidence: which real assets the proposal surfaces and how the
design processes them. All assets are the owner's own published
material; nothing is stock or fabricated.

| Asset | Source / provenance | Processing in this proposal |
| --- | --- | --- |
| SiteMark (h1 identity mark) | Ported verbatim from my-web-2025 `SamuidoIcon.tsx` @ `27a2d02` (`src/home/mark.tsx`). Identity asset — palette kept verbatim per Issue #287, not recolored by the proposal. | Untouched. It reads as the theatre's stall signboard. |
| Melty companion (`public/pets/melty/*.webp`, 8 poses) | Owner's original sprite sheet, lazy-loaded companion (Issue #274), mounted on `/` and `/about`. | CSS festival grade: `saturate(1.18)` + accent drop-shadow — Melty works the festival: saturated, shadowed like a mascot at a booth. |
| Work covers (`HomeHeroWork.coverUrl`, hero evidence rail) | Real portfolio project covers resolved through the portfolio obligation's media pipeline (ADR-0025 `works.json` manifest + R2 objects). | CSS grade on `[data-testid="home-hero-work"] img`: `saturate(1.14) sepia(0.08) contrast(1.03)` — festival-poster treatment — the covers stay loud and warm like booth attractions. |
| Tool previews (`public/tool-previews/*.webp`) | Owner's published tool artwork. | Rendered inside `MediaFrame`; inherits the frame border/radius grammar and the hover push-in. |
| Typography / color fields | Proposal tokens only (`--proposal-*` in `proposal.css`). | Festival-grounds palette: paper-cream ground, festival-red accent (`--proposal-accent` / `--proposal-accent-text` for AA-safe text use). |

Intent: the first viewport pairs the SiteMark + bilingual statement
(copy column) with real work evidence (rail column); mid-page sections
reuse the same film grammar so works, character and decoration read as
one festival ground rather than a generic portfolio.

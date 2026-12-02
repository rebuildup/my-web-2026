# Material provenance and processing — Proposal D `screening-room`

AC-03 evidence: which real assets the proposal surfaces and how the
design processes them. All assets are the owner's own published
material; nothing is stock or fabricated.

| Asset | Source / provenance | Processing in this proposal |
| --- | --- | --- |
| SiteMark (h1 identity mark) | Ported verbatim from my-web-2025 `SamuidoIcon.tsx` @ `27a2d02` (`src/home/mark.tsx`). Identity asset — palette kept verbatim per Issue #287, not recolored by the proposal. | Untouched. It reads as the theatre's marquis mark. |
| Melty companion (`public/pets/melty/*.webp`, 8 poses) | Owner's original sprite sheet, lazy-loaded companion (Issue #274), mounted on `/` and `/about`. | CSS film grade: `sepia(0.22) saturate(0.88) brightness(0.96)` — Melty sits in the audience, warm but subordinate to the programme. |
| Work covers (`HomeHeroWork.coverUrl`, hero evidence rail) | Real portfolio project covers resolved through the portfolio obligation's media pipeline (ADR-0025 `works.json` manifest + R2 objects). | CSS grade on `[data-testid="home-hero-work"] img`: `sepia(0.16) saturate(0.9) contrast(1.02)` — film-leader treatment so evidence reads as screened material. This proposal's `MediaFrame` hover also applies a 1.02 push-in on frame media elsewhere. |
| Tool previews (`public/tool-previews/*.webp`) | Owner's published tool artwork. | Rendered inside `MediaFrame`; inherits the frame border/radius grammar and the hover push-in. |
| Typography / color fields | Proposal tokens only (`--proposal-*` in `proposal.css`). | Screening-room palette: warm ink on dark room, single amber accent (`--proposal-accent` / `--proposal-accent-text` for AA-safe text use). |

Intent: the first viewport pairs the SiteMark + bilingual statement
(copy column) with real work evidence (rail column); mid-page sections
reuse the same film grammar so works, character and decoration read as
one screening room rather than a generic portfolio.

# Material provenance and processing — Proposal G `specimen-archive`

AC-03 evidence: which real assets the proposal surfaces and how the
design processes them. All assets are the owner's own published
material; nothing is stock or fabricated.

| Asset | Source / provenance | Processing in this proposal |
| --- | --- | --- |
| SiteMark (h1 identity mark) | Ported verbatim from my-web-2025 `SamuidoIcon.tsx` @ `27a2d02` (`src/home/mark.tsx`). Identity asset — palette kept verbatim per Issue #287, not recolored by the proposal. | Untouched. It reads as the archive's accession stamp / bookplate. |
| Melty companion (`public/pets/melty/*.webp`, 8 poses) | Owner's original sprite sheet, lazy-loaded companion (Issue #274), mounted on `/` and `/about`. | Kept subordinate to the specimen grammar; proposal tokens place it on paper/ink surfaces without extra recoloring. |
| Work covers (`HomeHeroWork.coverUrl`, hero evidence rail, portfolio media) | Real portfolio project covers resolved through the portfolio obligation's media pipeline (ADR-0025 `works.json` manifest + R2 objects). | CSS grade on `[data-media-frame-canvas] img/video`: `sepia(0.16) contrast(1.03) saturate(0.92)` — aged-plate treatment so evidence reads as catalogued material. Hero work plates also receive paper mount, hairline border and offset shadow. |
| Tool previews (`public/tool-previews/*.webp`) | Owner's published tool artwork. | Rendered inside `MediaFrame`; inherits the plate border, caption rule and hover lift grammar. |
| Typography / color fields | Proposal tokens only (`--proposal-*` in `src/editorial/proposal.css`). | Archive palette: warm paper / warm ink, vermilion accession accent, indigo and ochre catalog auxiliaries. Light = reading room, Dark = archive vault. |

Intent: the first viewport pairs the SiteMark + bilingual statement
(copy column) with real work evidence (plate/rail column); mid-page
sections reuse the same ledger/plate grammar so works, character and
decoration read as one specimen archive rather than a generic portfolio.

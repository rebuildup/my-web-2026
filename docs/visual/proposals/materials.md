# Material provenance and processing — Proposal I `companion-garden`

AC-03 evidence: which real assets the proposal surfaces and how the
design processes them. All assets are the owner's own published
material; nothing is stock or fabricated.

| Asset | Source / provenance | Processing in this proposal |
| --- | --- | --- |
| SiteMark (h1 identity mark) | Ported verbatim from my-web-2025 `SamuidoIcon.tsx` @ `27a2d02` (`src/home/mark.tsx`). Identity asset — palette kept verbatim per Issue #287, not recolored by the proposal. | Untouched. It reads as the garden gate / signpost mark. |
| Melty companion (`public/pets/melty/*.webp`, 8 poses) | Owner's original sprite sheet, lazy-loaded companion (Issue #274), mounted on `/` and `/about`. | Central to this proposal: CSS `drop-shadow` grounds Melty as a garden companion, and drifting dot accents mark field-note moments without duplicating the character. |
| Work covers (`HomeHeroWork.coverUrl`, hero evidence rail, portfolio media) | Real portfolio project covers resolved through the portfolio obligation's media pipeline (ADR-0025 `works.json` manifest + R2 objects). | CSS grade on `[data-media-frame-canvas] img/video`: `saturate(1.08) contrast(1.02)` plus soft radius — specimen/pressed-photo treatment. Hero work plates receive seed-packet mounts, dashed borders and soil-colored offset shadows. |
| Tool previews (`public/tool-previews/*.webp`) | Owner's published tool artwork. | Rendered inside `MediaFrame`; inherits the pot/packet border, rounded canvas and hover lift grammar. |
| Typography / color fields | Proposal tokens only (`--proposal-*` in `src/editorial/proposal.css`). | Garden palette: sky / grass / leaf, coral action, sun warmth, skyblue distance. Light = sunny garden, Dark = night greenhouse. |

Intent: the first viewport pairs the SiteMark + bilingual statement
(meadow copy column) with real work evidence (seed packets / rail);
mid-page sections reuse the same packet/bed/field-note grammar so
works, character and decoration read as one companion garden rather
than a generic portfolio.

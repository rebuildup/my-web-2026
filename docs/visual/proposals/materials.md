# Material provenance and processing — Proposal H `signal-deck`

AC-03 evidence: which real assets the proposal surfaces and how the
design processes them. All assets are the owner's own published
material; nothing is stock or fabricated.

| Asset | Source / provenance | Processing in this proposal |
| --- | --- | --- |
| SiteMark (h1 identity mark) | Ported verbatim from my-web-2025 `SamuidoIcon.tsx` @ `27a2d02` (`src/home/mark.tsx`). Identity asset — palette kept verbatim per Issue #287, not recolored by the proposal. | Untouched. It reads as the broadcaster's ID mark on the console. |
| Melty companion (`public/pets/melty/*.webp`, 8 poses) | Owner's original sprite sheet, lazy-loaded companion (Issue #274), mounted on `/` and `/about`. | Kept as program assistant / scene-change cue; proposal tokens keep it legible on console surfaces without extra recoloring. |
| Work covers (`HomeHeroWork.coverUrl`, hero evidence rail, portfolio media) | Real portfolio project covers resolved through the portfolio obligation's media pipeline (ADR-0025 `works.json` manifest + R2 objects). | CSS grade on `[data-media-frame-canvas] img/video`: `saturate(1.04) contrast(1.05)` — monitor-feed treatment. Hero plates and media frames receive bezel border, inset highlight, corner ticks and drop shadow. |
| Tool previews (`public/tool-previews/*.webp`) | Owner's published tool artwork. | Rendered inside `MediaFrame`; inherits monitor bezel, caption and hover grammar. |
| Typography / color fields | Proposal tokens only (`--proposal-*` in `src/editorial/proposal.css`). | Control-room palette: cool console neutral, signal green live accent, amber meta/caution, alert for strong states. Dark = control room, Light = daylight control room. |

Intent: the first viewport pairs the SiteMark + bilingual statement
(readout column) with real work evidence (monitor/rail column);
mid-page sections reuse the same channel/timecode grammar so works,
character and decoration read as one broadcast deck rather than a
generic portfolio.

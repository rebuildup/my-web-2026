# Material provenance and processing — Proposal L `workshop-floor`

AC-03 evidence: which real assets the proposal surfaces and how the
design processes them. Proposal L ships **no binary assets of its
own** — every workshop surface is generated in-repo as inline SVG
data URIs or CSS, so there is nothing under `img/v2/l/` and no
ffmpeg frame extraction (the concept listed real footage as
conditional: 「実映像があれば」— none exists for this proposal).

| Asset | Source / provenance | Processing in this proposal |
| --- | --- | --- |
| Bench wood (`workshopTextures.wood`) | Original vector work authored in-repo: `src/editorial/workshop/textures.ts` builds a 240×120 SVG (plank seams + grain streaks) as a `data:image/svg+xml` URI. No external file, identical bytes every render. | Painted as the `BenchSurface` floor (`rotateX(8deg)` tilt, inset shadow) and reused as section grounds (activity archive, commission counter). `_dark` variant = the same bench after lights-out. |
| Pale wood (`workshopTextures.woodPale`) | Same generator, paler ramp — shelf planks and counter edges. | `Shelf` plank tops with a `benchDeep` front lip + cast shadow (`shelf.tsx`); portfolio archive section ground. |
| Cutting mat (`workshopTextures.mat`) | Original SVG: 10-unit fine grid + 50-unit heavy lines, like a self-healing mat. | Home hero offcut mat under the prints; explore section; now-focus board. |
| Pegboard (`workshopTextures.pegboard`) | Original SVG: 8×8 dot grid per 96px tile. | `PegboardPanel` walls — tools index hero, stack atlas, tools.$slug placeholder rail. |
| Cork (`workshopTextures.cork`) | Original SVG: 140px tile of deterministic flecks. | `Corkboard` walls — portfolio hero wall + Selected Works band, tools preview polaroids, now roster, links clusters, about experience pins, activity highlights. |
| Graph paper (`workshopTextures.graph`) | Original SVG: 10-unit grid, transparent ground. | `NoteCard` memo faces; activity hero record sheet; keyboard drawing hero; dotfiles notes. |
| Tape / Pin / BinderClip (`decor.tsx`) | Original CSS + inline SVG, `aria-hidden`: tape = `workshop.tape` strip with torn-end `maskImage` + grain gradient; pin = coloured head + steel needle `::after`; clip = 48×20 SVG steel wings + black grip. | Fasteners of `PinnedArtifact` / `Polaroid` / `NoteCard`; edge variants rotate the strip ±38°. Tape translucency lets the substrate grain show through. |
| PinnedArtifact / Polaroid / NoteCard (`artifact.tsx`) | Original composition primitives: paper/paperShade grounds, double cast shadow, resting `--ws-tilt`, hover/focus-within "pick it up" lift (reduced-motion collapses the transition, emphasis stays). | The universal "thing resting on the bench" treatment — job ticket (clip), index tag strip (tape), work prints (pin), lead polaroid (tape + mono caption). |
| Shelf / PegboardPanel / Corkboard (`shelf.tsx`) | Original surface primitives: plank + front lip + shadow, or tiled wall texture + panel shadow. | Storage surfaces across routes — facet filter shelf, tools-ready shelf, counter shelf of verified channels. |
| Workshop colour / ink tokens | `workshopStep.*` ramp in `src/editorial/tokens.ts` (wood/paper/mat/cork/tape/metal/lamp + toolRed/toolBlue/toolYellow identifier colours + inkDay/inkNight) exposed as `workshop.*` semantics in `semantic-tokens.ts`, base + `_dark`. | Day bench = light appearance; night bench under the warm `lamp` pool = dark. `WORKSHOP_INK_REBINDS` (`ink.tsx`) rebinds `text.muted` → `workshop.inkMuted` on every material so muted ink clears WCAG AA on the worst step (5.33:1 day wood, 4.85:1 night benchPale). Tool colours are decorative only, never text. |
| Work covers (`HomeHeroWork.coverUrl`, portfolio media) | Real portfolio project covers resolved through the portfolio obligation's media pipeline (ADR-0025 `works.json` manifest + R2 objects). | **No recolor or filter grade** — covers render unmodified inside `PortfolioMediaFigure` (hairline border, `object-fit: cover`, `objectPosition: 'top'` on the hero wall so subjects survive the crop) and are then physically mounted: polaroid frame + tape on the bench rail, `PinnedArtifact` pin prints, corkboard plates. |
| Tool previews (`public/tool-previews/*.webp`) | Owner's published tool artwork (15 files). | Rendered as taped polaroid prints on the tools corkboard (`aria-label="ツールのプレビュー"`), inside `PegboardPanel` rails, and as the embeddable detail surface (owner decision #911 iframe shell untouched). |
| Melty (`public/pets/melty/*.webp`, 8 poses) | Owner's original sprite set, the committed companion asset (Issue #274). | `MeltyFigure` places STATIC poses as scene dressing (`aria-hidden`, `alt=""`): `working` on the home bench and now board, `patrol` on portfolio corkboards and the tools preview rail, `break` on the portfolio detail ticket. `drop-shadow` grounds the figure; the interactive companion overlay (`src/editorial/pet/`) is a separate obligation and untouched. Pose fallback: unknown pose → `idle`. |
| Hand tools (screwdriver / pliers) | Original inline SVG in `src/home/hero.tsx` `BenchDressing` — red `toolRed` handle + steel shaft, blue `toolBlue` pliers. | Resting on the bench's back layer at `lg`+ only; `aria-hidden` scene dressing. |
| Tilted stage + camera parallax (`stage.tsx`, `camera.ts`) | Original composition: `WorkshopStage` (`perspective: 1400px` + `BenchSurface` `rotateX(8deg)`) with `back`/`mid`/`front` `BenchLayer` planes; `useWorkshopCamera` writes `--ws-cam` 0→1 from scroll. | Parallax is treated as graphic material: each layer translates/scales at its own rate (`-18px/-46px/-96px`, scales `0.96–1.05`) so near objects pass the lens. Contract: fine pointers only, `prefers-reduced-motion` and SSR/no-JS get the resting frame (`--ws-cam` unset = 0). Home hero is the only `WorkshopStage` consumer. |
| Typography on materials | Platform stacks unchanged (Noto Sans JP sans; mono for labels/ledger text). | Type is physicalized per the concept: work captions and ticket labels set in `mono` on the paper/tape, section markers as tag-strip entries, `workshop.inkMuted` as the on-material quiet ink. No new font assets. |

Intent: the first viewport is a real bench — wood floor, clipped job
ticket, taped/pinned prints of actual published works, Melty at work —
so evidence reads as objects that were placed, not cards that were
laid out; every later surface reuses the same material grammar
(cork = finished work wall, pegboard = tools, wood shelf = catalogue
rail, mat = work surface) so the whole site reads as one workshop.

# Material provenance and processing — Proposal K `field-notes`

AC-03 evidence: which real assets the proposal surfaces and how the
design processes them. All assets are the owner's own published
material or original vector work committed in this repository;
nothing is stock or fabricated.

| Asset | Source / provenance | Processing in this proposal |
| --- | --- | --- |
| Graph-paper ruling `grid-light.svg` / `grid-dark.svg` (56 px tile) | Original hand-authored SVG committed at `public/v2/k/` (Issue #1266 proposal K). Fine 8 px ruling, heavier 40 px line, red margin rule at x=8 baked into the tile. Licensed via the `field-notes-textures` record in `quality/asset-license-inventory.json` (repository-generated / MIT). | Painted once as the `FieldLog` ground's `background-image` (`src/editorial/field-notes/surfaces.tsx`); light/dark pair switches on the `dark` Panda condition. Decorative only — never carries information. |
| Paper grain `grain.svg` (160 px tile) | Original SVG: `feTurbulence` fractal-noise speckle at 5 % opacity — a tooth, not a pattern. Same `field-notes-textures` licence record. | Rendered as an `aria-hidden` overlay layer inside every `FieldLog` at `opacity: 0.55`, theme-independent. |
| Binding stitch `stitch-light.svg` / `stitch-dark.svg` (12×96 px) | Original SVG: vertical dashed "saddle stitch" strip. Same licence record. | Tiled `repeat-y` inside the `Spine` gutter strip — the notebook's binding, drawn only at `xl` and up in the outer page gutter beside the 1024 px measure (vision-review fix: it no longer crosses content). |
| Masking tape `tape-light.svg` / `tape-dark.svg` (64×20 px) | Original SVG: irregular-edged fibred strip. Same licence record. | `Tape` (`marks.tsx`) places it rotated (−5°…−8° typical, hand-placed) on specimen plates, observation entries, the researcher kit card and the postcard. `aria-hidden`; the tape is decoration around real content. |
| Spine gutter gradients | CSS `linear-gradient` pairs in `surfaces.tsx` (warm ink light / black dark), not an image asset. | Two 16 px edge shadows flanking the stitch strip inside `Spine`. |
| Sketch arrow (margin annotation) | Inline SVG authored in `specimen.tsx` (`Annotation`, `currentColor` stroke). The stale `FIELD_NOTE_ASSETS.arrowSketch` entry was removed after this audit; the annotation ships the inline path only. | Drawn beside `MarginNote` text on wide layouts (`md`+), pointing at the plate. |
| Work covers (`HomeHeroWork.coverUrl`, portfolio media) | Real portfolio project covers resolved through the portfolio obligation's media pipeline (ADR-0025 `works.json` manifest + R2/`/media/` objects). | **No pixel processing** — unlike proposal G there is no sepia/grade filter. The treatment is mount grammar only: `note.stock` mat + hairline border + tape strip + `FIG.n` stamp + margin annotation + ±0.8° hand tilt + `Reveal` settle (`SpecimenFigure`, `specimen.tsx`). Portfolio detail mounts the cover the same way: tape top-left, `FIG.01` pinned to the mat's foot, `MarginNote` 「標本シート」 in the margin (`PortfolioDetail.tsx`). Hero-wall plates keep `object-fit: cover` + `object-position: top` so capture headers are never clipped. |
| Tool previews (`public/tool-previews/*.webp`) | Owner's published tool artwork — real screen captures committed per tool. | Rendered as plain `<img>` in the tools index `Previews` band and `ToolCard`s on the `note.paper` ground with a mono caption; **no mount, tape or grade** — the paper grammar frames them without altering the pixels. Tool detail pages keep the embedded iframe chrome-less (owner decision #911); the `FieldLog` wrapper (`viewport={false}`) paints only the column behind it. |
| Melty sprites (`public/pets/melty/*.webp`, 8 poses) | Owner's original sprite sheet, lazy-loaded companion (Issue #274). | `MeltyResearcher` (`researcher.tsx`) uses three committed `look-*` stills as stationed poses — `observe` (look-down), `record` (look-right), `discover` (look-up) — inside a taped `FieldPaper` "FIELD KIT" card with drawn memo rules, an inline magnifier SVG and a `KIT.01` stamp. Optional `gaze` mode swaps among the four look stills on scroll direction while visible; disabled under `prefers-reduced-motion`. The figure is `aria-hidden` decoration, same contract as `PetCompanion`. |
| Typography / color fields | Proposal tokens only — `note.*` semantic tokens in `src/editorial/semantic-tokens.ts`: `paper` #f3edda / `stock` #fbf7ea / `grid` / `margin` (red rule) / `tape` / `flag.{important,reference,done}`; dark binds the "dark laboratory notebook" step (#17140f paper, #211c14 stock, lifted flag hues). | Mono face carries every stamp, date, catalogue label and margin note; heading face carries titles. Flag hues always ship their word (重要 / 参照 / 完了, FIG/CH/OBS/KIT/LOG labels) — hue is reinforcement, never the only carrier (WCAG 1.4.1). |
| Margin sketch (`MarginSketch`) | Inline SVG authored in `sheet.tsx` (`currentColor` stroke) — a traverse line routed ONLY through the outer page gutters, `xl` and up. Added in the design-fix round after the review flagged `ContourField`'s curve crossing body text on `/activity`. | Decorative margin survey beside the hero; `aria-hidden`, never carries information. `ContourField` itself remains in use on `/projects/dotfiles`. |
| Stack binding map (`WorkerBindingMap`) | HTML/CSS composition in `StackPage.tsx` — no image asset; node labels are the committed `wrangler.jsonc` binding names (`DB` / `MEDIA` / `ASSETS`). | Design-fix round: the `/stack` data chapter's relation diagram (Worker hub → D1 / R2 / Static Assets spokes). Content is committed copy, mount grammar only. |
| Field-notes grammar as graphic material | Committed component grammar in `src/editorial/field-notes/` — display-only, no binding/route/peer imports. | `FigStamp` (FIG.n plate numbers), `MarginNote` (※ pencil annotations), `ObservationEntry` (採取日 → 観察 → 考察 three-beat cards with OBS-nnn indices), `FieldSection`/`FieldHeading` (CH.n chapter eyebrows + FIG stamps), `Postcard` (dashed stamp box, rotated 3°), `EditorialIndex` 目次, `Reveal` (print-pressing settle, transition-only, never armed under reduced motion). Every public route wraps its composition in `FieldLog`, so the whole site reads as one bound notebook. |
| Specimen sheet / index card grammar | Committed component grammar in `src/editorial/field-notes/sheet.tsx` (`SpecimenSheet`, `ContourField`, `MeasurementScale`, `StampMark`) and `catalogue.tsx` (`IndexCard`) — display-only, no binding/route/peer imports. | Wave-4 deepening mounts list bodies as catalogued specimens: `SpecimenSheet` wraps enumeration ledgers (`/now`, `/stack` kit manifest + equipment envelopes, `/activity` journal, `/keyboard` specimen panels, `/projects/dotfiles` catalogue record) with eyebrow/meta/`FIG.n`/`PLATE.n` header strip, corner `Tape` and an optional measurement ruler; `IndexCard` renders `/links` entries as numbered catalogue slips; `ContourField` surveys hero sheets and `StampMark` carries status stamps (Live / Archived / Suspended / Intake closed / Dossier / Specimen). Content stays real loader data — the sheet is mount grammar only. |

Intent: the first viewport pairs the dated "FIELD LOG — 本日の観察"
header and SiteMark with a real work cover mounted as a collected
specimen (tape + FIG.01 + margin annotation) and Melty stationed as
the field researcher; every later surface reuses the same
paper/stitch/tape/stamp grammar so covers, tool captures, the
character and the chrome read as pages of one observation log rather
than a generic portfolio.


---

## §15 再制作 作品固有素材・キャラクター同一性台帳（2026-12-10）

Goal 正本 §15.2 / §15.4 に従い、代表 3 作品（`MultiSlicer` → `宇部高専祭ウェブサイト2025` → `青春コンプレックス`）はサイト画面スクリーンショットではなく、各作品固有の確定素材を使用する。

| 対象 | ファイルパス | 解像度 / 形式 | 出典・権利状態 | 本案（K: FIELD NOTES）での役割・表現 |
| --- | --- | --- | --- | --- |
| MultiSlicer 製品図版 | `public/proposals/canon/multislicer-artwork.webp` | 1000×580 / WebP | 本人制作プラグインの製品紹介図版の一部（詳細面で ADR-0019 `PortfolioEvidenceNotice` を維持） | Home `FIG.01` 標本プレート・Portfolio 標本シート・Detail 左列 `FIG.01` |
| MultiSlicer 実装模式図 | `public/proposals/canon/slicing-model.svg` | SVG（自作） | 公開ソースコードに基づく構成図。**必ず「実装の模式図 — プラグインの実行結果ではありません」の注記を併記** | `/portfolio/multislicer` `FIG.02` 観察図版シート |
| 宇部高専祭 2025 チケット図版 | `public/proposals/canon/festival-ticket.webp` | 1034×566 / WebP | 宇部高専祭 2025 公開グラフィック素材（`public/proposals/canon/festival-LICENSE` 準拠） | Home 左列 `FIG.02`・Portfolio 索引 `02`・Detail 標本プレート |
| 青春コンプレックス MV カバー | `public/github-profile/works/seishun.webp` | 1200×1200 / WebP | 公開済み MV カバー（darupoi 様、担当は MV 制作のみ） | Home 3 作目・Portfolio 索引 `03`・Detail 標本プレート |
| キャラクター / ブランド同一性 | 既存 `SiteMark`（黄）・`PetCompanion` | SVG / WebP | 既存ブランド資産の同一性を維持（Home 右下の空スケルトン `MeltyResearcher` を廃止し `NOTE.01 FIELD COLOPHON` へ置換） | `/about` ドシエ印 `FieldSiteMark`＋既存 `PetCompanion` |

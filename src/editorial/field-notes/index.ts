/**
 * Field-notes primitives (Issue #1266, proposal K — FIELD NOTES).
 *
 * The observation-log visual grammar shared by every public route:
 * the notebook ground (`FieldLog`), the chapter section
 * (`FieldSection` / `FieldHeading`), the stock sheet (`FieldPaper`),
 * the hand-placed marks (`Tape` / `FigStamp` / `MarginNote`), the
 * entry / specimen / postcard / researcher compositions, and the
 * scroll `Reveal`. Display-only — no binding, no route, no peer
 * obligation.
 */
export { FIELD_NOTE_ASSETS } from './assets.ts';
export {
	FieldActionLink,
	FieldSiteMark,
	FigStamp,
	MarginNote,
	Tape,
} from './parts/marks.tsx';
export { FieldPaper } from './parts/paper.tsx';
export { Postcard } from './postcard.tsx';
export { Reveal } from './parts/reveal.tsx';
export { MeltyResearcher } from './researcher.tsx';
export {
	MarginSketch,
	SpecimenSheet,
	StampMark,
} from './sheet.tsx';
export {
	FieldHeading,
	FieldLog,
	FieldSection,
} from './parts/surfaces.tsx';
export { SpecimenFigure } from './specimen.tsx';

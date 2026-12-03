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
export { FIELD_NOTE_ASSETS } from './assets';
export { IndexCard, type IndexCardProps } from './catalogue';
export {
	ObservationEntry,
	type ObservationEntryProps,
	type ObservationFlag,
} from './entry';
export { FigStamp, MarginNote, Tape } from './marks';
export { FieldPaper } from './paper';
export {
	Postcard,
	type PostcardProps,
} from './postcard';
export { Reveal } from './reveal';
export {
	MeltyResearcher,
	type MeltyResearcherProps,
	type ResearcherPose,
} from './researcher';
export {
	ContourField,
	MarginSketch,
	MeasurementScale,
	SpecimenSheet,
	type SpecimenSheetProps,
	type SpecimenSheetTape,
	StampMark,
} from './sheet';
export {
	FieldHeading,
	FieldLog,
	FieldSection,
	type FieldSectionProps,
} from './surfaces';
export { SpecimenFigure, type SpecimenFigureProps } from './specimen';

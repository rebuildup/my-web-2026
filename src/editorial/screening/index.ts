/**
 * screening — the Screening Room proposal's shared display kit
 * (Issue #1266, proposal J).
 *
 * Display-only primitives for the cinema /試写室 visual world:
 * film perforations, film-frame cards, timecode chips, scene-break
 * bands, the grain veil, the marquee masthead, the program header
 * and the Melty projectionist. No obligation data lives here —
 * callers pass the narrow shapes they already own.
 */
export {
	FilmFrame,
	FilmPerforation,
	GrainOverlay,
	SceneBreak,
	TimecodeChip,
	screeningTimecode,
} from './film';
export type { FilmFrameProps } from './film';
export {
	ScreeningAttractBand,
	ScreeningLegend,
	ScreeningMasthead,
	ScreeningPageHeader,
} from './chrome';
export type {
	ScreeningAttractBandProps,
	ScreeningMastheadProps,
	ScreeningPageHeaderProps,
} from './chrome';
export { Projectorist } from './projectorist';
export {
	ArchivalStamp,
	CreditLine,
	CueTag,
	FilmFramePlate,
	LeaderCountdown,
	MarqueeWord,
	PerforationRails,
	SignalBars,
} from './programme';
export type { CreditLineProps, CueTagProps, FilmFramePlateProps } from './programme';

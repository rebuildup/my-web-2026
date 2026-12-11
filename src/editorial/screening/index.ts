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
} from './film';
export {
	ScreeningAttractBand,
	ScreeningLegend,
	ScreeningMasthead,
} from './chrome';
export { Projectorist } from './projectorist';
export { ReelProgress } from './reel-progress';
export {
	ArchivalStamp,
	CueTag,
	FilmFramePlate,
	LeaderCountdown,
	MarqueeWord,
	PerforationRails,
} from './programme';

/**
 * Material Symbols glyph paths for the reactions surface (Apache-2.0,
 * https://github.com/google/material-design-icons) — same `0 -960 960
 * 960` coordinate space as `editorial/primitives/media/materialSymbolPaths.ts`.
 *
 * The data lives in its own module rather than beside its JSX callers
 * under `src/home/reactions/` (that directory is at its file-count
 * limit):
 * Panda's extractor resolves same-file string constants used as props,
 * and `d` is a property it knows — a literal path next to its usage is
 * emitted as a `d: <path>` utility rule, which is not valid CSS.
 * Imported bindings are not resolved, so the glyph data stays data.
 */

/** `info` — the privacy-note disclosure mark. */
export const INFO_GLYPH_PATH =
	'M440-280h80v-240h-80v240Zm68.5-331.5Q520-623 520-640t-11.5-28.5Q497-680 480-680t-28.5 11.5Q440-657 440-640t11.5 28.5Q463-600 480-600t28.5-11.5ZM480-80q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q134 0 227-93t93-227q0-134-93-227t-227-93q-134 0-227 93t-93 227q0 134 93 227t227 93Zm0-320Z';

/** `link` — the share row's copy control at rest. */
export const LINK_PATH =
	'M440-280H280q-83 0-141.5-58.5T80-480q0-83 58.5-141.5T280-680h160v80H280q-50 0-85 35t-35 85q0 50 35 85t85 35h160v80ZM320-440v-80h320v80H320Zm200 160v-80h160q50 0 85-35t35-85q0-50-35-85t-85-35H520v-80h160q83 0 141.5 58.5T880-480q0 83-58.5 141.5T680-280H520Z';

/** `check` — the share row's copy control once the link is on the clipboard. */
export const CHECK_PATH = 'M382-240 154-468l57-57 171 171 367-367 57 57-424 424Z';

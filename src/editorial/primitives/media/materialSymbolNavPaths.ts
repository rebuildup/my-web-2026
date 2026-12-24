/**
 * Material Symbols glyph paths — the glyphs the outward-facing directory
 * surfaces share (`/`, `/links`, `/about`, `/commission`) and the Tools
 * index draws as its own card art.
 *
 * Three modules divide this glyph set, and the division is about bytes,
 * not taste:
 *
 *   - `materialSymbolPaths.ts` is the platform set. Its bytes land in the
 *     client entry shell, so every route pays for whatever it holds.
 *   - this module holds `mail`, `edit_note` and `extension`. They are
 *     drawn by the directory surfaces (the Home card grid, the link
 *     directory, the commission entry) and by the Tools index, and by
 *     nothing else, so a shared-but-not-shell module keeps their bytes
 *     off `/now`, `/privacy` and `/stack`, which never draw them.
 *   - `materialSymbolToolPaths.ts` stays Tools-only (Issue #482).
 *
 * Each `d` is the path data of the corresponding 24 px outline SVG from
 * Google's short-term release endpoint
 * (`fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/
 * <name>/default/24px.svg`). `viewBox="0 -960 960 960"` is the coordinate
 * space those glyphs are authored in.
 *
 * Licence: Material Symbols are Apache-2.0
 * (https://github.com/google/material-design-icons). The attribution
 * lives here because the paths are bundled into this repository's source
 * rather than fetched at runtime; the visitor-facing asset inventory
 * (`quality/licensing/license-inventory.json`) covers the bytes under
 * `public/`, not this module.
 */

/** The mail glyph — `mail`. The contact / commission destination mark,
 * shared by `/`, `/links`, `/commission` and the Tools index. */
export const MAIL_PATH =
	'M160-160q-33 0-56.5-23.5T80-240v-480q0-33 23.5-56.5T160-800h640q33 0 56.5 23.5T880-720v480q0 33-23.5 56.5T800-160H160Zm320-280L160-640v400h640v-400L480-440Zm0-80 320-200H160l320 200ZM160-640v-80 480-400Z';

/** The edit-note glyph — `edit_note`. A written request / commission entry
 * point, shared by `/links` and the Tools index. */
export const EDIT_NOTE_PATH =
	'M160-400v-80h280v80H160Zm0-160v-80h440v80H160Zm0-160v-80h440v80H160Zm360 560v-123l221-220q9-9 20-13t22-4q12 0 23 4.5t20 13.5l37 37q8 9 12.5 20t4.5 22q0 11-4 22.5T863-380L643-160H520Zm300-263-37-37 37 37ZM580-220h38l121-122-18-19-19-18-122 121v38Zm141-141-19-18 37 37-18-19Z';

/** The extension glyph — `extension`. "Opens as its own surface" — the
 * Tools index card and the fallback Tool icon, also drawn by `/`. */
export const EXTENSION_PATH =
	'M200-200h520v-184l45-22q16-8 25.5-22t9.5-32q0-17-9.5-31.5T765-514l-45-21v-185H528l-10-68q-3-22-19.5-37T460-840q-23 0-39.5 15T401-788l-10 68H200v86q56 21 88 68t32 106q0 60-32 107t-88 68v85Zm0 80q-34 0-57-23t-23-57v-152q48 0 84-30.5t36-77.5q0-46-36-76t-84-32v-152q0-33 23.5-56.5T200-800h122q7-51 46-85.5t92-34.5q52 0 91 34.5t47 85.5h122q33 0 56.5 23.5T800-720v134q36 18 58 52t22 74q0 41-22 75t-58 51v134q0 34-23.5 57T720-120H200Zm300-340Z';

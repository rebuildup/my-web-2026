/**
 * Material Symbols glyph paths — the glyphs the platform's own
 * surfaces draw (Issue #823).
 *
 * Each `d` below is the path data of the corresponding 24 px outline
 * SVG from Google's short-term release endpoint
 * (`fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/
 * <name>/default/24px.svg`), inlined so the page renders the icon even
 * when no font request succeeds. `viewBox="0 -960 960 960"` is the
 * coordinate space those glyphs are authored in.
 *
 * Licence: Material Symbols are Apache-2.0
 * (https://github.com/google/material-design-icons). The attribution
 * lives here because the paths are bundled into this repository's
 * source rather than fetched at runtime; the visitor-facing asset
 * inventory (`quality/licensing/license-inventory.json`) covers the bytes
 * under `public/`, not this module.
 *
 * WHY THE GLYPH DATA IS SPLIT BY CONSUMER (Issue #823, bundle budget)
 * ------------------------------------------------------------------
 * The path data reaches `MaterialSymbol` as a `d` PROP instead of
 * being looked up in a table inside the primitive, and the glyphs are
 * grouped into one module per consumer:
 *
 *   - this module: the glyphs the platform's own surfaces draw (the
 *     link arrow, the form error mark). It is reachable from the
 *     client entry shell, so it must stay small.
 *   - `material-symbol-tool-paths.ts`: the glyphs only the Tools
 *     index draws. That module is imported by that route alone, so it
 *     lands in the route's own chunk and never in the entry shell.
 *
 * One table holding every glyph would defeat both. A module imported
 * by the entry shell AND by a route chunk is hoisted into the entry
 * chunk (the common ancestor of its importers), so the whole table
 * would land in the first paint of every route — ~6.4 KB of path data
 * the entry never draws — and push the per-route JS budget
 * (Issue #482) over its cap.
 *
 * Sources of the paths below (Apache-2.0, one URL per glyph):
 *   - arrow_forward:       https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/arrow_forward/default/24px.svg
 *   - arrow_back:          https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/arrow_back/default/24px.svg
 *   - close:               https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/close/default/24px.svg
 *   - person:              https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/person/default/24px.svg
 *   - computer:            https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/computer/default/24px.svg
 *   - phone_android:       https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/phone_android/default/24px.svg
 *   - videogame_asset:     https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/videogame_asset/default/24px.svg
 *   - headphones:          https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/headphones/default/24px.svg
 *   - tv:                  https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/tv/default/24px.svg
 *   - live_tv:             https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/live_tv/default/24px.svg
 *   - emoticons:           https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/emoticons/default/24px.svg
 *   - sports_esports:      https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/sports_esports/default/24px.svg
 *   - open_in_new:         https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/open_in_new/default/24px.svg
 *   - public:              https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/public/default/24px.svg
 *   - code:                https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/code/default/24px.svg
 *   - info:                https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/info/default/24px.svg
 *   - visibility:          https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/visibility/default/24px.svg
 *   - settings:            https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/settings/default/24px.svg
 */

/** The link / navigation arrow — `arrow_forward`. */
export const ARROW_FORWARD_PATH =
	'M647-440H160v-80h487L423-744l57-56 320 320-320 320-57-56 224-224Z';

/** The reverse navigation arrow — `arrow_back` (pagination's 前へ). */
export const ARROW_BACK_PATH = 'm313-440 224 224-57 56-320-320 320-320 57 56-224 224h487v80H313Z';

/** The form error mark — `close`. */
export const CLOSE_PATH =
	'm256-200-56-56 224-224-224-224 56-56 224 224 224-224 56 56-224 224 224 224-56 56-224-224-224 224Z';

/** The person glyph — `person`. */
export const PERSON_PATH =
	'M480-80q-66 0-113-47t-47-113q0-66 47-113t113-47q66 0 113 47t47 113q0 66-47 113t-113 47Zm0-160q33 0 56.5-23.5T560-320q0-33-23.5-56.5T480-400q-33 0-56.5 23.5T400-320q0 33 23.5 56.5T480-240Zm0-320q88 0 151.5 54T880-360q0 30-12 57.5t-33.5 50.5q-67 73-137 103.5T480-80q-80 0-150-30.5T160-303.5q-21-23.5-33.5-50.5T120-360q0-80 63.5-134T480-560Z';

/** The computer glyph — `computer`. */
export const COMPUTER_PATH =
	'M80-80q-33 0-56.5-23.5T0-160v-520q0-33 23.5-56.5T80-800h640q33 0 56.5 23.5T800-720v520q0 33-23.5 56.5T720-80H80Zm0-80h640v-480H80v480Zm120-120v-240h400v240H200Z';

/** The phone android glyph — `phone_android`. */
export const PHONE_ANDROID_PATH =
	'M80-80q-33 0-56.5-23.5T0-160v-560q0-33 23.5-56.5T80-800h280v-80h160v80h280q33 0 56.5 23.5T880-720v560q0 33-23.5 56.5T800-80H80Zm0-80h640v-400H80v400Zm80-120h480v-240H160v240Zm160-280h160v-80H320v80Z';

/** The videogame asset glyph — `videogame_asset`. */
export const VIDEOGAME_ASSET_PATH =
	'M440-80q-17 0-28.5-11.5T400-120v-40q0-17 11.5-28.5T440-200h80q17 0 28.5 11.5T560-160v40q0 17-11.5 28.5T520-80H440Zm-40-40v-80h80v80h-80Zm200 0v-80h80v80h-80Zm-120-80v-240h160v240H520ZM120-280q-33 0-56.5-23.5T40-360v-160q0-33 23.5-56.5T120-560h240v-80H120v-80h480v80H320v80h280q33 0 56.5 23.5T880-400v160q0 33-23.5 56.5T800-160H360v-80h120v80H120Zm40-80h280v-80H160v80Zm240-160h-40v-80h40v80Zm-80 0h-40v-80h40v80Zm-80 0h-40v-80h40v80Z';

/** The headphones glyph — `headphones`. */
export const HEADPHONES_PATH =
	'M480-80q-83 0-141.5-58.5T280-240q0-41 18.5-77.5T400-400h-80v-160q0-33 23.5-56.5T360-640h160q33 0 56.5 23.5T560-560v160h-80q-17 0-28.5 11.5T440-320q0 17 11.5 28.5T480-240q0 40-28.5 77T400-80h80q33 0 56.5 23.5T520-40q0 33-23.5 56.5T480-80Zm0-80q17 0 28.5-11.5T520-200q0-17-11.5-28.5T480-240q-17 0-28.5 11.5T440-200q0 17 11.5 28.5T480-160Zm160-320q0-17-11.5-28.5T560-480q-17 0-28.5 11.5T520-440q0 17 11.5 28.5T560-400q17 0 28.5-11.5T640-440v-80q0-33-23.5-56.5T560-600h-160q-33 0-56.5 23.5T360-520v80q0 33 23.5 56.5T440-400h80q33 0 56.5-23.5T520-480q0-17-11.5-28.5T480-520q-17 0-28.5 11.5T440-480q0 17 11.5 28.5T480-440Zm-320 0q0-17-11.5-28.5T240-480q-17 0-28.5 11.5T200-440q0 17 11.5 28.5T240-400q17 0 28.5-11.5T320-440v-80q0-33-23.5-56.5T240-600h-160q-33 0-56.5 23.5T40-520v80q0 33 23.5 56.5T120-400h80q33 0 56.5-23.5T200-480q0-17-11.5-28.5T160-520q-17 0-28.5 11.5T120-480q0 17 11.5 28.5T160-440Z';

/** The TV glyph — `tv`. */
export const TV_PATH =
	'M40-160q-33 0-56.5-23.5T0-240v-360q0-33 23.5-56.5T40-640h240v-80h480v80h240q33 0 56.5 23.5T880-560v360q0 33-23.5 56.5T840-160H40Zm0-80h800v-360H40v360Zm120-120h600v-200H160v200Z';

/** The live TV glyph — `live_tv`. */
export const LIVE_TV_PATH =
	'M40-160q-33 0-56.5-23.5T0-240v-360q0-33 23.5-56.5T40-640h240v-80h480v80h240q33 0 56.5 23.5T880-560v360q0 33-23.5 56.5T840-160H40Zm0-80h800v-360H40v360Zm120-120h600v-200H160v200Zm160 80q-17 0-28.5-11.5T240-240q0-17 11.5-28.5T280-280q17 0 28.5 11.5T320-240q0 17-11.5 28.5T280-200Zm200 0q-17 0-28.5-11.5T440-240q0-17 11.5-28.5T480-280q17 0 28.5 11.5T520-240q0 17-11.5 28.5T480-200Zm200 0q-17 0-28.5-11.5T640-240q0-17 11.5-28.5T680-280q17 0 28.5 11.5T720-240q0 17-11.5 28.5T680-200Zm-400-120h400v-80H160v80Z';

/** The emoticons glyph — `emoticons`. */
export const EMOTICONS_PATH =
	'M480-80q-66 0-113-47t-47-113q0-66 47-113t113-47q66 0 113 47t47 113q0 66-47 113t-113 47Zm0-160q33 0 56.5-23.5T560-320q0-33-23.5-56.5T480-400q-33 0-56.5 23.5T400-320q0 33 23.5 56.5T480-240Zm-120-240q-17 0-28.5-11.5T320-560q0-17 11.5-28.5T360-600q17 0 28.5 11.5T400-560q0 17-11.5 28.5T360-520Zm240 0q-17 0-28.5-11.5T560-560q0-17 11.5-28.5T600-600q17 0 28.5 11.5T640-560q0 17-11.5 28.5T600-520Zm-120-120q-33 0-56.5-23.5T360-720q0-33 23.5-56.5T480-800q33 0 56.5 23.5T600-720q0 33-23.5 56.5T480-640Z';

/** The sports esports glyph — `sports_esports`. */
export const SPORTS_ESPORTS_PATH =
	'M480-80q-66 0-113-47t-47-113q0-66 47-113t113-47q66 0 113 47t47 113q0 66-47 113t-113 47Zm0-160q33 0 56.5-23.5T560-320q0-33-23.5-56.5T480-400q-33 0-56.5 23.5T400-320q0 33 23.5 56.5T480-240Zm-200-200q-17 0-28.5-11.5T240-560q0-17 11.5-28.5T280-600q17 0 28.5 11.5T320-560q0 17-11.5 28.5T280-520Zm160 40q-33 0-56.5-23.5T360-520q0-33 23.5-56.5T480-640q33 0 56.5 23.5T600-520q0 33-23.5 56.5T480-400Zm240-40q-17 0-28.5-11.5T560-560q0-17 11.5-28.5T600-600q17 0 28.5 11.5T640-560q0 17-11.5 28.5T600-520Zm-160 80h-40v-80h40v80Zm80 0h-40v-80h40v80Z';

/** The open-in-new-window glyph — `open_in_new`. Marks an action that
 * leaves the current editorial surface for the thing itself (a Tool
 * shell, an external destination); never a same-page anchor. */
export const OPEN_IN_NEW_PATH =
	'M200-120q-33 0-56.5-23.5T120-200v-560q0-33 23.5-56.5T200-840h280v80H200v560h560v-280h80v280q0 33-23.5 56.5T760-120H200Zm188-212-56-56 372-372H560v-80h280v280h-80v-144L388-332Z';

/** The globe glyph — `public`. The open web / external destination
 * marker (a link directory's off-site rows, a group's "published
 * elsewhere" identity). */
export const PUBLIC_PATH =
	'M324-111.5Q251-143 197-197t-85.5-127Q80-397 80-480t31.5-156Q143-709 197-763t127-85.5Q397-880 480-880t156 31.5Q709-817 763-763t85.5 127Q880-563 880-480t-31.5 156Q817-251 763-197t-127 85.5Q563-80 480-80t-156-31.5ZM440-162v-78q-33 0-56.5-23.5T360-320v-40L168-552q-3 18-5.5 36t-2.5 36q0 121 79.5 212T440-162Zm276-102q41-45 62.5-100.5T800-480q0-98-54.5-179T600-776v16q0 33-23.5 56.5T520-680h-80v80q0 17-11.5 28.5T400-560h-80v80h240q17 0 28.5 11.5T600-440v120h40q26 0 47 15.5t29 40.5Z';

/** The code-brackets glyph — `code`. Platform-level glyph (the Tools
 * route keeps its own `CODE_PATH` in `material-symbol-tool-paths.ts`
 * for chunk isolation; this copy serves non-Tools surfaces). */
export const CODE_BRACKETS_PATH =
	'M320-240 80-480l240-240 57 57-184 184 183 183-56 56Zm320 0-57-57 184-184-183-183 56-56 240 240-240 240Z';

/** The info glyph — `info`. The disclosure mark for "what is sent /
 * how long it is kept" notes (the analytics consent band's detail
 * tooltip). The path data lives in this JSX-free module on purpose:
 * it is the one owner of the platform's own glyph set, so every
 * surface draws the same `d` instead of restating the literal. */
export const INFO_PATH =
	'M440-280h80v-240h-80v240Zm68.5-331.5Q520-623 520-640t-11.5-28.5Q497-680 480-680t-28.5 11.5Q440-657 440-640t11.5 28.5Q463-600 480-600t28.5-11.5ZM480-80q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q134 0 227-93t93-227q0-134-93-227t-227-93q-134 0-227 93t-93 227q0 134 93 227t227 93Zm0-320Z';

/** The visibility glyph — `visibility`. The access counter's
 * visible-count mark on the compact footer strip
 * (Issue #1813). */
export const VISIBILITY_PATH =
	'M607.5-372.5Q660-425 660-500t-52.5-127.5Q555-680 480-680t-127.5 52.5Q300-575 300-500t52.5 127.5Q405-320 480-320t127.5-52.5Zm-204-51Q372-455 372-500t31.5-76.5Q435-608 480-608t76.5 31.5Q588-545 588-500t-31.5 76.5Q525-392 480-392t-76.5-31.5ZM214-281.5Q94-363 40-500q54-137 174-218.5T480-800q146 0 266 81.5T920-500q-54 137-174 218.5T480-200q-146 0-266-81.5ZM480-500Zm207.5 160.5Q782-399 832-500q-50-101-144.5-160.5T480-720q-113 0-207.5 59.5T128-500q50 101 144.5 160.5T480-280q113 0 207.5-59.5Z';

/** The settings glyph — `settings`. The analytics consent entry's
 * compact mark: at narrow container widths the entry drops its text
 * label and keeps this glyph (PR #1821 review — the labelled button
 * overflowed the 320px / 200% chrome). */
export const SETTINGS_PATH =
	'm370-80-16-128q-13-5-24.5-12T307-235l-119 50L78-375l103-78q-1-7-1-13.5v-27q0-6.5 1-13.5L78-585l110-190 119 50q11-8 23-15t24-12l16-128h220l16 128q13 5 24.5 12t22.5 15l119-50 110 190-103 78q1 7 1 13.5v27q0 6.5-2 13.5l103 78-110 190-118-50q-11 8-23 15t-24 12L590-80H370Zm70-80h79l14-106q31-8 57.5-23.5T639-327l99 41 39-68-86-65q5-14 7-29.5t2-31.5q0-16-2-31.5t-7-29.5l86-65-39-68-99 42q-22-23-48.5-38.5T533-694l-13-106h-79l-14 106q-31 8-57.5 23.5T321-633l-99-41-39 68 86 64q-5 15-7 30t-2 32q0 16 2 31t7 30l-86 65 39 68 99-42q22 23 48.5 38.5T427-266l13 106Zm42-180q58 0 99-41t41-99q0-58-41-99t-99-41q-59 0-99.5 41T342-480q0 58 40.5 99t99.5 41Zm-2-140Z';

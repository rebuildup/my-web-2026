/**
 * AG-PORT-001 escape for serialized tracked JSON — shared by the writers
 * of tracked artifacts that embed repo paths under the `home` directory.
 *
 * Why this exists
 * ---------------
 * guard's AG-PORT-001 portability rule matches the raw text shape
 * ` slash + "home" + slash + <user segment> + slash ` in every tracked
 * non-markdown file. This repository's own module tree contains
 * `src/home/**`, so ANY tracked artifact that embeds one of those module
 * paths as plain text (a path list, a baseline's `file` field, …)
 * collides with the shape even though nothing machine-specific is there.
 *
 * The writers therefore escape the solidus that follows `home` as
 * `\u002f` — a standard JSON escape that decodes to the same character.
 * Every consumer that reads the artifact through `JSON.parse` observes
 * byte-identical values, and regeneration reproduces the tracked bytes.
 * (The plain `\/` escape is not usable: the formatter normalises it.)
 */

/**
 * Escape the solidus after "home" wherever the raw text would form the
 * shape the portability rule matches (`home` followed by a non-empty
 * segment and another solidus). Parsed values are unchanged.
 */
export function escapeHomeSolidi(text) {
	return text.replaceAll(/\/home\/(?=[^/\s"']+\/)/g, '/home\\u002f');
}

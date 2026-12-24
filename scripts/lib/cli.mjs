/**
 * The `--name=value` reader every operator script was writing itself
 * (Issue #1621).
 *
 * Twenty-two `scripts/**` entry points read a named argument out of
 * `process.argv`, and each carried a private copy of the loop. They were not
 * quite the same copy: twelve wrote `startsWith(`--base=`)` at the call site,
 * seven used a different parameter name for the same list, and three built the
 * prefix themselves from a bare name. So `--base` and `base` both worked, but
 * only in the scripts that happened to be written that way — a new script
 * copied the convention of whichever sibling it started from, and an operator
 * who typed the other form got a silent `null` and the default.
 *
 * This module accepts BOTH spellings, because the ambiguity is in the caller's
 * head, not in the command line: `--name=value` is the only form parsed, and
 * `name` / `--name` both name it.
 *
 * Deliberately narrow: it does not split `--flag value` (a bare flag is a
 * boolean the caller reads from `argv.includes('--flag')`) and it does not
 * reject a repeated argument. A script that needs either can say so where it
 * parses, instead of a shared helper guessing.
 */

/**
 * Value of `--<name>=<value>` in an argv list.
 *
 * @param {string[]} argv the arguments to read (`process.argv.slice(2)` or a
 *   test fixture)
 * @param {string} name the flag name, with or without its leading `--`
 * @returns {string | null} the value, or `null` when the flag is absent
 */
export function parseArg(argv, name) {
	const prefix = name.startsWith('--') ? `${name}=` : `--${name}=`;
	for (const argument of argv) {
		if (argument.startsWith(prefix)) return argument.slice(prefix.length);
	}
	return null;
}

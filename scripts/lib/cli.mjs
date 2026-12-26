/**
 * How an operator script reads its arguments (Issue #1621).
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
 * Two more shapes were copied around the same time, and they are different
 * QUESTIONS, not different spellings of one:
 *
 *   - `parseArg`    — "what value came with `--name=value`?" (a value)
 *   - `flagValue`   — "was `--name` passed, and did it carry `--name <value>`?"
 *                     (a presence, plus an optional value)
 *   - `parseFlags`  — "give me every flag in this argv as a map" (the whole
 *                     command line, for a script that accepts several)
 *
 * Three functions, because collapsing them would force every caller to carry
 * the union of three return types. What they DO share is the one decision this
 * module now owns: `--` is the pnpm/npm separator and never a flag, and
 * `--name` / `name` name the same flag.
 *
 * Deliberately strict elsewhere: a repeated argument is not rejected (the
 * first match wins for `parseArg`, the last for `parseFlags`), because no
 * caller has needed a rule for it and inventing one here would silently reform
 * a command line an operator typed on purpose.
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

/**
 * A space-separated flag and its optional value.
 *
 * `flagValue(argv, '--root')` on `['--root', '/repo']` is
 * `{ present: true, value: '/repo' }`; on `['--root']` it is
 * `{ present: true, value: null }` (a boolean flag); on `[]` it is
 * `{ present: false, value: null }`.
 *
 * The `present` / `value` split exists because "the flag was not given" and
 * "the flag was given without a value" are different operator mistakes, and
 * two report drivers need to tell them apart before deciding whether to use
 * their default.
 *
 * @param {string[]} argv the arguments to read
 * @param {string} name the flag, with its leading `--`
 * @returns {{ present: boolean, value: string | null }} presence and value
 */
export function flagValue(argv, name) {
	const index = argv.indexOf(name);
	if (index === -1) return { present: false, value: null };
	const next = argv[index + 1];
	if (next === undefined || next.startsWith('-')) return { present: true, value: null };
	return { present: true, value: next };
}

/**
 * Every flag in an argv list, as a `Map`.
 *
 * Reads `--name=value`, `--name value` and bare `--name` (as `'true'`), and
 * skips `--` so `pnpm run x -- --flag` behaves like `node x.js --flag`. Used by
 * the two matrix report drivers, which accept a handful of flags each and want
 * them in one place rather than five `parseArg` calls.
 *
 * @param {string[]} argv the arguments to read
 * @returns {Map<string, string>} flag name (without `--`) to its value
 */
export function parseFlags(argv) {
	const flags = new Map();
	for (let index = 0; index < argv.length; index += 1) {
		const argument = argv[index];
		if (!argument.startsWith('--') || argument === '--') continue;
		const [name, inlineValue] = argument.slice(2).split('=');
		if (inlineValue !== undefined) {
			flags.set(name, inlineValue);
		} else if (argv[index + 1] && !argv[index + 1].startsWith('--')) {
			flags.set(name, argv[index + 1]);
			index += 1;
		} else {
			flags.set(name, 'true');
		}
	}
	return flags;
}

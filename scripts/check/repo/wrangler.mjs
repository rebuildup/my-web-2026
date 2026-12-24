/**
 * Runtime independence from Wrangler (Issue #247).
 *
 * The runtime reaches Cloudflare only through the repository adapters —
 * `scripts/d1/driver.mjs`, `scripts/lib/runtime/r2.mjs`,
 * `scripts/_worker/secrets.mjs` and the `cf` CLI. This gate keeps a live
 * Wrangler reference from coming back into a runtime path.
 *
 * Why it is a source scan and not an import
 * -----------------------------------------
 * `wrangler` is no longer a dependency (Issue #247 / #1628), so "this
 * script still loads when `wrangler` cannot be resolved" is now a
 * statement about a package that is not installed: it passes whether or
 * not the script references it, and the reference only breaks the script
 * the moment someone runs it. The scan below is what actually holds the
 * invariant, and it covers the same files plus the ones that cannot be
 * imported (a self-executing script runs its work on import).
 *
 * Comments are stripped first: ADRs, runbooks and migration notes record
 * what the pipeline used to do, and rewriting that history is not this
 * check's job. What must never reappear is Wrangler as a thing the code
 * resolves, spawns, imports or reads a config file for.
 *
 * Exit: 0 independent, 1 dependent, 2 bad input.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../');
const SCRIPTS_DIR = join(REPO_ROOT, 'scripts');
const E2E_DIR = join(REPO_ROOT, 'tests', 'browser');

/** This check's own body necessarily names wrangler, so it is excluded. */
const SELF = new Set([join('scripts/check/repo/wrangler.mjs')]);

/**
 * Runtime paths scanned statically. Self-executing scripts live here
 * because importing them would run them.
 *
 * Test files are EXCLUDED, and that is a deliberate trade rather than an
 * oversight. A test that asserts wrangler is gone necessarily contains the
 * string: `assert.ok(!source.includes('wrangler.production.jsonc'))`, or a
 * case that passes `--config=wrangler.production.jsonc` expecting a
 * rejection. Flagging those would mean a check that fails on its own
 * regression guards, and a check like that gets deleted rather than fixed.
 *
 * Walk a directory tree and yield every file below it.
 *
 * Issue #247 closure review: the previous enumeration was TOP-LEVEL only,
 * so a live wrangler reference in `scripts/lib/**` was invisible to this
 * gate. Depth is not safety — a runtime path three levels down reaches
 * Cloudflare just as really as one at the top.
 */
function walkFiles(root, relativePrefix = '') {
	const entries = [];
	for (const name of readdirSync(root, { withFileTypes: true })) {
		if (name.name.startsWith('.')) continue; // no hidden / editor dirs
		if (name.name === 'node_modules') continue;
		const relative = relativePrefix ? join(relativePrefix, name.name) : name.name;
		if (name.isDirectory()) {
			entries.push(...walkFiles(join(root, name.name), relative));
		} else {
			entries.push(relative);
		}
	}
	return entries;
}

const STATIC_TARGETS = [
	...walkFiles(SCRIPTS_DIR, 'scripts')
		.filter((relative) => relative.endsWith('.mjs') || relative.endsWith('.ts'))
		.filter((relative) => !relative.endsWith('.test.mjs')),
	// Playwright specs are NOT excluded: unlike the `*.test.mjs` files
	// above, a spec is real code that runs against a real environment,
	// so a Wrangler call in one is genuine operational access.
	...readdirSync(E2E_DIR)
		.filter((name) => name.endsWith('.ts') || name.endsWith('.mjs'))
		.map((name) => join('tests', 'browser', name)),
].filter((relative) => !SELF.has(relative));

/**
 * Strip comments so prose about Wrangler does not trip the scanner.
 *
 * Block comments and line comments are removed; string literals are
 * kept, because `'wrangler'` as an argv element is exactly the live
 * reference we are looking for.
 */
function stripComments(source) {
	return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

/**
 * A wrangler mention that survives comment-stripping AND appears in an
 * executable position.
 *
 * Deliberately narrow. A bare word match flags dry-run display strings
 * and JSDoc that merely *name* wrangler, which are documentation, not
 * access — and a check that cries wolf gets deleted rather than fixed.
 * What must never reappear is wrangler as a thing the code resolves,
 * spawns, or imports.
 */
const EXECUTABLE_REFERENCE = [
	// resolve / import
	/require\s*\.\s*resolve\s*\(\s*['"`]wrangler/,
	/\bfrom\s+['"`]wrangler(\/|['"`])/,
	/\bimport\s*\(\s*['"`]wrangler/,
	// spawn: spawn('wrangler'), ['wrangler', …], 'exec', 'wrangler'
	/\bspawn(?:Sync)?\s*\(\s*['"`]wrangler/,
	/['"`]wrangler['"`]\s*,/,
	// config files read at runtime.
	//
	// `(\.[a-z-]+)?` rather than `production?`: the latter means
	// "productio" plus an optional "n", so it matched ONLY
	// `wrangler.production.jsonc` and silently missed plain
	// `wrangler.jsonc`.
	/['"`][^'"`]*wrangler(\.[a-z-]+)?\.jsonc['"`]/,
];

function isLiveReference(code) {
	return EXECUTABLE_REFERENCE.some((pattern) => pattern.test(code));
}

function staticOffenders() {
	const offenders = [];
	for (const relative of STATIC_TARGETS) {
		let source;
		try {
			source = readFileSync(join(REPO_ROOT, relative), 'utf8');
		} catch {
			continue;
		}
		if (isLiveReference(stripComments(source))) offenders.push(relative);
	}
	return offenders;
}

function main() {
	const offenders = staticOffenders();

	if (offenders.length === 0) {
		process.stdout.write(
			`wrangler independence OK: ${STATIC_TARGETS.length} runtime files free of live wrangler references\n`,
		);
		return 0;
	}

	process.stderr.write('live wrangler references in runtime paths (outside comments):\n');
	for (const file of offenders) process.stderr.write(`  - ${file}\n`);
	process.stderr.write(
		'\nRuntime code must reach Cloudflare only through the repository adapters:\n' +
			'  D1            -> scripts/d1/driver.mjs\n' +
			'  R2            -> scripts/lib/runtime/r2.mjs\n' +
			'  Worker secret -> scripts/_worker/secrets.mjs\n',
	);
	return 1;
}

process.exit(main());

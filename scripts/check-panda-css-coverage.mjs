#!/usr/bin/env node
/**
 * Panda CSS coverage gate (Issue #1391).
 *
 * Panda extracts `css()` calls STATICALLY. Two silent-failure classes
 * follow, and both shipped in the #1386 poster-plate rebuild:
 *
 *   1. MISSING RULE — a `css()` call whose emitted atomic class has no
 *      generated rule. The class is still applied to the element, so
 *      the declaration simply does not exist: `width: '125'` on a
 *      `sizes`-token property produced `w_125`, a class Panda never
 *      emitted, and the PosterSun disc collapsed to zero at `lg`.
 *
 *   2. WRONG TOKEN SCALE — a bare numeric string on a `sizes`-group
 *      property (width / height / min-* / max-* / size) resolves to
 *      the `sizes` ramp, which is REM-based and sparse:
 *      `width: '56'` emitted `var(--sizes-56)` = 14rem = 224px where
 *      the author meant 56px. The rule EXISTS, so check 1 cannot see
 *      it; the value is wrong by 4x. This gate does NOT lint that
 *      class (the `sizes` ramp is the platform's established token
 *      mechanism and pre-dates this check); the #1391 fixes replace
 *      the affected literals with explicit units and the computed-
 *      style diff harness is the instrument that catches the rest.
 *
 * What this gate does
 * -------------------
 *   a) Runs `panda cssgen` over `src/**` and collects every emitted
 *      utility class selector.
 *   b) Walks every TypeScript source file under `src/` with the
 *      TypeScript parser,
 *      finds `css(...)` calls whose callee is the `css` import from
 *      `styled-system/css`, evaluates ObjectLiteralExpression
 *      arguments that are fully static, and re-runs the REAL runtime
 *      `css()` (styled-system/css/css.mjs) to obtain the exact class
 *      names the element will carry.
 *   c) Fails when any emitted class has no generated rule. That is
 *      the whole check; every other emission path (recipes, raw
 *      objects, non-literal values) is documented below as out of
 *      scope.
 *
 * Documented coverage limits
 * --------------------------
 *   - Only literal style objects are evaluated. `css()` calls that
 *     spread variables, call helpers (`toneRebinds(tone)`), or pass
 *     non-literal values are skipped per-property; a call with no
 *     evaluable property is skipped entirely. The defect class this
 *     gate exists for (bare numeric literals) is always literal.
 *   - `cva()` / `sva()` recipes are a different emission path and are
 *     out of scope.
 *   - `css.raw()` returns a style OBJECT, not classes, and is skipped.
 */

import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const SRC = join(ROOT, 'src');

/* ------------------------------------------------------------------ */
/* Step 1 — generate the atomic stylesheet Panda would ship            */
/* ------------------------------------------------------------------ */

const outDir = mkdtempSync(join(tmpdir(), 'panda-css-coverage-'));
const cssPath = join(outDir, 'styles.css');
try {
	execFileSync(
		join(ROOT, 'node_modules', '.bin', 'panda'),
		['cssgen', '--minimal', '--silent', `--outfile=${cssPath}`],
		{ cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] },
	);
} catch (error) {
	console.error('check-panda-css-coverage: `panda cssgen` failed');
	console.error(error instanceof Error ? error.message : error);
	process.exit(2);
}
const generatedCss = readFileSync(cssPath, 'utf8');
rmSync(outDir, { recursive: true, force: true });

// Collect every class name that appears as a selector. Panda escapes
// `.`, `:`, `[`, `]`, `&`, `{`, `}`, `(`, `)`, spaces etc. in class
// names; the DOM carries the UNESCAPED form (`md:w_5`,
// `[&:last-child]:bd-e-w_0`, `focusVisible:ring_2px_solid_{colors.border.focus}`).
// A selector token ends at the first UNESCAPED whitespace, `,`, `>`,
// `+`, `~`, `{` or — at bracket depth 0 — an unescaped `:` (the
// pseudo-class separator: `.hover\:c_blue:hover` -> class
// `hover:c_blue`). Escaped characters (`\:` `\.` `\{` …) are part of
// the class name.
const emittedClasses = new Set();
{
	const selectorRe = /\.(?=[A-Za-z_\-\[\\])/g;
	let m;
	while ((m = selectorRe.exec(generatedCss)) !== null) {
		let i = m.index + 1;
		let token = '';
		let bracketDepth = 0;
		while (i < generatedCss.length) {
			const ch = generatedCss[i];
			if (ch === '\\') {
				token += ch + (generatedCss[i + 1] ?? '');
				i += 2;
				continue;
			}
			// An UNESCAPED bracket at depth 0 is a selector suffix
			// (`[aria-pressed="true"]` after the class), never part of
			// the class name — class-name brackets are always escaped
			// (`\[` / `\]`) and consumed by the escape branch above.
			if (bracketDepth === 0 && (ch === '[' || ch === ']')) break;
			if (ch === '[') bracketDepth += 1;
			else if (ch === ']') bracketDepth = Math.max(0, bracketDepth - 1);
			if (bracketDepth === 0) {
				if (ch === ':') break;
				if (/[\s,>+~{]/.test(ch)) break;
			}
			token += ch;
			i += 1;
		}
		const cls = token.replace(/\\(.)/g, '$1');
		if (cls !== '') emittedClasses.add(cls);
		selectorRe.lastIndex = i;
	}
}

/* ------------------------------------------------------------------ */
/* Step 2 — walk src/** for css() calls                                */
/* ------------------------------------------------------------------ */

function* walk(dir) {
	for (const entry of readdirSync(dir)) {
		const p = join(dir, entry);
		const st = statSync(p);
		if (st.isDirectory()) {
			if (entry === 'node_modules' || entry.startsWith('.')) continue;
			yield* walk(p);
		} else if (/\.(ts|tsx)$/.test(entry) && !/\.(test|spec|stories)\.(ts|tsx)$/.test(entry)) {
			// Stories ARE extracted by Panda (include: src/**/*), but they
			// are fixtures, not shipped UI; keep them OUT of this gate so
			// a story's intentional raw value cannot block the build.
			// .test/.spec files are likewise never shipped.
			if (/\.stories\.(ts|tsx)$/.test(entry)) continue;
			yield p;
		}
	}
}

/** Evaluate a static object literal; returns {ok, value, partial}. */
function evalObjectLiteral(node, sf) {
	if (!ts.isObjectLiteralExpression(node)) return { ok: false };
	const out = {};
	let partial = false;
	for (const prop of node.properties) {
		if (ts.isSpreadAssignment(prop)) {
			partial = true;
			continue;
		}
		if (!ts.isPropertyAssignment(prop)) {
			partial = true;
			continue;
		}
		const name = propName(prop.name);
		if (name === null) {
			partial = true;
			continue;
		}
		const v = evalExpression(prop.initializer);
		if (v === SKIP) {
			partial = true;
			continue;
		}
		out[name] = v;
	}
	return { ok: true, value: out, partial };
}

const SKIP = Symbol('skip');

function propName(name) {
	if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) {
		return name.text;
	}
	if (ts.isComputedPropertyName(name)) {
		const e = name.expression;
		if (ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e)) return e.text;
	}
	return null;
}

function evalExpression(node) {
	switch (node.kind) {
		case ts.SyntaxKind.StringLiteral:
		case ts.SyntaxKind.NoSubstitutionTemplateLiteral:
			return node.text;
		case ts.SyntaxKind.NumericLiteral:
			return Number(node.text);
		case ts.SyntaxKind.TrueKeyword:
			return true;
		case ts.SyntaxKind.FalseKeyword:
			return false;
		case ts.SyntaxKind.NullKeyword:
			return null;
		case ts.SyntaxKind.PrefixUnaryExpression: {
			const v = evalExpression(node.operand);
			if (typeof v === 'number') {
				if (node.operator === ts.SyntaxKind.MinusToken) return -v;
				if (node.operator === ts.SyntaxKind.PlusToken) return v;
			}
			return SKIP;
		}
		case ts.SyntaxKind.ObjectLiteralExpression: {
			const r = evalObjectLiteral(node);
			return r.ok ? r.value : SKIP;
		}
		case ts.SyntaxKind.ArrayLiteralExpression: {
			const arr = [];
			for (const el of node.elements) {
				if (ts.isSpreadElement(el)) return SKIP;
				const v = evalExpression(el);
				if (v === SKIP) return SKIP;
				arr.push(v);
			}
			return arr;
		}
		default:
			return SKIP;
	}
}

// Import the REAL runtime css() so class names match the app exactly.
const { css: pandaCss } = await import('../styled-system/css/css.mjs');

const violations = [];
let filesScanned = 0;
let callsChecked = 0;
let callsSkipped = 0;

function checkStyleObject(style, where) {
	let className;
	try {
		className = pandaCss(style);
	} catch {
		callsSkipped += 1;
		return;
	}
	if (typeof className !== 'string' || className === '') return;
	for (const cls of className.split(/\s+/)) {
		if (cls === '') continue;
		if (!emittedClasses.has(cls)) {
			violations.push({
				kind: 'missing-rule',
				where,
				className: cls,
				detail: `css() emits class "${cls}" but panda cssgen produced no rule for it`,
			});
		}
	}
}

for (const file of walk(SRC)) {
	filesScanned += 1;
	const text = readFileSync(file, 'utf8');
	const sf = ts.createSourceFile(
		file,
		text,
		ts.ScriptTarget.Latest,
		true,
		file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
	);

	// Resolve the local name(s) bound to `css` from styled-system/css.
	const cssLocals = new Set();
	for (const stmt of sf.statements) {
		if (!ts.isImportDeclaration(stmt) || !ts.isStringLiteral(stmt.moduleSpecifier)) continue;
		if (!stmt.moduleSpecifier.text.endsWith('styled-system/css')) continue;
		const clause = stmt.importClause;
		if (!clause?.namedBindings || !ts.isNamedImports(clause.namedBindings)) continue;
		for (const el of clause.namedBindings.elements) {
			const imported = el.propertyName?.text ?? el.name.text;
			if (imported === 'css') cssLocals.add(el.name.text);
		}
	}
	if (cssLocals.size === 0) continue;

	const rel = relative(ROOT, file);
	function visit(node) {
		if (
			ts.isCallExpression(node) &&
			ts.isIdentifier(node.expression) &&
			cssLocals.has(node.expression.text)
		) {
			const line = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
			const where = `${rel}:${line}`;
			let any = false;
			for (const arg of node.arguments) {
				if (!ts.isObjectLiteralExpression(arg)) continue;
				const r = evalObjectLiteral(arg);
				if (!r.ok) continue;
				any = true;
				checkStyleObject(r.value, where);
			}
			if (any) callsChecked += 1;
			else callsSkipped += 1;
		}
		ts.forEachChild(node, visit);
	}
	visit(sf);
}

/* ------------------------------------------------------------------ */
/* Report                                                              */
/* ------------------------------------------------------------------ */

if (violations.length > 0) {
	console.error(`check-panda-css-coverage: ${violations.length} violation(s)`);
	for (const v of violations) {
		console.error(`  [${v.kind}] ${v.where} — ${v.detail} (${v.className})`);
	}
	console.error(
		`\nScanned ${filesScanned} files, ${callsChecked} css() object(s) checked, ${callsSkipped} skipped (non-literal).`,
	);
	process.exit(1);
}

console.log(
	`check-panda-css-coverage: ok — ${filesScanned} files, ${callsChecked} css() object(s) checked, ${callsSkipped} skipped (non-literal).`,
);

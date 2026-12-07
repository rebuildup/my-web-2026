#!/usr/bin/env node

/**
 * check-reduced-motion — enforce the reduced-motion contract on the
 * shipped surface (Issue #403).
 *
 * What this gate is for
 * ---------------------
 * The obligation lives in `src/editorial/reduced-motion.ts` and
 * `src/styles.css`: *a value or an operation state is carried by the
 * resting document, never by the animation that decorates it*. This
 * gate is what stops the rest of `src/` from quietly undoing it. Every
 * rule corresponds to a claim the verification artefact
 * (`docs/verification/a11y/reduced-motion-on-off.webp`) makes:
 *
 *   global-motion-floor        `src/styles.css` carries a
 *                              `@media (prefers-reduced-motion: reduce)`
 *                              block that reduces animation duration,
 *                              transition duration and smooth scrolling
 *                              for EVERY element. This is the backstop
 *                              for motion nobody has classified.
 *   motion-without-hook        a component that emits an animation
 *                              declaration must tag its element with a
 *                              `data-motion="<name>"` hook, so the
 *                              opt-out can name it without depending on
 *                              a `data-testid` or a generated utility
 *                              class. The pairing is PER COMPONENT,
 *                              not per file: an unrelated component
 *                              that happens to share the file does not
 *                              protect a new animation.
 *   motion-without-preference-check
 *                              that component must read the shared
 *                              preference contract — call
 *                              `usePrefersReducedMotion()` (or an
 *                              equivalent read), or receive the decision
 *                              under the contract's published prop name
 *                              AND branch on it, so the animation is not
 *                              emitted at all under reduced motion —
 *                              the resting markup IS the reduced
 *                              markup, which is the only version a unit
 *                              test can assert. Importing a hook NAME is
 *                              not a read (a component imports
 *                              `COUNTER_ROLL_MOTION` for its
 *                              `data-motion` attribute), and naming the
 *                              prop without branching on it is not a
 *                              read either.
 *   motion-without-contract-hook
 *                              a `data-motion` value the gate cannot
 *                              resolve through the contract (a literal
 *                              that no `*_MOTION` constant publishes, or
 *                              a computed expression) is a hook nobody
 *                              can verify, so it is a violation rather
 *                              than a silently unchecked claim.
 *   motion-without-stylesheet-opt-out
 *                              every hook the contract publishes must
 *                              be named by a selector inside a
 *                              reduced-motion block in the shipped
 *                              stylesheet — i.e. the opt-out is
 *                              reachable by the CSS layer too, not only
 *                              by the render-time branch.
 *   self-contained opt-out     a module that emits a WHOLE document
 *                              (the github-profile SVG surfaces,
 *                              Issue #1359) carries its own `<style>`:
 *                              no shared stylesheet and no DOM for the
 *                              hook/preference pair. Its opt-out is the
 *                              `@media (prefers-reduced-motion: reduce)`
 *                              block inside that emitted CSS, which
 *                              must disable `animation` on every class
 *                              the region animates. `data-motion` and
 *                              the preference contract do not apply —
 *                              see `selfContainedStylesheetOptOut`.
 *   no-unconditional-smooth-scroll
 *                              `scroll-behavior: smooth` is motion the
 *                              visitor did not ask for; the file that
 *                              asks for it must name its own
 *                              reduced-motion counterpart.
 *   no-autoplay-motion-media   autoplaying `<video>` / `<audio>` is
 *                              moving content that starts by itself
 *                              (WCAG 2.2 SC 2.2.2 Pause, Stop, Hide —
 *                              level A). The platform ships none; the
 *                              rule exists so the answer cannot become
 *                              "no" by accident later.
 *
 * What this gate does NOT establish, so a green run is not read as a
 * conformance claim:
 *
 *   - It is a TEXT rule over `src/**` and the stylesheets. It does not
 *     run a browser, so it cannot see motion the browser produces on
 *     its own (a library's keyframes, a UA scroll animation). The
 *     browser-side half of the evidence is
 *     `scripts/capture-a11y-reduced/motion.mjs`, which renders the real
 *     fixture in Chromium under both `no-preference` and `reduce` and
 *     fails if the reduced render still animates or loses its value.
 *   - It says nothing about whether a visitor can *read* the resting
 *     state. WCAG 2.3.3 Animation from Interactions is **AAA**, not
 *     A/AA, and the A/AA obligations this work carries (state readable
 *     without motion — 1.4.13 / 4.1.2 — and the 2.2.2 floor) need human
 *     evaluation with a screen reader. `docs/verification/a11y/README.md`
 *     records which claim is machine-checked and which is not.
 *   - The animation pattern is a TEXT pattern over TS/TSX sources, so
 *     it reads `animation:` shorthand as well as the longhands; it
 *     cannot see motion produced by a dependency's own CSS.
 *   - `scripts/**` is out of scope, for the same reason
 *     `scripts/check-i18n/policy.mjs` excludes itself: the capture script has
 *     to be able to NAME the forbidden forms in order to render its
 *     evidence.
 *   - Test / story files are exempt — a fixture is allowed to force
 *     motion to prove the resting state is identical.
 *   - Colour / border / outline `transition`s are deliberately NOT
 *     listed as motion surfaces. They are state indication on an
 *     already-present property (WCAG 1.4.11 Non-text Contrast is about
 *     the state, not the interpolation), the universal floor reduces
 *     them, and demanding a per-component opt-out for each would put
 *     the rule in the way of the fix.
 *
 * Exit codes: 0 = clean, 1 = violations, 2 = bad input.
 */

import { readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
	collectSourceFiles,
	lineAt,
	stripComments,
	toRepoPath,
} from '../lib/files/source-scan.mjs';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../');
const SRC_ROOT = join(REPO_ROOT, 'src');
/** The one stylesheet that ships to the browser document. */
export const SHIPPED_STYLESHEET = 'src/styles.css';

/** The contract components read their preference from. */
export const PREFERENCE_CONTRACT = 'src/editorial/reduced-motion';

/**
 * The contract constant that publishes the PROP NAME a component may
 * use to receive the preference decision from its parent. Reading the
 * hook is always allowed; a child component that is handed the answer
 * instead has to spell it the way the contract says, or the gate
 * cannot tell "receives the decision" from "has an unrelated prop".
 */
export const PREFERENCE_PROP_CONSTANT = 'REDUCED_MOTION_PROP';

/** What the contract module's `*_MOTION` constants are for. */
const HOOK_CONSTANT_SUFFIX = '_MOTION';

/** The media query both layers are written against. */
export const REDUCED_MOTION_MEDIA = 'prefers-reduced-motion: reduce';

/** Declarations the universal reduced-motion floor must contain. */
export const FLOOR_DECLARATIONS = ['animation-duration', 'transition-duration', 'scroll-behavior'];

/** Path fragments that are generated or framework-owned. */
const SKIP_SEGMENTS = ['routeTree.gen.ts'];

/**
 * Path prefixes exempt from the scan. `src/vendor/` holds vendored
 * third-party code (Issue #933 — github-readme-stats-fast) whose
 * output is an SVG image document, not a page surface: its internal
 * animation declarations are upstream-owned and outside the site's
 * reduced-motion contract, which governs `src/**` UI surfaces.
 */
const SKIP_PREFIXES = ['src/vendor/'];

/** File suffixes exempt from the scan (see the scope note above). */
const EXEMPT_SUFFIXES = [
	'.test.ts',
	'.test.tsx',
	'.spec.ts',
	'.spec.tsx',
	'.stories.ts',
	'.stories.tsx',
];

/**
 * The source pattern that means "this component creates motion".
 *
 * Both the longhand (`animationName:`, `animationDuration:`, …) and
 * the `animation:` shorthand, because Panda accepts either in the
 * object literal it extracts classes from, and a gate that only
 * recognised the longhand would pass a surface that animates through
 * the shorthand. `transition` is deliberately absent (see the scope
 * note in the module docstring).
 */
export const MOTION_DECLARATION =
	/\banimation\s*:|\banimation(?:Name|Duration|TimingFunction|FillMode|Delay|IterationCount)\s*:/g;

/**
 * A top-level declaration opens a region. Region scope is what stops
 * "component A in this file is protected, therefore component B in the
 * same file is protected" — the file is a container, not a protection
 * boundary.
 */
const REGION_BOUNDARY =
	/^(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function|const|let|var|class)\s+([A-Za-z0-9_$]+)/gm;

/** The source pattern that means "smooth scrolling nobody opted into". */
export const SMOOTH_SCROLL_DECLARATION = /\bscroll-?behavior\s*:\s*['"]?smooth\b/gi;

/** The source pattern that means "moving content that starts by itself". */
export const AUTOPLAY_MEDIA = /<(?:video|audio)\b[^>]*\bauto(?:Play|play)\b/gs;

/** WCAG criteria quoted by the human-evaluation half of the report. */
export const WCAG_MAPPING = [
	{
		sc: '2.2.2 Pause, Stop, Hide',
		level: 'A',
		claim: 'no moving content starts automatically and runs longer than five seconds',
		checkedBy:
			'machine (scripts/check-reduced/motion.mjs `no-autoplay-motion-media`) + capture (both renders are static)',
	},
	{
		sc: '1.4.13 Content on Hover or Focus',
		level: 'AA',
		claim:
			'the state a visitor triggers (hover / focus / pressed) is conveyed by something other than movement',
		checkedBy:
			'machine (reduced-motion fixture renders identically in both modes) + human (focus order and visible ring)',
	},
	{
		sc: '4.1.2 Name, Role, Value',
		level: 'A',
		claim:
			'the counter value is carried by an accessible name, so removing the animation removes no information',
		checkedBy: 'machine (vitest asserts the label in both modes) + human (screen-reader pass)',
	},
	{
		sc: '2.3.3 Animation from Interactions',
		level: 'AAA',
		claim: 'motion triggered by interaction can be turned off',
		checkedBy:
			'machine (preference contract + universal floor); noted as AAA so the A/AA claim is not inflated',
	},
];

/** Whether a repo-relative path is scanned at all. */
export function isScanned(scanPath) {
	if (!scanPath.startsWith('src/')) return false;
	if (SKIP_PREFIXES.some((prefix) => scanPath.startsWith(prefix))) return false;
	if (SKIP_SEGMENTS.some((segment) => scanPath.endsWith(segment))) return false;
	if (EXEMPT_SUFFIXES.some((suffix) => scanPath.endsWith(suffix))) return false;
	return true;
}

/**
 * Extract every `@media (prefers-reduced-motion: reduce) { … }` block
 * from a stylesheet, with the 1-based line each block starts on.
 *
 * Brace matching rather than a regex body capture: these blocks nest
 * (`[data-motion] img { … }` inside the media block), and a non-greedy
 * capture would stop at the inner `}`.
 */
export function parseReducedMotionBlocks(css, scanPath = SHIPPED_STYLESHEET) {
	const blocks = [];
	const pattern = new RegExp(`@media[^{]*${REDUCED_MOTION_MEDIA}[^{]*\\{`, 'g');
	let match = pattern.exec(css);
	while (match !== null) {
		const bodyStart = match.index + match[0].length;
		let depth = 1;
		let i = bodyStart;
		while (i < css.length && depth > 0) {
			if (css[i] === '{') depth += 1;
			else if (css[i] === '}') depth -= 1;
			i += 1;
		}
		blocks.push({
			file: scanPath,
			startLine: lineAt(css, match.index),
			body: css.slice(bodyStart, i - 1),
		});
		match = pattern.exec(css);
	}
	return blocks;
}

/** The `data-motion="…"` hook names declared inside a CSS body. */
export function motionHooksIn(body) {
	const hooks = new Set();
	const pattern = /data-motion\s*=\s*["']([^"']+)["']/g;
	let match = pattern.exec(body);
	while (match !== null) {
		hooks.add(match[1]);
		match = pattern.exec(body);
	}
	return hooks;
}

/** CSS property names present in a body, lowercased. */
export function declarationsIn(body) {
	const declarations = new Set();
	const pattern = /([a-z-]+)\s*:/g;
	let match = pattern.exec(body);
	while (match !== null) {
		declarations.add(match[1].toLowerCase());
		match = pattern.exec(body);
	}
	return declarations;
}

/** Whether a reduced-motion block applies to every element (the floor). */
export function isUniversalBlock(body) {
	return /(^|[}\s])(?:\*|:where\(\s*\*)/.test(body);
}

/**
 * The stylesheet-side evidence: which `data-motion` hooks have a
 * reduced-motion selector, and whether the universal floor exists.
 */
export function readStylesheetContract(scanPath = SHIPPED_STYLESHEET) {
	const css = readFileSync(join(REPO_ROOT, scanPath), 'utf8');
	const blocks = parseReducedMotionBlocks(css, scanPath);
	const optedOutHooks = new Map();
	const floorDeclarations = new Set();
	let hasUniversalBlockSeen = false;
	for (const block of blocks) {
		for (const hook of motionHooksIn(block.body)) {
			if (!optedOutHooks.has(hook)) optedOutHooks.set(hook, block.startLine);
		}
		if (!isUniversalBlock(block.body)) continue;
		hasUniversalBlockSeen = true;
		for (const declaration of declarationsIn(block.body)) floorDeclarations.add(declaration);
	}
	return {
		file: scanPath,
		blockCount: blocks.length,
		optedOutHooks,
		floor: {
			hasUniversalBlock: hasUniversalBlockSeen,
			declarations: [...floorDeclarations],
			missing: FLOOR_DECLARATIONS.filter((name) => !floorDeclarations.has(name)),
		},
	};
}

/**
 * Every `*_MOTION` constant the contract module publishes, with the
 * hook name it carries, so the gate knows the names the shipped
 * components use instead of hard-coding a second copy of them.
 *
 * The `_MOTION` suffix is the contract's naming convention for a hook:
 * `MOTION_HOOK_ATTRIBUTE` (the attribute name), `REDUCED_MOTION_QUERY`
 * and `REDUCED_MOTION_PROP` are published by the same module and are
 * deliberately not hook names.
 */
export function readContractConstants(contractPath = `${PREFERENCE_CONTRACT}.ts`) {
	const source = readFileSync(join(REPO_ROOT, contractPath), 'utf8');
	const constants = [];
	const pattern = /export const ([A-Z0-9_]+)\s*=\s*'([^']*)';/g;
	let match = pattern.exec(source);
	while (match !== null) {
		if (match[1].endsWith(HOOK_CONSTANT_SUFFIX)) {
			constants.push({ constant: match[1], name: match[2] });
		}
		match = pattern.exec(source);
	}
	return constants;
}

/** The prop name the contract publishes for receiving the decision. */
export function readPreferencePropName(contractPath = `${PREFERENCE_CONTRACT}.ts`) {
	const source = readFileSync(join(REPO_ROOT, contractPath), 'utf8');
	const pattern = new RegExp(`export const ${PREFERENCE_PROP_CONSTANT}\\s*=\\s*'([^']*)';`);
	const match = pattern.exec(source);
	if (!match) {
		throw new Error(
			`${contractPath} must publish ${PREFERENCE_PROP_CONSTANT}; the gate cannot verify a preference decision it has no name for`,
		);
	}
	return match[1];
}

/**
 * Split a source file into the regions a protection claim is allowed
 * to cover: one per top-level declaration, plus the module scope in
 * front of the first one.
 *
 * This is the fix for the "one protected component launders the next
 * one" hole: pairing is decided inside a region, so a component that
 * declares no `data-motion` and reads no preference is reported even
 * when a sibling in the same file does both.
 */
export function motionRegions(code) {
	const boundaries = [];
	REGION_BOUNDARY.lastIndex = 0;
	let match = REGION_BOUNDARY.exec(code);
	while (match !== null) {
		boundaries.push({ name: match[1], start: match.index });
		match = REGION_BOUNDARY.exec(code);
	}
	const regions = [];
	const push = (name, start, end) => {
		if (end > start) regions.push({ name, start, end, text: code.slice(start, end) });
	};
	push('<module>', 0, boundaries[0]?.start ?? code.length);
	for (const [index, boundary] of boundaries.entries()) {
		push(boundary.name, boundary.start, boundaries[index + 1]?.start ?? code.length);
	}
	return regions;
}

/**
 * Whether a region reads the shared preference contract. Comments are
 * stripped first: prose that NAMES the contract is documentation, and
 * a rule that let a comment satisfy it would stay green on a component
 * that imports nothing.
 *
 * A CALL is required. Importing the module — which a component does
 * anyway to get its `data-motion` constant — is not a read: without a
 * call the component has no idea what the visitor asked for, and
 * would animate identically in both modes while still importing
 * something from `src/editorial/reduced-motion.ts`.
 */
export function readsPreferenceContract(scanPath, code) {
	if (
		scanPath === PREFERENCE_CONTRACT ||
		scanPath.startsWith(`${PREFERENCE_CONTRACT}.`) ||
		scanPath.startsWith(`${PREFERENCE_CONTRACT}/`)
	) {
		return true;
	}
	const source = stripComments(code);
	return (
		/\busePrefersReducedMotion\s*\(/.test(source) ||
		/\bprefersReducedMotion\s*\(/.test(source) ||
		/\bresolveReducedMotion\s*\(/.test(source) ||
		/\bmatchMedia\s*\(/.test(source)
	);
}

/**
 * Whether a region RECEIVES the decision under the contract's
 * published prop name, in a place where the decision actually CHANGES
 * what is emitted.
 *
 * Destructuring the prop is not enough. `function Broken({ reducedMotion })
 * { return <div style={{ animationName: 'spin' }} /> }` names the
 * contract prop and then animates identically in both preference
 * modes, which is exactly the surface this gate exists to refuse — so
 * the name has to appear in a conditional (`reducedMotion ? …`,
 * `!reducedMotion && …`, `reducedMotion || …`). A component that hands
 * the decision further down (`<Child reducedMotion={…} />`) still
 * passes: the attribute is itself a conditional use.
 */
export function declaresPreferenceProp(code, propName) {
	const source = stripComments(code);
	const name = `\\b${propName}\\b`;
	return new RegExp(
		`${name}\\s*(?:\\?|&&|\\|\\|)|(?:\\?|&&|\\|\\|)\\s*!?\\s*${name}|=\\s*\\{[^}]*${name}`,
	).test(source);
}

/**
 * Self-contained stylesheet opt-out (Issue #1359): a module that emits
 * a WHOLE SVG document carries its own `<style>` — there is no shared
 * stylesheet for a `data-motion` selector to live in and no DOM for a
 * render-time preference read (the bytes are served to `<img>`
 * consumers). The opt-out is the `@media (prefers-reduced-motion:
 * reduce)` block inside that emitted CSS, and this rule proves three
 * things about it, all inside the SAME region that declares the
 * animations:
 *
 *   1. a reduced-motion media block exists;
 *   2. that block disables animation (`animation: none`);
 *   3. every class selector that carries an `animation` declaration
 *      is named inside the block — an opt-out that misses a class is
 *      a dead opt-out, same as a missing stylesheet selector.
 *
 * The resting-state half of the contract (base = final state, so a
 * CSS-less or killed-animation render still shows the complete
 * document) is the emitter's own obligation — visual doc §27.4 — and
 * is pinned by the surface's unit tests, not by this text rule. Note
 * the known engine limitation recorded in
 * `docs/verification/github-profile/v22-motion/README.md`: Chromium
 * does not propagate `prefers-reduced-motion` into `<img>`-embedded
 * SVG documents, so the media block is correct markup that some
 * engines honour and others cannot see; the base=final-state rule is
 * what keeps the surface honest there.
 */
export function selfContainedStylesheetOptOut(regionText) {
	// stripComments removes JS comments; CSS `/* */` comments inside the
	// emitted stylesheet survive it and must go too — a commented-out
	// `@media` block is not an opt-out (Issue #1370 review).
	const source = stripComments(regionText).replace(/\/\*[\s\S]*?\*\//g, '');
	// 1. Find @media blocks that GUARANTEE the kill under reduce.
	//    Conditions AND together, so a reduce block only qualifies
	//    when (a) its own prelude is purely the reduce feature
	//    (`no-preference`, `min-width`, … disqualify it) and
	//    (b) every enclosing condition also holds under reduce —
	//    i.e. is `all` or itself a pure reduce block
	//    (`@media (no-preference) { @media (reduce) {…} }` never
	//    applies for reduce users; Issue #1370 review).
	const isAlwaysAll = (p) => /^\s*all\s*$/i.test(p.trim());
	const isPureReducePrelude = (prelude) => {
		const groups = prelude.match(/\([^)]*\)/g) ?? [];
		if (groups.length === 0) return false;
		const everyGroupReduce = groups.every((g) =>
			/^\(\s*prefers-reduced-motion\s*(?::\s*reduce)?\s*\)$/i.test(g),
		);
		if (!everyGroupReduce) return false;
		const bare = prelude
			.replace(/\([^)]*\)/g, '')
			.replace(/[\s,]/g, '')
			.toLowerCase();
		return bare === '' || bare === 'all' || bare === 'alland' || bare === 'andall';
	};
	const reduceRanges = [];
	// stack of enclosing conditional blocks: { end, transparent } —
	// transparent means "holds whenever prefers-reduced-motion:reduce
	// holds". `@supports` ancestors are never transparent (their
	// condition is unrelated to the motion preference).
	const stack = [];
	// Every conditional block range, flagged by whether its OWN
	// condition holds under reduce. Content inside a non-transparent
	// block nested within a reduce range is NOT guaranteed to apply
	// for reduce users, so it must not certify the opt-out either
	// (`@media (reduce) { @media (no-preference) { .a{animation:none} } }`
	// never kills the animation — Issue #1368 review).
	const opaqueRanges = [];
	const conditionalRe = /@(media|supports)\s*([^{]+)\{/g;
	let mediaMatch = conditionalRe.exec(source);
	while (mediaMatch !== null) {
		while (stack.length > 0 && mediaMatch.index >= stack[stack.length - 1].end) {
			stack.pop();
		}
		const kind = mediaMatch[1];
		const prelude = mediaMatch[2];
		const pureReduce = kind === 'media' && isPureReducePrelude(prelude);
		const transparent = kind === 'media' && (isAlwaysAll(prelude) || pureReduce);
		const blockStart = conditionalRe.lastIndex;
		let depth = 1;
		let i = blockStart;
		while (i < source.length && depth > 0) {
			if (source[i] === '{') depth += 1;
			else if (source[i] === '}') depth -= 1;
			i += 1;
		}
		const ancestorsTransparent = stack.every((f) => f.transparent);
		if (pureReduce && ancestorsTransparent) reduceRanges.push([blockStart, i]);
		if (!transparent) opaqueRanges.push([blockStart, i]);
		stack.push({ end: i, transparent });
		// continue scanning from just inside this block so a nested
		// conditional rule is still examined (nested conditional group
		// rules are valid CSS — Issue #1370 review)
		conditionalRe.lastIndex = blockStart;
		mediaMatch = conditionalRe.exec(source);
	}
	if (reduceRanges.length === 0) return false;
	// A position is inside the guaranteed kill zone only when it sits in
	// a qualifying reduce range AND outside every non-transparent
	// conditional block (conditions AND together at every level).
	const inOpaqueBlock = (idx) => opaqueRanges.some(([a, b]) => idx >= a && idx < b);
	const inKillZone = (idx) =>
		reduceRanges.some(([a, b]) => idx >= a && idx < b) && !inOpaqueBlock(idx);
	// Kill text = reduce-range content with opaque nested blocks cut
	// out, so a `animation: none` that cannot apply under reduce is
	// never counted.
	const killText = reduceRanges
		.map(([a, b]) => {
			const cuts = opaqueRanges
				.map(([x, y]) => [Math.max(x, a), Math.min(y, b)])
				.filter(([x, y]) => x < y)
				.sort((p, q) => p[0] - q[0]);
			let out = '';
			let pos = a;
			for (const [x, y] of cuts) {
				if (x > pos) out += source.slice(pos, x);
				pos = Math.max(pos, y);
			}
			if (pos < b) out += source.slice(pos, b);
			return out;
		})
		.join('\n');
	if (!/\banimation\s*:\s*none\b/.test(killText)) return false;
	// 3. Every class carrying an `animation` declaration OUTSIDE the
	//    guaranteed kill zone needs its own `animation: none` rule
	//    inside it — a kill rule for a different class, a rule outside
	//    the media block, a rule hidden behind a non-reduce condition,
	//    or a prefix-colliding class name must not certify the opt-out
	//    (Issue #1370 / #1368).
	const animatedClasses = new Set();
	const classRule = /\.([A-Za-z_][\w-]*)\s*\{[^{}]*\banimation\s*:/g;
	let classMatch = classRule.exec(source);
	while (classMatch !== null) {
		if (!inKillZone(classMatch.index)) animatedClasses.add(classMatch[1]);
		classMatch = classRule.exec(source);
	}
	if (animatedClasses.size === 0) return false;
	// An `!important` animation declaration outside the kill zone beats
	// a plain `animation: none` kill rule (important declarations win
	// the cascade), so the opt-out only certifies when the kill rules
	// carry `!important` too — Issue #1368 review.
	const importantOutside = [
		...source.matchAll(/animation(?:-[a-z]+)?\s*:[^;{}]*!important/gi),
	].some((m) => !inKillZone(m.index));
	for (const name of animatedClasses) {
		const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
		const killRule = importantOutside
			? new RegExp(`\\.${escaped}(?![\\w-])[^{}]*\\{[^{}]*\\banimation\\s*:\\s*none\\s*!important`)
			: new RegExp(`\\.${escaped}(?![\\w-])[^{}]*\\{[^{}]*\\banimation\\s*:\\s*none`);
		if (!killRule.test(killText)) {
			return false;
		}
	}
	return true;
}

/** A violation record. `wcag` is quoted so the CLI line is self-contained. */
function violation(rule, file, line, snippet, message, wcag) {
	return { rule, file, line, snippet, message, wcag };
}

/** One human-readable line per violation. */
export function formatViolation(entry) {
	return `${entry.file}:${entry.line} [${entry.rule}] ${entry.message} — saw: ${entry.snippet} (WCAG ${entry.wcag})`;
}

/**
 * Pair ONE region's animation declarations with the protection found
 * beside them, and report what is missing.
 *
 * Region scope is the whole point: the pairing evidence a surface may
 * use is the hook, the preference read / prop and the stylesheet
 * selector written in the same top-level declaration. A sibling
 * component in the same file is not evidence — otherwise adding an
 * animation to an already-protected file would be enough to ship it
 * unguarded.
 */
export function analyzeRegion({ scanPath, code, region, constants, preferenceProp, stylesheet }) {
	const contractHookNames = new Set(constants.map((entry) => entry.name));
	const motionLines = matchLinesInRegion(code, region, MOTION_DECLARATION);
	if (motionLines.length === 0) return { surfaces: [], violations: [] };

	const hooks = motionHookAttributes(code, region, constants);
	const resolvedHooks = hooks.filter((entry) => entry.source !== 'dynamic');
	const selfOptOut = selfContainedStylesheetOptOut(region.text);
	const renderTimeOptOut =
		selfOptOut ||
		readsPreferenceContract(scanPath, region.text) ||
		declaresPreferenceProp(region.text, preferenceProp);
	const violations = [];

	if (resolvedHooks.length === 0 && !selfOptOut) {
		violations.push(
			violation(
				'motion-without-hook',
				scanPath,
				motionLines[0].line,
				motionLines[0].snippet,
				`the component ${region.name} animates but tags no element with data-motion="<name>" (the hook name comes from a *_MOTION constant in ${PREFERENCE_CONTRACT}.ts), so nothing can opt this surface out`,
				'1.4.13 Content on Hover or Focus (AA)',
			),
		);
	}
	if (!renderTimeOptOut) {
		violations.push(
			violation(
				'motion-without-preference-check',
				scanPath,
				motionLines[0].line,
				motionLines[0].snippet,
				`the component ${region.name} animates but never calls the preference contract, and does not branch on the contract's "${preferenceProp}" prop, so reduced motion still emits the animation declaration`,
				'1.4.13 Content on Hover or Focus (AA)',
			),
		);
	}

	for (const hook of hooks) {
		if (hook.source === 'dynamic') {
			violations.push(
				violation(
					'motion-without-contract-hook',
					scanPath,
					hook.line,
					`data-motion={${hook.expression}}`,
					`the hook value in ${region.name} cannot be resolved to a contract constant, so the gate cannot tell which reduced-motion selector has to name it; publish it as a *_MOTION constant in ${PREFERENCE_CONTRACT}.ts and reference that`,
					'1.4.13 Content on Hover or Focus (AA)',
				),
			);
			continue;
		}
		if (!contractHookNames.has(hook.name)) {
			violations.push(
				violation(
					'motion-without-contract-hook',
					scanPath,
					hook.line,
					`data-motion="${hook.name}"`,
					`"${hook.name}" is written as a literal, so the hook is not published by the contract (${PREFERENCE_CONTRACT}.ts); a hook the contract does not own cannot be paired with the stylesheet by name`,
					'1.4.13 Content on Hover or Focus (AA)',
				),
			);
		}
	}

	// A hook the stylesheet cannot reach is a dead opt-out: the
	// render-time branch would honour the preference, but motion applied
	// later by CSS (a hover rule, a re-render without the branch) would
	// still animate.
	for (const hook of resolvedHooks) {
		const line = stylesheet.optedOutHooks.get(hook.name);
		if (line) continue;
		violations.push(
			violation(
				'motion-without-stylesheet-opt-out',
				stylesheet.file,
				1,
				`data-motion="${hook.name}"`,
				`${scanPath}:${hook.line} (${region.name}) uses ${hook.constant ? `${hook.constant} ` : ''}("${hook.name}") but no selector inside @media (${REDUCED_MOTION_MEDIA}) names it, so the CSS layer would still animate that element`,
				'1.4.13 Content on Hover or Focus (AA)',
			),
		);
	}

	const styled = resolvedHooks
		.map((hook) => stylesheet.optedOutHooks.get(hook.name))
		.find((line) => line !== undefined);

	return {
		violations,
		surfaces: [
			{
				file: scanPath,
				region: region.name,
				kind: 'keyframe animation',
				declarationLines: motionLines.map((entry) => entry.line),
				renderTimeOptOut,
				selfContainedOptOut: selfOptOut,
				hooks: resolvedHooks.map((entry) => ({
					constant: entry.constant,
					name: entry.name,
					file: scanPath,
					line: entry.line,
				})),
				stylesheetOptOut: styled ? `${stylesheet.file}:${styled}` : null,
				wcag: '2.3.3 Animation from Interactions (AAA); 1.4.13 Content on Hover or Focus (AA)',
			},
		],
	};
}

/**
 * Everything the gate (and the capture artefact) need: the stylesheet
 * contract, the contract's hook constants, the per-file findings, and
 * the motion inventory.
 */
export function collectEvidence(directory = SRC_ROOT) {
	const stylesheet = readStylesheetContract();
	const constants = readContractConstants();
	const preferenceProp = readPreferencePropName();
	const files = collectSourceFiles(directory, (scanPath) => !isScanned(scanPath));
	const sources = new Map(
		files.map((file) => [toRepoPath(file), stripComments(readFileSync(file, 'utf8'))]),
	);

	const violations = [];
	if (!stylesheet.floor.hasUniversalBlock) {
		violations.push(
			violation(
				'global-motion-floor',
				SHIPPED_STYLESHEET,
				1,
				`@media (${REDUCED_MOTION_MEDIA})`,
				`no universal reduced-motion floor: one block must apply to every element (e.g. :where(*)) and declare ${FLOOR_DECLARATIONS.join(', ')}`,
				'2.2.2 Pause, Stop, Hide (A)',
			),
		);
	}
	for (const missing of stylesheet.floor.missing) {
		violations.push(
			violation(
				'global-motion-floor',
				SHIPPED_STYLESHEET,
				1,
				`@media (${REDUCED_MOTION_MEDIA})`,
				`the universal reduced-motion floor does not declare ${missing}`,
				'2.2.2 Pause, Stop, Hide (A)',
			),
		);
	}

	const surfaces = [];
	const _contractHookNames = new Set(constants.map((entry) => entry.name));
	for (const [scanPath, code] of sources) {
		const smoothLines = matchLines(code, SMOOTH_SCROLL_DECLARATION);
		const autoplayLines = matchLines(code, AUTOPLAY_MEDIA);

		for (const region of motionRegions(code)) {
			const analysis = analyzeRegion({
				scanPath,
				code,
				region,
				constants,
				preferenceProp,
				stylesheet,
			});
			violations.push(...analysis.violations);
			surfaces.push(...analysis.surfaces);
		}

		for (const entry of smoothLines) {
			violations.push(
				violation(
					'no-unconditional-smooth-scroll',
					scanPath,
					entry.line,
					entry.snippet,
					'smooth scrolling is motion the visitor did not ask for; this file must name its own reduced-motion counterpart (scroll-behavior: auto)',
					'2.3.3 Animation from Interactions (AAA)',
				),
			);
		}

		for (const entry of autoplayLines) {
			violations.push(
				violation(
					'no-autoplay-motion-media',
					scanPath,
					entry.line,
					entry.snippet,
					'autoplaying media is moving content that starts on its own and WCAG 2.2 SC 2.2.2 (A) requires a pause control; ship it paused behind a control',
					'2.2.2 Pause, Stop, Hide (A)',
				),
			);
		}
	}

	violations.sort(
		(a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.rule.localeCompare(b.rule),
	);
	return { stylesheet, constants, surfaces, violations, fileCount: files.length };
}

/** Every match of `pattern` in `code`, with its line and a snippet. */
export function matchLines(code, pattern) {
	const compiled = new RegExp(pattern.source, pattern.flags);
	const found = [];
	let match = compiled.exec(code);
	while (match !== null) {
		found.push({
			index: match.index,
			line: lineAt(code, match.index),
			snippet: code
				.slice(match.index, match.index + 60)
				.split('\n')[0]
				.trim(),
		});
		match = compiled.exec(code);
	}
	return found;
}

/** `matchLines` against one region, reported at its line in the file. */
export function matchLinesInRegion(code, region, pattern) {
	return matchLines(region.text, pattern).map((entry) => ({
		...entry,
		index: entry.index + region.start,
		line: lineAt(code, region.start + entry.index),
	}));
}

/**
 * Every `data-motion` attribute a region writes, resolved as far as
 * the contract allows.
 *
 *   { source: 'constant', name, constant }  `data-motion={COUNTER_ROLL_MOTION}`
 *   { source: 'literal',  name, constant: null }  `data-motion="counter-roll"`
 *   { source: 'dynamic',  name: null, constant: null, expression }
 *
 * The third shape is the one that used to slip through: an attribute
 * whose value the gate cannot resolve matches a naive "does this file
 * declare a hook?" test, so the surface was reported as paired while
 * no stylesheet selector was ever checked against it.
 */
export function motionHookAttributes(code, region, constants) {
	const known = new Map(constants.map((entry) => [entry.constant, entry.name]));
	const found = [];
	const pattern = /data-motion\s*=\s*(\{([^}]*)\}|"([^"]*)"|'([^']*)')/g;
	let match = pattern.exec(region.text);
	while (match !== null) {
		const expression = (match[2] ?? match[3] ?? match[4] ?? '').trim();
		const resolved = known.get(expression);
		found.push({
			file: undefined,
			index: region.start + match.index,
			line: lineAt(code, region.start + match.index),
			constant: resolved === undefined ? null : expression,
			name: resolved ?? match[3] ?? match[4] ?? null,
			source: resolved !== undefined ? 'constant' : match[2] ? 'dynamic' : 'literal',
			expression,
		});
		match = pattern.exec(region.text);
	}
	return found;
}

/**
 * Which contract hook constants a component file actually references,
 * with the line of each reference. Kept for callers that ask about a
 * whole file; the gate itself uses `motionHookAttributes` per region.
 */
export function hookUsage(scanPath, code, constants) {
	const region = { name: scanPath, start: 0, end: code.length, text: code };
	return motionHookAttributes(code, region, constants)
		.filter((entry) => entry.source === 'constant')
		.map((entry) => ({
			constant: entry.constant,
			name: entry.name,
			file: scanPath,
			line: entry.line,
		}));
}

/** Formatted violations across the whole `src/` tree (empty when clean). */
export function scanAllViolations() {
	return collectEvidence().violations.map(formatViolation);
}

/**
 * The gate output, including the motion inventory and the explicit
 * machine / human split. Shared with the capture script so the
 * artefact and CI print the same evidence from the same data.
 */
export function renderGateSummary() {
	const { stylesheet, surfaces, violations, fileCount } = collectEvidence();
	const lines = [`[a11y:reduced-motion:check] motion inventory (${fileCount} scanned src file(s))`];
	for (const surface of surfaces) {
		lines.push(
			`  ${surface.file}#${surface.region} — ${surface.kind} at line(s) ${surface.declarationLines.join(', ')}; ` +
				`hook=${surface.hooks[0]?.name ?? 'none'}; ` +
				`render-time opt-out=${surface.renderTimeOptOut ? 'yes' : 'no'}; ` +
				`self-contained opt-out=${surface.selfContainedOptOut ? 'yes' : 'no'}; ` +
				`stylesheet opt-out=${surface.stylesheetOptOut ?? 'missing'}`,
		);
	}
	lines.push(
		`  ${stylesheet.file} — ${stylesheet.blockCount} reduced-motion block(s); universal floor: ${
			stylesheet.floor.missing.length === 0
				? stylesheet.floor.declarations
						.filter((name) => FLOOR_DECLARATIONS.includes(name))
						.join(', ')
				: `MISSING ${stylesheet.floor.missing.join(', ')}`
		}`,
	);
	lines.push('');
	lines.push(
		'[a11y:reduced-motion:check] machine-checked: per-component opt-out pairing (hook + preference read + stylesheet selector), universal floor presence, no autoplaying media, no unnamed smooth scroll',
	);
	lines.push(
		'[a11y:reduced-motion:check] NOT machine-checked: whether the resting state is readable (human evaluation: screen reader, contrast, focus order)',
	);
	return { lines, violations, surfaces };
}

function usage() {
	process.stderr.write(
		'usage: scripts/check-reduced/motion.mjs [--quiet]\n' +
			'  --quiet  print only violations and the final summary\n',
	);
}

async function main() {
	const args = process.argv.slice(2);
	if (args.some((arg) => arg === '--help' || arg === '-h')) {
		usage();
		return 0;
	}
	if (args.some((arg) => arg !== '--quiet')) {
		usage();
		return 2;
	}
	const quiet = args.includes('--quiet');

	let srcStats;
	try {
		srcStats = statSync(SRC_ROOT);
	} catch {
		process.stderr.write(`missing src/ directory: ${SRC_ROOT}\n`);
		return 2;
	}
	if (!srcStats.isDirectory()) {
		process.stderr.write(`src/ is not a directory: ${SRC_ROOT}\n`);
		return 2;
	}

	const { lines, violations } = renderGateSummary();
	if (!quiet) process.stdout.write(`${lines.join('\n')}\n`);

	if (violations.length > 0) {
		process.stderr.write('\n[a11y:reduced-motion:check] reduced-motion contract violations:\n');
		for (const entry of violations) process.stderr.write(`- ${formatViolation(entry)}\n`);
		process.stderr.write(
			`\n[a11y:reduced-motion:check] FAILED: ${violations.length} violation(s) (Issue #403)\n`,
		);
		return 1;
	}

	process.stdout.write(
		'[a11y:reduced-motion:check] OK: every motion surface has a render-time opt-out and a stylesheet opt-out, the universal floor is present, and no autoplaying media ships\n',
	);
	return 0;
}

// Imported by the Issue #403 capture script; only the CLI invocation runs
// the gate.
const isEntryPoint = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntryPoint) {
	process.exitCode = await main();
}

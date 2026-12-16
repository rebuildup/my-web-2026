import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
	AUTOPLAY_MEDIA,
	FLOOR_DECLARATIONS,
	MOTION_DECLARATION,
	REDUCED_MOTION_MEDIA,
	SHIPPED_STYLESHEET,
	SMOOTH_SCROLL_DECLARATION,
	WCAG_MAPPING,
	analyzeRegion,
	collectEvidence,
	declarationsIn,
	declaresPreferenceProp,
	formatViolation,
	hookUsage,
	isScanned,
	isUniversalBlock,
	matchLines,
	motionHookAttributes,
	motionHooksIn,
	motionRegions,
	parseReducedMotionBlocks,
	readContractConstants,
	readPreferencePropName,
	readStylesheetContract,
	readsPreferenceContract,
	renderGateSummary,
	scanAllViolations,
	selfContainedStylesheetOptOut,
} from './motion.mjs';

/**
 * check-reduced-motion — unit tests (Issue #403).
 *
 * Two halves:
 *
 *   - The pure helpers, so each rule's detection is pinned by a fixture
 *     that states the failure it is supposed to catch. A rule nobody
 *     can trigger in a test is a rule that silently stops matching
 *     after a refactor.
 *   - The shipped tree, asserted against the same evidence the gate
 *     prints. That half is what makes the gate's green run mean
 *     something beyond "the detector still detects".
 */

test('parseReducedMotionBlocks finds the shipped blocks and keeps their line numbers', () => {
	const css = readFileSync(new URL(`../../${SHIPPED_STYLESHEET}`, import.meta.url), 'utf8');
	const blocks = parseReducedMotionBlocks(css);
	// The shape, not the count: a new motion surface adds a component block
	// (Issue #316 added the current-projects marker, Issue #274 the companion
	// character's greeting) without anyone having to bump a number. What has
	// to stay true is one universal floor plus one named block per opt-out.
	assert.ok(blocks.length >= 2, 'the floor and at least one component opt-out');
	assert.equal(
		blocks.filter((block) => isUniversalBlock(block.body)).length,
		1,
		'exactly one block applies to every element',
	);
	for (const block of blocks) {
		assert.ok(block.startLine > 0);
		assert.equal(css.split('\n')[block.startLine - 1].includes(REDUCED_MOTION_MEDIA), true);
	}
	for (const block of blocks) {
		if (isUniversalBlock(block.body)) continue;
		assert.ok(
			motionHooksIn(block.body).size > 0,
			`${SHIPPED_STYLESHEET}:${block.startLine} names no data-motion hook`,
		);
	}
	// The component scopes are named as well as shaped, so a swap (one
	// surface replaced by another, shape unchanged) still fails. The
	// inventory states WHICH opt-outs exist; adding a surface means adding
	// its hook here, which is a claim about the page, not a number to bump.
	const scoped = blocks.flatMap((block) => [...motionHooksIn(block.body)]).sort();
	assert.deepEqual(scoped, [
		'ad-pulse',
		'ad-reveal',
		'button-pop',
		'counter-draw',
		'counter-live',
		'current-location-change',
		'engagement-step',
		'home-hero',
		'home-hero-flow',
		'home-reveal',
		'home-work-sweep',
		'melting-face',
		'pet-reaction',
	]);
});

test('parseReducedMotionBlocks matches nested braces rather than stopping at the inner one', () => {
	const css = [
		'@media (prefers-reduced-motion: reduce) {',
		'\t:where([data-motion="demo"]) img {',
		'\t\tanimation: none !important;',
		'\t}',
		'}',
		'/* after */',
	].join('\n');
	const blocks = parseReducedMotionBlocks(css);
	assert.equal(blocks.length, 1);
	assert.match(blocks[0].body, /animation: none/);
	assert.match(blocks[0].body, /}/);
});

test('isUniversalBlock separates the floor from a component-scoped opt-out', () => {
	assert.equal(
		isUniversalBlock('\n\t:where(*, *::before) { animation-duration: 0.01ms !important; }'),
		true,
	);
	assert.equal(
		isUniversalBlock('\n\t:where([data-motion="counter-draw"]) path { animation: none; }'),
		false,
	);
});

test('declarationsIn reads property names only', () => {
	const declarations = declarationsIn(
		'  transition-duration: 0.01ms !important;\n  scroll-behavior: auto;',
	);
	assert.equal(declarations.has('transition-duration'), true);
	assert.equal(declarations.has('scroll-behavior'), true);
	assert.equal(declarations.has('important'), false);
});

test('motionHooksIn reads the hook names the stylesheet can reach', () => {
	assert.deepEqual(
		[...motionHooksIn(':where([data-motion="counter-draw"]) path { animation: none; }')],
		['counter-draw'],
	);
	assert.deepEqual([...motionHooksIn(':where(*, *::before) { animation-duration: 0.01ms; }')], []);
});

test('the shipped stylesheet declares the universal reduced-motion floor', () => {
	const contract = readStylesheetContract();
	assert.equal(contract.floor.hasUniversalBlock, true);
	assert.deepEqual(contract.floor.missing, []);
	assert.equal(contract.optedOutHooks.has('counter-draw'), true);
	for (const declaration of FLOOR_DECLARATIONS) {
		assert.equal(contract.floor.declarations.includes(declaration), true);
	}
});

test('readContractConstants resolves the hook constant to its hook name', () => {
	const constants = readContractConstants();
	const counter = constants.find((entry) => entry.constant === 'COUNTER_DRAW_MOTION');
	assert.deepEqual(counter, { constant: 'COUNTER_DRAW_MOTION', name: 'counter-draw' });
	// Only `*_MOTION` constants are hook names. The contract also
	// publishes the attribute, the media query and the prop name, and
	// treating those as hooks would put the strings "data-motion" and
	// "(prefers-reduced-motion: reduce)" into the stylesheet pairing.
	for (const published of [
		'MOTION_HOOK_ATTRIBUTE',
		'REDUCED_MOTION_QUERY',
		'REDUCED_MOTION_PROP',
	]) {
		assert.equal(
			constants.some((entry) => entry.constant === published),
			false,
			`${published} is not a hook name`,
		);
	}
});

test('readPreferencePropName publishes the prop a child receives the decision under', () => {
	// `CounterTile` reads the hook and hands the answer to the digit
	// strip; if the contract stopped publishing this name the gate
	// would report the shipped surface as unguarded, which is the
	// behaviour we want (fail closed rather than silently trust a
	// prop called anything else).
	assert.equal(readPreferencePropName(), 'reducedMotion');
	const tile = readFileSync(new URL('../../src/home/access/tiles.tsx', import.meta.url), 'utf8');
	assert.match(tile, /function DigitStrip\(\{[\s\S]*?reducedMotion[,}]/);
});

test('isScanned exempts tests, stories and generated files, and keeps implementation files', () => {
	assert.equal(isScanned('src/home/access/tiles.tsx'), true);
	assert.equal(isScanned('src/home/access/tiles.test.tsx'), false);
	assert.equal(isScanned('src/home/access/tiles.stories.tsx'), false);
	assert.equal(isScanned('src/routeTree.gen.ts'), false);
	assert.equal(isScanned('scripts/check-reduced/motion.mjs'), false);
});

test('readsPreferenceContract requires a CALL, not an import of the module', () => {
	assert.equal(
		readsPreferenceContract(
			'src/home/access/tiles.tsx',
			"import { usePrefersReducedMotion } from '../../editorial/reduced-motion';\nexport const A = () => null;",
		),
		false,
		'an import is not a read: the component still has no answer to give',
	);
	assert.equal(
		readsPreferenceContract(
			'src/home/access/tiles.tsx',
			"import { usePrefersReducedMotion } from '../../editorial/reduced-motion';\nexport const A = () => usePrefersReducedMotion();",
		),
		true,
	);
	assert.equal(
		readsPreferenceContract(
			'src/editorial/reduced-motion.ts',
			'export const REDUCED_MOTION_QUERY = 1;',
		),
		true,
	);
	assert.equal(
		readsPreferenceContract(
			'src/home/hero.tsx',
			'// prefers-reduced-motion is mentioned in prose only',
		),
		false,
	);
});

test('declaresPreferenceProp recognises the contract prop name only', () => {
	assert.equal(declaresPreferenceProp('function S({ quiet }) {}', 'reducedMotion'), false);
});

test('declaresPreferenceProp needs a BRANCH, not just the name', () => {
	// The follow-up finding: destructuring the prop and then animating
	// regardless is the exact surface the rule exists to refuse.
	assert.equal(
		declaresPreferenceProp(
			'function Broken({ reducedMotion }) { return <div />; }',
			'reducedMotion',
		),
		false,
	);
	assert.equal(
		declaresPreferenceProp(
			'function S({ reducedMotion }) { return <div style={{ ...(reducedMotion ? {} : { animationName: "x" }) }} />; }',
			'reducedMotion',
		),
		true,
	);
	// Handing the decision to a child is itself a conditional use.
	assert.equal(
		declaresPreferenceProp(
			'function S({ reducedMotion }) { return <Child reducedMotion={reducedMotion} />; }',
			'reducedMotion',
		),
		true,
	);
	// The shipped digit strip branches on it.
	assert.equal(
		declaresPreferenceProp(
			readFileSync(new URL('../../src/home/access/tiles.tsx', import.meta.url), 'utf8').split(
				'function DigitStrip',
			)[1] ?? '',
			'reducedMotion',
		),
		true,
	);
});

test('motionRegions gives each top-level declaration its own region', () => {
	const code = [
		"import { css } from '../../styled-system/css';",
		"const moduleLevel = css({ animationName: 'background' });",
		'const SLOTS = 7;',
		'export function A() {',
		"\treturn <div className={css({ animationName: 'a' })} />;",
		'}',
		'export function B() {',
		"\treturn <div className={css({ animationName: 'b' })} />;",
		'}',
	].join('\n');
	assert.deepEqual(
		motionRegions(code).map((region) => region.name),
		['<module>', 'moduleLevel', 'SLOTS', 'A', 'B'],
	);
	// The point of the split: B's animation cannot claim A's hook, and a
	// module-level animation is scoped to the module scope itself.
	const regions = motionRegions(code);
	assert.match(regions[1].text, /animationName: 'background'/);
	assert.doesNotMatch(regions[4].text, /animationName: 'background'/);
});

test('matchLines reports the line the developer will look at', () => {
	const code = ['const a = 1;', 'const b = {', "\tanimationName: 'roll',", '};'].join('\n');
	const found = matchLines(code, MOTION_DECLARATION);
	assert.equal(found.length, 1);
	assert.equal(found[0].line, 3);
});

test('MOTION_DECLARATION matches every animation longhand, the shorthand, not a transition', () => {
	assert.equal(matchLines("\tanimationDuration: '320ms',", MOTION_DECLARATION).length, 1);
	// Panda accepts the shorthand in the same object literal, so a gate
	// that only knew the longhands would pass a surface that animates.
	assert.equal(matchLines("\tanimation: 'spin 1s linear infinite',", MOTION_DECLARATION).length, 1);
	assert.equal(matchLines("\ttransition: 'color 120ms ease',", MOTION_DECLARATION).length, 0);
	assert.equal(matchLines("\tanimations: 'spin',", MOTION_DECLARATION).length, 0);
	assert.equal(matchLines("\tscrollBehavior: 'smooth',", SMOOTH_SCROLL_DECLARATION).length, 1);
	assert.equal(matchLines('<video autoPlay src="/a.mp4" />', AUTOPLAY_MEDIA).length, 1);
	assert.equal(matchLines('<video src="/a.mp4" controls />', AUTOPLAY_MEDIA).length, 0);
});

test('motionHookAttributes resolves a contract constant, a literal and a computed value', () => {
	const constants = readContractConstants();
	const code = [
		'export function A() {',
		'\treturn <div data-motion={COUNTER_DRAW_MOTION} />;',
		'}',
		'export function B() {',
		'\treturn <div data-motion="spinner" />;',
		'}',
		'export function C({ name }) {',
		'\treturn <div data-motion={name} />;',
		'}',
	].join('\n');
	const hooks = motionRegions(code)
		.flatMap((region) => motionHookAttributes(code, region, constants))
		.map((hook) => [hook.source, hook.name]);
	assert.deepEqual(hooks, [
		['constant', 'counter-draw'],
		['literal', 'spinner'],
		['dynamic', null],
	]);
});

test('hookUsage resolves a data-motion reference to the hook name', () => {
	const constants = readContractConstants();
	const code = ['<div', '\tdata-motion={COUNTER_DRAW_MOTION}', '\tclassName={css({})}'].join('\n');
	const usages = hookUsage('src/home/access/tiles.tsx', code, constants);
	assert.equal(usages.length, 1);
	assert.equal(usages[0].name, 'counter-draw');
	assert.equal(usages[0].line, 2);
});

test('formatViolation keeps the WCAG reference on the same line as the finding', () => {
	const line = formatViolation({
		rule: 'no-autoplay-motion-media',
		file: 'src/home/x.tsx',
		line: 12,
		snippet: '<video autoPlay',
		message: 'no',
		wcag: '2.2.2 Pause, Stop, Hide (A)',
	});
	assert.match(line, /^src\/home\/x\.tsx:12 \[no-autoplay-motion-media\]/);
	assert.match(line, /\(WCAG 2\.2\.2 Pause, Stop, Hide \(A\)\)$/);
});

test('the shipped tree satisfies the reduced-motion contract', () => {
	assert.deepEqual(scanAllViolations(), []);
});

test('the shipped motion surface is paired in both layers', () => {
	const { surfaces } = collectEvidence();
	const counterSurfaces = surfaces.filter(
		(surface) => surface.file === 'src/home/access/tiles.tsx',
	);
	const counter = counterSurfaces.find((surface) =>
		surface.hooks.some((hook) => hook.name === 'counter-draw'),
	);
	assert.ok(counter, 'the counter digit construction must be reported in the inventory');
	assert.equal(counter.kind, 'keyframe animation');
	// The pairing is per component, and the digit strip is the
	// component that emits the declarations.
	assert.equal(counter.region, 'DigitStrip');
	assert.equal(counter.hooks[0].name, 'counter-draw');
	assert.equal(counter.renderTimeOptOut, true);
	assert.match(counter.stylesheetOptOut, new RegExp(`^${SHIPPED_STYLESHEET}:\\d+$`));
	const liveDot = counterSurfaces.find((surface) =>
		surface.hooks.some((hook) => hook.name === 'counter-live'),
	);
	assert.ok(liveDot, 'the counter live dot must be reported in the inventory');
	assert.equal(liveDot.region, 'LiveDot');
	assert.equal(liveDot.renderTimeOptOut, true);
	assert.match(liveDot.stylesheetOptOut, new RegExp(`^${SHIPPED_STYLESHEET}:\\d+$`));
});

/** Rules the gate reports for a fixture file. */
function rulesFor(code, overrides = {}) {
	const constants = overrides.constants ?? readContractConstants();
	const preferenceProp = overrides.preferenceProp ?? readPreferencePropName();
	const stylesheet = overrides.stylesheet ?? {
		file: SHIPPED_STYLESHEET,
		optedOutHooks: new Map([['counter-draw', 271]]),
	};
	const rules = [];
	for (const region of motionRegions(code)) {
		const analysis = analyzeRegion({
			scanPath: 'src/home/fixture.tsx',
			code,
			region,
			constants,
			preferenceProp,
			stylesheet,
		});
		rules.push(...analysis.violations.map((entry) => entry.rule));
	}
	return rules;
}

test('a fully paired component is clean, including the animation shorthand', () => {
	const rules = rulesFor(
		[
			"import { usePrefersReducedMotion } from '../../editorial/reduced-motion';",
			'export function Good() {',
			'\tconst reduced = usePrefersReducedMotion();',
			'\treturn <div data-motion={COUNTER_DRAW_MOTION} className={css({',
			"\t\tanimation: reduced ? 'none' : 'spin 1s linear infinite',",
			'\t})} />;',
			'}',
		].join('\n'),
	);
	assert.deepEqual(rules, []);
});

test('a component that animates without a hook is a violation', () => {
	// The detector half of the contract, asserted on a fixture rather
	// than on the shipped tree (which is clean): an `animationName` in a
	// component with no `data-motion` and no contract read must fail both
	// pairing rules, or a future animation ships unguarded.
	const rules = rulesFor(
		[
			"import { css } from '../../styled-system/css';",
			'export const Bar = () => <div className={css({',
			"\tanimationName: 'spin',",
			"'})}} />;",
		].join('\n'),
	);
	assert.deepEqual(rules, ['motion-without-hook', 'motion-without-preference-check']);
});

test('importing the contract without reading the preference is a violation', () => {
	// The `data-motion` constant comes from the same module the hook
	// comes from, so an import satisfies a file-level "reads the
	// contract" test while the component animates identically in both
	// preference modes.
	const rules = rulesFor(
		[
			"import { COUNTER_DRAW_MOTION } from '../../editorial/reduced-motion';",
			'export const Bar = () => <div data-motion={COUNTER_DRAW_MOTION} className={css({',
			"\tanimationName: 'spin',",
			"'})}} />;",
		].join('\n'),
	);
	assert.deepEqual(rules, ['motion-without-preference-check']);
});

test('a protected sibling component does not launder an unguarded one', () => {
	const rules = rulesFor(
		[
			"import { usePrefersReducedMotion } from '../../editorial/reduced-motion';",
			'export function Protected() {',
			'\tconst reduced = usePrefersReducedMotion();',
			'\treturn <div data-motion={COUNTER_DRAW_MOTION} className={css({',
			"\t\tanimationName: 'ok',",
			'\t})} />;',
			'}',
			'export function Unprotected() {',
			'\treturn <div className={css({',
			"\t\tanimationName: 'spin',",
			'\t})} />;',
			'}',
		].join('\n'),
	);
	assert.deepEqual(rules, ['motion-without-hook', 'motion-without-preference-check']);
});

test('a data-motion value the contract cannot resolve is a violation', () => {
	const literal = rulesFor(
		[
			'export function Spinner({ reducedMotion }) {',
			'\treturn <div data-motion="spinner" className={css({',
			"\t\t...(reducedMotion ? {} : { animationName: 'spin' }),",
			'\t})} />;',
			'}',
		].join('\n'),
	);
	assert.deepEqual(literal, ['motion-without-contract-hook', 'motion-without-stylesheet-opt-out']);

	const dynamic = rulesFor(
		[
			'export function Spinner({ reducedMotion, hook }) {',
			'\treturn <div data-motion={hook} className={css({',
			"...(reducedMotion ? {} : { animationName: 'spin' }),",
			'})} />;',
			'}',
		].join('\n'),
	);
	assert.deepEqual(dynamic, ['motion-without-hook', 'motion-without-contract-hook']);
});

test('a contract hook with no reduced-motion selector is a dead opt-out', () => {
	const rules = rulesFor(
		[
			'export function Spinner({ reducedMotion }) {',
			'\treturn <div data-motion={SPINNER_MOTION} className={css({',
			"\t\t...(reducedMotion ? {} : { animationName: 'spin' }),",
			'\t})} />;',
			'}',
		].join('\n'),
		{ constants: [{ constant: 'SPINNER_MOTION', name: 'spinner' }] },
	);
	assert.deepEqual(rules, ['motion-without-stylesheet-opt-out']);
});

test('the gate summary separates what it machine-checks from what it cannot', () => {
	const { lines } = renderGateSummary();
	const text = lines.join('\n');
	assert.match(text, /machine-checked:/);
	assert.match(text, /NOT machine-checked: whether the resting state is readable/);
	assert.match(text, /src\/home\/access\/tiles\.tsx/);
	assert.match(text, new RegExp(SHIPPED_STYLESHEET));
});

test('the WCAG mapping names a level for every criterion and marks 2.3.3 as AAA', () => {
	assert.ok(WCAG_MAPPING.length > 0);
	for (const entry of WCAG_MAPPING) {
		assert.match(entry.sc, /^\d+\.\d+\.\d+/);
		assert.ok(['A', 'AA', 'AAA'].includes(entry.level));
		assert.ok(entry.checkedBy.length > 0);
	}
	const fromInteractions = WCAG_MAPPING.find((entry) => entry.sc.startsWith('2.3.3'));
	assert.equal(fromInteractions.level, 'AAA');
});

test('selfContainedStylesheetOptOut requires the media block to name every animated class', async () => {
	const good = `export const STYLE = \`<style>
.a{animation:k-a .4s ease}
.b{animation:k-b .4s linear}
@keyframes k-a{from{opacity:0}}
@keyframes k-b{from{opacity:0}}
@media (prefers-reduced-motion:reduce){.a,.b{animation:none!important}}
</style>\`;`;
	assert.equal(selfContainedStylesheetOptOut(good), true);
	// A media block that misses one animated class is a dead opt-out.
	const partial = `export const STYLE = \`<style>
.a{animation:k-a .4s ease}
.b{animation:k-b .4s linear}
@media (prefers-reduced-motion:reduce){.a{animation:none!important}}
</style>\`;`;
	assert.equal(selfContainedStylesheetOptOut(partial), false);
	// No reduced-motion block at all.
	const none = 'export const STYLE = `<style>.a{animation:k-a .4s ease}</style>`;';
	assert.equal(selfContainedStylesheetOptOut(none), false);
	// A media block that does not disable animation.
	const noKill = `export const STYLE = \`<style>
.a{animation:k-a .4s ease}
@media (prefers-reduced-motion:reduce){.a{opacity:.5}}
</style>\`;`;
	assert.equal(selfContainedStylesheetOptOut(noKill), false);
	// The shipped SVG emitter satisfies it.
	const shipped = readFileSync(
		new URL('../../src/http/github-profile/motion.ts', import.meta.url),
		'utf8',
	);
	assert.equal(
		selfContainedStylesheetOptOut(shipped.split('export const ENTRANCE_STYLE')[1] ?? ''),
		true,
	);
});

test('selfContainedStylesheetOptOut rejects non-reduce and misattributed kill rules (Issue #1370)', async () => {
	// `no-preference` disables nothing for reduce users — not an opt-out.
	const noPreference = `export const STYLE = \`<style>
.a{animation:k-a .4s ease}
@media (prefers-reduced-motion:no-preference){.a{animation:none!important}}
</style>\`;`;
	assert.equal(selfContainedStylesheetOptOut(noPreference), false);
	// A kill rule for a DIFFERENT class does not cover the animated one.
	const wrongClass = `export const STYLE = \`<style>
.a{animation:k-a .4s ease}
.b{opacity:.5}
@media (prefers-reduced-motion:reduce){.b{animation:none!important}}
</style>\`;`;
	assert.equal(selfContainedStylesheetOptOut(wrongClass), false);
	// `animation: none` outside the media block is not a reduce opt-out.
	const outsideKill = `export const STYLE = \`<style>
.a{animation:k-a .4s ease}
.a{animation:none}
@media (prefers-reduced-motion:reduce){.a{opacity:1}}
</style>\`;`;
	assert.equal(selfContainedStylesheetOptOut(outsideKill), false);
	// A class name that is only a PREFIX of the killed class must not match.
	const prefix = `export const STYLE = \`<style>
.a{animation:k-a .4s ease}
.a-extra{opacity:.5}
@media (prefers-reduced-motion:reduce){.a-extra{animation:none!important}}
</style>\`;`;
	assert.equal(selfContainedStylesheetOptOut(prefix), false);
	// The bare `(prefers-reduced-motion)` feature (true under reduce) qualifies.
	const bare = `export const STYLE = \`<style>
.a{animation:k-a .4s ease}
@media (prefers-reduced-motion){.a{animation:none!important}}
</style>\`;`;
	assert.equal(selfContainedStylesheetOptOut(bare), true);
	// A CSS comment inside the emitted stylesheet is not an opt-out.
	const cssComment = `export const STYLE = \`<style>
.a{animation:k-a .4s ease}
/* @media (prefers-reduced-motion:reduce){.a{animation:none!important}} */
</style>\`;`;
	assert.equal(selfContainedStylesheetOptOut(cssComment), false);
	// Nested conditional group rules are valid: a reduce block inside
	// `@media all` still disables animation for reduce users.
	const nested = `export const STYLE = \`<style>
.a{animation:k-a .4s ease}
@media all{@media (prefers-reduced-motion:reduce){.a{animation:none!important}}}
</style>\`;`;
	assert.equal(selfContainedStylesheetOptOut(nested), true);
	// Media conditions AND together: a reduce block nested under
	// `no-preference` can never apply for reduce users, and one
	// carrying an extra viewport condition is not guaranteed either.
	const reduceUnderNoPreference = `export const STYLE = \`<style>
.a{animation:k-a .4s ease}
@media (prefers-reduced-motion:no-preference){@media (prefers-reduced-motion:reduce){.a{animation:none!important}}}
</style>\`;`;
	assert.equal(selfContainedStylesheetOptOut(reduceUnderNoPreference), false);
	const reduceUnderWidth = `export const STYLE = \`<style>
.a{animation:k-a .4s ease}
@media (min-width:100px){@media (prefers-reduced-motion:reduce){.a{animation:none!important}}}
</style>\`;`;
	assert.equal(selfContainedStylesheetOptOut(reduceUnderWidth), false);
	const reduceWithWidthFeature = `export const STYLE = \`<style>
.a{animation:k-a .4s ease}
@media (prefers-reduced-motion:reduce) and (min-width:100px){.a{animation:none!important}}
</style>\`;`;
	assert.equal(selfContainedStylesheetOptOut(reduceWithWidthFeature), false);
	// A reduce block inside `@supports` is conditional on unrelated
	// support — not a guaranteed opt-out either.
	const reduceUnderSupports = `export const STYLE = \`<style>
.a{animation:k-a .4s ease}
@supports (display:grid){@media (prefers-reduced-motion:reduce){.a{animation:none!important}}}
</style>\`;`;
	assert.equal(selfContainedStylesheetOptOut(reduceUnderSupports), false);
	// The mirror case: a kill rule hidden inside a non-reduce block
	// nested WITHIN the reduce block never applies for reduce users.
	const killUnderNoPreference = `export const STYLE = \`<style>
.a{animation:k-a .4s ease}
@keyframes k-a{from{opacity:0}}
@media (prefers-reduced-motion:reduce){@media (prefers-reduced-motion:no-preference){.a{animation:none!important}}}
</style>\`;`;
	assert.equal(selfContainedStylesheetOptOut(killUnderNoPreference), false);
	const killUnderSupports = `export const STYLE = \`<style>
.a{animation:k-a .4s ease}
@media (prefers-reduced-motion:reduce){@supports (display:grid){.a{animation:none!important}}}
</style>\`;`;
	assert.equal(selfContainedStylesheetOptOut(killUnderSupports), false);
	// A kill rule in the transparent part of the reduce block still
	// certifies even when an opaque sibling block is also present.
	const killAlongsideOpaque = `export const STYLE = \`<style>
.a{animation:k-a .4s ease}
@media (prefers-reduced-motion:reduce){.a{animation:none!important}@media (min-width:100px){.b{color:red}}}
</style>\`;`;
	assert.equal(selfContainedStylesheetOptOut(killAlongsideOpaque), true);
	// `!important` on the animated declaration beats a plain
	// `animation: none` kill rule — the opt-out cannot certify unless
	// the kill rule is important too (Issue #1368 review).
	const importantPlainKill = `export const STYLE = \`<style>
.a{animation:k-a .4s ease!important}
@media (prefers-reduced-motion:reduce){.a{animation:none}}
</style>\`;`;
	assert.equal(selfContainedStylesheetOptOut(importantPlainKill), false);
	const importantImportantKill = `export const STYLE = \`<style>
.a{animation:k-a .4s ease!important}
@media (prefers-reduced-motion:reduce){.a{animation:none!important}}
</style>\`;`;
	assert.equal(selfContainedStylesheetOptOut(importantImportantKill), true);
	// Longhand !important counts the same way.
	const longhandImportant = `export const STYLE = \`<style>
.a{animation:k-a .4s ease;animation-delay:0s!important}
@media (prefers-reduced-motion:reduce){.a{animation:none}}
</style>\`;`;
	assert.equal(selfContainedStylesheetOptOut(longhandImportant), false);
	// `!important` inside the kill zone itself is the kill rule, not a
	// competing declaration — it must not disqualify the opt-out.
	const importantOnlyInKill = `export const STYLE = \`<style>
.a{animation:k-a .4s ease}
@media (prefers-reduced-motion:reduce){.a{animation:none!important}}
</style>\`;`;
	assert.equal(selfContainedStylesheetOptOut(importantOnlyInKill), true);
});

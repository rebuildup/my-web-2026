import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
	AUTOPLAY_MEDIA,
	FORBIDDEN_FORMS,
	MOTION_DECLARATION,
	SHIPPED_STYLESHEET,
	WCAG_MAPPING,
	collectEvidence,
	formatViolation,
	isScanned,
	matchLines,
	motionRegions,
	renderGateSummary,
	scanAllViolations,
} from './motion.mjs';

/**
 * check-reduced-motion — unit tests (Issue #1534).
 *
 * The policy inverted: there is no reduced-motion opt-out anywhere, so
 * the gate's job is to keep the #403 machinery from growing back. Two
 * halves, same shape as before:
 *
 *   - The pure helpers, so each forbidden form is pinned by a fixture
 *     that states the failure it is supposed to catch.
 *   - The shipped tree, asserted clean — that half is what makes the
 *     gate's green run mean something beyond "the detector still
 *     detects".
 */

test('isScanned keeps the same scope rules as the #403 gate', () => {
	assert.equal(isScanned('src/home\u002faccess/tiles.tsx'), true);
	assert.equal(isScanned('src/vendor/github-readme-stats-fast/x.ts'), false);
	assert.equal(isScanned('src/routes/routeTree.gen.ts'), false);
	assert.equal(isScanned('src/home\u002faccess/tiles.test.tsx'), false);
	assert.equal(isScanned('src/home\u002faccess/tiles.stories.tsx'), false);
	assert.equal(isScanned('src/personal/melting-face/Page.preview.ts'), false);
	assert.equal(isScanned('scripts/check-reduced/motion.mjs'), false);
	assert.equal(isScanned('docs/x.md'), false);
});

test('every forbidden form fires on the #403 machinery and nothing else', () => {
	const cases = [
		['usePrefersReducedMotion()', 'no-preference-read'],
		['const reduced = usePrefersReducedMotion();', 'no-preference-read'],
		['prefersReducedMotion(true)', 'no-preference-read'],
		['resolveReducedMotion(query)', 'no-preference-read'],
		["matchMedia('(prefers-reduced-motion: reduce)')", 'no-motion-media-query'],
		['const reducedMotion = true;', 'no-preference-read'],
		['{ reducedMotion }', 'no-preference-read'],
		['REDUCED_MOTION_QUERY', 'no-preference-read'],
		['REDUCED_MOTION_PROP', 'no-preference-read'],
		['@media (prefers-reduced-motion: reduce) { * { animation: none } }', 'no-motion-media-query'],
		["'prefers-reduced-motion: reduce'", 'no-motion-media-query'],
		['_motionSafe: { animation: "x" }', 'no-motion-condition'],
		['_motionReduce: { opacity: 0 }', 'no-motion-condition'],
		['data-motion="counter-draw"', 'no-motion-hook'],
		['data-motion={COUNTER_DRAW_MOTION}', 'no-motion-hook'],
		['data-motion-state={reduced ? "reduced" : "animated"}', 'no-motion-hook'],
	];
	for (const [source, expectedRule] of cases) {
		const hits = FORBIDDEN_FORMS.filter((form) => form.pattern.test(source)).map(
			(form) => form.rule,
		);
		assert.ok(
			hits.includes(expectedRule),
			`expected ${expectedRule} for ${JSON.stringify(source)}, got ${hits.join(',') || 'none'}`,
		);
	}
});

test('innocent forms stay clean', () => {
	const clean = [
		'const animation = css({ animationName: "heroDetail" });',
		'data-motion-part="drip"',
		'data-btn-char=""',
		"useMediaQuery('(width >= 1024px)')",
		'globalThis.matchMedia(query)',
		'animation plays unconditionally',
	];
	for (const source of clean) {
		for (const form of FORBIDDEN_FORMS) {
			assert.equal(
				form.pattern.test(source),
				false,
				`${form.rule} must not fire on ${JSON.stringify(source)}`,
			);
		}
	}
});

test('comments naming a forbidden form are stripped before matching', async () => {
	const { stripComments } = await import('../lib/files/source-scan.mjs');
	const source = '/* uses usePrefersReducedMotion() here */\nconst x = 1; // data-motion="y"\n';
	const stripped = stripComments(source);
	for (const form of FORBIDDEN_FORMS) {
		assert.equal(form.pattern.test(stripped), false, `${form.rule} fired on a comment`);
	}
});

test('matchLines reports 1-based lines and snippets', () => {
	const code = 'const a = 1;\nconst b = usePrefersReducedMotion();\n';
	const hits = matchLines(code, /\busePrefersReducedMotion\b/);
	assert.equal(hits.length, 1);
	assert.equal(hits[0].line, 2);
	assert.match(hits[0].snippet, /usePrefersReducedMotion/);
});

test('non-global patterns report the first match instead of looping', () => {
	const code = 'alpha beta alpha';
	const hits = matchLines(code, /alpha/);
	assert.equal(hits.length, 1);
});

test('motionRegions still inventories per top-level declaration', () => {
	const code = 'const A = () => null;\nfunction B() { return 1; }\n';
	const regions = motionRegions(code);
	assert.deepEqual(
		regions.map((region) => region.name),
		['A', 'B'],
	);
	const withModuleScope = motionRegions('const shared = 1;\nconst A = () => null;\n');
	assert.deepEqual(
		withModuleScope.map((region) => region.name),
		['shared', 'A'],
	);
});

test('AUTOPLAY_MEDIA still catches self-starting media', () => {
	assert.equal(matchLines('<video autoPlay src="x" />', AUTOPLAY_MEDIA).length, 1);
	assert.equal(matchLines('<video src="x" />', AUTOPLAY_MEDIA).length, 0);
	assert.equal(matchLines('<audio autoplay src="x" />', AUTOPLAY_MEDIA).length, 1);
});

test('MOTION_DECLARATION sees shorthand and longhand animation declarations', () => {
	// matchLines clones the pattern per call, so the /g lastIndex state
	// of the exported constant cannot leak between assertions.
	assert.equal(matchLines('animation: "x 1s"', MOTION_DECLARATION).length, 1);
	assert.equal(matchLines('animationName: "x"', MOTION_DECLARATION).length, 1);
	assert.equal(matchLines('transition: "all 1s"', MOTION_DECLARATION).length, 0);
});

test('formatViolation is self-contained', () => {
	const line = formatViolation({
		rule: 'no-motion-hook',
		file: 'src/x.tsx',
		line: 3,
		snippet: 'data-motion="x"',
		message: 'msg',
		wcag: '2.3.3 Animation from Interactions (AAA)',
	});
	assert.match(line, /src\/x\.tsx:3 \[no-motion-hook\]/);
	assert.match(line, /WCAG 2\.3\.3/);
});

test('WCAG_MAPPING keeps the machine/human split honest', () => {
	assert.equal(WCAG_MAPPING.length, 4);
	for (const entry of WCAG_MAPPING) {
		assert.ok(entry.sc && entry.level && entry.claim && entry.checkedBy);
	}
});

test('the shipped tree is clean under the unconditional-motion contract', () => {
	const { violations, surfaces, fileCount } = collectEvidence();
	assert.deepEqual(
		violations.map(formatViolation),
		[],
		`unexpected violations:\n${violations.map(formatViolation).join('\n')}`,
	);
	assert.ok(fileCount > 0);
	// The inventory must still SEE the motion surfaces — a detector
	// that finds nothing is indistinguishable from a broken one.
	assert.ok(
		surfaces.some((surface) => surface.file === 'src/routes/index.tsx'),
		'the home hero animations must appear in the inventory',
	);
	assert.ok(
		surfaces.some((surface) => surface.file === 'src/home\u002faccess/tiles.tsx'),
		'the counter digit animations must appear in the inventory',
	);
});

test('the shipped stylesheet carries no prefers-reduced-motion', () => {
	const css = readFileSync(new URL(`../../${SHIPPED_STYLESHEET}`, import.meta.url), 'utf8');
	assert.equal(css.includes('prefers-reduced-motion'), false);
});

test('scanAllViolations and renderGateSummary agree with collectEvidence', () => {
	assert.deepEqual(scanAllViolations(), []);
	const { lines, violations } = renderGateSummary();
	assert.deepEqual(violations, []);
	assert.ok(lines.some((line) => line.includes('machine-checked')));
	assert.ok(lines.some((line) => line.includes('NOT machine-checked')));
});

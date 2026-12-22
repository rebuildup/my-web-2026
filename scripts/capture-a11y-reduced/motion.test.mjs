import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import {
	CASE_ATTRIBUTE,
	EXPECTED_ANIMATION_NAME,
	EXPECTED_CASE_IDS,
	FIXTURE_TEST_ID,
	PREFERENCE_QUERY,
	READ_FIXTURE,
	SCREENSHOT_BUDGET_BYTES,
	STORY_EXPORT,
	STORY_MODULE,
	STRIP_SELECTOR,
	assertWebpOutputPath,
	composeArtefact,
	escapeXml,
	evaluateObservation,
	harnessIndexHtml,
	harnessMainTsx,
	headerSvg,
	resolveStaticTarget,
	screenshotBudgetVerdict,
} from './motion.mjs';

const require = createRequire(import.meta.url);
const { mkdtempSync, writeFileSync, mkdirSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

/**
 * capture-a11y-reduced-motion — unit tests (Issue #1534).
 *
 * The capture is the browser half of the evidence, so the parts that
 * decide PASS or FAIL have to be assertable without a browser:
 * `evaluateObservation` is the contract, and `composeArtefact` /
 * `headerSvg` decide whether the artefact a reviewer reads is the
 * artefact the assertions described.
 */

/** One fixture state as the browser reports it. */
function caseOf(caseId, overrides = {}) {
	const hasStrip = overrides.hasStrip ?? true;
	return {
		caseId,
		hasStrip,
		animationName: hasStrip ? EXPECTED_ANIMATION_NAME : 'none',
		animatedSlots: hasStrip ? 7 : 0,
		slotCount: hasStrip ? 7 : 0,
		label: hasStrip ? '1,234 page views' : null,
		text: `${caseId} text`,
		...overrides,
	};
}

/** The four states the Issue names, in the order the fixture renders them. */
function allCases(overrides = {}) {
	return EXPECTED_CASE_IDS.map((caseId) => {
		const defaults =
			caseId === '02-empty'
				? { label: '0 page views' }
				: caseId === '03-failure'
					? { hasStrip: false, animationName: 'none', label: null }
					: {};
		return caseOf(caseId, { ...defaults, ...overrides[caseId] });
	});
}

/** A healthy pair of observations — BOTH contexts animate — with per-case overrides. */
function observations(overrides = {}) {
	return {
		animated: {
			prefersReduced: false,
			cases: allCases(overrides.animated),
		},
		reduced: {
			prefersReduced: true,
			cases: allCases(overrides.reduced),
		},
	};
}

test('a healthy pair of observations passes, with every fixture state compared', () => {
	assert.deepEqual(evaluateObservation(observations()), { ok: true, failures: [] });
});

test('a reduce context that does NOT animate fails — the inverted contract', () => {
	// This is THE regression Issue #1534 exists to prevent: the #403
	// opt-out growing back. Under `reduce` the strip must still report
	// the construction keyframe on every slot.
	const verdict = evaluateObservation(
		observations({
			reduced: {
				'01-normal': { animationName: 'none', animatedSlots: 0 },
				'02-empty': { animationName: 'none', animatedSlots: 0 },
				'04-compact': { animationName: 'none', animatedSlots: 0 },
			},
		}),
	);
	assert.equal(verdict.ok, false);
	assert.match(
		verdict.failures.join('\n'),
		/fixture state 01-normal: reduce context animates with "none", expected "counterDraw"/,
	);
});

test('a defect that only affects the SECOND state is caught, not just the first strip', () => {
	// With `querySelector` the compact state was never read, so a
	// zero-count or compact branch could lose its value or stop
	// animating and the capture would still report success.
	const verdict = evaluateObservation(
		observations({ reduced: { '04-compact': { animationName: 'none', animatedSlots: 0 } } }),
	);
	assert.equal(verdict.ok, false);
	assert.match(verdict.failures.join('\n'), /fixture state 04-compact: reduce context animates/);
});

test('a no-preference context that does NOT animate fails', () => {
	const verdict = evaluateObservation(
		observations({ animated: { '01-normal': { animationName: 'none', animatedSlots: 0 } } }),
	);
	assert.equal(verdict.ok, false);
	assert.match(verdict.failures.join('\n'), /no-preference context animates with "none"/);
});

test('a partially-animated strip fails in either context', () => {
	const verdict = evaluateObservation(
		observations({ reduced: { '02-empty': { animatedSlots: 3 } } }),
	);
	assert.equal(verdict.ok, false);
	assert.match(verdict.failures.join('\n'), /reduce context animates 3 of 7 slot\(s\)/);
});

test('losing the value under the preference fails, even when nothing else differs', () => {
	const verdict = evaluateObservation(
		observations({ reduced: { '01-normal': { label: '1,200 page views' } } }),
	);
	assert.equal(verdict.ok, false);
	assert.match(verdict.failures.join('\n'), /accessible value changed with the preference/);
});

test('dropping a digit slot under the preference fails', () => {
	const verdict = evaluateObservation(
		observations({ reduced: { '01-normal': { slotCount: 0, animatedSlots: 0 } } }),
	);
	assert.equal(verdict.ok, false);
	assert.match(verdict.failures.join('\n'), /digit slots differ/);
});

test('a state that renders in one mode and not the other fails', () => {
	const verdict = evaluateObservation(
		observations({ reduced: { '02-empty': { hasStrip: false } } }),
	);
	assert.equal(verdict.ok, false);
	assert.match(verdict.failures.join('\n'), /02-empty rendered a digit strip in one mode/);
});

test('a fixture state that stopped rendering fails instead of silently shrinking coverage', () => {
	const verdict = evaluateObservation({
		animated: { prefersReduced: false, cases: [caseOf('01-normal')] },
		reduced: {
			prefersReduced: true,
			cases: [caseOf('01-normal')],
		},
	});
	assert.equal(verdict.ok, false);
	assert.match(verdict.failures.join('\n'), /did not render fixture state\(s\) 02-empty/);
});

test('an emulation that never reached the page fails', () => {
	// If `matchMedia` reports the wrong preference in either context,
	// the "parity" being photographed is not the parity being claimed.
	const base = observations();
	const wrongReduce = evaluateObservation({
		...base,
		reduced: { ...base.reduced, prefersReduced: false },
	});
	assert.equal(wrongReduce.ok, false);
	assert.match(
		wrongReduce.failures.join('\n'),
		/reduce context reports prefers-reduced-motion: false/,
	);
	const wrongNoPreference = evaluateObservation({
		...base,
		animated: { ...base.animated, prefersReduced: true },
	});
	assert.equal(wrongNoPreference.ok, false);
	assert.match(
		wrongNoPreference.failures.join('\n'),
		/no-preference context reports prefers-reduced-motion: true/,
	);
});

test('the screenshot budget is a stated number, not a vibe', () => {
	assert.equal(screenshotBudgetVerdict(SCREENSHOT_BUDGET_BYTES).withinBudget, true);
	assert.equal(screenshotBudgetVerdict(SCREENSHOT_BUDGET_BYTES + 1).withinBudget, false);
});

test('a non-WebP or out-of-repository artefact path is refused', () => {
	assert.throws(() => assertWebpOutputPath('docs/verification/a11y/x.png'), /non-WebP/);
	assert.throws(() => assertWebpOutputPath('../outside.webp'), /outside the repository/);
	assert.equal(
		assertWebpOutputPath('docs/verification/a11y/x.webp'),
		'docs/verification/a11y/x.webp',
	);
});

test('the harness renders the SHIPPED story, not a copy of it', () => {
	const main = harnessMainTsx();
	assert.match(main, new RegExp(STORY_MODULE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
	assert.match(main, new RegExp(`\\{ ${STORY_EXPORT} \\}`));
	assert.match(main, /src\/styles\.css/);
	assert.match(harnessIndexHtml(), /id="root"/);
	assert.equal(FIXTURE_TEST_ID, 'motion-parity-fixture');
	assert.equal(CASE_ATTRIBUTE, 'data-case');
	assert.equal(STRIP_SELECTOR, '[role="img"]');
	assert.equal(PREFERENCE_QUERY, '(prefers-reduced-motion: reduce)');
});

test('the observation reads every state, not the first strip on the page', () => {
	// `querySelector` was the reason a defect in the empty / compact
	// states could not fail this capture.
	const reader = READ_FIXTURE.toString();
	assert.match(reader, /querySelectorAll\(`\[\$\{caseAttribute\}\]`\)/);
	for (const field of [
		'animationName',
		'animatedSlots',
		'slotCount',
		'label',
		'text',
		'prefersReduced',
	]) {
		assert.match(reader, new RegExp(`${field}:`), `${field} must be read`);
	}
	assert.match(reader, /matchMedia\(preferenceQuery\)/);
});

test('the shipped fixture declares exactly the states the capture asserts', () => {
	const story = readFileSync(new URL(`../../${STORY_MODULE}`, import.meta.url), 'utf8');
	for (const caseId of EXPECTED_CASE_IDS) {
		const key = caseId.slice(3);
		assert.match(
			story,
			new RegExp(`${key}: '${caseId}'`),
			`${caseId} must be published by the fixture`,
		);
	}
	assert.match(story, /data-case=\{caseId\}/, 'each case must render its identity');
	// The fixture must not read the preference itself — there is no
	// motion branch left to display (Issue #1534).
	assert.doesNotMatch(story, /usePrefersReducedMotion\(|window\.matchMedia|globalThis\.matchMedia/);
});

test('the static server refuses to serve outside its root', () => {
	const root = mkdtempSync(join(tmpdir(), 'a11y-static-'));
	mkdirSync(join(root, 'assets'));
	writeFileSync(join(root, 'index.html'), '<!doctype html><title>root</title>');
	writeFileSync(join(root, 'assets', 'app.css'), 'body{}');
	assert.equal(resolveStaticTarget(root, '/').status, 200);
	assert.equal(resolveStaticTarget(root, '/index.html').contentType, 'text/html; charset=utf-8');
	assert.equal(resolveStaticTarget(root, '/assets/app.css').contentType, 'text/css; charset=utf-8');
	assert.equal(resolveStaticTarget(root, '/missing.js').status, 404);
	assert.equal(resolveStaticTarget(root, '/../etc/passwd').status, 403);
});

test('escapeXml neutralises gate text before it reaches the header', () => {
	assert.equal(escapeXml('a & b <c> "d"'), 'a &amp; b &lt;c&gt; &quot;d&quot;');
});

test('the header states both modes, the machine split and the WCAG levels', () => {
	const base = observations();
	const header = headerSvg({
		animated: base.animated,
		reduced: base.reduced,
		gate: {
			violations: [],
			surfaces: [
				{
					file: 'src/home\u002faccess/tiles.tsx',
					region: 'DigitStrip',
					kind: 'keyframe animation',
					declarationLines: [277],
				},
			],
			stylesheet: { file: 'src/styles.css', reducedMotionMentions: [] },
		},
		panelWidth: 795,
	});
	assert.match(header.svg, /prefers-reduced-motion parity/);
	for (const caseId of EXPECTED_CASE_IDS) {
		assert.ok(header.svg.includes(caseId), `${caseId} must be named in the header`);
	}
	// BOTH panels must report the construction animation — the header
	// is where a reviewer sees the inverted contract at a glance.
	assert.match(header.svg, /01-normal=counterDraw 7\/7 slots/);
	assert.equal(header.svg.match(/01-normal=counterDraw 7\/7 slots/g)?.length, 2);
	assert.match(header.svg, /03-failure=no strip/);
	assert.match(
		header.svg,
		/4 fixture state\(s\) compared per mode; identical animation, label, slot count and text in both modes: yes/,
	);
	assert.match(header.svg, /tiles\.tsx#DigitStrip keyframe animation/);
	assert.match(header.svg, /machine-checked: gate 0 violation\(s\)/);
	assert.match(header.svg, /not machine-checked: reading comfort/);
	assert.match(header.svg, /2\.3\.3 Animation from Interactions AAA/);
	// The header must be tall enough for its own last row.
	assert.ok(header.height > 34 + 34 + 8 * 22, `header height ${header.height} is too short`);
});

test('composeArtefact stacks the header ABOVE the panels instead of over them', async () => {
	const sharp = (await import('sharp')).default;
	const dir = mkdtempSync(join(tmpdir(), 'a11y-compose-'));
	const animatedPng = join(dir, 'on.png');
	const reducedPng = join(dir, 'off.png');
	// Different heights on purpose: the shorter panel must be padded, not
	// stretched, or the two renders would no longer be comparable.
	await sharp({ create: { width: 800, height: 400, channels: 3, background: '#ffffff' } })
		.png()
		.toFile(animatedPng);
	await sharp({ create: { width: 800, height: 300, channels: 3, background: '#eeeeee' } })
		.png()
		.toFile(reducedPng);
	const base = observations();
	const header = headerSvg({
		animated: base.animated,
		reduced: base.reduced,
		gate: {
			violations: [],
			surfaces: [],
			stylesheet: { file: 'src/styles.css', reducedMotionMentions: [] },
		},
		panelWidth: 795,
	});
	const outPath = join(dir, 'out.webp');
	const geometry = await composeArtefact({ sharp, animatedPng, reducedPng, header, outPath });
	const meta = await sharp(outPath).metadata();
	assert.equal(geometry.headerHeight, header.height);
	// header + the taller panel, never header + taller panel - header.
	assert.equal(meta.height, header.height + geometry.bodyHeight);
	// Above the seam is the cream header band; below it is the panel.
	const { data, info } = await sharp(outPath).raw().toBuffer({ resolveWithObject: true });
	const at = (x, y) => {
		const i = (y * info.width + x) * info.channels;
		return [data[i], data[i + 1], data[i + 2]];
	};
	const [headerR, headerG] = at(5, 4);
	assert.ok(
		Math.abs(headerR - 244) < 12 && Math.abs(headerG - 239) < 12,
		`expected the cream header band at the top, got ${at(5, 4)}`,
	);
	const [panelR, panelG, panelB] = at(5, header.height + 10);
	assert.ok(
		Math.abs(panelR - 255) < 12 && Math.abs(panelG - 255) < 12 && Math.abs(panelB - 255) < 12,
		`expected the white panel below the seam, got ${at(5, header.height + 10)}`,
	);
});

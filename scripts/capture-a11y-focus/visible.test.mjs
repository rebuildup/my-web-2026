/**
 * The Issue #395 capture script's own unit tests.
 *
 * The capture is an ASSERTION, not only a screenshot: it compares the
 * focus state the browser measured with the state the contract demands.
 * That comparison is pure, so it can be tested without Chromium — a rule
 * that can only fail inside a browser is a rule nobody re-runs when it
 * breaks.
 */

import assert from 'node:assert/strict';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
	ARTEFACT,
	HARNESS_DIR,
	OFFSET_PROPERTY,
	SCREENSHOT_BUDGET_BYTES,
	SCREENSHOT_MAX_WIDTH,
	assertWebpOutputPath,
	compensationCss,
	ensureHarnessDirectory,
	ensurePngDirectory,
	evaluateScenarios,
	focusSelectorForCondition,
	harnessHtml,
	readShippedCompensation,
	readShippedFocusRing,
} from './visible.mjs';

const REPO_ROOT = new URL('../../', import.meta.url).pathname;

/** A measured state, as the browser reports it. */
function state(overrides = {}) {
	return {
		activeElementId: 'focus-target',
		focusVisible: true,
		outlineStyle: 'solid',
		outlineWidth: '2px',
		outlineColor: 'rgb(2, 132, 199)',
		outlineOffset: '2px',
		rectTop: 548,
		rectBottom: 600,
		viewportHeight: 600,
		overlayTop: 460,
		overlayBottom: 600,
		topElementAtCentre: 'focus-overlay',
		obscured: true,
		...overrides,
	};
}

/** The pointer control: the same element, focused with the pointer. */
function pointerState(overrides = {}) {
	return state({
		focusVisible: false,
		outlineStyle: 'none',
		outlineWidth: '0px',
		rectTop: 408,
		rectBottom: 460,
		topElementAtCentre: 'focus-target',
		obscured: false,
		...overrides,
	});
}

test('the capture refuses a non-WebP artefact path', () => {
	assert.throws(() => assertWebpOutputPath('docs/verification/a11y/focus-visible.png'), /WebP/);
	assert.throws(() => assertWebpOutputPath('docs/verification/a11y/focus-visible.png'), /refusing/);
	assert.equal(
		assertWebpOutputPath('docs/verification/a11y/focus-visible.webp'),
		'docs/verification/a11y/focus-visible.webp',
	);
});

test('the capture refuses to write outside the repository', () => {
	assert.throws(() => assertWebpOutputPath('../escape.webp'), /outside the repository/);
});

test('the committed artefact is the WebP the Issue names', () => {
	assert.match(ARTEFACT, /\.webp$/);
	assert.equal(ARTEFACT, 'docs/verification/a11y/focus-visible.webp');
});

test('the shipped compensation is read from the stylesheet, not from a constant', () => {
	const stylesheet = readFileSync(join(REPO_ROOT, 'src/styles.css'), 'utf8');
	const rules = readShippedCompensation(stylesheet);

	assert.ok(rules.length > 0, 'the stylesheet must declare the compensation');
	const selectors = rules.map((rule) => rule.selector);
	assert.ok(selectors.includes(':root'));
	assert.ok(selectors.includes('body'));
	for (const rule of rules) {
		const consumes = rule.declarations.some((declaration) =>
			declaration.value.includes(`var(${OFFSET_PROPERTY}`),
		);
		assert.ok(consumes, `${rule.selector} must consume the offset property`);
	}
});

test('a stylesheet without the compensation yields no rule', () => {
	const rules = readShippedCompensation('body { color: red; }');
	assert.deepEqual(rules, []);
});

test('a comment that names the compensation is not a compensation', () => {
	const rules = readShippedCompensation(
		`/* scroll-padding-bottom: var(${OFFSET_PROPERTY}, 0px); */\nbody { color: red; }`,
	);
	assert.deepEqual(rules, []);
});

test('the two states differ only by the compensation', () => {
	const rules = readShippedCompensation(readFileSync(join(REPO_ROOT, 'src/styles.css'), 'utf8'));
	const uncompensated = compensationCss(rules, { enabled: false });
	const compensated = compensationCss(rules, { enabled: true });

	assert.notEqual(uncompensated, compensated);
	assert.ok(!uncompensated.includes(`var(${OFFSET_PROPERTY}`));
	assert.ok(compensated.includes(`var(${OFFSET_PROPERTY}`));
	// The canvas declaration is part of the same shipped rule, and it
	// stays in both states — otherwise the two screenshots would differ
	// in more than the compensation.
	assert.ok(uncompensated.includes('--colors-bg-canvas'));
});

test('the focus ring is read from the shipped navigation', () => {
	// Issue #1520 (DS-2/DS-4), re-pointed by Issue #1632: the navigation
	// composes its links from the `ControlLink` primitive, which owns the
	// affordance and NAMES the shared `focusRing` recipe instead of
	// restating the ring. The chain nav → ControlLink → focusRing is
	// pinned here so it cannot rot silently, and the ring is read through
	// the recipe the primitive references.
	const navigation = readFileSync(join(REPO_ROOT, 'src/editorial/menu/PublicNav.tsx'), 'utf8');
	assert.match(navigation, /import\s*\{[^}]*ControlLink[^}]*\}\s*from/);

	const controlLink = readFileSync(
		join(REPO_ROOT, 'src/editorial/primitives/controls/ControlLink.tsx'),
		'utf8',
	);
	const recipes = readFileSync(
		join(REPO_ROOT, 'src/editorial/primitives/type/shared-styles.ts'),
		'utf8',
	);
	const ring = readShippedFocusRing(controlLink, { focusColor: '#0284c7', recipeSource: recipes });

	assert.ok(ring, 'the navigation must declare a focus outline');
	assert.equal(ring.condition, '_focusVisible');
	assert.equal(ring.value, '2px solid #0284c7');
});

test('a recipe reference that no module defines yields nothing', () => {
	// The resolution added by Issue #1632 must not invent a ring: an
	// identifier the given module does not export is a missing ring, not a
	// pass with a guessed value.
	const controlLink = 'const a = css({ _focusVisible: noSuchRecipe });';
	const recipes =
		"export const focusRing = css.raw({ outline: '2px solid {colors.border.focus}' });";
	assert.equal(
		readShippedFocusRing(controlLink, { focusColor: '#0284c7', recipeSource: recipes }),
		null,
	);
});

test('a navigation without a focus ring yields nothing', () => {
	assert.equal(
		readShippedFocusRing('export const A = () => <div />;', { focusColor: '#0284c7' }),
		null,
	);
});

test('the harness renders the element under test and the overlay', () => {
	const html = harnessHtml({
		rules: readShippedCompensation(readFileSync(join(REPO_ROOT, 'src/styles.css'), 'utf8')),
		enabled: true,
		canvas: '#ffffff',
		focusColor: '#0284c7',
		textColor: '#0f172a',
	});

	assert.match(html, /id="focus-target"/);
	assert.match(html, /id="focus-overlay"/);
	assert.match(html, /position: fixed/);
	assert.match(html, /outline: 2px solid var\(--colors-border-focus\)/);
});

test('the harness paints the ring by the focus state, not on the element', () => {
	// The ring must be painted by the `:focus-visible` state: a ring on the
	// element itself would be visible in every state, so the capture would
	// prove nothing about the keyboard indicator.
	const html = harnessHtml({
		rules: [],
		enabled: true,
		canvas: '#ffffff',
		focusColor: '#0284c7',
		textColor: '#0f172a',
	});

	assert.match(html, /#focus-target:focus-visible \{/);
	assert.match(html, /#focus-target \{\n/);
	const elementRule = html.split('#focus-target {')[1].split('}')[0];
	assert.match(elementRule, /outline: none;/);
	assert.ok(
		!elementRule.includes('outline: 2px solid'),
		'the element itself must not draw the ring',
	);
});

test('the focus selector follows the shipped focus condition', () => {
	assert.equal(focusSelectorForCondition('_focusVisible'), 'focus-visible');
	assert.equal(focusSelectorForCondition('_focus'), 'focus');
	assert.equal(focusSelectorForCondition('_focusWithin'), 'focus-within');
});

test('a state that is not a :focus-visible state is a failure', () => {
	const verdict = evaluateScenarios({
		states: {
			uncompensated: state({ focusVisible: false }),
			compensated: state({
				focusVisible: false,
				rectTop: 408,
				rectBottom: 460,
				topElementAtCentre: 'focus-target',
				obscured: false,
			}),
			pointer: pointerState(),
		},
	});

	assert.equal(verdict.ok, false);
	assert.match(verdict.failures.join('\n'), /not a :focus-visible state/);
});

test('a ring that is still painted without :focus-visible is a failure', () => {
	// The negative control of the measurement: with the pointer focus the
	// ring must NOT be painted. A ring painted on the element itself
	// would still be there, and the capture would prove nothing.
	const verdict = evaluateScenarios({
		states: {
			uncompensated: state(),
			compensated: state({
				rectTop: 408,
				rectBottom: 460,
				topElementAtCentre: 'focus-target',
				obscured: false,
			}),
			pointer: pointerState({ outlineStyle: 'solid', outlineWidth: '2px' }),
		},
	});

	assert.equal(verdict.ok, false);
	assert.match(verdict.failures.join('\n'), /still painted without :focus-visible/);
});

test('the pointer control that paints no ring passes', () => {
	const verdict = evaluateScenarios({
		states: {
			uncompensated: state(),
			compensated: state({
				rectTop: 408,
				rectBottom: 460,
				topElementAtCentre: 'focus-target',
				obscured: false,
			}),
			pointer: pointerState(),
		},
	});

	assert.deepEqual(verdict.failures, []);
	assert.equal(verdict.ok, true);
});

test('a state that does not reproduce the defect is a failure', () => {
	const verdict = evaluateScenarios({
		states: {
			uncompensated: state({ obscured: false, topElementAtCentre: 'focus-target' }),
			compensated: state({ obscured: false, topElementAtCentre: 'focus-target' }),
			pointer: pointerState(),
		},
	});

	assert.equal(verdict.ok, false);
	assert.match(verdict.failures.join('\n'), /does not reproduce the defect/);
});

test('a state that stays obscured with the compensation is a failure', () => {
	const verdict = evaluateScenarios({
		states: {
			uncompensated: state(),
			compensated: state(),
			pointer: pointerState(),
		},
	});

	assert.equal(verdict.ok, false);
	assert.match(verdict.failures.join('\n'), /still covered by the overlay/);
});

test('an invisible focus indicator is a failure', () => {
	const verdict = evaluateScenarios({
		states: {
			uncompensated: state({ outlineStyle: 'none' }),
			compensated: state({ obscured: false, topElementAtCentre: 'focus-target' }),
			pointer: pointerState(),
		},
	});

	assert.equal(verdict.ok, false);
	assert.match(verdict.failures.join('\n'), /not visible/);
});

test('the two measured states that prove the contract pass', () => {
	const verdict = evaluateScenarios({
		states: {
			uncompensated: state(),
			compensated: state({
				rectTop: 408,
				rectBottom: 460,
				topElementAtCentre: 'focus-target',
				obscured: false,
			}),
			pointer: pointerState(),
		},
	});

	assert.deepEqual(verdict.failures, []);
	assert.equal(verdict.ok, true);
});

test('the artefact budget is a WebP budget', () => {
	assert.ok(SCREENSHOT_MAX_WIDTH <= 1600);
	assert.ok(SCREENSHOT_BUDGET_BYTES > 0);
});

test('the capture reads this repository, not a copy of it', () => {
	// Deliberately NOT an assertion about the DIRECTORY name: this
	// repository is worked on through `git worktree`, so the checkout
	// directory is `my-web-2026-wt/<issue>` in one machine and something
	// else in another. The package NAME is the stable identity.
	const manifest = JSON.parse(readFileSync(join(REPO_ROOT, 'package.json'), 'utf8'));
	assert.equal(manifest.name, 'my-web-2026');
});

test('the harness directory is created from a clean tree', () => {
	// The clean-tree ENOENT defect (Issue #395 cold review F1): the
	// capture passed a DIRECTORY to a parent-creating helper, so the
	// directory itself was never made and the first writeFileSync failed.
	const harness = join(REPO_ROOT, HARNESS_DIR);
	rmSync(harness, { recursive: true, force: true });
	assert.equal(existsSync(harness), false);

	const created = ensureHarnessDirectory();

	assert.equal(existsSync(created), true);
	assert.equal(created, harness);
	rmSync(harness, { recursive: true, force: true });
});

test('the intermediate PNG directory is created from a clean tree', () => {
	const pngDir = '.tmp/a11y-focus-visible';
	const absolute = join(REPO_ROOT, pngDir);
	rmSync(absolute, { recursive: true, force: true });
	assert.equal(existsSync(absolute), false);

	const created = ensurePngDirectory(pngDir);

	assert.equal(existsSync(created), true);
	rmSync(absolute, { recursive: true, force: true });
});

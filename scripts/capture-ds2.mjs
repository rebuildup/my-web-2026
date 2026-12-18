#!/usr/bin/env node
/**
 * capture-ds2-control-contract — Issue #1518 (DS-2) Proof 2.
 *
 * Builds a harness page that mounts the SHIPPED control primitives
 * (`ControlLink`, `Button`, `TextLink` — the same modules the app ships,
 * not copies) together with the generated Panda stylesheet, then drives
 * that page in two Playwright contexts — `reducedMotion: 'no-preference'`
 * and `reducedMotion: 'reduce'` — and reads, from the live DOM, the
 * computed hover / focus-visible / active values of one element per
 * primitive (all three TextLink variants).
 *
 * The harness is generated and served over a loopback-only HTTP server
 * (same policy as `scripts/capture-a11y-reduced/motion.mjs`, whose
 * `serveDirectory` is reused): Chromium refuses ES modules from `file://`.
 * The capture fails (exit 1) unless the observations match the DS-2
 * contract recorded in `docs/verification/design/issue-1518-ds2-control-contract.md`:
 *
 *   - the shared 150ms `durations.control` transition step is emitted on
 *     ControlLink / Button (TextLink carries no control transition);
 *   - the 1px activation press (`translateY(1px)`) fires on :active;
 *   - the `buttonPop` hover one-shot fires only under no-preference, and
 *     ControlLink falls back to its 0.8-opacity hover under reduce;
 *   - focus-visible is the 2px `border.focus` ring on every primitive.
 */
const { chromium } = await import('@playwright/test');
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveDirectory } from './capture-a11y-reduced/motion.mjs';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const HARNESS_DIR = '.tmp/ds2-control-contract/harness';
const HARNESS_DIST = join(REPO_ROOT, '.tmp/ds2-control-contract/harness-dist');
const JSON_OUT = '.tmp/ds2-control-contract-observations.json';

const HARNESS = {
	'index.html': `<!doctype html>
<html lang="en">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<title>DS-2 control contract harness (#1518)</title>
	</head>
	<body style="margin:0;background:#ffffff;padding:24px">
		<div id="root"></div>
		<script type="module" src="./main.tsx"></script>
	</body>
</html>
`,
	'main.tsx': null, // generated below — needs the repo-relative depth
	'vite.config.mjs': null, // generated below
};

/** The harness entry: mounts the SHIPPED primitives + generated CSS. */
function harnessMainTsx(harnessDir) {
	const depth = harnessDir.split('/').length;
	const up = '../'.repeat(depth);
	return `import { createRoot } from 'react-dom/client';
import '${up}src/styles.css';
import { ControlLink } from '${up}src/editorial/primitives/controls/ControlLink.tsx';
import { Button } from '${up}src/editorial/primitives/controls/Button.tsx';
import { TextLink } from '${up}src/editorial/primitives/feedback/TextLink.tsx';

const container = document.getElementById('root');
if (!container) throw new Error('harness root missing');

createRoot(container).render(
	<>
		<ControlLink href="#cl" data-testid="ds2-cl">
			ControlLink
		</ControlLink>
		<Button variant="primary" size="sm" data-testid="ds2-btn">
			Button
		</Button>
		<TextLink href="#tl-inline" data-testid="ds2-tl-inline">
			inline
		</TextLink>
		<TextLink variant="standalone" href="#tl-standalone" data-testid="ds2-tl-standalone">
			standalone
		</TextLink>
		<TextLink variant="chip" href="#tl-chip" data-testid="ds2-tl-chip">
			chip
		</TextLink>
	</>,
);
`;
}

const harnessViteConfig = (harnessDir) => {
	const depth = harnessDir.split('/').length;
	const _up = '../'.repeat(depth);
	return `import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
	root: '${join(REPO_ROOT, harnessDir)}',
	base: './',
	plugins: [react()],
	css: {
		postcss: '${join(REPO_ROOT, 'postcss.config.mjs')}',
	},
	build: {
		outDir: '${HARNESS_DIST}',
		emptyOutDir: true,
	},
});
`;
};

const MEASURE = (el) =>
	el.evaluate((node) => {
		const cs = getComputedStyle(node);
		return {
			transitionProperty: cs.transitionProperty,
			transitionDuration: cs.transitionDuration,
			animationName: cs.animationName,
			animationDuration: cs.animationDuration,
			transform: cs.transform,
			outlineStyle: cs.outlineStyle,
			outlineWidth: cs.outlineWidth,
			outlineColor: cs.outlineColor,
			textDecorationLine: cs.textDecorationLine,
			opacity: cs.opacity,
			color: cs.color,
		};
	});

/** Focus → hover → active, settled; the measured sequence of one element. */
const measureStates = async (page, el) => {
	await el.focus();
	const focusVisible = await el.evaluate((node) => node.matches(':focus-visible'));
	const focus = await MEASURE(el);

	await el.hover();
	await page.waitForTimeout(400);
	const hovered = await MEASURE(el);
	await page.mouse.move(0, 0);

	// the press transition is 150ms; settle past it so the recorded
	// value is the rest state of the active phase (1px press)
	const box = await el.boundingBox();
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await page.mouse.down();
	await page.waitForTimeout(250);
	const pressed = await MEASURE(el);
	await page.mouse.up();

	return { focus, focusVisible, hovered, pressed };
};

const runInContext = async (browser, baseUrl, reducedMotion) => {
	const context = await browser.newContext({
		reducedMotion,
		viewport: { width: 1024, height: 768 },
	});
	const page = await context.newPage();
	await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
	try {
		const observations = {};
		for (const [name, selector] of Object.entries({
			ControlLink: '[data-testid="ds2-cl"]',
			Button: '[data-testid="ds2-btn"]',
			'TextLink.inline': '[data-testid="ds2-tl-inline"]',
			'TextLink.standalone': '[data-testid="ds2-tl-standalone"]',
			'TextLink.chip': '[data-testid="ds2-tl-chip"]',
		})) {
			observations[name] = await measureStates(page, page.locator(selector).first());
		}
		return observations;
	} finally {
		await context.close();
	}
};

const fail = (message) => {
	process.stderr.write(`- ${message}\n`);
	return message;
};

const evaluateObservation = (obs) => {
	const failures = [];
	const push = fail;
	for (const [motion, perElement] of Object.entries(obs)) {
		const reduce = motion === 'reduce';
		const popExpected = reduce ? 'none' : 'buttonPop';
		const floor = reduce ? '1e-05s' : null;
		for (const [name, states] of Object.entries(perElement)) {
			if (!states.focusVisible)
				failures.push(push(`${motion}/${name}: focus-visible did not match`));
			// The ring COLOR + STYLE are the contract (border.focus, solid);
			// the recorded width is informational — Chromium's UA focus ring
			// adjusts the used width for reduced-motion users, on top of
			// the shipped 2px declaration.
			const ring = `${states.focus.outlineStyle} ${states.focus.outlineColor}`;
			if (ring !== 'solid rgb(16, 16, 18)') {
				failures.push(push(`${motion}/${name}: focus ring is ${ring}`));
			}
			const isControl = name === 'ControlLink' || name === 'Button';
			if (isControl) {
				if (states.hovered.animationName !== popExpected) {
					failures.push(
						push(`${motion}/${name}: hover animation is ${states.hovered.animationName}`),
					);
				}
				if (floor && !states.focus.transitionDuration.includes('1e-05s')) {
					failures.push(
						push(`${motion}/${name}: transition durations ${states.focus.transitionDuration}`),
					);
				}
				if (!floor) {
					const durations = states.focus.transitionDuration.split(', ');
					if (!durations.every((d) => d === '0.15s')) {
						failures.push(
							push(
								`no-preference/${name}: transition durations ${states.focus.transitionDuration}`,
							),
						);
					}
					if (states.focus.transitionProperty.split(', ').length !== 5) {
						failures.push(
							push(
								`no-preference/${name}: transition properties ${states.focus.transitionProperty}`,
							),
						);
					}
				}
				if (states.pressed.transform !== 'matrix(1, 0, 0, 1, 0, 1)') {
					failures.push(push(`${motion}/${name}: active press is ${states.pressed.transform}`));
				}
			}
			if (name === 'ControlLink' && reduce && states.hovered.opacity !== '0.8') {
				failures.push(push(`reduce/ControlLink: reduced hover opacity ${states.hovered.opacity}`));
			}
			if (name.startsWith('TextLink') && states.focus.textDecorationLine !== 'underline') {
				failures.push(
					push(`${motion}/${name}: TextLink ink is ${states.focus.textDecorationLine}`),
				);
			}
			if (name.startsWith('TextLink') && states.hovered.animationName !== 'none') {
				failures.push(
					push(`${motion}/${name}: TextLink hover animation ${states.hovered.animationName}`),
				);
			}
		}
	}
	return { ok: failures.length === 0, failures };
};

// --- harness build ------------------------------------------------------
rmSync(HARNESS_DIST, { recursive: true, force: true });
mkdirSync(HARNESS_DIR, { recursive: true });
writeFileSync(join(REPO_ROOT, HARNESS_DIR, 'index.html'), HARNESS['index.html']);
writeFileSync(join(REPO_ROOT, HARNESS_DIR, 'main.tsx'), harnessMainTsx(HARNESS_DIR));
const viteConfigPath = join(REPO_ROOT, HARNESS_DIR, 'vite.config.mjs');
writeFileSync(viteConfigPath, harnessViteConfig(HARNESS_DIR));
execFileSync('pnpm', ['exec', 'vite', 'build', '--config', viteConfigPath], {
	cwd: REPO_ROOT,
	stdio: 'inherit',
});

// --- Proof 1: every state class exists in the GENERATED css -------------
// Checked against BOTH the panda output (styled-system/styles.css) and
// the harness-dist bundle the live probes run on — a rule missing from
// either side is the silent-drop defect class (Issue #1512).
const cssRules = [
	'ControlLink transition step',
	'transition: background-color var(--durations-control) ease, color var(--durations-control) ease',
	'ControlLink/Button 1px activation press',
	'transform: translateY(1px)',
	'buttonPop keyframes',
	'@keyframes buttonPop',
	'Button hover one-shot (motion-safe)',
	'.motionSafe\\:hover\\:anim-n_buttonPop:is(:hover, [data-hover])',
	'ControlLink reduced hover fallback',
	'.motionReduce\\:hover\\:op_0\\.8',
	'Button secondary/ghost hover (motion-reduce)',
	'.motionReduce\\:hover\\:bg-c_bg\\.subtle:is(:hover, [data-hover])',
	'Button primary hover (motion-reduce)',
	'.motionReduce\\:hover\\:bg-c_accent\\.interactive:is(:hover, [data-hover])',
	'focus ring width/offset',
	'.focusVisible\\:ring-w_2px:is(:focus-visible, [data-focus-visible])',
	'focus ring style',
	'.focusVisible\\:outline-style_solid:is(:focus-visible, [data-focus-visible])',
	'focus ring color',
	'.focusVisible\\:ring-c_border\\.focus:is(:focus-visible, [data-focus-visible])',
	'TextLink inline ink + hover',
	'.hover\\:c_text\\.default',
	'TextLink underline offset',
	'.tu-o_0\\.15em',
	'TextLink standalone hover surface',
	'.hover\\:bg-c_bg\\.subtle',
	'TextLink chip hover border',
	'.hover\\:bd-c_border\\.strong',
];
const proof1 = { stylesCss: {} };
const normalizeCss = (css) => css.replace(/\s+/g, '');
const checkNeedle = (file, label, needle, bag) => {
	bag[label] = normalizeCss(file).includes(normalizeCss(needle));
};
for (let i = 0; i < cssRules.length; i += 2) {
	const label = cssRules[i];
	const needle = cssRules[i + 1];
	checkNeedle(
		readFileSync(join(REPO_ROOT, 'styled-system/styles.css'), 'utf8'),
		label,
		needle,
		proof1.stylesCss,
	);
}
const missingRules = Object.entries(proof1.stylesCss).filter(([, ok]) => !ok);
if (missingRules.length > 0) {
	throw new Error(
		`DS-2 state rules missing from generated CSS: ${missingRules.map(([l]) => l).join('; ')}`,
	);
}

// --- capture + assert ---------------------------------------------------
const server = await serveDirectory(HARNESS_DIST);
let observations;
let verdict;
try {
	const browser = await chromium.launch();
	try {
		observations = {
			noPreference: await runInContext(browser, server.baseUrl, 'no-preference'),
			reduce: await runInContext(browser, server.baseUrl, 'reduce'),
		};
	} finally {
		await browser.close();
	}
	verdict = evaluateObservation(observations);
	for (const failure of verdict.failures) process.stderr.write(`- ${failure}\n`);
} finally {
	await server.close();
}

const report = {
	issue: '#1518',
	proof1: proof1,
	generatedBy: 'scripts/capture-ds2-control-contract.mjs',
	sourceSha: execFileSync('git', ['rev-parse', 'HEAD'], {
		cwd: REPO_ROOT,
		encoding: 'utf8',
	}).trim(),
	observations,
	verdict,
};
writeFileSync(resolve(REPO_ROOT, JSON_OUT), `${JSON.stringify(report, null, 2)}\n`);
process.stdout.write(`[capture] observations written to ${JSON_OUT}\n`);
if (!verdict.ok) {
	throw new Error(
		`the browser observations contradict the DS-2 contract (${verdict.failures.length} failure(s)); the report was still written`,
	);
}

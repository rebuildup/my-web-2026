#!/usr/bin/env node

/**
 * check-reduced-motion — enforce the UNCONDITIONAL-motion contract on
 * the shipped surface (Issue #1534, superseding the Issue #403 opt-out
 * policy).
 *
 * What this gate is for
 * ---------------------
 * The owner's policy is now: every animation plays for every visitor,
 * including environments that report `prefers-reduced-motion: reduce`.
 * The resting document still carries every value and state — that half
 * of the #403 contract is unchanged — but nothing may branch on the
 * preference, emit a `prefers-reduced-motion` media query, or carry a
 * Panda `_motionSafe` / `_motionReduce` condition. This gate is what
 * stops the old machinery from quietly growing back.
 *
 * Every rule corresponds to a form the #403 machinery used:
 *
 *   no-preference-read        `usePrefersReducedMotion`,
 *                             `prefersReducedMotion`,
 *                             `resolveReducedMotion`, `matchMedia(`
 *                             against the reduce query, or any
 *                             `reducedMotion` identifier — the render-
 *                             time half of the opt-out.
 *   no-motion-media-query     `prefers-reduced-motion` inside a media
 *                             query or an emitted `<style>` block —
 *                             the stylesheet half (this also covers
 *                             `src/http/github-profile/motion.ts`,
 *                             whose SVG-embedded CSS had its own
 *                             `@media` kill rule).
 *   no-motion-condition       Panda's `_motionSafe` / `_motionReduce`
 *                             conditions — the utility-class half.
 *   no-motion-hook            `data-motion=` / `data-motion-state=`
 *                             attributes — the hook half. (The
 *                             `data-motion-part` fragment marker is a
 *                             different attribute and is not matched.)
 *   no-preference-contract    `src/editorial/reduced-motion.ts` must
 *                             not exist — the shared contract module
 *                             itself.
 *   no-reduced-motion-floor   `src/styles.css` must not contain a
 *                             `prefers-reduced-motion` block — the
 *                             universal floor that clamped every
 *                             animation, transition and smooth scroll.
 *   no-autoplay-motion-media  autoplaying `<video>` / `<audio>` is
 *                             moving content that starts by itself
 *                             (WCAG 2.2 SC 2.2.2 Pause, Stop, Hide —
 *                             level A). Kept from #403: it is an
 *                             independent obligation, not a
 *                             preference opt-out.
 *
 * What this gate does NOT establish, so a green run is not read as a
 * conformance claim:
 *
 *   - It is a TEXT rule over `src/**` and the stylesheet. It cannot see
 *     motion a dependency produces on its own, and it cannot prove a
 *     browser actually runs the animations — the browser-side half is
 *     `scripts/capture-a11y-reduced/motion.mjs`, which renders a real
 *     surface in Chromium under both `no-preference` and `reduce` and
 *     fails if the two renders differ.
 *   - It says nothing about whether a visitor can *read* the resting
 *     state. WCAG 2.3.3 Animation from Interactions is **AAA**, not
 *     A/AA; the A/AA obligations (state readable without motion —
 *     1.4.13 / 4.1.2 — and the 2.2.2 floor) need human evaluation.
 *     `docs/verification/a11y/README.md` records which claim is
 *     machine-checked and which is not.
 *   - `scripts/**` is out of scope: the capture script has to be able
 *     to NAME the forbidden forms in order to render its evidence.
 *   - Test / story / preview files are exempt — a fixture may name the
 *     preference it emulates.
 *
 * Exit codes: 0 = clean, 1 = violations, 2 = bad input.
 */

import { existsSync, readFileSync, statSync } from 'node:fs';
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

/** The #403 contract module — it must stay deleted. */
export const PREFERENCE_CONTRACT = 'src/editorial/reduced-motion.ts';

/** Path fragments that are generated or framework-owned. */
const SKIP_SEGMENTS = ['routeTree.gen.ts'];

/**
 * Path prefixes exempt from the scan: `src/vendor/` holds vendored
 * third-party code whose output is an SVG image document, not a page
 * surface (see the #403 gate for the same exclusion).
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
	'.preview.ts',
	'.preview.tsx',
];

/** The source pattern that means "this component creates motion". */
export const MOTION_DECLARATION =
	/\banimation\s*:|\banimation(?:Name|Duration|TimingFunction|FillMode|Delay|IterationCount)\s*:/g;

/**
 * Forbidden reduced-motion opt-out forms, applied to comment-stripped
 * source. Each entry is one rule; the `message` explains what the
 * #403 machinery looked like so a violation is actionable.
 */
export const FORBIDDEN_FORMS = [
	{
		rule: 'no-preference-read',
		pattern:
			/\b(?:usePrefersReducedMotion|prefersReducedMotion|resolveReducedMotion)\s*\(|\bmatchMedia\s*\([^)]*prefers-reduced-motion/,
		message:
			'reads the prefers-reduced-motion preference; Issue #1534 removed the opt-out — every animation plays unconditionally',
	},
	{
		rule: 'no-preference-read',
		pattern: /\breducedMotion\b/,
		message:
			'names a reducedMotion identifier; Issue #1534 removed the opt-out — every animation plays unconditionally',
	},
	{
		rule: 'no-preference-read',
		pattern: /\bREDUCED_MOTION(?:_QUERY|_PROP)?\b/,
		message:
			'references the deleted reduced-motion contract constants; Issue #1534 removed the opt-out',
	},
	{
		rule: 'no-motion-media-query',
		pattern: /prefers-reduced-motion/,
		message:
			'contains a prefers-reduced-motion media feature; Issue #1534 removed every reduce opt-out, including SVG-embedded <style> blocks',
	},
	{
		rule: 'no-motion-condition',
		pattern: /\b_motion(?:Safe|Reduce)\b/,
		message:
			'uses a Panda motion-preference condition; Issue #1534 removed the opt-out — declare the animation unconditionally',
	},
	{
		rule: 'no-motion-hook',
		pattern: /\bdata-motion(?:-state)?\s*=/,
		message:
			'writes a data-motion opt-out hook; Issue #1534 removed the hook contract — no element needs one',
	},
];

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
			'machine (both preference contexts render identically animated) + human (focus order and visible ring)',
	},
	{
		sc: '4.1.2 Name, Role, Value',
		level: 'A',
		claim:
			'the counter value is carried by an accessible name, so the animation is decoration over a resting document',
		checkedBy: 'machine (vitest asserts the label) + human (screen-reader pass)',
	},
	{
		sc: '2.3.3 Animation from Interactions',
		level: 'AAA',
		claim:
			'motion triggered by interaction is unconditional by owner policy (Issue #1534); noted as AAA so the A/AA claim is not inflated',
		checkedBy:
			'machine (no opt-out forms exist in src/**; capture renders both preference contexts)',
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

/** A violation record. `wcag` is quoted so the CLI line is self-contained. */
function violation(rule, file, line, snippet, message, wcag) {
	return { rule, file, line, snippet, message, wcag };
}

/** One human-readable line per violation. */
export function formatViolation(entry) {
	return `${entry.file}:${entry.line} [${entry.rule}] ${entry.message} — saw: ${entry.snippet} (WCAG ${entry.wcag})`;
}

/** The source pattern that means "moving content that starts by itself". */
export const AUTOPLAY_MEDIA = /<(?:video|audio)\b[^>]*\bauto(?:Play|play)\b/gs;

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
		if (!compiled.global) break;
		match = compiled.exec(code);
	}
	return found;
}

/**
 * A top-level declaration opens a region — the same boundary the #403
 * gate used, kept so the motion inventory still reports per-component
 * rather than per-file.
 */
const REGION_BOUNDARY =
	/^(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function|const|let|var|class)\s+([A-Za-z0-9_$]+)/gm;

/** Split a source file into the regions the inventory reports. */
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

/** `matchLines` against one region, reported at its line in the file. */
export function matchLinesInRegion(code, region, pattern) {
	return matchLines(region.text, pattern).map((entry) => ({
		...entry,
		index: entry.index + region.start,
		line: lineAt(code, region.start + entry.index),
	}));
}

/**
 * Everything the gate (and the capture artefact) need: the stylesheet
 * state, the per-file findings, and the motion inventory.
 */
export function collectEvidence(directory = SRC_ROOT) {
	const stylesheetPath = join(REPO_ROOT, SHIPPED_STYLESHEET);
	const stylesheetCss = readFileSync(stylesheetPath, 'utf8');
	const stylesheet = {
		file: SHIPPED_STYLESHEET,
		reducedMotionMentions: matchLines(stylesheetCss, /prefers-reduced-motion/g),
	};

	const violations = [];

	// The #403 contract module must stay deleted.
	if (existsSync(join(REPO_ROOT, PREFERENCE_CONTRACT))) {
		violations.push(
			violation(
				'no-preference-contract',
				PREFERENCE_CONTRACT,
				1,
				PREFERENCE_CONTRACT,
				'the shared reduced-motion contract module exists again; Issue #1534 deleted it — motion is unconditional and needs no preference plumbing',
				'2.3.3 Animation from Interactions (AAA)',
			),
		);
	}

	for (const mention of stylesheet.reducedMotionMentions) {
		violations.push(
			violation(
				'no-reduced-motion-floor',
				SHIPPED_STYLESHEET,
				mention.line,
				mention.snippet,
				'the shipped stylesheet still names prefers-reduced-motion; Issue #1534 removed the universal floor and every opt-out',
				'2.3.3 Animation from Interactions (AAA)',
			),
		);
	}

	const files = collectSourceFiles(directory, (scanPath) => !isScanned(scanPath));
	const surfaces = [];
	for (const file of files) {
		const scanPath = toRepoPath(file);
		const code = stripComments(readFileSync(file, 'utf8'));

		for (const form of FORBIDDEN_FORMS) {
			for (const entry of matchLines(code, form.pattern)) {
				violations.push(
					violation(
						form.rule,
						scanPath,
						entry.line,
						entry.snippet,
						form.message,
						'2.3.3 Animation from Interactions (AAA)',
					),
				);
			}
		}

		for (const entry of matchLines(code, AUTOPLAY_MEDIA)) {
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

		for (const region of motionRegions(code)) {
			const motionLines = matchLinesInRegion(code, region, MOTION_DECLARATION);
			if (motionLines.length === 0) continue;
			surfaces.push({
				file: scanPath,
				region: region.name,
				kind: 'keyframe animation',
				declarationLines: motionLines.map((entry) => entry.line),
			});
		}
	}

	violations.sort(
		(a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.rule.localeCompare(b.rule),
	);
	return { stylesheet, surfaces, violations, fileCount: files.length };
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
			`  ${surface.file}#${surface.region} — ${surface.kind} at line(s) ${surface.declarationLines.join(', ')}`,
		);
	}
	lines.push(
		`  ${stylesheet.file} — prefers-reduced-motion mentions: ${stylesheet.reducedMotionMentions.length}`,
	);
	lines.push('');
	lines.push(
		'[a11y:reduced-motion:check] machine-checked: no prefers-reduced-motion opt-outs in src/** (preference reads, media queries, Panda conditions, data-motion hooks, the #403 contract module, the stylesheet floor), no autoplaying media',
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
		process.stderr.write(
			'\n[a11y:reduced-motion:check] unconditional-motion contract violations:\n',
		);
		for (const entry of violations) process.stderr.write(`- ${formatViolation(entry)}\n`);
		process.stderr.write(
			`\n[a11y:reduced-motion:check] ${violations.length} violation(s) — Issue #1534 requires every animation to play under prefers-reduced-motion: reduce\n`,
		);
		return 1;
	}
	process.stdout.write('[a11y:reduced-motion:check] clean\n');
	return 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
	main().then(
		(code) => process.exit(code),
		(error) => {
			process.stderr.write(`check failed: ${error.message}\n`);
			process.exit(2);
		},
	);
}

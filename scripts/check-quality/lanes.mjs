#!/usr/bin/env node
/**
 * `quality-profile.yaml` lanes vs `quality/profile.yaml` gates (Issue #1621).
 *
 * guard's `AG-CI-002` reads only a repository-root `quality-profile.yaml`
 * and requires the `fast` and `integration` lanes to be declared there.
 * This repository keeps its execution contract in `quality/profile.yaml`
 * (`gates.<name>.components`), so the root file declares the lanes and
 * nothing else. That split is only safe while the two name sets agree,
 * which is what this script decides.
 *
 * It reads two committed YAML files and reports names, never values from
 * an environment: the output is status-only.
 *
 * Exit codes: 0 = the lane names and the gate names agree; 1 = they do
 * not, or a file cannot be read; 2 = bad input (unknown option).
 *
 * There is no `--fix`. A mismatch means someone changed a lane name on
 * one side, and which side is correct is a decision, not a rewrite.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const ROOT = new URL('../../', import.meta.url).pathname.replace(/\/$/, '');
export const LANES_PATH = 'quality-profile.yaml';
export const PROFILE_PATH = 'quality/profile.yaml';

/**
 * The `lanes:` / `gates:` child keys of one file, in declaration order.
 *
 * A full YAML parser is not needed and not wanted: the two shapes are a
 * fixed two-level mapping (`<section>:` then `  <name>:`), and a
 * line-based read states exactly what it depends on. A nested block is
 * skipped by indentation, so `gates.fast.components` never leaks in as a
 * lane name.
 */
export function sectionKeys(source, section) {
	const lines = source.split('\n');
	const out = [];
	let inside = false;
	for (const line of lines) {
		if (/^\s*#/.test(line) || line.trim() === '') continue;
		const top = /^([A-Za-z0-9_-]+):\s*$/.exec(line);
		if (top) {
			inside = top[1] === section;
			continue;
		}
		if (!inside) continue;
		const child = /^ {2}([A-Za-z0-9_-]+):/.exec(line);
		if (child) out.push(child[1]);
	}
	return out;
}

/** Compare the two name sets. Returns the list of problems, empty when they agree. */
export function compareLanes(laneNames, gateNames) {
	const problems = [];
	for (const required of ['fast', 'integration']) {
		if (!laneNames.includes(required)) {
			problems.push(`lane \`${required}\` is not declared in ${LANES_PATH}`);
		}
		if (!gateNames.includes(required)) {
			problems.push(`gate \`${required}\` is not declared in ${PROFILE_PATH}`);
		}
	}
	for (const lane of laneNames) {
		if (!gateNames.includes(lane)) {
			problems.push(
				`lane \`${lane}\` in ${LANES_PATH} has no \`gates.${lane}\` in ${PROFILE_PATH}`,
			);
		}
	}
	for (const gate of gateNames) {
		if (!laneNames.includes(gate)) {
			problems.push(
				`\`gates.${gate}\` in ${PROFILE_PATH} is not declared as a lane in ${LANES_PATH}`,
			);
		}
	}
	return problems;
}

function main(argv) {
	const args = argv.slice(2);
	for (const arg of args) {
		if (arg === '--help' || arg === '-h') {
			process.stdout.write(
				'usage: node scripts/check-quality/lanes.mjs\n' +
					'\n' +
					'Compares the lane names in quality-profile.yaml with the gate names\n' +
					'in quality/profile.yaml. Status-only output; exit 1 on drift.\n',
			);
			return 0;
		}
		process.stderr.write(`quality-profile:lanes:check: unexpected argument ${arg}\n`);
		return 2;
	}

	let lanes;
	let profile;
	try {
		lanes = readFileSync(join(ROOT, LANES_PATH), 'utf8');
		profile = readFileSync(join(ROOT, PROFILE_PATH), 'utf8');
	} catch (error) {
		process.stderr.write(`quality-profile:lanes:check: ${error.message}\n`);
		return 1;
	}

	const laneNames = sectionKeys(lanes, 'lanes');
	const gateNames = sectionKeys(profile, 'gates');
	const problems = compareLanes(laneNames, gateNames);

	process.stdout.write(`[quality-profile:lanes] lanes: ${laneNames.join(', ') || '(none)'}\n`);
	process.stdout.write(`[quality-profile:lanes] gates: ${gateNames.join(', ') || '(none)'}\n`);
	if (problems.length > 0) {
		for (const problem of problems) process.stdout.write(`[quality-profile:lanes] ${problem}\n`);
		process.stdout.write(
			`[quality-profile:lanes] FAIL — ${problems.length} disagreement(s); the root file declares lanes only, \`quality/profile.yaml\` owns the components
`,
		);
		return 1;
	}
	process.stdout.write('[quality-profile:lanes] OK — the lane declaration and the gates agree\n');
	return 0;
}

if (process.argv[1]?.endsWith('check-quality/lanes.mjs')) {
	process.exit(main(process.argv));
}

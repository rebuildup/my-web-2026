/**
 * `scripts/check-quality/lanes.mjs` — the lane/gate agreement check (Issue #1621).
 *
 * The check exists because a guard lane declaration and the repository's
 * real gate list live in two files. These tests pin the reading of both
 * shapes and the verdict, including the case that matters: a lane that
 * names no gate, and a gate that no lane declares.
 */

import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { LANES_PATH, PROFILE_PATH, ROOT, compareLanes, sectionKeys } from './lanes.mjs';

const run = promisify(execFile);

test('reads the child keys of one top-level section', () => {
	const source = ['lanes:', '  fast: a', '  integration: b', 'other:', '  nope: c'].join('\n');
	assert.deepEqual(sectionKeys(source, 'lanes'), ['fast', 'integration']);
	assert.deepEqual(sectionKeys(source, 'other'), ['nope']);
	assert.deepEqual(sectionKeys(source, 'missing'), []);
});

test('skips nested blocks and comments, so a component never reads as a lane', () => {
	const source = [
		'gates:',
		'  fast:',
		'    command: x',
		'    components:',
		"      - 'pnpm run format:check'",
		'  integration:',
		'    command: y',
		'# a comment',
		'  release:',
	].join('\n');
	assert.deepEqual(sectionKeys(source, 'gates'), ['fast', 'integration', 'release']);
});

test('agrees when the names match', () => {
	assert.deepEqual(compareLanes(['fast', 'integration'], ['fast', 'integration']), []);
});

test('a missing mandatory lane is a problem, named as such', () => {
	const problems = compareLanes(['fast'], ['fast', 'integration']);
	assert.ok(
		problems.some((p) => p.includes('`integration`') && p.includes(LANES_PATH)),
		`expected a missing-lane problem, got ${JSON.stringify(problems)}`,
	);
});

test('a lane with no gate, and a gate with no lane, are both problems', () => {
	const problems = compareLanes(['fast', 'integration', 'extra'], ['fast', 'integration', 'other']);
	assert.ok(problems.some((p) => p.includes('`extra`') && p.includes(PROFILE_PATH)));
	assert.ok(problems.some((p) => p.includes('gates.other') && p.includes(LANES_PATH)));
});

test('the committed files agree, and the check exits 0 on them', async () => {
	const laneNames = sectionKeys(readFileSync(join(ROOT, LANES_PATH), 'utf8'), 'lanes');
	const gateNames = sectionKeys(readFileSync(join(ROOT, PROFILE_PATH), 'utf8'), 'gates');
	assert.deepEqual(compareLanes(laneNames, gateNames), []);

	const script = fileURLToPath(new URL('./lanes.mjs', import.meta.url));
	const { stdout } = await run(process.execPath, [script]);
	assert.match(stdout, /\[quality-profile:lanes\] OK/);
});

test('an unknown argument is bad input (exit 2), never a pass', async () => {
	const script = fileURLToPath(new URL('./lanes.mjs', import.meta.url));
	await assert.rejects(run(process.execPath, [script, '--fix']), (error) => error.code === 2);
});

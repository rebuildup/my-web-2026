import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

/**
 * §29.21 token/implementation split. The workerd test pool has no
 * real filesystem, so this source-level invariant runs under the
 * conventional `scripts/*.test.mjs` node suite instead.
 */
test('renderer has no private type overrides', () => {
	const bands = read('src/http/github-profile/data/bands.ts');
	assert.doesNotMatch(bands, /\bls:/, 'tracking must come from a role, not a call site');
	assert.doesNotMatch(bands, /heroNumWidth/, 'the second numeral-width table was removed');
	assert.doesNotMatch(bands, /font-size="\d+"/, 'font size must come from the ladder');
});

test('the old out-of-scale hero number is gone', () => {
	const design = read('src/http/github-profile/render/design.ts');
	assert.doesNotMatch(design, /size: 50\b/);
	assert.doesNotMatch(design, /msize: 40\b/);
	assert.match(design, /heroNum: \{ tier: 5, weight: 700, tabular: true \}/);
});

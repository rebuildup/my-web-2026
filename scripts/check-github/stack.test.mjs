import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { STACK_SECTIONS } from '../../src/routes/profiles/stack.ts';

test('each stack evidence URL points to main and matches a path in the candidate tree', () => {
	const entries = execFileSync('git', ['ls-tree', '-r', '-t', '-z', 'HEAD'], {
		cwd: new URL('../../', import.meta.url),
		encoding: 'utf8',
	});
	const trackedPaths = new Map();
	for (const entry of entries.split('\0').filter(Boolean)) {
		const tab = entry.indexOf('\t');
		const [, kind] = entry.slice(0, tab).split(' ');
		trackedPaths.set(entry.slice(tab + 1), kind);
	}
	const evidence = STACK_SECTIONS.flatMap(({ items }) => items.flatMap((item) => item.evidence));
	assert.ok(evidence.length > 0, 'no evidence URLs were checked');
	const mismatches = [];
	for (const { href } of evidence) {
		const match = href.match(
			/^https:\/\/github\.com\/rebuildup\/my-web-2026\/(blob|tree)\/main\/([^?#]+)$/,
		);
		if (!match || trackedPaths.get(decodeURIComponent(match[2]).replace(/\/$/, '')) !== match[1]) {
			mismatches.push(href);
		}
	}
	assert.deepEqual(mismatches, [], 'evidence URL does not match the tracked tree');
});

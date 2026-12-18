import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';

import { loadClosureLedger } from './closure-ledger.mjs';

const roots = [];

function fixture(files) {
	const root = mkdtempSync(join(tmpdir(), 'closure-ledger-'));
	roots.push(root);
	for (const [name, value] of Object.entries(files)) {
		const path = join(root, name);
		mkdirSync(dirname(path), { recursive: true });
		writeFileSync(path, typeof value === 'string' ? value : JSON.stringify(value));
	}
	return root;
}

function jsonlDir(entries) {
	return {
		'meta.json': meta,
		'entries.jsonl': `${entries.map((item) => JSON.stringify(item)).join('\n')}\n`,
	};
}

after(() => {
	for (const root of roots) rmSync(root, { recursive: true, force: true });
});

const meta = {
	schemaVersion: 2,
	purpose: 'test',
	audit: { windows: [{ id: 'tracked', from: '2026-11-01', to: null, population: null }] },
};

const entry = (issue) => ({
	issue,
	title: `issue ${issue}`,
	closedAt: '2026-12-01',
	window: 'tracked',
	state: 'partial',
	closure: 'unsupported',
	evidence: ['#1'],
	recordedBy: 'agent',
	ownerConfirmation: 'unconfirmed',
});

test('a directory record assembles meta + jsonl entries sorted by issue', () => {
	const root = fixture(jsonlDir([entry(20), entry(3)]));
	const { value, error } = loadClosureLedger(root);
	assert.equal(error, undefined);
	assert.equal(value.audit.windows[0].id, 'tracked');
	assert.deepEqual(
		value.entries.map((item) => item.issue),
		[3, 20],
	);
});

test('blank lines in the entry log are ignored', () => {
	const root = fixture({
		'meta.json': meta,
		'entries.jsonl': `\n${JSON.stringify(entry(4))}\n\n${JSON.stringify(entry(9))}\n`,
	});
	const { value, error } = loadClosureLedger(root);
	assert.equal(error, undefined);
	assert.deepEqual(
		value.entries.map((item) => item.issue),
		[4, 9],
	);
});

test('a single-file record still loads (legacy --record shape)', () => {
	const root = fixture({ 'ledger.json': { ...meta, entries: [entry(7)] } });
	const { value, error } = loadClosureLedger(join(root, 'ledger.json'));
	assert.equal(error, undefined);
	assert.equal(value.entries.length, 1);
	assert.equal(value.entries[0].issue, 7);
});

test('a duplicated issue in the log fails closed (union-merge guard)', () => {
	const root = fixture(jsonlDir([entry(5), entry(5)]));
	const { error } = loadClosureLedger(root);
	assert.match(error, /duplicate entry for issue 5/);
});

test('a malformed line fails closed with its line number', () => {
	const root = fixture({
		'meta.json': meta,
		'entries.jsonl': `${JSON.stringify(entry(1))}\n{bad json\n`,
	});
	const { error } = loadClosureLedger(root);
	assert.match(error, /entries\.jsonl:2/);
});

test('an entry without an integer issue fails closed', () => {
	const root = fixture({
		'meta.json': meta,
		'entries.jsonl': `${JSON.stringify({ title: 'no issue' })}\n`,
	});
	const { error } = loadClosureLedger(root);
	assert.match(error, /entry\.issue must be an integer/);
});

test('a directory without meta.json is unusable input', () => {
	const root = fixture({ 'entries.jsonl': `${JSON.stringify(entry(1))}\n` });
	const { error } = loadClosureLedger(root);
	assert.match(error, /meta\.json/);
});

test('an unexpected child in the record directory is rejected', () => {
	const root = fixture({ ...jsonlDir([entry(2)]), 'extra.json': '{}' });
	const { error } = loadClosureLedger(root);
	assert.match(error, /holds only meta\.json and entries\.jsonl/);
});

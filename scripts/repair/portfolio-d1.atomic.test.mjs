import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { it } from 'node:test';
import * as repair from './portfolio-d1.mjs';

const schema = readFileSync(
	new URL('../../migrations/0007_portfolio.sql', import.meta.url),
	'utf8',
);
const context = { target: 'local', snapshotDigest: '1'.repeat(64) };
const changes = ['a', 'b'].flatMap((id) => [
	{ table: 'portfolio_media', id: `${id}0`, column: 'is_cover', from: 1, to: 0 },
	{ table: 'portfolio_media', id: `${id}1`, column: 'is_cover', from: 0, to: 1 },
	{ table: 'portfolio_media', id: `${id}1`, column: 'display_order', from: 1, to: 0 },
]);
function fixture(t) {
	const db = new DatabaseSync(':memory:');
	t.after(() => db.close());
	db.exec(schema);
	for (const id of ['a', 'b', 'unrelated']) {
		db.prepare(
			'INSERT INTO portfolio_project(id,slug,title,summary,role,period_start,created_at,updated_at) VALUES(?,?,?,?,?,1,1,1)',
		).run(id, `work-${id}`, id, 'sample', 'original role');
		for (const n of [0, 1, 2]) {
			db.prepare(
				"INSERT INTO portfolio_media(id,project_id,r2_key,content_type,alt,is_cover,display_order,created_at) VALUES(?,?,?,'image/png','title',?,?,1)",
			).run(id + n, id, `portfolio/${id}/${n}.png`, Number(n === 0), n);
		}
		db.prepare(
			"INSERT INTO portfolio_link(id,project_id,kind,url,created_at) VALUES(?,?,'repo','https://example.org',1)",
		).run(id, id);
	}
	return db;
}
function read(db) {
	return ['portfolio_project', 'portfolio_media', 'portfolio_link'].flatMap((table) =>
		db
			.prepare(`SELECT * FROM ${table} ORDER BY id`)
			.all()
			.map((values) => ({ table, values: { ...values } })),
	);
}
// Reproduce D1 batch's transaction boundary; the generated SQL itself
// must not contain transaction control statements.
function batch(db, statements) {
	db.exec('BEGIN');
	try {
		const results = statements.map((sql, index) => {
			const stmt = db.prepare(sql);
			if (sql.startsWith('SELECT ')) {
				stmt.all();
				return { index, success: true, changes: 0 };
			}
			return { index, success: true, changes: stmt.run().changes };
		});
		db.exec('COMMIT');
		return results;
	} catch (error) {
		db.exec('ROLLBACK');
		throw error;
	}
}
const subject = (rows) => repair.buildGuardedBatch(changes, rows);

it('the original zero-row UPDATE commits its neighbours even inside one transaction', (t) => {
	const db = fixture(t);
	db.exec("UPDATE portfolio_media SET display_order=9 WHERE id='b1'");
	const before = read(db);
	const counts = batch(db, changes.map(repair.buildGuardedUpdate));
	assert.deepEqual(
		counts.map((x) => x.changes),
		[1, 1, 1, 1, 1, 0],
	);
	assert.notDeepEqual(read(db), before);
});

for (const id of ['a', 'b']) {
	for (const [reason, sql] of [
		['cover', `UPDATE portfolio_media SET is_cover=0 WHERE id='${id}0'`],
		['order', `UPDATE portfolio_media SET display_order=9 WHERE id='${id}1'`],
		['owner', `UPDATE portfolio_media SET project_id='unrelated' WHERE id='${id}1'`],
		['key on an unchanged row', `UPDATE portfolio_media SET r2_key='another' WHERE id='${id}2'`],
		['member', `DELETE FROM portfolio_media WHERE id='${id}2'`],
		['added media', `UPDATE portfolio_media SET project_id='${id}' WHERE id='unrelated1'`],
		['missing row', `DELETE FROM portfolio_media WHERE id='${id}1'`],
		['project identity', `UPDATE portfolio_project SET slug='changed' WHERE id='${id}'`],
		['visibility', `UPDATE portfolio_project SET visibility='draft' WHERE id='${id}'`],
		['publication', `UPDATE portfolio_project SET status='archived' WHERE id='${id}'`],
		['reused id', `UPDATE portfolio_project SET created_at=3 WHERE id='${id}'`],
	]) {
		it(`stale ${id} ${reason} leaves all three tables intact`, (t) => {
			const db = fixture(t);
			const plan = subject(read(db));
			db.exec(sql);
			const raced = read(db);
			assert.throws(() => batch(db, plan), /overflow/);
			assert.deepEqual(read(db), raced);
		});
	}
}
it('a no-op introduced inside the batch also rolls back the preceding work', (t) => {
	const db = fixture(t);
	db.exec(
		"CREATE TRIGGER refuse BEFORE UPDATE OF display_order ON portfolio_media WHEN OLD.id='b1' BEGIN SELECT RAISE(IGNORE); END",
	);
	const before = read(db);
	assert.throws(() => batch(db, subject(before)), /overflow/);
	assert.deepEqual(read(db), before);
});
it('every returned statement must be present exactly once and in order', (t) => {
	const db = fixture(t);
	const statements = subject(read(db));
	const results = batch(db, statements);
	assert.equal(repair.verifyBatchCounts({ results, statements }).ok, true);
	for (const bad of [
		results.slice(0, 1),
		results.slice(1),
		[...results, results[0]],
		results.toReversed(),
		results.with(0, undefined),
		results.with(0, { ...results[0], success: false }),
		results.with(0, { ...results[0], changes: null }),
	]) {
		assert.equal(repair.verifyBatchCounts({ results: bad, statements }).ok, false);
	}
});

function executeRepair(db) {
	const before = read(db);
	const statements = subject(before);
	const receipt = repair.buildRepairReceipt({ ...context, rows: before, changes });
	const results = batch(db, statements);
	assert.equal(repair.verifyBatchCounts({ results, statements }).ok, true);
	const expectedCovers = ['a', 'b'].map((id) => ({
		slug: `work-${id}`,
		expectedCover: `portfolio/${id}/1.png`,
	}));
	assert.equal(
		repair.verifyApplyOutcome({ before, after: read(db), expectedChanges: changes, expectedCovers })
			.ok,
		true,
	);
	return receipt;
}
it('two complete changes and their reverse round trip without assigning untouched columns', (t) => {
	const db = fixture(t);
	const before = read(db);
	const receipt = executeRepair(db);
	const statements = repair.buildRollbackStatements(JSON.parse(JSON.stringify(receipt)), context);
	const results = batch(db, statements);
	assert.equal(repair.verifyBatchCounts({ results, statements }).ok, true);
	assert.deepEqual(read(db), before);
	assert.throws(() => batch(db, statements), /overflow/);
	assert.deepEqual(read(db), before);
});
it('compensation leaves unrelated columns, projects and links exactly as edited', (t) => {
	const db = fixture(t);
	const before = read(db);
	const receipt = executeRepair(db);
	db.exec(
		"UPDATE portfolio_media SET caption='updated' WHERE id='a1'; UPDATE portfolio_project SET title='new' WHERE id='unrelated'; UPDATE portfolio_link SET label='renamed' WHERE id='a'",
	);
	const edits = read(db);
	const unexpected = repair.verifyApplyOutcome({ before, after: edits, expectedChanges: changes });
	assert.equal(unexpected.ok, false);
	assert.equal(unexpected.changes.length, changes.length + 3);
	batch(db, repair.buildRollbackStatements(receipt, context));
	for (const row of before) {
		if (row.values.id === 'a1') row.values.caption = 'updated';
		if (row.table === 'portfolio_project' && row.values.id === 'unrelated')
			row.values.title = 'new';
		if (row.table === 'portfolio_link' && row.values.id === 'a') row.values.label = 'renamed';
	}
	assert.deepEqual(read(db), before);
});
for (const sql of [
	"UPDATE portfolio_media SET display_order=9 WHERE id='a1'",
	"UPDATE portfolio_media SET is_cover=0 WHERE id='b1'",
	"UPDATE portfolio_media SET project_id='unrelated' WHERE id='b2'",
	"UPDATE portfolio_media SET r2_key='replacement' WHERE id='a0'",
	"DELETE FROM portfolio_media WHERE id='a0'",
	"UPDATE portfolio_project SET visibility='unlisted' WHERE id='a'",
]) {
	it(`rollback rejects a concurrent edit: ${sql}`, (t) => {
		const db = fixture(t);
		const receipt = executeRepair(db);
		const inverse = repair.buildRollbackStatements(receipt, context);
		db.exec(sql);
		const before = read(db);
		assert.throws(() => batch(db, inverse), /overflow/);
		assert.deepEqual(read(db), before);
	});
}
it('checks the target, database, source, receipt contents and format before rollback', (t) => {
	const db = fixture(t);
	const receipt = executeRepair(db);
	const before = read(db);
	for (const invalid of [
		{ ...context, target: 'production' },
		{ ...context, snapshotDigest: '2'.repeat(64) },
	]) {
		assert.throws(() => repair.buildRollbackStatements(receipt, invalid));
	}
	for (const invalid of [
		{ rows: before },
		{ pending: receipt },
		{ ...receipt, version: 1 },
		{ ...receipt, database: 'another' },
		{ ...receipt, pins: receipt.pins.slice(1) },
		{ ...receipt, changes: changes.slice(1) },
		{ ...receipt, changes: changes.with(0, { ...changes[0], column: 'project_id' }) },
	]) {
		assert.throws(() => repair.buildRollbackStatements(invalid, context));
	}
	assert.deepEqual(read(db), before);
});
it('general repairs preserve adjacent edits even when several columns share one project', (t) => {
	const db = fixture(t);
	const before = read(db);
	const edits = [
		{ table: 'portfolio_project', id: 'a', column: 'role', from: 'original role', to: '' },
		{ table: 'portfolio_project', id: 'a', column: 'facets', from: '[]', to: '["video"]' },
	];
	const receipt = repair.buildRepairReceipt({ ...context, rows: before, changes: edits });
	batch(db, repair.buildGuardedBatch(edits, before));
	db.exec("UPDATE portfolio_project SET summary='editor' WHERE id='a'");
	batch(db, repair.buildRollbackStatements(receipt, context));
	before.find((x) => x.table === 'portfolio_project' && x.values.id === 'a').values.summary =
		'editor';
	assert.deepEqual(read(db), before);
});

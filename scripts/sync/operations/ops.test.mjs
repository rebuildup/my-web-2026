import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, it } from 'node:test';
import {
	parsePublicationRecords,
	parseSnapshot,
	publicationDigest,
	publishedRecords,
} from '../../../src/portfolio/notion/contract.ts';
import { acquireSyncLock, isTransientStatus, pushWithRetry } from './ops.mjs';
import { publicationStatus, refresh, runSlot, scheduledSlot } from './portfolio.mjs';

const dirs = [];
function lockPath() {
	const dir = mkdtempSync(join(tmpdir(), 'sync-ops-'));
	dirs.push(dir);
	return join(dir, 'x.lock');
}
afterEach(() => {
	for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('acquireSyncLock', () => {
	it('grants the lock once and refuses a second live holder', () => {
		const path = lockPath();
		const first = acquireSyncLock(path, { label: 't' });
		assert.ok(first);
		assert.equal(acquireSyncLock(path, { label: 't' }), null);
		first.release();
		const third = acquireSyncLock(path, { label: 't' });
		assert.ok(third);
		third.release();
	});

	it('reclaims a lock whose pid is dead', () => {
		const path = lockPath();
		writeFileSync(
			path,
			`${JSON.stringify({ pid: 99999999, startedAt: new Date().toISOString() })}\n`,
		);
		const lock = acquireSyncLock(path, { label: 't' });
		assert.ok(lock, 'dead-pid lock must be reclaimed');
		lock.release();
	});

	it('reclaims a lock older than the stale window even with a live pid', () => {
		const path = lockPath();
		writeFileSync(
			path,
			`${JSON.stringify({
				pid: process.pid,
				startedAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
			})}\n`,
		);
		const lock = acquireSyncLock(path, { staleMs: 60_000, label: 't' });
		assert.ok(lock);
		lock.release();
	});

	it('lock file records pid and label', () => {
		const path = lockPath();
		const lock = acquireSyncLock(path, { label: 'my-sync' });
		const info = JSON.parse(readFileSync(path, 'utf8'));
		assert.equal(info.pid, process.pid);
		assert.equal(info.label, 'my-sync');
		lock.release();
	});
});

describe('isTransientStatus', () => {
	it('retries 429 and 5xx only', () => {
		assert.equal(isTransientStatus(429), true);
		assert.equal(isTransientStatus(500), true);
		assert.equal(isTransientStatus(503), true);
		assert.equal(isTransientStatus(413), false);
		assert.equal(isTransientStatus(401), false);
		assert.equal(isTransientStatus(200), false);
	});
});

describe('pushWithRetry', () => {
	const okRes = () => new Response('{}', { status: 200 });

	it('returns the first successful response without retrying', async () => {
		let calls = 0;
		const realFetch = globalThis.fetch;
		globalThis.fetch = async () => {
			calls += 1;
			return new Response('{}', { status: 200 });
		};
		try {
			const res = await pushWithRetry(
				'https://x.test/',
				{ method: 'PUT' },
				{
					retries: 3,
					backoffMs: 1,
					sleep: async () => {},
				},
			);
			assert.equal(res.status, 200);
			assert.equal(calls, 1);
		} finally {
			globalThis.fetch = realFetch;
		}
	});

	it('throws immediately on a non-transient status', async () => {
		// A 413 must NOT be retried — the request itself is too large.
		let calls = 0;
		const realFetch = globalThis.fetch;
		globalThis.fetch = async () => {
			calls += 1;
			return new Response('too large', { status: 413 });
		};
		try {
			const res = await pushWithRetry(
				'https://x.test/',
				{},
				{
					retries: 3,
					backoffMs: 1,
					sleep: async () => {},
				},
			);
			assert.equal(res.status, 413);
			assert.equal(calls, 1);
		} finally {
			globalThis.fetch = realFetch;
		}
	});

	it('retries transient statuses then throws the last error', async () => {
		let calls = 0;
		const realFetch = globalThis.fetch;
		globalThis.fetch = async () => {
			calls += 1;
			return new Response('err', { status: 503 });
		};
		try {
			await assert.rejects(
				pushWithRetry(
					'https://x.test/',
					{},
					{
						retries: 2,
						backoffMs: 1,
						sleep: async () => {},
					},
				),
				/503/,
			);
			assert.equal(calls, 3); // initial + 2 retries
		} finally {
			globalThis.fetch = realFetch;
		}
	});

	it('retries a transient failure then succeeds', async () => {
		let calls = 0;
		const realFetch = globalThis.fetch;
		globalThis.fetch = async () => {
			calls += 1;
			return calls === 1 ? new Response('err', { status: 502 }) : okRes();
		};
		try {
			const res = await pushWithRetry(
				'https://x.test/',
				{},
				{
					retries: 2,
					backoffMs: 1,
					sleep: async () => {},
				},
			);
			assert.equal(res.status, 200);
			assert.equal(calls, 2);
		} finally {
			globalThis.fetch = realFetch;
		}
	});
});

const repoJson = (path) =>
	JSON.parse(readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8'));

const approved = (() => {
	const selection = repoJson('src/i18n/router/publication.json').projects;
	return parseSnapshot(repoJson('src/portfolio/notion/snapshot.json'))?.records.filter((r) =>
		selection.includes(r.slug),
	);
})();

const bundleDigest = async () => {
	const records = publishedRecords(approved, approved);
	assert.ok(records);
	return publicationDigest(records);
};

// A generation label computed exactly the way `validated` computes it:
// schema-parse first, then digest — never over hand-built record
// literals whose key order the parser may normalize.
const labelFor = async (records) => {
	const parsed = parsePublicationRecords(JSON.parse(JSON.stringify(records)));
	assert.ok(parsed);
	return publicationDigest(parsed);
};

const edit = (title, mark) => (records) =>
	records.map((r, i) =>
		i === 0 ? { ...r, title, body: [...r.body, { type: 'paragraph', markdown: mark }] } : r,
	);

function publicationStore() {
	const db = new DatabaseSync(':memory:');
	db.exec(
		readFileSync(
			new URL('../../../migrations/0015_portfolio_publication.sql', import.meta.url),
			'utf8',
		),
	);
	const read = () => db.prepare('SELECT * FROM portfolio_publication WHERE id=1').get();
	const publish = ({ sql, params }) => db.prepare(sql).run(...params);
	const ingest = edit('Updated', 'First edit');
	return { read, publish, ingest, verify: async () => {} };
}

describe('scheduledSlot', () => {
	it('maps UTC times to the 00:25 / 12:25 UTC slots', () => {
		assert.equal(scheduledSlot(new Date('2026-01-02T00:24:00.000Z')), '2026-01-01T12:25:00.000Z');
		assert.equal(scheduledSlot(new Date('2026-01-02T00:25:00.000Z')), '2026-01-02T00:25:00.000Z');
		assert.equal(scheduledSlot(new Date('2026-01-02T12:24:00.000Z')), '2026-01-02T00:25:00.000Z');
		assert.equal(scheduledSlot(new Date('2026-01-02T12:25:00.000Z')), '2026-01-02T12:25:00.000Z');
	});

	it('a sleep crossing the day boundary lands on the next day slot', () => {
		const before = scheduledSlot(new Date('2026-03-10T14:30:00.000Z')); // 23:30 JST
		const after = scheduledSlot(new Date('2026-03-11T01:00:00.000Z')); // 10:00 JST next day
		assert.equal(before, '2026-03-10T12:25:00.000Z');
		assert.equal(after, '2026-03-11T00:25:00.000Z');
		assert.notEqual(before, after);
	});
});

describe('portfolio refresh publication', () => {
	it('identity ingest on an empty store reports unchanged and writes no row', async () => {
		const store = publicationStore();
		const result = await refresh({
			read: store.read,
			ingest: (records) => records,
			publish: store.publish,
			verify: store.verify,
		});
		assert.equal(result.result, 'unchanged');
		assert.equal(result.revision, 0);
		assert.equal(result.generation, await bundleDigest());
		assert.equal(store.read(), undefined);
	});

	it('an edit publishes revision 1 whose digest and previous generation verify', async () => {
		const store = publicationStore();
		const result = await refresh({
			read: store.read,
			ingest: store.ingest,
			publish: store.publish,
			verify: store.verify,
		});
		assert.equal(result.result, 'published');
		assert.equal(result.revision, 1);
		const row = store.read();
		assert.equal(row.revision, 1);
		assert.equal(row.generation, result.generation);
		const records = publishedRecords(JSON.parse(row.payload), approved);
		assert.ok(records);
		assert.equal(records[0].title, 'Updated');
		assert.equal(await publicationDigest(records), row.generation);
		assert.equal(row.previous_generation, await bundleDigest());
		const previous = publishedRecords(JSON.parse(row.previous_payload), approved);
		assert.ok(previous);
		assert.equal(await publicationDigest(previous), row.previous_generation);
	});

	it('an identity repeat is unchanged and does not publish again', async () => {
		const store = publicationStore();
		await refresh({
			read: store.read,
			ingest: store.ingest,
			publish: store.publish,
			verify: store.verify,
		});
		let publishes = 0;
		const result = await refresh({
			read: store.read,
			ingest: (records) => records,
			publish: async (statement) => {
				publishes += 1;
				return store.publish(statement);
			},
			verify: store.verify,
		});
		assert.equal(result.result, 'unchanged');
		assert.equal(result.revision, 1);
		assert.equal(publishes, 0);
		assert.equal(store.read().revision, 1);
	});

	it('rollback restores the previous generation at the next revision', async () => {
		const store = publicationStore();
		const deps = {
			read: store.read,
			ingest: store.ingest,
			publish: store.publish,
			verify: store.verify,
		};
		const first = await refresh(deps);
		const restored = await refresh({ ...deps, rollback: true });
		assert.equal(restored.result, 'restored');
		assert.equal(restored.revision, 2);
		assert.equal(restored.generation, await bundleDigest());
		const row = store.read();
		assert.equal(row.revision, 2);
		assert.equal(row.generation, restored.generation);
		assert.equal(row.previous_generation, first.generation);
		assert.notEqual(row.previous_generation, row.generation);
	});

	it('rollback stays reachable while delivery persistently serves the wrong generation', async () => {
		const store = publicationStore();
		const deps = {
			read: store.read,
			ingest: store.ingest,
			publish: store.publish,
			verify: store.verify,
		};
		const published = await refresh(deps);
		assert.equal(published.result, 'published');
		// Delivery keeps serving the pre-edit generation: every verify of
		// the recorded generation fails, which is the incident rollback
		// exists for.
		const serving = await bundleDigest();
		const staleVerify = async (generation) => {
			if (generation !== serving) throw new Error('generation');
		};
		await assert.rejects(
			refresh({
				read: store.read,
				ingest: (records) => records,
				publish: store.publish,
				verify: staleVerify,
			}),
			/generation/,
		);
		assert.equal(store.read().revision, 1);
		const restored = await refresh({ ...deps, verify: staleVerify, rollback: true });
		assert.equal(restored.result, 'restored');
		assert.equal(restored.revision, 2);
		assert.equal(restored.generation, serving);
		const row = store.read();
		assert.equal(row.generation, serving);
		assert.equal(row.previous_generation, published.generation);
	});

	it('rebases a generation the current bundle no longer approves', async () => {
		const store = publicationStore();
		// A generation written under an older deployment's approved set:
		// the payload carries a link destination this bundle never
		// approved, so `publishedRecords` refuses it.
		const staleRecords = approved.map((record, index) =>
			index === 0
				? {
						...record,
						links: [
							...record.links,
							{
								kind: 'other',
								label: null,
								url: 'https://stale-deployment.example.com/old',
								displayOrder: 99,
							},
						],
					}
				: record,
		);
		const staleGeneration = await labelFor(staleRecords);
		store.publish({
			sql: `INSERT INTO portfolio_publication(id,revision,generation,payload,published_at,previous_generation,previous_payload)
				VALUES(1,1,?,?,?,?,?)`,
			params: [staleGeneration, JSON.stringify(staleRecords), new Date().toISOString(), null, null],
		});
		const deps = {
			read: store.read,
			ingest: (records) => records,
			publish: store.publish,
			verify: store.verify,
		};
		const rebased = await refresh(deps);
		assert.equal(rebased.result, 'published');
		assert.equal(rebased.rebased, true);
		assert.equal(rebased.revision, 2);
		assert.equal(rebased.generation, await bundleDigest());
		const row = store.read();
		// The stale payload must not become the rollback target: the
		// bundle baseline this release approves does.
		assert.equal(row.previous_generation, await bundleDigest());
		const previous = publishedRecords(JSON.parse(row.previous_payload), approved);
		assert.ok(previous);
		// The row is healed: the next slot reports unchanged.
		const next = await refresh(deps);
		assert.equal(next.result, 'unchanged');
		assert.equal(next.revision, 2);
	});

	it('refuses to rebase a rule-rejected payload whose label does not match its digest', async () => {
		const store = publicationStore();
		// Rule-rejected AND label-corrupt is corruption, not an old
		// generation: rebase must not paper over a payload whose
		// stored digest does not describe its own content.
		const staleRecords = approved.map((record, index) =>
			index === 0
				? {
						...record,
						links: [
							...record.links,
							{
								kind: 'other',
								label: null,
								url: 'https://stale-deployment.example.com/old',
								displayOrder: 99,
							},
						],
					}
				: record,
		);
		store.publish({
			sql: `INSERT INTO portfolio_publication(id,revision,generation,payload,published_at,previous_generation,previous_payload)
				VALUES(1,1,?,?,?,?,?)`,
			params: [
				`sha256:${'0'.repeat(64)}`,
				JSON.stringify(staleRecords),
				new Date().toISOString(),
				null,
				null,
			],
		});
		await assert.rejects(
			refresh({
				read: store.read,
				ingest: (records) => records,
				publish: store.publish,
				verify: store.verify,
			}),
			/digest/,
		);
		assert.equal(store.read().revision, 1);
	});

	it('rollback restores the previous generation even when the current label is corrupt', async () => {
		const store = publicationStore();
		const deps = {
			read: store.read,
			ingest: store.ingest,
			publish: store.publish,
			verify: store.verify,
		};
		const first = await refresh(deps);
		assert.equal(first.result, 'published');
		// Corrupt ONLY the stored label: the payload is untouched, so
		// the digest no longer matches `generation`. Rollback exists
		// for exactly this row — the corrupt current generation is
		// carried forward verbatim as the next rollback target.
		const corrupt = `sha256:${'f'.repeat(64)}`;
		store.publish({
			sql: 'UPDATE portfolio_publication SET generation=? WHERE id=1',
			params: [corrupt],
		});
		const restored = await refresh({ ...deps, rollback: true });
		assert.equal(restored.result, 'restored');
		assert.equal(restored.revision, 2);
		assert.equal(restored.generation, await bundleDigest());
		const row = store.read();
		assert.equal(row.generation, restored.generation);
		assert.equal(row.previous_generation, corrupt);
	});

	it('verifies the generation the reader actually serves before publishing', async () => {
		const store = publicationStore();
		const deps = (ingest) => ({
			read: store.read,
			ingest,
			publish: store.publish,
			verify: store.verify,
		});
		await refresh(deps(edit('First', 'one')));
		await refresh(deps(edit('Second', 'two')));
		// The reader serves `previous` (the First generation) once the
		// current payload is rule-rejected — the pre-publish check must
		// name THAT generation, not the bundle baseline the rebase is
		// about to write, or every slot would stall on a generation
		// delivery correctly never serves yet.
		const servedLabel = store.read().previous_generation;
		assert.ok(servedLabel);
		const staleRecords = approved.map((record, index) =>
			index === 0
				? {
						...record,
						links: [
							...record.links,
							{
								kind: 'other',
								label: null,
								url: 'https://stale-deployment.example.com/old',
								displayOrder: 99,
							},
						],
					}
				: record,
		);
		store.publish({
			sql: 'UPDATE portfolio_publication SET generation=?,payload=? WHERE id=1',
			params: [await labelFor(staleRecords), JSON.stringify(staleRecords)],
		});
		const verifyCalls = [];
		const rebased = await refresh({
			read: store.read,
			ingest: (records) => records,
			publish: store.publish,
			verify: async (generation) => {
				verifyCalls.push(generation);
			},
		});
		assert.equal(rebased.result, 'published');
		assert.equal(rebased.rebased, true);
		assert.deepEqual(verifyCalls, [servedLabel, await bundleDigest()]);
	});

	it('still refuses a payload whose digest does not match its label', async () => {
		const store = publicationStore();
		// Valid records under a wrong generation label is corruption,
		// not a stale policy: rebase must not paper over it.
		store.publish({
			sql: `INSERT INTO portfolio_publication(id,revision,generation,payload,published_at,previous_generation,previous_payload)
				VALUES(1,1,?,?,?,?,?)`,
			params: [
				`sha256:${'0'.repeat(64)}`,
				JSON.stringify(approved),
				new Date().toISOString(),
				null,
				null,
			],
		});
		await assert.rejects(
			refresh({
				read: store.read,
				ingest: (records) => records,
				publish: store.publish,
				verify: store.verify,
			}),
			/digest/,
		);
		assert.equal(store.read().revision, 1);
	});

	it('a captured stale UPDATE cannot undo later revisions, even across ABA', async () => {
		const store = publicationStore();
		const calls = [];
		const publish = async (statement) => {
			calls.push(statement);
			return store.publish(statement);
		};
		const deps = (ingest, rollback = false) => ({
			read: store.read,
			ingest,
			publish,
			verify: store.verify,
			rollback,
		});
		const first = await refresh(deps(edit('First', 'one')));
		const second = await refresh(deps(edit('Second', 'two')));
		const back = await refresh(deps(edit('unused', 'x'), true));
		const forth = await refresh(deps(edit('unused', 'x'), true));
		assert.equal(first.result, 'published');
		assert.equal(second.result, 'published');
		assert.equal(back.result, 'restored');
		assert.equal(forth.result, 'restored');
		assert.equal(forth.revision, 4);
		// ABA: the Second generation is live again at revision 4.
		assert.equal(back.generation, first.generation);
		assert.equal(forth.generation, second.generation);
		assert.equal(calls.length, 4);
		// calls[2] is fenced on revision=2 AND the Second generation; the live
		// row is revision=4 carrying that same generation — revision still wins.
		const replayed = await store.publish(calls[2]);
		assert.equal(replayed.changes, 0);
		let row = store.read();
		assert.equal(row.revision, 4);
		assert.equal(row.generation, forth.generation);
		assert.equal(row.previous_generation, back.generation);
		const replayedFirst = await store.publish(calls[1]);
		assert.equal(replayedFirst.changes, 0);
		row = store.read();
		assert.equal(row.revision, 4);
		assert.equal(row.generation, forth.generation);
	});

	it('keeps the winner when two initial refreshes race', async () => {
		const store = publicationStore();
		let hooked = false;
		const inner = store.publish;
		const publish = async (statement) => {
			if (!hooked) {
				hooked = true;
				await refresh({
					read: store.read,
					ingest: edit('Concurrent', 'win'),
					publish: inner,
					verify: store.verify,
				});
			}
			return inner(statement);
		};
		await assert.rejects(
			refresh({ read: store.read, ingest: store.ingest, publish, verify: store.verify }),
			/conflict/,
		);
		const row = store.read();
		assert.ok(row);
		assert.equal(row.revision, 1);
		const records = publishedRecords(JSON.parse(row.payload), approved);
		assert.ok(records);
		assert.equal(records[0].title, 'Concurrent');
		assert.equal(await publicationDigest(records), row.generation);
	});

	it('rejects contract-violating ingests without mutating the store', async () => {
		assert.ok(
			approved.some((r) => r.media.length > 0),
			'fixture needs a media row',
		);
		const cases = [
			{
				name: 'changed media',
				ingest: (records) =>
					records.map((r) =>
						r.media.length
							? {
									...r,
									media: r.media.map((m, i) =>
										i === 0
											? { ...m, rights: m.rights === 'recorded' ? 'unrecorded' : 'recorded' }
											: m,
									),
								}
							: r,
					),
				pattern: /publication/,
			},
			{
				name: 'draft record',
				ingest: (records) => records.map((r, i) => (i === 0 ? { ...r, status: 'draft' } : r)),
				pattern: /publication/,
			},
			{
				name: 'changed pageId',
				ingest: (records) =>
					records.map((r, i) => (i === 0 ? { ...r, pageId: 'tampered-page-id' } : r)),
				pattern: /publication/,
			},
			{
				name: 'missing record',
				ingest: (records) => records.slice(1),
				pattern: /publication/,
			},
			{
				name: 'stale editedAt',
				ingest: (records) =>
					records.map((r, i) =>
						i === 0
							? {
									...r,
									editedAt: new Date(Date.parse(r.editedAt) - 86_400_000).toISOString(),
								}
							: r,
					),
				pattern: /stale/,
			},
		];
		for (const { name, ingest, pattern } of cases) {
			const store = publicationStore();
			await assert.rejects(
				refresh({ read: store.read, ingest, publish: store.publish, verify: store.verify }),
				pattern,
				name,
			);
			assert.equal(store.read(), undefined, `${name} must not write`);
		}
	});

	it('rejects an ingest failure and a pre-commit write failure, then recovers', async () => {
		const auth = publicationStore();
		await assert.rejects(
			refresh({
				read: auth.read,
				ingest: () => {
					throw new Error('auth');
				},
				publish: auth.publish,
				verify: auth.verify,
			}),
			/auth/,
		);
		assert.equal(auth.read(), undefined);

		const store = publicationStore();
		let fail = true;
		const publish = async (statement) => {
			if (fail) throw new Error('d1 down');
			return store.publish(statement);
		};
		await assert.rejects(
			refresh({ read: store.read, ingest: store.ingest, publish, verify: store.verify }),
			/d1 down/,
		);
		assert.equal(store.read(), undefined);
		fail = false;
		const recovered = await refresh({
			read: store.read,
			ingest: store.ingest,
			publish: store.publish,
			verify: store.verify,
		});
		assert.equal(recovered.result, 'published');
		assert.equal(recovered.revision, 1);
	});

	it('treats a post-commit publish throw as committed on rerun', async () => {
		const store = publicationStore();
		const publish = async (statement) => {
			await store.publish(statement);
			throw new Error('lost response');
		};
		await assert.rejects(
			refresh({ read: store.read, ingest: store.ingest, publish, verify: store.verify }),
			/lost response/,
		);
		const committed = store.read();
		assert.equal(committed.revision, 1);
		const records = publishedRecords(JSON.parse(committed.payload), approved);
		assert.ok(records);
		assert.equal(await publicationDigest(records), committed.generation);
		const again = await refresh({
			read: store.read,
			ingest: (r) => r,
			publish: store.publish,
			verify: store.verify,
		});
		assert.equal(again.result, 'unchanged');
		assert.equal(again.revision, 1);
		assert.equal(store.read().revision, 1);
	});

	it('preserves the previous generation when post-write verify fails', async () => {
		const store = publicationStore();
		let calls = 0;
		const verify = async () => {
			calls += 1;
			if (calls === 2) throw new Error('delivery');
		};
		await assert.rejects(
			refresh({ read: store.read, ingest: store.ingest, publish: store.publish, verify }),
			/delivery/,
		);
		const row = store.read();
		assert.equal(row.revision, 1);
		assert.equal(row.previous_generation, await bundleDigest());
		const previous = publishedRecords(JSON.parse(row.previous_payload), approved);
		assert.ok(previous);
		assert.equal(await publicationDigest(previous), row.previous_generation);
		const before = calls;
		const retry = await refresh({
			read: store.read,
			ingest: (r) => r,
			publish: store.publish,
			verify: async () => {
				calls += 1;
			},
		});
		assert.equal(retry.result, 'unchanged');
		assert.equal(retry.revision, 1);
		assert.ok(calls > before, 'retry must re-verify the live generation');
	});
});

describe('runSlot scheduling', () => {
	const statusJson = (scratch) =>
		JSON.parse(readFileSync(join(scratch, 'portfolio-status.json'), 'utf8'));
	const markerPath = (scratch) => join(scratch, 'portfolio-failure');
	const SLOT_ONE = new Date('2026-01-02T00:40:00.000Z'); // slot 2026-01-02T00:25Z
	const SLOT_TWO = new Date('2026-01-02T12:40:00.000Z'); // slot 2026-01-02T12:25Z

	it('notifies once across repeated failures, then recovers and skips the slot', async () => {
		const scratch = dirname(lockPath());
		const notes = [];
		let fail = true;
		let calls = 0;
		const deps = () => ({
			scratch,
			execute: true,
			now: SLOT_ONE,
			runRefresh: async () => {
				calls += 1;
				if (fail) throw new Error('ingest down');
				return { result: 'published', revision: 1, generation: 'gen-1' };
			},
			notify: async (stage) => {
				notes.push(stage);
			},
		});
		assert.equal(await runSlot(deps()), 1);
		assert.equal(await runSlot(deps()), 1);
		assert.equal(notes.length, 1, 'the failure marker suppresses a second alert');
		assert.equal(calls, 2);
		assert.equal(existsSync(markerPath(scratch)), true);

		fail = false;
		assert.equal(await runSlot(deps()), 0);
		assert.equal(calls, 3);
		assert.equal(existsSync(markerPath(scratch)), false, 'success clears the marker');
		const status = statusJson(scratch);
		assert.equal(status.result, 'published');
		assert.equal(status.lastChange.result, 'published');
		assert.equal(status.lastChange.revision, 1);
		assert.equal(status.lastChange.generation, 'gen-1');
		assert.equal(status.lastChange.slot, scheduledSlot(SLOT_ONE));

		assert.equal(await runSlot(deps()), 0);
		assert.equal(calls, 3, 'an already checked slot does no work');
		assert.equal(notes.length, 1);
	});

	it('a no-op slot retains the last verified change', async () => {
		const scratch = dirname(lockPath());
		const deps = (now, result) => ({
			scratch,
			execute: true,
			now,
			runRefresh: async () => result,
			notify: async () => {},
		});
		assert.equal(
			await runSlot(deps(SLOT_ONE, { result: 'published', revision: 1, generation: 'gen-1' })),
			0,
		);
		const first = statusJson(scratch);
		assert.equal(
			await runSlot(deps(SLOT_TWO, { result: 'unchanged', revision: 1, generation: 'gen-1' })),
			0,
		);
		const status = statusJson(scratch);
		assert.equal(status.result, 'unchanged');
		assert.equal(status.slot, scheduledSlot(SLOT_TWO));
		assert.equal(status.lastChange.result, 'published');
		assert.equal(status.lastChange.generation, 'gen-1');
		assert.equal(status.lastChange.revision, 1);
		assert.equal(status.lastChange.slot, scheduledSlot(SLOT_ONE));
		assert.equal(status.lastChange.checkedAt, first.checkedAt);

		await runSlot(
			deps(new Date('2026-01-03T00:40:00Z'), {
				result: 'unchanged',
				revision: 2,
				generation: 'gen-2',
			}),
		);
		assert.equal(statusJson(scratch).lastChange.result, 'observed');
		assert.equal(statusJson(scratch).lastChange.generation, 'gen-2');
	});

	it('a new failure episode notifies again after a recovery', async () => {
		const scratch = dirname(lockPath());
		const notes = [];
		let fail = true;
		const deps = (now) => ({
			scratch,
			execute: true,
			now,
			runRefresh: async () => {
				if (fail) throw new Error('ingest down');
				return { result: 'unchanged', revision: 1, generation: 'gen-1' };
			},
			notify: async (stage) => {
				notes.push(stage);
			},
		});
		assert.equal(await runSlot(deps(SLOT_ONE)), 1);
		fail = false;
		assert.equal(await runSlot(deps(SLOT_ONE)), 0);
		fail = true;
		assert.equal(await runSlot(deps(SLOT_TWO)), 1);
		assert.equal(notes.length, 2, 'each failure episode alerts once');
	});

	it('retries the notification when the send itself fails', async () => {
		const scratch = dirname(lockPath());
		let notifyCalls = 0;
		let sendFails = true;
		const deps = () => ({
			scratch,
			execute: true,
			now: SLOT_ONE,
			runRefresh: async () => {
				throw new Error('ingest down');
			},
			notify: async () => {
				notifyCalls += 1;
				if (sendFails) throw new Error('gh down');
			},
		});
		assert.equal(await runSlot(deps()), 1);
		assert.equal(notifyCalls, 1);
		assert.equal(
			existsSync(markerPath(scratch)),
			false,
			'a failed send must not mark the episode notified',
		);
		sendFails = false;
		assert.equal(await runSlot(deps()), 1);
		assert.equal(notifyCalls, 2, 'the next run retries the alert');
		assert.equal(existsSync(markerPath(scratch)), true);
	});

	it('does no work while another run holds the lock', async () => {
		const scratch = dirname(lockPath());
		const held = acquireSyncLock(join(scratch, 'portfolio.lock'));
		assert.ok(held);
		let calls = 0;
		try {
			const result = await runSlot({
				scratch,
				execute: true,
				now: SLOT_ONE,
				runRefresh: async () => {
					calls += 1;
					return { result: 'unchanged', revision: 1, generation: 'gen-1' };
				},
				notify: async () => {},
			});
			assert.equal(result, 0);
			assert.equal(calls, 0);
		} finally {
			held.release();
		}
	});
});

describe('publicationStatus', () => {
	const statusPath = (scratch) => join(scratch, 'portfolio-status.json');
	const writeStatus = (scratch, entry) => writeFileSync(statusPath(scratch), JSON.stringify(entry));

	it('is stale with no status, fresh inside grace, stale at 30 minutes', () => {
		const scratch = dirname(lockPath());
		const within = new Date('2026-01-02T12:50:00.000Z'); // slot 12:25, +25min
		const boundary = new Date('2026-01-02T12:55:00.000Z'); // slot 12:25, +30min
		let status = publicationStatus(scratch, within);
		assert.equal(status.stale, true);
		assert.equal(status.checkedAt, null);
		assert.equal(status.generation, null);
		assert.equal(status.lastChange, null);

		writeStatus(scratch, {
			slot: '2026-01-02T00:25:00.000Z',
			checkedAt: '2026-01-02T00:26:00.000Z',
			result: 'unchanged',
			revision: 1,
			generation: 'gen-1',
			lastChange: { slot: '2026-01-01T12:25:00.000Z', result: 'published' },
		});
		status = publicationStatus(scratch, within);
		assert.equal(status.stale, false, 'previous-slot check is inside the grace window');
		assert.equal(status.slot, '2026-01-02T12:25:00.000Z');
		assert.equal(status.revision, 1);
		assert.equal(status.lastChange.result, 'published');
		status = publicationStatus(scratch, boundary);
		assert.equal(status.stale, true, 'the current slot went unverified past grace');

		writeStatus(scratch, {
			slot: '2026-01-02T12:25:00.000Z',
			checkedAt: '2026-01-02T12:26:00.000Z',
			result: 'unchanged',
			revision: 1,
			generation: 'gen-1',
		});
		status = publicationStatus(scratch, new Date('2026-01-02T12:56:00.000Z'));
		assert.equal(status.stale, false, 'a check for the current slot is fresh');
	});

	it('is stale for a check older than one slot even inside grace', () => {
		const scratch = dirname(lockPath());
		writeStatus(scratch, {
			slot: '2026-01-01T12:25:00.000Z',
			checkedAt: '2026-01-01T12:26:00.000Z',
			result: 'unchanged',
			revision: 1,
			generation: 'gen-1',
		});
		const status = publicationStatus(scratch, new Date('2026-01-02T12:50:00.000Z'));
		assert.equal(status.stale, true);
	});

	it('treats partial status JSON as missing', async () => {
		const scratch = dirname(lockPath());
		const now = new Date('2026-01-02T12:50:00.000Z');
		const slot = scheduledSlot(now);
		for (const entry of [{}, { slot }, { slot, checkedAt: 'not a date' }]) {
			writeStatus(scratch, entry);
			assert.equal(
				publicationStatus(scratch, now).stale,
				true,
				`partial status must be stale: ${JSON.stringify(entry)}`,
			);
		}
		// A slot-only file must not satisfy the already-checked skip either.
		writeStatus(scratch, { slot });
		let calls = 0;
		const result = await runSlot({
			scratch,
			execute: true,
			now,
			runRefresh: async () => {
				calls += 1;
				return { result: 'unchanged', revision: 0, generation: 'gen-0' };
			},
			notify: async () => {},
		});
		assert.equal(result, 0);
		assert.equal(calls, 1, 'a slot-only status file is not a completed check');
	});

	it('reports the failure marker and ignores invalid status JSON', () => {
		const scratch = dirname(lockPath());
		writeFileSync(statusPath(scratch), 'not json');
		writeFileSync(join(scratch, 'portfolio-failure'), 'setup');
		const status = publicationStatus(scratch, new Date('2026-01-02T12:50:00.000Z'));
		assert.equal(status.failed, true);
		assert.equal(status.stale, true);
		assert.equal(status.checkedAt, null);
	});
});

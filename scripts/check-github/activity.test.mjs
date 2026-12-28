import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { checkActivitySnapshot } from './activity.mjs';

const snapshot = {
	schemaVersion: 1,
	windowDays: 30,
	sources: { public: { status: 'ok' }, private: { status: 'unconfigured' } },
	repos: [],
	feed: [],
};
const release = {
	id: '42',
	repoId: 'rebuildup/my-web-2026',
	tag: 'v0.26.4',
	at: '2026-11-15T09:00:00Z',
};

describe('checkActivitySnapshot releases', () => {
	it('accepts legacy snapshots, empty projections and valid release records', () => {
		assert.deepEqual(checkActivitySnapshot(snapshot), []);
		assert.deepEqual(checkActivitySnapshot({ ...snapshot, releases: [] }), []);
		assert.deepEqual(checkActivitySnapshot({ ...snapshot, releases: [release] }), []);
	});

	it('rejects extra payload keys or malformed release fields without echoing their values', () => {
		for (const fields of [
			{ body: 'not a publishable field' },
			{ id: '0' },
			{ repoId: 'rebuildup/..' },
			{ tag: '..' },
			{ at: '2026-02-30T09:00:00Z' },
		]) {
			assert.deepEqual(
				checkActivitySnapshot({ ...snapshot, releases: [{ ...release, ...fields }] }),
				['releases[0] is not a valid release record'],
			);
		}
	});

	it('rejects duplicate IDs and non-array or oversized projections', () => {
		assert.deepEqual(
			checkActivitySnapshot({ ...snapshot, releases: [release, { ...release, tag: 'v0.26.5' }] }),
			['releases[1] duplicates a release id'],
		);
		const tooMany = Array.from({ length: 101 }, (_, index) => ({
			...release,
			id: String(index + 1),
		}));
		for (const releases of [null, tooMany]) {
			assert.deepEqual(checkActivitySnapshot({ ...snapshot, releases }), [
				'releases must be an array of at most 100 records',
			]);
		}
	});
});

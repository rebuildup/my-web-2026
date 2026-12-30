import { describe, expect, it } from 'vitest';
import { GitHubActivitySnapshotBody } from './schema.ts';

const snapshot = {
	schemaVersion: 1,
	generatedOn: '2026-11-16',
	windowDays: 30,
	sources: { public: { status: 'ok' }, private: { status: 'unconfigured' } },
	repos: [],
	feed: [],
};
const release = {
	id: '42',
	repoId: 'rebuildup/public-a',
	tag: 'feature/v2',
	at: '2026-11-15T09:00:00Z',
};

describe('GitHubActivitySnapshotBody releases', () => {
	it('accepts legacy snapshots, empty projections and published release records', () => {
		expect(GitHubActivitySnapshotBody.parse(snapshot)).toEqual(snapshot);
		expect(GitHubActivitySnapshotBody.parse({ ...snapshot, releases: [] }).releases).toEqual([]);
		expect(GitHubActivitySnapshotBody.parse({ ...snapshot, releases: [release] }).releases).toEqual(
			[release],
		);
	});

	it.each([
		{ releases: null },
		{ releases: Array.from({ length: 101 }, (_, i) => ({ ...release, id: String(i + 1) })) },
		{ releases: [release, { ...release, tag: 'v3' }] },
		{ releases: [{ ...release, id: '0' }] },
		{ releases: [{ ...release, repoId: '../public-a' }] },
		{ releases: [{ ...release, tag: '  ' }] },
		{ releases: [{ ...release, tag: '..' }] },
		{ releases: [{ ...release, tag: '\ud800' }] },
		{ releases: [{ ...release, at: '2026-02-30T00:00:00Z' }] },
		{ releases: [{ ...release, href: 'https://example.test' }] },
	])('rejects invalid release data: $releases', ({ releases }) => {
		expect(GitHubActivitySnapshotBody.safeParse({ ...snapshot, releases }).success).toBe(false);
	});
});

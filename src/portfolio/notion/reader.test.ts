import { describe, expect, it } from 'vitest';
import { isPublishedProject } from '../../i18n/router/publication.ts';
import { homeWorks } from '../data/selected.ts';
import {
	type NotionRecord,
	parseSnapshot,
	publicationDigest,
	publishedRecords,
} from './contract.ts';
import { publicProjects } from './publish.ts';
import {
	isPublishedNotionMediaKey,
	notionProjects,
	publishedProjects,
	readPublication,
} from './reader.ts';
import snapshotDocument from './snapshot.json';

/** The approved record set `publishedRecords` is checked against. */
const APPROVED: readonly NotionRecord[] = (() => {
	const snapshot = parseSnapshot(snapshotDocument);
	if (!snapshot) throw new Error('bundled snapshot must validate');
	return snapshot.records.filter((record) => isPublishedProject(record.slug));
})();

function dbReturning(row: unknown): D1Database {
	return {
		prepare: () => ({ first: async () => row }),
	} as unknown as D1Database;
}

async function publicationRow(records: readonly NotionRecord[]) {
	return {
		generation: await publicationDigest(records),
		payload: JSON.stringify(records),
		previous_generation: null,
		previous_payload: null,
	};
}

describe('bundled portfolio publication', () => {
	const source = publicProjects(parseSnapshot(snapshotDocument));

	it('publishes all and only the selected public records', () => {
		expect(
			notionProjects()
				.map((project) => project.slug)
				.sort(),
		).toEqual(['reel-2025', 'ube-kosen-map', 'ugoita']);
		expect(source.some((project) => project.slug === 'multislicer')).toBe(true);
	});

	it('approves snapshot-only media and rejects keys exclusive to withheld records', () => {
		const selectedKeys = new Set(
			source
				.filter((project) => isPublishedProject(project.slug))
				.flatMap((project) => project.media.map((media) => media.r2Key)),
		);
		const withheldOnly = source
			.filter((project) => !isPublishedProject(project.slug))
			.flatMap((project) => project.media.map((media) => media.r2Key))
			.filter((key) => !selectedKeys.has(key));
		expect([...selectedKeys].some((key) => key.startsWith('portfolio/notion/'))).toBe(true);
		expect([...selectedKeys].some((key) => key.startsWith('portfolio/ugoita/'))).toBe(true);
		expect(withheldOnly.length).toBeGreaterThan(0);
		for (const key of selectedKeys) expect(isPublishedNotionMediaKey(key)).toBe(true);
		for (const key of withheldOnly) expect(isPublishedNotionMediaKey(key)).toBe(false);
	});

	it('uses release order for Home rather than CMS pins while requiring public publication', () => {
		const projects = [...source].reverse().map((project) => ({
			...project,
			pinned: project.slug === 'multislicer',
		}));
		expect(homeWorks(projects).map((project) => project.slug)).toEqual([
			'ube-kosen-map',
			'reel-2025',
			'ugoita',
		]);
		const withheld = projects.map((project) => {
			if (project.slug === 'ube-kosen-map') return { ...project, visibility: 'unlisted' as const };
			if (project.slug === 'reel-2025') return { ...project, status: 'archived' as const };
			return project;
		});
		expect(homeWorks(withheld).map((project) => project.slug)).toEqual(['ugoita']);
	});
});

describe('D1 portfolio_publication generations (Issue #1787)', () => {
	const bundledSlugs = notionProjects().map((project) => project.slug);

	it('serves the bundled snapshot when no publication row exists', async () => {
		const read = await readPublication(dbReturning(null));
		expect(read.projects.map((project) => project.slug)).toEqual(bundledSlugs);
		expect(await publishedProjects(dbReturning(null))).toEqual(read.projects);
		const { generation } = await readPublication();
		expect(generation).toMatch(/^sha256:[0-9a-f]{64}$/u);
	});

	it('serves a verified generation whose authoring content changed', async () => {
		const records = APPROVED.map((record) =>
			record.slug === 'ube-kosen-map' && 'body' in record
				? { ...record, title: 'Updated title from scheduled read' }
				: record,
		);
		const row = await publicationRow(records);
		const projects = await publishedProjects(dbReturning(row));
		expect(projects.find((project) => project.slug === 'ube-kosen-map')?.title).toBe(
			'Updated title from scheduled read',
		);
		expect(projects.map((project) => project.slug).sort()).toEqual([...bundledSlugs].sort());
	});

	it('falls back to the previous generation when the current one is corrupt', async () => {
		const previous = APPROVED.map((record) =>
			record.slug === 'reel-2025' && 'body' in record
				? { ...record, title: 'Previous generation title' }
				: record,
		);
		const previousRow = await publicationRow(previous);
		const row = {
			generation: `sha256:${'0'.repeat(64)}`,
			payload: '{"not":"records"}',
			previous_generation: previousRow.generation,
			previous_payload: previousRow.payload,
		};
		const projects = await publishedProjects(dbReturning(row));
		expect(projects.find((project) => project.slug === 'reel-2025')?.title).toBe(
			'Previous generation title',
		);
	});

	it('refuses payloads that change identity, publication state or evidence', () => {
		const mutate = (patch: Record<string, unknown>) =>
			APPROVED.map((record, index) => (index === 0 ? { ...record, ...patch } : record));
		// Unknown slug and page id are different records, not refreshes.
		expect(publishedRecords(mutate({ slug: 'not-a-real-slug' }), APPROVED)).toBeNull();
		expect(publishedRecords(mutate({ pageId: 'other-page-id' }), APPROVED)).toBeNull();
		// Draft / non-public records may not ride a publication.
		expect(publishedRecords(mutate({ status: 'draft' }), APPROVED)).toBeNull();
		expect(publishedRecords(mutate({ visibility: 'unlisted' }), APPROVED)).toBeNull();
		// Media evidence is fixed by the deployment.
		const withMedia = APPROVED.find((record) => record.media.length > 0);
		expect(withMedia).toBeDefined();
		const mediaIndex = APPROVED.indexOf(withMedia as NotionRecord);
		const changedMedia = APPROVED.map((record, index) =>
			index === mediaIndex && record.media.length > 0
				? {
						...record,
						media: record.media.map((m, i) =>
							i === 0 ? { ...m, r2Key: 'portfolio/notion/other.webp' } : m,
						),
					}
				: record,
		);
		expect(publishedRecords(changedMedia, APPROVED)).toBeNull();
		// Video destinations are authoring content the contract pins.
		const withVideo = APPROVED.findIndex(
			(record) => 'body' in record && record.body.some((b) => b.type === 'video'),
		);
		expect(withVideo).toBeGreaterThanOrEqual(0);
		const changedVideo = APPROVED.map((record, index) =>
			index === withVideo && 'body' in record
				? {
						...record,
						body: record.body.map((b) =>
							b.type === 'video' ? { ...b, url: 'https://example.com/other.mp4' } : b,
						),
					}
				: record,
		);
		expect(publishedRecords(changedVideo, APPROVED)).toBeNull();
		// A non-HTTPS link destination is refused outright.
		const insecure = APPROVED.map((record, index) =>
			index === 0
				? {
						...record,
						links: [
							{
								kind: 'demo' as const,
								label: null,
								url: 'http://example.com/insecure',
								displayOrder: 0,
							},
						],
					}
				: record,
		);
		expect(publishedRecords(insecure, APPROVED)).toBeNull();
		// A video-kind link row cannot smuggle in an embed the approved
		// body blocks do not already carry.
		expect(
			publishedRecords(
				mutate({
					links: [
						{
							kind: 'video' as const,
							label: null,
							url: 'https://www.youtube.com/watch?v=abcdefghijk',
							displayOrder: 0,
						},
					],
				}),
				APPROVED,
			),
		).toBeNull();
	});

	it('refuses link destinations the approved record does not carry', () => {
		const target = APPROVED.findIndex((record) => record.slug === 'ube-kosen-map');
		expect(target).toBeGreaterThanOrEqual(0);
		const base = APPROVED[target];
		expect('body' in base && base.body.length).toBeTruthy();
		// A swapped HTTPS destination is a different outbound link, not
		// an approved one: scheme validity alone is not approval.
		const swapped = APPROVED.map((record, index) =>
			index === target
				? {
						...record,
						links: record.links.map((link, i) =>
							i === 0 ? { ...link, url: 'https://unapproved.example.com/x' } : link,
						),
					}
				: record,
		);
		expect(publishedRecords(swapped, APPROVED)).toBeNull();
		// A destination the deployment never approved cannot ride in
		// through a body link block either.
		const smuggled = APPROVED.map((record, index) =>
			index === target && 'body' in record
				? {
						...record,
						body: [
							...record.body,
							{
								type: 'link' as const,
								label: 'new',
								url: 'https://unapproved.example.com/y',
							},
						],
					}
				: record,
		);
		expect(publishedRecords(smuggled, APPROVED)).toBeNull();
		// Reusing an approved destination in a new position is an
		// ordinary edit: the URL set is what is gated, not the layout.
		const approvedUrl = base.links[0]?.url;
		expect(approvedUrl).toBeTruthy();
		const reused = APPROVED.map((record, index) =>
			index === target && 'body' in record
				? {
						...record,
						links: record.links.slice(1),
						body: [
							...record.body,
							{ type: 'link' as const, label: 'repo', url: approvedUrl as string },
						],
					}
				: record,
		);
		expect(publishedRecords(reused, APPROVED)).not.toBeNull();
	});

	it('polices Markdown inline link destinations inside body text', () => {
		const target = APPROVED.findIndex((record) => record.slug === 'ube-kosen-map');
		const base = APPROVED[target];
		expect('body' in base && base.body.length).toBeTruthy();
		// An inline [text](url) inside a paragraph renders a real anchor
		// through the same lexer — it is a destination and must come
		// from the set the bundle approves, not merely be HTTPS.
		const smuggled = APPROVED.map((record, index) =>
			index === target && 'body' in record
				? {
						...record,
						body: [
							...record.body,
							{
								type: 'paragraph' as const,
								markdown: 'read [this](https://unapproved.example.com/z) first',
							},
						],
					}
				: record,
		);
		expect(publishedRecords(smuggled, APPROVED)).toBeNull();
		// A Markdown link may reuse a destination the bundle's own body
		// already approves — the same rule link blocks obey.
		const approvedHref = 'https://github.com/rebuildup/ube-kosen-map';
		const reused = APPROVED.map((record, index) =>
			index === target && 'body' in record
				? {
						...record,
						body: [
							...record.body,
							{
								type: 'paragraph' as const,
								markdown: `mirror [repo](${approvedHref})`,
							},
						],
					}
				: record,
		);
		expect(publishedRecords(reused, APPROVED)).not.toBeNull();
	});

	it('refuses missing and extra records', () => {
		expect(publishedRecords(APPROVED.slice(1), APPROVED)).toBeNull();
		expect(publishedRecords([...APPROVED, APPROVED[0]], APPROVED)).toBeNull();
		expect(publishedRecords('not-an-array', APPROVED)).toBeNull();
	});
});

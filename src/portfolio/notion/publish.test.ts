import { describe, expect, it } from 'vitest';
import type { NotionRecord, ReadSnapshot } from './contract.ts';
import {
	compareProjects,
	hasPublishedMediaKey,
	isPublicRecord,
	publicProjects,
	publishedMedia,
	recordEvidenceStatus,
} from './publish.ts';

/**
 * Publication tests for CMS records (Issue #765).
 *
 * These are the tests that stand between a Notion checkbox and a public
 * URL, so each one asserts a refusal as often as it asserts a projection.
 */

function record(overrides: Partial<NotionRecord> = {}): NotionRecord {
	return {
		pageId: 'page-1',
		slug: 'sample-project',
		title: 'Sample Project',
		summary: 'One sentence.',
		role: 'Implementation',
		periodStart: 2024,
		periodEnd: null,
		periodLabel: '2024',
		facets: ['develop'],
		technologies: ['TypeScript'],
		status: 'published',
		visibility: 'public',
		pinned: false,
		displayOrder: 0,
		sections: {
			motivation: 'Why.',
			architecture: null,
			constraints: null,
			implementation: null,
			evidence: null,
			retrospective: null,
		},
		links: [],
		media: [],
		editedAt: '2026-10-24T03:12:00.000Z',
		...overrides,
	};
}

function media(
	overrides: Partial<NotionRecord['media'][number]> = {},
): NotionRecord['media'][number] {
	return {
		r2Key: 'portfolio/sample/cover.webp',
		contentType: 'image/webp',
		width: 1200,
		height: 630,
		alt: 'A sample cover',
		caption: null,
		isCover: false,
		displayOrder: 0,
		rights: 'recorded',
		...overrides,
	};
}

function snapshot(
	records: NotionRecord[],
	availability: ReadSnapshot['availability'] = 'public',
): ReadSnapshot {
	return {
		availability,
		unavailableReason: availability === 'unavailable' ? 'source_error' : null,
		fetchedAt: '2026-10-31T12:00:00.000Z',
		observedAt: '2026-10-31T12:00:00.000Z',
		records,
	};
}

describe('isPublicRecord', () => {
	it('requires both published status and public visibility', () => {
		expect(isPublicRecord(record())).toBe(true);
		expect(isPublicRecord(record({ visibility: 'unlisted' }))).toBe(false);
		expect(isPublicRecord(record({ visibility: 'draft' }))).toBe(false);
		expect(isPublicRecord(record({ status: 'draft' }))).toBe(false);
	});

	it('does not list an archived project, because the D1 boundary never does either', () => {
		expect(isPublicRecord(record({ status: 'archived' }))).toBe(false);
		expect(publicProjects(snapshot([record({ status: 'archived' })]))).toEqual([]);
	});
});

describe('publishedMedia', () => {
	it('keeps every asset, because the rights verdict is not a veto (ADR-0019)', () => {
		const kept = publishedMedia(
			record({
				media: [
					media({ r2Key: 'portfolio/sample/a.webp', rights: 'recorded' }),
					media({ r2Key: 'portfolio/sample/b.webp', rights: 'unrecorded', displayOrder: 1 }),
				],
			}),
		);
		expect(kept.map((entry) => entry.r2Key)).toEqual([
			'portfolio/sample/a.webp',
			'portfolio/sample/b.webp',
		]);
	});

	it('reports the record as unreviewed when any asset has unrecorded rights', () => {
		const reviewed = recordEvidenceStatus(record({ media: [media({ rights: 'recorded' })] }));
		expect(reviewed).toBe('reviewed');
		const unreviewed = recordEvidenceStatus(record({ media: [media({ rights: 'unrecorded' })] }));
		expect(unreviewed).toBe('unreviewed');
	});

	it('reports a record with no assets as unreviewed, never as reviewed (ADR-0019 §2.5.2)', () => {
		// `every` over an empty array is vacuously true; a record the
		// repository knows nothing about must not claim `reviewed`.
		expect(recordEvidenceStatus(record({ media: [] }))).toBe('unreviewed');
	});

	it('puts the cover first, then follows display order', () => {
		const kept = publishedMedia(
			record({
				media: [
					media({ r2Key: 'second', displayOrder: 1 }),
					media({ r2Key: 'cover', isCover: true, displayOrder: 9 }),
					media({ r2Key: 'third', displayOrder: 2 }),
				],
			}),
		);
		expect(kept.map((entry) => entry.r2Key)).toEqual(['cover', 'second', 'third']);
	});
});

describe('publicProjects', () => {
	it('publishes nothing from a null snapshot', () => {
		expect(publicProjects(null)).toEqual([]);
	});

	it('maps a published record into the shape the pages already render', () => {
		const [project] = publicProjects(snapshot([record()]));
		expect(project?.id).toBe('notion:page-1');
		expect(project?.slug).toBe('sample-project');
		expect(project?.motivationMd).toBe('Why.');
		expect(project?.updatedAt).toBe(Date.parse('2026-10-24T03:12:00.000Z'));
		// The loader owns the origin; a projection must not invent one.
		expect(project?.media).toEqual([]);
	});

	it('publishes renamed repositories with current names while retaining their existing portfolio slugs', () => {
		const [project] = publicProjects(
			snapshot([
				record({
					slug: 'herdr-t3',
					title: 'herdr-t3',
					links: [
						{
							kind: 'repo',
							label: 'Link',
							url: 'https://github.com/rebuildup/herdr-t3',
							displayOrder: 0,
						},
					],
					sections: {
						motivation: 'Why.',
						architecture: null,
						constraints: null,
						implementation: null,
						evidence: '[GitHub](https://github.com/rebuildup/herdr-t3)',
						retrospective: null,
					},
					media: [media({ alt: 'herdr-t3 desktop UI' })],
				}),
			]),
		);

		expect(project?.slug).toBe('herdr-t3');
		expect(project?.title).toBe('hoxay');
		expect(project?.links[0]).toMatchObject({
			label: 'GitHub',
			url: 'https://github.com/rebuildup/hoxay',
		});
		expect(project?.evidenceMd).toContain('https://github.com/rebuildup/hoxay');
		expect(project?.evidenceMd).not.toContain('https://github.com/rebuildup/herdr-t3');
		expect(project?.media[0]?.alt).toBe('hoxay desktop UI');
	});

	it('replaces generic case-study summaries with distinct verified purpose statements', () => {
		const [project] = publicProjects(
			snapshot([
				record({
					slug: 'multislicer',
					title: 'MultiSlicer',
					summary: 'Aeで画像をスライスするエフェクトプラグインです',
					sections: {
						motivation: 'Aeで画像をスライスするエフェクトプラグインです',
						architecture: null,
						constraints: null,
						implementation: null,
						evidence: null,
						retrospective: null,
					},
				}),
			]),
		);

		expect(project?.summary).not.toBe(project?.motivationMd);
		expect(project?.summary).toContain('C++ effect plugin');
	});

	it('labels the old personal site and the festival web role without a generic placeholder', () => {
		const [oldSite, festival] = publicProjects(
			snapshot([
				record({ slug: 'my-web-2025', summary: 'このサイトです' }),
				record({ slug: 'kosen-fes-2025', summary: '2025年 宇部高専祭ウェブサイトを制作しました' }),
			]),
		);

		expect(oldSite?.summary).toContain('2025年版の個人サイト');
		expect(oldSite?.summary).toContain('現行 platform は my-web-2026');
		expect(festival?.summary).toContain('宇部高専祭公式ウェブサイト');
		expect(festival?.role).toBe('公式サイト制作・運用');
	});

	// Issue #1297 — the CMS records the period as a YEAR while
	// `PortfolioProject.periodStart` is the D1 UNIX-ms convention.
	// Projecting the year through unchanged made epoch-ms consumers
	// (`/activity`, the profile card ordering) read 1970-01-01.
	it('converts the authored year into the epoch-ms period convention', () => {
		const [project] = publicProjects(snapshot([record({ periodStart: 2024, periodEnd: 2025 })]));
		expect(project?.periodStart).toBe(Date.UTC(2024, 0, 1));
		expect(project?.periodEnd).toBe(Date.UTC(2025, 0, 1));
		// The converted value must never land in 1970.
		expect(new Date(project?.periodStart ?? 0).getUTCFullYear()).toBe(2024);
	});

	it('omits a draft rather than relabelling it', () => {
		expect(publicProjects(snapshot([record({ status: 'draft' })]))).toEqual([]);
	});

	it('omits an unlisted project from the list', () => {
		expect(publicProjects(snapshot([record({ visibility: 'unlisted' })]))).toEqual([]);
	});

	it('keeps the last known records while the source is unavailable', () => {
		expect(publicProjects(snapshot([record()], 'unavailable'))).toHaveLength(1);
	});

	it('publishes an asset with unrecorded rights, and marks the record unreviewed', () => {
		const [project] = publicProjects(
			snapshot([record({ media: [media({ rights: 'unrecorded' })] })]),
		);
		expect(project?.media).toHaveLength(1);
		expect(project?.evidenceStatus).toBe('unreviewed');
	});

	// Issue #1008 / #813 — the snapshot's Role property carries the
	// legacy facet-derived word for the migrated rows. A kind of work
	// is not a recorded person role and must never reach `Role`.
	it('suppresses a facet-kind label role to null', () => {
		for (const role of ['Development', 'Video production', 'Design', 'Production']) {
			const [project] = publicProjects(snapshot([record({ role })]));
			expect(project?.role).toBeNull();
		}
	});

	it('keeps a recorded role that is not a facet-kind label', () => {
		const [project] = publicProjects(snapshot([record({ role: 'Tool developer' })]));
		expect(project?.role).toBe('Tool developer');
	});

	it('maps an empty role to null, never to an empty string', () => {
		const [project] = publicProjects(snapshot([record({ role: '' })]));
		expect(project?.role).toBeNull();
	});
});

describe('hasPublishedMediaKey', () => {
	const KEY = `portfolio/notion/${'c'.repeat(64)}.png`;

	it('answers yes for a key a published public record lists', () => {
		const snapshotWithMedia = snapshot([record({ media: [media({ r2Key: KEY })] })]);
		expect(hasPublishedMediaKey(snapshotWithMedia, KEY)).toBe(true);
	});

	it('answers no for a key only a non-published record lists', () => {
		const draft = snapshot([record({ status: 'draft', media: [media({ r2Key: KEY })] })]);
		expect(hasPublishedMediaKey(draft, KEY)).toBe(false);

		const unlisted = snapshot([record({ visibility: 'unlisted', media: [media({ r2Key: KEY })] })]);
		expect(hasPublishedMediaKey(unlisted, KEY)).toBe(false);

		const archived = snapshot([record({ status: 'archived', media: [media({ r2Key: KEY })] })]);
		expect(hasPublishedMediaKey(archived, KEY)).toBe(false);
	});

	it('answers no for a key no record lists', () => {
		const other = `portfolio/notion/${'d'.repeat(64)}.png`;
		const snapshotWithMedia = snapshot([record({ media: [media({ r2Key: KEY })] })]);
		expect(hasPublishedMediaKey(snapshotWithMedia, other)).toBe(false);
	});

	it('answers no when there is no snapshot to read', () => {
		expect(hasPublishedMediaKey(null, KEY)).toBe(false);
	});
});

describe('compareProjects', () => {
	it('orders pinned first, then display order, then recency, then id', () => {
		const pinned = {
			pinned: true,
			displayOrder: 99,
			updatedAt: 1,
			id: 'notion:a',
		};
		const firstByOrder = { pinned: false, displayOrder: 1, updatedAt: 1, id: 'notion:b' };
		const secondByOrder = { pinned: false, displayOrder: 2, updatedAt: 99, id: 'notion:c' };
		const ordered = [secondByOrder, firstByOrder, pinned].sort(compareProjects);
		expect(ordered.map((entry) => entry.id)).toEqual(['notion:a', 'notion:b', 'notion:c']);
	});

	it('breaks a tie on the id so two equal sources stay stable', () => {
		const left = { pinned: false, displayOrder: 0, updatedAt: 5, id: 'notion:a' };
		const right = { pinned: false, displayOrder: 0, updatedAt: 5, id: 'notion:0' };
		expect([right, left].sort(compareProjects).map((entry) => entry.id)).toEqual([
			'notion:0',
			'notion:a',
		]);
	});

	it('orders the id tiebreak by code unit, matching SQLite BINARY', () => {
		// Issue #998: `localeCompare(…, 'en')` sorts case-insensitively at
		// the primary level, so 'notion:a' beat 'notion:A'. SQLite's
		// `id ASC` is a byte comparison where 'A' (0x41) precedes 'a'
		// (0x61). The merged ordering must agree with the SQL cursor
		// predicate or a page boundary can skip or repeat a row.
		const lower = { pinned: false, displayOrder: 0, updatedAt: 5, id: 'notion:a' };
		const upper = { pinned: false, displayOrder: 0, updatedAt: 5, id: 'notion:A' };
		expect([lower, upper].sort(compareProjects).map((entry) => entry.id)).toEqual([
			'notion:A',
			'notion:a',
		]);
	});
});

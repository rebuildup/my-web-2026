import { describe, expect, it } from 'vitest';
import {
	NOTION_SECTIONS,
	NOTION_SNAPSHOT_SCHEMA_V1,
	NOTION_SNAPSHOT_SCHEMA_V2,
	NotionSnapshotSchema,
	parseSnapshot,
} from './contract.ts';
import defaultSnapshot from './snapshot.json';

/**
 * Contract tests for the Notion CMS snapshot (Issue #765).
 *
 * The reader is the gate (ADR-0018 §2.2), so every case here is about a
 * value the reader must **refuse**. A snapshot that validates but means
 * the wrong thing is the defect the contract exists to prevent.
 */

function record(overrides: Record<string, unknown> = {}) {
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
		body: [{ type: 'paragraph', markdown: '本文です。' }],
		links: [],
		media: [],
		editedAt: '2026-10-24T03:12:00.000Z',
		...overrides,
	};
}

function snapshot(overrides: Record<string, unknown> = {}) {
	return {
		schema: NOTION_SNAPSHOT_SCHEMA_V2,
		source: {
			databaseId: 'db-1',
			capabilities: ['read_content'],
			fetchedAt: '2026-10-31T12:00:00.000Z',
			sourceUrl: null,
		},
		availability: 'public',
		unavailableReason: null,
		observedAt: '2026-10-31T12:00:00.000Z',
		contentDigest: `sha256:${'0'.repeat(64)}`,
		records: [record()],
		...overrides,
	};
}

describe('NotionSnapshotSchema', () => {
	it('accepts a minimal published snapshot', () => {
		expect(NotionSnapshotSchema.safeParse(snapshot()).success).toBe(true);
	});

	it('accepts the committed default, which is explicitly unconfigured', () => {
		expect(NotionSnapshotSchema.safeParse(defaultSnapshot).success).toBe(true);
	});

	it('refuses a record with an unknown facet', () => {
		const result = NotionSnapshotSchema.safeParse(
			snapshot({ records: [record({ facets: ['photography'] })] }),
		);
		expect(result.success).toBe(false);
	});

	it('refuses a slug that is not the portfolio grammar', () => {
		const result = NotionSnapshotSchema.safeParse(
			snapshot({ records: [record({ slug: 'Sample_Project' })] }),
		);
		expect(result.success).toBe(false);
	});

	it('refuses a link kind this surface cannot render', () => {
		const result = NotionSnapshotSchema.safeParse(
			snapshot({
				records: [
					record({
						links: [{ kind: 'wiki', label: null, url: 'https://example.com', displayOrder: 0 }],
					}),
				],
			}),
		);
		expect(result.success).toBe(false);
	});

	it('refuses a malformed digest', () => {
		expect(
			NotionSnapshotSchema.safeParse(snapshot({ contentDigest: 'sha256:short' })).success,
		).toBe(false);
	});

	it('keeps the six section names stable', () => {
		expect([...NOTION_SECTIONS]).toEqual([
			'motivation',
			'architecture',
			'constraints',
			'implementation',
			'evidence',
			'retrospective',
		]);
	});

	// Issue #1473 — the versioned contract: v1 snapshots stay readable,
	// a v2 marker demands ordered bodies, and a media index that names
	// no media row is a broken page, not a smaller one.
	describe('ordered body (v2)', () => {
		const v1Sections = {
			motivation: 'Why.',
			architecture: null,
			constraints: null,
			implementation: null,
			evidence: null,
			retrospective: null,
		};

		// A v1 record has NO `body` key at all — `'body' in record` is the
		// variant test, so `body: undefined` would still read as v2.
		const v1Record = () => {
			const { body: _body, ...rest } = record() as Record<string, unknown>;
			return { ...rest, sections: v1Sections };
		};

		it('still accepts a v1 snapshot', () => {
			const parsed = NotionSnapshotSchema.safeParse(
				snapshot({ schema: NOTION_SNAPSHOT_SCHEMA_V1, records: [v1Record()] }),
			);
			expect(parsed.success).toBe(true);
		});

		it('refuses a v1 record under the v2 marker', () => {
			const parsed = NotionSnapshotSchema.safeParse(snapshot({ records: [v1Record()] }));
			expect(parsed.success).toBe(false);
		});

		it('refuses a media index with no media row', () => {
			const parsed = NotionSnapshotSchema.safeParse(
				snapshot({
					records: [
						record({
							body: [{ type: 'media', index: 0 }],
							media: [],
						}),
					],
				}),
			);
			expect(parsed.success).toBe(false);
		});

		it('refuses an unknown block type', () => {
			const parsed = NotionSnapshotSchema.safeParse(
				snapshot({ records: [record({ body: [{ type: 'table', rows: [] }] })] }),
			);
			expect(parsed.success).toBe(false);
		});

		it('accepts every supported block variant', () => {
			const parsed = NotionSnapshotSchema.safeParse(
				snapshot({
					records: [
						record({
							media: [
								{
									r2Key: 'portfolio/notion/aaa.png',
									contentType: 'image/png',
									width: null,
									height: null,
									alt: '',
									caption: null,
									isCover: true,
									displayOrder: 0,
									rights: 'recorded',
								},
							],
							body: [
								{ type: 'heading', level: 2, text: '見出し' },
								{ type: 'paragraph', markdown: '本文' },
								{ type: 'quote', markdown: '引用' },
								{ type: 'list', ordered: false, items: ['a', 'b'] },
								{ type: 'list', ordered: true, items: ['1'] },
								{ type: 'code', language: 'ts', code: 'const x = 1;' },
								{ type: 'divider' },
								{ type: 'media', index: 0 },
								{ type: 'video', url: 'https://youtu.be/abcdefghijk', label: null },
								{ type: 'link', label: 'Example', url: 'https://example.com' },
							],
						}),
					],
				}),
			);
			expect(parsed.success).toBe(true);
		});
	});
});

describe('parseSnapshot', () => {
	it('returns the reader shape for a valid snapshot', () => {
		const parsed = parseSnapshot(snapshot());
		expect(parsed).not.toBeNull();
		expect(parsed?.availability).toBe('public');
		expect(parsed?.records).toHaveLength(1);
	});

	it('returns null rather than defaults for anything unparseable', () => {
		expect(parseSnapshot(null)).toBeNull();
		expect(parseSnapshot({})).toBeNull();
		expect(parseSnapshot(snapshot({ schema: 'portfolio-notion-snapshot.v0' }))).toBeNull();
		expect(parseSnapshot(snapshot({ records: [record({ status: 'live' })] }))).toBeNull();
	});

	it('refuses an unavailable snapshot with no reason', () => {
		expect(
			parseSnapshot(snapshot({ availability: 'unavailable', unavailableReason: null })),
		).toBeNull();
	});

	it('refuses a reason attached to an available snapshot', () => {
		expect(parseSnapshot(snapshot({ unavailableReason: 'rate_limited' }))).toBeNull();
	});

	it('keeps the last known records while the source is unavailable', () => {
		const parsed = parseSnapshot(
			snapshot({ availability: 'unavailable', unavailableReason: 'source_error' }),
		);
		expect(parsed?.records).toHaveLength(1);
		expect(parsed?.unavailableReason).toBe('source_error');
	});
});

describe('committed snapshot', () => {
	it('is readable by the same gate the Worker uses', () => {
		const parsed = parseSnapshot(defaultSnapshot);
		expect(parsed).not.toBeNull();
	});

	it('holds only public, published records (the owner published every page)', () => {
		// The committed snapshot is no longer the empty `unavailable`
		// placeholder: on 2026-11-05 the owner decided that every page in the
		// authoring database is published, the ingest ran against the real
		// database, and the result is what ships (Issue #913 re-ran the
		// ingest on 2026-11-06 after drafting the nine test-fixture pages).
		// The invariant that survives the change is the publication
		// boundary, not emptiness — the bundled file may never carry a
		// record a visitor must not see.
		const parsed = parseSnapshot(defaultSnapshot);
		expect(parsed).not.toBeNull();
		expect(parsed?.availability).toBe('public');
		expect(parsed?.records.length).toBeGreaterThan(0);
		for (const record of parsed?.records ?? []) {
			expect(record.status).toBe('published');
			expect(record.visibility).toBe('public');
		}
	});

	it('publishes nothing from an empty, unavailable document', () => {
		// The fail-closed shape is still reachable and still contributes zero
		// projects: a source that has never been connected, or one that is
		// down with no last-known records.
		const parsed = parseSnapshot(
			snapshot({ availability: 'unavailable', unavailableReason: 'source_error', records: [] }),
		);
		expect(parsed?.records).toEqual([]);
		expect(parsed?.availability).toBe('unavailable');
	});
});

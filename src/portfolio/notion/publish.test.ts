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

type V1Record = Extract<NotionRecord, { sections: unknown }>;
type V2Record = Extract<NotionRecord, { body: unknown }>;

function record(overrides: Partial<V1Record> = {}): V1Record {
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

/**
 * A v2 ordered-body record (Issue #1473). `body` is the author's own
 * composition; the six section fields do not exist on this variant.
 */
function bodyRecord(overrides: Partial<V2Record> = {}): V2Record {
	return {
		pageId: 'page-2',
		slug: 'ordered-project',
		title: 'Ordered Project',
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
		body: [
			{ type: 'heading', level: 2, text: 'はじめに' },
			{ type: 'paragraph', markdown: '本文です。' },
		],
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

	// Issue #1748 re-audit — the legacy migration wrote each record's
	// link inventory into `evidence` as `### Media` / `### Links` dumps
	// of bare URLs the §07 list and the video facade already render.
	// ugoita's page showed the same video URL four times under one
	// embed. A body that is ONLY headings plus links already covered
	// by the record's own links projects as no evidence at all.
	describe('evidence link dumps', () => {
		const videoLink = {
			kind: 'video' as const,
			label: null,
			url: 'https://youtu.be/vcUXmDwI7PQ',
			displayOrder: 0,
		};
		const dump = [
			'### Media',
			'',
			'[https://www.youtube.com/watch?v=vcUXmDwI7PQ](https://www.youtube.com/watch?v=vcUXmDwI7PQ)',
			'',
			'[https://www.youtube.com/watch?v=vcUXmDwI7PQ](https://www.youtube.com/watch?v=vcUXmDwI7PQ)',
			'',
			'### Links',
			'',
			'[https://youtu.be/vcUXmDwI7PQ](https://youtu.be/vcUXmDwI7PQ)',
		].join('\n');
		const withEvidence = (evidence: string | null, links: NotionRecord['links'] = [videoLink]) =>
			record({
				sections: { ...record().sections, evidence },
				links,
			});

		it('projects a covered link dump as no evidence', () => {
			const [project] = publicProjects(snapshot([withEvidence(dump)]));
			expect(project?.evidenceMd).toBeNull();
		});

		it('keeps an uncovered link, because it is not a §07 duplicate', () => {
			const extra = '[https://example.com/report](https://example.com/report)';
			const [project] = publicProjects(snapshot([withEvidence(`${dump}\n\n${extra}`)]));
			expect(project?.evidenceMd).toContain(extra);
		});

		it('keeps authored prose but drops a bare link line repeating §07', () => {
			const prose =
				'### Media\n\n試作を公開した。\n\n[https://youtu.be/vcUXmDwI7PQ](https://youtu.be/vcUXmDwI7PQ)';
			const [project] = publicProjects(snapshot([withEvidence(prose)]));
			expect(project?.evidenceMd).toBe('### Media\n\n試作を公開した。');
		});

		// Issue #1748 re-audit — ae-a8n's evidence opens with bare
		// `- [GitHub]` / `- [npm]` items naming the same destinations the
		// Links section renders below; only the whole-line repeats go.
		it('drops bare link items repeating the record links, keeps the rest', () => {
			const links = [
				{ kind: 'repo' as const, label: 'GitHub', url: 'https://github.com/o/r', displayOrder: 0 },
				{
					kind: 'other' as const,
					label: 'npm',
					url: 'https://www.npmjs.com/package/o-r',
					displayOrder: 1,
				},
			];
			const body = [
				'- [GitHub](https://github.com/o/r)',
				'- [npm](https://www.npmjs.com/package/o-r)',
				'',
				'### 関連資料',
				'',
				'- [README](https://github.com/o/r/blob/main/README.md)',
				'- [報告書](https://example.com/report) — 詳細',
			].join('\n');
			const [project] = publicProjects(
				snapshot([record({ sections: { ...record().sections, evidence: body }, links })]),
			);
			expect(project?.evidenceMd).toBe(
				[
					'### 関連資料',
					'',
					'- [README](https://github.com/o/r/blob/main/README.md)',
					'- [報告書](https://example.com/report) — 詳細',
				].join('\n'),
			);
		});

		// Issue #1473 — the v2 ordered body projects verbatim: no cleaner
		// runs on authored content, and a `media` block's index resolves
		// to the record media row's `r2Key`.
		describe('ordered body (v2)', () => {
			it.each([
				[
					'トップページ',
					'portfolio/notion/d7c8151474afb4b7b15c96b0a37602db22cb88b521452765e5ea4f366b03f96d.png',
				],
				[
					'ポートフォリオ一覧',
					'portfolio/notion/bc7bffb48d60a028c73acad4826f25baff862c43ab853c01f819d41df58f199e.png',
				],
			] as const)('identifies the previous %s only for the reviewed capture', (screen, key) => {
				const label = `my-web-2026 公開版${screen}（rebuildup.dev）`;
				const previous = `my-web-2026 旧版の${screen}（rebuildup.dev）`;
				const project = (
					slug: string,
					r2Key: string,
					alt = label,
					caption: string | null = label,
				) =>
					publicProjects(
						snapshot([
							bodyRecord({
								slug,
								media: [media({ r2Key, alt, caption })],
								body: [{ type: 'media', index: 0 }],
							}),
						]),
					)[0];
				const corrected = project('my-web-2026', key);
				expect(corrected?.media[0]).toMatchObject({
					alt: previous,
					caption: previous,
					r2Key: key,
				});
				expect(corrected?.bodyBlocks).toEqual([{ type: 'media', r2Key: key }]);
				expect(project('my-web-2026', 'portfolio/notion/new.png')?.media[0]).toMatchObject({
					alt: label,
					caption: label,
				});
				expect(project('other', key)?.media[0]).toMatchObject({ alt: label, caption: label });
				expect(project('my-web-2026', key, 'updated', null)?.media[0]).toMatchObject({
					alt: 'updated',
					caption: null,
				});
			});

			it('projects the body blocks in document order with media resolved', () => {
				const [project] = publicProjects(
					snapshot([
						bodyRecord({
							media: [media({ r2Key: 'portfolio/notion/aaa.png' })],
							body: [
								{ type: 'paragraph', markdown: '前文。' },
								{ type: 'media', index: 0 },
								{ type: 'paragraph', markdown: '後文。' },
							],
						}),
					]),
				);
				expect(project?.bodyBlocks).toEqual([
					{ type: 'paragraph', markdown: '前文。' },
					{ type: 'media', r2Key: 'portfolio/notion/aaa.png' },
					{ type: 'paragraph', markdown: '後文。' },
				]);
				// The six-section fields carry no content on a v2 record.
				expect(project?.motivationMd).toBe('');
				expect(project?.evidenceMd).toBeNull();
			});

			it('never runs the migration-artifact cleaners on an authored body', () => {
				// A paragraph that repeats verbatim and a bare URL are
				// authored choices under v2 — the exhibit.ts rules exist for
				// provable legacy-migration bodies only.
				const [project] = publicProjects(
					snapshot([
						bodyRecord({
							body: [
								{ type: 'paragraph', markdown: '同じ文。' },
								{ type: 'paragraph', markdown: '同じ文。' },
								{ type: 'link', label: 'Example', url: 'https://example.com' },
							],
							links: [
								{
									kind: 'other',
									label: 'Example',
									url: 'https://example.com',
									displayOrder: 0,
								},
							],
						}),
					]),
				);
				expect(project?.bodyBlocks).toHaveLength(3);
				expect(project?.bodyBlocks?.[2]).toEqual({
					type: 'link',
					label: 'Example',
					url: 'https://example.com',
				});
			});
		});

		// multislicer carried the same inventory dump in `implementation`
		// — the rule is section-agnostic.
		it('projects a covered implementation dump as no implementation', () => {
			const rec = record({
				sections: { ...record().sections, implementation: dump },
				links: [videoLink],
			});
			const [project] = publicProjects(snapshot([rec]));
			expect(project?.implementationMd).toBeNull();
		});

		// kosen-procon-pv listed the same post twice — once as x.com and
		// once as twitter.com — and the inventory dump check missed the
		// pair because the hosts compare unequal. The URL identity
		// collapses both spellings (and drops the ?s= share tracking).
		it('treats x.com and twitter.com spellings of one status as the same link', () => {
			const status = '361do_sleep/status/1845653703463989526';
			const post = {
				kind: 'other' as const,
				label: null,
				url: `https://x.com/${status}?s=20`,
				displayOrder: 0,
			};
			const body = [
				`[https://twitter.com/${status}](https://twitter.com/${status})`,
				`[https://x.com/${status}](https://x.com/${status})`,
			].join('\n');
			const [project] = publicProjects(snapshot([withEvidence(body, [post])]));
			expect(project?.evidenceMd).toBeNull();
		});

		// The migration also left `### Media` shells — a body that is
		// only a heading once its link inventory is gone. Thirteen
		// public evidence sections rendered an empty heading.
		it('projects a heading-only body as no section', () => {
			const [project] = publicProjects(snapshot([withEvidence('### Media', [])]));
			expect(project?.evidenceMd).toBeNull();
		});

		// ch4nge / propose / usoto pasted the same bare link line twice
		// inside authored bodies; the second occurrence is residue.
		it('collapses a bare link line repeated inside the body', () => {
			const link =
				'[https://www.youtube.com/watch?v=rKprmWQP7l0](https://www.youtube.com/watch?v=rKprmWQP7l0)';
			const body = [
				link,
				'',
				link,
				'',
				'三途くお 様',
				'',
				'[https://x.com/snzkuo](https://x.com/snzkuo)',
			].join('\n');
			const [project] = publicProjects(snapshot([withEvidence(body, [])]));
			expect(project?.evidenceMd).toBe(
				[link, '', '三途くお 様', '', '[https://x.com/snzkuo](https://x.com/snzkuo)'].join('\n'),
			);
		});

		// stretch-v01 / flashbeat / aulymo-v02 close with a Notion
		// bookmark residue — `- https://… (video/youtube)` — that the
		// lexer cannot link, so the URL rendered as dead text.
		it('linkifies a whole-line bare URL bookmark residue', () => {
			const body = ['説明文。', '', '- https://youtu.be/D0pItdcPWqE (video/youtube)'].join('\n');
			const [project] = publicProjects(snapshot([withEvidence(body, [])]));
			expect(project?.evidenceMd).toBe(
				['説明文。', '', '- [https://youtu.be/D0pItdcPWqE](https://youtu.be/D0pItdcPWqE)'].join(
					'\n',
				),
			);
		});

		// stretch-v01 / flashbeat / aulymo-v02 open with the project
		// title pasted twice in a row — adjacent junk, not structure.
		it('collapses an adjacent repeated prose line', () => {
			const body = [
				'Aeエフェクトプラグイン Stretch',
				'',
				'Aeエフェクトプラグイン Stretch',
				'',
				'AeでAviutlの引き伸ばしを再現しました。',
			].join('\n');
			const [project] = publicProjects(snapshot([withEvidence(body, [])]));
			expect(project?.evidenceMd).toBe(
				['Aeエフェクトプラグイン Stretch', '', 'AeでAviutlの引き伸ばしを再現しました。'].join('\n'),
			);
		});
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

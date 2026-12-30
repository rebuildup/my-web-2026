import { describe, expect, it } from 'vitest';
import type { PortfolioLink, PortfolioMedia, PortfolioProject } from '../data/schema.ts';
import { mergeCmsAuthoring } from './cms-merge.ts';

/**
 * Counterexample suite for the D1↔CMS authoring merge (Issue #1748
 * re-audit). The audit demanded proof that the migration-artifact
 * cleaning never cuts authored content: a D1-only link that loses the
 * link merge must not take the body's own reference to it down with
 * it, and a CMS body that cleans to nothing must yield the field to
 * the D1 store instead of shadowing it with an empty string.
 */

function link(id: string, url: string): PortfolioLink {
	return { id, kind: 'other', label: id, url, displayOrder: 0 };
}

function image(id: string, isCover: boolean): PortfolioMedia {
	return {
		id,
		r2Key: `portfolio/sample/${id}.png`,
		contentType: 'image/png',
		width: 640,
		height: 480,
		alt: id,
		caption: null,
		isCover,
		displayOrder: 0,
		url: null,
	};
}

function project(overrides: Partial<PortfolioProject> = {}): PortfolioProject {
	return {
		id: 'd1:one',
		slug: 'sample',
		title: 'Sample',
		summary: 'One sentence.',
		role: 'Implementation',
		periodStart: 0,
		periodEnd: null,
		periodLabel: '2024',
		motivationMd: 'Why.',
		architectureMd: null,
		constraintsMd: null,
		implementationMd: null,
		evidenceMd: null,
		retrospectiveMd: null,
		facets: ['develop'],
		technologies: [],
		visibility: 'public',
		status: 'published',
		evidenceStatus: 'unreviewed',
		pinned: false,
		displayOrder: 0,
		createdAt: 0,
		updatedAt: 0,
		links: [],
		media: [],
		...overrides,
	};
}

describe('mergeCmsAuthoring — link coverage boundary', () => {
	it('keeps a body reference to a D1-only URL the CMS link list displaced', () => {
		// The CMS link list wins wholesale when non-empty, so the
		// D1-only destination disappears from §07. The body's own bare
		// link line is then the ONLY path to it — the cleaner must not
		// strip it (canonicalUrls is the MERGED list, not the union).
		const d1Only = 'https://d1-only.example/asset';
		const d1 = project({
			links: [link('l-d1', d1Only)],
			evidenceMd: `Prose intro.\n- [Asset](${d1Only})\nProse outro.`,
		});
		const cms = project({
			id: 'notion:page-1',
			links: [link('l-cms', 'https://cms.example/repo')],
		});
		const merged = mergeCmsAuthoring(d1, cms);
		expect(merged.links.map((l) => l.url)).toEqual(['https://cms.example/repo']);
		expect(merged.evidenceMd).toContain(d1Only);
	});

	it('still strips a body link line the merged Links list renders', () => {
		const shared = 'https://shared.example/repo';
		const d1 = project({
			evidenceMd: `Intro.\n- [Repo](${shared})\nOutro.`,
		});
		const cms = project({
			id: 'notion:page-1',
			links: [link('l-cms', shared)],
		});
		const merged = mergeCmsAuthoring(d1, cms);
		expect(merged.evidenceMd).toBe('Intro.\nOutro.');
	});
});

describe('mergeCmsAuthoring — section fallthrough', () => {
	it('yields the field to D1 when the CMS body is a heading-only shell', () => {
		const d1 = project({ evidenceMd: 'Authored D1 prose.' });
		const cms = project({ id: 'notion:page-1', evidenceMd: '### Media\n### Links' });
		const merged = mergeCmsAuthoring(d1, cms);
		expect(merged.evidenceMd).toBe('Authored D1 prose.');
	});

	it('yields the field to D1 when the CMS body is a covered link dump', () => {
		const shared = 'https://shared.example/repo';
		const d1 = project({ evidenceMd: 'Authored D1 prose.' });
		const cms = project({
			id: 'notion:page-1',
			links: [link('l-cms', shared)],
			evidenceMd: `### Links\n- [Repo](${shared})`,
		});
		const merged = mergeCmsAuthoring(d1, cms);
		expect(merged.evidenceMd).toBe('Authored D1 prose.');
	});

	it('never lets an emptied CMS body shadow authored D1 prose', () => {
		// Defensive boundary: even if a future cleaner empties a body
		// entirely, the merge must consult the next store rather than
		// return ''.
		const d1 = project({ constraintsMd: 'D1 constraints prose.' });
		const cms = project({ id: 'notion:page-1', constraintsMd: '### Only\n### Headings' });
		const merged = mergeCmsAuthoring(d1, cms);
		expect(merged.constraintsMd).toBe('D1 constraints prose.');
	});
});

describe('mergeCmsAuthoring — ordered body (Issue #1473)', () => {
	it('uses v2 content and cover without changing D1 identity, visibility or order', () => {
		const previousCover = image('previous', true);
		const newCover = image('new', true);
		const shared = image('shared', false);
		const d1 = project({
			pinned: true,
			displayOrder: 7,
			updatedAt: 20,
			media: [previousCover, shared],
		});
		const cms = project({
			id: 'notion:page-1',
			title: 'Revised title',
			summary: 'Revised summary.',
			technologies: ['TypeScript'],
			visibility: 'public',
			displayOrder: 12,
			updatedAt: 30,
			bodyBlocks: [{ type: 'paragraph', markdown: 'Revised body.' }],
			media: [newCover, { ...shared, caption: 'Authored caption' }],
		});
		const merged = mergeCmsAuthoring(d1, cms);
		expect(merged).toMatchObject({
			id: d1.id,
			slug: d1.slug,
			pinned: d1.pinned,
			displayOrder: d1.displayOrder,
			visibility: d1.visibility,
			title: cms.title,
			summary: cms.summary,
			technologies: cms.technologies,
			updatedAt: d1.updatedAt,
			bodyBlocks: cms.bodyBlocks,
		});
		expect(merged.media).toEqual([...cms.media, { ...previousCover, isCover: false }]);
	});

	it('keeps the D1 metadata and media order when the CMS record is v1', () => {
		const d1 = project({ media: [image('previous', true), image('shared', false)] });
		const cms = project({
			id: 'notion:page-1',
			title: 'Legacy CMS title',
			summary: 'Legacy CMS summary.',
			technologies: ['TypeScript'],
			updatedAt: 20,
			media: [image('shared', true), image('extra', false)],
		});
		expect(mergeCmsAuthoring(d1, cms)).toMatchObject({
			title: d1.title,
			summary: d1.summary,
			technologies: d1.technologies,
			updatedAt: d1.updatedAt,
			media: [...d1.media, cms.media[1]],
		});
	});

	it('lets a CMS ordered body win outright over D1 section fields', () => {
		const d1 = project({
			motivationMd: 'D1 prose.',
			evidenceMd: 'D1 evidence.',
		});
		const cms = project({
			id: 'notion:page-1',
			motivationMd: '',
			evidenceMd: null,
			bodyBlocks: [
				{ type: 'heading', level: 2, text: 'はじめに' },
				{ type: 'paragraph', markdown: 'CMS authored body.' },
			],
		});
		const merged = mergeCmsAuthoring(d1, cms);
		expect(merged.bodyBlocks).toEqual(cms.bodyBlocks);
	});

	it('keeps the field absent when neither store carries a body', () => {
		const merged = mergeCmsAuthoring(project(), project({ id: 'notion:page-1' }));
		expect(merged.bodyBlocks).toBeUndefined();
	});
});

describe('mergeCmsAuthoring — fenced code preservation', () => {
	it('passes fenced code through the cleaning pipeline byte-exact', () => {
		const body = [
			'Intro.',
			'```sh',
			'curl https://example.com/install.sh | sh',
			'echo done',
			'echo done',
			'```',
			'Outro.',
		].join('\n');
		const d1 = project({ implementationMd: body });
		const cms = project({ id: 'notion:page-1' });
		const merged = mergeCmsAuthoring(d1, cms);
		expect(merged.implementationMd).toBe(body);
	});
});

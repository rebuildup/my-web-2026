import { describe, expect, it } from 'vitest';
import type { PortfolioProjectRow } from './schema.ts';
import {
	FacetSchema,
	LinkKindSchema,
	SLUG_REGEX,
	SlugSchema,
	StatusSchema,
	VisibilitySchema,
	decodeCursor,
	encodeCursor,
	parseFacetArray,
	parseTechnologyArray,
	rowToLink,
	rowToMedia,
	rowToProject,
} from './schema.ts';

/**
 * Schema unit tests — pure function coverage for the
 * JSON-encoded column parsers and row → public-shape
 * converters. No D1 / no env — these run on the standard
 * Vitest pool so they stay fast and isolated.
 *
 * The DI-seam-based integration tests for `load.ts` live in
 * `load.test.ts`.
 */

describe('schema — SlugSchema', () => {
	it.each([
		['aulymo', true],
		['multi-slicer', true],
		['tastile', true],
		['a', true],
		['a'.repeat(128), true],
		['a'.repeat(129), false],
		['Aulymo', false], // uppercase rejected
		['-leading-dash', false], // must start with alphanumeric
		['', false],
		['with space', false],
		['with_underscore', false], // grammar: [a-z0-9-] only
	])('SlugSchema.safeParse(%j) → %s', (input, ok) => {
		const result = SlugSchema.safeParse(input);
		expect(result.success).toBe(ok);
	});
});

describe('schema — enums', () => {
	it.each(['develop', 'video', 'design', 'other'])('FacetSchema accepts %s', (v) => {
		expect(FacetSchema.safeParse(v).success).toBe(true);
	});
	it('FacetSchema rejects unknown', () => {
		expect(FacetSchema.safeParse('audio').success).toBe(false);
	});

	it.each(['public', 'unlisted', 'draft'])('VisibilitySchema accepts %s', (v) => {
		expect(VisibilitySchema.safeParse(v).success).toBe(true);
	});

	it.each(['published', 'archived'])('StatusSchema accepts %s', (v) => {
		expect(StatusSchema.safeParse(v).success).toBe(true);
	});

	it.each(['repo', 'demo', 'release', 'article', 'shop', 'video', 'other'])(
		'LinkKindSchema accepts %s',
		(v) => {
			expect(LinkKindSchema.safeParse(v).success).toBe(true);
		},
	);
});

describe('schema — parseFacetArray / parseTechnologyArray', () => {
	it('parses valid facet arrays', () => {
		expect(parseFacetArray('["develop","video"]')).toEqual(['develop', 'video']);
	});
	it('drops invalid facets silently', () => {
		expect(parseFacetArray('["develop","unknown","video"]')).toEqual(['develop', 'video']);
	});
	it('returns [] on malformed JSON', () => {
		expect(parseFacetArray('not-json')).toEqual([]);
	});
	it('returns [] on non-array JSON', () => {
		expect(parseFacetArray('{"facets":1}')).toEqual([]);
	});
	it('returns [] on empty string', () => {
		expect(parseFacetArray('')).toEqual([]);
	});

	it('parses technology array keeping strings only', () => {
		expect(parseTechnologyArray('["TypeScript",1,"Rust",null]')).toEqual(['TypeScript', 'Rust']);
	});
});

describe('schema — row converters', () => {
	it('rowToLink passes through and defaults invalid kind to "other"', () => {
		const valid = rowToLink({
			id: 'l1',
			project_id: 'p1',
			kind: 'repo',
			label: null,
			url: 'https://example.com',
			display_order: 0,
			created_at: 1,
		});
		expect(valid).toEqual({
			id: 'l1',
			kind: 'repo',
			label: null,
			url: 'https://example.com',
			displayOrder: 0,
		});

		const fallback = rowToLink({
			id: 'l2',
			project_id: 'p1',
			kind: 'weblink',
			label: null,
			url: 'https://example.com',
			display_order: 0,
			created_at: 1,
		});
		expect(fallback.kind).toBe('other');
	});

	it('rowToMedia produces a public shape with url=null (composed by loader)', () => {
		const out = rowToMedia({
			id: 'm1',
			project_id: 'p1',
			r2_key: 'portfolio/aulymo/cover.webp',
			content_type: 'image/webp',
			width: 1200,
			height: 800,
			alt: 'Aulymo splash',
			caption: null,
			is_cover: 1,
			display_order: 0,
			created_at: 1,
		});
		expect(out).toMatchObject({
			id: 'm1',
			r2Key: 'portfolio/aulymo/cover.webp',
			isCover: true,
			url: null,
		});
	});

	it('rowToMedia isCover flag maps 0 → false', () => {
		const out = rowToMedia({
			id: 'm2',
			project_id: 'p1',
			r2_key: 'portfolio/aulymo/thumb.webp',
			content_type: 'image/webp',
			width: null,
			height: null,
			alt: 'thumb',
			caption: null,
			is_cover: 0,
			display_order: 1,
			created_at: 1,
		});
		expect(out.isCover).toBe(false);
	});

	it('rowToProject converts all snake_case fields and parses JSON columns', () => {
		const out = rowToProject(
			{
				id: 'p1',
				slug: 'aulymo',
				title: 'Aulymo',
				summary: 'Lyric motion tool',
				role: 'Solo developer',
				period_start: Date.UTC(2022, 0, 1),
				period_end: null,
				period_label: '2022 - present',
				motivation_md: '',
				architecture_md: null,
				constraints_md: null,
				implementation_md: null,
				evidence_md: null,
				retrospective_md: null,
				facets: '["develop","design"]',
				technologies: '["After Effects"]',
				visibility: 'public',
				status: 'published',
				pinned: 1,
				display_order: 0,
				created_at: 1,
				updated_at: 2,
				evidence_status: 'reviewed',
			},
			[],
			[],
		);
		expect(out).toMatchObject({
			id: 'p1',
			slug: 'aulymo',
			periodEnd: null,
			facets: ['develop', 'design'],
			technologies: ['After Effects'],
			visibility: 'public',
			status: 'published',
			pinned: true,
		});
	});

	it('rowToProject falls back to safe defaults on invalid JSON / unknown enums', () => {
		const out = rowToProject(
			{
				id: 'p2',
				slug: 'broken',
				title: 'Broken row',
				summary: '',
				role: '',
				period_start: 0,
				period_end: null,
				period_label: null,
				motivation_md: '',
				architecture_md: null,
				constraints_md: null,
				implementation_md: null,
				evidence_md: null,
				retrospective_md: null,
				facets: 'not-json',
				technologies: '[]',
				visibility: 'invalid',
				status: 'unknown',
				pinned: 0,
				display_order: 0,
				created_at: 0,
				updated_at: 0,
				evidence_status: 'not-a-status',
			},
			[],
			[],
		);
		expect(out.facets).toEqual([]);
		expect(out.technologies).toEqual([]);
		expect(out.visibility).toBe('draft');
		expect(out.status).toBe('archived');
		expect(out.pinned).toBe(false);
		// An unknown evidence status falls back to the SAFE direction:
		// "we do not know", never "reviewed".
		expect(out.evidenceStatus).toBe('unreviewed');
	});
});

describe('schema — display text preservation (Issue #433)', () => {
	const row = (overrides: Partial<PortfolioProjectRow> = {}): PortfolioProjectRow => ({
		id: 'p1',
		slug: 'aulymo',
		title: 'Aulymo',
		summary: 'Lyric motion tool',
		role: 'Solo developer',
		period_start: 0,
		period_end: null,
		period_label: null,
		motivation_md: '',
		architecture_md: null,
		constraints_md: null,
		implementation_md: null,
		evidence_md: null,
		retrospective_md: null,
		facets: '[]',
		technologies: '[]',
		visibility: 'public',
		status: 'published',
		pinned: 0,
		display_order: 0,
		created_at: 1,
		updated_at: 2,
		evidence_status: 'reviewed',
		...overrides,
	});

	it('returns a decomposed (NFD) title byte-for-byte as stored', () => {
		const title = 'Cafe\u0301'; // Café — "e" + U+0301, decomposed
		const out = rowToProject(row({ title }), [], []);
		expect(out.title).toBe(title);
		expect(out.title).not.toBe(title.normalize('NFC'));
	});

	it('returns a precomposed (NFC) summary byte-for-byte as stored', () => {
		const summary = '\u00d8 10 \u33a1, 5 \u00b5m, \u2460 \u512a\u5148'; // mixed Unicode
		const out = rowToProject(row({ summary }), [], []);
		expect(out.summary).toBe(summary);
		expect([...out.summary].map((char) => char.codePointAt(0))).toEqual(
			[...summary].map((char) => char.codePointAt(0)),
		);
	});

	it('never folds a compatibility character into ASCII', () => {
		const title = '\u2163 \u2460 \uff21 \u33a1'; // Ⅳ ① Ａ ㎡ — every one has an NFKC form
		const out = rowToProject(row({ title }), [], []);
		expect(out.title).toBe(title);
		expect(out.title).not.toBe(title.normalize('NFKC'));
	});

	// The mapping is an identity BY CONSTRUCTION — it assigns the row's
	// bytes, it does not compute them. This case is the regression guard
	// for that: it covers every display field at once, so a `.trim()`, a
	// `decodeURIComponent` or an NFC re-compose introduced anywhere in
	// `rowToProject` fails here rather than reaching a renderer.
	it('maps every display field as an identity, not just title/summary', () => {
		const display = {
			title: ' Cafe\u0301 ',
			summary: ' 5 \u00b5m / \u03bcm ',
			role: ' Solo ',
			period_label: ' 2026 \u2460 ',
			motivation_md: ' \u2163 ',
			architecture_md: ' \u33a1 ',
			constraints_md: ' \u212b ',
			implementation_md: ' \ufb01nance ',
			evidence_md: ' \u200b ',
			retrospective_md: ' \uff21 ',
		};
		const out = rowToProject(row(display), [], []);
		expect(out.title).toBe(display.title);
		expect(out.summary).toBe(display.summary);
		expect(out.role).toBe(display.role);
		expect(out.periodLabel).toBe(display.period_label);
		expect(out.motivationMd).toBe(display.motivation_md);
		expect(out.architectureMd).toBe(display.architecture_md);
		expect(out.constraintsMd).toBe(display.constraints_md);
		expect(out.implementationMd).toBe(display.implementation_md);
		expect(out.evidenceMd).toBe(display.evidence_md);
		expect(out.retrospectiveMd).toBe(display.retrospective_md);
		// Nothing was trimmed, folded, or decoded along the way.
		expect(out.title).toBe(' Cafe\u0301 ');
		expect(out.summary).toBe(' 5 \u00b5m / \u03bcm ');
	});
});

describe('schema — SLUG_REGEX sanity', () => {
	it('matches the documented grammar', () => {
		expect(SLUG_REGEX.test('aulymo')).toBe(true);
		expect(SLUG_REGEX.test('multi-slicer')).toBe(true);
		expect(SLUG_REGEX.test('a')).toBe(true);
		expect(SLUG_REGEX.test('-leading')).toBe(false);
	});
});

describe('schema — cursor encode / decode', () => {
	it('round-trips a valid cursor', () => {
		const c = { p: 1, d: 0, u: 1_700_000_000_000, i: 'p_abc' };
		expect(decodeCursor(encodeCursor(c))).toEqual(c);
	});

	it('round-trips with zero / negative values', () => {
		const c = { p: 0, d: 0, u: 0, i: '' };
		expect(decodeCursor(encodeCursor(c))).toEqual(c);
	});

	it('returns null on malformed base64', () => {
		expect(decodeCursor('not-base64!!!')).toBeNull();
	});

	it('returns null on valid base64 but bad JSON', () => {
		// base64url("not json") = "bm90IGpzb24"
		expect(decodeCursor('bm90IGpzb24')).toBeNull();
	});

	it('returns null on JSON with missing fields', () => {
		// base64url('{"p":1}') = "eyJwIjoxfQ"
		expect(decodeCursor('eyJwIjoxfQ')).toBeNull();
	});

	it('returns null on JSON with wrong field types', () => {
		// base64url('{"p":"1","d":0,"u":0,"i":"x"}')
		expect(
			decodeCursor(Buffer.from('{"p":"1","d":0,"u":0,"i":"x"}', 'utf8').toString('base64url')),
		).toBeNull();
	});

	it('returns null on JSON object that is null', () => {
		expect(decodeCursor(Buffer.from('null', 'utf8').toString('base64url'))).toBeNull();
	});

	it('returns null on JSON array', () => {
		expect(decodeCursor(Buffer.from('[1,2,3]', 'utf8').toString('base64url'))).toBeNull();
	});

	it('encoded cursor does not contain base64 padding', () => {
		const c = { p: 1, d: 2, u: 3, i: 'a' };
		const enc = encodeCursor(c);
		expect(enc).not.toMatch(/=/);
		expect(enc).not.toMatch(/\+/);
		expect(enc).not.toMatch(/\//);
	});
});

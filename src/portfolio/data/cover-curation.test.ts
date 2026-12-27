import { describe, expect, it } from 'vitest';
import { notionProjects } from '../notion/reader.ts';
import { mergeCmsAuthoring } from './cms-merge.ts';

/**
 * Cover curation invariants for the public catalog (Issue #1597).
 *
 * Why these assertions live next to the data contract
 * ---------------------------------------------------
 * The published cover resolves through a fixed chain, and each hop has a
 * different owner:
 *
 *   1. **Notion (editor, source of truth)** — the page's FIRST image block in
 *      document order becomes `isCover` (`scripts/_notion/mapper.mjs`,
 *      `isCover: displayOrder === 0`).
 *   2. **`snapshot.json` (committed canonical the Worker bundles)** —
 *      regenerated verbatim from Notion by
 *      `scripts/sync/portfolio-notion.mjs`. A hand-applied repair here is
 *      therefore provisional until the same change exists in Notion; the
 *      assertions below make a sync that regresses the repair FAIL LOUDLY
 *      instead of silently reverting the public catalog.
 *   3. **D1 curation (storage)** — when D1 holds the slug, the rendered cover
 *      stays whatever D1 curated (`cms-merge.ts`); except for the exact mismatches below. A D1 row without a cover
 *      takes the CMS cover through the media union. Production D1 repair is
 *      an operator step (runbook: `docs/runbook/data/portfolio-d1-repair.md`).
 *
 * The cross-record key assertion is the general form of the defect #1597
 * fixed: nulloto carried a media entry byte-identical (same content-addressed
 * R2 key) to kosen-fes2025-ending's cover, so the list showed another work's
 * image. The same image also appeared with different keys in D1 and in the
 * snapshot. Key uniqueness alone does not prove that images differ.
 */

const records = notionProjects().filter(
	(p) => p.status === 'published' && p.visibility === 'public',
);

describe('portfolio cover curation (Issue #1597)', () => {
	it('never shares one media object across different records', () => {
		const byKey = new Map<string, Set<string>>();
		for (const r of records) {
			for (const m of r.media) {
				const owners = byKey.get(m.r2Key) ?? new Set<string>();
				owners.add(r.slug);
				byKey.set(m.r2Key, owners);
			}
		}
		const shared = [...byKey.entries()].filter(([, owners]) => owners.size > 1);
		expect(shared.map(([key, owners]) => `${key} -> ${[...owners].sort().join(', ')}`)).toEqual([]);
	});

	it('curates at most one cover per published record', () => {
		const multi = records
			.map((r) => ({ slug: r.slug, covers: r.media.filter((m) => m.isCover) }))
			.filter((r) => r.covers.length > 1);
		expect(multi).toEqual([]);
	});

	it('uses the available application screen instead of a badge strip or unpublished crop', () => {
		const acTest = records.find((r) => r.slug === 'ac-test');
		expect(acTest).toBeDefined();
		const cover = acTest?.media.find((m) => m.isCover);
		expect(cover?.r2Key).toBe(
			'portfolio/notion/68e61e9cf17c3fcb8ff07619dd26f95fcd11001f81186ad78b298b50637c9c31.png',
		);
		expect(cover?.r2Key).not.toBe(
			'portfolio/notion/ca20751a8a539950cb234adab00960c2e0bc056f5d46e6287e72e2e7a40ff22b.png',
		);
	});

	it('keeps the repaired cover for homura (own MV frame, not the empty fade-in frame)', () => {
		const homura = records.find((r) => r.slug === 'homura');
		const cover = homura?.media.find((m) => m.isCover);
		expect(cover?.r2Key).toBe(
			'portfolio/homura/homura/media_1763979419960_eivupgusy-videoframe_105087.png',
		);
		expect(cover?.r2Key).not.toBe(
			'portfolio/homura/homura/media_1763979365296_rd5fl2mhf-videoframe_22232.png',
		);
	});

	it('keeps nulloto free of the misattributed kosen-fes2025-ending frame', () => {
		const nulloto = records.find((r) => r.slug === 'nulloto');
		expect(
			nulloto?.media.some(
				(m) =>
					m.r2Key ===
					'portfolio/kosen-fes2025-ending/kosen-fes2025-ending/media_1763992067922_j122vo5a7-vlcsnap-2025-11-24-19h38m34s975.png',
			),
		).toBe(false);
	});

	it('keeps kakumei free of the non-image "upload-test" entry', () => {
		const kakumei = records.find((r) => r.slug === 'kakumei');
		expect(kakumei?.media.some((m) => m.r2Key.includes('test-upload'))).toBe(false);
	});
});

describe('recognizable artwork across catalogues and shared links', () => {
	it('never presents a source filename or blank cover description to the reader', () => {
		const broken = [];
		for (const project of records) {
			const cover = project.media.find((m) => m.isCover) ?? project.media[0];
			if (!cover) continue;
			const technical =
				/^(?:videoframe_|vlcsnap-|スクリーンショット |IMG_|\d{8}_|Web \d|パンフレット-\d)|\.(gif|png|jpe?g)$/i;
			if (!cover.alt.trim() || technical.test(cover.alt) || technical.test(cover.caption ?? ''))
				broken.push(project.slug);
		}
		expect(broken).toEqual([]);
	});

	it('uses the observed artwork even when a legacy D1 row has only a filename', () => {
		const work = records.find((p) => p.slug === 'm5-clock');
		if (!work?.media[0]) throw new Error('Missing clock fixture');
		const photo = { ...work.media[0], alt: 'IMG_20251205_184639.jpg', caption: null };
		const read = (media: typeof photo) =>
			mergeCmsAuthoring({ ...work, media: [media] }, work).media[0];
		expect(read(photo)?.alt).toContain('18:46');
		expect(read({ ...photo, alt: 'Author supplied description' })?.alt).toBe(
			'Author supplied description',
		);
		expect(read({ ...photo, r2Key: 'portfolio/m5-clock/new.jpg', alt: '' })?.alt).toBe('');
		expect(mergeCmsAuthoring({ ...work, slug: 'different', media: [photo] }).media[0]?.alt).toBe(
			photo.alt,
		);
	});

	it('rejects the stale filename of a different frame on the specific Seishun cover', () => {
		const work = records.find((p) => p.slug === 'seishun');
		if (!work?.media[0]) throw new Error('Missing video fixture');
		const actual = work.media[0];
		const wrong = 'videoframe_18304.png';
		const legacy = { ...actual, alt: wrong, caption: wrong };
		const result = mergeCmsAuthoring({ ...work, media: [legacy] }, work);
		expect(result.media[0]?.alt).toContain('韓国語');
		expect(result.media[0]?.caption).toBeNull();
		const later = { ...legacy, alt: 'A later description', caption: 'A later caption' };
		expect(mergeCmsAuthoring({ ...work, media: [later] }, work).media[0]).toEqual(later);
		const replacement = { ...legacy, r2Key: 'portfolio/seishun/fresh.png' };
		expect(mergeCmsAuthoring({ ...work, media: [replacement] }, work).media[0]).toEqual(
			replacement,
		);
	});

	it.each([
		['icon-tegaki-anime', '20260408_gif_30ms_103.png', '黄色'],
		['tegaki-anime', 'vlcsnap-2025-07-30-10h28m02s858.png', '青'],
	])(
		'keeps the original animation of %s available behind a matching still',
		(slug, still, word) => {
			const work = records.find((p) => p.slug === slug);
			if (!work) throw new Error('Missing animation fixture');
			const poster = work.media[0];
			const animation = work.media.find((m) => m.contentType === 'image/gif');
			expect(poster?.isCover).toBe(true);
			expect(poster?.r2Key.endsWith(still)).toBe(true);
			expect(poster?.alt).toContain(word);
			expect(animation?.isCover).toBe(false);
			if (!animation) throw new Error('Missing original animation');
			const legacy = { ...animation, isCover: true };
			expect(mergeCmsAuthoring({ ...work, media: [legacy] }, work).media[0]?.r2Key).toBe(
				poster?.r2Key,
			);
			expect(mergeCmsAuthoring({ ...work, media: [legacy] }).media[0]?.r2Key).toBe(animation.r2Key);
			const replacement = { ...legacy, r2Key: 'portfolio/new.gif' };
			expect(mergeCmsAuthoring({ ...work, media: [replacement] }, work).media[0]?.r2Key).toBe(
				replacement.r2Key,
			);
		},
	);
});

describe('which work does the visitor see?', () => {
	const get = (slug: string) => {
		const record = records.find((p) => p.slug === slug);
		if (!record) throw new Error('expected a public work');
		return record;
	};
	const wrong =
		'portfolio/nulloto/NullOto/media_1763992021441_gqoz0974e-vlcsnap-2025-11-24-19h38m34s975.png';
	const nulloto = get('nulloto');
	const cover = nulloto.media[0];
	const festival = get('kosen-fes2025-ending').media[0];
	const legacy = { ...cover, r2Key: wrong, isCover: true };
	it('drops both copies of the festival frame for NullOto and preserves its original project', () => {
		const result = mergeCmsAuthoring(
			{ ...nulloto, media: [legacy, { ...cover, isCover: false }, festival] },
			nulloto,
		);
		expect(result.media[0]).toMatchObject({ r2Key: cover.r2Key, isCover: true });
		expect(result.media.some((m) => [festival.r2Key, wrong].includes(m.r2Key))).toBe(false);
		expect(result.media[0].alt).not.toMatch(/\.(png|jpg)$/i);
		expect(get('kosen-fes2025-ending').media[0].r2Key).toBe(festival.r2Key);
		expect(new Set(result.media.map((m) => m.r2Key)).size).toBe(result.media.length);
	});
	it('does not loan a cover or use a removed frame when the source is unavailable', () => {
		const result = mergeCmsAuthoring({ ...nulloto, media: [legacy] }, { ...nulloto, media: [] });
		expect(result.media).toEqual([]);
		expect(mergeCmsAuthoring({ ...nulloto, media: [legacy] }).media).toEqual([]);
		expect(
			mergeCmsAuthoring({ ...nulloto, media: [legacy] }, { ...nulloto, visibility: 'draft' }).media,
		).toEqual([]);
		expect(
			mergeCmsAuthoring({ ...nulloto, media: [legacy] }, get('kosen-fes2025-ending')).media,
		).toEqual([]);
		expect(get('ido-bata-server-bot').media).toHaveLength(0);
	});
	it('retains the next independently curated D1 cover, even if CMS still lists an older one', () => {
		const next = { ...cover, r2Key: 'portfolio/nulloto/updated.png', isCover: true };
		const result = mergeCmsAuthoring({ ...nulloto, media: [next, legacy] }, nulloto);
		expect(result.media[0]).toEqual(next);
		expect(result.media.filter((m) => m.isCover)).toEqual([next]);
	});
	it('changes only the observed Homura fade when the matching replacement exists', () => {
		const work = get('homura');
		const fade = work.media.find((m) => m.r2Key.endsWith('videoframe_22232.png'));
		if (!fade) throw new Error('missing known fade');
		const storage = {
			...work,
			media: [
				{ ...fade, isCover: true },
				{ ...work.media[0], isCover: false },
			],
		};
		const changed = mergeCmsAuthoring(storage, work);
		expect(changed.media[0]).toMatchObject({ r2Key: work.media[0].r2Key, isCover: true });
		expect(changed.media[0].alt).not.toMatch(/\.png$/i);
		expect(changed.media.filter((m) => m.isCover)).toHaveLength(1);
		expect(mergeCmsAuthoring(storage, { ...work, media: [] }).media[0].r2Key).toBe(fade.r2Key);
		const fresh = { ...fade, isCover: true, r2Key: 'portfolio/homura/new.png' };
		expect(mergeCmsAuthoring({ ...work, media: [fresh] }, work).media[0]).toEqual(fresh);
	});
	it('never reintroduces a known test attachment from storage', () => {
		const work = get('kakumei');
		const test = {
			...work.media[0],
			r2Key:
				'portfolio/kakumei/kakumei/media_1786780004253_09119921df504256a0ba073f564bde68-test-upload.png',
		};
		expect(mergeCmsAuthoring({ ...work, media: [test] }, work).media).not.toContainEqual(test);
	});
});

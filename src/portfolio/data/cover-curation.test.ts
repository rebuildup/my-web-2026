import { describe, expect, it } from 'vitest';
import { notionProjects } from '../notion/reader.ts';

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
 *      stays whatever D1 curated (`cms-merge.ts`); a D1 row without a cover
 *      takes the CMS cover through the media union. Production D1 repair is
 *      an operator step (runbook: `docs/runbook/data/portfolio-d1-repair.md`).
 *
 * The cross-record key assertion is the general form of the defect #1597
 * fixed: nulloto carried a media entry byte-identical (same content-addressed
 * R2 key) to kosen-fes2025-ending's cover, so the list showed another work's
 * image. Content addressing makes byte-identity observable from the snapshot
 * alone — no R2 access needed.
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
		expect(
			shared.map(([key, owners]) => `${key} -> ${[...owners].sort().join(', ')}`),
		).toEqual([]);
	});

	it('curates at most one cover per published record', () => {
		const multi = records
			.map((r) => ({ slug: r.slug, covers: r.media.filter((m) => m.isCover) }))
			.filter((r) => r.covers.length > 1);
		expect(multi).toEqual([]);
	});

	it('keeps the repaired cover for ac-test (own badge region, unclipped)', () => {
		const acTest = records.find((r) => r.slug === 'ac-test');
		expect(acTest).toBeDefined();
		const cover = acTest?.media.find((m) => m.isCover);
		expect(cover?.r2Key).toBe(
			'portfolio/notion/8e35207877682a04df6ebc4d062686c9bb28fae93dea9576ede431d605c764a5.png',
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
		expect(
			kakumei?.media.some((m) => m.r2Key.includes('test-upload')),
		).toBe(false);
	});
});

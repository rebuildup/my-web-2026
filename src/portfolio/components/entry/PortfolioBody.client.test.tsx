import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type {
	PortfolioAdjacent,
	PortfolioBodyBlock,
	PortfolioMedia,
	PortfolioProject,
} from '../../data/schema.ts';
import { parseSnapshot } from '../../notion/contract.ts';
import { publicProjects } from '../../notion/publish.ts';
import snapshot from '../../notion/snapshot.json';
import { PortfolioBody } from './PortfolioBody.tsx';
import { PortfolioDetail } from './PortfolioDetail.tsx';

/**
 * PortfolioBody regression tests (Issue #1740).
 *
 * This file began as `PortfolioEvidenceNotice.tsx` — the on-page
 * disclosure the owner's 2026-11-02 publication decision used to
 * oblige. That obligation is gone: publication eligibility and the
 * rights-review state are recorded separately
 * (`quality/licensing/license-publication.json` v2), the public
 * surface carries the work's own sources / credits / conditions, and
 * the internal review state is never transcribed into the page. What
 * the notice used to guarantee mechanically is now pinned here from
 * the other side: the body renders NO review-state marker and NO
 * rights boilerplate, and the generated YouTube cover is dropped only
 * when it is provably the same frame the adjacent video already
 * plays.
 *
 * Fixtures come from the committed snapshot (`sourceProject`), the
 * same real published works `PortfolioDetail.client.test.tsx` uses —
 * only the guards real data cannot exercise are mutated in.
 */

function sourceProject(slug: string) {
	const record = publicProjects(parseSnapshot(snapshot)).find((entry) => entry.slug === slug);
	if (!record) throw new Error(`Expected public project in source snapshot: ${slug}`);
	return record;
}

const UGOITA_VIDEO_ID = 'vcUXmDwI7PQ';
const OTHER_VIDEO_ID = '8erghVxQKgg';

function ugoitaVideoCover(project: PortfolioProject) {
	return { title: project.title, id: UGOITA_VIDEO_ID };
}

function renderBody(
	blocks: readonly PortfolioBodyBlock[],
	media: readonly PortfolioMedia[],
	videoCover?: { title: string; id: string },
) {
	return renderToStaticMarkup(
		<PortfolioBody blocks={blocks} media={media} videoCover={videoCover} />,
	);
}

describe('PortfolioBody — generated YouTube cover dedup', () => {
	it('drops the real cover only when the adjacent video is the selected one', () => {
		const project = sourceProject('ugoita');
		const html = renderBody(project.bodyBlocks ?? [], project.media, ugoitaVideoCover(project));
		expect(html).not.toContain('YouTubeサムネイル');
		expect(html).toContain(`youtube-nocookie.com/embed/${UGOITA_VIDEO_ID}`);
	});

	it('keeps the still when the detail page resolved no selected video', () => {
		const project = sourceProject('ugoita');
		const html = renderBody(project.bodyBlocks ?? [], project.media);
		expect(html).toContain('YouTubeサムネイル');
		expect(html).toContain(`youtube-nocookie.com/embed/${UGOITA_VIDEO_ID}`);
	});

	it('keeps the still when the adjacent video is a different YouTube id', () => {
		const project = sourceProject('ugoita');
		const html = renderBody(project.bodyBlocks ?? [], project.media, {
			title: project.title,
			id: OTHER_VIDEO_ID,
		});
		expect(html).toContain('YouTubeサムネイル');
	});

	it('keeps the still when the next block is not the video', () => {
		const project = sourceProject('ugoita');
		const blocks = [...(project.bodyBlocks ?? [])];
		const mediaIndex = blocks.findIndex((block) => block.type === 'media');
		blocks.splice(mediaIndex + 1, 0, { type: 'paragraph', markdown: '間' });
		const html = renderBody(blocks, project.media, ugoitaVideoCover(project));
		expect(html).toContain('YouTubeサムネイル');
	});

	it('keeps authored imagery that only shares the thumbnail path', () => {
		const project = sourceProject('ugoita');
		const [cover, ...rest] = project.media;
		// Same r2Key, same position before the video — but the alt and
		// caption are the author's own words, so the figure and its
		// credit stay.
		const authored = { ...cover, alt: 'メイキング写真', caption: '撮影: owner' };
		const html = renderBody(project.bodyBlocks ?? [], [authored, ...rest], {
			title: project.title,
			id: UGOITA_VIDEO_ID,
		});
		expect(html).toContain('メイキング写真');
		expect(html).toContain('撮影: owner');
	});
});

describe('PortfolioBody — video escape link', () => {
	function ugoitaVideoBlock(): Extract<PortfolioBodyBlock, { type: 'video' }> {
		const block = (sourceProject('ugoita').bodyBlocks ?? []).find(
			(entry) => entry.type === 'video',
		);
		if (block === undefined) throw new Error('ugoita has no video body block');
		return block;
	}

	it('offers a canonical YouTube link under a validated embed', () => {
		const html = renderBody([ugoitaVideoBlock()], []);
		expect(html).toContain(`youtube-nocookie.com/embed/${UGOITA_VIDEO_ID}`);
		// The fallback href is rebuilt from the validated id — the raw
		// stored URL is never trusted as a link destination.
		expect(html).toContain(`href="https://www.youtube.com/watch?v=${UGOITA_VIDEO_ID}"`);
		expect(html).toContain('target="_blank"');
		expect(html).toContain('rel="noopener noreferrer"');
		expect(html).toContain('YouTubeで見る');
	});

	it('renders an unvalidated video URL as a link, never a frame', () => {
		const block = ugoitaVideoBlock();
		const html = renderBody([{ ...block, url: 'https://example.com/watch' }], []);
		expect(html).not.toContain('<iframe');
		expect(html).not.toContain('YouTubeで見る');
		expect(html).toContain('href="https://example.com/watch"');
	});
});

const adjacent: PortfolioAdjacent = { prev: null, next: null };

describe('public surface — no internal review state (repurposed notice contract)', () => {
	it('renders an unreviewed project without any marker or rights boilerplate', () => {
		const project = sourceProject('ugoita');
		const html = renderToStaticMarkup(<PortfolioDetail project={project} adjacent={adjacent} />);
		expect(html).not.toContain('data-evidence-status');
		expect(html).not.toContain('権利情報');
		expect(html).not.toContain('掲載は記録された公開判断');
		expect(html).not.toContain('Rights information');
	});
});

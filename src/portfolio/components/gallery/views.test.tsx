import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type {
	PortfolioFacet,
	PortfolioMedia as PortfolioMediaData,
	PortfolioProject,
} from '../../data/schema.ts';
import { FACET_LABEL_JA } from '../../data/vocabulary.ts';
import { AllGallery, DesignGallery, DevelopGallery, VideoGallery } from './views.tsx';

/**
 * The four `/portfolio` compositions — Issue #1556.
 *
 * These are the assertions the review's acceptance depends on, at the
 * level a screenshot cannot pin:
 *
 *   - the category is a WORD on every tile, never a hue (WCAG 2.2 SC
 *     1.4.1). The 2025 rebuild stripped the facet pills and the #794
 *     decision removed the coloured rule, so the word is the category's
 *     only channel; the test also proves it is not hidden behind
 *     `aria-hidden` (only the play mark is decorative);
 *   - a work with no cover says so in words, at the frame's size, and
 *     does not emit an empty `<img>`;
 *   - the four views stay four different DOM shapes rather than one card
 *     rendered four times: a dense grid, alternating exhibits, a 16:9
 *     watch grid, and a masonry that keeps every media's own ratio;
 *   - the pager is the same control everywhere: real `?page=` links, one
 *     `aria-current`, and the end arrows are disabled rather than
 *     removed.
 *
 * Static markup, no DOM: the workerd pool has no DOM to query, and these
 * compositions need neither a router nor a binding.
 */

function media(overrides: Partial<PortfolioMediaData> = {}): PortfolioMediaData {
	return {
		id: 'm-1',
		r2Key: 'portfolio/a/cover.png',
		contentType: 'image/png',
		width: 1600,
		height: 1200,
		alt: 'A cover',
		caption: null,
		isCover: true,
		displayOrder: 0,
		url: '/media/portfolio/a/cover.png',
		...overrides,
	};
}

function project(
	id: string,
	facets: readonly PortfolioFacet[],
	overrides: Partial<PortfolioProject> = {},
): PortfolioProject {
	return {
		id,
		slug: id,
		title: `作品 ${id}`,
		summary: 'つくった理由。',
		role: null,
		periodStart: Date.UTC(2025, 0, 1),
		periodEnd: null,
		periodLabel: null,
		motivationMd: '',
		architectureMd: null,
		constraintsMd: null,
		implementationMd: null,
		evidenceMd: null,
		retrospectiveMd: null,
		facets,
		technologies: ['TypeScript'],
		visibility: 'public',
		status: 'published',
		evidenceStatus: 'unreviewed',
		pinned: false,
		displayOrder: 0,
		createdAt: 0,
		updatedAt: 0,
		links: [],
		media: [media()],
		...overrides,
	};
}

const WITH_COVER = project('with-cover', ['develop']);
const WITHOUT_MEDIA = project('no-media', ['video'], { media: [] });
const NULL_URL_COVER = project('null-url', ['design'], {
	media: [media({ url: null })],
});

/** Every `<a href>` in the markup. */
function hrefs(html: string): string[] {
	return [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map((match) => match[1]);
}

describe('All — dense overview', () => {
	const html = renderToStaticMarkup(<AllGallery projects={[WITH_COVER, WITHOUT_MEDIA]} />);

	it('links every tile to the work it names', () => {
		expect(hrefs(html)).toContain('/portfolio/with-cover');
		expect(hrefs(html)).toContain('/portfolio/no-media');
	});

	it('names the category in text, outside aria-hidden (SC 1.4.1)', () => {
		expect(html).toContain(FACET_LABEL_JA.develop);
		expect(html).toContain(FACET_LABEL_JA.video);
		// The words are not inside a decorative subtree.
		const hiddenRuns = [...html.matchAll(/aria-hidden="true"[^>]*>([^<]*)/g)].map((m) => m[1]);
		for (const word of [FACET_LABEL_JA.develop, FACET_LABEL_JA.video]) {
			expect(hiddenRuns.join(' ')).not.toContain(word);
		}
	});

	it('says a work has no preview, in words, instead of an empty box', () => {
		// One work has a cover, one has none.
		expect([...html.matchAll(/<img /g)]).toHaveLength(1);
		expect(html).toContain('プレビュー未登録');
	});
});

describe('Development — alternating exhibits', () => {
	const html = renderToStaticMarkup(
		<DevelopGallery projects={[WITH_COVER, WITHOUT_MEDIA, NULL_URL_COVER]} />,
	);

	it('renders one exhibit per work, in order', () => {
		expect([...html.matchAll(/<article/g)]).toHaveLength(3);
		const titles = [...html.matchAll(/作品 (with-cover|no-media|null-url)/g)].map((m) => m[1]);
		expect(titles.slice(0, 3)).toEqual(['with-cover', 'no-media', 'null-url']);
	});

	it('renders the reading side for every work and a frame only when a cover resolves', () => {
		// Two of the three works resolve no public URL, so only one frame.
		expect([...html.matchAll(/<img /g)]).toHaveLength(1);
		expect(html).toContain('つくった理由。');
	});

	it('never reserves a large empty frame for a missing cover', () => {
		// The absent-cover rows are text exhibits: no aspect-ratio box and
		// no placeholder sentence.
		expect(html).not.toContain('プレビュー未登録');
		expect(html).not.toContain('placeholder');
	});
});

describe('Video — watch grid', () => {
	const html = renderToStaticMarkup(<VideoGallery projects={[WITH_COVER, WITHOUT_MEDIA]} />);

	it('marks every tile with a play glyph', () => {
		expect([...html.matchAll(/▶/g)]).toHaveLength(2);
	});

	it('keeps the glyph decorative and the link the only control', () => {
		// The whole surface is one link; the glyph is inside aria-hidden.
		expect(hrefs(html).sort()).toEqual(['/portfolio/no-media', '/portfolio/with-cover']);
		expect(html).toMatch(/aria-hidden="true"[\s\S]*▶/);
	});

	it('does not repeat a "no preview" sentence for a poster-less video', () => {
		expect(html).not.toContain('プレビュー未登録');
	});
});

describe('Design — masonry keeps the media ratio', () => {
	const html = renderToStaticMarkup(<DesignGallery projects={[WITH_COVER]} />);

	it('paints the media at its own ratio, not a 16:9 frame', () => {
		expect(html).toContain('aspect-ratio:1600 / 1200');
		expect(html).not.toContain('aspect-ratio:16 / 9');
	});

	it('leaves the rows free to break across columns', () => {
		// `break-inside: avoid` is what keeps a caption with its image.
		expect(html).toContain('break-inside_avoid');
	});
});

/*
 * `Pager` is deliberately NOT rendered here: its entries are TanStack
 * `Link`s, which need a router instance, and a fake router would only
 * prove that the fake works. The control's contract — one `aria-current`,
 * real `?page=` links, disabled (not removed) end arrows, and no document
 * reload — is pinned end-to-end in
 * `tests/browser/portfolio/views.spec.ts`, which drives the real router.
 */

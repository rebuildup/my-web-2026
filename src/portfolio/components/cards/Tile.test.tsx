import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type {
	PortfolioFacet,
	PortfolioMedia as PortfolioMediaData,
	PortfolioProject,
} from '../../data/schema.ts';
import { ProjectCard } from './Tile.tsx';

/**
 * ProjectCard — category cue is never colour alone (Issue #411).
 *
 * WCAG 2.2 SC 1.4.1 Use of Color (Level A) says colour must not be
 * the only visual means of conveying information. The category rule
 * this card used to paint (`accent.category.<facet>`) was four hues of
 * one identical bar; Issue #794 removed it (owner decision,
 * 2026-11-01 — no left rule, no left border), so the tests below pin
 * the two things that carry the category now that no hue remains:
 *
 *   1. **the mark** — every facet maps to its own `StateMark` kind
 *      (`data-state-mark`), so no two categories share one entry of
 *      the shape vocabulary. What each entry DRAWS is pinned
 *      separately by `src/editorial/primitives/feedback/StateMark.test.tsx`,
 *      which compares the resolved silhouette (inline `clip-path` +
 *      utility classes). This file cannot see geometry: it would stay
 *      green if two kinds were renamed apart while drawing the same
 *      polygon, which is the regression SC 1.4.1 forbids;
 *   2. **the word** — the category renders as upper-case TEXT beside
 *      the mark. Since the Issue #1556 rebuild stripped the facet
 *      pills, this word is the category's text channel in the
 *      accessibility tree, so the tests also pin that the word is NOT
 *      hidden behind `aria-hidden` — only the mark is decorative.
 *
 * Issue #794 also pins the ABSENCE of the cue that was removed: no
 * absolutely positioned bar, no left border, and no `accent.category.*`
 * colour on this surface. A regression that re-added one of them would
 * restore a hue-only channel beside the shape, which is exactly what
 * the owner's decision forbids.
 *
 * Static markup, no DOM: the same reason `list-scale.test.tsx` uses
 * it — this card needs no router and no bindings, and the workerd
 * pool has no DOM to query.
 */

const FACET_CATEGORY: Readonly<Record<PortfolioFacet, string>> = {
	design: 'design',
	develop: 'code',
	video: 'tool',
	other: 'writing',
};

function project(
	facets: readonly PortfolioFacet[],
	overrides: Partial<PortfolioProject> = {},
): PortfolioProject {
	return {
		id: 'p-1',
		slug: 'a-project',
		title: 'A project',
		summary: 'A summary.',
		role: 'Engineer',
		periodStart: 2_020,
		periodEnd: 2_021,
		periodLabel: '2020 — 2021',
		motivationMd: '',
		architectureMd: null,
		constraintsMd: null,
		implementationMd: null,
		evidenceMd: null,
		retrospectiveMd: null,
		facets,
		technologies: [],
		visibility: 'public',
		status: 'published',
		evidenceStatus: 'reviewed',
		pinned: false,
		displayOrder: 1,
		createdAt: 0,
		updatedAt: 0,
		links: [],
		media: [],
		...overrides,
	};
}

/** Every `data-state-mark` value in the rendered markup, in order. */
function marks(html: string): string[] {
	return [...html.matchAll(/data-state-mark="([^"]+)"/g)].map((match) => match[1]);
}

/** The `<article>` element's class attribute (the card's own Panel root). */
function articleClass(html: string): string {
	return html.match(/<article[^>]*class="([^"]*)"/)?.[1] ?? '';
}

describe('ProjectCard category cue (Issue #411)', () => {
	it('gives every category its own silhouette', () => {
		const rendered = (['design', 'develop', 'video', 'other'] as const).map((facet) =>
			marks(renderToStaticMarkup(<ProjectCard project={project([facet])} />)),
		);
		expect(rendered).toEqual([['design'], ['code'], ['tool'], ['writing']]);
		// The property under test: one vocabulary entry per category,
		// so no two categories are even asking for the same mark. The
		// silhouettes those entries resolve to are checked in
		// `src/editorial/primitives/feedback/StateMark.test.tsx`.
		expect(new Set(rendered.flat()).size).toBe(4);
	});

	it('keeps the category word beside the shape as reachable text', () => {
		const html = renderToStaticMarkup(<ProjectCard project={project(['develop'])} />);
		expect(html).toContain('Develop');
		expect(html).toContain('data-category="code"');
		// The Issue #1556 rebuild stripped the facet pills, so the
		// eyebrow word IS the category's text channel now. The
		// eyebrow span carries no `aria-hidden`: only the mark inside
		// it stays decorative (pinned below).
		const eyebrow = html.match(
			/<span class="[^"]*"[^>]*>[^<]*<span aria-hidden="true" data-state-mark/,
		);
		expect(eyebrow).not.toBeNull();
	});

	it('keeps the shape decorative so the text stays readable', () => {
		const html = renderToStaticMarkup(<ProjectCard project={project(['video'])} />);
		// The mark is `aria-hidden` (its own span, rendered by the
		// primitive). A mark that carried the name would still be one
		// channel instead of the two 1.4.1 asks for.
		expect(html).toContain('<span aria-hidden="true" data-state-mark="tool"');
	});

	it('renders no category cue for a project without facets', () => {
		const html = renderToStaticMarkup(<ProjectCard project={project([])} />);
		expect(marks(html)).toEqual([]);
		expect(html).not.toContain('data-category=');
	});

	it('paints no left category rule and no category hue (Issue #794)', () => {
		const html = renderToStaticMarkup(<ProjectCard project={project(['design'])} />);
		// The removed cue must stay removed: no absolutely positioned
		// bar, no 4px rule, and no category colour on this surface, so
		// the owner's "no left rule, no left border" holds against a
		// future edit as well.
		expect(html).not.toMatch(/pos_absolute|w_4px|bd-s|borderInlineStart/);
		expect(html).not.toContain('accent.category');
	});

	it('maps each facet to the documented category', () => {
		for (const [facet, category] of Object.entries(FACET_CATEGORY) as [PortfolioFacet, string][]) {
			expect(renderToStaticMarkup(<ProjectCard project={project([facet])} />)).toContain(
				`data-category="${category}"`,
			);
		}
	});
});

/**
 * Issue #1556 (owner review, full redesign) — the card is a
 * THUMBNAIL-LED flat Panel card on the Home `#works` tone.
 *
 * The card root is a `Panel variant="plain"`: it adds no plane of its
 * own, and the cover frame (the media primitive's hairline + fill) is
 * what separates the card — the same posture as Home's
 * `[data-work-frame]` slides. The copy below the thumbnail is stripped
 * to the category word + `Pinned` badge and the title; the summary
 * paragraph, the Role / Period `<dl>` rows and the facet-pill group
 * are gone from this surface (the detail route stays the single owner
 * of the full record).
 *
 * Regressions these assertions catch:
 *   - a card that re-adds the removed meta planes (summary / dl /
 *     pills), reopening the text sprawl the owner rejected;
 *   - a card that re-adds an internal cover/copy SPLIT: inside a
 *     ~300px grid column a split cannot resolve — the Issue #912
 *     round-1 shape;
 *   - a cover that leaves the fixed 16/9 frame or the Issue #486
 *     `width` / `height` reservation;
 *   - a thumbnail that stops being a link to the detail route.
 */
const coverMedia: PortfolioMediaData = {
	id: 'm-cover',
	r2Key: 'portfolio/a-project/cover.png',
	contentType: 'image/png',
	width: 1280,
	height: 720,
	alt: 'Cover',
	caption: null,
	isCover: true,
	displayOrder: 0,
	url: 'https://media.example.com/cover.png',
};

describe('ProjectCard — thumbnail-led flat panel (Issue #1556)', () => {
	it('is a flat panel — no own plane, no float, no internal cover/copy split', () => {
		const html = renderToStaticMarkup(
			<ProjectCard project={project(['develop'], { media: [coverMedia] })} />,
		);
		const cls = articleClass(html);
		// Flat: the Panel adds no fill of its own — the cover frame is
		// the card's body (Home `#works` posture).
		expect(cls).not.toContain('bg-c_bg.surface');
		// No float elevation.
		expect(cls).not.toContain('shadow');
		// The round-1 split must stay gone: no grid-template-columns on
		// the card, at any breakpoint.
		expect(cls).not.toContain('grid-tc_');
		expect(cls).not.toContain('cg_');
	});

	it('strips the excess meta: no summary, no Role/Period rows, no facet pills', () => {
		const html = renderToStaticMarkup(
			<ProjectCard
				project={project(['develop'], {
					media: [coverMedia],
					role: 'Tool developer',
					summary: 'A long summary that must not render.',
				})}
			/>,
		);
		expect(html).not.toContain('A long summary');
		expect(html).not.toContain('>Role</dt>');
		expect(html).not.toContain('>Period</dt>');
		expect(html).not.toContain('aria-label="facets"');
		expect(html).not.toContain('<dl');
	});

	it('makes the thumbnail a named link to the detail route', () => {
		const html = renderToStaticMarkup(
			<ProjectCard project={project(['develop'], { media: [coverMedia] })} />,
		);
		expect(html).toContain('href="/portfolio/a-project"');
		expect(html).toContain('aria-label="A project"');
	});

	it('keeps the cover in the fixed 16/9 frame, cropped not stretched', () => {
		const html = renderToStaticMarkup(
			<ProjectCard project={project(['develop'], { media: [coverMedia] })} />,
		);
		const img = html.match(/<img[^>]*>/)?.[0] ?? '';
		// The frame is server-rendered → the box is reserved from the
		// first paint regardless of the bitmap's own ratio.
		expect(img).toContain('style="aspect-ratio:16 / 9"');
		// Issue #486 attributes still travel from the row's intrinsic
		// size; the frame never drops them.
		expect(img).toContain('width="1280"');
		expect(img).toContain('height="720"');
		// `object-fit: cover` is what makes a square or portrait cover
		// fill the frame without distortion.
		expect(img).toContain('obj-f_cover');
	});

	it('keeps a coverless card on the same labelled-frame slot (Issue #1136)', () => {
		const html = renderToStaticMarkup(<ProjectCard project={project(['develop'])} />);
		// No cover → no frame, and nothing pretending to reserve one.
		expect(html).not.toMatch(/<img/);
		// The slot stays: the honest labelled placeholder frame.
		expect(html).toContain('no media');
	});

	it('keeps the title as a detail link inside the card heading', () => {
		const html = renderToStaticMarkup(<ProjectCard project={project(['develop'])} />);
		// The copy block keeps the entity-card semantics: an `h3` whose
		// whole content is the detail link.
		expect(html).toMatch(/<h3[^>]*><a[^>]*href="\/portfolio\/a-project"[^>]*>A project<\/a><\/h3>/);
	});
});

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PortfolioAdjacent, PortfolioProject } from '../../data/schema.ts';
import { promoteDevelopLinks } from './PortfolioBody.tsx';
import { PortfolioDetail } from './PortfolioDetail.tsx';

/**
 * The `担当` row of the detail header (Issue #813, labels Issue #1740).
 *
 * Same contract as the card: the column mixes the role a person held
 * and the kind of work derived from the facets, and only the first one
 * belongs in it. With no recorded role the facet words reach the
 * visitor once, as the subdued `種類` metadata value — never as pills.
 *
 * The component only sees a stored string, so these cases pin the
 * PUBLIC CONTRACT, not a live path: D1 declares `role` NOT NULL and
 * the loader carries no `role_source`, so no row can be `null` today.
 * The state below arrives with Issue #811's ingest.
 */

function project(overrides: Partial<PortfolioProject> = {}): PortfolioProject {
	return {
		id: 'p-1',
		slug: 'a-project',
		title: 'A project',
		summary: 'A summary.',
		role: null,
		periodStart: 2_020,
		periodEnd: 2_021,
		periodLabel: '2020 — 2021',
		motivationMd: '',
		architectureMd: null,
		constraintsMd: null,
		implementationMd: null,
		evidenceMd: null,
		retrospectiveMd: null,
		facets: ['video'],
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

const adjacent: PortfolioAdjacent = { prev: null, next: null };

it('promotes only standalone unordered authored demo and repository links', () => {
	const demo = 'https://example.com/demo.gif';
	const repo = 'https://github.com/example/repo';
	const live = 'https://example.com/live';
	const reviewed = 'https://prototype.yusuke-kim.com/';
	const links = [
		{ id: 'demo', kind: 'demo' as const, url: demo, label: null, displayOrder: 0 },
		{ id: 'repo', kind: 'repo' as const, url: repo, label: null, displayOrder: 1 },
		{ id: 'live', kind: 'other' as const, url: live, label: null, displayOrder: 2 },
		{ id: 'reviewed', kind: 'demo' as const, url: reviewed, label: null, displayOrder: 3 },
	];
	const blocks = [
		{ type: 'paragraph' as const, markdown: `紹介 [文章のデモ](${demo})` },
		{
			type: 'list' as const,
			ordered: false,
			items: [
				`[作者のデモ](${demo})`,
				`[作者のソース](${repo})`,
				`[公開サイト](${live})`,
				`  [入れ子](${repo})`,
				`[旧デモ](${reviewed})`,
			],
		},
		{ type: 'list' as const, ordered: true, items: [`[順序付き](${repo})`] },
	];
	const result = promoteDevelopLinks(blocks, links);
	expect(result.items).toEqual([`[作者のデモ](${demo})`, `[作者のソース](${repo})`]);
	expect(result.blocks).toEqual([
		blocks[0],
		{
			...blocks[1],
			items: [`[公開サイト](${live})`, `  [入れ子](${repo})`, `[旧デモ](${reviewed})`],
		},
		blocks[2],
	]);
	const html = renderToStaticMarkup(
		<PortfolioDetail
			project={project({ facets: ['develop'], links, bodyBlocks: blocks })}
			adjacent={adjacent}
		/>,
	);
	const anchors = html.match(/<a\b[^>]*>.*?<\/a>/gs) ?? [];
	for (const [label, href] of [
		['作者のデモ', demo],
		['作者のソース', repo],
	] as const) {
		expect(anchors.find((link) => link.includes(label))).toContain(`href="${href}"`);
		expect(html.indexOf(label)).toBeLessThan(html.indexOf('紹介'));
	}
	expect(html).toContain('文章のデモ');
	expect(html).toContain('公開サイト');
	expect(html).toContain('順序付き');
});

it('labels the promoted recording once and leaves prose mentions intact', () => {
	const gif =
		'https://github.com/rebuildup/ube-kosen-map/blob/main/docs/evidence/campus3d-demo.gif';
	const links = [{ id: 'demo', kind: 'demo' as const, url: gif, label: null, displayOrder: 0 }];
	const list = { type: 'list' as const, ordered: false, items: [`[実機操作デモ](${gif})`] };
	const result = promoteDevelopLinks([list], links);
	expect(result.items).toEqual([`[実機操作の録画（GIF）](${gif})`]);
	const html = renderToStaticMarkup(
		<PortfolioDetail
			project={project({ facets: ['develop'], links, bodyBlocks: [list] })}
			adjacent={adjacent}
		/>,
	);
	expect(html.match(new RegExp(`href="${gif}"`, 'g')) ?? []).toHaveLength(1);
	expect(html).toContain('実機操作の録画（GIF）');
	const prose = { type: 'paragraph' as const, markdown: `紹介 [実機操作デモ](${gif})` };
	expect(promoteDevelopLinks([prose], links)).toEqual({ blocks: [prose], items: [] });
});

it('keeps the authored paragraph instead of a generated summary on playable video works', () => {
	const html = renderToStaticMarkup(
		<PortfolioDetail
			project={project({
				summary: 'Generated summary',
				bodyBlocks: [
					{ type: 'paragraph', markdown: 'Authored paragraph' },
					{ type: 'video', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', label: null },
				],
				links: [
					{
						id: 'video',
						kind: 'video',
						url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
						label: null,
						displayOrder: 0,
					},
				],
			})}
			adjacent={adjacent}
		/>,
	);
	expect(html).toContain('Authored paragraph');
	expect(html).not.toContain('Generated summary');
	expect(html).toContain('2020 — 2021');
});

it('retains the summary when an authored video is not playable', () => {
	const html = renderToStaticMarkup(
		<PortfolioDetail
			project={project({
				summary: 'Generated summary',
				bodyBlocks: [
					{ type: 'paragraph', markdown: 'Authored paragraph' },
					{ type: 'video', url: 'https://example.com/video', label: null },
				],
			})}
			adjacent={adjacent}
		/>,
	);
	expect(html).toContain('Generated summary');
	expect(html).toContain('Authored paragraph');
});

describe('PortfolioDetail — the role row (Issue #813)', () => {
	it('drops the role row for a derived value and keeps the facet wording', () => {
		// `role: null` is the value Issue #811's ingest writes for a
		// `facet-derived` row (the column is NOT NULL today, so no live
		// row can be null yet). The kind of work stays where the facets
		// are — once, as the 種類 metadata value.
		const html = renderToStaticMarkup(<PortfolioDetail project={project()} adjacent={adjacent} />);
		expect(html).not.toContain('>担当</dt>');
		expect(html).toContain('>種類</dt>');
		expect(html.match(/>映像<\/dd>/g)).toHaveLength(1);
		// Neither the derived value nor a kind-of-work label appears.
		expect(html).not.toContain('Video production');
		expect(html).not.toContain('>Kind</dt>');
	});

	it('drops the role row for a stored facet-kind word', () => {
		// Rows written before the write-path guard can still carry a
		// kind-of-work word in `role` (the loader carries no
		// `role_source`). The surface applies the closed label set, so
		// none of the derived words may print under `担当`.
		for (const role of ['Development', 'Video production', 'Design', 'Production']) {
			const html = renderToStaticMarkup(
				<PortfolioDetail project={project({ role })} adjacent={adjacent} />,
			);
			expect(html).not.toContain('>担当</dt>');
			expect(html).not.toContain(role);
		}
	});

	it('leaves no empty value cell behind when no role is recorded', () => {
		for (const role of [null, '']) {
			const html = renderToStaticMarkup(
				<PortfolioDetail project={project({ role })} adjacent={adjacent} />,
			);
			expect(html).not.toContain('>担当</dt>');
			expect(html).not.toMatch(/<dd[^>]*>\s*<\/dd>/);
			// The period and 種類 rows still render.
			expect(html).toContain('>時期</dt>');
			expect(html).toContain('>種類</dt>');
			expect(html).toContain('2020 — 2021');
		}
	});

	it('groups each metadata pair so a label cannot be orphaned', () => {
		const html = renderToStaticMarkup(
			<PortfolioDetail project={project({ role: 'Tool developer' })} adjacent={adjacent} />,
		);
		// Each dt sits inside its own wrapping div inside the dl.
		expect(html).toMatch(/<dl[^>]*>[\s\S]*?<div[^>]*><dt[^>]*>担当<\/dt>/);
		expect(html).toMatch(/<div[^>]*><dt[^>]*>時期<\/dt>/);
		// A recorded role suppresses the 種類 fallback entirely.
		expect(html).not.toContain('>種類</dt>');
		expect(html).not.toContain('>映像</dd>');
	});
});

describe('PortfolioDetail — section labels', () => {
	const link = {
		id: 'l-1',
		kind: 'repo' as const,
		label: 'GitHub',
		url: 'https://github.com/example/repo',
		displayOrder: 0,
	};
	// The links section keeps only the links the hero does not already carry (the
	// primary CTA and the playable facade's row are hero-presented),
	// so the fixture needs a second, non-primary link for the section to render.
	const secondaryLink = {
		id: 'l-2',
		kind: 'article' as const,
		label: 'Write-up',
		url: 'https://example.com/writeup',
		displayOrder: 1,
	};
	it('renders nonempty sections without numbering, with links last', () => {
		const html = renderToStaticMarkup(
			<PortfolioDetail
				project={project({
					motivationMd: 'Why it exists.',
					implementationMd: 'Built it.',
					evidenceMd: 'Measured.',
					links: [link, secondaryLink],
				})}
				adjacent={adjacent}
			/>,
		);
		expect(html).not.toMatch(/>0\d<\/span>/);
		expect([...html.matchAll(/id="portfolio-section-([^"]+)"/g)].map((match) => match[1])).toEqual([
			'motivation',
			'implementation',
			'evidence',
			'links',
		]);
	});

	it('omits a body that only repeats the hero summary', () => {
		const html = renderToStaticMarkup(
			<PortfolioDetail
				project={project({
					summary: 'Same sentence.',
					motivationMd: 'Same sentence.',
					evidenceMd: 'Distinct evidence.',
					links: [link, secondaryLink],
				})}
				adjacent={adjacent}
			/>,
		);
		expect(html).not.toContain('id="portfolio-section-motivation"');
		expect(html).toContain('Distinct evidence.');
	});

	it('shows only existing neighbours under a plain-language heading', () => {
		const html = renderToStaticMarkup(
			<PortfolioDetail
				project={project()}
				adjacent={{ prev: null, next: { slug: 'reel-2025', title: 'REEL 2025' } }}
			/>,
		);
		const nav =
			html.match(/<nav aria-labelledby="portfolio-section-adjacent"[\s\S]*?<\/nav>/)?.[0] ?? '';
		expect(nav).toContain('ほかの作品');
		expect(nav).toContain('href="/portfolio/reel-2025"');
		expect(nav.match(/<li[ >]/g)).toHaveLength(1);
		expect(nav).not.toMatch(/First project|Last project|Adjacent/);
	});
});

describe('PortfolioDetail — ordered body (Issue #1473)', () => {
	it('renders the v2 body in a labelled section without a generated heading', () => {
		const html = renderToStaticMarkup(
			<PortfolioDetail
				project={project({
					motivationMd: 'Section prose that must not render.',
					evidenceMd: 'More section prose.',
					bodyBlocks: [
						{ type: 'heading', level: 2, text: 'はじめに' },
						{ type: 'paragraph', markdown: 'Ordered body prose.' },
						{ type: 'list', ordered: false, items: ['one', 'two'] },
					],
					links: [
						{
							id: 'l-1',
							kind: 'repo',
							label: 'GitHub',
							url: 'https://github.com/example/repo',
							displayOrder: 0,
						},
						{
							id: 'l-2',
							kind: 'article',
							label: 'Write-up',
							url: 'https://example.com/writeup',
							displayOrder: 1,
						},
					],
				})}
				adjacent={adjacent}
			/>,
		);
		expect(html).toContain('aria-label="作品本文"');
		expect(html).not.toContain('記事 / Article');
		expect(html).toContain('はじめに');
		expect(html).toContain('Ordered body prose.');
		expect(html).toContain('<span>one</span>');
		// The six-section contract does not render beside the body.
		expect(html).not.toContain('Section prose that must not render.');
		expect(html).not.toContain('portfolio-section-motivation');
		expect(html).not.toMatch(/>0\d<\/span>/);
	});

	it('renders a media block through the project media list and a YouTube video as a facade', () => {
		const html = renderToStaticMarkup(
			<PortfolioDetail
				project={project({
					media: [
						{
							id: 'm-1',
							r2Key: 'portfolio/notion/aa.png',
							contentType: 'image/png',
							width: 800,
							height: 600,
							alt: 'Figure',
							caption: 'A caption',
							isCover: false,
							displayOrder: 0,
							url: 'https://media.example/portfolio/notion/aa.png',
						},
					],
					bodyBlocks: [
						{ type: 'media', r2Key: 'portfolio/notion/aa.png' },
						{
							type: 'video',
							url: 'https://youtu.be/abcdefghijk',
							label: 'Demo',
						},
					],
				})}
				adjacent={adjacent}
			/>,
		);
		expect(
			html.match(/<img\b[^>]*src="https:\/\/media\.example\/portfolio\/notion\/aa\.png"/g),
		).toHaveLength(1);
		expect(html).toContain('A caption');
		// The YouTube body video embeds through the same facade contract.
		expect(html).toContain('youtube-nocookie.com/embed/abcdefghijk');
	});

	it('renders a code sample literally so an inner fence cannot smuggle a link', () => {
		// A ``` line inside the sample must not close a wrapper fence and
		// turn the following text into live Markdown — the publication
		// contract never policed link destinations inside `code`.
		const html = renderToStaticMarkup(
			<PortfolioDetail
				project={project({
					bodyBlocks: [
						{
							type: 'code',
							language: 'md',
							code: '```\n[probe](https://unapproved.example/x)',
						},
					],
				})}
				adjacent={adjacent}
			/>,
		);
		expect(html).toContain('data-code-block');
		expect(html).toContain('[probe](https://unapproved.example/x)');
		expect(html).not.toContain('href="https://unapproved.example/x"');
	});
});

describe('PortfolioDetail — hero/§07 link deduplication (Issue #1748 re-audit)', () => {
	const repoLink = {
		id: 'l-1',
		kind: 'repo' as const,
		label: 'GitHub',
		url: 'https://github.com/example/repo',
		displayOrder: 0,
	};
	const xLink = {
		id: 'l-2',
		kind: 'other' as const,
		label: 'X',
		url: 'https://x.com/example',
		displayOrder: 1,
	};
	const videoLink = {
		id: 'l-3',
		kind: 'video' as const,
		label: 'PV',
		url: 'https://www.youtube.com/watch?v=abcdefghijk',
		displayOrder: 2,
	};

	it.each([false, true])('keeps only the authored destinations (ordered=%s)', (ordered) => {
		const html = renderToStaticMarkup(
			<PortfolioDetail
				project={project({
					links: [repoLink, xLink],
					bodyBlocks: [
						{ type: 'link', url: repoLink.url, label: 'Authored repository' },
						{ type: 'list', ordered, items: [`[Social](${xLink.url})`] },
					],
				})}
				adjacent={adjacent}
			/>,
		);
		expect(html.split(`href="${repoLink.url}"`)).toHaveLength(2);
		expect(html.split(`href="${xLink.url}"`)).toHaveLength(2);
		expect(html).toContain('Authored repository');
		expect(html).toContain('Social');
		expect(html).not.toContain('id="portfolio-section-links"');
	});

	it('retains repeated authored links and ignores code samples', () => {
		const block = { type: 'link' as const, url: repoLink.url, label: 'Source' };
		const html = renderToStaticMarkup(
			<PortfolioDetail
				project={project({
					links: [repoLink, xLink],
					bodyBlocks: [
						block,
						block,
						{ type: 'list', ordered: false, items: [`\`[Example](${xLink.url})\``] },
					],
				})}
				adjacent={adjacent}
			/>,
		);
		expect(html.split(`href="${repoLink.url}"`)).toHaveLength(3);
		expect(html.split(`href="${xLink.url}"`)).toHaveLength(2);
	});

	it('keeps generated links when the authored links are part of prose', () => {
		const html = renderToStaticMarkup(
			<PortfolioDetail
				project={project({
					links: [repoLink, xLink],
					bodyBlocks: [
						{ type: 'paragraph', markdown: `See [source](${repoLink.url}) for details.` },
						{ type: 'list', ordered: false, items: [`Follow [social](${xLink.url}) for updates.`] },
					],
				})}
				adjacent={adjacent}
			/>,
		);
		expect(html.split(`href="${repoLink.url}"`)).toHaveLength(3);
		expect(html.split(`href="${xLink.url}"`)).toHaveLength(3);
	});

	it('keeps repeated authored videos without adding a generated copy', () => {
		const block = { type: 'video' as const, url: 'https://youtu.be/abcdefghijk', label: 'Demo' };
		const html = renderToStaticMarkup(
			<PortfolioDetail
				project={project({ links: [videoLink], bodyBlocks: [block, block] })}
				adjacent={adjacent}
			/>,
		);
		expect(html.match(/<iframe\b/g)).toHaveLength(2);
		expect(html).not.toContain('portfolio-section-links');
	});

	it('drops the Links chapter when its only row is the hero CTA', () => {
		const html = renderToStaticMarkup(
			<PortfolioDetail project={project({ links: [xLink] })} adjacent={adjacent} />,
		);
		// The X URL still renders — once, as the hero primary link.
		expect(html).toContain('https://x.com/example');
		expect(html).not.toContain('id="portfolio-section-links"');
	});

	it('keeps non-hero links in §07 and omits the hero-presented ones', () => {
		const html = renderToStaticMarkup(
			<PortfolioDetail
				project={project({ links: [repoLink, xLink, videoLink] })}
				adjacent={adjacent}
			/>,
		);
		expect(html).toContain('id="portfolio-section-links"');
		// repo is the primary CTA and the YouTube link backs the facade —
		// neither repeats inside the section; only the X link remains.
		const section = html.slice(html.indexOf('portfolio-section-links'));
		expect(section).toContain('https://x.com/example');
		expect(section).not.toContain('https://github.com/example/repo');
		expect(section).not.toContain('youtube.com/watch');
	});

	it('renders the video facade instead of the cover figure when both exist', () => {
		const media = {
			id: 'm-1',
			r2Key: 'portfolio/a-project/cover.webp',
			url: 'https://media.example/cover.webp',
			contentType: 'image/webp',
			width: 1280,
			height: 720,
			alt: 'cover',
			isCover: true,
			caption: null,
			displayOrder: 0,
		};
		const html = renderToStaticMarkup(
			<PortfolioDetail
				project={project({ links: [videoLink], media: [media] })}
				adjacent={adjacent}
			/>,
		);
		expect(html).toContain('youtube-nocookie.com/embed/abcdefghijk');
		expect(html).not.toContain('media.example/cover.webp');
	});
});

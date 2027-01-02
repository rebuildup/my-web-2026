import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type {
	PortfolioFacet,
	PortfolioMedia as PortfolioMediaData,
	PortfolioProject,
} from '../../data/schema.ts';
import { FACET_LABEL_JA } from '../../data/vocabulary.ts';
import { AllGallery, DesignGallery, DevelopGallery, VideoGallery } from './views.tsx';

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

it('keeps notice-bearing destinations on the detail page and deduplicates corrected links', () => {
	const prototype = 'https://prototype.yusuke-kim.com/';
	const oldInstall =
		'https://github.com/ido-bata/ty-plus/blob/main/docs/user-guide/installation/index.md';
	const install = 'https://github.com/ido-bata/ty-plus/blob/main/docs/user-guide/installation.md';
	const article = project('reviewed-links', ['develop'], {
		links: [prototype, oldInstall, install].map((url, displayOrder) => ({
			id: String(displayOrder),
			kind: displayOrder === 1 ? 'other' : 'release',
			label: null,
			displayOrder,
			url,
		})),
	});
	const html = renderToStaticMarkup(<DevelopGallery projects={[article]} />);
	const links = hrefs(html);
	expect(links).toContain('/portfolio/reviewed-links');
	expect(links).not.toContain(prototype);
	expect(links).not.toContain('/tools/prototype');
	expect(links).not.toContain(oldInstall);
	expect(links.filter((href) => href === install)).toHaveLength(1);
	expect(html).toContain('ty-plus のインストール手順');
});

describe('Development — authored README links', () => {
	const repo = 'https://github.com/rebuildup/example';
	const readme = `${repo}/blob/main/README.md`;
	const repoLink = { id: 'repo', kind: 'repo' as const, label: null, displayOrder: 0, url: repo };
	const makeProject = (item: string, links: PortfolioProject['links'] = [repoLink]) =>
		project('readme-example', ['develop'], {
			links,
			bodyBlocks: [{ type: 'list', ordered: false, items: [item] }],
		});

	it('promotes an exact author-supplied README before the source', () => {
		const html = renderToStaticMarkup(
			<DevelopGallery projects={[makeProject(`[README（機能）](${readme})`)]} />,
		);
		expect(hrefs(html).filter((href) => href === readme)).toHaveLength(1);
		expect(html).toContain('README（機能・利用方法）');
		expect(html.indexOf(`href="${readme}"`)).toBeLessThan(html.indexOf(`href="${repo}"`));
	});

	it('does not invent a README from a source alone or a different repository', () => {
		for (const entry of [
			project('source-only', ['develop'], { links: [repoLink] }),
			makeProject('[README](https://github.com/rebuildup/other/blob/main/README.md)'),
			project('paragraph', ['develop'], {
				links: [repoLink],
				bodyBlocks: [{ type: 'paragraph', markdown: `[README](${readme})` }],
			}),
		]) {
			const html = renderToStaticMarkup(<DevelopGallery projects={[entry]} />);
			expect(hrefs(html)).toContain(repo);
			expect(hrefs(html)).not.toContain(readme);
			expect(html).not.toContain('README（機能・利用方法）');
		}
	});

	it('does not promote prose, malformed repository names, or another account', () => {
		for (const item of [`See [README](${readme})`, `[README](${readme}) and [README](${readme})`]) {
			const html = renderToStaticMarkup(<DevelopGallery projects={[makeProject(item)]} />);
			expect(hrefs(html)).not.toContain(readme);
		}
		for (const invalid of [
			'https://github.com/rebuildup/.',
			'https://github.com/rebuildup/..',
			'https://github.com/rebuildup/a..b',
			'https://github.com/other/example',
		]) {
			const url = `${invalid}/blob/main/README.md`;
			const html = renderToStaticMarkup(
				<DevelopGallery
					projects={[makeProject(`[README](${url})`, [{ ...repoLink, url: invalid }])]}
				/>,
			);
			expect(hrefs(html)).not.toContain(url);
		}
	});

	it('does not duplicate a README already present as a displayed destination', () => {
		const html = renderToStaticMarkup(
			<DevelopGallery
				projects={[
					makeProject(`[README](${readme})`, [
						repoLink,
						{ id: 'readme', kind: 'release', label: null, displayOrder: 1, url: readme },
					]),
				]}
			/>,
		);
		expect(hrefs(html).filter((href) => href === readme)).toHaveLength(1);
		expect(html).toContain('README（機能・利用方法）');
		expect(html).not.toContain('リリース');
	});
});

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

	it('uses the opening image immediately, not a prefetch of every work', () => {
		const list = renderToStaticMarkup(
			<AllGallery
				projects={[
					WITH_COVER,
					project('second', ['develop'], { media: [media({ url: '/media/portfolio/other.jpg' })] }),
				]}
			/>,
		);
		const images = [...list.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
		expect(images).toHaveLength(2);
		expect(images[0]).toContain('loading="eager"');
		expect(images[1]).toContain('loading="lazy"');
		expect(list.match(/rel="preload"/g)?.length ?? 0).toBeLessThanOrEqual(1);
	});

	it('distinguishes the purpose of neighbouring console captures in plain text', () => {
		const first = project('ae-a8n', ['develop'], { title: 'ae-a8n' });
		const other = project('ae-test', ['develop'], { title: 'ae-test' });
		const html = renderToStaticMarkup(<AllGallery projects={[first, other]} />);
		const tiles = html.split('<li ').slice(1);
		expect(tiles[0]).toContain('操作の自動化');
		expect(tiles[0]).not.toContain('自動テスト');
		expect(tiles[1]).toContain('自動テスト');
		expect(tiles[1]).not.toContain('操作の自動化');
	});

	it('presents the available summary instead of a placeholder for a missing image', () => {
		expect([...html.matchAll(/<img /g)]).toHaveLength(1);
		expect(html).not.toContain('プレビュー未登録');
		expect(html).toContain('つくった理由。');
	});
});

describe('Development — alternating exhibits', () => {
	const html = renderToStaticMarkup(
		<DevelopGallery projects={[WITH_COVER, WITHOUT_MEDIA, NULL_URL_COVER]} />,
	);

	it('renders one exhibit per work, in order', () => {
		expect([...html.matchAll(/<article/g)]).toHaveLength(3);
		const titles = [...html.matchAll(/>作品 (with-cover|no-media|null-url)</g)].map((m) => m[1]);
		expect(titles).toEqual(['with-cover', 'no-media', 'null-url']);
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

	it('places distinct source and release destinations before the description and technology', () => {
		const repo = 'https://github.com/example/project';
		const release = 'https://github.com/example/project/releases/latest';
		const entry = project('destinations', ['develop'], {
			links: [
				{ id: 'repo', kind: 'repo', url: repo, label: null, displayOrder: 0 },
				{ id: 'release', kind: 'release', url: release, label: null, displayOrder: 1 },
			],
		});
		const markup = renderToStaticMarkup(<DevelopGallery projects={[entry]} />);
		const sourceLink =
			markup.match(/<a[^>]*href="https:\/\/github.com\/example\/project"[^>]*>/)?.[0] ?? '';
		const releaseLink =
			markup.match(
				/<a[^>]*href="https:\/\/github.com\/example\/project\/releases\/latest"[^>]*>/,
			)?.[0] ?? '';
		for (const tag of [sourceLink, releaseLink]) {
			expect(tag).toContain('target="_blank"');
			expect(tag).toContain('rel="noopener noreferrer"');
		}
		expect(markup).toContain('>ソースコード（GitHub）</a>');
		expect(markup).toContain('>リリース</a>');
		expect(markup.indexOf('ソースコード（GitHub）')).toBeLessThan(markup.indexOf('リリース</a>'));
		expect(markup.indexOf('リリース</a>')).toBeLessThan(markup.indexOf('つくった理由。'));
		expect(markup.indexOf('リリース</a>')).toBeLessThan(markup.indexOf('制作時の技術'));
	});
});

describe('development evidence', () => {
	it('can recover an authored technology line with empty structured data', () => {
		const entry = {
			...WITHOUT_MEDIA,
			technologies: [],
			implementationMd:
				'What I built.\n\n### 技術構成\n\nUnity 6 / C# / React\n\n### Next\n\nNever render this.',
		};
		const html = renderToStaticMarkup(<DevelopGallery projects={[entry]} />);
		expect(html).toContain('Unity 6 / C# / React');
		expect(html).not.toContain('Never render this.');
	});
	it.each(['### Next', 'https://example.com', '[text](url)'])(
		'does not extract a heading or link as a technology (%s)',
		(line) => {
			const entry = project('unknown', ['develop'], {
				technologies: [],
				implementationMd: `### 技術構成\n\n${line}`,
			});
			expect(renderToStaticMarkup(<DevelopGallery projects={[entry]} />)).not.toContain(
				'制作時の技術',
			);
		},
	);
	it('keeps a predecessor distinguishable from the current site without promoting dependency URLs', () => {
		const entry = project('my-web-2025', ['develop'], {
			technologies: [],
			summary: 'このサイトです',
			implementationMd: '[ref](https://github.com/other/dependency)',
		});
		const html = renderToStaticMarkup(<DevelopGallery projects={[entry]} />);
		expect(html).toContain('2025 年版');
		expect(html).not.toContain('このサイトです');
		expect(hrefs(html).some((url) => url.startsWith('https:'))).toBe(false);
		const site = renderToStaticMarkup(
			<DevelopGallery
				projects={[
					{ ...entry, implementationMd: '[repository](https://github.com/rebuildup/my-web-2025)' },
				]}
			/>,
		);
		expect(hrefs(site)).toContain('https://github.com/rebuildup/my-web-2025');
		expect(site).toContain('>ソースコード（GitHub）</a>');
	});
});
describe('Video — watch grid', () => {
	const html = renderToStaticMarkup(<VideoGallery projects={[WITH_COVER, WITHOUT_MEDIA]} />);

	it('never offers to start playback when the action just opens the detail', () => {
		expect(hrefs(html).sort()).toEqual(['/portfolio/no-media', '/portfolio/with-cover']);
		expect(html).not.toContain('▶');
		expect(html).not.toContain('動画と詳細');
		expect(html).not.toContain('作品の詳細');
		expect(html).toContain('つくった理由。');
	});
	it('identifies a detail with a real supported player', () => {
		const video = {
			...WITHOUT_MEDIA,
			links: [
				{
					id: 'video',
					kind: 'video' as const,
					url: 'https://www.youtube.com/watch?v=syScwjPw57U',
					label: null,
					displayOrder: 0,
				},
			],
		};
		expect(renderToStaticMarkup(<VideoGallery projects={[video]} />)).toContain('動画と詳細');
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

	it('preserves mixed source dimensions in the gallery and the active image', () => {
		const works = [
			project('portrait', ['design'], {
				media: [media({ width: 900, height: 1200, url: '/media/portrait.png' })],
			}),
			project('landscape', ['design'], {
				media: [media({ width: 1600, height: 1200, url: '/media/landscape.png' })],
			}),
			project('square', ['design'], {
				media: [media({ width: 1000, height: 1000, url: '/media/square.png' })],
			}),
		];
		const markup = renderToStaticMarkup(
			<DesignGallery projects={works} activeImage="image-portrait" />,
		);
		for (const ratio of ['900 / 1200', '1600 / 1200', '1000 / 1000'])
			expect(markup).toContain(`aspect-ratio:${ratio}`);
		expect(markup).toContain('<dialog');
		expect(markup).toContain('aria-label="作品 portrait"');
		const dialog = markup.match(/<dialog[\s\S]*?<\/dialog>/)?.[0] ?? '';
		const image = dialog.match(/<img\b[^>]*>/)?.[0] ?? '';
		expect(image).toContain('src="/media/portrait.png"');
		expect(image).toContain('width="900"');
		expect(image).toContain('height="1200"');
	});

	it('leaves the rows free to break across columns', () => {
		// `break-inside: avoid` is what keeps a caption with its image.
		expect(html).toContain('break-inside_avoid');
	});

	it('offers the full image and the work detail as separate same-tab links', () => {
		expect(hrefs(html)).toEqual(['/media/portfolio/a/cover.png', '/portfolio/with-cover']);
		const imageLink = html.match(/<a[^>]*aria-label="作品 with-coverを拡大"[^>]*>/)?.[0] ?? '';
		expect(imageLink).toContain('href="/media/portfolio/a/cover.png"');
		expect(imageLink).not.toContain('target=');
		expect(html).toMatch(/<a[^>]*href="\/portfolio\/with-cover"[^>]*>作品 with-cover<\/a>/);
	});

	it('does not render an image link when the cover URL is unavailable', () => {
		const missing = renderToStaticMarkup(<DesignGallery projects={[NULL_URL_COVER]} />);
		expect(hrefs(missing)).toEqual(['/portfolio/null-url']);
		expect(missing).not.toContain('を拡大');
		expect(missing).not.toContain('<img ');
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

it('preserves every real cover in the non-scripted document without queuing the entire list', () => {
	const works = Array.from({ length: 24 }, (_, index) =>
		project(`example-${index}`, ['develop'], {
			media: [media({ url: `/media/portfolio/work${index}.jpg` })],
		}),
	);
	const markup = renderToStaticMarkup(<AllGallery projects={works} />);
	const direct = markup.replace(/<noscript>[\s\S]*?<\/noscript>/g, '');
	expect(direct.match(/<img\b/g)?.length).toBeLessThan(works.length);
	expect(direct).toContain('/media/portfolio/work0.jpg');
	for (const [index, work] of works.entries()) {
		expect(markup).toContain(`href="/portfolio/${work.slug}"`);
		expect(markup).toContain(`src="/media/portfolio/work${index}.jpg"`);
	}
});

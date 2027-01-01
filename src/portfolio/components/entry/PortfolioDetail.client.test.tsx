import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PortfolioAdjacent, PortfolioProject } from '../../data/schema.ts';
import { parseSnapshot } from '../../notion/contract.ts';
import { publicProjects } from '../../notion/publish.ts';
import snapshot from '../../notion/snapshot.json';
import { PortfolioMarkdown } from '../Markdown.tsx';
import { PortfolioDetail } from './PortfolioDetail.tsx';

const adjacent: PortfolioAdjacent = { prev: null, next: null };
const oldPrototype = 'https://prototype.yusuke-kim.com/';
const oldPomodoroom = 'https://pomodoro.yusuke-kim.com/';
const oldInstall =
	'https://github.com/ido-bata/ty-plus/blob/main/docs/user-guide/installation/index.md';
const currentInstall =
	'https://github.com/ido-bata/ty-plus/blob/main/docs/user-guide/installation.md';

function parseMarkup(markup: string) {
	const template = document.createElement('template');
	template.innerHTML = markup;
	return template.content;
}

function sourceProject(slug: string) {
	const record = publicProjects(parseSnapshot(snapshot)).find((entry) => entry.slug === slug);
	if (!record) throw new Error(`Expected public project in source snapshot: ${slug}`);
	return record;
}

function renderDetail(project: PortfolioProject) {
	return parseMarkup(
		renderToStaticMarkup(<PortfolioDetail project={project} adjacent={adjacent} />),
	);
}

function linksTo(doc: ReturnType<typeof parseMarkup>, href: string) {
	return [...doc.querySelectorAll('a[href]')].filter(
		(anchor) => anchor.getAttribute('href') === href,
	);
}

describe('PortfolioDetail — reviewed destinations', () => {
	it.each([
		{ slug: 'prototype', authoredCopies: 2 },
		{ slug: 'prototype-brochure', authoredCopies: 1 },
	])(
		'replaces every stale ProtoType anchor on $slug and shows the usage notice first',
		({ slug, authoredCopies }) => {
			const project = sourceProject(slug);
			const source = renderDetail(project);
			expect(linksTo(source, oldPrototype)).toHaveLength(0);
			expect(linksTo(source, '/tools/prototype')).toHaveLength(1);
			const doc = renderDetail({
				...project,
				bodyBlocks: [
					...(project.bodyBlocks ?? []),
					...Array.from({ length: authoredCopies }, () => ({
						type: 'paragraph' as const,
						markdown: `[Launch](${oldPrototype})`,
					})),
				],
			});
			expect(linksTo(doc, oldPrototype)).toHaveLength(0);
			const links = linksTo(doc, '/tools/prototype');
			expect(links).toHaveLength(authoredCopies + 1);
			for (const anchor of links) {
				expect(anchor.textContent).toBe('ProtoType を遊ぶ（PC キーボード用）');
				expect(anchor.hasAttribute('target')).toBe(false);
				expect(anchor.previousElementSibling?.textContent).toBe(
					'旧サイトには接続できませんでした。スマートフォンではゲーム画面が一部切れます。Google と Adobe のフォントを読み込みます。',
				);
			}
			if (slug === 'prototype') {
				expect(
					doc.querySelector('iframe[src^="https://www.youtube-nocookie.com/embed/ZJsJ2ss4IBw"]'),
				).not.toBeNull();
			}
		},
	);

	it('offers Pomodoro as a related tool with its pause-resume and reload-restore behavior', () => {
		const doc = renderDetail(sourceProject('pomodoroom'));
		expect(linksTo(doc, oldPomodoroom)).toHaveLength(0);
		const links = linksTo(doc, '/tools/pomodoro');
		expect(links).toHaveLength(1);
		expect(links[0].textContent).toBe('関連ツール：Pomodoro');
		expect(links[0].hasAttribute('target')).toBe(false);
		expect(links[0].previousElementSibling?.textContent).toBe(
			'当時の公開先には接続できませんでした。関連ツールの Pomodoro では、一時停止から再開すると残り時間を引き継ぎ、再読み込み後も保存された区間と残り時間から再開できます。',
		);
	});

	it('links to the current ty-plus installation document in a new tab', () => {
		const doc = renderDetail(sourceProject('ty-plus'));
		expect(linksTo(doc, oldInstall)).toHaveLength(0);
		const links = linksTo(doc, currentInstall);
		expect(links).toHaveLength(1);
		expect(links[0].textContent).toBe('ty-plus のインストール手順');
		expect(links[0].getAttribute('target')).toBe('_blank');
		expect(links[0].getAttribute('rel')).toBe('noopener noreferrer');
	});

	it('rewrites only the reviewed anchor, not code, unrelated URLs or subpaths', () => {
		const query = `https://example.com/?next=${oldPrototype}`;
		const subpath = `${oldPrototype}docs`;
		const fragment = `${oldPrototype}#instructions`;
		const source = [
			`\`${oldPrototype}\``,
			`[Launch](${oldPrototype.slice(0, -1)})`,
			`[Query](${query})`,
			`[Subpath](${subpath})`,
			`[Fragment](${fragment})`,
			'[Normal](https://example.org/)',
			'[Relative](/portfolio)',
		].join('\n\n');
		const doc = parseMarkup(renderToStaticMarkup(<PortfolioMarkdown source={source} />));
		expect(doc.querySelector('code')?.textContent).toBe(oldPrototype);
		expect(linksTo(doc, '/tools/prototype')).toHaveLength(1);
		expect(linksTo(doc, oldPrototype)).toHaveLength(0);
		for (const [href, label] of [
			[query, 'Query'],
			[subpath, 'Subpath'],
			[fragment, 'Fragment'],
			['https://example.org/', 'Normal'],
			['/portfolio', 'Relative'],
		]) {
			expect(linksTo(doc, href).map((anchor) => anchor.textContent)).toEqual([label]);
		}
	});
});

describe('PortfolioDetail — generated YouTube cover (Issue #1740)', () => {
	it.each([
		{ slug: 'ugoita', videoId: 'vcUXmDwI7PQ' },
		{ slug: 'reel-2025', videoId: '8erghVxQKgg' },
	])(
		'plays $slug’s selected video without repeating its generated thumbnail',
		({ slug, videoId }) => {
			const doc = renderDetail(sourceProject(slug));
			// Exactly one embed — the selected video — and no still of it:
			// the ingest's `<title> — YouTubeサムネイル` cover is the same
			// frame the player already shows, so the body drops it.
			expect(doc.querySelectorAll(`iframe[src*="${videoId}"]`)).toHaveLength(1);
			expect(doc.querySelector('img[alt*="YouTubeサムネイル"]')).toBeNull();
			expect(doc.textContent).not.toContain('YouTubeサムネイル');
			// The direct escape link under the player goes to the same video.
			const escapeLink = [...doc.querySelectorAll('a[href]')].find(
				(anchor) => anchor.textContent === 'YouTubeで見る',
			);
			expect(escapeLink?.getAttribute('href')).toBe(`https://www.youtube.com/watch?v=${videoId}`);
			expect(escapeLink?.getAttribute('target')).toBe('_blank');
			expect(escapeLink?.getAttribute('rel')).toBe('noopener noreferrer');
		},
	);

	it('keeps an authored caption on the same key when it is not the generated string', () => {
		const project = sourceProject('ugoita');
		const [cover, ...rest] = project.media;
		const doc = renderDetail({
			...project,
			media: [{ ...cover, alt: 'メイキング写真', caption: '撮影: owner' }, ...rest],
		});
		// Same r2Key, same position before the video — but the alt/caption
		// are the author's own words, so the figure and its credit stay.
		expect(doc.querySelector('figcaption')?.textContent).toBe('撮影: owner');
		expect(doc.querySelectorAll('iframe[src*="vcUXmDwI7PQ"]')).toHaveLength(1);
	});

	it('keeps the generated cover when the adjacent video URL is not a YouTube video', () => {
		const project = sourceProject('ugoita');
		const doc = renderDetail({
			...project,
			bodyBlocks: (project.bodyBlocks ?? []).map((block) =>
				block.type === 'video' ? { ...block, url: 'https://example.com/watch' } : block,
			),
		});
		// Nothing proves the still duplicates a playable frame, so it
		// stays — caption and all — while the unvalidated URL stays a
		// link (the hero still plays the project's selected video).
		expect(doc.textContent).toContain('YouTubeサムネイル');
		expect(doc.querySelector('iframe[src*="example.com"]')).toBeNull();
	});
});

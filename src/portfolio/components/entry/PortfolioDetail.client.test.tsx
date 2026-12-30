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

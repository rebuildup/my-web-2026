import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { notionProjects } from '../../portfolio/notion/reader.ts';
import { ABOUT_DATA } from '../profile/data.ts';
import { AboutPage } from './AboutPage.tsx';

const works = notionProjects()
	.filter((work) => work.slug === 'ube-kosen-map')
	.map((work) => ({
		...work,
		media: work.media.map((item) => ({ ...item, url: `https://example.com/media/${item.r2Key}` })),
	}));

function render(experienceUnavailable: boolean, experience = works) {
	return renderToStaticMarkup(
		<AboutPage data={{ ...ABOUT_DATA, experience, experienceUnavailable, skills: [] }} />,
	);
}

it('keeps a healthy work available during a partial failure and offers a document retry', () => {
	const html = render(true);
	expect(html).toContain('href="/portfolio/ube-kosen-map"');
	expect(html).toContain('href="https://361do.booth.pm/"');
	expect(html).toContain('開発・配布');
	expect(html).toContain('一部の作品を読み込めませんでした。');
	expect(html).toMatch(/<a(?=[^>]*href="\/about")(?=[^>]*target="_self")[^>]*>.*読み直す/);
	expect(render(false)).not.toContain('読み直す');
});

it('does not mistake an unavailable list or missing cover for an empty selection', () => {
	const empty = render(false, []);
	expect(empty).toContain('ここで紹介できる作品はまだありません。');
	expect(empty).not.toContain('読み直す');
	for (const html of [
		render(true, []),
		render(
			false,
			works.map((work) => ({ ...work, media: [] })),
		),
	]) {
		expect(html).toContain('作品を読み込めませんでした。');
		expect(html).toContain('読み直す');
		expect(html).not.toContain('まだありません');
	}
});

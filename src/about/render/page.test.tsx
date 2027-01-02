import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { AboutPage } from '../components/AboutPage.tsx';
import { ABOUT_DATA } from '../profile/data.ts';
import { loadAbout } from './load.ts';

it('renders the compact profile with the selected works and no withheld destinations', async () => {
	const data = await loadAbout({
		MEDIA: {} as R2Bucket,
		MEDIA_PUBLIC_BASE_URL: 'https://media.example',
	});
	const html = renderToStaticMarkup(<AboutPage data={data} portrait={<svg data-portrait="" />} />);
	expect(html.match(/<h1[ >]/g)).toHaveLength(1);
	expect(html).toContain('<main id="about-main"');
	expect(html).toContain('data-portrait');
	expect(html).toContain(ABOUT_DATA.identity.name);
	expect(html.replaceAll('&amp;', '&')).toContain(ABOUT_DATA.identity.role);
	expect(html.replace(/<[^>]*>/g, '').split(ABOUT_DATA.identity.lead)).toHaveLength(2);
	expect(html).toContain('2D／3Dキャンパスマップの開発');
	expect(html).toContain('映像作品集の編集');
	expect(html).toContain('src="https://media.example/portfolio/');
	expect(html).not.toContain('/github-profile/skills/');
	for (const skill of data.skills) expect(html.replaceAll('&amp;', '&')).toContain(skill.name);
	expect(html).toContain('TypeScript');
	expect([...html.matchAll(/href="(\/[^"]+)"/g)].map((match) => match[1])).toEqual([
		'/portfolio/ube-kosen-map',
		'/portfolio/reel-2025',
		'/portfolio',
		'/contact',
		'/links',
	]);
	expect(html).not.toContain('型検査の設定');
	expect(html).not.toContain(ABOUT_DATA.interests[0].title);
	expect(html).not.toContain(ABOUT_DATA.current[0]);
	expect(html).not.toContain(ABOUT_DATA.future.active[0]);
	for (const project of data.experience) expect(html).not.toContain(project.summary);
});

it('keeps the portfolio link without rendering cards for works with no media URL', async () => {
	const data = await loadAbout({});
	expect(data.experience).toHaveLength(2);
	const html = renderToStaticMarkup(<AboutPage data={data} />);
	expect(html).toContain('href="/portfolio"');
	expect(html).not.toContain('href="/portfolio/');
});

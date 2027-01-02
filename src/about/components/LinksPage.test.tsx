import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ABOUT_LINKS, ABOUT_LINK_GROUPS } from '../profile/links.ts';
import { LinksPage } from './LinksPage.tsx';

/**
 * `/links` page composition contract (Issue #390).
 *
 * Rendered through `renderToStaticMarkup` — the same SSR path the
 * Worker uses — so the assertions read the document a visitor
 * receives, not the component tree.
 */

describe('LinksPage', () => {
	const html = renderToStaticMarkup(<LinksPage groups={ABOUT_LINK_GROUPS} />);

	it('renders one h1 and the canonical heading', () => {
		expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
		expect(html).toContain('samuidoのリンク集');
	});

	it('renders both X account handles', () => {
		expect(html).toContain('@361do_sleep');
		expect(html).toContain('@361do_design');
		expect(html).toContain('data-account-purpose="development"');
		expect(html).toContain('data-account-purpose="video"');
		expect(html).toContain('aria-label="アカウント"');
		expect(html).not.toContain('>アカウント</h2>');
	});

	it('renders the supplied decorative portrait once without changing the X links', () => {
		const withPortrait = renderToStaticMarkup(
			<LinksPage groups={ABOUT_LINK_GROUPS} portrait={<svg data-testid="portrait" />} />,
		);
		expect(withPortrait.match(/data-testid="portrait"/g)).toHaveLength(1);
		expect(withPortrait).toMatch(/<span aria-hidden="true"[^>]*><svg data-testid="portrait"/);
		expect(withPortrait).toContain('href="https://x.com/361do_sleep"');
		expect(withPortrait).toContain('href="https://x.com/361do_design"');
		expect(withPortrait).toContain('@361do_sleep');
		expect(withPortrait).toContain('@361do_design');
	});

	it('renders every declared group with its links', () => {
		for (const group of ABOUT_LINK_GROUPS) {
			expect(html).toContain(`links-group-${group.id}`);
			for (const link of group.links) {
				expect(html.match(new RegExp(`href="${escapeRegExp(link.url)}"`, 'g'))).toHaveLength(1);
			}
		}
	});

	it('uses a distinct text tile beside each affected service name', () => {
		for (const [id, abbreviation] of [
			['osu', 'osu!'],
			['tetrio', 'TE'],
			['gitty', 'Gi'],
		] as const) {
			const link = ABOUT_LINKS.find((item) => item.id === id);
			if (!link) throw new Error(`Missing link: ${id}`);
			const anchors =
				html.match(new RegExp(`<a[^>]*href="${escapeRegExp(link.url)}"[^>]*>.*?</a>`, 'g')) ?? [];
			expect(anchors).toHaveLength(1);
			expect(anchors[0]).toMatch(
				new RegExp(`<span aria-hidden="true"[^>]*>${escapeRegExp(abbreviation)}</span>`),
			);
			expect(anchors[0]).toContain(link.title);
		}
	});

	it('marks external links with target=_blank and a safe rel', () => {
		for (const link of ABOUT_LINKS.filter((l) => l.external)) {
			const anchor = new RegExp(`<a[^>]*href="${escapeRegExp(link.url)}"[^>]*>`);
			const tag = html.match(anchor)?.[0] ?? '';
			expect(tag, link.id).toContain('target="_blank"');
			expect(tag, link.id).toContain('rel="noopener noreferrer"');
		}
	});

	it('does not repeat site navigation or publish an address', () => {
		expect(html).not.toContain('href="/contact"');
		expect(html).not.toContain('href="/portfolio"');
		expect(html).not.toContain('href="/commission"');
		expect(html).not.toContain('受付休止中');
		expect(html).toContain('プラグイン・ツールの配布');
		expect(html).not.toContain('361doのBOOTH');
		expect(html).not.toMatch(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}/);
		expect(html).not.toContain('<form');
	});
});

describe('LinksPage empty state', () => {
	it('renders an honest empty message when no group is publishable', () => {
		const empty = renderToStaticMarkup(<LinksPage groups={[]} />);
		expect(empty).toContain('公開しているリンクはまだありません');
		expect(empty).toContain('href="/contact"');
		expect(empty).not.toContain('links-group-');
	});

	it('treats groups with zero links as unpublishable', () => {
		const groups = ABOUT_LINK_GROUPS.map((group) => ({ ...group, links: [] }));
		const empty = renderToStaticMarkup(<LinksPage groups={groups} />);
		expect(empty).toContain('公開しているリンクはまだありません');
		expect(empty).not.toContain('links-group-');
	});

	it('still renders the groups that carry links when others are empty', () => {
		const groups = [
			{ id: 'empty', label: '空', labelEn: 'Empty', links: [] },
			ABOUT_LINK_GROUPS[0],
		];
		const html = renderToStaticMarkup(<LinksPage groups={groups} />);
		expect(html).toContain('links-group-accounts');
		expect(html).not.toContain('links-group-empty');
		expect(html).not.toContain('公開しているリンクはまだありません');
	});
});

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

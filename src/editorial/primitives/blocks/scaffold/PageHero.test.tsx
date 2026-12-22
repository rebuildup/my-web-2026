import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PageHero } from './PageHero.tsx';

/**
 * Issue #1553 — PageHero composes on the Home band basis: a
 * full-bleed sunken band whose CONTENT sits on the 800px reading
 * measure (`src/routes/index.tsx:437-439`), keeping the ADR-0023 §3
 * two-column / bottom-aligned-aside contract and the aside-optional
 * title-page behaviour.
 *
 * The assertions look at the DOM the browser receives: landmark
 * wiring, the container variant the content composes on, the band's
 * tone, and the presence / absence of the aside column.
 */
describe('PageHero — Home band basis (Issue #1553)', () => {
	it('renders one labelled `<h1>` landmark', () => {
		const html = renderToStaticMarkup(<PageHero labelledBy="hero-title" title="見出し" />);

		expect((html.match(/<h1/g) ?? []).length).toBe(1);
		expect(html).toContain('id="hero-title"');
		expect(html).toContain('aria-labelledby="hero-title"');
		expect(html).toContain('>見出し</h1>');
	});

	it('defaults the hero content onto the reading measure container', () => {
		// The Home band's content re-applies the 800px measure inside
		// the full-bleed band (`src/routes/index.tsx:437-439`); #1553
		// resolves an absent `containerVariant` to `default` for the
		// same composition.
		const html = renderToStaticMarkup(<PageHero labelledBy="hero-title" title="見出し" />);
		expect(html).toContain('data-container-variant="default"');
	});

	it('renders the full-bleed band on the recessed hero rhythm', () => {
		const html = renderToStaticMarkup(<PageHero labelledBy="hero-title" title="見出し" />);
		expect(html).toContain('data-tone="sunken"');
		expect(html).toContain('data-rhythm="hero"');
	});

	it('renders the aside column with its label when one is passed', () => {
		const html = renderToStaticMarkup(
			<PageHero labelledBy="hero-title" title="見出し" asideLabel="Scale" aside={<p>概要</p>} />,
		);

		expect(html).toContain('Scale');
		expect(html).toContain('>概要</p>');
	});

	it('keeps the aside optional — no right column without one', () => {
		const html = renderToStaticMarkup(<PageHero labelledBy="hero-title" title="見出し" />);
		expect(html).not.toContain('Scale');
		expect((html.match(/<section/g) ?? []).length).toBe(1);
	});

	it('keeps the bilingual title as two blocks inside one `<h1>`', () => {
		const html = renderToStaticMarkup(
			<PageHero labelledBy="hero-title" title="見出し" titleEn="Heading" />,
		);

		expect(html).toMatch(/<span[^>]*lang="en"[^>]*>Heading<\/span>/);
		expect(html).toContain('</span></h1>');
	});
});

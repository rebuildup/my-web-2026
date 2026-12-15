import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PageHero } from '../primitives/blocks/PageHero.tsx';
import { DataLedHero } from './DataLed.tsx';
import { EvidenceSplitHero } from './EvidenceSplit.tsx';
import { FieldToneHero } from './FieldTone.tsx';
import { MediaBandHero } from './MediaBand.tsx';
import { PosterHero } from './Poster.tsx';
import { HERO_VARIANTS } from './vocabulary';

/**
 * Hero vocabulary render contract (Issue #1338, ADR-0028).
 *
 * The lintable half of the vocabulary is the `data-hero` declaration:
 * every variant must emit it on the hero `<section>` so the
 * composition collector can record `section.heroVariant` and CL-14
 * can compare it against the route's contract entry. These tests pin
 * that emission plus the two structural promises the variants make
 * (one h1 landmark, the protagonist slot rendered).
 */

const COPY = {
	labelledBy: 'hero-title',
	eyebrow: '/example',
	title: 'ページの名前',
	titleEn: 'Page name',
	description: '説明文。',
} as const;

function sectionOpenTag(html: string): string {
	const match = /^<section[^>]*>/.exec(html);
	expect(match, 'hero must render a <section> as its root').not.toBeNull();
	return match?.[0] ?? '';
}

describe('hero vocabulary — data-hero declaration', () => {
	it('PageHero declares the statement variant', () => {
		const html = renderToStaticMarkup(<PageHero {...COPY} />);
		const openTag = sectionOpenTag(html);
		expect(openTag).toContain('data-rhythm="hero"');
		expect(openTag).toContain('data-hero="statement"');
		expect(html).toContain('id="hero-title"');
	});

	it('EvidenceSplitHero declares evidence-split and renders its media protagonist', () => {
		const html = renderToStaticMarkup(
			<EvidenceSplitHero {...COPY} mediaLabel="cover" media={<div>media-slot</div>} />,
		);
		const openTag = sectionOpenTag(html);
		expect(openTag).toContain('data-hero="evidence-split"');
		expect(html).toContain('media-slot');
		expect(html).toContain('id="hero-title"');
	});

	it('MediaBandHero declares media-band and renders its band protagonist', () => {
		const html = renderToStaticMarkup(
			<MediaBandHero {...COPY} mediaLabel="band" media={<div>band-slot</div>} />,
		);
		const openTag = sectionOpenTag(html);
		expect(openTag).toContain('data-hero="media-band"');
		expect(html).toContain('band-slot');
	});

	it('DataLedHero declares data-led and renders its data protagonist', () => {
		const html = renderToStaticMarkup(
			<DataLedHero
				{...COPY}
				dataLabel="roster"
				data={
					<ul>
						<li>row</li>
					</ul>
				}
			/>,
		);
		const openTag = sectionOpenTag(html);
		expect(openTag).toContain('data-hero="data-led"');
		expect(html).toContain('row');
	});

	it('PosterHero declares poster and keeps titleEn inside the h1 at display tier', () => {
		const html = renderToStaticMarkup(<PosterHero {...COPY} />);
		const openTag = sectionOpenTag(html);
		expect(openTag).toContain('data-hero="poster"');
		// The EN half stays inside the <h1> — a screen reader hears the
		// whole bilingual name at the landmark.
		const h1 = /<h1[^>]*>[\s\S]*?<\/h1>/.exec(html)?.[0] ?? '';
		expect(h1).toContain('ページの名前');
		expect(h1).toContain('Page name');
	});

	it('FieldToneHero declares field-tone on its tone surface', () => {
		const html = renderToStaticMarkup(
			<FieldToneHero {...COPY} tone="field.design" protagonist={<div>facet</div>} />,
		);
		const openTag = sectionOpenTag(html);
		expect(openTag).toContain('data-hero="field-tone"');
		expect(openTag).toContain('data-tone="field.design"');
		expect(html).toContain('facet');
	});

	it('the closed vocabulary covers exactly the six declared variants', () => {
		expect([...HERO_VARIANTS].sort()).toEqual(
			['data-led', 'evidence-split', 'field-tone', 'media-band', 'poster', 'statement'].sort(),
		);
	});
});

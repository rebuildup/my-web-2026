import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { css, cx } from '../../../../../styled-system/css';
import { bodySansMd, noteSansSm } from '../../type/shared-styles.ts';
import { SectionHeading } from './SectionHeading.tsx';

/**
 * Issue #792 — a bilingual section title is two blocks, not one string.
 *
 * The defect this file guards is typographic, so the assertion has to
 * look at the DOM the browser receives rather than at a prop:
 *
 *   - a single string (`'できごと / What's here'`) is laid out by the
 *     ordinary line breaker, which at 320px and in the `spread` 4/12
 *     column broke it as `できごと /` + `What's here`, leaving the
 *     separator stranded at the end of the first line;
 *   - a `title` + `titleEn` pair renders the Japanese half and the
 *     English half as separate elements, so no width can put them on
 *     one line or split the slash from its left neighbour.
 *
 * The accessible name is asserted too: the two halves are one heading,
 * so the space between them must survive — otherwise a screen reader
 * announces `できごとWhat's here` as one word.
 */
describe('SectionHeading — bilingual title (Issue #792)', () => {
	it('renders the JA and EN halves as separate elements', () => {
		const html = renderToStaticMarkup(
			<SectionHeading title="できごと" titleEn="What&apos;s here" />,
		);

		// Two spans, the EN one carrying `lang="en"`.
		expect(html).toContain('<span');
		expect(html).toMatch(/<span[^>]*>できごと<\/span>/);
		expect(html).toMatch(/<span[^>]*lang="en"[^>]*>[^<]*What/s);
	});

	it('keeps a space between the halves in the accessible name', () => {
		const html = renderToStaticMarkup(<SectionHeading title="できごと" titleEn="What's here" />);
		// The space text node is what makes the heading read as two
		// words rather than one.
		expect(html).toContain('</span> <span');
	});

	it('renders a single-language title without a wrapper, as before', () => {
		const html = renderToStaticMarkup(<SectionHeading title="タイトルだけのパターン" />);
		expect(html).toContain('>タイトルだけのパターン</h2>');
		expect(html).not.toContain('<span');
	});
});

/**
 * Issue #1563 — the heading cluster's faces follow the Home standard
 * (`src/routes/index.tsx`). The rendered faces are asserted by CLASS
 * EQUALITY against the shared literals the component now rides — the
 * same contract-encoding style as the Button test (Issue #1565):
 * Panda hashes each `css()` literal by content, so the probe literal
 * below and the component's literal resolve to the same class exactly
 * when they are the same style.
 *
 * Default contract (previously: fixed `2xl` / `1.15` / `-0.025em`
 * title, all-caps tracked `600` eyebrow, muted description, `10`
 * cluster tail):
 *
 *   - title   → `lg` (18px) + 700 + `lineHeight: 1.4`, no tracking —
 *     a section stays clearly BELOW the page `h1` (24px) instead of
 *     riding the Home hero scale (`sizeTitle`,
 *     `{ base: 'xl', lg: '2xl' }`) the #1563 face used;
 *   - eyebrow → `noteSansSm` (sans `sm`, `text.muted`, normal case) —
 *     Home's auxiliary note (`src/routes/index.tsx:580-582`);
 *   - description → `bodySansMd` (md / `1.6`, default ink), one `2`
 *     step below the title — the Home sub-line
 *     (`src/routes/index.tsx:584-585`);
 *   - cluster tail → Home's section rhythm `{ base: '6', md: '8' }`
 *     (`src/routes/index.tsx:1335`), asserted via the spacing class on
 *     the `default` header.
 *
 * `layout-system.md` §7's section-`h2` row still records the old
 * `2xl / 1.15 / -0.025em` face; correcting that doc row is the
 * owner's follow-up (the doc file is outside this PR's scope).
 */
describe('SectionHeading — Home-basis faces (Issue #1563, #1618)', () => {
	const classAttr = (html: string, tag: string) =>
		html.match(new RegExp(`<${tag}[^>]*class="([^"]*)"`))?.[1] ?? '';

	it('renders the title on the Home-basis section face (lg, below the page h1)', () => {
		const html = renderToStaticMarkup(<SectionHeading title="名付けたプロジェクト" />);
		const probe = cx(
			css({
				fontSize: 'lg',
				fontFamily: 'heading',
				fontWeight: '700',
				lineHeight: '1.4',
				textWrap: 'balance',
				color: 'text.default',
				margin: '0',
			}),
			css({ marginBlockStart: '0' }),
		);
		expect(classAttr(html, 'h2')).toBe(probe);
	});

	it('renders the eyebrow in the Home muted note face (no all-caps face)', () => {
		const html = renderToStaticMarkup(
			<SectionHeading eyebrow="01 — Named projects" title="見出し" />,
		);
		// Same face as Home's auxiliary notes (`noteSansSm`) — the probe
		// class equality fails if the all-caps tracked face returns.
		const probe = css(noteSansSm);
		const eyebrowClass = html.match(/<span class="([^"]*)">01/)?.[1] ?? '';
		expect(eyebrowClass).toBe(probe);
	});

	it('renders the description in the Home sub-line face, one 2 step below the title', () => {
		const html = renderToStaticMarkup(
			<SectionHeading title="見出し" description="リード文です。" />,
		);
		// `color: 'text.default'` is part of the contract: the sub-line
		// declares its ink so the `tone="inverse"` rebind can retarget it
		// (axe color-contrast on the composer stories, Issue #1563).
		const probe = cx(
			css(bodySansMd, { color: 'text.default', textWrap: 'pretty' }),
			css({ marginBlockStart: '2', maxWidth: '640px' }),
		);
		expect(classAttr(html, 'p')).toBe(probe);
	});

	it('closes the default cluster at the Home section rhythm', () => {
		const html = renderToStaticMarkup(<SectionHeading title="見出し" />);
		// The `default` header's `marginBlockEnd` is Home's main rowGap
		// (`src/routes/index.tsx:1335`), not the `10` peer-item beat.
		const probe = cx(
			css({ display: 'flex', flexDirection: 'column', marginBlockEnd: { base: '6', md: '8' } }),
		);
		expect(classAttr(html, 'header')).toBe(probe);
	});
});

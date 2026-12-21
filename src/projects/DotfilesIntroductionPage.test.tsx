import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DotfilesIntroductionPage } from './DotfilesIntroductionPage.tsx';
import { getDotfilesIntroduction } from './snapshot.ts';

/**
 * `/projects/dotfiles` page composition (Issue #1526).
 *
 * The route (`projects.dotfiles.tsx`) owns the loader, the reactions
 * widget and the privacy pointer; this spec pins the page's DS
 * contract:
 *
 *   - the whole page composes on the 800px reading measure — the hero
 *     AND every section render `Container variant="default"` (DS-1
 *     §5.0, `data-container-variant="default"`);
 *   - the entry composition is the shared `PageHero` primitive (one
 *     `<h1>`, id `dotfiles-hero-title` kept for the landmarks unit);
 *   - the freshness record is a `PageSection tone="sunken"` band with
 *     an unenclosed strip — no raw `<section>`, no hand-assembled box
 *     (DS-3 §4.4, C-1);
 *   - external links keep their `target` / `rel` contract.
 */
const BASE_NOW = Date.parse('2026-10-20T12:00:00.000Z');

describe('DotfilesIntroductionPage composition (#1526)', () => {
	const view = getDotfilesIntroduction(BASE_NOW);
	const html = renderToStaticMarkup(<DotfilesIntroductionPage view={view} />);

	it('renders the shared PageHero with the landmarks h1 id', () => {
		expect((html.match(/<h1/g) ?? []).length).toBe(1);
		expect(html).toContain('id="dotfiles-hero-title"');
		expect(html).toContain('dotfiles');
	});

	it('composes every section on the 800px reading measure', () => {
		const variants = [...html.matchAll(/data-container-variant="([^"]+)"/g)].map(
			(match) => match[1],
		);
		expect(variants.length).toBeGreaterThan(0);
		for (const variant of variants) {
			expect(['default']).toContain(variant);
		}
		expect(html).not.toContain('max-width:720px');
	});

	it('renders the freshness record as a sunken PageSection strip, not a hand box', () => {
		expect(html).toContain('data-tone="sunken"');
		expect(html).toContain('dotfiles-freshness-status');
		// The freshness state is carried by the StateMark + label.
		expect(html).toContain('current — 最終確認から 14 日以内');
		// No bespoke note box fill/radius outside a Panel.
		expect(html).not.toContain('border-radius:8px');
	});

	it('keeps the Panel-based state and figure blocks', () => {
		// The two environment panels (dotfiles primary / pc-setup
		// supporting) and the related-repository card render as
		// articles; the repo root listing stays a Panel figure.
		expect((html.match(/<article/g) ?? []).length).toBe(3);
		expect((html.match(/<figure/g) ?? []).length).toBe(1);
	});

	it('keeps external links on TextLink with the rel contract', () => {
		expect(html).toContain('rel="noopener noreferrer"');
		expect(html).toContain('https://github.com/rebuildup/dotfiles');
	});

	it('drops the mechanical section counter lines (Issue #1571)', () => {
		expect(html).not.toMatch(/\d{2} — /);
	});

	it('diagrams the environment on the 12-track grid with asymmetric spans (Issue #1571)', () => {
		// The dotfiles panel is the primary plane; pc-setup is the
		// smaller supporting card — no equal-column boundary pair.
		expect(html).toContain('id="dotfiles-environment-heading"');
		expect(html).toContain('id="dotfiles-related-heading"');
		// The related repositories render inside Panels, not a bare list.
		const relatedIndex = html.indexOf('dotfiles-related-heading');
		const pcSetupBadge = html.indexOf('<article', relatedIndex);
		expect(html.slice(pcSetupBadge, pcSetupBadge + 4000)).toContain('rebuildup/pc-setup');
	});
});

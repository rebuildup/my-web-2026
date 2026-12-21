import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DotfilesIntroductionPage } from './DotfilesIntroductionPage.tsx';
import { getDotfilesIntroduction } from './snapshot.ts';

/**
 * `/projects/dotfiles` page composition (Issue #1526, reworked by
 * Issue #1571 round 4).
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
 *   - pc-setup and dotfiles are presented as ONE layered structure
 *     diagram (pc-setup underlay → connector → dotfiles primary
 *     plane), not a row of boxes, and the related repository is
 *     integrated into the diagram instead of an orphaned section;
 *   - each diagram responsibility links into the upstream README body
 *     it is recorded by;
 *   - the freshness record is a `PageSection tone="sunken"` band with
 *     an unenclosed strip — no raw `<section>`, no hand-assembled box
 *     (DS-3 §4.4, C-1);
 *   - provenance is layered as auxiliary information: the pinned
 *     commit + last-verified date stay visible in the collapsed
 *     summary, the full record sits inside a disclosure;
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

	it('keeps the impact counts out of the hero (意味の弱い件数の整理, Issue #1571)', () => {
		expect(html).not.toContain('README セクション');
		expect(html).not.toContain('トップレベル構成');
	});

	it('renders the freshness record as a sunken PageSection strip, not a hand box', () => {
		expect(html).toContain('data-tone="sunken"');
		expect(html).toContain('dotfiles-freshness-status');
		// The freshness state is carried by the StateMark + label.
		expect(html).toContain('current — 最終確認から 14 日以内');
		// No bespoke note box fill/radius outside a Panel.
		expect(html).not.toContain('border-radius:8px');
	});

	it('presents pc-setup and dotfiles as one layered structure diagram (Issue #1571)', () => {
		expect(html).toContain('id="dotfiles-structure-heading"');
		// Source order is the machine's order: pc-setup underlay first,
		// the connector, then the dotfiles primary plane.
		const structureIndex = html.indexOf('dotfiles-structure-heading');
		const pcSetupIndex = html.indexOf('rebuildup/pc-setup', structureIndex);
		const dotfilesLayerIndex = html.indexOf('id="dotfiles-layer"');
		expect(pcSetupIndex).toBeGreaterThan(-1);
		expect(dotfilesLayerIndex).toBeGreaterThan(structureIndex);
		expect(pcSetupIndex).toBeLessThan(dotfilesLayerIndex);
		// The connector names the relationship, not adjacency.
		expect(html.slice(structureIndex, dotfilesLayerIndex)).toContain('bootstrap 完了後');
	});

	it('integrates the related repository into the diagram — no orphan section (Issue #1571)', () => {
		expect(html).not.toContain('dotfiles-related-heading');
		// pc-setup is the underlay layer inside the structure section.
		const structureIndex = html.indexOf('dotfiles-structure-heading');
		const readmeIndex = html.indexOf('dotfiles-readme-heading');
		expect(html.slice(structureIndex, readmeIndex)).toContain('rebuildup/pc-setup');
	});

	it('links each diagram responsibility into the upstream README body (Issue #1571)', () => {
		const structureIndex = html.indexOf('dotfiles-structure-heading');
		const readmeIndex = html.indexOf('dotfiles-readme-heading');
		const diagram = html.slice(structureIndex, readmeIndex);
		expect(diagram).toContain('README「Principles」');
		expect(diagram).toContain('README「Agent configuration」');
		expect(diagram).toContain('README「Decisions and research」');
		expect(diagram).toContain('README「Layout」');
	});

	it('attaches the repository root listing to the dotfiles layer as its ground truth', () => {
		const layerIndex = html.indexOf('id="dotfiles-layer"');
		const readmeIndex = html.indexOf('dotfiles-readme-heading');
		const layer = html.slice(layerIndex, readmeIndex);
		expect((layer.match(/<figure/g) ?? []).length).toBe(1);
		expect(layer).toContain('dotfiles /');
		expect(layer).toContain('home');
		// Only the allowlisted snapshot entries, as text.
		expect(layer).toContain('.infisical.json');
	});

	it('keeps the README excerpt disclosure and per-section sources', () => {
		expect(html).toContain('README の全 5 セクションを表示');
		// One "read upstream" link per excerpted section.
		expect((html.match(/README の「/g) ?? []).length).toBe(5);
	});

	it('layers provenance as auxiliary disclosure with the pinned commit visible (Issue #1571)', () => {
		expect(html).toContain('id="dotfiles-provenance-heading"');
		const provIndex = html.indexOf('dotfiles-provenance-heading');
		const provenance = html.slice(provIndex);
		// The pinned revision + last-verified date are visible collapsed.
		expect(provenance).toContain('README @ 237af59');
		expect(provenance).toContain('最終確認 2026-10-20');
		// The full record is progressive disclosure, not a body-weight table.
		expect(provenance).toContain('<details');
		expect(provenance).toContain('README blob');
		expect(provenance).toContain('availability');
	});

	it('keeps external links on TextLink with the rel contract', () => {
		expect(html).toContain('rel="noopener noreferrer"');
		expect(html).toContain('https://github.com/rebuildup/dotfiles');
	});

	it('drops the mechanical section counter lines (Issue #1571)', () => {
		expect(html).not.toMatch(/\d{2} — /);
	});
});

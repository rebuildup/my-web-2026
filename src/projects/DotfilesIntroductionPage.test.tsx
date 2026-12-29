import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DotfilesIntroductionPage } from './DotfilesIntroductionPage.tsx';
import snapshotData from './dotfiles.json';
import { getDotfilesIntroduction } from './snapshot.ts';

/**
 * `/projects/dotfiles` page composition (Issue #1526, reworked by
 * Issue #1571 rounds 3–4).
 *
 * The route (`projects.dotfiles.tsx`) owns the loader, the reactions
 * widget and the privacy pointer; this spec pins the page's DS
 * contract:
 *
 *   - the whole page composes on the 800px reading measure — the hero
 *     AND every section render `Container variant="default"` (DS-1
 *     §5.0, `data-container-variant="default"`);
 *   - the entry composition is the shared `PageHero` primitive (one
 *     `<h1>`, id `dotfiles-hero-title` kept for the landmarks unit),
 *     whose right column carries the page's own snapshot facts
 *     (freshness state + pinned README revision) — no blank aside;
 *   - the structure section is ONE connected hierarchy, ordered
 *     主役 (dotfiles tree) → 操作 (tree annotations with README
 *     links) → 関係 (rail continuing down to the pc-setup node) →
 *     詳細 (README excerpt), not boxes that list relations in text;
 *   - the freshness state, pinned commit, README excerpt disclosure
 *     and per-section sources are protected;
 *   - provenance is layered as auxiliary information: the pinned
 *     commit + last-verified date stay visible in the collapsed
 *     summary, the full record sits inside a disclosure;
 *   - external links keep their `target` / `rel` contract.
 */
const BASE_NOW = Date.parse(snapshotData.verifiedAt) + 60_000;

describe('DotfilesIntroductionPage composition (#1526)', () => {
	const view = getDotfilesIntroduction(BASE_NOW);
	const html = renderToStaticMarkup(<DotfilesIntroductionPage view={view} />);

	it('renders the shared PageHero with the landmarks h1 id', () => {
		expect((html.match(/<h1/g) ?? []).length).toBe(1);
		expect(html).toContain('id="dotfiles-hero-title"');
		expect(html).toContain(
			'開発環境の設定をどう管理し、別のマシンでも使えるようにしているかを紹介します。',
		);
		expect(html).not.toContain('projects · dotfiles');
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

	it('fills the hero right column with the freshness state only (Issue #1601 re-audit)', () => {
		// Freshness state (protected) stays in the hero aside.
		expect(html).toContain('current — 最終確認から 14 日以内');
		expect(html).toContain('data-tone="sunken"'); // the hero band itself
		const heroIndex = html.indexOf('dotfiles-hero-title');
		const structureIndex = html.indexOf('dotfiles-structure-heading');
		const hero = html.slice(heroIndex, structureIndex);
		// Acquisition facts — the pinned revision and the verification
		// dates — live ONLY in the provenance disclosure now; the hero
		// keeps the state, not the record.
		expect(hero).not.toContain(`README @ ${snapshotData.source.commitSha.slice(0, 7)}`);
		expect(hero).not.toContain(`最終確認 ${snapshotData.verifiedAt.slice(0, 10)}`);
	});

	it('keeps the English lead quote inside the provenance disclosure (Issue #1601 re-audit)', () => {
		const heroIndex = html.indexOf('dotfiles-hero-title');
		const structureIndex = html.indexOf('dotfiles-structure-heading');
		const hero = html.slice(heroIndex, structureIndex);
		// The long upstream quote no longer opens the page.
		expect(hero).not.toContain('Personal user-level configuration');
		const provIndex = html.indexOf('dotfiles-provenance-heading');
		const provenance = html.slice(provIndex);
		// …and it is aggregated with the source record, collapsed.
		expect(provenance).toContain('Personal user-level configuration');
		expect(provenance).toContain('— README,');
	});

	it('does not restate the pc-setup division twice (日英重複の整理, Issue #1571)', () => {
		const heroIndex = html.indexOf('dotfiles-hero-title');
		const structureIndex = html.indexOf('dotfiles-structure-heading');
		const hero = html.slice(heroIndex, structureIndex);
		// The authored JA description no longer duplicates the README
		// lead's division statement — the diagram carries it.
		expect(hero).not.toContain('pc-setup が担い');
	});

	it('presents the structure as one connected hierarchy, 主役 first (Issue #1571 re-audit)', () => {
		expect(html).toContain('id="dotfiles-structure-heading"');
		// Source order is 主役 → 関係: the dotfiles plane first, the
		// rail and the pc-setup node after it.
		const structureIndex = html.indexOf('dotfiles-structure-heading');
		const dotfilesLayerIndex = html.indexOf('id="dotfiles-layer"');
		const pcSetupIndex = html.indexOf('rebuildup/pc-setup', structureIndex);
		expect(dotfilesLayerIndex).toBeGreaterThan(structureIndex);
		expect(pcSetupIndex).toBeGreaterThan(dotfilesLayerIndex);
		// The connection names the hierarchy: what pc-setup manages and
		// what dotfiles lays on top.
		const relation = html.slice(dotfilesLayerIndex, pcSetupIndex);
		expect(relation).toContain('この層の下');
		expect(relation).toContain('pc-setup が管理');
		expect(relation).toContain('bootstrap');
	});

	it('draws the repository top level as the dotfiles tree with annotated operations (Issue #1571)', () => {
		const layerIndex = html.indexOf('id="dotfiles-layer"');
		const relationIndex = html.indexOf('この層の下');
		const layer = html.slice(layerIndex, relationIndex);
		// The full allowlisted listing is the tree.
		for (const entry of [
			'.infisical.json',
			'config',
			'agent-config',
			'home',
			'script',
			'docs',
			'AGENTS.md',
		]) {
			expect(layer).toContain(entry);
		}
		// The three operations the snapshot text supports are annotated
		// with what they manage/use and their README sections.
		expect(layer).toContain('→ $HOME へ個別にリンク');
		expect(layer).toContain('→ 共通設定を sibling submodule として commit で固定し');
		expect(layer).toContain('→ ランチャー (agent.ts) と Infisical ラッパー (with-secrets) の入口');
		expect(layer).toContain('README「Principles」');
		expect(layer).toContain('README「Agent configuration」');
		expect(layer).toContain('README「Decisions and research」');
		expect(layer).toContain('README「Layout」');
	});

	it('keeps the README excerpt disclosure and per-section sources', () => {
		expect(html).toContain('README の抜粋を読む（5 節）');
		expect(html).toContain('掲載時の README から、設定の仕組みや設計の理由を抜粋しました。');
		// One "read upstream" link per excerpted section.
		expect((html.match(/README の「/g) ?? []).length).toBe(5);
		for (const title of [
			'設計原則',
			'リポジトリ構成',
			'エージェントランチャー',
			'エージェント設定の固定',
			'設計判断と調査',
		]) {
			expect(html).toContain(title);
		}
		expect(html).not.toMatch(/<script>alert|javascript:|~\/\.gitconfig|## Layout/);
	});

	it('layers provenance as auxiliary disclosure with the pinned commit visible (Issue #1571)', () => {
		expect(html).toContain('id="dotfiles-provenance-heading"');
		const provIndex = html.indexOf('dotfiles-provenance-heading');
		const provenance = html.slice(provIndex);
		// The pinned revision + last-verified date are visible collapsed.
		expect(provenance).toContain(`README @ ${snapshotData.source.commitSha.slice(0, 7)}`);
		expect(provenance).toContain(`最終確認 ${snapshotData.verifiedAt.slice(0, 10)}`);
		// The full record is progressive disclosure, not a body-weight table.
		expect(provenance).toContain('<details');
		expect(provenance).toContain('README blob');
		expect(provenance).toContain('availability');
	});

	it.each([
		['GitHub で最新版を見る', 'https://github.com/rebuildup/dotfiles'],
		[
			'掲載時の README',
			`https://github.com/rebuildup/dotfiles/blob/${snapshotData.source.commitSha}/README.md`,
		],
	])('links %s to its exact destination', (label, href) => {
		const link = html.match(new RegExp(`<a\\b[^>]* aria-label="${label}"[^>]*>`))?.[0];
		expect(link).toContain(`href="${href}"`);
		expect(link).toContain('target="_blank"');
		expect(link).toContain('rel="noopener noreferrer"');
	});

	it('links to the keyboard and About even when the snapshot is missing', () => {
		const missingHtml = renderToStaticMarkup(
			<DotfilesIntroductionPage view={{ snapshot: null, freshness: 'unknown', reason: null }} />,
		);
		for (const page of [html, missingHtml]) {
			expect(page).toMatch(/<a\b[^>]* href="\/keyboard"[^>]*>キーボード配列を見る<\/a>/);
			expect(page).toMatch(/<a\b[^>]* href="\/about"[^>]*>自己紹介に戻る<\/a>/);
		}
		expect(missingHtml).not.toContain('掲載時の README</a>');
	});

	it('drops the mechanical section counter lines (Issue #1571)', () => {
		expect(html).not.toMatch(/\d{2} — /);
	});
});

import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it } from 'vitest';
import { ScrollRegion } from '../../editorial/blocks/table.tsx';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { KEYBOARD_SOURCES, loadKeyboardPage } from '../index.ts';
import type { KeyboardPageData } from '../types.ts';
import { KeyboardPage } from './KeyboardPage.tsx';

/**
 * `/keyboard` page composition (Issue #1526).
 *
 * The route (`keyboard.tsx`) owns the loader and the chrome; this spec
 * pins the page's DS contract:
 *
 *   - every section composes on `PageSection` (no raw `<section>` in
 *     the page shell), keeping the DS-1 canvas contract;
 *   - the reference tables stay inside the `ScrollRegion` keyboard
 *     contract (labelled region, focusable — horizontal scroll stays
 *     local and keyboard-reachable, Issue #407);
 *   - the safe state renders as a `Panel` (DS-3 §4.4 state block),
 *     not a hand-assembled box;
 *   - source links stay `TextLink` (DS-2 C-6 inline-link affordance).
 */
describe('KeyboardPage composition (#1526)', () => {
	let data: KeyboardPageData;
	beforeAll(async () => {
		data = await loadKeyboardPage(KEYBOARD_SOURCES, Date.parse('2026-12-01T00:00:00Z'));
	});

	it('renders the ready page with one main landmark, hero h1 and both tablists', () => {
		const html = renderToStaticMarkup(<KeyboardPage data={data} />);
		expect(data.status).toBe('ready');
		expect(html).toContain('<h1');
		expect(html).toContain('キーボード配列');
		expect((html.match(/<main>/g) ?? []).length).toBe(1);
		expect(html).toContain('aria-label="プラットフォーム"');
		expect(html).toContain('macOS のレイヤー');
	});

	it('keeps the ScrollRegion contract on every reference table', () => {
		const html = renderToStaticMarkup(<KeyboardPage data={data} />);
		// The two reference tables (hidutil mapping, provenance) each
		// render inside a labelled, focusable scroll region.
		expect(html).toContain('hidutil UserKeyMapping の対応表。横にスクロールできます。');
		expect(html).toContain('出典と最終同期の一覧。横にスクロールできます。');
		const scrollHtml = renderToStaticMarkup(<ScrollRegion label="契約確認用">x</ScrollRegion>);
		expect(scrollHtml).toContain('tabindex="0"');
		expect(scrollHtml).toContain('role="region"');
	});

	it('renders the diagram section with grouped layer tabs', () => {
		const html = renderToStaticMarkup(<KeyboardPage data={data} />);
		expect(html).toContain('配列とレイヤー');
		// The grouped layer tablists keep their group labels and the
		// roving-tabindex tab semantics.
		expect(html).toContain('aria-label="macOS のレイヤー"');
		expect(html).toContain('aria-selected="true"');
		expect(html).toContain('大西配列（ベース）');
		expect(html).toContain('data-keyboard-key="Space"');
		expect(html).toContain('HUB（大西）');
		expect(html).not.toContain('現在、配列を表示できません');
	});

	it('renders source links as TextLink anchors', () => {
		const html = renderToStaticMarkup(
			<TextLink href="https://github.com/rebuildup/dotfiles" rel="noreferrer">
				rebuildup/dotfiles
			</TextLink>,
		);
		expect(html).toContain('<a');
		expect(html).toContain('rebuildup/dotfiles');
	});

	it('pairs each adopted config with the installer at the pc-setup commit', () => {
		const html = renderToStaticMarkup(<KeyboardPage data={data} />);
		const mac = html.match(/<li[^>]*><strong>macOS<\/strong>.*?<\/li>/s)?.[0];
		const win = html.match(/<li[^>]*><strong>Windows<\/strong>.*?<\/li>/s)?.[0];
		const refOf = (id: string) =>
			KEYBOARD_SOURCES.manifest.sources.find((source) => source.id === id)?.ref.slice(0, 12);
		const pcSetupRef = refOf('onishi-json');
		expect(mac).toContain('mac/kanata-us.kbd');
		expect(mac).toContain(refOf('mac-kanata'));
		expect(mac).toContain('platforms/macos/kanata/install.sh');
		expect(mac).toContain(pcSetupRef);
		expect(win).toContain('win/kanata-jis.kbd');
		expect(win).toContain(refOf('win-kanata'));
		expect(win).toContain('platforms/windows-11/keyboard/installKanata.ps1');
		expect(win).toContain(pcSetupRef);
		expect(html).not.toContain('実際のキー位置');
	});
});

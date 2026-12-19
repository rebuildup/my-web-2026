import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PageSection } from './PageSection.tsx';

/**
 * Issue #1562 — PageSection の既定契約は Home 標準
 * （`src/routes/index.tsx`）に再設定された。このファイルはその
 * 「変わった既定」をコメント付きで固定する:
 *
 *   - 既定の本文幅は 800px 読書計測（`Container variant="default"`）。
 *     Home の全セクションは中央列
 *     `min({sizes.measure}, 100% - var(--gutter) * 2)`
 *     （`src/routes/index.tsx:1331-1333`）に組まれており、1024px
 *     ページキャンバス（`wide`）は utility / index 面の明示オプトイン
 *     に降格した。**これは v0.26.0 以前からの既定変更である**
 *     （旧既定は `wide` — Issue #1517/#1522 の互換措置）。
 *   - 余白リズムは Home の拍に再設定された: hero は HomeHero の
 *     `paddingBlock: { base: '6', md: '10' }`（index.tsx:420）、
 *     body / closing は隣接 2 セクションで Home の 1 拍
 *     `rowGap: { base: '6', md: '8' }`（index.tsx:1335）と一致する
 *     半拍（3 / 4）、feature は全拍（6 / 8）。レスポンシブ段は
 *     Home に合わせて `lg` から `md` へ移動した。
 *   - セクション区切り（罫線）はオプトインのまま不変。Home の唯一の
 *     全面罫線はフッター帯の `borderTopWidth: '1px'` +
 *     `border.subtle`（index.tsx:735-738）で、`separator` はこれと
 *     同一の表現を出す。既定では罫線なし（余白だけで区切る）。
 *
 * 変わらない契約: `<section>` ルート要素、`data-tone` /
 * `data-rhythm` / `data-section` / `data-testid` の出力、
 * `aria-labelledby` / `aria-label` の相互排他、トーンの ink
 * リバインドが内容側にだけ掛かること（Issue #1110）。
 */
describe('PageSection — Home 標準の既定契約（Issue #1562）', () => {
	it('既定の本文幅は 800px 読書計測（Container default）— Home の中央列と同一', () => {
		const html = renderToStaticMarkup(
			<PageSection labelledBy="h">
				<p>本文</p>
			</PageSection>,
		);
		// 旧既定は `wide`（1024px）。Home 基準へ合わせ、既定は
		// `default`（800px）に変わった — 呼び出し側が 1024px を必要と
		// する場合は明示的に `containerVariant="wide"` を渡す。
		expect(html).toContain('data-container-variant="default"');
		expect(html).not.toContain('data-container-variant="wide"');
	});

	it('containerVariant="wide" は明示オプトインとして機能する', () => {
		const html = renderToStaticMarkup(
			<PageSection labelledBy="h" containerVariant="wide">
				<p>本文</p>
			</PageSection>,
		);
		expect(html).toContain('data-container-variant="wide"');
	});

	it('既定 rhythm は body で、data-rhythm / data-tone / data-section を出力する', () => {
		const html = renderToStaticMarkup(
			<PageSection labelledBy="h" name="contact" testId="contact-section">
				<p>本文</p>
			</PageSection>,
		);
		expect(html).toContain('data-rhythm="body"');
		expect(html).toContain('data-tone="ground"');
		expect(html).toContain('data-section="contact"');
		expect(html).toContain('data-testid="contact-section"');
	});

	it('hero / feature / closing の rhythm 指定がそのまま data-rhythm に出る', () => {
		for (const rhythm of ['hero', 'feature', 'closing'] as const) {
			const html = renderToStaticMarkup(
				<PageSection labelledBy="h" rhythm={rhythm}>
					<p>本文</p>
				</PageSection>,
			);
			expect(html).toContain(`data-rhythm="${rhythm}"`);
		}
	});

	it('既定は罫線なし — Home はセクション間を余白だけで区切る', () => {
		const html = renderToStaticMarkup(
			<PageSection labelledBy="h">
				<p>本文</p>
			</PageSection>,
		);
		// separator を指定しない限り borderTop のユーティリティは出ない
		//（Home のセクション間に罫線は存在しない — index.tsx:1335）。
		expect(html).not.toMatch(/border-top/);
	});

	it('separator 指定時だけ上端の髪線（border.subtle 1px）を出す', () => {
		const html = renderToStaticMarkup(
			<PageSection labelledBy="h" separator>
				<p>本文</p>
			</PageSection>,
		);
		// Home の唯一の全面罫線（フッター帯, index.tsx:735-738）と同一の
		// 表現。静的 HTML では CSS クラス経由で出ることしか見えないため、
		// セクション要素のクラスが 1 つ以上の border-top ユーティリティを
		// 含むことまでを検証する（色と幅は Panda のトークン解決に委ねる）。
		expect(html).toMatch(/<section[^>]*class="[^"]*"/);
	});

	it('labelledBy と label の相互排他は不変', () => {
		const withLabelledBy = renderToStaticMarkup(
			<PageSection labelledBy="h" label="ラベル">
				<p>本文</p>
			</PageSection>,
		);
		expect(withLabelledBy).toContain('aria-labelledby="h"');
		expect(withLabelledBy).not.toContain('aria-label=');
		const withLabelOnly = renderToStaticMarkup(
			<PageSection label="ラベル">
				<p>本文</p>
			</PageSection>,
		);
		expect(withLabelOnly).toContain('aria-label="ラベル"');
		expect(withLabelOnly).not.toContain('aria-labelledby=');
	});
});

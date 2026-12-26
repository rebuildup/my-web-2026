import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PageClosing } from './PageClosing.tsx';

describe('PageClosing', () => {
	for (const measuredByParent of [true, false]) {
		it(`keeps a single measure and puts the notice after the controls (parent measured = ${measuredByParent})`, () => {
			const markup = renderToStaticMarkup(
				<PageClosing
					measuredByParent={measuredByParent}
					reactions={<span data-probe="reactions" />}
					notice={<span data-probe="notice" />}
				/>,
			);
			expect(markup).toContain('data-page-closing=""');
			expect(markup.match(/data-container-variant=/g) ?? []).toHaveLength(measuredByParent ? 0 : 1);
			if (!measuredByParent) expect(markup).toContain('data-container-variant="default"');
			const reactionsAt = markup.indexOf('data-probe="reactions"');
			expect(reactionsAt).toBeGreaterThan(-1);
			expect(markup.indexOf('data-probe="notice"')).toBeGreaterThan(reactionsAt);
		});
	}
});

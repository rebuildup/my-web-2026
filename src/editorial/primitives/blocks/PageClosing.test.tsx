import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PageClosing } from './PageClosing.tsx';

describe('PageClosing', () => {
	for (const measuredByParent of [true, false]) {
		it(`keeps a single measure for the controls (parent measured = ${measuredByParent})`, () => {
			const markup = renderToStaticMarkup(
				<PageClosing
					measuredByParent={measuredByParent}
					reactions={<span data-probe="reactions" />}
				/>,
			);
			expect(markup).toContain('data-page-closing=""');
			expect(markup.match(/data-container-variant=/g) ?? []).toHaveLength(measuredByParent ? 0 : 1);
			if (!measuredByParent) expect(markup).toContain('data-container-variant="default"');
			expect(markup).toContain('data-probe="reactions"');
			expect(markup).not.toContain('data-privacy-notice');
		});
	}
});

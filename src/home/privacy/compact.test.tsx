/// <reference path="../../../node_modules/@cloudflare/vitest-plugin/types/cloudflare-test.d.ts" />
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { REACTION_STORAGE } from '../../privacy/compact-notice.ts';
import { ReactionStorageConfirmation } from './compact.tsx';

describe('ReactionStorageConfirmation', () => {
	it('names the selected glyph and links to the storage details', () => {
		const html = renderToStaticMarkup(
			<ReactionStorageConfirmation glyph="🎉" onConfirm={() => {}} onCancel={() => {}} />,
		);
		expect(html).toContain('<dialog');
		expect(html).toContain('aria-labelledby=');
		expect(html).toContain('aria-describedby=');
		expect(html).toContain(REACTION_STORAGE.message);
		expect(html).toContain(`href="${REACTION_STORAGE.href}"`);
		expect(html).toContain('🎉');
		expect(html).toContain('aria-label="🎉 を追加する"');
		expect(html).toContain('追加する');
		expect(html).toContain('やめる');
		expect(html).not.toContain('同意するまで行いません');
	});
});

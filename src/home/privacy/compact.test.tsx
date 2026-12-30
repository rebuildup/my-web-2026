/// <reference path="../../../node_modules/@cloudflare/vitest-plugin/types/cloudflare-test.d.ts" />
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PUBLIC_COMPACT_DATA_NOTICE } from '../../privacy/compact-notice.ts';
import { PrivacyNoticeCompact } from './compact.tsx';

/**
 * The compact pointer the non-home reaction surfaces render
 * (Issue #370). `renderToStaticMarkup` is the same call the SSR
 * document is built from, so what is asserted here is the markup a
 * browser receives.
 */
function renderCompact() {
	return renderToStaticMarkup(<PrivacyNoticeCompact />);
}

describe('PrivacyNoticeCompact', () => {
	it('links once to the bilingual notice without duplicating it', () => {
		const html = renderCompact();
		expect(html).toContain(PUBLIC_COMPACT_DATA_NOTICE.statement);
		expect(html).toContain(PUBLIC_COMPACT_DATA_NOTICE.linkLabel);
		expect(html.match(/href="\/privacy#data-notice"/g)).toHaveLength(1);
		expect(html).not.toContain('<details');
		expect(html).not.toContain('English');
	});

	it('makes no claim the registry refuses', () => {
		// The sentence is projected verbatim from
		// `src/privacy/compact-notice.ts`; the registry contract test
		// (`findUnsupportedClaims`) is what fails when the wording
		// drifts ahead of the code. This assertion pins that the
		// component adds no wording of its own.
		const html = renderCompact();
		expect(html).not.toContain('匿名');
		expect(html).not.toContain('<script');
	});

	it('keeps the consent/notice meaning the compact surface owes (Issue #1593)', () => {
		// The compact line is the only on-page disclosure a visitor of
		// `/about` or `/portfolio` gets before acting, so it must still
		// say, in one place: the reaction is recorded, an identifier
		// cookie is used, and analytics does not run until consent.
		const html = renderCompact();
		expect(html).toContain('リアクションの記録には識別用の Cookie を使います');
		expect(html).not.toContain('mw_actor_id');
		expect(html).not.toContain('`');
		expect(html).toContain('同意するまで行いません');
	});

	it('keeps the notice shorter than the detailed disclosure', () => {
		expect(PUBLIC_COMPACT_DATA_NOTICE.statement.length).toBeLessThanOrEqual(50);
	});

	it('delegates the storage detail to the linked notice (Issue #1593)', () => {
		// What is stored where and for how long belongs to the
		// 「データと保持期間」 registry, not to this line: restating the
		// D1 row here created a second prose source that could drift.
		// The link — not a local restatement — is the delegation.
		const html = renderCompact();
		expect(html).not.toContain('データベース');
		expect(html).not.toContain('保存される項目');
		expect(html).not.toContain('What is stored');
		expect(html).not.toContain('31536000');
		expect(html).toContain('href="/privacy#data-notice"');
	});
});

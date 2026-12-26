/// <reference path="../../../node_modules/@cloudflare/vitest-plugin/types/cloudflare-test.d.ts" />
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PUBLIC_COMPACT_DATA_NOTICE } from '../../privacy/data-lifecycle.ts';
import { PrivacyNoticeCompact } from './compact.tsx';

/**
 * The compact pointer the non-home reaction surfaces render
 * (Issue #370). `renderToStaticMarkup` is the same call the SSR
 * document is built from, so what is asserted here is the markup a
 * browser receives.
 */
function renderCompact() {
	return renderToStaticMarkup(<PrivacyNoticeCompact {...PUBLIC_COMPACT_DATA_NOTICE} />);
}

describe('PrivacyNoticeCompact', () => {
	it('renders the projected statement and the link to the full notice', () => {
		const html = renderCompact();
		expect(html).toContain(PUBLIC_COMPACT_DATA_NOTICE.statement.ja);
		expect(html).toContain(PUBLIC_COMPACT_DATA_NOTICE.statement.en);
		expect(html).toContain(PUBLIC_COMPACT_DATA_NOTICE.linkLabel.ja);
		expect(html).toContain(PUBLIC_COMPACT_DATA_NOTICE.linkLabel.en);
		expect(html).toContain('href="/privacy#data-notice"');
	});

	it('keeps the Japanese notice visible and the translation in a labelled disclosure', () => {
		const html = renderCompact();
		expect(html).not.toContain('lang="ja"');
		const [visible, translation] = html.split('<details lang="en"');
		expect(visible).toContain(PUBLIC_COMPACT_DATA_NOTICE.statement.ja);
		expect(visible).toContain('href="/privacy#data-notice"');
		expect(visible).not.toContain(PUBLIC_COMPACT_DATA_NOTICE.statement.en);
		expect(translation).toMatch(/^[^>]*>\s*<summary[^>]*>English<\/summary>/);
		expect(translation).not.toMatch(/^[^>]*\bopen\b/);
		expect(translation).toContain(PUBLIC_COMPACT_DATA_NOTICE.statement.en);
		expect(translation).toContain('href="/privacy#data-notice"');
	});

	it('makes no claim the registry refuses', () => {
		// The sentence is projected verbatim from
		// `src/privacy/data-lifecycle.ts`; the contract test there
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
		// say, in one place: the reaction is recorded, the identifier
		// cookie is issued, and analytics does not run until consent.
		const html = renderCompact();
		expect(html).toContain('初めてリアクションを追加するとき、記録前に識別用の Cookie');
		expect(html).toContain('Before recording your first reaction');
		expect(html).toContain('mw_actor_id');
		expect(html).not.toContain('`');
		expect(html).toContain('識別子は反応と一緒に保存します');
		expect(html).toContain('identifier is stored with your reaction');
		expect(html).toContain('同意するまで行われません');
		expect(html).toContain('does not run until consent');
	});

	it('stays compact — the size cap is the round-5 audit bar (Issue #1593)', () => {
		// The round-3 → round-5 audits kept rejecting the end-of-page
		// block because the bilingual prose grew back. Pin the size the
		// audit accepted: the whole JA statement fits in ~4 SP lines.
		expect(PUBLIC_COMPACT_DATA_NOTICE.statement.ja.length).toBeLessThan(90);
		expect(PUBLIC_COMPACT_DATA_NOTICE.statement.en.length).toBeLessThan(180);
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

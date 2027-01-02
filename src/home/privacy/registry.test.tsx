/// <reference path="../../../node_modules/@cloudflare/vitest-plugin/types/cloudflare-test.d.ts" />
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { DataLifecycleEntry } from '../../privacy/data-lifecycle.ts';
import {
	DATA_LIFECYCLE_ENTRIES,
	PUBLIC_DELETION_REQUEST_CHANNEL,
	findUnsupportedClaims,
	getPublishedPublicDataLifecycle,
	toPublicDataLifecycleEntry,
} from '../../privacy/data-lifecycle.ts';
import { BilingualPassage, inlineCode } from './inline-code.tsx';
import type { PrivacyNoticeData } from './load.ts';
import { PrivacyRegistry } from './registry.tsx';

/**
 * The rendered markup with its `<code>` spans unwrapped, and the same text
 * without the authoring backticks `inline-code.tsx` consumes. The registry's
 * sentences mark identifiers with backticks in the SOURCE; the display layer
 * turns them into `<code>`, so a raw `toContain(entry.label.ja)` would compare
 * against markup the reader never sees (Issue #1559).
 */
const plain = (html: string) => html.replace(/<code[^>]*>/g, '').replace(/<\/code>/g, '');
const bare = (text: string) => text.replace(/`/g, '');

/**
 * The /privacy registry composition (Issue #1559).
 *
 * The same published-wording contract the footer notice's suite
 * (`notice.test.tsx`) pins, re-asserted over the page composition:
 * `renderToStaticMarkup` is the shipped rendering path, so what is
 * asserted here is the markup a browser receives. The served document
 * itself (`tests/contract/privacy/data-lifecycle.test.ts`) is the
 * other half of the same contract.
 */
const NOTICE_DATA: PrivacyNoticeData = {
	entries: getPublishedPublicDataLifecycle(),
	deletionRequestChannel: PUBLIC_DELETION_REQUEST_CHANNEL,
};

function renderRegistry(data: PrivacyNoticeData = NOTICE_DATA): string {
	return renderToStaticMarkup(<PrivacyRegistry {...data} />);
}

/**
 * A `pending` entry — the state the shipped registry happens not to
 * contain. The component renders what it is given (the fail-closed
 * filter lives at the boundary); the fixture proves the composition
 * adds no filtering of its own that could silently swallow a future
 * approved entry.
 */
const PENDING_ENTRY: DataLifecycleEntry = {
	id: 'pending-entry',
	label: { ja: '保留中のエントリ', en: 'Pending entry' },
	stores: { ja: '保留中の保存項目', en: 'Pending stores' },
	retention: {
		kind: 'not-applicable',
		statement: { ja: '保留中の保持期間', en: 'Pending retention' },
	},
	deletion: {
		channel: 'not-applicable',
		statement: { ja: '保留中の削除', en: 'Pending deletion' },
	},
	transfer: {
		target: 'none',
		statement: { ja: '保留中の外部送信', en: 'Pending transfer' },
		senders: [],
	},
	visibility: { ja: '保留中の公開範囲', en: 'Pending visibility' },
	evidence: ['src/privacy/data-lifecycle.ts'],
	publication: { status: 'pending', note: { ja: '保留中の備考', en: 'Pending note' } },
};

describe('privacy identifiers', () => {
	it('marks identifiers in both languages', () => {
		const html = renderToStaticMarkup(
			<BilingualPassage ja="保存 `mw_actor_id`" en="Store `mw_actor_id`" />,
		);
		expect(html.match(/<code\b[^>]*>mw_actor_id<\/code>/g)).toHaveLength(2);
		expect(html).toContain('lang="en"');
	});

	it('preserves the whole sentence when a delimiter is unmatched', () => {
		const text = 'Keep `one` and `two';
		expect(inlineCode(text)).toBe(text);
	});
});

describe('PrivacyRegistry', () => {
	it('renders every published entry, keyed by its registry id', () => {
		const html = renderRegistry();
		for (const entry of NOTICE_DATA.entries) {
			expect(html).toContain(`data-lifecycle-id="${entry.id}"`);
			expect(html).toContain(`id="lifecycle-${entry.id}"`);
			expect(plain(html)).toContain(bare(entry.label.ja));
			expect(plain(html)).toContain(bare(entry.label.en));
		}
		expect(plain(html)).toContain(bare(PUBLIC_DELETION_REQUEST_CHANNEL.statement.ja));
	});

	it('keeps internal identifiers in the item body rather than its summary', () => {
		for (const [id, title] of [
			['actor-cookie', '訪問者識別 Cookie'],
			['visit-trail', 'サイト内案内の訪問先一覧'],
			['management-shared-data', '開発活動共有データ'],
			['portfolio-video-embed', '作品ページの YouTube 動画'],
		] as const) {
			const entry = DATA_LIFECYCLE_ENTRIES.find((item) => item.id === id);
			if (!entry) throw new Error(`Missing lifecycle entry: ${id}`);
			const html = renderRegistry({
				entries: [toPublicDataLifecycleEntry(entry)],
				deletionRequestChannel: NOTICE_DATA.deletionRequestChannel,
			});
			const item = html.split(`data-lifecycle-id="${id}"`)[1];
			const summary = item.split('</summary>')[0];
			const body = item.split('</summary>')[1].split('<dl')[0];
			expect(summary).toContain(title);
			expect(summary).not.toContain('<code');
			expect(plain(body)).toContain(bare(entry.label.ja));
		}
	});

	it('separates the English deletion statement into a closed disclosure', () => {
		const html = plain(renderRegistry());
		const section = html
			.split('aria-labelledby="privacy-deletion-title"')[1]
			.split('</section>')[0];
		const [japanese, english] = section.split('<details lang="en">');
		expect(japanese).toContain(bare(PUBLIC_DELETION_REQUEST_CHANNEL.statement.ja));
		expect(japanese).not.toContain(bare(PUBLIC_DELETION_REQUEST_CHANNEL.statement.en));
		expect(english).toContain('<summary>English</summary>');
		expect(english).toContain(bare(PUBLIC_DELETION_REQUEST_CHANNEL.statement.en));
	});

	it('renders every published sentence, in both locales', () => {
		const html = renderRegistry();
		const text = plain(html);
		for (const entry of NOTICE_DATA.entries) {
			for (const sentence of [
				entry.stores,
				entry.retention.statement,
				entry.deletion.statement,
				entry.transfer.statement,
				entry.visibility,
			]) {
				expect(text).toContain(bare(sentence.ja));
				expect(text).toContain(bare(sentence.en));
			}
		}
		// The display layer consumes every authoring backtick: a marker that
		// survived would print as a literal grave accent on the page.
		expect(text).not.toContain('`');
		// The five questions the registry answers, per store: the same
		// labels the footer notice prints.
		for (const label of ['保存項目:', '保持期間:', '削除:', '外部送信:', '公開範囲:']) {
			expect(html).toContain(label);
		}
		expect(html).toContain('1 年');
		expect(html).toContain('60 分');
	});

	it('shows who sends what, so the scope is visible to the reader', () => {
		const html = renderRegistry();
		expect(html).toContain('送信者:');
		expect(html).toContain('このプラットフォームのコード');
		expect(html).toContain('GA4 自身の自動収集');
		for (const entry of NOTICE_DATA.entries) {
			for (const sender of entry.transfer.senders) {
				expect(plain(html)).toContain(bare(sender.label.ja));
				expect(plain(html)).toContain(bare(sender.statement.ja));
			}
		}
	});

	it('puts the visitor’s own stores ahead of operator and former records', () => {
		// The first group answers what a visitor can inspect or act on
		// today; operator credentials and the former home page's browser
		// records are a different reader's question and sit one group
		// down (supervisor review, PR #1821).
		const html = renderRegistry();
		const visitorSection = html.indexOf('aria-label="訪問者のデータ"');
		const operatorSection = html.indexOf('aria-label="運営者と以前の保存記録"');
		const actorIndex = html.indexOf('data-lifecycle-id="actor-cookie"');
		const reactionsIndex = html.indexOf('data-lifecycle-id="reaction-rows"');
		const adminIndex = html.indexOf('data-lifecycle-id="admin-auth"');
		const trailIndex = html.indexOf('data-lifecycle-id="visit-trail"');
		expect(visitorSection).toBeGreaterThanOrEqual(0);
		expect(operatorSection).toBeGreaterThan(visitorSection);
		expect(visitorSection).toBeLessThan(actorIndex);
		expect(actorIndex).toBeLessThan(reactionsIndex);
		expect(reactionsIndex).toBeLessThan(operatorSection);
		expect(operatorSection).toBeLessThan(adminIndex);
		expect(adminIndex).toBeLessThan(trailIndex);
	});

	it('makes no claim the registry refuses', () => {
		expect(findUnsupportedClaims(renderRegistry())).toEqual([]);
	});

	it('keeps operator provenance out of the markup (Issue #1009)', () => {
		// The projection carries rendered fields only; nothing beyond
		// it — no `evidence`, no `publication` note — may reach the
		// markup.
		const html = renderRegistry();
		for (const entry of NOTICE_DATA.entries) {
			expect(Object.keys(entry).sort()).toEqual(
				['deletion', 'id', 'label', 'retention', 'stores', 'transfer', 'visibility'].sort(),
			);
		}
		// A publication.note sentence from the registry source: provenance
		// prose, never published.
		expect(html).not.toContain('Cookie の実際の属性と保存先はコードから確認できるため公開する');
	});

	it('renders exactly the entries it is given', () => {
		const projected = toPublicDataLifecycleEntry(PENDING_ENTRY);
		const html = renderRegistry({
			entries: [...NOTICE_DATA.entries, projected],
			deletionRequestChannel: NOTICE_DATA.deletionRequestChannel,
		});
		expect(html).toContain('data-lifecycle-id="pending-entry"');
		expect(html).toContain('actor-cookie');
	});

	it('tags every English passage and no Japanese one', () => {
		const html = renderRegistry();
		expect(html).not.toContain('lang="ja"');
		expect(html.match(/<details lang="en" data-lifecycle-language="en">/g)).toHaveLength(
			NOTICE_DATA.entries.length,
		);
		expect(html.match(/<details lang="en">/g)).toHaveLength(1);
		expect(html).not.toContain('<span lang="en">');
	});

	it('is a native disclosure: no script and no custom control', () => {
		// `<details>`/`<summary>` is the whole interaction — the anchor
		// the compact pointers on the other reaction surfaces link to.
		// The overview section precedes the disclosure, so the details
		// element is matched, not positionally asserted.
		const html = renderRegistry();
		expect(html).not.toMatch(/<details[^>]*\sopen(?:=|\s|>)/);
		expect(html).toContain('id="data-notice"');
		expect(html).toContain('<summary');
		expect(html).not.toContain('<script');
		expect(html).not.toContain('aria-expanded');
	});

	it('does not duplicate the entries in an index', () => {
		const html = renderRegistry();
		for (const entry of NOTICE_DATA.entries) {
			expect(html.match(new RegExp(`href="#lifecycle-${entry.id}"`, 'g')) ?? []).toHaveLength(
				entry.id === 'reaction-rows' ? 1 : 0,
			);
		}
	});

	it('composes the body as per-item disclosures at the reading measure (round 4)', () => {
		const html = renderRegistry();
		const disclosures = html.match(/<details[^>]*data-lifecycle-id=/g) ?? [];
		const english = html.match(/<details[^>]*data-lifecycle-language="en"/g) ?? [];
		expect(disclosures).toHaveLength(NOTICE_DATA.entries.length);
		expect(english).toHaveLength(NOTICE_DATA.entries.length);
		for (const entry of NOTICE_DATA.entries) {
			const itemStart = html.indexOf(`id="lifecycle-${entry.id}"`);
			const fieldsStart = html.indexOf('保存項目:', itemStart);
			expect(itemStart).toBeGreaterThan(-1);
			expect(fieldsStart).toBeGreaterThan(itemStart);
			// The per-item body keeps the five-question grid inside the
			// entry's own disclosure — the fields are never shared with a
			// half-width column outside it.
			const fieldsEnd = html.indexOf('公開範囲:', fieldsStart);
			const nextItem = html.indexOf('data-lifecycle-id', fieldsStart);
			expect(fieldsEnd).toBeGreaterThan(-1);
			expect(fieldsEnd < nextItem || nextItem === -1).toBe(true);
		}
	});
});

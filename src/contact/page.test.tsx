/// <reference path="../../node_modules/@cloudflare/vitest-plugin/types/cloudflare-test.d.ts" />
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ABOUT_LINKS } from '../about/profile/links.ts';
import { type PublicContactChannel, resolveContactProfiles } from './labels.ts';
import { ContactPage } from './page.tsx';
import { getPublishedChannels } from './public.ts';

function getPublishedPublicChannels() {
	return resolveContactProfiles(getPublishedChannels(), ABOUT_LINKS);
}

// A generic https URL and a nonempty purpose allowed an unrelated user.
describe('published contact purposes (#1739)', () => {
	it('includes only the two owner profiles, associated with the right work', () => {
		expect(
			getPublishedPublicChannels().map(({ id, handle, purpose, url }) => [
				id,
				handle,
				purpose,
				url,
			]),
		).toEqual([
			['x-tech', '@361do_sleep', 'technical', 'https://x.com/361do_sleep'],
			['x-design', '@361do_design', 'design', 'https://x.com/361do_design'],
		]);
	});
	it('does not describe a profile visit as a private inbox, an open commission or a hiring route', () => {
		const html = renderToStaticMarkup(<ContactPage channels={getPublishedPublicChannels()} />);
		expect(html).toContain('受付を休止');
		expect(html).toContain('公開の返信');
		expect(html).toContain('個人情報');
		expect(html).not.toMatch(
			/採用|x\.com\/samuido|linkedin\.com|いずれも本人|その他の連絡|DMで|見積もり/,
		);
	});
});

/**
 * The states a visitor can receive from `/contact` (Issues #832, #832,
 * #1558).
 *
 * `renderToStaticMarkup` is the shipped rendering path, so what is
 * asserted here is the markup a browser receives. The deployment is
 * observed by `tests/browser/pages/contact.spec.ts`; this file pins the
 * two copy contracts that spec cannot see:
 *
 *   1. The page never prints internal bookkeeping — no repository path,
 *      no schema field name, no issue reference, no audit vocabulary.
 *      (Issue #837's public-copy gate covers the same ground by rule;
 *      this asserts it for the rendered `/contact` markup.)
 *   2. The page carries none of the model Issue #1558 retired: no
 *      「verified」 / 「要再検証」 label, no relative day count, no audit
 *      notice, no internal channel count.
 */

const CHANNEL: PublicContactChannel = {
	id: 'x-tech',
	handle: '@example',
	purpose: 'technical',
	url: 'https://x.com/example',
};

/** Internal identifiers that must never reach a visitor. */
const INTERNAL_FRAGMENTS = ['src/contact', 'channels.json', 'verified_at', 'active: true'];

/** The verification-ledger vocabulary Issue #1558 removed. */
const RETIRED_VOCABULARY = ['verified', '検証', '要再検証', '再検証', 're-verified'];

/** A day count such as 「45 日前」 must not appear anywhere. */
const DAY_COUNT = /\d+\s*日前/;

describe('/contact page composition', () => {
	const html = renderToStaticMarkup(<ContactPage channels={[CHANNEL]} />);

	it('renders one h1 naming the page', () => {
		expect(html.match(/<h1/g) ?? []).toHaveLength(1);
		expect(html).toMatch(/<h1\b[^>]*>お問い合わせ<\/h1>/);
	});

	it('states the public boundary before choosing a profile and keeps browsing separate from commissions', () => {
		expect(html).toContain('非公開の相談窓口は掲載していません');
		expect(html.indexOf('公開の返信')).toBeLessThan(html.indexOf('data-channel-id'));
		const start = html.indexOf('制作依頼');
		expect(start).toBeGreaterThan(html.indexOf('href="/links"'));
		expect(html.slice(start)).toContain('受付を休止');
		expect(html.slice(start)).toContain('href="/commission"');
		expect(html.slice(start)).not.toMatch(/https:\/\/x\.com|href="\/links"/);
	});

	it('renders each published channel as a whole-tile external link', () => {
		expect(html).toContain('data-testid="contact-channels"');
		expect(html).toContain('data-channel-id="x-tech"');
		// The anchor wraps the tile content — service, handle and purpose
		// are INSIDE the link, so the accessible name is the visible text
		// (SC 2.5.3).
		const link = html.match(/<a[^>]*data-testid="contact-channel-link"[^>]*>.*?<\/a>/s)?.[0] ?? '';
		expect(link).toContain('<svg');
		expect(link).toContain('@example');
		expect(link).toContain('開発・技術');
		expect(link).toContain('href="https://x.com/example"');
		expect(link).toContain('rel="noopener noreferrer"');
		expect(link).toContain('target="_blank"');
	});

	it('names the purpose of every route', () => {
		expect(html).toContain('開発・技術');
	});

	it('does not print a repository path or a schema field name', () => {
		for (const fragment of INTERNAL_FRAGMENTS) {
			expect(html, `page leaked ${fragment}`).not.toContain(fragment);
		}
	});

	it('carries none of the retired verification vocabulary', () => {
		for (const fragment of RETIRED_VOCABULARY) {
			expect(html, `page still prints ${fragment}`).not.toContain(fragment);
		}
		expect(html).not.toMatch(DAY_COUNT);
	});

	it('offers the two neighbouring routes as links, without repeating them', () => {
		expect(html).toContain('href="/links"');
		expect(html).toContain('href="/commission"');
		// No price, no form: the page routes a conversation, it does not
		// run one.
		expect(html).not.toMatch(/<form/);
		expect(html).not.toMatch(/¥|円|price/i);
	});
});

describe('/contact empty state', () => {
	const html = renderToStaticMarkup(<ContactPage channels={[]} />);

	it('renders the empty marker and no tile', () => {
		expect(html).toContain('data-testid="contact-empty"');
		expect(html).not.toContain('data-channel-id');
		expect(html).not.toMatch(/X プロフィール|公開の返信|x\.com/);
	});

	it('still names the route that always exists', () => {
		expect(html).toContain('href="/links"');
	});

	it('reports no count and no internal state', () => {
		// The old empty state distinguished "0 channels" from "channels
		// exist but none are confirmable". That distinction was internal.
		expect(html).not.toContain('data-empty-reason');
		for (const fragment of [...INTERNAL_FRAGMENTS, ...RETIRED_VOCABULARY]) {
			expect(html, `empty state leaked ${fragment}`).not.toContain(fragment);
		}
	});
});

describe('the shipped channel file', () => {
	const channels = getPublishedPublicChannels();

	it('publishes at least one route', () => {
		expect(channels.length).toBeGreaterThan(0);
	});

	it('publishes no repository as a personal contact route', () => {
		for (const channel of channels) {
			expect(new URL(channel.url).hostname).toBe('x.com');
		}
	});

	it('sends every route off-origin over https', () => {
		for (const channel of channels) {
			expect(channel.url, channel.id).toMatch(/^https:\/\//);
		}
	});

	it('states a handle and a purpose for every route', () => {
		for (const channel of channels) {
			expect(channel.handle.length, channel.id).toBeGreaterThan(0);
			expect(channel.purpose.length, channel.id).toBeGreaterThan(0);
		}
	});
});

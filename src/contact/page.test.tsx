/// <reference path="../../node_modules/@cloudflare/vitest-plugin/types/cloudflare-test.d.ts" />
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ContactPage } from './page.tsx';
import { getPublishedPublicChannels } from './public.ts';
import type { PublicContactChannel } from './public.ts';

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
	id: 'example',
	label: 'X (Example)',
	service: 'x',
	handle: '@example',
	purpose: 'technical',
	url: 'https://example.com/',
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
		expect(html).toContain('連絡');
	});

	it('renders each published channel as a whole-tile external link', () => {
		expect(html).toContain('data-testid="contact-channels"');
		expect(html).toContain('data-channel-id="example"');
		// The anchor wraps the tile content — service, handle and purpose
		// are INSIDE the link, so the accessible name is the visible text
		// (SC 2.5.3).
		const link = html.match(/<a[^>]*data-testid="contact-channel-link"[^>]*>.*?<\/a>/s)?.[0] ?? '';
		expect(link).toContain('X (Example)');
		expect(link).toContain('@example');
		expect(link).toContain('技術的な話題・不具合の報告');
		expect(link).toContain('href="https://example.com/"');
		expect(link).toContain('rel="noopener noreferrer"');
		expect(link).toContain('target="_blank"');
	});

	it('names the purpose of every route', () => {
		expect(html).toContain('技術的な話題・不具合の報告');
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
			expect(channel.service, `${channel.id} is a repository, not a contact route`).not.toBe(
				'github',
			);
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

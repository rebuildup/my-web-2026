/// <reference path="../../../node_modules/@cloudflare/vitest-plugin/types/cloudflare-test.d.ts" />
import { SELF } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { evaluateEmbedPrivacy, toPrivacySubject } from '../../../src/tools/embed/privacy.ts';
import type { ManifestTool } from '../../../src/tools/registry.ts';
import { listAllTools, resolveToolEntryHtml } from '../../../src/tools/registry.ts';

/**
 * Third-party contact contract on real Worker documents (Issue #498;
 * the click_to_load gate was removed by owner decision, PR #914).
 *
 * The unit suite pins the policy over object literals; this suite
 * proves the property on the documents a visitor actually receives,
 * through the local workerd pool and the real SSR pipeline:
 *
 *   1. **Non-empty guarantee.** Every released Tool route returns
 *      200 and a document whose HOST markup references NO declared
 *      third-party origin through a request-bearing attribute. (The
 *      frame mounts directly and is same-origin for every shipped
 *      Tool; the requests the framed artefact itself makes are the
 *      ones the manifest declaration publishes.)
 *   2. **The frame is real.** Every released Tool ships exactly one
 *      `<iframe>`, pointing at the entry HTML the registry resolved.
 *   3. **Non-vacuity.** The detector has to fire on something: a
 *      synthetic document carrying a `<link rel=preconnect>` to a
 *      declared origin is caught, so a green row above is evidence
 *      rather than an empty matcher.
 *
 * No production origin is contacted: every request goes to `SELF` in
 * the local pool.
 */

/** The canonical production origin (ADR-0014), as the pool serves it. */
const HOST_ORIGIN = 'https://rebuildup.dev';

// Contact has intentional external destinations, but no third-party subresources.
const CONTROL_PATH = '/contact';

function embeddableTools(): ManifestTool[] {
	const tools = listAllTools().filter((tool) => tool.delivery.kind !== 'host_disabled');
	expect(tools.map(({ slug }) => slug)).toEqual(['text-counter']);
	return tools;
}

async function htmlOf(path: string): Promise<{ status: number; html: string }> {
	const res = await SELF.fetch(`https://rebuildup.dev${path}`, { redirect: 'manual' });
	return { status: res.status, html: await res.text() };
}

/**
 * Inspect SSR attributes, not text or the hydration script. A navigation
 * destination is never a host request allowlist. This covers the markup
 * shipped here; runtime and frame traffic need browser observations.
 */
async function thirdParties(html: string) {
	const links: string[] = [];
	const requests: string[] = [];
	function record(raw: string | null, bucket = requests) {
		if (!raw) return;
		const url = new URL(raw, HOST_ORIGIN);
		if (/^https?:$/.test(url.protocol) && url.origin !== HOST_ORIGIN) bucket.push(url.href);
	}
	const reader = new HTMLRewriter().on('*', {
		element(el) {
			const tag = el.tagName.toLowerCase();
			record(el.getAttribute('href'), tag === 'a' || tag === 'area' ? links : requests);
			for (const attr of ['src', 'poster', 'xlink:href']) record(el.getAttribute(attr));
			if (tag === 'object') record(el.getAttribute('data'));
			for (const ping of el.getAttribute('ping')?.split(/\s+/) ?? []) record(ping);
			for (const name of ['srcset', 'imagesrcset']) {
				for (const candidate of el.getAttribute(name)?.split(',') ?? []) {
					record(candidate.trim().split(/\s+/)[0] ?? null);
				}
			}
		},
	});
	await reader
		.transform(new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } }))
		.text();
	return { links, requests };
}

describe('embed privacy — the documents visitors receive (Issue #498)', () => {
	it('does not let a contact link authorise a request to the same URL', async () => {
		const target = 'https://x.com/361do_sleep';
		const doc = `<a href="${target}">Contact</a><script src='${target}'></script>
			<link rel=preconnect href=//use.typekit.net>
			<img srcset="/image.png 1x, //cdn.example.org/two.png 2x">
			<video poster="https://cdn.example.org/poster.jpg"></video>
			<a href="/about" ping="//stats.example.org/event">About</a>`;
		const { links, requests } = await thirdParties(doc);
		expect(links).toEqual([target]);
		expect(requests).toEqual([
			target,
			'https://use.typekit.net/',
			'https://cdn.example.org/two.png',
			'https://cdn.example.org/poster.jpg',
			'https://stats.example.org/event',
		]);
	});

	it('separates the two contact destinations from external requests', async () => {
		const control = await htmlOf(CONTROL_PATH);
		expect(control.status).toBe(200);
		const { links, requests } = await thirdParties(control.html);
		expect(links.sort()).toEqual(['https://x.com/361do_design', 'https://x.com/361do_sleep']);
		expect(requests).toEqual([]);
	});

	it('has no third-party requests in any tool host document', async () => {
		for (const tool of embeddableTools()) {
			const { status, html } = await htmlOf(`/tools/${tool.slug}`);
			expect(status).toBe(200);
			const { requests, links } = await thirdParties(html);
			expect(requests, `${tool.slug} adds a third-party request in its host markup`).toEqual([]);
			expect(links, `${tool.slug} links outside its full-screen frame`).toEqual([]);
		}
	});

	it('never requests an origin the embed declared', async () => {
		// What this Issue governs is the EMBED's own requests: the
		// services the Tool artefact would pull on load (Typekit,
		// Apps Script, its own Google Fonts) must not appear in the
		// host markup.
		for (const tool of embeddableTools()) {
			const { status, html } = await htmlOf(`/tools/${tool.slug}`);
			expect(status).toBe(200);
			const contacts = evaluateEmbedPrivacy(toPrivacySubject(tool.slug, tool.delivery)).contacts;
			const offending = (await thirdParties(html)).requests.filter((url) =>
				contacts.some((origin) => new URL(url).origin === new URL(origin).origin),
			);
			expect(offending, `${tool.slug} requests an embed-declared origin`).toEqual([]);
		}
	});

	it('mounts exactly one frame for every embeddable Tool', async () => {
		const tools = embeddableTools();
		expect(tools.length).toBeGreaterThan(0);
		for (const tool of tools) {
			const { status, html } = await htmlOf(`/tools/${tool.slug}`);
			expect(status).toBe(200);
			const frames = html.match(/<iframe[^>]*>/gi) ?? [];
			expect(frames, `${tool.slug} lost its frame`).toHaveLength(1);
			expect(frames[0]).toContain(`src="${resolveToolEntryHtml(tool)}"`);
		}
	});

	it('the detector is not vacuous — it catches a preconnect to a declared origin', async () => {
		// Non-empty guarantee needs a positive control: a document that
		// DOES pull a declared origin has to be reported, otherwise the
		// assertions above would pass for a matcher that never matches.
		const origin = 'https://use.typekit.net';
		const synthetic = `<html><head><link rel="preconnect" href="${origin}"></head></html>`;
		expect((await thirdParties(synthetic)).requests).toEqual([new URL(origin).href]);
	});
});

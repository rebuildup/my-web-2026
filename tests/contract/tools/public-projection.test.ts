/// <reference path="../../../node_modules/@cloudflare/vitest-plugin/types/cloudflare-test.d.ts" />
import { SELF } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { parseHeadTags } from '../../../scripts/ogp/card.mjs';
import manifest from '../../../src/tools/manifest.json';

/**
 * Public projection boundary for the Tool Registry (Issue #1005).
 *
 * `src/tools/manifest.json` is operator data: repository URLs, pinned
 * SHAs, submodule paths, build commands, `notes` provenance and
 * `delivery.privacy.basis` all name internals a visitor cannot act on.
 * The public reads go through `src/tools/public.ts` server functions,
 * which return narrow projections — but a projection is only a promise
 * until the serialized `$_TSR` payload proves it. This test fetches the
 * real Worker documents for `/tools` and every `/tools/<slug>` and
 * asserts that no manifest-internal field name or value appears in the
 * HTML a visitor (or a scraper) receives.
 *
 * Allowed keys (`entry_html`, `iframe`, `privacy`, `classification`,
 * `license`, `host_message`) are part of `PublicToolSummary` and are
 * deliberately NOT in the forbidden list.
 */
const WORKER = 'https://example.com';

/** Manifest fields that must never serialize to a visitor. */
const FORBIDDEN_KEYS = [
	'"canonical_repo"',
	'"submodule_path"',
	'"pinned_sha"',
	'"disabled_reason"',
	'"artifact_path"',
	'"notes"',
	'"build"',
	'"source"',
	'"delivery"',
	'"basis"',
] as const;

interface ManifestDelivery {
	readonly kind: string;
	readonly disabled_reason?: string;
}

interface ManifestTool {
	readonly display_name: string;
	readonly description?: string;
	readonly description_ja: string;
	readonly slug: string;
	readonly source?: {
		readonly canonical_repo?: string;
		readonly submodule_path?: string;
		readonly pinned_sha?: string;
	};
	readonly delivery: ManifestDelivery;
	readonly notes?: string;
}

const tools = manifest.tools as readonly ManifestTool[];

/** Every string value under a manifest-internal field, per Tool. */
function internalValues(tool: ManifestTool): string[] {
	const values: string[] = [];
	const source = tool.source;
	if (source) {
		for (const key of ['canonical_repo', 'submodule_path', 'pinned_sha'] as const) {
			const value = source[key];
			if (typeof value === 'string' && value.length > 0) values.push(value);
		}
	}
	if (tool.delivery.disabled_reason) values.push(tool.delivery.disabled_reason);
	if (tool.notes) values.push(tool.notes);
	return values;
}

describe('/tools public projection — manifest internals stay server-side', () => {
	it('names the directory and the actions a visitor can find there', async () => {
		const head = parseHeadTags(await (await SELF.fetch(`${WORKER}/tools`)).text());
		const title = 'ツール / Tools — rebuildup.dev';
		expect(head.filter((tag) => tag.title)).toEqual([{ title }]);
		expect(head.filter((tag) => tag.property === 'og:title').map((tag) => tag.content)).toEqual([
			title,
		]);
		const summary = head.filter((tag) => tag.name === 'description').map((tag) => tag.content);
		expect(summary).toEqual([expect.stringMatching(/文字数.*PDF.*QRコード/)]);
		expect(
			head.filter((tag) => tag.property === 'og:description').map((tag) => tag.content),
		).toEqual(summary);
	});

	it('returns a missing tool, not a pending release or an indexable destination', async () => {
		const response = await SELF.fetch(`${WORKER}/tools/not-in-the-catalogue`);
		expect(response.status).toBe(404);
		const html = await response.text();
		const head = parseHeadTags(html);
		expect(head.filter((tag) => tag.title)).toEqual([
			{ title: 'ツールが見つかりません — rebuildup.dev' },
		]);
		expect(head.some((tag) => tag.rel === 'canonical')).toBe(false);
		expect(head.some((tag) => tag.name === 'robots' && tag.content?.includes('noindex'))).toBe(
			true,
		);
		expect(html).not.toMatch(/host_disabled|coming soon|upstream repo/i);
		expect(html).toMatch(
			/<main\b[^>]*>[\s\S]*?<h1\b[^>]*>ツールが見つかりません<\/h1>[\s\S]*?<a\b[^>]*href="\/tools"[^>]*>[\s\S]*?<\/main>/,
		);
	});

	it('the /tools index serializes no manifest-internal field', async () => {
		const response = await SELF.fetch(`${WORKER}/tools`, { redirect: 'manual' });
		expect(response.status).toBe(200);
		const html = await response.text();
		for (const key of FORBIDDEN_KEYS) {
			expect(html, `index payload leaked ${key}`).not.toContain(key);
		}
		for (const tool of tools) {
			for (const value of internalValues(tool)) {
				expect(html, `index payload leaked a ${tool.slug} internal value`).not.toContain(value);
			}
		}
	});

	for (const tool of tools) {
		it(`/tools/${tool.slug} serializes no manifest-internal field`, async () => {
			const response = await SELF.fetch(`${WORKER}/tools/${tool.slug}`, {
				redirect: 'manual',
			});
			expect(response.status).toBe(200);
			const html = await response.text();
			const head = parseHeadTags(html);
			const pending = tool.delivery.kind === 'host_disabled';
			const title = pending ? `${tool.display_name}（準備中）` : tool.display_name;
			expect(head.filter((tag) => tag.title)).toEqual([{ title: `${title} — rebuildup.dev` }]);
			expect(head.filter((tag) => tag.name === 'description').map((tag) => tag.content)).toEqual([
				pending ? `準備中。${tool.description_ja}` : (tool.description ?? tool.description_ja),
			]);
			expect(head.filter((tag) => tag.rel === 'canonical').map((tag) => tag.href)).toEqual([
				`https://rebuildup.dev/tools/${tool.slug}`,
			]);
			expect(head.some((tag) => tag.name === 'robots' && tag.content?.includes('noindex'))).toBe(
				true,
			);
			if (pending) {
				expect(html).not.toMatch(/<iframe\b/);
				expect(html).toMatch(/<main\b[^>]*>[\s\S]*?<h1\b/);
			} else {
				expect(html).toMatch(/<iframe\b/);
				expect(html).not.toMatch(/<main\b|<h1\b/);
			}
			for (const key of FORBIDDEN_KEYS) {
				expect(html, `${tool.slug} payload leaked ${key}`).not.toContain(key);
			}
			for (const value of internalValues(tool)) {
				expect(html, `${tool.slug} payload leaked an internal value`).not.toContain(value);
			}
		});
	}
});

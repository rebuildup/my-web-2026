/// <reference path="../../../node_modules/@cloudflare/vitest-plugin/types/cloudflare-test.d.ts" />
import { SELF } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { parseHeadTags } from '../../../scripts/ogp/card.mjs';
import { errorStateDefinition } from '../../../src/editorial/errors';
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
const selectedTool = tools.find((tool) => tool.slug === 'text-counter');
const withheldTools = tools.filter((tool) => tool.slug !== 'text-counter');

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
		const response = await SELF.fetch(`${WORKER}/tools`);
		expect(response.status).toBe(200);
		const html = await response.text();
		const head = parseHeadTags(html);
		const title = 'ツール / Tools — rebuildup.dev';
		expect(head.filter((tag) => tag.title)).toEqual([{ title }]);
		expect(head.filter((tag) => tag.property === 'og:title').map((tag) => tag.content)).toEqual([
			title,
		]);
		const summary = head.filter((tag) => tag.name === 'description').map((tag) => tag.content);
		expect(summary).toEqual(['文字数や行数、UTF-8のバイト数を確認できます。']);
		expect(
			head.filter((tag) => tag.property === 'og:description').map((tag) => tag.content),
		).toEqual(summary);
		expect([...html.matchAll(/data-tool-slug="([^"]+)"/g)].map((match) => match[1])).toEqual([
			'text-counter',
		]);
		expect(html).toContain('href="/tools/text-counter"');
		expect(html).not.toContain('準備中');
	});

	it('returns a missing tool, not a pending release or an indexable destination', async () => {
		const response = await SELF.fetch(`${WORKER}/tools/not-in-the-catalogue`);
		expect(response.status).toBe(404);
		const html = await response.text();
		const head = parseHeadTags(html);
		expect(head.some((tag) => tag.rel === 'canonical')).toBe(false);
		expect(html).toContain('data-error-state="not_found"');
		expect(html).toContain(errorStateDefinition('not_found').headline);
		expect(html).not.toMatch(/host_disabled|coming soon|upstream repo/i);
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

	it('the selected shell frames its Tool without serializing internal fields', async () => {
		const tool = selectedTool;
		if (!tool) throw new Error('Text Counter is absent from the source manifest');
		const response = await SELF.fetch(`${WORKER}/tools/${tool.slug}`, {
			redirect: 'manual',
		});
		expect(response.status).toBe(200);
		const html = await response.text();
		const head = parseHeadTags(html);
		expect(head.filter((tag) => tag.title)).toEqual([
			{ title: `${tool.display_name} — rebuildup.dev` },
		]);
		expect(head.filter((tag) => tag.name === 'description').map((tag) => tag.content)).toEqual([
			tool.description ?? tool.description_ja,
		]);
		expect(head.filter((tag) => tag.rel === 'canonical').map((tag) => tag.href)).toEqual([
			`https://rebuildup.dev/tools/${tool.slug}`,
		]);
		expect(head.some((tag) => tag.name === 'robots' && tag.content?.includes('noindex'))).toBe(
			true,
		);
		expect(html).toMatch(/<iframe\b[^>]*src="\/tools\/text-counter\/app\/index\.html"/);
		expect(html).not.toMatch(/<main\b|<h1\b/);
		for (const key of FORBIDDEN_KEYS) {
			expect(html, `${tool.slug} payload leaked ${key}`).not.toContain(key);
		}
		for (const value of internalValues(tool)) {
			expect(html, `${tool.slug} payload leaked an internal value`).not.toContain(value);
		}
	});

	it('has source tools to exercise the withheld boundary', () => {
		expect(withheldTools.some((tool) => tool.slug === 'mic-level')).toBe(true);
	});

	it.each(withheldTools)('withholds the $slug shell and bundle paths', async (tool) => {
		const base = `/tools/${tool.slug}`;
		for (const path of [base, `${base}/app/index.html`, `${base}/app/assets/chunks/entry.js`]) {
			const response = await SELF.fetch(`${WORKER}${path}`, { redirect: 'manual' });
			expect(response.status, path).toBe(404);
			expect(response.headers.get('permissions-policy'), path).toContain('microphone=()');
			const html = await response.text();
			expect(html, path).not.toMatch(/<iframe\b|allow="[^"]*microphone/);
			expect(
				parseHeadTags(html).some((tag) => tag.rel === 'canonical'),
				path,
			).toBe(false);
			for (const needle of [...FORBIDDEN_KEYS, ...internalValues(tool), tool.description_ja]) {
				expect(html, `${path} leaked ${needle}`).not.toContain(needle);
			}
		}
	});
});

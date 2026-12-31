import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { mapDocuments, mapNotionPage, parseLinks } from '../_notion/mapper.mjs';
import {
	MediaIngestError,
	buildSnapshot,
	checkSnapshotShape,
	contentDigest,
	findCredentialLeak,
	parseArgs,
	readRightsInventory,
	rightsForR2Key,
	syncNotion,
} from './portfolio-notion.mjs';

const NOW = new Date('2026-10-31T12:00:00.000Z');
const FIXTURE = join(import.meta.dirname, '../fixtures/notion-portfolio/portfolio.json');
const TOKEN = 'ntn_abcdefghijklmnopqrstuvwx';

function silent() {
	return { write() {} };
}

function tempOut() {
	const dir = mkdtempSync(join(tmpdir(), 'notion-portfolio-'));
	return join(dir, 'snapshot.json');
}

function readCapture() {
	const chunks = [];
	return {
		stream: { write: (chunk) => chunks.push(String(chunk)) },
		text: () => chunks.join(''),
	};
}

function fixtureDocument() {
	return JSON.parse(readFileSync(FIXTURE, 'utf8'));
}

function basePage(overrides = {}) {
	const document = fixtureDocument();
	const page = structuredClone(document.pages[0].page);
	return { page: { ...page, ...overrides }, blocks: document.pages[0].blocks };
}

function supports(pageId) {
	return (url, init) => {
		if (url.endsWith(`/blocks/${pageId}/children?page_size=100`)) {
			return Promise.resolve(
				new Response(
					JSON.stringify({ results: fixtureDocument().pages[0].blocks, has_more: false }),
					{
						status: 200,
					},
				),
			);
		}
		if (init?.method === 'POST' && url.endsWith('/data_sources/ds-1/query')) {
			return Promise.resolve(
				new Response(
					JSON.stringify({ results: [fixtureDocument().pages[0].page], has_more: false }),
					{
						status: 200,
					},
				),
			);
		}
		if (url.endsWith('/databases/db-1')) {
			return Promise.resolve(
				new Response(
					JSON.stringify({ id: 'db-1', data_sources: [{ id: 'ds-1', name: 'Portfolio' }] }),
					{
						status: 200,
					},
				),
			);
		}
		throw new Error(`unexpected request: ${init?.method ?? 'GET'} ${url}`);
	};
}

async function runFixture(fixture = FIXTURE, extra = {}) {
	const outPath = tempOut();
	const stderr = readCapture();
	const stdout = readCapture();
	const exitCode = await syncNotion({
		fixture,
		outPath,
		now: NOW,
		stdout: stdout.stream,
		stderr: stderr.stream,
		...extra,
	});
	return { exitCode, outPath, stdout: stdout.text(), stderr: stderr.text() };
}

describe('mapDocuments', () => {
	it('maps every published page and counts the Draft one as skipped', () => {
		const { records, skipped, errors } = mapDocuments(fixtureDocument().pages);
		assert.deepEqual(errors, []);
		// The Draft fixture page is unfinished authoring: it is skipped, not
		// mapped and not a finding (Issue #889 follow-up). Publication of a
		// mapped record is still `publish.ts`'s decision.
		assert.equal(records.length, 2);
		assert.deepEqual(
			skipped.map((page) => [page.slug, page.reason]),
			[['sample-work-in-progress', 'draft']],
		);
	});

	it('keeps the author’s ordering fields as inputs', () => {
		const { records } = mapDocuments(fixtureDocument().pages);
		const pinned = records.find((record) => record.slug === 'sample-doc-site');
		assert.equal(pinned?.pinned, true);
		assert.equal(pinned?.displayOrder, 10);
	});

	it('collects refusals across pages instead of stopping at the first', () => {
		const document = fixtureDocument();
		const broken = structuredClone(document.pages[0]);
		broken.blocks = [
			{
				object: 'block',
				id: 'h-1',
				type: 'heading_2',
				heading_2: { rich_text: [{ type: 'text', text: { content: 'Motivation' } }] },
			},
			{
				object: 'block',
				id: 'callout-1',
				type: 'callout',
				callout: { rich_text: [{ type: 'text', text: { content: 'notice' } }] },
			},
		];
		const { records, errors } = mapDocuments([document.pages[0], broken]);
		assert.equal(records.length, 1);
		assert.deepEqual(
			errors.map((error) => error.code),
			['unsupported_block'],
		);
	});
});

describe('ordered body mapping (Issue #1473 v2)', () => {
	it('keeps the authored composition: free headings, quotes, rules, lists and code', () => {
		const { records } = mapDocuments(fixtureDocument().pages);
		const motion = records.find((record) => record.slug === 'sample-motion-study');
		// Headings are the author's own words — no fixed vocabulary.
		assert.deepEqual(
			motion?.body.filter((block) => block.type === 'heading'),
			[
				{ type: 'heading', level: 2, text: '動機' },
				{ type: 'heading', level: 2, text: '振り返り' },
			],
		);
		assert.ok(
			motion?.body.some(
				(block) =>
					block.type === 'paragraph' && /Compare two easing families/u.test(block.markdown),
			),
		);
		assert.ok(
			motion?.body.some(
				(block) =>
					block.type === 'paragraph' &&
					/The shorter duration read as more deliberate\./u.test(block.markdown),
			),
		);
		assert.ok(motion?.body.some((block) => block.type === 'quote'));
		assert.ok(motion?.body.some((block) => block.type === 'divider'));
	});

	it('keeps emphasis as Markdown and code/lists as their own block types', () => {
		const { records } = mapDocuments(fixtureDocument().pages);
		const doc = records.find((record) => record.slug === 'sample-doc-site');
		assert.ok(
			doc?.body.some(
				(block) =>
					block.type === 'paragraph' && /\*\*hard to keep in sync\*\*/u.test(block.markdown),
			),
		);
		assert.ok(
			doc?.body.some(
				(block) =>
					block.type === 'code' &&
					block.language === 'typescript' &&
					block.code === 'const page = parse(document);',
			),
		);
		assert.ok(
			doc?.body.some(
				(block) =>
					block.type === 'list' &&
					block.ordered === false &&
					block.items.includes('One source file per page'),
			),
		);
		assert.ok(
			doc?.body.some(
				(block) =>
					block.type === 'list' &&
					block.ordered === true &&
					block.items.includes('Read the snapshot at boot'),
			),
		);
	});

	it('accepts a level-2 heading of any text — the vocabulary is the author’s', () => {
		const page = basePage();
		page.blocks = [
			{
				object: 'block',
				id: 'h-1',
				type: 'heading_2',
				heading_2: { rich_text: [{ type: 'text', text: { content: 'Appendix' } }] },
			},
			{
				object: 'block',
				id: 'p-1',
				type: 'paragraph',
				paragraph: { rich_text: [{ type: 'text', text: { content: 'loose text' } }] },
			},
		];
		const result = mapNotionPage(page.page, page.blocks);
		assert.equal(result.ok, true, JSON.stringify(result.errors));
		assert.deepEqual(result.record.body, [
			{ type: 'heading', level: 2, text: 'Appendix' },
			{ type: 'paragraph', markdown: 'loose text' },
		]);
	});

	it('refuses a page whose body holds no content block', () => {
		const result = mapNotionPage(basePage().page, []);
		assert.equal(result.ok, false);
		assert.equal(result.errors[0]?.code, 'empty_body');
	});

	it('reads an image block into a descriptor instead of refusing the page', () => {
		const result = mapNotionPage(basePage().page, [
			{
				object: 'block',
				id: 'h-1',
				type: 'heading_2',
				heading_2: { rich_text: [{ type: 'text', text: { content: 'Motivation' } }] },
			},
			{
				object: 'block',
				id: 'p-1',
				type: 'paragraph',
				paragraph: { rich_text: [{ type: 'text', text: { content: 'Why.' } }] },
			},
			{
				object: 'block',
				id: 'img-1',
				type: 'image',
				image: {
					type: 'external',
					external: { url: 'https://example.com/a.png' },
					caption: [],
				},
			},
		]);
		assert.equal(result.ok, true, JSON.stringify(result.errors));
		assert.equal(result.media.length, 1);
		assert.equal(result.media[0].blockId, 'img-1');
		// The record itself carries nothing until the ingest has the bytes.
		assert.deepEqual(result.record.media, []);
	});
});

describe('link parsing', () => {
	it('accepts the documented line format', () => {
		const result = parseLinks(
			'repo https://github.com/example/one One\nshop https://example.com/s',
		);
		assert.equal(result.ok, true);
		assert.deepEqual(
			result.links.map((link) => [link.kind, link.label, link.displayOrder]),
			[
				['repo', 'One', 0],
				['shop', null, 1],
			],
		);
	});

	it('refuses an unknown kind and an insecure URL', () => {
		const unknown = parseLinks('wiki https://example.com');
		assert.equal(unknown.ok, false);
		assert.equal(unknown.errors[0]?.code, 'malformed_link');
		const insecure = parseLinks('repo http://example.com');
		assert.equal(insecure.ok, false);
		assert.equal(insecure.errors[0]?.code, 'insecure_link');
	});
});

describe('snapshot assembly', () => {
	it('is stable across runs and independent of page order', () => {
		const { records } = mapDocuments(fixtureDocument().pages);
		const reversed = [...records].reverse();
		assert.equal(contentDigest(records), contentDigest(reversed));
	});

	it('never marks a reason and availability inconsistently', () => {
		const snapshot = buildSnapshot({
			databaseId: 'db-1',
			records: [],
			now: NOW,
			unavailable: 'rate_limited',
		});
		assert.equal(snapshot.availability, 'unavailable');
		assert.equal(checkSnapshotShape(snapshot), null);

		const broken = { ...snapshot, unavailableReason: null };
		assert.equal(checkSnapshotShape(broken), 'unavailable without a reason');
	});
});

describe('credential containment', () => {
	it('detects the token value and token-shaped literals', () => {
		assert.equal(findCredentialLeak(`{"x":"${TOKEN}"}`, TOKEN), 'token value');
		assert.equal(findCredentialLeak(`{"x":"${TOKEN}"}`, null), 'token-like literal');
		assert.equal(findCredentialLeak('{"x":"nothing"}', null), null);
	});
});

describe('syncNotion exit codes', () => {
	it('writes the snapshot from a fixture', async () => {
		const { exitCode, outPath, stdout } = await runFixture();
		assert.equal(exitCode, 0);
		assert.match(stdout, /^synced records=2 findings=0 skipped_draft=1/u);
		const written = JSON.parse(readFileSync(outPath, 'utf8'));
		assert.equal(written.schema, 'portfolio-notion-snapshot.v2');
		assert.equal(written.availability, 'public');
		// 2 published records + 1 skipped Draft page (no entry at all).
		assert.equal(written.records.length, 2);
		assert.ok(!written.records.some((record) => record.slug === 'sample-work-in-progress'));
	});

	it('reports unchanged and does not rewrite when the digest matches', async () => {
		const outPath = tempOut();
		await syncNotion({ fixture: FIXTURE, outPath, now: NOW, stdout: silent(), stderr: silent() });
		const before = readFileSync(outPath);
		const capture = readCapture();
		const exitCode = await syncNotion({
			fixture: FIXTURE,
			outPath,
			now: new Date('2026-11-01T00:00:00.000Z'),
			stdout: capture.stream,
			stderr: silent(),
		});
		assert.equal(exitCode, 0);
		assert.match(capture.text(), /^unchanged records=2 findings=0 skipped_draft=1/u);
		assert.deepEqual(readFileSync(outPath), before);
	});

	it('writes nothing when a page cannot be mapped', async () => {
		const document = fixtureDocument();
		document.pages[0].blocks = [
			{
				object: 'block',
				id: 'callout-1',
				type: 'callout',
				callout: { rich_text: [{ type: 'text', text: { content: 'notice' } }] },
			},
		];
		const fixture = join(mkdtempSync(join(tmpdir(), 'notion-fixture-')), 'broken.json');
		writeFileSync(fixture, JSON.stringify(document));
		const outPath = tempOut();
		writeFileSync(outPath, '{"schema":"portfolio-notion-snapshot.v2","sentinel":true}');
		const before = readFileSync(outPath);

		const { exitCode, stderr } = await runFixture(fixture, { outPath });
		assert.equal(exitCode, 1);
		assert.match(stderr, /unsupported_block/u);
		assert.deepEqual(readFileSync(outPath), before);
	});
});

describe('syncNotion live mode', () => {
	it('stops before any request when the token is missing', async () => {
		const outPath = tempOut();
		const capture = readCapture();
		let called = false;
		const exitCode = await syncNotion({
			outPath,
			now: NOW,
			env: {},
			fetchImpl: () => {
				called = true;
				return Promise.resolve(new Response('{}'));
			},
			stdout: silent(),
			stderr: capture.stream,
		});
		assert.equal(exitCode, 3);
		assert.equal(called, false);
		assert.match(capture.text(), /NOTION_TOKEN/u);
		assert.equal(existsSync(outPath), false);
	});

	it('reads the database, its data source, and each page body', async () => {
		const outPath = tempOut();
		const exitCode = await syncNotion({
			outPath,
			now: NOW,
			env: { NOTION_TOKEN: TOKEN, NOTION_PORTFOLIO_DB_ID: 'db-1' },
			fetchImpl: supports(fixtureDocument().pages[0].page.id),
			stdout: silent(),
			stderr: silent(),
		});
		assert.equal(exitCode, 0);
		const written = JSON.parse(readFileSync(outPath, 'utf8'));
		assert.equal(written.source.databaseId, 'db-1');
		assert.equal(written.source.idKind, 'database');
		assert.equal(written.records.length, 1);
	});

	// The id an operator copies out of Notion is often a data source id, not
	// a database id: the data-source model gives one table two ids and only
	// the query endpoint takes the one the UI shows. Accepting both is what
	// keeps the secret they stored from being wrong for a reason that has
	// nothing to do with them.
	it('accepts a data source id when the database read misses', async () => {
		const outPath = tempOut();
		const pageId = fixtureDocument().pages[0].page.id;
		const seen = [];
		const exitCode = await syncNotion({
			outPath,
			now: NOW,
			env: { NOTION_TOKEN: TOKEN, NOTION_PORTFOLIO_DB_ID: 'ds-1' },
			fetchImpl: (url, init) => {
				seen.push(`${init?.method ?? 'GET'} ${url}`);
				if (url.endsWith('/databases/ds-1')) {
					return Promise.resolve(new Response('{}', { status: 404 }));
				}
				return supports(pageId)(url, init);
			},
			stdout: silent(),
			stderr: silent(),
		});
		assert.equal(exitCode, 0);
		const written = JSON.parse(readFileSync(outPath, 'utf8'));
		assert.equal(written.source.databaseId, 'ds-1');
		assert.equal(written.source.idKind, 'data_source');
		assert.equal(written.records.length, 1);
		assert.equal(seen[0], 'GET https://api.notion.com/v1/databases/ds-1');
	});

	it('reports a 404 when neither id resolves', async () => {
		const outPath = tempOut();
		const capture = readCapture();
		const exitCode = await syncNotion({
			outPath,
			now: NOW,
			env: { NOTION_TOKEN: TOKEN, NOTION_PORTFOLIO_DB_ID: 'nowhere' },
			fetchImpl: () => Promise.resolve(new Response('{}', { status: 404 })),
			stdout: silent(),
			stderr: capture.stream,
		});
		assert.equal(exitCode, 3);
		assert.match(capture.text(), /not found while reading the data source/u);
		assert.equal(existsSync(outPath), false);
	});

	it('refuses a database with more than one data source', async () => {
		const outPath = tempOut();
		const capture = readCapture();
		const exitCode = await syncNotion({
			outPath,
			now: NOW,
			env: { NOTION_TOKEN: TOKEN, NOTION_PORTFOLIO_DB_ID: 'db-1' },
			fetchImpl: () =>
				Promise.resolve(
					new Response(
						JSON.stringify({
							id: 'db-1',
							data_sources: [
								{ id: 'ds-1', name: 'A' },
								{ id: 'ds-2', name: 'B' },
							],
						}),
						{ status: 200 },
					),
				),
			stdout: silent(),
			stderr: capture.stream,
		});
		assert.equal(exitCode, 3);
		assert.match(capture.text(), /2 data sources/u);
		assert.equal(existsSync(outPath), false);
	});

	it('writes nothing on a rejected credential', async () => {
		const outPath = tempOut();
		const exitCode = await syncNotion({
			outPath,
			now: NOW,
			env: { NOTION_TOKEN: TOKEN, NOTION_PORTFOLIO_DB_ID: 'db-1' },
			fetchImpl: () => Promise.resolve(new Response('{}', { status: 401 })),
			stdout: silent(),
			stderr: silent(),
		});
		assert.equal(exitCode, 3);
		assert.equal(existsSync(outPath), false);
	});

	it('records unavailable and keeps the last known records on a 5xx', async () => {
		const outPath = tempOut();
		await syncNotion({ fixture: FIXTURE, outPath, now: NOW, stdout: silent(), stderr: silent() });
		const previous = JSON.parse(readFileSync(outPath, 'utf8'));

		const exitCode = await syncNotion({
			outPath,
			now: new Date('2026-11-01T00:00:00.000Z'),
			env: { NOTION_TOKEN: TOKEN, NOTION_PORTFOLIO_DB_ID: previous.source.databaseId },
			fetchImpl: () => Promise.resolve(new Response('{}', { status: 503 })),
			stdout: silent(),
			stderr: silent(),
		});
		assert.equal(exitCode, 0);
		const written = JSON.parse(readFileSync(outPath, 'utf8'));
		assert.equal(written.availability, 'unavailable');
		assert.equal(written.unavailableReason, 'source_error');
		assert.equal(written.records.length, previous.records.length);
		assert.equal(written.source.fetchedAt, previous.source.fetchedAt);
	});
});

describe('parseArgs', () => {
	it('rejects an unknown argument', () => {
		assert.throws(() => parseArgs(['--nope']), /unknown argument/u);
	});

	it('requires a value for --fixture', () => {
		assert.throws(() => parseArgs(['--fixture']), /needs a value/u);
	});

	it('routes --out and --dry-run', () => {
		const options = parseArgs(['--out', '/tmp/x.json', '--dry-run']);
		assert.equal(options.out, '/tmp/x.json');
		assert.equal(options.dryRun, true);
	});

	it('defaults the R2 target to local and only accepts a named target', () => {
		assert.equal(parseArgs([]).r2Target, 'local');
		assert.equal(parseArgs(['--r2-target', 'production']).r2Target, 'production');
		// The runbook form: `--r2-target=local` means the same thing and
		// must not become a usage error for an operator mid-ingest.
		assert.equal(parseArgs(['--r2-target=local']).r2Target, 'local');
		assert.equal(parseArgs(['--r2-target=production']).r2Target, 'production');
		assert.equal(parseArgs(['--out=/tmp/x.json']).out, '/tmp/x.json');
		assert.throws(() => parseArgs(['--r2-target', 'remote']), /must be local or production/u);
		assert.throws(() => parseArgs(['--r2-target=']), /needs a value/u);
	});
});

/* -------------------------------------------------------------------------
 * Media ingest (Issue #889)
 * -------------------------------------------------------------------------
 */

const SIGNED_URL =
	'https://secure.notion-static.com/obj?X-Amz-Signature=cafebabe&X-Amz-Expires=3600';
const SIGNED_TOKEN = 'cafebabe';
const IMAGE_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const REFERENCE_URL = 'https://example.com/reference';

function text(content) {
	return [{ type: 'text', text: { content } }];
}

function mediaFixture({ duplicate = false } = {}) {
	const blocks = [
		{
			object: 'block',
			id: 'h-1',
			type: 'heading_2',
			heading_2: { rich_text: text('Motivation') },
		},
		{ object: 'block', id: 'p-1', type: 'paragraph', paragraph: { rich_text: text('Why.') } },
		{
			object: 'block',
			id: 'img-1',
			type: 'image',
			image: {
				type: 'file',
				file: { url: SIGNED_URL, expiry_time: '2026-11-04T14:00:00.000Z' },
				caption: text('A cat'),
			},
		},
		...(duplicate
			? [
					{
						object: 'block',
						id: 'img-2',
						type: 'image',
						image: {
							type: 'external',
							external: { url: 'https://example.com/same-cat.png' },
							caption: [],
						},
					},
				]
			: []),
		{
			object: 'block',
			id: 'bm-1',
			type: 'bookmark',
			bookmark: { url: REFERENCE_URL, caption: [] },
		},
	];
	return {
		databaseId: 'db-1',
		sourceUrl: null,
		pages: [{ page: basePage().page, blocks }],
	};
}

function writeFixture(document) {
	const path = join(mkdtempSync(join(tmpdir(), 'notion-media-')), 'fixture.json');
	writeFileSync(path, JSON.stringify(document));
	return path;
}

describe('published-only refresh', () => {
	async function seededSnapshot() {
		const { exitCode, outPath } = await runFixture();
		assert.equal(exitCode, 0);
		const before = readFileSync(outPath);
		const original = JSON.parse(before.toString());
		const [selected] = original.records;
		const document = fixtureDocument();
		const selectedPage = document.pages.find(({ page }) => page.id === selected.pageId).page;
		const options = {
			outPath,
			publishedSlugs: [selected.slug],
			stdout: silent(),
			stderr: silent(),
		};
		return { document, selectedPage, original, before, options };
	}

	it('refreshes only the selected record and leaves identical bytes on a second run', async () => {
		const { document, selectedPage, original, options } = await seededSnapshot();
		const other = document.pages.find(({ page }) => page.id === original.records[1].pageId).page;
		selectedPage.properties.Title.title = text('Revised published title');
		other.properties.Title.title = text('Nonselected title must not travel');
		const changedFixture = writeFixture(document);
		const run = () => syncNotion({ ...options, fixture: changedFixture });
		assert.equal(await run(), 0);
		const refreshedBytes = readFileSync(options.outPath);
		assert.deepEqual(JSON.parse(refreshedBytes.toString()).records, [
			{ ...original.records[0], title: 'Revised published title' },
			...original.records.slice(1),
		]);
		assert.equal(await run(), 0);
		assert.deepEqual(readFileSync(options.outPath), refreshedBytes);
	});

	const refusedChanges = {
		'selected page is a Draft'(_document, page) {
			page.properties.Status.select.name = 'Draft';
		},
		'selected page has a different slug'(_document, page) {
			page.properties.Slug.rich_text = text('different-slug');
		},
		'selected page is missing'(document, page) {
			document.pages = document.pages.filter((entry) => entry.page.id !== page.id);
		},
		'selected page is in trash'(_document, page) {
			page.in_trash = true;
		},
		'selected page is archived'(_document, page) {
			page.archived = true;
		},
		'a new page replaces the selected page at the same slug'(_document, page) {
			page.id = '44444444-4444-4444-8444-444444444444';
		},
	};
	for (const [name, mutate] of Object.entries(refusedChanges)) {
		it(`preserves the snapshot when ${name}`, async () => {
			const { document, selectedPage, before, options } = await seededSnapshot();
			mutate(document, selectedPage);
			assert.equal(await syncNotion({ ...options, fixture: writeFixture(document) }), 1);
			assert.deepEqual(readFileSync(options.outPath), before);
		});
	}

	it('preserves the snapshot on a Notion 503', async () => {
		const { original, before, options } = await seededSnapshot();
		const stderr = readCapture();
		const exitCode = await syncNotion({
			...options,
			databaseId: original.source.databaseId,
			env: { NOTION_TOKEN: TOKEN },
			fetchImpl: async () => new Response(null, { status: 503 }),
			stderr: stderr.stream,
		});
		assert.equal(exitCode, 3);
		assert.match(stderr.text(), /unavailable reason=/u);
		assert.deepEqual(readFileSync(options.outPath), before);
	});
});

function imageFetch({ bytes = IMAGE_BYTES, contentType = 'image/png', status = 200 } = {}) {
	return (url) => {
		if (url !== SIGNED_URL && url !== 'https://example.com/same-cat.png') {
			return Promise.reject(new Error('unexpected media url'));
		}
		return Promise.resolve(
			new Response(bytes, {
				status,
				headers: contentType === null ? {} : { 'content-type': contentType },
			}),
		);
	};
}

/**
 * A 200 response whose body dies mid-transfer, as a fresh object each
 * call — the shape a real `fetch` produces. Reusing one `Response` across
 * retries would test the fixture, not the ingest.
 */
function failingStreamResponse() {
	return new Response(
		new ReadableStream({
			pull() {
				throw new Error('terminated');
			},
		}),
		{ status: 200, headers: { 'content-type': 'image/png' } },
	);
}

function fakeR2({
	existing = [],
	objects = {},
	failPut = false,
	failList = false,
	getFailures = {},
} = {}) {
	const state = { puts: [], lists: 0 };
	return {
		state,
		async listKeys() {
			state.lists += 1;
			if (failList) throw new Error('listing_failed');
			return [...existing];
		},
		async getObject(key) {
			if ((getFailures[key] ?? 0) > 0) {
				getFailures[key] -= 1;
				throw new Error('transient read failure');
			}
			const bytes = objects[key];
			if (bytes === undefined) throw new Error('missing object');
			return bytes;
		},
		async putObject(key, filePath, options) {
			if (failPut) throw new Error('put failed');
			state.puts.push({
				key,
				contentType: options.contentType,
				target: options.target,
				execute: options.execute,
				bytes: readFileSync(filePath),
			});
			return { applied: true, key };
		},
	};
}

function runMediaFixture(options = {}, fixtureOptions = {}) {
	// Retry timing is a production concern; the assertions here are about
	// the decisions. `backoffMs: 0` keeps a deliberate failure case from
	// sleeping 1s + 2s while it proves the same contract, and the retry
	// behaviour itself is asserted in its own tests below.
	return runFixture(writeFixture(mediaFixture(fixtureOptions)), {
		mediaRetryBackoffMs: 0,
		...options,
	});
}

describe('media ingest', () => {
	it('stores the bytes under a content-addressed key and never a Notion URL', async () => {
		const r2 = fakeR2();
		const { exitCode, outPath, stdout } = await runMediaFixture({
			fetchImpl: imageFetch(),
			r2,
			inventory: readRightsInventory(),
		});
		assert.equal(exitCode, 0);
		assert.match(
			stdout,
			/^synced records=1 findings=0 skipped_draft=0 media=1 media_bytes=8 media_skipped=0 would_upload=1 upload_bytes=8 reused=0/u,
		);
		assert.equal(r2.state.puts.length, 1);
		assert.equal(r2.state.puts[0].contentType, 'image/png');
		assert.equal(r2.state.puts[0].target, 'local');
		assert.equal(r2.state.puts[0].execute, false);
		assert.deepEqual(r2.state.puts[0].bytes, IMAGE_BYTES);

		const written = JSON.parse(readFileSync(outPath, 'utf8'));
		assert.equal(checkSnapshotShape(written), null);
		const [media] = written.records[0].media;
		const sha256 = createHash('sha256').update(IMAGE_BYTES).digest('hex');
		assert.equal(media.r2Key, `portfolio/notion/${sha256}.png`);
		assert.equal(media.contentType, 'image/png');
		assert.equal(media.width, null);
		assert.equal(media.height, null);
		assert.equal(media.alt, 'A cat');
		assert.equal(media.caption, 'A cat');
		assert.equal(media.isCover, true);
		assert.equal(media.displayOrder, 0);
		// The shipped inventory records no portfolio asset, so the honest
		// verdict is `unrecorded` (ADR-0019 / Issue #811: published, and
		// shown as unreviewed — never upgraded to `recorded`).
		assert.equal(media.rights, 'unrecorded');

		// The containment rule: no expiring address, no signature, no URL
		// field anywhere near the committed file.
		const mediaJson = JSON.stringify(written.records[0].media);
		assert.equal(mediaJson.includes('http'), false);
		assert.equal(mediaJson.includes('notion-static'), false);
		assert.equal(mediaJson.includes(SIGNED_TOKEN), false);
		const serialized = readFileSync(outPath, 'utf8');
		assert.equal(serialized.includes(SIGNED_URL), false);
		assert.equal(serialized.includes('X-Amz'), false);
		// The bookmark, by contrast, IS content: it reaches the body as a
		// `link` block, in document order.
		assert.match(JSON.stringify(written.records[0].body), /example\.com\/reference/u);
	});

	it('downloads and hashes on --dry-run but writes no snapshot and no object', async () => {
		const r2 = fakeR2();
		const { exitCode, outPath, stdout } = await runMediaFixture({
			dryRun: true,
			fetchImpl: imageFetch(),
			r2,
			inventory: readRightsInventory(),
		});
		assert.equal(exitCode, 0);
		assert.equal(existsSync(outPath), false);
		assert.equal(r2.state.puts.length, 0);
		// media_bytes proves the bytes were actually fetched and hashed.
		assert.match(stdout, /media=1 media_bytes=8 media_skipped=0 would_upload=1/u);
		assert.match(stdout, /written=false/u);
	});

	it('refuses a published-only refresh when the object under the recorded key differs', async () => {
		const seed = await runMediaFixture({
			fetchImpl: imageFetch(),
			r2: fakeR2(),
			inventory: readRightsInventory(),
		});
		assert.equal(seed.exitCode, 0);
		const before = readFileSync(seed.outPath);
		const [record] = JSON.parse(before.toString()).records;
		const key = record.media[0].r2Key;
		const fixture = mediaFixture();
		fixture.pages[0].page.properties.Title.title = text('Revised title');
		const refresh = (bytes) =>
			syncNotion({
				outPath: seed.outPath,
				fixture: writeFixture(fixture),
				publishedSlugs: [record.slug],
				fetchImpl: imageFetch(),
				r2: fakeR2({ existing: [key], objects: { [key]: bytes } }),
				inventory: readRightsInventory(),
				stdout: silent(),
				stderr: silent(),
			});
		assert.equal(await refresh(Buffer.from('different')), 1);
		assert.deepEqual(readFileSync(seed.outPath), before);
		assert.equal(await refresh(IMAGE_BYTES), 0);
		assert.equal(JSON.parse(readFileSync(seed.outPath, 'utf8')).records[0].title, 'Revised title');
	});

	it('reuses an existing object with identical bytes instead of storing it twice', async () => {
		const legacyKey = 'portfolio/legacy/cat.png';
		const r2 = fakeR2({ existing: [legacyKey], objects: { [legacyKey]: IMAGE_BYTES } });
		const { exitCode, outPath, stdout } = await runMediaFixture({
			fetchImpl: imageFetch(),
			r2,
			inventory: readRightsInventory(),
		});
		assert.equal(exitCode, 0);
		assert.equal(r2.state.puts.length, 0);
		assert.match(stdout, /would_upload=0/u);
		assert.match(stdout, /reused=1/u);
		const written = JSON.parse(readFileSync(outPath, 'utf8'));
		// The Issue #850 overlap: the record points at the object that is
		// already there. Nothing existing is deleted or rewritten.
		assert.equal(written.records[0].media[0].r2Key, legacyKey);
	});

	it('retries a transient reuse-scan read instead of aborting the ingest', async () => {
		const legacyKey = 'portfolio/legacy/cat.png';
		const r2 = fakeR2({
			existing: [legacyKey],
			objects: { [legacyKey]: IMAGE_BYTES },
			getFailures: { [legacyKey]: 1 },
		});
		const { exitCode, outPath, stdout } = await runMediaFixture({
			fetchImpl: imageFetch(),
			r2,
			inventory: readRightsInventory(),
		});
		assert.equal(exitCode, 0);
		assert.match(stdout, /reused=1/u);
		const written = JSON.parse(readFileSync(outPath, 'utf8'));
		assert.equal(written.records[0].media[0].r2Key, legacyKey);
	});

	it('still fails closed when the reuse-scan read never succeeds', async () => {
		const legacyKey = 'portfolio/legacy/cat.png';
		const r2 = fakeR2({
			existing: [legacyKey],
			objects: { [legacyKey]: IMAGE_BYTES },
			getFailures: { [legacyKey]: 99 },
		});
		const { exitCode, outPath, stderr } = await runMediaFixture({
			fetchImpl: imageFetch(),
			r2,
			inventory: readRightsInventory(),
		});
		assert.equal(exitCode, 1);
		assert.match(stderr, /code=r2_scan_failed/u);
		assert.equal(existsSync(outPath), false);
		assert.equal(r2.state.puts.length, 0);
	});

	it('uploads identical bytes once even when two blocks reference them', async () => {
		const r2 = fakeR2();
		const { exitCode, outPath, stdout } = await runMediaFixture(
			{ fetchImpl: imageFetch(), r2, inventory: readRightsInventory() },
			{ duplicate: true },
		);
		assert.equal(exitCode, 0);
		assert.match(
			stdout,
			/media=2 media_bytes=16 media_skipped=0 would_upload=1 upload_bytes=8 reused=1/u,
		);
		assert.equal(r2.state.puts.length, 1);
		const written = JSON.parse(readFileSync(outPath, 'utf8'));
		const [first, second] = written.records[0].media;
		assert.equal(first.r2Key, second.r2Key);
		assert.equal(first.displayOrder, 0);
		assert.equal(second.displayOrder, 1);
		assert.equal(second.isCover, false);
	});

	it('fails closed with a stable code when a byte fetch fails', async () => {
		const r2 = fakeR2();
		let calls = 0;
		const { exitCode, outPath, stderr } = await runMediaFixture({
			fetchImpl: (url, init) => {
				calls += 1;
				return imageFetch({ status: 404 })(url, init);
			},
			r2,
			inventory: readRightsInventory(),
		});
		assert.equal(exitCode, 1);
		assert.match(stderr, /code=media_download_failed detail=http_404/u);
		assert.match(stderr, /nothing was written/u);
		assert.equal(existsSync(outPath), false);
		assert.equal(r2.state.puts.length, 0);
		// A status the server actually returned is definitive: retrying
		// it would only multiply a decision that is already made.
		assert.equal(calls, 1);
	});

	it('maps a mid-body transport failure to the stable code', async () => {
		const r2 = fakeR2();
		let calls = 0;
		const { exitCode, stderr } = await runMediaFixture({
			// A real `fetch` returns a NEW response per call; a fixture that
			// hands back one already-disturbed object would prove nothing
			// about the retry path.
			fetchImpl: () => {
				calls += 1;
				return Promise.resolve(failingStreamResponse());
			},
			r2,
			inventory: readRightsInventory(),
		});
		assert.equal(exitCode, 1);
		// The stage survives every attempt and the final report: an
		// operator reads `code=… detail=stream`, never a bare code.
		assert.match(stderr, /code=media_download_failed detail=stream/u);
		assert.equal(r2.state.puts.length, 0);
		// One initial attempt plus the two transient retries.
		assert.equal(calls, 3);
	});

	it('retries a transient transport failure and succeeds on the next attempt', async () => {
		const r2 = fakeR2();
		let calls = 0;
		const { exitCode, outPath, stdout } = await runMediaFixture({
			fetchImpl: (url, init) => {
				calls += 1;
				if (calls === 1) return Promise.resolve(failingStreamResponse());
				return imageFetch()(url, init);
			},
			r2,
			inventory: readRightsInventory(),
		});
		assert.equal(exitCode, 0);
		assert.equal(calls, 2);
		assert.equal(r2.state.puts.length, 1);
		assert.match(stdout, /records=1 findings=0 skipped_draft=0 media=1/u);
		assert.equal(existsSync(outPath), true);
	});

	it('skips an image the delivery allowlist refuses, and counts it', async () => {
		const r2 = fakeR2();
		// Two images: the first is policy-refused, the second survives.
		// The body indices must remap onto the surviving row — a dangling
		// index would fail the whole snapshot closed.
		const { exitCode, outPath, stdout, stderr } = await runMediaFixture(
			{
				fetchImpl: (url) =>
					Promise.resolve(
						new Response(IMAGE_BYTES, {
							status: 200,
							headers: {
								'content-type': url === SIGNED_URL ? 'image/svg+xml' : 'image/png',
							},
						}),
					),
				r2,
				inventory: readRightsInventory(),
			},
			{ duplicate: true },
		);
		// A policy refusal is a decision, not a failure: one asset the
		// delivery layer will never serve must not withhold the portfolio.
		assert.equal(exitCode, 0);
		// The per-block line goes to stderr so stdout stays one status line.
		assert.match(
			stderr,
			/media_skipped page=11111111-1111-4111-8111-111111111111 block=img-1 code=media_content_type_refused detail=declared/u,
		);
		assert.match(
			stdout,
			/records=1 findings=0 skipped_draft=0 media=1 media_bytes=\d+ media_skipped=1/u,
		);
		assert.equal(stdout.trim().split('\n').length, 1);
		assert.match(stdout, /written=true/u);
		assert.equal(r2.state.puts.length, 1);
		const written = JSON.parse(readFileSync(outPath, 'utf8'));
		// Only the surviving image becomes a media row.
		assert.equal(written.records[0].media.length, 1);
		// Its body block dropped the skipped image's slot and renumbered
		// onto the surviving row — index 0, not the stale index 1.
		assert.deepEqual(
			written.records[0].body.filter((block) => block.type === 'media'),
			[{ type: 'media', index: 0 }],
		);
		// The rest of the page still publishes: the bookmark reaches the body.
		assert.match(JSON.stringify(written.records[0].body), /example\.com\/reference/u);
	});

	it('still aborts when the content type cannot be identified', async () => {
		// `application/octet-stream` with bytes no signature recognises is an
		// UNKNOWN state, not a policy decision: refusing it by policy would
		// be guessing.
		const r2 = fakeR2();
		const { exitCode, outPath, stderr } = await runMediaFixture({
			fetchImpl: imageFetch({ contentType: 'application/octet-stream', bytes: Buffer.from('??') }),
			r2,
			inventory: readRightsInventory(),
		});
		assert.equal(exitCode, 1);
		assert.match(stderr, /code=media_content_type_refused detail=sniffed/u);
		assert.match(stderr, /nothing was written/u);
		assert.equal(existsSync(outPath), false);
		assert.equal(r2.state.puts.length, 0);
	});

	it('types a response with no header from its own bytes', async () => {
		const r2 = fakeR2();
		const { exitCode, outPath } = await runMediaFixture({
			fetchImpl: imageFetch({ contentType: null }),
			r2,
			inventory: readRightsInventory(),
		});
		assert.equal(exitCode, 0);
		const written = JSON.parse(readFileSync(outPath, 'utf8'));
		assert.equal(written.records[0].media[0].contentType, 'image/png');
	});

	it('fails closed when an upload fails, without writing the snapshot', async () => {
		const r2 = fakeR2({ failPut: true });
		const { exitCode, outPath, stderr } = await runMediaFixture({
			fetchImpl: imageFetch(),
			r2,
			inventory: readRightsInventory(),
		});
		assert.equal(exitCode, 1);
		assert.match(stderr, /media upload failed code=media_upload_failed/u);
		assert.equal(existsSync(outPath), false);
	});

	it('fails closed when the bucket cannot be listed', async () => {
		const r2 = fakeR2({ failList: true });
		const { exitCode, outPath, stderr } = await runMediaFixture({
			fetchImpl: imageFetch(),
			r2,
			inventory: readRightsInventory(),
		});
		assert.equal(exitCode, 1);
		assert.match(stderr, /media ingest failed code=r2_list_failed/u);
		assert.equal(existsSync(outPath), false);
		assert.equal(r2.state.puts.length, 0);
	});

	it('reads the shipped rights inventory and never fabricates a record', () => {
		const inventory = readRightsInventory();
		assert.equal(rightsForR2Key('portfolio/notion/aa11.png', inventory), 'unrecorded');
		// The lookup is a real rule, not a constant: a covered, verified
		// asset reads as recorded, and one verified with `none` does not.
		const covered = {
			assets: [{ covers: ['portfolio/**'], verification: { method: 'repository-evidence' } }],
		};
		assert.equal(rightsForR2Key('portfolio/x.png', covered), 'recorded');
		const unverified = { assets: [{ covers: ['portfolio/**'], verification: { method: 'none' } }] };
		assert.equal(rightsForR2Key('portfolio/x.png', unverified), 'unrecorded');
	});

	it('refuses to invent a rights inventory it cannot read', () => {
		assert.throws(
			() => readRightsInventory('/nonexistent/asset-license-inventory.json'),
			(error) => error instanceof MediaIngestError && error.code === 'rights_inventory_unreadable',
		);
	});
});

/* -------------------------------------------------------------------------
 * Draft pages are skipped, not refused (Issue #889 follow-up, 2026-11-04)
 * -------------------------------------------------------------------------
 */

describe('draft pages are skipped, not refused', () => {
	/** The fixture's Draft page, stripped of every required field. */
	function brokenDraftDocument() {
		const document = fixtureDocument();
		const draft = document.pages[2];
		draft.page.properties.Role = { type: 'rich_text', rich_text: [] };
		draft.page.properties.PeriodStart = { type: 'number', number: null };
		draft.page.properties.Facets = { type: 'multi_select', multi_select: [] };
		// A body that would produce two findings if it were ever read.
		draft.blocks = [
			{
				object: 'block',
				id: 'h-9',
				type: 'heading_2',
				heading_2: { rich_text: text('Appendix') },
			},
			{
				object: 'block',
				id: 'img-9',
				type: 'image',
				image: { type: 'file', file: { url: SIGNED_URL, expiry_time: 'x' }, caption: [] },
			},
		];
		return document;
	}

	it('skips an unfinished Draft page with no findings, no media and one status line', async () => {
		const r2 = fakeR2();
		let fetched = false;
		const { exitCode, outPath, stdout, stderr } = await runFixture(
			writeFixture(brokenDraftDocument()),
			{
				fetchImpl: () => {
					fetched = true;
					return Promise.reject(new Error('no network expected'));
				},
				r2,
				inventory: readRightsInventory(),
			},
		);
		assert.equal(exitCode, 0);
		// One status-only line per skipped page, on stderr: id, slug,
		// reason — never a property value, and never a second stdout line.
		assert.match(
			stderr,
			/skipped page=33333333-3333-4333-8333-333333333333 slug=sample-work-in-progress reason=draft/u,
		);
		assert.equal(stderr.trim().split('\n').length, 1);
		assert.equal(stdout.trim().split('\n').length, 1);
		assert.match(stdout, /^synced records=2 findings=0 skipped_draft=1/u);
		assert.match(stdout, /media=0 media_bytes=0 media_skipped=0/u);
		// No descriptor means no byte fetch and no bucket read for it.
		assert.equal(fetched, false);
		assert.equal(r2.state.lists, 0);
		assert.equal(r2.state.puts.length, 0);

		const written = JSON.parse(readFileSync(outPath, 'utf8'));
		assert.equal(written.records.length, 2);
		assert.ok(!written.records.some((record) => record.slug === 'sample-work-in-progress'));
	});

	it('still aborts when a PUBLISHED page has an empty Role', async () => {
		const document = fixtureDocument();
		document.pages[0].page.properties.Role = { type: 'rich_text', rich_text: [] };
		const { exitCode, outPath, stderr } = await runFixture(writeFixture(document), {
			fetchImpl: () => Promise.reject(new Error('no network expected')),
			r2: fakeR2(),
			inventory: readRightsInventory(),
		});
		assert.equal(exitCode, 1);
		assert.match(stderr, /empty_property at=property Role/u);
		assert.match(
			stderr,
			/sync aborted: 1 page\(s\) could not be mapped \(1 finding\(s\)\); nothing was written/u,
		);
		assert.equal(existsSync(outPath), false);
	});

	it('still aborts when the Status is unknown or missing', async () => {
		for (const status of [{ name: 'Review' }, null]) {
			const document = fixtureDocument();
			if (status === null) document.pages[0].page.properties.Status = undefined;
			else document.pages[0].page.properties.Status = { type: 'select', select: status };
			const { exitCode, outPath, stderr } = await runFixture(writeFixture(document), {
				fetchImpl: () => Promise.reject(new Error('no network expected')),
				r2: fakeR2(),
				inventory: readRightsInventory(),
			});
			assert.equal(exitCode, 1, String(status));
			assert.match(stderr, /unknown_status/u, String(status));
			assert.equal(existsSync(outPath), false, String(status));
		}
	});
});

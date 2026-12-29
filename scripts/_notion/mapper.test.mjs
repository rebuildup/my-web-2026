import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mapDocuments, mapNotionPage, toContractMedia } from './mapper.mjs';

/**
 * Image and bookmark mapping (Issue #889).
 *
 * The mapper used to refuse both blocks (`image_block_unsupported`,
 * `unsupported_block`), which failed closed on every page the legacy
 * articles gave a body to. These tests pin the readable behaviour AND the
 * refusals that stay: an image source the API does not use on read, a
 * target that is not http/https, and any block type outside the
 * vocabulary. A silently dropped image is the defect the refusal exists
 * to prevent, so "readable" and "still refuses" are asserted together.
 */

const SIGNED_URL = 'https://secure.notion-static.com/abc?X-Amz-Signature=deadbeef&expiry=1h';

function basePage() {
	return {
		id: 'page-1',
		last_edited_time: '2026-11-04T00:00:00.000Z',
		properties: {
			Slug: {
				type: 'rich_text',
				rich_text: [{ type: 'text', text: { content: 'sample-project' } }],
			},
			Title: { type: 'title', title: [{ type: 'text', text: { content: 'Sample' } }] },
			Summary: {
				type: 'rich_text',
				rich_text: [{ type: 'text', text: { content: 'One sentence.' } }],
			},
			Role: {
				type: 'rich_text',
				rich_text: [{ type: 'text', text: { content: 'Implementation' } }],
			},
			PeriodStart: { type: 'number', number: 2024 },
			Facets: { type: 'multi_select', multi_select: [{ name: 'Develop' }] },
			Status: { type: 'select', select: { name: 'Published' } },
			Visibility: { type: 'select', select: { name: 'Public' } },
		},
	};
}

function text(content) {
	return [{ type: 'text', text: { content } }];
}

function heading(content, level = 2, id = 'h-1') {
	return {
		object: 'block',
		id,
		type: `heading_${level}`,
		[`heading_${level}`]: { rich_text: text(content) },
	};
}

function video(url, caption = [], id = 'v-1', type = 'external') {
	return {
		object: 'block',
		id,
		type: 'video',
		video: {
			type,
			...(type === 'external' ? { external: { url } } : { file: { url } }),
			caption,
		},
	};
}

function paragraph(content, id = 'p-1') {
	return { object: 'block', id, type: 'paragraph', paragraph: { rich_text: text(content) } };
}

function fileImage(url = SIGNED_URL, caption = [], id = 'img-1') {
	return {
		object: 'block',
		id,
		type: 'image',
		image: { type: 'file', file: { url, expiry_time: '2026-11-04T14:00:00.000Z' }, caption },
	};
}

function externalImage(url, caption = [], id = 'img-2') {
	return {
		object: 'block',
		id,
		type: 'image',
		image: { type: 'external', external: { url }, caption },
	};
}

function bookmark(url, caption = [], id = 'bm-1') {
	return { object: 'block', id, type: 'bookmark', bookmark: { url, caption } };
}

function caption(content) {
	return text(content);
}

describe('image blocks', () => {
	it('reads a "file" image into an ordered descriptor and keeps it out of the record', () => {
		const result = mapNotionPage(basePage(), [
			heading('Motivation'),
			paragraph('Why.'),
			fileImage(SIGNED_URL, caption('A cat')),
		]);
		assert.equal(result.ok, true, JSON.stringify(result.errors));
		assert.equal(result.media.length, 1);
		const [descriptor] = result.media;
		assert.equal(descriptor.blockId, 'img-1');
		assert.equal(descriptor.source, 'file');
		assert.equal(descriptor.url, SIGNED_URL);
		assert.equal(descriptor.contentType, null);
		assert.equal(descriptor.caption, 'A cat');
		assert.equal(descriptor.alt, 'A cat');
		assert.equal(descriptor.isCover, true);
		assert.equal(descriptor.displayOrder, 0);
		// The record is what a caller serialises. It carries no descriptor
		// and therefore cannot carry the expiring URL by accident — the
		// body names the image by its media index instead.
		assert.deepEqual(result.record.media, []);
		assert.equal(JSON.stringify(result.record).includes('notion-static'), false);
		assert.deepEqual(result.record.body.at(-1), { type: 'media', index: 0 });
	});

	it('reads an "external" image the same way, without a caption of its own', () => {
		const result = mapNotionPage(basePage(), [
			heading('Motivation'),
			paragraph('Why.'),
			externalImage('https://example.com/picture.png'),
		]);
		assert.equal(result.ok, true, JSON.stringify(result.errors));
		const [descriptor] = result.media;
		assert.equal(descriptor.source, 'external');
		assert.equal(descriptor.url, 'https://example.com/picture.png');
		assert.equal(descriptor.caption, null);
		assert.equal(descriptor.alt, '');
	});

	it('numbers images in document order and marks only the first as cover', () => {
		const result = mapNotionPage(basePage(), [
			heading('Motivation'),
			paragraph('Why.'),
			externalImage('https://example.com/one.png', [], 'img-a'),
			fileImage(SIGNED_URL, [], 'img-b'),
			externalImage('https://example.com/two.png', [], 'img-c'),
		]);
		assert.equal(result.ok, true, JSON.stringify(result.errors));
		assert.deepEqual(
			result.media.map((descriptor) => [
				descriptor.blockId,
				descriptor.displayOrder,
				descriptor.isCover,
			]),
			[
				['img-a', 0, true],
				['img-b', 1, false],
				['img-c', 2, false],
			],
		);
		// Each media block's index names its descriptor's position.
		assert.deepEqual(
			result.record.body.filter((block) => block.type === 'media'),
			[
				{ type: 'media', index: 0 },
				{ type: 'media', index: 1 },
				{ type: 'media', index: 2 },
			],
		);
	});

	it('refuses an image source the API does not use on read', () => {
		const result = mapNotionPage(basePage(), [
			heading('Motivation'),
			paragraph('Why.'),
			{
				object: 'block',
				id: 'img-9',
				type: 'image',
				image: { type: 'file_upload', file_upload: { id: 'file-1' }, caption: [] },
			},
		]);
		assert.equal(result.ok, false);
		assert.equal(result.errors[0]?.code, 'image_source_unsupported');
	});

	it('refuses an image target that is not an absolute http or https URL', () => {
		for (const url of ['javascript:alert(1)', 'data:image/png;base64,AAAA', 'not-a-url']) {
			const result = mapNotionPage(basePage(), [
				heading('Motivation'),
				paragraph('Why.'),
				fileImage(url),
			]);
			assert.equal(result.ok, false, url);
			assert.equal(result.errors[0]?.code, 'image_url_invalid', url);
		}
	});

	it('refuses a caption longer than the contract allows', () => {
		const result = mapNotionPage(basePage(), [
			heading('Motivation'),
			paragraph('Why.'),
			fileImage(SIGNED_URL, caption('x'.repeat(501))),
		]);
		assert.equal(result.ok, false);
		assert.equal(result.errors[0]?.code, 'caption_too_long');
	});

	it('refuses more images than the contract carries', () => {
		const blocks = [heading('Motivation'), paragraph('Why.')];
		for (let index = 0; index < 33; index += 1) {
			blocks.push(externalImage(`https://example.com/${index}.png`, [], `img-${index}`));
		}
		const result = mapNotionPage(basePage(), blocks);
		assert.equal(result.ok, false);
		assert.equal(result.errors[0]?.code, 'too_many_media');
	});
});

describe('ordered body (v2, Issue #1473)', () => {
	it('keeps every block in document order with free-form headings', () => {
		const result = mapNotionPage(basePage(), [
			heading('はじめに', 2, 'h-a'),
			paragraph('First.'),
			bookmark('https://example.com/reference'),
			paragraph('Second.'),
			bookmark('https://example.com/other', caption('The other one')),
			heading('詳細', 3, 'h-b'),
		]);
		assert.equal(result.ok, true, JSON.stringify(result.errors));
		assert.deepEqual(result.record.body, [
			{ type: 'heading', level: 2, text: 'はじめに' },
			{ type: 'paragraph', markdown: 'First.' },
			{
				type: 'link',
				label: 'https://example.com/reference',
				url: 'https://example.com/reference',
			},
			{ type: 'paragraph', markdown: 'Second.' },
			{ type: 'link', label: 'The other one', url: 'https://example.com/other' },
			{ type: 'heading', level: 3, text: '詳細' },
		]);
	});

	it('groups consecutive same-style list items into one list block', () => {
		const bullet = (content, id) => ({
			object: 'block',
			id,
			type: 'bulleted_list_item',
			bulleted_list_item: { rich_text: text(content) },
		});
		const numbered = (content, id) => ({
			object: 'block',
			id,
			type: 'numbered_list_item',
			numbered_list_item: { rich_text: text(content) },
		});
		const result = mapNotionPage(basePage(), [
			paragraph('Intro.'),
			bullet('one', 'b-1'),
			bullet('two', 'b-2'),
			paragraph('Break.'),
			numbered('first', 'n-1'),
			numbered('second', 'n-2'),
		]);
		assert.equal(result.ok, true, JSON.stringify(result.errors));
		assert.deepEqual(result.record.body, [
			{ type: 'paragraph', markdown: 'Intro.' },
			{ type: 'list', ordered: false, items: ['one', 'two'] },
			{ type: 'paragraph', markdown: 'Break.' },
			{ type: 'list', ordered: true, items: ['first', 'second'] },
		]);
	});

	it('maps quote, code and divider blocks to their own variants', () => {
		const result = mapNotionPage(basePage(), [
			{
				object: 'block',
				id: 'q-1',
				type: 'quote',
				quote: { rich_text: text('引用文。') },
			},
			{
				object: 'block',
				id: 'c-1',
				type: 'code',
				code: { language: 'ts', rich_text: text('const x = 1;') },
			},
			{ object: 'block', id: 'd-1', type: 'divider', divider: {} },
			paragraph('End.'),
		]);
		assert.equal(result.ok, true, JSON.stringify(result.errors));
		assert.deepEqual(result.record.body, [
			{ type: 'quote', markdown: '引用文。' },
			{ type: 'code', language: 'ts', code: 'const x = 1;' },
			{ type: 'divider' },
			{ type: 'paragraph', markdown: 'End.' },
		]);
	});

	it('refuses a bookmark label longer than the contract allows', () => {
		const result = mapNotionPage(basePage(), [
			paragraph('Why.'),
			bookmark('https://example.com/x', caption('x'.repeat(501))),
		]);
		assert.equal(result.ok, false);
		assert.equal(result.errors[0]?.code, 'label_too_long');
	});

	it('still refuses a target that is not http or https', () => {
		for (const url of ['javascript:alert(1)', 'ftp://example.com/file', 'notaurl']) {
			const result = mapNotionPage(basePage(), [paragraph('Why.'), bookmark(url)]);
			assert.equal(result.ok, false, url);
			assert.equal(result.errors[0]?.code, 'invalid_bookmark_url', url);
		}
	});
});

describe('video blocks', () => {
	it('maps an external video to a video body block with its caption', () => {
		const result = mapNotionPage(basePage(), [
			paragraph('Watch.'),
			video('https://www.youtube.com/watch?v=abcdefghijk', caption('Demo')),
		]);
		assert.equal(result.ok, true, JSON.stringify(result.errors));
		assert.deepEqual(result.record.body.at(-1), {
			type: 'video',
			url: 'https://www.youtube.com/watch?v=abcdefghijk',
			label: 'Demo',
		});
	});

	it('refuses an uploaded file video — its bytes are not in R2', () => {
		const result = mapNotionPage(basePage(), [
			paragraph('Watch.'),
			video('https://files.notion.so/x.mp4', [], 'v-2', 'file'),
		]);
		assert.equal(result.ok, false);
		assert.equal(result.errors[0]?.code, 'video_source_unsupported');
	});

	it('refuses a video URL that is not absolute http or https', () => {
		const result = mapNotionPage(basePage(), [
			paragraph('Watch.'),
			video('javascript:alert(1)', [], 'v-3', 'external'),
		]);
		assert.equal(result.ok, false);
		assert.equal(result.errors[0]?.code, 'video_url_invalid');
	});
});

describe('refusals that stay', () => {
	it('still refuses a block type outside the vocabulary', () => {
		const result = mapNotionPage(basePage(), [
			heading('Motivation'),
			paragraph('Why.'),
			{
				object: 'block',
				id: 'c-1',
				type: 'callout',
				callout: { rich_text: text('notice') },
			},
		]);
		assert.equal(result.ok, false);
		assert.equal(result.errors[0]?.code, 'unsupported_block');
		assert.match(result.errors[0]?.expected, /got "callout"/u);
	});

	it('refuses a block that declares children the ingest never fetches', () => {
		const result = mapNotionPage(basePage(), [
			paragraph('Why.'),
			{ ...paragraph('nested parent'), has_children: true },
		]);
		assert.equal(result.ok, false);
		assert.equal(result.errors[0]?.code, 'nested_block_unsupported');
	});

	it('refuses a page whose body is only rules', () => {
		const result = mapNotionPage(basePage(), [
			{ object: 'block', id: 'd-1', type: 'divider', divider: {} },
			{ object: 'block', id: 'd-2', type: 'divider', divider: {} },
		]);
		assert.equal(result.ok, false);
		assert.equal(result.errors[0]?.code, 'empty_body');
	});
});

describe('draft pages are skipped, not refused (Issue #889 follow-up)', () => {
	/** The base page as an unfinished Draft row: three required fields empty. */
	function draftPage() {
		const page = basePage();
		page.properties.Status = { type: 'select', select: { name: 'Draft' } };
		page.properties.Role = { type: 'rich_text', rich_text: [] };
		page.properties.PeriodStart = { type: 'number', number: null };
		page.properties.Facets = { type: 'multi_select', multi_select: [] };
		return page;
	}

	it('skips a Draft page before reading its body or its required fields', () => {
		const result = mapNotionPage(draftPage(), [
			// Every one of these would be a finding if the body were read.
			heading('Appendix'),
			{ object: 'block', id: 'c-9', type: 'callout', callout: { rich_text: text('notice') } },
			fileImage(),
		]);
		assert.equal(result.ok, false);
		assert.equal(result.skipped, true);
		assert.equal(result.reason, 'draft');
		assert.equal(result.pageId, 'page-1');
		assert.equal(result.slug, 'sample-project');
		assert.equal(result.errors, undefined);
	});

	it('counts the skip with no record, no finding and no media descriptor', () => {
		const { records, media, skipped, errors } = mapDocuments([
			{ page: draftPage(), blocks: [heading('Motivation'), paragraph('Why.'), fileImage()] },
		]);
		assert.deepEqual(records, []);
		assert.deepEqual(errors, []);
		assert.deepEqual(media, []);
		assert.deepEqual(skipped, [{ pageId: 'page-1', slug: 'sample-project', reason: 'draft' }]);
	});

	it('still refuses a PUBLISHED page with an empty Role', () => {
		const page = basePage();
		page.properties.Role = { type: 'rich_text', rich_text: [] };
		const result = mapNotionPage(page, [heading('Motivation'), paragraph('Why.')]);
		assert.equal(result.ok, false);
		assert.equal(result.skipped, undefined);
		const finding = result.errors.find((error) => error.at === 'property Role');
		assert.equal(finding?.code, 'empty_property');
	});

	it('still refuses an unknown or missing Status', () => {
		for (const status of [{ name: 'Review' }, null]) {
			const page = basePage();
			if (status === null) page.properties.Status = undefined;
			else page.properties.Status = { type: 'select', select: status };
			const result = mapNotionPage(page, [heading('Motivation'), paragraph('Why.')]);
			assert.equal(result.ok, false, String(status));
			assert.equal(result.skipped, undefined, String(status));
			assert.equal(result.errors[0]?.code, 'unknown_status', String(status));
		}
	});
});

describe('mapDocuments', () => {
	it('returns the page descriptors beside the records, not inside them', () => {
		const { records, media, errors } = mapDocuments([
			{ page: basePage(), blocks: [heading('Motivation'), paragraph('Why.'), fileImage()] },
		]);
		assert.deepEqual(errors, []);
		assert.equal(records.length, 1);
		assert.equal(records[0].media.length, 0);
		assert.equal(media.length, 1);
		assert.equal(media[0].pageId, 'page-1');
		assert.equal(media[0].blockId, 'img-1');
	});
});

describe('toContractMedia', () => {
	it('projects a resolved descriptor into exactly the contract fields', () => {
		const { media } = mapDocuments([
			{ page: basePage(), blocks: [heading('Motivation'), paragraph('Why.'), fileImage()] },
		]);
		const projected = toContractMedia(media[0], {
			r2Key: 'portfolio/notion/aa11.png',
			contentType: 'image/png',
			rights: 'unrecorded',
		});
		assert.deepEqual(Object.keys(projected).sort(), [
			'alt',
			'caption',
			'contentType',
			'displayOrder',
			'height',
			'isCover',
			'r2Key',
			'rights',
			'width',
		]);
		assert.equal(projected.r2Key, 'portfolio/notion/aa11.png');
		assert.equal(projected.contentType, 'image/png');
		assert.equal(projected.rights, 'unrecorded');
		assert.equal(projected.width, null);
		assert.equal(projected.height, null);
		// The fixture image carries no caption, so it is decorative (empty
		// alt) rather than titled by copy the author never wrote.
		assert.equal(projected.alt, '');
		assert.equal(projected.caption, null);
		// The ephemeral URL has no field to live in.
		assert.equal(JSON.stringify(projected).includes('http'), false);
	});
});

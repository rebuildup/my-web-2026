import { describe, expect, it } from 'vitest';
import {
	ChannelsFileSchema,
	PURPOSE_ORDER,
	PurposeSchema,
	ServiceSchema,
	countUnpublishedChannels,
	selectPublishedChannels,
} from './schema.ts';
import type { Channel } from './schema.ts';

/**
 * Unit tests for the `/contact` publication gate (Issues #103, #1558).
 *
 * Issue #1558 replaced the verification ledger with a publication
 * switch. The model under test is now:
 *
 *   - PUBLICATION — `active: true`. This is the only thing that decides
 *     whether a channel is listed, and the owner is the only thing that
 *     sets it.
 *   - RECORD VALIDITY — the file is parsed by `ChannelsFileSchema`
 *     before anything is listed, so an unparseable URL, a non-https
 *     URL, a malformed id or a missing purpose throws at module
 *     evaluation instead of rendering half a route.
 *   - NO CLOCK — there is no date field in the record, so no test here
 *     pins a "now", and no elapsed time can change the page.
 *
 * There is deliberately no test for "a stale channel is hidden": that
 * behaviour no longer exists, and the way to keep it from coming back is
 * that the schema has no field to express it.
 */

function channel(overrides: Partial<Channel> = {}): Channel {
	return {
		id: 'x',
		label: 'X',
		service: 'x',
		handle: '@example',
		purpose: 'technical',
		url: 'https://example.com',
		active: true,
		...overrides,
	};
}

describe('selectPublishedChannels', () => {
	it('drops a channel the owner has not published', () => {
		expect(selectPublishedChannels([channel({ active: false })])).toHaveLength(0);
	});

	it('keeps a published channel with no date to expire', () => {
		const out = selectPublishedChannels([channel({ id: 'x-tech' })]);
		expect(out.map((c) => c.id)).toEqual(['x-tech']);
	});

	it('orders by purpose, not by service', () => {
		const out = selectPublishedChannels([
			channel({ id: 'o', purpose: 'other' }),
			channel({ id: 'd', purpose: 'distribution' }),
			channel({ id: 'r', purpose: 'recruitment' }),
			channel({ id: 't', purpose: 'technical' }),
		]);
		expect(out.map((c) => c.id)).toEqual(['r', 't', 'd', 'o']);
	});

	it('orders every purpose the vocabulary declares, in PURPOSE_ORDER', () => {
		const all = PURPOSE_ORDER.map((purpose, i) => channel({ id: `p${i}`, purpose }));
		const out = selectPublishedChannels(all.slice().reverse());
		expect(out.map((c) => c.purpose)).toEqual(PURPOSE_ORDER);
	});

	it('breaks a purpose tie by label so two builds render the same page', () => {
		const out = selectPublishedChannels([
			channel({ id: 'b', label: 'X (Tech)', purpose: 'technical' }),
			channel({ id: 'a', label: 'X (Design)', purpose: 'technical' }),
		]);
		expect(out.map((c) => c.id)).toEqual(['a', 'b']);
	});

	it('does not mutate its input', () => {
		const input = [
			channel({ id: 'o', purpose: 'other' }),
			channel({ id: 'r', purpose: 'recruitment' }),
		];
		const snapshot = input.map((c) => c.id);
		selectPublishedChannels(input);
		expect(input.map((c) => c.id)).toEqual(snapshot);
	});
});

describe('countUnpublishedChannels', () => {
	it('counts the owner switch, not a clock', () => {
		expect(countUnpublishedChannels([channel({ active: true }), channel({ active: false })])).toBe(
			1,
		);
	});
});

describe('Channel record validity (fail-closed)', () => {
	const file = (overrides: Partial<Channel>) => ({
		channels: [channel(overrides)],
	});

	it('accepts a well-formed record', () => {
		expect(ChannelsFileSchema.safeParse(file({})).success).toBe(true);
	});

	it('rejects a malformed id', () => {
		expect(ChannelsFileSchema.safeParse(file({ id: 'X Tech' })).success).toBe(false);
	});

	it('rejects a non-http(s) URL', () => {
		expect(ChannelsFileSchema.safeParse(file({ url: 'mailto:x@example.com' })).success).toBe(false);
	});

	it('rejects a plain-http URL — a published route is https', () => {
		expect(ChannelsFileSchema.safeParse(file({ url: 'http://example.com' })).success).toBe(false);
	});

	it('rejects an empty label', () => {
		expect(ChannelsFileSchema.safeParse(file({ label: '' })).success).toBe(false);
	});

	it('rejects an unknown service', () => {
		// @ts-expect-error — the closed vocabulary is the point of the test.
		expect(ChannelsFileSchema.safeParse(file({ service: 'myspace' })).success).toBe(false);
	});

	it('rejects an unknown purpose', () => {
		// @ts-expect-error — the closed vocabulary is the point of the test.
		expect(ChannelsFileSchema.safeParse(file({ purpose: 'sales' })).success).toBe(false);
	});

	it('rejects a record with no purpose at all (a route with no stated reason)', () => {
		const { purpose: _purpose, ...withoutPurpose } = channel();
		expect(ChannelsFileSchema.safeParse({ channels: [withoutPurpose] }).success).toBe(false);
	});

	it('strips $-metadata instead of listing it', () => {
		const parsed = ChannelsFileSchema.safeParse({
			$comment: 'operator note',
			channels: [{ ...channel(), $note: 'why this route exists' }],
		});
		expect(parsed.success).toBe(true);
		expect(Object.keys(parsed.data?.channels[0] ?? {})).not.toContain('$note');
	});

	it('keeps no date field on a channel — the model has no clock', () => {
		const parsed = ChannelsFileSchema.safeParse(file({}));
		expect(parsed.success).toBe(true);
		expect(Object.keys(parsed.data?.channels[0] ?? {})).not.toContain('verified_at');
	});
});

describe('closed vocabularies', () => {
	it('PurposeSchema rejects an unknown purpose', () => {
		expect(PurposeSchema.safeParse('sales').success).toBe(false);
	});

	it('ServiceSchema accepts the services a published route can live on', () => {
		for (const service of ['x', 'linkedin', 'github', 'booth', 'youtube'] as const) {
			expect(ServiceSchema.safeParse(service).success).toBe(true);
		}
	});
});

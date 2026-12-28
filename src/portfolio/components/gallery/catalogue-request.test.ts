import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchCatalogueStart } from './catalogue-request.ts';

const url = 'https://example.com/catalogue?cursor=null';
const options = { method: 'GET', headers: { Accept: 'application/json' } };

describe('the first public catalogue read', () => {
	afterEach(() => vi.unstubAllGlobals());

	it.each([502, 503, 504, 'network'])(
		'recovers once from %s using the original request',
		async (failure) => {
			const data = Response.json({ projects: [], nextCursor: null });
			const request = vi.fn().mockResolvedValue(data);
			if (typeof failure === 'number')
				request.mockResolvedValueOnce(new Response('gateway', { status: failure }));
			else request.mockRejectedValueOnce(new TypeError('failed to fetch'));
			vi.stubGlobal('fetch', request);
			expect(await fetchCatalogueStart(url, options)).toBe(data);
			expect(request.mock.calls).toEqual([
				[url, options],
				[url, options],
			]);
		},
	);

	it.each([200, 400, 401, 403, 404, 429, 500])(
		'leaves an application response (%d) alone',
		async (status) => {
			const data = Response.json({ projects: [], nextCursor: null }, { status });
			const request = vi.fn().mockResolvedValue(data);
			vi.stubGlobal('fetch', request);
			expect(await fetchCatalogueStart(url, options)).toBe(data);
			expect(request).toHaveBeenCalledOnce();
		},
	);

	it('does not show a gateway message, fabricate an empty list or keep retrying', async () => {
		const request = vi.fn(async () => new Response('do not expose', { status: 503 }));
		vi.stubGlobal('fetch', request);
		await expect(fetchCatalogueStart(url, options)).rejects.toThrow(
			/^Portfolio catalogue unavailable$/,
		);
		expect(request).toHaveBeenCalledTimes(2);
	});

	it('respects Retry-After and never repeats an unrelated method', async () => {
		const response = new Response(null, { status: 503, headers: { 'Retry-After': '45' } });
		const request = vi.fn().mockResolvedValue(response);
		vi.stubGlobal('fetch', request);
		await expect(fetchCatalogueStart(url, options)).rejects.toThrow('unavailable');
		expect(request).toHaveBeenCalledOnce();
		expect(await fetchCatalogueStart(url, { method: 'POST' })).toBe(response);
		expect(request).toHaveBeenCalledTimes(2);
	});

	it('never revives an abandoned navigation even if abort looks like a transport failure', async () => {
		const controller = new AbortController();
		const request = vi.fn(async () => {
			controller.abort();
			throw new TypeError('cancelled');
		});
		vi.stubGlobal('fetch', request);
		const read = () => fetchCatalogueStart(url, { ...options, signal: controller.signal });
		await expect(read()).rejects.toThrow('cancelled');
		await expect(read()).rejects.toBeDefined();
		expect(request).toHaveBeenCalledOnce();
	});
});

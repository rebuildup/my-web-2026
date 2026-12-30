import { describe, expect, it } from 'vitest';
import { icon } from './icon.ts';
import { rebuildup } from './rebuildup.ts';
import { samuido } from './samuido.ts';
import { createQartResponse, renderFrame, wantsQart } from './stream.ts';
import { x } from './x.ts';

describe('terminal QR', () => {
	const home = 'https://rebuildup.dev';
	const headers = { 'User-Agent': 'curl/8.14.1', Accept: '*/*' };
	it('only negotiates curl GET on the root', () => {
		expect(wantsQart(new Request(home, { headers }))).toBe(true);
		for (const request of [
			new Request(home),
			new Request(home, { headers: { ...headers, Accept: 'text/html' } }),
			new Request(home, { headers: { ...headers, 'User-Agent': 'Mozilla/5.0' } }),
			new Request(home, { headers, method: 'HEAD' }),
			new Request(home, { headers, method: 'POST' }),
			new Request(`${home}/api/v1/health`, { headers }),
			new Request(`${home}/about`, { headers }),
		])
			expect(wantsQart(request)).toBe(false);
	});
	it.each([icon, x, samuido, rebuildup].map((frames, index) => ({ frames, index })))(
		'keeps design $index for the connection',
		async ({ frames, index }) => {
			const response = createQartResponse(() => (index + 0.5) / 4);
			expect(response.headers.get('cache-control')).toContain('no-store');
			expect(response.headers.get('vary')).toBe('User-Agent, Accept');
			expect(response.headers.get('content-type')).toContain('text/plain');
			const reader = response.body?.getReader();
			if (!reader) throw Error('Missing stream');
			const decoder = new TextDecoder();
			const url = index === 1 ? 'https://x.com/361do_sleep' : home;
			expect(decoder.decode((await reader.read()).value)).toBe(
				`samuido  /  ${url}\r\n${renderFrame(frames[0])}`,
			);
			expect(decoder.decode((await reader.read()).value)).toBe(`\x1b[25A${renderFrame(frames[1])}`);
			const pending = reader.read();
			await reader.cancel();
			expect((await pending).done).toBe(true);
			expect(frames.length).toBe(164);
			expect(new Set(frames).size).toBe(164);
			for (const frame of frames) expect(atob(frame).length).toBe(211);
		},
	);
});

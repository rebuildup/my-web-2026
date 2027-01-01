import { icon } from './icon.ts';
import { rebuildup } from './rebuildup.ts';
import { samuido } from './samuido.ts';
import { x } from './x.ts';

const home = 'https://rebuildup.dev';
const designs = [
	{ frames: icon, url: home },
	{ frames: x, url: 'https://x.com/361do_sleep' },
	{ frames: samuido, url: home },
	{ frames: rebuildup, url: home },
];
const encoder = new TextEncoder();
const size = 41;
const margin = 4;
const columns = size + 2 * margin;
const rows = Math.ceil(columns / 2);
const ink = '\x1b[38;2;0;0;0;48;2;255;255;255m';

export function wantsQart(request: Request): boolean {
	const accept = request.headers.get('accept');
	return (
		request.method === 'GET' &&
		new URL(request.url).pathname === '/' &&
		/^curl\/\d/i.test(request.headers.get('user-agent') ?? '') &&
		(accept === '*/*' || accept === 'text/plain' || accept === null)
	);
}

// Each fixed-size cell carries the top and bottom bits in one terminal column.
export function renderFrame(encoded: string): string {
	const data = atob(encoded);
	function bit(x: number, y: number) {
		if (x < 0 || y < 0 || x >= size || y >= size) return 0;
		const offset = y * size + x;
		return (data.charCodeAt(offset >> 3) >> (7 - (offset & 7))) & 1;
	}
	let output = '';
	for (let y = -margin; y < size + margin; y += 2) {
		output += ink;
		for (let x = -margin; x < size + margin; x++) {
			output += ' ▀▄█'.charAt(bit(x, y) + 2 * bit(x, y + 1));
		}
		output += '\x1b[0m\r\n';
	}
	return output;
}

export function createQartResponse(random = Math.random): Response {
	const { frames, url } = designs[Math.floor(random() * designs.length)];
	let index = 0;
	let first = true;
	let cancelDelay: (() => void) | undefined;
	let stopped = false;
	const stream = new ReadableStream<Uint8Array>(
		{
			async pull(controller) {
				if (!first) {
					await new Promise<void>((resolve) => {
						const timer = setTimeout(resolve, 100);
						cancelDelay = () => {
							clearTimeout(timer);
							resolve();
						};
					});
					cancelDelay = undefined;
				}
				if (stopped) return;
				const prefix = first ? `samuido  /  ${url}\r\n` : `\x1b[${rows}A`;
				controller.enqueue(encoder.encode(prefix + renderFrame(frames[index])));
				first = false;
				index = (index + 1) % frames.length;
			},
			cancel() {
				stopped = true;
				cancelDelay?.();
			},
		},
		{ highWaterMark: 0 },
	);
	return new Response(stream, {
		headers: {
			'Content-Type': 'text/plain; charset=utf-8',
			'Cache-Control': 'private, no-store, no-transform',
			Vary: 'User-Agent, Accept',
		},
	});
}

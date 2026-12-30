import { SELF } from 'cloudflare:test';
import { beforeAll, describe, expect, it } from 'vitest';
import manifest from '../../../src/tools/manifest.json';

const EMBEDDED_MEDIA = /<(iframe|video|audio)\b/i;
const TOOL_ARTIFACT_PATHS = manifest.tools.flatMap(({ delivery }) =>
	delivery.kind === 'same_origin_static' && typeof delivery.artifact_path === 'string'
		? [delivery.artifact_path]
		: [],
);

async function fetchMarkup(path: string) {
	const response = await SELF.fetch(`https://example.com${path}`, { redirect: 'manual' });
	expect(response.status, path).toBe(200);
	return (await response.text()).replace(/<script\b[\s\S]*?<\/script>/gi, '');
}

let home: string;
let toolsIndex: string;
let toolShell: string;

beforeAll(async () => {
	home = await fetchMarkup('/');
	toolsIndex = await fetchMarkup('/tools');
	toolShell = await fetchMarkup('/tools/text-counter');
});

describe('lazy media / iframe contract (Issue #487)', () => {
	it('the source manifest includes Text Counter and withheld artifact paths', () => {
		expect(TOOL_ARTIFACT_PATHS).toContain('/tools/text-counter/app');
		expect(TOOL_ARTIFACT_PATHS).toContain('/tools/prototype/app');
	});

	it('home mounts no iframe / video / audio and references no Tool artifact', () => {
		expect(home).not.toMatch(EMBEDDED_MEDIA);
		for (const path of TOOL_ARTIFACT_PATHS) expect(home).not.toContain(path);
	});

	it('home emits no preload / prefetch hint for a Tool artifact', () => {
		for (const [hint] of home.matchAll(/<link\b[^>]*>/gi)) {
			for (const path of TOOL_ARTIFACT_PATHS) expect(hint).not.toContain(path);
		}
	});

	it('every home image uses an explicit loading mode', () => {
		const images = [...home.matchAll(/<img\b[^>]*>/gi)];
		expect(images.length).toBeGreaterThan(0);
		for (const [image] of images) expect(image).toMatch(/\sloading="(lazy|eager)"/);
	});

	it('home renders an accessible counter without requesting digit images', () => {
		expect(home).toContain('data-testid="home-access-tile"');
		expect(home).toMatch(/aria-label="[^"]*(page views|counter disabled)"/);
		expect(home).not.toMatch(/src="[^"]*\/\d\.webp(?:\?|"|&)/i);
	});

	it('Text Counter mounts its same-origin iframe eagerly, without a sandbox or grant', () => {
		const frames = toolShell.match(/<iframe\b[^>]*>/gi) ?? [];
		expect(frames).toHaveLength(1);
		expect(frames[0]).toContain('src="/tools/text-counter/app/index.html"');
		expect(frames[0]).toContain('referrerPolicy="no-referrer"');
		expect(frames[0]).not.toMatch(/sandbox=|loading="lazy"|allow="[^"]*microphone/);
		expect(toolShell).not.toMatch(/<(video|audio)\b/i);
	});

	it('the Tool index links to the selected shell, never a bundle', () => {
		expect(toolsIndex).toContain('href="/tools/text-counter"');
		expect(toolsIndex).not.toMatch(EMBEDDED_MEDIA);
		for (const path of TOOL_ARTIFACT_PATHS) expect(toolsIndex).not.toContain(path);
	});
});

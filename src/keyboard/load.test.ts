import { describe, expect, it } from 'vitest';
import { KEYBOARD_SOURCES } from './index.ts';
import { loadKeyboardPage, validateManifest } from './load.ts';
import { KEYBOARD_STALE_AFTER_DAYS, type KeyboardManifest } from './types.ts';

const SYNCED_AT = Date.parse(KEYBOARD_SOURCES.manifest.syncedAt);
const DAY = 24 * 60 * 60 * 1_000;

function manifestClone(): KeyboardManifest {
	return JSON.parse(JSON.stringify(KEYBOARD_SOURCES.manifest)) as KeyboardManifest;
}

describe('keyboard manifest — provenance allowlist', () => {
	it('accepts the committed manifest', () => {
		expect(validateManifest(KEYBOARD_SOURCES.manifest)).toEqual({ ok: true, codes: [] });
	});

	it('rejects a branch name where a commit SHA is required', () => {
		const manifest = manifestClone();
		const mutated = {
			...manifest,
			sources: manifest.sources.map((entry) =>
				entry.id === 'win-kanata'
					? { ...entry, ref: 'main', url: entry.url.replace(entry.ref, 'main') }
					: entry,
			),
		};
		expect(validateManifest(mutated).codes).toContain('source-ref');
	});

	it('rejects a URL that does not match the recorded repository / ref / path', () => {
		const manifest = manifestClone();
		const mutated = {
			...manifest,
			sources: manifest.sources.map((entry) =>
				entry.id === 'onishi-json' ? { ...entry, url: 'https://example.com/onishi.json' } : entry,
			),
		};
		expect(validateManifest(mutated).codes).toContain('source-url');
	});

	it('rejects an unknown repository or path', () => {
		const manifest = manifestClone();
		const mutated = {
			...manifest,
			sources: manifest.sources.map((entry) =>
				entry.id === 'onishi-json'
					? {
							...entry,
							'repository': 'someone/else',
							path: 'private/onishi.json',
						}
					: entry,
			),
		};
		const codes = validateManifest(mutated).codes;
		expect(codes).toContain('source-repository');
		expect(codes).toContain('source-path');
	});

	it('rejects a missing source', () => {
		const manifest = manifestClone();
		const mutated = {
			...manifest,
			sources: manifest.sources.filter((entry) => entry.id !== 'mac-kanata'),
		};
		expect(validateManifest(mutated).codes).toContain('missing-source');
	});

	it('rejects an adoption ref that disagrees with the macOS source', () => {
		const manifest = manifestClone();
		const mutated = {
			...manifest,
			adoptions: manifest.adoptions.map((adoption) =>
				adoption.sourceId === 'mac-kanata'
					? { ...adoption, declaredRef: '0'.repeat(40) }
					: adoption,
			),
		};
		expect(validateManifest(mutated).codes).toContain('adoption-ref');
	});

	it('rejects a Windows adoption declared by the macOS installer', () => {
		const manifest = manifestClone();
		const mutated = {
			...manifest,
			adoptions: manifest.adoptions.map((adoption) => ({
				...adoption,
				declaredBySourceId: 'pc-setup-install',
			})),
		};
		expect(validateManifest(mutated).codes).toContain('adoption-declared-by');
	});

	it('rejects the old Windows path even if its URL agrees', () => {
		const manifest = manifestClone();
		const mutated = {
			...manifest,
			sources: manifest.sources.map((entry) =>
				entry.id === 'win-kanata'
					? {
							...entry,
							path: 'win/kay-map.kbd',
							url: entry.url.replace(entry.path, 'win/kay-map.kbd'),
						}
					: entry,
			),
		};
		expect(validateManifest(mutated).codes).toContain('source-path');
	});

	it('rejects duplicate source ids and installers from a different pc-setup commit', () => {
		const manifest = manifestClone();
		const sources = manifest.sources.map((entry) =>
			entry.id === 'pc-setup-win-install'
				? { ...entry, ref: '0'.repeat(40), url: entry.url.replace(entry.ref, '0'.repeat(40)) }
				: entry,
		);
		expect(validateManifest({ ...manifest, sources: sources.concat(sources) }).codes).toEqual([
			'duplicate-source',
			'installer-ref',
		]);
	});

	it('rejects an unparsable sync timestamp', () => {
		const manifest = manifestClone();
		const mutated = { ...manifest, syncedAt: 'not-a-date' };
		expect(validateManifest(mutated).codes).toContain('synced-at');
	});
});

describe('keyboard page state', () => {
	it('returns ready and fresh at the sync instant', async () => {
		const data = await loadKeyboardPage(KEYBOARD_SOURCES, SYNCED_AT);
		expect(data.status).toBe('ready');
		if (data.status !== 'ready') return;
		expect(data.freshness).toBe('fresh');
		expect(data.ageDays).toBe(0);
		expect(data.staleAfterDays).toBe(KEYBOARD_STALE_AFTER_DAYS);
		expect(data.catalog.platforms).toHaveLength(2);
	});

	it('keeps rendering the last good diagram but marks it stale', async () => {
		const data = await loadKeyboardPage(
			KEYBOARD_SOURCES,
			SYNCED_AT + (KEYBOARD_STALE_AFTER_DAYS + 1) * DAY,
		);
		expect(data.status).toBe('ready');
		if (data.status !== 'ready') return;
		expect(data.freshness).toBe('stale');
		expect(data.ageDays).toBe(KEYBOARD_STALE_AFTER_DAYS + 1);
	});

	it('returns unavailable when the manifest provenance is invalid', async () => {
		const manifest = manifestClone();
		const data = await loadKeyboardPage(
			{
				...KEYBOARD_SOURCES,
				manifest: { ...manifest, syncedAt: 'not-a-date' },
			},
			SYNCED_AT,
		);
		expect(data.status).toBe('unavailable');
		if (data.status !== 'unavailable') return;
		expect(data.reason).toBe('invalid-manifest');
		expect(data.detailCodes).toContain('synced-at');
	});

	it('never puts manifest content into the public failure detail', async () => {
		const manifest = manifestClone();
		const data = await loadKeyboardPage(
			{
				...KEYBOARD_SOURCES,
				manifest: {
					...manifest,
					sources: manifest.sources.map((entry) => ({
						...entry,
						url: 'https://example.com/private',
					})),
				},
			},
			SYNCED_AT,
		);
		expect(data.status).toBe('unavailable');
		if (data.status !== 'unavailable') return;
		const rendered = JSON.stringify(data);
		expect(rendered).not.toContain('example.com');
		expect(data.detailCodes.every((code) => /^[a-z-]+$/.test(code))).toBe(true);
	});

	it('rejects bundled bytes that do not match the measured length', async () => {
		const data = await loadKeyboardPage(
			{
				...KEYBOARD_SOURCES,
				macKanata: '(defsrc esc)',
				winKanata: '(defsrc esc)',
			},
			SYNCED_AT,
		);
		expect(data).toMatchObject({
			status: 'unavailable',
			reason: 'invalid-manifest',
			detailCodes: ['source-bytes-mismatch'],
		});
	});

	it('rejects same-length changes to the bundled bytes', async () => {
		const winKanata = KEYBOARD_SOURCES.winKanata.replace('Windows / JIS', 'windows / JIS');
		expect(winKanata).not.toBe(KEYBOARD_SOURCES.winKanata);
		const data = await loadKeyboardPage({ ...KEYBOARD_SOURCES, winKanata }, SYNCED_AT);
		expect(data).toMatchObject({
			status: 'unavailable',
			reason: 'invalid-manifest',
			detailCodes: ['source-digest-mismatch'],
		});
	});
});

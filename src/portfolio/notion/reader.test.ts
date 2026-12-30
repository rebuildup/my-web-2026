import { describe, expect, it } from 'vitest';
import { isPublishedProject } from '../../i18n/router/publication.ts';
import { parseSnapshot } from './contract.ts';
import { publicProjects } from './publish.ts';
import { isPublishedNotionMediaKey, notionProjects } from './reader.ts';
import snapshotDocument from './snapshot.json';

describe('bundled portfolio publication', () => {
	const source = publicProjects(parseSnapshot(snapshotDocument));

	it('publishes all and only the selected public records', () => {
		expect(
			notionProjects()
				.map((project) => project.slug)
				.sort(),
		).toEqual(['reel-2025', 'ube-kosen-map', 'ugoita']);
		expect(source.some((project) => project.slug === 'multislicer')).toBe(true);
	});

	it('approves snapshot-only media and rejects keys exclusive to withheld records', () => {
		const selectedKeys = new Set(
			source
				.filter((project) => isPublishedProject(project.slug))
				.flatMap((project) => project.media.map((media) => media.r2Key)),
		);
		const withheldOnly = source
			.filter((project) => !isPublishedProject(project.slug))
			.flatMap((project) => project.media.map((media) => media.r2Key))
			.filter((key) => !selectedKeys.has(key));
		expect([...selectedKeys].some((key) => key.startsWith('portfolio/notion/'))).toBe(true);
		expect([...selectedKeys].some((key) => key.startsWith('portfolio/ugoita/'))).toBe(true);
		expect(withheldOnly.length).toBeGreaterThan(0);
		for (const key of selectedKeys) expect(isPublishedNotionMediaKey(key)).toBe(true);
		for (const key of withheldOnly) expect(isPublishedNotionMediaKey(key)).toBe(false);
	});
});

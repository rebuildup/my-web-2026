import { describe, expect, it } from 'vitest';
import { isPublishedProject } from '../../i18n/router/publication.ts';
import { homeWorks } from '../data/selected.ts';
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
		).toEqual(['ido-bata-server-bot', 'reel-2025', 'ube-kosen-map', 'ugoita']);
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

	it('uses release order for Home rather than CMS pins while requiring public visibility', () => {
		const projects = source.map((project) => ({
			...project,
			pinned: project.slug === 'multislicer',
		}));
		expect(homeWorks(projects).map((project) => project.slug)).toEqual([
			'ube-kosen-map',
			'ido-bata-server-bot',
			'reel-2025',
			'ugoita',
		]);
		const unlisted = projects.map((project) =>
			project.slug === 'ube-kosen-map' ? { ...project, visibility: 'unlisted' as const } : project,
		);
		expect(homeWorks(unlisted).map((project) => project.slug)).toEqual([
			'ido-bata-server-bot',
			'reel-2025',
			'ugoita',
		]);
	});
});

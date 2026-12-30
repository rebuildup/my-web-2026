import { describe, expect, it } from 'vitest';
import { isPublishedPage, isPublishedProject, isPublishedTool } from './publication.ts';

describe('release publication', () => {
	it.each([
		'/',
		'/about/',
		'/%61bOuT/',
		'/portfolio',
		'/links',
		'/contact',
		'/privacy',
		'/tools',
		'/tools/text-counter',
		'/portfolio/ube-kosen-map',
		'/portfolio/reel-2025',
		'/portfolio/ugoita',
	])('publishes %s as a document', (path) => {
		expect(isPublishedPage(path)).toBe(true);
	});

	it.each([
		'/design-system',
		'/now',
		'/ACTIVITY',
		'/%73tack/',
		'/keyboard',
		'/projects/dotfiles',
		'/commission',
		'/portfolio/prototype',
		'/portfolio/ido-bata-server-bot',
		'/portfolio/ugoita/extra',
		'/tools/prototype',
		'/tools/pomodoro',
		'/tools/prototype/app/index.html',
		'/tools/text-counter/app/',
		'/admin/login',
	])('does not publish %s as a document', (path) => {
		expect(isPublishedPage(path)).toBe(false);
	});

	it('only selects the named project and tool slugs', () => {
		expect(isPublishedProject('ube-kosen-map')).toBe(true);
		expect(isPublishedProject('prototype')).toBe(false);
		expect(isPublishedTool('text-counter')).toBe(true);
		expect(isPublishedTool('prototype')).toBe(false);
	});
});

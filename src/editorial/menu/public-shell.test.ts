import { describe, expect, it } from 'vitest';
import { PUBLIC_SHELL_ROUTES, isPublicShellPath, publicSkipTarget } from './public-shell.ts';

describe('isPublicShellPath — which paths use the public reading frame', () => {
	it('accepts every documented public reading surface', () => {
		for (const route of PUBLIC_SHELL_ROUTES) {
			expect(isPublicShellPath(route), route).toBe(true);
		}
	});

	it('accepts published portfolio details and excludes withheld surfaces', () => {
		expect(isPublicShellPath('/portfolio/ube-kosen-map')).toBe(true);
		expect(isPublicShellPath('/portfolio/aurorae')).toBe(false);
		expect(isPublicShellPath('/projects/dotfiles')).toBe(false);
	});

	it('accepts a trailing slash (a shared URL is still the same page)', () => {
		expect(isPublicShellPath('/about/')).toBe(true);
		expect(isPublicShellPath('/portfolio/ube-kosen-map/')).toBe(true);
	});

	it('reads encoded routes and case as the router does', () => {
		expect(isPublicShellPath('/%61bOuT/')).toBe(true);
		expect(isPublicShellPath('/%61dmin/')).toBe(false);
	});

	it.each([
		'/about/extra',
		'/projects',
		'/projects/unknown',
		'/portfolio/a/b',
		'/tools/a/',
		'/tools//',
	])('excludes unregistered paths such as %s', (path) => {
		expect(isPublicShellPath(path)).toBe(false);
	});

	it('excludes Home — it renders its own hero and no shared header', () => {
		expect(isPublicShellPath('/')).toBe(false);
	});

	it('excludes every admin path', () => {
		expect(isPublicShellPath('/admin')).toBe(false);
		expect(isPublicShellPath('/admin/login')).toBe(false);
		expect(isPublicShellPath('/admin/invitations')).toBe(false);
	});

	it('excludes a Tool page — its chrome depends on the Tool at render time', () => {
		expect(isPublicShellPath('/tools')).toBe(true);
		expect(isPublicShellPath('/tools/prototype')).toBe(false);
		expect(isPublicShellPath('/tools/text-counter')).toBe(false);
	});

	it('fails closed for an unclassified path', () => {
		expect(isPublicShellPath('/not-a-route')).toBe(false);
		expect(isPublicShellPath('/aboutx')).toBe(false);
		expect(isPublicShellPath('')).toBe(false);
	});

	it('never matches a prefix without the `/` separator', () => {
		expect(isPublicShellPath('/portfolioxyz')).toBe(false);
		expect(isPublicShellPath('/contact-me')).toBe(false);
	});

	it('does not list admin or Home in the roster', () => {
		expect(PUBLIC_SHELL_ROUTES).not.toContain('/');
		for (const route of PUBLIC_SHELL_ROUTES) {
			expect(route.startsWith('/admin')).toBe(false);
		}
	});
});

describe('publicSkipTarget — where the shared skip link lands', () => {
	it('keeps the authored targets of the non-default landmarks', () => {
		expect(publicSkipTarget('/about')).toBe('#about-main');
		expect(publicSkipTarget('/about/')).toBe('#about-main');
		expect(publicSkipTarget('/portfolio/ube-kosen-map')).toBe('#portfolio-detail');
		expect(publicSkipTarget('/portfolio/reel-2025/')).toBe('#portfolio-detail');
	});

	it('defaults every other shell member to main', () => {
		for (const route of PUBLIC_SHELL_ROUTES) {
			if (route === '/about' || route.startsWith('/portfolio/')) continue;
			expect(publicSkipTarget(route), route).toBe('#main');
		}
		expect(publicSkipTarget('/portfolio')).toBe('#main');
	});
});

import { describe, expect, it } from 'vitest';
import { PUBLIC_SHELL_ROUTES, isPublicShellPath } from './public-shell.ts';

/**
 * Persistent public shell — membership predicate (Issue #1616).
 *
 * The owner's production review asked for a header that is mounted ONCE and
 * survives an internal transition. That makes "which paths belong to the
 * shell" a contract, and the contract has three deliberate exclusions
 * that are easy to break by accident:
 *
 *   - `/` — Home owns its own hero and renders no shared header, so the
 *     root must not push one onto it.
 *   - `/admin/**` — a different chrome, never the public shell.
 *   - `/tools/<slug>` — the Tool page decides at render time whether it
 *     shows chrome (an embeddable Tool renders none, Issue #911). Only
 *     the `/tools` index belongs to the shell.
 *
 * The predicate also fails CLOSED: an unclassified path (a 404, a route
 * nobody added here) gets no shell. A denylist would invent a header for
 * every future route, which is the failure this test exists to prevent.
 */

describe('isPublicShellPath — which paths own the persistent header', () => {
	it('accepts every documented public reading surface', () => {
		for (const route of PUBLIC_SHELL_ROUTES) {
			expect(isPublicShellPath(route), route).toBe(true);
		}
	});

	it('accepts descendants of a prefix route', () => {
		expect(isPublicShellPath('/portfolio/aurorae')).toBe(true);
		expect(isPublicShellPath('/projects/dotfiles')).toBe(true);
	});

	it('accepts a trailing slash (a shared URL is still the same page)', () => {
		expect(isPublicShellPath('/about/')).toBe(true);
		expect(isPublicShellPath('/portfolio/aurorae/')).toBe(true);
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

import { normaliseRouterPathname } from '../../i18n/router/path.ts';
import selection from '../../i18n/router/publication.json';
import { isPublishedPage } from '../../i18n/router/publication.ts';

/**
 * Reading surfaces share Home's horizontal coordinates. Home supplies
 * its own frame. Admin, unknown paths and standalone tools keep theirs.
 * A portfolio detail is the only dynamic member of the reading shell.
 */
export const PUBLIC_SHELL_ROUTES: readonly string[] = [...selection.pages, '/tools'].filter(
	isPublicShellPath,
);

export function isPublicShellPath(pathname: string): boolean {
	const path = normaliseRouterPathname(pathname).replace(/\/$/, '');
	return path !== '' && !path.startsWith('/tools/') && isPublishedPage(pathname);
}

/**
 * Where the shared skip link lands on a public-shell path. The shell
 * renders one SkipLink before the header for every member, so the
 * per-page anchors keep their authored targets: `/about` skips to its
 * `about-main` landmark, a published portfolio detail skips to the
 * `portfolio-detail` article inside `main`, and every other member
 * skips to `main`.
 */
export function publicSkipTarget(pathname: string): string {
	const path = normaliseRouterPathname(pathname).replace(/\/$/, '');
	if (path === '/about') return '#about-main';
	if (/^\/portfolio\/[^/]+$/.test(path)) return '#portfolio-detail';
	return '#main';
}

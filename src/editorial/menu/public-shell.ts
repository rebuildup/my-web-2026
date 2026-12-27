import { normaliseRouterPathname } from '../../i18n/router/path.ts';

/**
 * Reading surfaces share Home's horizontal coordinates. Home supplies
 * its own frame. Admin, unknown paths and standalone tools keep theirs.
 * A portfolio detail is the only dynamic member of the reading shell.
 */
export const PUBLIC_SHELL_ROUTES: readonly string[] = [
	'/about',
	'/activity',
	'/commission',
	'/contact',
	'/design-system',
	'/keyboard',
	'/links',
	'/now',
	'/portfolio',
	'/privacy',
	'/projects/dotfiles',
	'/stack',
	'/tools',
];

export function isPublicShellPath(pathname: string): boolean {
	const path = normaliseRouterPathname(pathname).replace(/\/$/, '');
	return PUBLIC_SHELL_ROUTES.includes(path) || /^\/portfolio\/[^/]+$/.test(path);
}

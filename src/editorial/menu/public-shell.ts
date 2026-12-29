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

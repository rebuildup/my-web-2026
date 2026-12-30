import { normaliseRouterPathname } from './path.ts';
import selection from './publication.json' with { type: 'json' };

export function isPublishedProject(slug: string): boolean {
	return selection.projects.includes(slug);
}

export function isPublishedTool(slug: string): boolean {
	return selection.tools.includes(slug);
}

export function isPublishedPage(pathname: string): boolean {
	const path = normaliseRouterPathname(pathname).replace(/\/$/, '') || '/';
	if (selection.pages.includes(path)) return true;
	if (path === '/tools') return selection.tools.length > 0;
	if (path.startsWith('/tools/')) return isPublishedTool(path.slice('/tools/'.length));
	return path.startsWith('/portfolio/') && isPublishedProject(path.slice('/portfolio/'.length));
}

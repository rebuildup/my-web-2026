import selection from '../../i18n/router/publication.json';
import type { PortfolioProject } from './schema.ts';

export const SELECTED_WORK_SLUGS: readonly string[] = selection.projects;

/**
 * Resolve the selection against a project collection, preserving the
 * authored order and skipping slugs absent from the supplied collection.
 * Returns at most `limit` entries (default: the whole selection).
 */
export function resolveSelectedWorks(
	projects: readonly PortfolioProject[],
	limit?: number,
): PortfolioProject[] {
	const bySlug = new Map(projects.map((project) => [project.slug, project]));
	const resolved: PortfolioProject[] = [];
	for (const slug of SELECTED_WORK_SLUGS) {
		const project = bySlug.get(slug);
		if (project) resolved.push(project);
		if (limit !== undefined && resolved.length >= limit) break;
	}
	return resolved;
}

export function homeWorks(projects: readonly PortfolioProject[]) {
	return resolveSelectedWorks(
		projects.filter((p) => p.status === 'published' && p.visibility === 'public'),
	);
}

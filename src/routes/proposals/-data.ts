import { listPortfolioProjects } from '../../portfolio/public';
import type { PortfolioFacet, PortfolioMedia, PortfolioProject } from '../../portfolio/schema';
import { resolveSelectedWorks } from '../../portfolio/selected';
import { FACET_LABEL } from '../../portfolio/vocabulary';

/**
 * Issue #1364 — shared data + helpers for the `/proposals/*`
 * art-direction evaluation surfaces.
 *
 * These modules are PROTOTYPE chrome: they read the same public
 * portfolio catalogue the shipped routes read, through the same
 * server function, so every proposal renders REAL production data
 * (production-readonly dev bindings) and cannot drift onto fixtures.
 * Nothing here is imported by a shipped route.
 */

export const PROPOSAL_SLUGS = ['exhibition', 'kinetic', 'atlas'] as const;
export type ProposalSlug = (typeof PROPOSAL_SLUGS)[number];

export function isProposalSlug(value: string): value is ProposalSlug {
	return (PROPOSAL_SLUGS as readonly string[]).includes(value);
}

export const PROPOSAL_LABEL: Record<ProposalSlug, string> = {
	exhibition: 'A — Exhibition',
	kinetic: 'B — Kinetic',
	atlas: 'C — Atlas',
};

export const PROPOSAL_CONCEPT: Record<ProposalSlug, string> = {
	exhibition: 'media-collage editorial — covers own the page',
	kinetic: 'kinetic typography + Melty as guide',
	atlas: 'data-poetic index — the catalogue as a chart',
};

export interface ProposalData {
	/** Every public project on the first catalogue page (limit 100). */
	projects: readonly PortfolioProject[];
	/** The committed editorial selection, resolved in authored order. */
	selected: readonly PortfolioProject[];
	/** Projects that resolve a cover image URL — the visual roster. */
	withCover: readonly PortfolioProject[];
	mediaCount: number;
	facetCounts: Readonly<Record<PortfolioFacet, number>>;
}

/**
 * One catalogue read serves every proposal surface — the same seam
 * `/` and `/portfolio` use (`listPortfolioProjects`), so the
 * prototypes evaluate the real inventory, not a hand-picked slice.
 */
export async function loadProposalData(): Promise<ProposalData> {
	const page = await listPortfolioProjects({ data: { limit: 100 } });
	const projects = page.projects;
	const selected = resolveSelectedWorks(projects);
	const withCover = projects.filter((p) => coverOf(p)?.url != null);
	const facetCounts: Record<PortfolioFacet, number> = {
		develop: 0,
		video: 0,
		design: 0,
		other: 0,
	};
	let mediaCount = 0;
	for (const project of projects) {
		mediaCount += project.media.length;
		for (const facet of project.facets) facetCounts[facet] += 1;
	}
	return { projects, selected, withCover, mediaCount, facetCounts };
}

/** Cover-or-first media row — the same rule `SelectedWorks` applies. */
export function coverOf(project: PortfolioProject): PortfolioMedia | null {
	return project.media.find((m) => m.isCover) ?? project.media[0] ?? null;
}

/** `2025 — Video production` — delegates to the exhibition band's formatter. */
export { workMeta } from '../../portfolio/components/SelectedWorks';

export { FACET_LABEL };

/** Deterministic 0..1 hash of a slug — the atlas's "coordinate" source. */
export function slugHash(slug: string): number {
	let h = 2166136261;
	for (let i = 0; i < slug.length; i += 1) {
		h ^= slug.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	return (h >>> 0) / 4294967296;
}

/** Two independent 0..1 coordinates derived from the slug hash. */
export function slugPoint(slug: string): { x: number; y: number } {
	const h = slugHash(slug);
	// Mix once more so x and y are not correlated.
	const h2 = slugHash(`${slug}::y`);
	return { x: h, y: h2 };
}

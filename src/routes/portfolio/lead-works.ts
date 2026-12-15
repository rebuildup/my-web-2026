import { CANON_LEAD_WORKS, type CanonLeadRow } from '../../editorial/field-notes/canon';
import type { PortfolioProject } from '../../portfolio/data/schema.ts';

/**
 * Resolve the goal §15 canon's lead works against portfolio rows.
 *
 * The canon fixes WHICH works lead the surfaces, in which order, and
 * WHICH curated work-native material represents each work (goal §15.4:
 * artwork/ticket/MV cover from the work itself rather than a generic
 * website screenshot). The portfolio obligation still validates that
 * the slug is published+public when rows are supplied.
 */
export function resolveCanonLeadWorks(projects: readonly PortfolioProject[]): CanonLeadRow[] {
	const works: CanonLeadRow[] = [];
	for (const canon of CANON_LEAD_WORKS) {
		if (works.length >= 3) break;
		const project = projects.find((row) => row.slug === canon.slug);
		works.push({
			slug: canon.slug,
			title: canon.title,
			shortTitle: canon.shortTitle,
			roleJa: canon.roleJa,
			year: canon.year,
			descriptionJa: canon.descriptionJa,
			mediumJa: canon.mediumJa,
			evidenceSummaryJa: canon.evidenceSummaryJa,
			materialCaption: canon.material.caption,
			// Goal §15.4: always lead with the curated work-native material
			// (multislicer-artwork.webp / festival-ticket.webp / seishun.webp)
			// rather than a full-page website screenshot.
			coverUrl: canon.material.src,
			coverAlt: canon.material.alt || project?.title || canon.title,
			coverWidth: canon.material.width,
			coverHeight: canon.material.height,
			actions: canon.actions,
		});
	}
	return works;
}

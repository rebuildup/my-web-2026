import { CANON_LEAD_WORKS, type CanonLeadRow } from '../../editorial/field-notes/canon';
import type { PortfolioProject } from '../../portfolio/schema';

/**
 * Resolve the goal §15 canon's lead works against portfolio rows.
 *
 * The canon fixes WHICH works lead the surfaces and in which order;
 * this resolver only binds each canon entry to the row the portfolio
 * obligation resolved (`published` + `public` boundary inherited) —
 * title from the record, cover from the record's media. A canon slug
 * whose row (or cover) does not resolve falls back to the canon's own
 * committed material — the plate is never a broken frame, and the
 * canon order, not the row order, is the display order.
 *
 * Every proposal branch resolves its surfaces through THIS module so
 * the three candidates cannot drift into different selections, orders
 * or copies (goal §15.2: 全案が同じ選定・同じ順序・同じコピー・同じ
 * 根拠を使う).
 */
export function resolveCanonLeadWorks(projects: readonly PortfolioProject[]): CanonLeadRow[] {
	const works: CanonLeadRow[] = [];
	for (const canon of CANON_LEAD_WORKS) {
		if (works.length >= 3) break;
		const project = projects.find((row) => row.slug === canon.slug);
		const media = project ? (project.media.find((m) => m.isCover) ?? project.media[0]) : null;
		if (project && media?.url) {
			works.push({
				slug: canon.slug,
				title: project.title,
				roleJa: canon.roleJa,
				year: canon.year,
				descriptionJa: canon.descriptionJa,
				mediumJa: canon.mediumJa,
				materialCaption: canon.material.caption,
				coverUrl: media.url,
				coverAlt: media.alt || project.title,
				coverWidth: media.width,
				coverHeight: media.height,
			});
		} else {
			works.push({
				slug: canon.slug,
				title: canon.title,
				roleJa: canon.roleJa,
				year: canon.year,
				descriptionJa: canon.descriptionJa,
				mediumJa: canon.mediumJa,
				materialCaption: canon.material.caption,
				coverUrl: canon.material.src,
				coverAlt: canon.material.alt,
				coverWidth: canon.material.width,
				coverHeight: canon.material.height,
			});
		}
	}
	return works;
}

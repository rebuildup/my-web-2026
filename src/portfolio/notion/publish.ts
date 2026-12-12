import { isFacetDerivedRole } from '../data/kind-labels.ts';
import type {
	PortfolioFacet,
	PortfolioLink,
	PortfolioMedia,
	PortfolioProject,
} from '../data/schema.ts';
import type { NotionMedia, NotionRecord, ReadSnapshot } from './contract.ts';

/**
 * Publication and projection for CMS records (Issue #765).
 *
 * `map.ts` says what Notion authoring *is*; this module says what a public
 * caller may *see*. Keeping the two apart is the point of ADR-0018 §2.6:
 * a Notion property is an input, and the decision to publish stays in the
 * repository. Concretely:
 *
 *   * `status`/`visibility` follow the same rule the D1 loader enforces in
 *     SQL (`published` + `public`). A CMS record that says `unlisted` is
 *     never listed, even though its slug would resolve.
 *   * **Rights are reported per asset, not used as a veto (ADR-0019
 *     §2.1).** An image whose offline verdict is not `recorded` is no
 *     longer dropped: the owner decides what is published, and the
 *     repository's job is to say what it knows. The project's
 *     `evidenceStatus` becomes `unreviewed` and the public surface
 *     renders that state next to the image.
 */

/** Does this record belong on a public surface at all? */
export function isPublicRecord(record: NotionRecord): boolean {
	return record.status === 'published' && record.visibility === 'public';
}

/**
 * The media a public surface renders.
 *
 * Every media of a published record is rendered. The rights verdict is
 * NOT a filter any more (ADR-0019 §2.1): dropping an asset because the
 * repository holds no rights record would make the owner's publication
 * decision impossible, and it would hide the very fact the surface has
 * to show. What the verdict decides is the project's `evidenceStatus`,
 * which the surface renders.
 *
 * The ordering is the record's own (`isCover` first, then `displayOrder`),
 * so the cover contract the D1 loader preserves is preserved here too.
 */
export function publishedMedia(record: NotionRecord): readonly NotionMedia[] {
	return record.media.slice().sort((left, right) => {
		if (left.isCover !== right.isCover) return left.isCover ? -1 : 1;
		return left.displayOrder - right.displayOrder;
	});
}

/**
 * What the repository knows about this record's assets.
 *
 * `recorded` is the rights gate's word for "the evidence is in the
 * repository and the gate confirmed it"; `unrecorded` is its word for
 * "there is no rights record". The two axes of ADR-0019 §2.2 are
 * expressed here in the portfolio vocabulary.
 */
export function recordEvidenceStatus(record: NotionRecord): 'reviewed' | 'unreviewed' {
	// An EMPTY media list is not evidence: `every` over an empty array is
	// vacuously true, which would let a record with no assets claim
	// `reviewed` — the exact direction ADR-0019 §2.5.2 forbids ("nothing
	// that is not reviewed is ever labelled as reviewed"). A record whose
	// asset list is empty is a record the repository knows nothing
	// about, so it states `unreviewed`.
	return record.media.length > 0 && record.media.every((media) => media.rights === 'recorded')
		? 'reviewed'
		: 'unreviewed';
}

function toMedia(record: NotionRecord, media: NotionMedia): PortfolioMedia {
	return {
		// Stable across ingests: the page id plus the key names the same asset.
		id: `${record.pageId}:${media.displayOrder}`,
		r2Key: media.r2Key,
		contentType: media.contentType,
		width: media.width,
		height: media.height,
		alt: media.alt,
		caption: media.caption,
		isCover: media.isCover,
		displayOrder: media.displayOrder,
		// Filled by the loader, which owns `composeMediaUrl` and the
		// `MEDIA` binding. A projection must not know an origin.
		url: null,
	};
}

const CURRENT_REPO_RENAMES: Readonly<
	Record<string, { readonly title: string; readonly from: string; readonly to: string }>
> = {
	// GitHub redirected these old repository names to the current Hoxay names.
	// Keep the Notion slugs as stable public routes while exposing current titles
	// and destinations (Issue #1471, checked 2026-12-12).
	'herdr-t3': {
		title: 'hoxay',
		from: 'https://github.com/rebuildup/herdr-t3',
		to: 'https://github.com/rebuildup/hoxay',
	},
	'herdr-plugins': {
		title: 'hoxay-plugins',
		from: 'https://github.com/rebuildup/herdr-plugins',
		to: 'https://github.com/rebuildup/hoxay-plugins',
	},
};

function fallbackLinkLabel(link: NotionRecord['links'][number]): string {
	const hostname = new URL(link.url).hostname.replace(/^www\./, '').toLowerCase();
	if (hostname === 'youtu.be' || hostname.endsWith('youtube.com')) return 'YouTube';
	if (hostname.endsWith('booth.pm')) return 'BOOTH';
	if (hostname === 'github.com') return 'GitHub';
	if (hostname === 'x.com') return 'X';
	if (hostname === 'npmjs.com') return 'npm';
	return {
		repo: 'GitHub repository',
		demo: 'Demo',
		release: 'Release',
		article: 'Article',
		shop: 'Shop',
		video: 'Video',
		other: 'External site',
	}[link.kind];
}

function toLink(link: NotionRecord['links'][number]): PortfolioLink {
	const authoredLabel = link.label?.trim();
	return {
		id: `${link.kind}:${link.displayOrder}`,
		kind: link.kind,
		label:
			authoredLabel && authoredLabel.toLowerCase() !== 'link'
				? authoredLabel
				: fallbackLinkLabel(link),
		url: link.url,
		displayOrder: link.displayOrder,
	};
}

function publicSummary(record: NotionRecord): string {
	switch (record.slug) {
		case 'my-web-2025':
			return 'my-web-2025 は2025年版の個人サイト。portfolio、workshop、Tools、About を統合した旧版で、現行 platform は my-web-2026 です。';
		case 'kosen-fes-2025':
			return '2025年の宇部高専祭公式ウェブサイト。前年から引き継いで制作・公開運用しました。';
		case 'multislicer':
			return 'After Effects 向けの C++ effect plugin。画像をスライスする映像効果を実装しました。';
		default:
			return record.summary;
	}
}

function publicMotivation(record: NotionRecord): string {
	if (record.slug === 'my-web-2025') {
		return 'portfolio、workshop、Tools、About などを一つの site にまとめる方法を試すために構成した。';
	}
	return record.sections.motivation;
}

/**
 * The role a public surface may print, or `null` (Issue #813, #1008).
 *
 * The snapshot's `Role` property carries whatever the authoring side
 * holds, and for the migrated rows that is the legacy facet-derived
 * word (`Video production`, `Development`, …) — a kind of work, not a
 * recorded person role. `isFacetDerivedRole` is the reader-side guard:
 * the snapshot contract has no `role_source` column, so provenance
 * cannot be checked directly and the closed label set is the check.
 * `''` maps to `null` for the same reason the D1 row mapping does:
 * "no role is recorded" is a state, not an empty string.
 */
function recordedRole(record: NotionRecord): string | null {
	const role = record.role;
	if (role === '' || isFacetDerivedRole(role)) return null;
	return role;
}

/**
 * Project a record into the shape the public pages already render.
 *
 * `updatedAt` is Notion's `last_edited_time`, not the ingest instant: the
 * page's ordering and its "last updated" line should move when the author
 * edits, not when the build ran.
 *
 * Only `published` is projected. `archived` is a shipped state in
 * `PORTFOLIO_STATUSES`, but the D1 boundary
 * (`status='published' AND visibility='public'`, `load.ts`) never returns
 * an archived row, so projecting one from the CMS would make the two
 * sources obey different publication rules — and the CMS would be the
 * looser one. `toProject` therefore returns `null` for every state the
 * public list cannot carry, and `isPublicRecord` is the only gate.
 */
/**
 * The CMS records a period as a YEAR (`periodStart` is schema-bounded
 * to 1900–2200, `contract.ts`), while `PortfolioProject.periodStart`
 * is the D1 column's UNIX-ms convention (`migrations/0007_portfolio.sql`).
 * Projecting the year through unchanged made every epoch-ms consumer
 * read `new Date(2024)` — 1970-01-01 — which is how the `/activity`
 * timeline came to print a 1970 placeholder (Issue #1297).
 *
 * The conversion keeps the recorded precision: `Date.UTC(year, 0, 1)`
 * is the same storage convention the D1 rows use — the day component
 * is not a claim (`structured-data.ts` documents that the label, not
 * the epoch value, carries the precision). `periodEnd` converts the
 * same way so the pair stays in one unit.
 */
function periodYearToEpochMs(year: number): number {
	return Date.UTC(year, 0, 1);
}

export function toProject(record: NotionRecord): PortfolioProject | null {
	if (!isPublicRecord(record)) return null;
	const repoRename = CURRENT_REPO_RENAMES[record.slug];
	const correctRepoUrl = (value: string) =>
		repoRename ? value.replaceAll(repoRename.from, repoRename.to) : value;
	const correctProjectLabel = (value: string) =>
		repoRename ? value.replaceAll(record.slug, repoRename.title) : value;
	const correctOptionalProjectLabel = (value: string | null) =>
		value === null ? null : correctProjectLabel(value);
	const role = record.slug === 'kosen-fes-2025' ? '公式サイト制作・運用' : recordedRole(record);
	return {
		id: `notion:${record.pageId}`,
		slug: record.slug,
		title: repoRename?.title ?? record.title,
		summary: publicSummary(record),
		role,
		periodStart: periodYearToEpochMs(record.periodStart),
		periodEnd: record.periodEnd === null ? null : periodYearToEpochMs(record.periodEnd),
		periodLabel: record.periodLabel,
		motivationMd: publicMotivation(record),
		architectureMd: record.sections.architecture,
		constraintsMd: record.sections.constraints,
		implementationMd: record.sections.implementation,
		evidenceMd: repoRename
			? (record.sections.evidence?.replaceAll(repoRename.from, repoRename.to) ?? null)
			: record.sections.evidence,
		retrospectiveMd: record.sections.retrospective,
		facets: record.facets as readonly PortfolioFacet[],
		technologies: record.technologies,
		visibility: record.visibility,
		// `isPublicRecord` already proved status === 'published';
		// state the narrowed value literally rather than casting.
		status: 'published',
		evidenceStatus: recordEvidenceStatus(record),
		pinned: record.pinned,
		displayOrder: record.displayOrder,
		createdAt: Date.parse(record.editedAt),
		updatedAt: Date.parse(record.editedAt),
		links: record.links.map((link) => ({ ...toLink(link), url: correctRepoUrl(link.url) })),
		media: publishedMedia(record).map((media) => {
			const projected = toMedia(record, media);
			return repoRename
				? {
						...projected,
						alt: correctProjectLabel(projected.alt),
						caption: correctOptionalProjectLabel(projected.caption),
					}
				: projected;
		}),
	};
}

/**
 * Every project the snapshot makes public.
 *
 * A snapshot in `unavailable` state still yields its records: the last
 * known content is what the page shows while it says the source could not
 * be reached (ADR-0018 §2.5). The *state* travels separately so the page
 * can say so; it does not silently delete pages a visitor bookmarked.
 */
export function publicProjects(snapshot: ReadSnapshot | null): readonly PortfolioProject[] {
	if (snapshot === null) return [];
	return snapshot.records
		.filter(isPublicRecord)
		.map(toProject)
		.filter((project): project is PortfolioProject => project !== null);
}

/**
 * Is this object key listed as media of a record the CMS makes public?
 *
 * The second half of the `/media/<key>` approval for `portfolio/notion/`
 * keys (Issue #889). The namespace gate answers "may this class of key
 * ever be public"; this answers "is THIS object published right now",
 * with **the same publication rule the page itself uses**
 * (`publicProjects` → `isPublicRecord` → `toProject`), so an image can
 * never be servable while the page that shows it is not.
 *
 * `null` (no snapshot, or one that does not validate) answers `false`:
 * a Worker that cannot read its own publication record publishes nothing,
 * which is the same fail-closed rule `notionProjects` applies.
 */
export function hasPublishedMediaKey(snapshot: ReadSnapshot | null, key: string): boolean {
	if (snapshot === null) return false;
	return publicProjects(snapshot).some((project) =>
		project.media.some((media) => media.r2Key === key),
	);
}

/** The four columns the canonical order is defined over. */
export interface Orderable {
	readonly pinned: boolean;
	readonly displayOrder: number;
	readonly updatedAt: number;
	readonly id: string;
}

/**
 * Ordering key shared with the D1 loader's canonical order
 * (`pinned DESC, display_order ASC, updated_at DESC, id ASC`).
 *
 * Returning a comparable tuple rather than sorting here keeps the merge in
 * `load.ts` the only place that knows how two sources interleave — and
 * makes the comparison testable on its own.
 */
export function orderingKey(project: Orderable): readonly [number, number, number, string] {
	return [project.pinned ? 1 : 0, -project.displayOrder, project.updatedAt, project.id];
}

/** Canonical comparator; negative when `left` sorts before `right`. */
export function compareProjects(left: Orderable, right: Orderable): number {
	const a = orderingKey(left);
	const b = orderingKey(right);
	for (let index = 0; index < 3; index += 1) {
		const difference = (b[index] as number) - (a[index] as number);
		if (difference !== 0) return difference;
	}
	// Issue #998: the tiebreak must agree with the SQL `id ASC` the D1
	// cursor predicate uses — SQLite BINARY is a byte (code-point)
	// comparison, while `localeCompare` applies locale collation that
	// can order punctuation and case differently. A disagreement here
	// would let the merged ordering skip or repeat a row across a page
	// boundary. Code-unit `<`/`>` is the same order for UTF-8 text.
	const leftId = String(a[3]);
	const rightId = String(b[3]);
	if (leftId === rightId) return 0;
	return leftId < rightId ? -1 : 1;
}

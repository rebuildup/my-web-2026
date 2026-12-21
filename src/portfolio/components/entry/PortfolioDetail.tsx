import { css, cx } from '../../../../styled-system/css';
import { PageSection } from '../../../editorial/primitives/blocks/PageSection.tsx';
import { SectionHeading } from '../../../editorial/primitives/blocks/SectionHeading.tsx';
import { SkipLink } from '../../../editorial/primitives/blocks/SkipLink.tsx';
import { Badge } from '../../../editorial/primitives/controls/Badge.tsx';
import { ControlLink } from '../../../editorial/primitives/controls/ControlLink.tsx';
import { TextLink } from '../../../editorial/primitives/feedback/TextLink.tsx';
import { Cluster, listResetClassName } from '../../../editorial/primitives/layout/Flow.tsx';
import { Grid } from '../../../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../../../editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../../../editorial/primitives/media/materialSymbolPaths.ts';
import {
	eyebrowMonoXs,
	eyebrowMonoXsLoose,
	pageTitleFlush,
	rowWrapGap3,
	tagMonoXsCaps,
	vStackGap2,
	vStackGap4,
	vStackGap6,
} from '../../../editorial/primitives/type/shared-styles.ts';
import { isFacetDerivedRole } from '../../data/kind-labels.ts';
import type { PortfolioAdjacent, PortfolioProject } from '../../data/schema.ts';
import { FACET_LABEL, LINK_LABEL } from '../../data/vocabulary.ts';
import { selectPortfolioVideo } from '../../media/facade.ts';
import { PortfolioMarkdown } from '../Markdown.tsx';
import { PortfolioVideoFacade } from '../PortfolioVideoFacade.tsx';
import { ProjectCard } from '../cards/Tile.tsx';
import { PortfolioMediaFigure } from '../lists/Media.tsx';
import { PortfolioEvidenceNotice } from './PortfolioEvidenceNotice.tsx';

/**
 * PortfolioDetail — `/portfolio/[slug]` route surface.
 *
 * Round-3 design basis (Issue #1566): the page composes on the Home
 * standard (`src/routes/index.tsx`) — off-white ground, the cover as
 * the page's PRIMARY plane (a white rounded card, the same 16/9 frame
 * the `/portfolio` index cards use, so the detail page reads as the
 * enlargement of one card from that grid), and the identity cluster
 * (title / summary / facts / chips) as the caption block below it —
 * the Home work-caption composition scaled up.
 *
 * First viewport contract:
 *   - Back link to `/portfolio` (+ the facet eyebrow word),
 *   - Representative media: the cover in the white rounded 16/9 frame
 *     (eager), the validated video facade when the project carries one,
 *   - Project name (h1), one-sentence summary,
 *   - Role (only when a role is recorded) + period,
 *   - Facet pills and every external link as Home caption chips.
 *
 * Below-the-fold: data-driven Markdown sections — Motivation,
 * Architecture, Constraints, Implementation, Evidence,
 * Retrospective. Each section is **omitted when its markdown
 * body is empty** (the loader stores `null` for absent fields).
 * The bodies are the work's own prose (Issue #1473) and stay
 * untouched; only the page frame around them was rebuilt.
 *
 * The Markdown renderer intentionally omits every structure that
 * Portfolio bodies do not need (tables, images inline, footnotes,
 * raw HTML). External links are classified by origin and get
 * `target=_blank rel=noopener noreferrer`.
 */
export interface PortfolioDetailProps {
	project: PortfolioProject;
	adjacent: PortfolioAdjacent;
	/**
	 * The adjacent neighbours as FULL project rows (Issue #1566) — the
	 * adjacent lookup returns bare slug/title refs, and the thumbnail
	 * cards need each neighbour's media. Optional so existing callers
	 * and tests keep compiling: absent (or a null entry — a neighbour
	 * that failed to resolve) falls back to the bare ref row.
	 */
	adjacentProjects?: {
		prev: PortfolioProject | null;
		next: PortfolioProject | null;
	};
}

/**
 * The hero's white rounded media plane: the flat `bg.surface` face with
 * `radius md` Home hand-rolls for its card frames (Issue #1554 basis).
 * The cover bleeds to the card's edges — the inner figure's own radius
 * is flattened so the card is the only rounding, exactly like the
 * `/portfolio` index card (Issue #912 round 2).
 */
const coverCardClassName = css({
	backgroundColor: 'bg.surface',
	borderRadius: 'md',
	overflow: 'hidden',
	minWidth: '0',
});

const SECTION_DEFINITIONS: ReadonlyArray<{
	id: string;
	title: string;
	titleEn: string;
	field: keyof Pick<
		PortfolioProject,
		| 'motivationMd'
		| 'architectureMd'
		| 'constraintsMd'
		| 'implementationMd'
		| 'evidenceMd'
		| 'retrospectiveMd'
	>;
}> = [
	{
		id: 'motivation',
		title: '動機',
		titleEn: 'Motivation',
		field: 'motivationMd',
	},
	{
		id: 'architecture',
		title: '設計',
		titleEn: 'Architecture',
		field: 'architectureMd',
	},
	{
		id: 'constraints',
		title: '制約',
		titleEn: 'Constraints',
		field: 'constraintsMd',
	},
	{
		id: 'implementation',
		title: '実装',
		titleEn: 'Implementation',
		field: 'implementationMd',
	},
	{
		id: 'evidence',
		title: '成果',
		titleEn: 'Evidence',
		field: 'evidenceMd',
	},
	{
		id: 'retrospective',
		title: '振り返り',
		titleEn: 'Retrospective',
		field: 'retrospectiveMd',
	},
];

export function PortfolioDetail({ project, adjacent, adjacentProjects }: PortfolioDetailProps) {
	const cover = project.media.find((m) => m.isCover) ?? project.media[0] ?? null;
	// Issue #870: a `kind: 'video'` link whose URL this repository can
	// validate gets a play affordance instead of being only a chip in
	// the caption row. The chips then carry every NON-video link, so
	// the page does not say "Video" twice. A page whose only link is
	// the video keeps the facade and drops the duplicate chip.
	const video = selectPortfolioVideo(project.links);
	const chipLinks = video
		? project.links.filter((link) => link.id !== video.link.id)
		: [...project.links];
	const showAdjacent = adjacent.prev !== null || adjacent.next !== null;
	// The `Role` row exists only when a role is actually recorded
	// (Issue #813). A kind of work does not belong in this column — the
	// eyebrow word and the facet pills already carry it. The stored
	// string cannot say where it came from, so the surface applies the
	// reader-side guard (`isFacetDerivedRole`): the closed set of words
	// the legacy migration derived from `facets` is never a person's
	// role, whether or not the row carries `role_source` provenance.
	// The write path nulls those words going forward (Issue #811 /
	// `cms-merge.ts`); this guard covers rows stored before it. An
	// empty `<dd>` would be a row that claims something while saying
	// nothing, so it is dropped. The printed string is the stored
	// string, byte-exact.
	const hasRole =
		project.role !== null && project.role.trim() !== '' && !isFacetDerivedRole(project.role);
	// Issue #767 — `periodLabel` is nullable; an empty `<dd>` beside a
	// `Period` label claims a recorded period while showing nothing, so
	// the pair is dropped exactly as `Role` is.
	const hasPeriod = project.periodLabel !== null && project.periodLabel.trim() !== '';
	// Issue #1278 — the hero and the no-media fallback render the same
	// role/period `<dl>`; one element keeps the two branches from
	// drifting (and from doubling the C-4 grid signature).
	// Issue #1523 — the pair rows are a wrapping flex row, not a bespoke
	// `gridTemplateColumns` track list: label–value metadata is
	// structure without a grid (C-4 reserves the grid for real track
	// decisions; layout-system.md §4.4 "never enclose").
	const rolePeriodList = (
		<dl
			className={css({
				margin: '0',
				display: 'flex',
				flexWrap: 'wrap',
				alignItems: 'baseline',
				columnGap: '6',
				rowGap: '2',
				fontFamily: 'sans',
				fontSize: 'sm',
				color: 'text.muted',
			})}
		>
			{hasRole ? (
				<>
					<dt className={css(tagMonoXsCaps)}>Role</dt>
					<dd className={css({ margin: '0' })}>{project.role}</dd>
				</>
			) : null}
			{hasPeriod ? (
				<>
					<dt className={css(tagMonoXsCaps)}>Period</dt>
					<dd className={css({ margin: '0' })}>{project.periodLabel}</dd>
				</>
			) : null}
		</dl>
	);
	// Issue #1278 — one `<h1>` literal for both hero branches: the
	// a11y heading/landmark gate counts source occurrences, and two
	// literals would read as a duplicated page heading even though
	// only one branch ever renders. `textWrap: balance` now applies
	// to the no-media fallback too, matching the media branch.
	const detailHeading = (
		<h1 id="portfolio-detail-heading" className={css({ ...pageTitleFlush, textWrap: 'balance' })}>
			{project.title}
		</h1>
	);
	const summaryLine = (
		<p
			className={css({
				margin: '0',
				fontFamily: 'sans',
				fontSize: 'lg',
				color: 'text.muted',
				lineHeight: '1.6',
			})}
		>
			{project.summary}
		</p>
	);
	const facetChips = (
		// Issue #490: `role="group"` is what makes the `aria-label`
		// reachable — a generic-role <div> silently drops it.
		// biome-ignore lint/a11y/useSemanticElements: `role="group"` is the right grouping for a set of static facet badges. A `<fieldset>` would claim a form-control grouping these badges are not, and the role / period pairs already use a `<dl>`.
		<div role="group" aria-label="facets" className={css(rowWrapGap3)}>
			{project.facets.map((facet) => (
				<Badge
					key={facet}
					tone={project.pinned && facet === project.facets[0] ? 'accent' : 'neutral'}
				>
					{FACET_LABEL[facet] ?? facet}
				</Badge>
			))}
		</div>
	);
	// The external links render as the Home related-link chips
	// (`ControlLink variant="chip"`, src/routes/index.tsx WorkCaption):
	// the caption row of the big cover reads like Home's filmstrip
	// caption — title, description, then the link chips — instead of a
	// stacked list of raw URLs below the fold.
	const linkChips =
		chipLinks.length > 0 ? (
			<nav aria-label="関連リンク" className={css(rowWrapGap3)}>
				{chipLinks.map((link) => (
					<ControlLink
						key={link.id}
						href={link.url}
						target="_blank"
						rel="noopener noreferrer"
						variant="chip"
						title={link.url}
					>
						<span data-btn-icon="" aria-hidden="true" className={css({ display: 'flex' })}>
							<MaterialSymbol
								d={ARROW_FORWARD_PATH}
								size={16}
								className={css({ rotate: '-45deg' })}
							/>
						</span>
						{link.label ?? LINK_LABEL[link.kind]}
					</ControlLink>
				))}
			</nav>
		) : null;
	return (
		<>
			<SkipLink href="#portfolio-detail" />
			<main id="main">
				<article id="portfolio-detail" aria-labelledby="portfolio-detail-heading">
					<PageSection rhythm="hero" labelledBy="portfolio-detail-heading">
						<div className={css(vStackGap6)}>
							<Cluster gap="3" className={css({ flexWrap: 'wrap', alignItems: 'baseline' })}>
								{/* Issue #1523 — the back link is a `TextLink` (DS-2
								    C-6): the ink, underline, hover step and focus
								    ring are the primitive's; the mono eyebrow
								    register is this page's own and is carried as
								    a className extension. It composes the detail
								    page with the rebuilt `/portfolio` index
								    (Issue #1556). */}
								<TextLink href="/portfolio" className={css(eyebrowMonoXs)}>
									← Back to portfolio
								</TextLink>
								{project.facets[0] ? (
									<span aria-hidden="true" className={css(eyebrowMonoXsLoose)}>
										· {FACET_LABEL[project.facets[0]]}
									</span>
								) : null}
							</Cluster>
							{cover !== null || video !== null ? (
								<div className={css(vStackGap4)}>
									{/* The work is the page's primary plane: the
									    representative cover fills the white rounded
									    16/9 card (the index card frame, enlarged),
									    and the validated video facade rides below
									    it. A project with a video but no cover
									    gets the facade alone — an empty card would
									    be a dead plane. */}
									{cover ? (
										<div className={coverCardClassName}>
											<PortfolioMediaFigure
												media={cover}
												loading="eager"
												frameAspectRatio="16 / 9"
												className={css({ '& img': { borderRadius: '0', border: 'none' } })}
											/>
										</div>
									) : null}
									{video ? <PortfolioVideoFacade video={video} /> : null}
									<div className={css(vStackGap4)}>
										{detailHeading}
										{summaryLine}
										{rolePeriodList}
										{facetChips}
										{linkChips}
									</div>
								</div>
							) : (
								<div className={css(vStackGap4)}>
									{detailHeading}
									{summaryLine}
									{rolePeriodList}
									{facetChips}
									{linkChips}
								</div>
							)}
							{/* ADR-0019 §2.5 — an asset published without a
							    rights record says so, on the page that shows
							    the asset. */}
							<PortfolioEvidenceNotice evidenceStatus={project.evidenceStatus} />
						</div>
					</PageSection>
					{SECTION_DEFINITIONS.map((section) => {
						const body = project[section.field];
						if (!body || body.trim() === '') return null;
						return (
							<PageSection
								key={section.id}
								labelledBy={`portfolio-section-${section.id}`}
								name="prose"
							>
								{/* Issue #1149 — the markdown body sections are the
								    PROSE sections the composition contract's
								    CL-11 exemption is scoped to. Naming them
								    makes the exemption exact. The bodies are the
								    work's own prose (Issue #1473); the numeric
								    eyebrows of the previous frame are gone — the
								    section identity is the bilingual heading
								    itself. */}
								<SectionHeading
									id={`portfolio-section-${section.id}`}
									title={section.title}
									titleEn={section.titleEn}
								/>
								<PortfolioMarkdown source={body} />
							</PageSection>
						);
					})}
					{showAdjacent ? (
						<PageSection labelledBy="portfolio-section-adjacent" rhythm="closing">
							<nav aria-labelledby="portfolio-section-adjacent">
								{/*
								 * No numbered eyebrow here (round 3): the previous
								 * frame's `07` and the section's sunken / raised
								 * bands are gone — the adjacent works are the
								 * page's closing statement, rendered as the SAME
								 * thumbnail-led white cards the `/portfolio`
								 * index uses (`ProjectCard`), so leaving one work
								 * for another is the same gesture as browsing
								 * the index.
								 */}
								<SectionHeading
									id="portfolio-section-adjacent"
									title="関連作品"
									titleEn="Adjacent projects"
									description="このプロジェクトの前後に並ぶ project。"
								/>
								<Grid
									as="ul"
									columns={2}
									columnGap="6"
									rowGap="6"
									className={cx(listResetClassName, css({ alignItems: 'start' }))}
								>
									{adjacent.prev ? (
										<li className={gridItemClass}>
											{adjacentProjects?.prev ? (
												<ProjectCard project={adjacentProjects.prev} />
											) : (
												<AdjacentRefLink
													kind="prev"
													href={`/portfolio/${adjacent.prev.slug}`}
													title={adjacent.prev.title}
												/>
											)}
										</li>
									) : null}
									{adjacent.next ? (
										<li className={gridItemClass}>
											{adjacentProjects?.next ? (
												<ProjectCard project={adjacentProjects.next} />
											) : (
												<AdjacentRefLink
													kind="next"
													href={`/portfolio/${adjacent.next.slug}`}
													title={adjacent.next.title}
												/>
											)}
										</li>
									) : null}
								</Grid>
							</nav>
						</PageSection>
					) : null}
				</article>
			</main>
		</>
	);
}

/**
 * Grid item behaviour (the documented card-grid pattern): the item may
 * shrink below its content size so the `minmax(0, 1fr)` tracks keep
 * their axis.
 */
const gridItemClass = css({ minWidth: '0' });

/**
 * The bare-ref fallback for an adjacent neighbour whose full project
 * row failed to resolve: the two-line `TextLink variant="standalone"`
 * stack (eyebrow over title) the closing section used before the
 * thumbnail cards. The row-level padding, hover surface and focus
 * ring are the primitive's; the extension only turns the row into a
 * two-line stack.
 */
const adjacentLinkClassName = css({
	flexDirection: 'column',
	alignItems: 'flex-start',
});

const adjacentTitleClassName = css({
	fontFamily: 'sans',
	fontSize: 'md',
	fontWeight: '600',
	color: 'text.default',
	lineHeight: '1.4',
});

function AdjacentRefLink({
	kind,
	href,
	title,
}: {
	kind: 'prev' | 'next';
	href: string;
	title: string;
}) {
	const next = kind === 'next';
	return (
		<TextLink
			href={href}
			variant="standalone"
			className={cx(
				adjacentLinkClassName,
				next && css({ alignItems: 'flex-end', textAlign: 'right' }),
			)}
		>
			<span
				aria-hidden="true"
				className={cx(css(eyebrowMonoXsLoose), next && css({ textAlign: 'right' }))}
			>
				{next ? 'Next →' : '← Previous'}
			</span>
			<span className={adjacentTitleClassName}>{title}</span>
		</TextLink>
	);
}

import { css, cx } from '../../../../styled-system/css';
import { SkipLink } from '../../../editorial/primitives/blocks/SkipLink.tsx';
import { PageSection } from '../../../editorial/primitives/blocks/scaffold/PageSection.tsx';
import { SectionHeading } from '../../../editorial/primitives/blocks/scaffold/SectionHeading.tsx';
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
	vStackGap6,
} from '../../../editorial/primitives/type/shared-styles.ts';
import { isFacetDerivedRole } from '../../data/kind-labels.ts';
import type { PortfolioAdjacent, PortfolioProject } from '../../data/schema.ts';
import { FACET_LABEL, FACET_LABEL_JA, LINK_LABEL } from '../../data/vocabulary.ts';
import { selectPortfolioVideo } from '../../media/facade.ts';
import { PortfolioMarkdown } from '../Markdown.tsx';
import { PortfolioVideoFacade } from '../PortfolioVideoFacade.tsx';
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
 * Below-the-fold: the data-driven Markdown bodies — Motivation,
 * Architecture, Constraints, Implementation, Evidence,
 * Retrospective — rendered in that fixed reading order. Each body is
 * **omitted when its markdown body is empty** (the loader stores
 * `null` for absent fields). The bodies are the work's own prose
 * (Issue #1473) and stay untouched; only the page frame around them
 * was rebuilt.
 *
 * The bodies render WITHOUT a synthesised section heading: the CMS
 * has no work-specific heading field, and inventing display copy the
 * data does not carry (a fabricated 動機/実装/成果 label block) would
 * put words in the author's mouth. The prose speaks for itself; the
 * page frame (cover, summary, role/period, link chips) carries the
 * orientation.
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
	 * adjacent lookup returns bare slug/title refs, and the info rows
	 * need each neighbour's kind words and year. Optional so existing
	 * callers and tests keep compiling: absent (or a null entry — a
	 * neighbour that failed to resolve) falls back to the bare ref row.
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

/**
 * The prose bodies, in their fixed reading order. There is no
 * per-section heading: the CMS (`PortfolioProject`) carries no
 * work-specific heading field, and a fabricated display label would
 * put words in the work's mouth — the bodies speak for themselves.
 */
const SECTION_FIELDS: ReadonlyArray<
	keyof Pick<
		PortfolioProject,
		| 'motivationMd'
		| 'architectureMd'
		| 'constraintsMd'
		| 'implementationMd'
		| 'evidenceMd'
		| 'retrospectiveMd'
	>
> = [
	'motivationMd',
	'architectureMd',
	'constraintsMd',
	'implementationMd',
	'evidenceMd',
	'retrospectiveMd',
];

export function PortfolioDetail({ project, adjacent, adjacentProjects }: PortfolioDetailProps) {
	const cover = project.media.find((m) => m.isCover) ?? project.media[0] ?? null;
	// Issue #870: a `kind: 'video'` link whose URL this repository can
	// validate gets a play affordance instead of being only a chip in
	// the caption row. The chips then carry every NON-video link, so
	// the page does not say "Video" twice. A page whose only link is
	// the video keeps the facade and drops the duplicate chip.
	const video = selectPortfolioVideo(project.links);
	// Round-4 audit (Issue #1586): the hero's link chips repeated links
	// the section bodies already render in their reading context — the
	// same target twice on one page. A link whose URL appears in a
	// section body stays there (in context); the hero keeps only the
	// links the bodies do not repeat.
	const bodyText = SECTION_FIELDS.map((field) => project[field]).join('\n');
	const chipLinks = (
		video ? project.links.filter((link) => link.id !== video.link.id) : [...project.links]
	).filter((link) => !bodyText.includes(link.url));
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
	// Issue #1586 re-audit (2026-12-25): the eyebrow word already prints
	// `facets[0]` as the page's classification, so the chip row carries
	// only the REMAINING facets — a single-facet work no longer grows a
	// lone pill that repeats the word directly above it.
	const extraFacets = project.facets.slice(1);
	const facetChips =
		extraFacets.length > 0 ? (
			// Issue #490: `role="group"` is what makes the `aria-label`
			// reachable — a generic-role <div> silently drops it.
			// biome-ignore lint/a11y/useSemanticElements: `role="group"` is the right grouping for a set of static facet badges. A `<fieldset>` would claim a form-control grouping these badges are not, and the role / period pairs already use a `<dl>`.
			<div role="group" aria-label="facets" className={css(rowWrapGap3)}>
				{extraFacets.map((facet) => (
					<Badge key={facet} tone="neutral">
						{FACET_LABEL[facet] ?? facet}
					</Badge>
				))}
			</div>
		) : null;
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
							{detailHeading}
							{summaryLine}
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
							{rolePeriodList}
							{facetChips}
							{linkChips}
							{/* ADR-0019 §2.5 — an asset published without a
							    rights record says so, on the page that shows
							    the asset. */}
							<PortfolioEvidenceNotice evidenceStatus={project.evidenceStatus} />
						</div>
					</PageSection>
					{SECTION_FIELDS.map((field) => {
						const body = project[field];
						if (!body || body.trim() === '') return null;
						return (
							<PageSection key={field} name="prose">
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
								 * page's closing statement, rendered as compact
								 * info rows (direction, title, kind words, year).
								 * A neighbour without real cover media must not
								 * become a big blank frame (owner re-audit,
								 * Issue #1551): the row stays text-only and the
								 * reachability is carried by the link itself.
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
											<AdjacentWorkRow
												kind="prev"
												project={adjacentProjects?.prev ?? null}
												fallback={{
													href: `/portfolio/${adjacent.prev.slug}`,
													title: adjacent.prev.title,
												}}
											/>
										</li>
									) : null}
									{adjacent.next ? (
										<li className={gridItemClass}>
											<AdjacentWorkRow
												kind="next"
												project={adjacentProjects?.next ?? null}
												fallback={{
													href: `/portfolio/${adjacent.next.slug}`,
													title: adjacent.next.title,
												}}
											/>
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
 * stack (eyebrow over title). The row-level padding, hover surface and
 * focus ring are the primitive's; the extension only turns the row into
 * a two-line stack.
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

const adjacentMetaClassName = css({
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.04em',
	color: 'text.muted',
});

/** The neighbour's kind words in the catalogue's facet order, deduplicated. */
function adjacentFacetWords(project: PortfolioProject): string {
	return [...new Set(project.facets.map((facet) => FACET_LABEL_JA[facet]))].join(' · ');
}

/** The neighbour's year — `periodStart` is an epoch ms in the schema. */
function adjacentYearOf(project: PortfolioProject): string | null {
	if (!Number.isFinite(project.periodStart) || project.periodStart <= 0) return null;
	return String(new Date(project.periodStart).getUTCFullYear());
}

/**
 * A compact info row for an adjacent work (Issue #1566): direction,
 * title, and — when the full project row resolves — its kind words and
 * year. No media frame: a neighbour with no real cover must not become
 * a blank box competing with the case study (owner re-audit,
 * Issue #1551).
 */
function AdjacentWorkRow({
	kind,
	project,
	fallback,
}: {
	kind: 'prev' | 'next';
	project: PortfolioProject | null;
	fallback: { href: string; title: string };
}) {
	const next = kind === 'next';
	const meta = project
		? [adjacentFacetWords(project), adjacentYearOf(project)].filter(Boolean).join(' · ')
		: null;
	return (
		<TextLink
			href={fallback.href}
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
			<span className={adjacentTitleClassName}>{project?.title ?? fallback.title}</span>
			{meta ? <span className={adjacentMetaClassName}>{meta}</span> : null}
		</TextLink>
	);
}

import { css, cx } from '../../../../styled-system/css';
import { Badge } from '../../../editorial/primitives/controls/Badge.tsx';

import { SkipLink } from '../../../editorial/primitives/blocks/SkipLink.tsx';
import { PageSection } from '../../../editorial/primitives/blocks/scaffold/PageSection.tsx';
import { SectionHeading } from '../../../editorial/primitives/blocks/scaffold/SectionHeading.tsx';
import { TextLink } from '../../../editorial/primitives/feedback/TextLink.tsx';
import { Cluster, Stack, listResetClassName } from '../../../editorial/primitives/layout/Flow.tsx';
import { Grid, Split } from '../../../editorial/primitives/layout/Grid.tsx';
import {
	eyebrowMonoXs,
	eyebrowMonoXsLoose,
	pageTitleFlush,
	rowWrapGap3,
	tagMonoXsCaps,
	vStackGap6,
} from '../../../editorial/primitives/type/shared-styles.ts';
import { reviewedDestination } from '../../data/exhibit.ts';
import { isFacetDerivedRole } from '../../data/kind-labels.ts';
import type { PortfolioAdjacent, PortfolioLink, PortfolioProject } from '../../data/schema.ts';
import { FACET_LABEL, LINK_LABEL } from '../../data/vocabulary.ts';
import { selectPortfolioVideo } from '../../media/facade.ts';
import { PortfolioMarkdown } from '../Markdown.tsx';
import { PortfolioVideoFacade } from '../PortfolioVideoFacade.tsx';
import { ReviewedDestination } from '../ReviewedDestination.tsx';
import { PortfolioMediaFigure } from '../lists/Media.tsx';
import { PortfolioBody } from './PortfolioBody.tsx';
import { PortfolioEvidenceNotice } from './PortfolioEvidenceNotice.tsx';

/**
 * PortfolioDetail — `/portfolio/[slug]` route surface.
 *
 * First viewport contract:
 *   - Project name (h1)
 *   - One-sentence summary
 *   - Role (only when a role is recorded) + period + facet pills
 *   - Representative media (cover)
 *   - Primary link
 *
 * Below-the-fold: data-driven Markdown sections — Motivation,
 * Architecture, Constraints, Implementation, Evidence,
 * Retrospective. Each section is **omitted when its markdown
 * body is empty** (the loader stores `null` for absent fields).
 *
 * The Markdown renderer intentionally omits every structure that
 * Portfolio bodies do not need (tables, images inline, footnotes,
 * raw HTML). External links are classified by origin and get
 * `target=_blank rel=noopener noreferrer`.
 */
export interface PortfolioDetailProps {
	project: PortfolioProject;
	adjacent: PortfolioAdjacent;
}

/**
 * Issue #1523 — the page's own registers, carried as extensions on
 * the DS-2 primitives (never restyled INTO them):
 *
 * - `backLinkClassName` keeps the back link's mono eyebrow register;
 *   the ink, underline, hover and focus ring are `TextLink`'s.
 * - `adjacentLinkClassName` turns the standalone row link into a
 *   two-line stack (eyebrow over title); padding, hover surface and
 *   focus ring are `TextLink variant="standalone"`'s.
 * - `adjacentTitleClassName` is the adjacent nav's title line.
 */
const backLinkClassName = css({
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.04em',
	textTransform: 'uppercase',
});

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

const SECTION_DEFINITIONS: ReadonlyArray<{
	id: string;
	title: string;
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
		title: '動機 / Motivation',
		field: 'motivationMd',
	},
	{
		id: 'architecture',
		title: '設計 / Architecture',
		field: 'architectureMd',
	},
	{
		id: 'constraints',
		title: '制約 / Constraints',
		field: 'constraintsMd',
	},
	{
		id: 'implementation',
		title: '実装 / Implementation',
		field: 'implementationMd',
	},
	{
		id: 'evidence',
		title: '成果 / Evidence',
		field: 'evidenceMd',
	},
	{
		id: 'retrospective',
		title: '振り返り / Retrospective',
		field: 'retrospectiveMd',
	},
];

export function PortfolioDetail({ project, adjacent }: PortfolioDetailProps) {
	const cover = project.media.find((m) => m.isCover) ?? project.media[0] ?? null;
	// Issue #870: a `kind: 'video'` link whose URL this repository can
	// validate gets a play affordance instead of being only a line in
	// §07. The primary link is then the first NON-video link, so the
	// first viewport does not say "Video" twice. A page whose only link
	// is the video keeps the facade and drops the duplicate line.
	const video = selectPortfolioVideo(project.links);
	const primaryLink =
		project.links.find((link) => link.kind !== 'video') ??
		(video === null ? (project.links[0] ?? null) : null);
	// Issue #1748 re-audit — a link the hero already presents (the
	// primary CTA or the playable facade's own row) is not repeated in
	// §07: cclub-brochure-2025 showed the same X URL as the hero CTA
	// and again as the section's only row, and ugoita listed the very
	// video the facade plays. §07 keeps the links the hero does NOT
	// already carry, and drops entirely when none remain.
	const heroLinks = new Set<PortfolioLink>();
	if (primaryLink) heroLinks.add(primaryLink);
	if (video) heroLinks.add(video.link);
	const sectionLinks = project.links.filter((link) => !heroLinks.has(link));
	const primaryDestination = primaryLink ? reviewedDestination(primaryLink.url) : undefined;
	const primary = primaryLink ? (
		<p className={css({ margin: '0', fontFamily: 'sans', fontSize: 'md' })}>
			{primaryDestination ? (
				<ReviewedDestination destination={primaryDestination} />
			) : (
				<TextLink href={primaryLink.url} target="_blank" rel="noopener noreferrer">
					{LINK_LABEL[primaryLink.kind]}
					{primaryLink.label ? ` — ${primaryLink.label}` : ''}
				</TextLink>
			)}
		</p>
	) : null;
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
	// Issue #1748 — the eyebrow numbers are the page's chapter sequence,
	// so they count what actually renders: an empty body is omitted and a
	// body that only repeats the hero summary adds a second saying of the
	// same sentence (ugoita's 「動機」 was the summary verbatim). Numbering
	// stays consecutive — `01, 05, 07` read as missing chapters.
	const summaryLines = new Set(
		project.summary
			.split('\n')
			.map((line) => line.trim())
			.filter((line) => line.length > 0),
	);
	// Issue #1473 — a v2 ordered body IS the composition: when the CMS
	// record carries one, the six fixed sections do not render at all
	// (the body already contains everything the author wrote, in their
	// own order). The migration-artifact cleaners never touch it.
	const hasOrderedBody = (project.bodyBlocks?.length ?? 0) > 0;
	const bodySections = hasOrderedBody
		? []
		: SECTION_DEFINITIONS.flatMap((section) => {
				const body = project[section.field];
				const text = body?.trim();
				if (!text || text === project.summary.trim() || summaryLines.has(text)) {
					return [];
				}
				return [{ section, body: body ?? '' }];
			});
	// The chapter count the Links eyebrow numbers against: one ordered
	// body counts as a single chapter.
	const chapterCount = hasOrderedBody ? 1 : bodySections.length;
	// Issue #1278 — the hero split and the no-media fallback render the
	// same role/period `<dl>`; one element keeps the two branches from
	// drifting (and from doubling the C-4 grid signature).
	// Issue #1523 — the pair rows are a wrapping flex row now, not a
	// bespoke `gridTemplateColumns` track list: label–value metadata is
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
	return (
		<>
			<SkipLink href="#portfolio-detail" />
			<main id="main">
				<article id="portfolio-detail" aria-labelledby="portfolio-detail-heading">
					<PageSection rhythm="hero" labelledBy="portfolio-detail-heading">
						<div className={css(vStackGap6)}>
							<div className={css(rowWrapGap3)}>
								{/* Issue #1523 — the back link is a `TextLink` (DS-2
								    C-6): the ink, underline, hover step and focus
								    ring are the primitive's; the mono eyebrow
								    register is this page's own and is carried as
								    a className extension. */}
								<TextLink href="/portfolio" className={backLinkClassName}>
									← Back to portfolio
								</TextLink>
								{project.facets[0] ? (
									<span aria-hidden="true" className={css(eyebrowMonoXsLoose)}>
										· {FACET_LABEL[project.facets[0]]}
									</span>
								) : null}
							</div>
							{/* Issue #1278 — the hero is media-led: the
							    representative work takes the 8/12 column and
							    the identity cluster (title, role/period,
							    facets, primary link) sits in the 4/12
							    beside it, so the first impression is the
							    work itself instead of a text stack with
							    the screenshot below the fold. `Split`
							    stacks copy-then-media below `lg`, which
							    also keeps the document order a screen
							    reader hears (heading before image). A
							    project with no media keeps the plain
							    stack — an empty 8/12 column would be a
							    dead region, not a composition. */}
							{cover !== null || video !== null ? (
								<Split gap="10">
									{/* agy re-review (#1278): a tall portrait cover left
									    the whole lower third of the split empty beside
									    the short copy block. `alignSelf: center` shares
									    that void above and below the identity cluster
									    instead of parking it under the copy. */}
									<div className={css({ ...vStackGap6, alignSelf: 'center' })}>
										{detailHeading}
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
										{rolePeriodList}
										<Cluster aria-label="facets" gap="2">
											{project.facets.map((facet) => (
												<Badge
													key={facet}
													tone={
														project.pinned && facet === project.facets[0] ? 'accent' : 'neutral'
													}
												>
													{FACET_LABEL[facet] ?? facet}
												</Badge>
											))}
										</Cluster>
										{primary}
									</div>
									<div className={css(vStackGap6)}>
										{/* Issue #1748 re-audit — when the work has a
										    playable video, the facade's own poster IS the
										    representative image (the Notion contract makes
										    a YouTube work's cover its video thumbnail), so a
										    separate still above it showed the same figure
										    twice, stacked (ugoita). The cover still serves
										    as the index-card thumbnail; covers without a
										    video render exactly as before. */}
										{video ? (
											<PortfolioVideoFacade video={video} />
										) : cover ? (
											<PortfolioMediaFigure media={cover} loading="eager" />
										) : null}
									</div>
								</Split>
							) : (
								<>
									{detailHeading}
									<p
										className={css({
											margin: '0',
											fontFamily: 'sans',
											fontSize: 'lg',
											color: 'text.muted',
											lineHeight: '1.6',
											maxWidth: '720px',
										})}
									>
										{project.summary}
									</p>
									{rolePeriodList}
									<Cluster aria-label="facets" gap="2">
										{project.facets.map((facet) => (
											<Badge
												key={facet}
												tone={project.pinned && facet === project.facets[0] ? 'accent' : 'neutral'}
											>
												{FACET_LABEL[facet] ?? facet}
											</Badge>
										))}
									</Cluster>
									{primary}
								</>
							)}
						</div>
						{/* ADR-0019 §2.5 — an asset published without a
							    rights record says so, on the page that shows
							    the asset. */}
						<PortfolioEvidenceNotice evidenceStatus={project.evidenceStatus} />
					</PageSection>
					{hasOrderedBody && project.bodyBlocks ? (
						<PageSection labelledBy="portfolio-section-body" name="prose">
							<SectionHeading id="portfolio-section-body" eyebrow="01" title="記事 / Article" />
							<PortfolioBody blocks={project.bodyBlocks} media={project.media} />
						</PageSection>
					) : null}
					{bodySections.map(({ section, body }, index) => (
						<PageSection
							key={section.id}
							labelledBy={`portfolio-section-${section.id}`}
							name="prose"
						>
							{/* Issue #1149 — the markdown body sections are the
							    PROSE sections the composition contract's
							    CL-11 exemption is scoped to. Naming them
							    makes the exemption exact: the hero, the
							    links section and the adjacent-works section
							    are still judged. */}
							<SectionHeading
								id={`portfolio-section-${section.id}`}
								eyebrow={String(index + 1).padStart(2, '0')}
								title={section.title}
							/>
							<PortfolioMarkdown source={body} />
						</PageSection>
					))}
					{sectionLinks.length > 0 ? (
						<PageSection labelledBy="portfolio-section-links" tone="sunken">
							{/* Issue #1166 — the links are SUPPORTING material: a
							    recessed band says so without a hue. The case-study
							    body above stays on the ground (it is the page's
							    reading surface, and the markdown's own headings
							    already divide it), and the related works below lift
							    off the page as its last statement. */}
							<SectionHeading
								id="portfolio-section-links"
								eyebrow={String(chapterCount + 1).padStart(2, '0')}
								title="Links"
							/>
							<Stack as="ul" gap="3" className={listResetClassName}>
								{sectionLinks.map((link) => {
									const destination = reviewedDestination(link.url);
									if (destination) {
										return (
											<li key={link.id}>
												<ReviewedDestination destination={destination} />
											</li>
										);
									}
									return (
										<li key={link.id}>
											{/* Issue #1523 — the link affordance is `TextLink`
										    (DS-2 C-6): the accent ink, underline, hover
										    step and focus ring are the primitive's. The
										    className extension keeps ONLY the URL-breaking
										    layout contract (Issue #871): `flexWrap` lets
										    the label and the URL sit on separate lines,
										    `minWidth: 0` lets the flex item shrink below
										    its content size, and `overflowWrap` supplies
										    the break opportunity inside a URL with no
										    break opportunity (e.g.
										    `https://github.com/rebuildup/Aulymo_v03`) —
										    without them the anchor's max-content width
										    exceeds the viewport at 390px and the WHOLE
										    document scrolls sideways (measured 410 / 390). */}
											<TextLink
												href={link.url}
												target="_blank"
												rel="noopener noreferrer"
												className={css({
													display: 'inline-flex',
													gap: '3',
													alignItems: 'baseline',
													flexWrap: 'wrap',
													minWidth: '0',
													maxWidth: '100%',
													overflowWrap: 'anywhere',
												})}
											>
												<span className={css(eyebrowMonoXs)}>{LINK_LABEL[link.kind]}</span>
												<span>{link.label ?? link.url}</span>
											</TextLink>
										</li>
									);
								})}
							</Stack>
						</PageSection>
					) : null}
					{showAdjacent ? (
						<PageSection labelledBy="portfolio-section-adjacent" tone="raised">
							<nav aria-labelledby="portfolio-section-adjacent">
								{/*
								 * Issue #767 — no eyebrow here. The numbered
								 * eyebrows belong to the body sections, and those
								 * are omitted when their markdown body is empty:
								 * an adjacent-only page showed a bare `08` with no
								 * `01`–`07` to belong to. The number is dropped
								 * rather than renumbered, because the visible
								 * numbering is a property of the rendered page and
								 * not of this fixed slot.
								 *
								 * The description used to name the SQL columns
								 * (`display_order`, `updated_at`); that is the
								 * implementation's vocabulary, not the reader's.
								 */}
								<SectionHeading id="portfolio-section-adjacent" title="隣接 project / Adjacent" />
								<Grid as="ul" columns={2} columnGap="6" rowGap="4" className={listResetClassName}>
									<li>
										{adjacent.prev ? (
											/* Issue #1523 — the adjacent nav links are
											    `TextLink variant="standalone"` (DS-2 C-6):
											    the row-level padding/radius, hover and the
											    ink focus ring are the primitive's — the
											    hand-rolled `_focusVisible` outline and
											    block padding (the last C-6 debt on this
											    file) are gone. The extension only turns
											    the row into a two-line stack. */
											<TextLink
												href={`/portfolio/${adjacent.prev.slug}`}
												variant="standalone"
												className={adjacentLinkClassName}
											>
												<span aria-hidden="true" className={css(eyebrowMonoXsLoose)}>
													← Previous
												</span>
												<span className={adjacentTitleClassName}>{adjacent.prev.title}</span>
											</TextLink>
										) : (
											<span
												aria-hidden="true"
												className={css({
													display: 'block',
													paddingBlock: '4',
													fontFamily: 'mono',
													fontSize: 'xs',
													letterSpacing: '0.06em',
													textTransform: 'uppercase',
													color: 'text.muted',
												})}
											>
												← First project
											</span>
										)}
									</li>
									<li>
										{adjacent.next ? (
											<TextLink
												href={`/portfolio/${adjacent.next.slug}`}
												variant="standalone"
												className={cx(adjacentLinkClassName, css({ textAlign: 'right' }))}
											>
												<span
													aria-hidden="true"
													className={css(eyebrowMonoXsLoose, { textAlign: 'right' })}
												>
													Next →
												</span>
												<span className={adjacentTitleClassName}>{adjacent.next.title}</span>
											</TextLink>
										) : (
											<span
												aria-hidden="true"
												className={css({
													display: 'block',
													paddingBlock: '4',
													fontFamily: 'mono',
													fontSize: 'xs',
													letterSpacing: '0.06em',
													textTransform: 'uppercase',
													color: 'text.muted',
													textAlign: 'right',
												})}
											>
												Last project →
											</span>
										)}
									</li>
								</Grid>
							</nav>
						</PageSection>
					) : null}
				</article>
			</main>
		</>
	);
}

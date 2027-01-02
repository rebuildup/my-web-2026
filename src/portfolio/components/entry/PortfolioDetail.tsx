import { css, cx } from '../../../../styled-system/css';

import { SkipLink } from '../../../editorial/primitives/blocks/SkipLink.tsx';
import { PageSection } from '../../../editorial/primitives/blocks/scaffold/PageSection.tsx';
import { SectionHeading } from '../../../editorial/primitives/blocks/scaffold/SectionHeading.tsx';
import { TextLink } from '../../../editorial/primitives/feedback/TextLink.tsx';
import { Stack, listResetClassName } from '../../../editorial/primitives/layout/Flow.tsx';
import { Grid, Split } from '../../../editorial/primitives/layout/Grid.tsx';
import {
	eyebrowMonoXs,
	eyebrowMonoXsLoose,
	pageTitleFlush,
	tagMonoXsCaps,
	vStackGap6,
} from '../../../editorial/primitives/type/shared-styles.ts';
import { reviewedDestination } from '../../data/exhibit.ts';
import { isFacetDerivedRole } from '../../data/kind-labels.ts';
import type { PortfolioAdjacent, PortfolioProject } from '../../data/schema.ts';
import { FACET_LABEL_JA, LINK_LABEL } from '../../data/vocabulary.ts';
import { parseYouTubeVideoId, selectPortfolioVideo } from '../../media/facade.ts';
import { PortfolioMarkdown } from '../Markdown.tsx';
import { PortfolioVideoFacade } from '../PortfolioVideoFacade.tsx';
import { ReviewedDestination } from '../ReviewedDestination.tsx';
import { PortfolioMediaFigure } from '../lists/Media.tsx';
import { PortfolioBody, authoredLinkUrls, promoteDevelopLinks } from './PortfolioBody.tsx';

/**
 * PortfolioDetail — `/portfolio/[slug]` route surface.
 *
 * First viewport contract:
 *   - Project name (h1)
 *   - One-sentence summary
 *   - 担当 (only when a role is recorded) + 時期 + 種類 metadata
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
 * - `adjacentLinkClassName` turns the standalone row link into a
 *   two-line stack (eyebrow over title); padding, hover surface and
 *   focus ring are `TextLink variant="standalone"`'s.
 * - `adjacentTitleClassName` is the adjacent nav's title line.
 *
 * Issue #1740 — the hero metadata rows are grouped `<div>` pairs
 * inside the `<dl>` (`metadataPairClassName` / `metadataValueClassName`):
 * label and value wrap as ONE unit so a long unbroken value can never
 * strand its label on a line of its own, and `overflowWrap: anywhere`
 * gives the value a break opportunity inside strings like URLs.
 */
const metadataPairClassName = css({
	display: 'flex',
	flexWrap: 'wrap',
	alignItems: 'baseline',
	columnGap: '3',
	rowGap: '1',
	minWidth: '0',
});

const metadataValueClassName = css({
	margin: '0',
	minWidth: '0',
	overflowWrap: 'anywhere',
});

const adjacentLinkClassName = css({
	flexDirection: 'column',
	alignItems: 'flex-start',
	minWidth: '0',
	maxWidth: '100%',
	overflowWrap: 'anywhere',
});

const adjacentTitleClassName = css({
	fontFamily: 'sans',
	fontSize: 'md',
	fontWeight: '600',
	color: 'text.default',
	lineHeight: '1.4',
	maxWidth: '100%',
	minWidth: '0',
	overflowWrap: 'anywhere',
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
	const candidateCover = project.media.find((m) => m.isCover) ?? project.media[0] ?? null;
	const video = selectPortfolioVideo(project.links);
	const isVideo = Boolean(video && project.facets.includes('video'));
	const showSummary =
		!video ||
		!project.bodyBlocks?.some((block) => block.type === 'paragraph' && block.markdown.trim()) ||
		!project.bodyBlocks.some(
			(block) => block.type === 'video' && parseYouTubeVideoId(block.url) === video.id,
		);
	// Authored blocks take precedence over generated hero media.
	const cover = project.bodyBlocks?.some(
		(block) => block.type === 'media' && block.r2Key === candidateCover?.r2Key,
	)
		? null
		: candidateCover;
	const heroVideo =
		video &&
		project.bodyBlocks?.some(
			(block) => block.type === 'video' && parseYouTubeVideoId(block.url) === video.id,
		)
			? null
			: video;
	const authoredUrls = authoredLinkUrls(project.bodyBlocks ?? []);
	const promoted = project.facets.includes('develop')
		? promoteDevelopLinks(project.bodyBlocks ?? [], project.links)
		: { blocks: project.bodyBlocks ?? [], items: [] };
	const primaryAuthoredLinks = promoted.items.length ? (
		<PortfolioMarkdown source={promoted.items.map((item) => `- ${item}`).join('\n')} />
	) : null;
	const generatedLinks = project.links.filter((link) => !authoredUrls.has(link.url));
	const primaryLink =
		generatedLinks.find((link) => link.kind !== 'video') ??
		(video === null ? (generatedLinks[0] ?? null) : null);
	const sectionLinks = generatedLinks.filter(
		(link) => link !== primaryLink && link !== video?.link,
	);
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
	// The `担当` row exists only when a role is actually recorded
	// (Issue #813). A kind of work does not belong in this column —
	// when no role is recorded, the facet words appear once, as the
	// subdued `種類` metadata value below (Issue #1740). The stored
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
	// `時期` label claims a recorded period while showing nothing, so
	// the pair is dropped exactly as `担当` is.
	const hasPeriod = project.periodLabel !== null && project.periodLabel.trim() !== '';
	// Issue #1740 — with no recorded role the kind of work still has
	// to reach the visitor: it renders as ONE subdued Japanese value
	// (`種類` / FACET_LABEL_JA joined by `・`) instead of the old pill
	// cluster. It is suppressed whenever a role IS recorded, because
	// then the stored role already says what the work is.
	const facetSummary =
		!hasRole && project.facets.length > 0
			? project.facets.map((facet) => FACET_LABEL_JA[facet] ?? facet).join('・')
			: '';
	// An empty section or one that repeats the hero summary adds no content.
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
	// Issue #1278 — the hero split and the no-media fallback render the
	// same role/period `<dl>`; one element keeps the two branches from
	// drifting (and from doubling the C-4 grid signature).
	// Issue #1740 — each label/value pair is wrapped in ONE flex
	// `<div>` inside the `<dl>`: label and value wrap together as a
	// unit, so a long unbroken value can never strand its label on a
	// line of its own (the old flat dt/dd row could). The `dl` keeps
	// its own wrapping flex row for pair-to-pair flow; a pair that
	// cannot fit shrinks (`minWidth: 0`) and breaks the value
	// (`overflowWrap: anywhere`) instead of overflowing the column.
	// No recorded role/period/facet → no `<dl>` at all: an empty
	// definition list claims structure while carrying nothing.
	const hasFacetRow = facetSummary !== '';
	const rolePeriodList =
		hasRole || hasPeriod || hasFacetRow ? (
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
					<div className={metadataPairClassName}>
						<dt className={css(tagMonoXsCaps)}>担当</dt>
						<dd className={metadataValueClassName}>{project.role}</dd>
					</div>
				) : null}
				{hasPeriod ? (
					<div className={metadataPairClassName}>
						<dt className={css(tagMonoXsCaps)}>時期</dt>
						<dd className={metadataValueClassName}>{project.periodLabel}</dd>
					</div>
				) : null}
				{hasFacetRow ? (
					<div className={metadataPairClassName}>
						<dt className={css(tagMonoXsCaps, { srOnly: true })}>種類</dt>
						<dd className={metadataValueClassName}>{facetSummary}</dd>
					</div>
				) : null}
			</dl>
		) : null;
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
							{/* Issue #1278 — the hero is media-led: the
							    representative work takes the 8/12 column and
							    the identity cluster (title, 担当/時期/種類
							    metadata, primary link) sits in the 4/12
							    beside it, so the first impression is the
							    work itself instead of a text stack with
							    the screenshot below the fold. `Split`
							    stacks copy-then-media below `lg`, which
							    also keeps the document order a screen
							    reader hears (heading before image). A
							    project with no hero media keeps the plain
							    stack — an empty 8/12 column would be a
							    dead region, not a composition. */}
							{cover !== null || heroVideo !== null ? (
								<Split gap="10">
									{/* agy re-review (#1278): a tall portrait cover left
									    the whole lower third of the split empty beside
									    the short copy block. `alignSelf: center` shares
									    that void above and below the identity cluster
									    instead of parking it under the copy. */}
									<div className={css({ ...vStackGap6, alignSelf: 'center' })}>
										{detailHeading}
										{showSummary ? (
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
										) : null}
										{rolePeriodList}
										{primary}
										{primaryAuthoredLinks}
									</div>
									<div className={css(vStackGap6)}>
										{/* The hero video poster is the representative image
										    when a generated video facade is shown. */}
										{heroVideo ? (
											<PortfolioVideoFacade video={heroVideo} />
										) : cover ? (
											<PortfolioMediaFigure media={cover} loading="eager" />
										) : null}
									</div>
								</Split>
							) : (
								<>
									{detailHeading}
									{showSummary ? (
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
									) : null}
									{rolePeriodList}
									{primary}
									{primaryAuthoredLinks}
								</>
							)}
						</div>
					</PageSection>
					{hasOrderedBody && project.bodyBlocks ? (
						<PageSection id="portfolio-section-body" label="作品本文" name="prose">
							<PortfolioBody
								blocks={promoted.blocks}
								media={project.media}
								videoCover={video !== null ? { title: project.title, id: video.id } : undefined}
							/>
						</PageSection>
					) : null}
					{bodySections.map(({ section, body }) => (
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
							<SectionHeading id={`portfolio-section-${section.id}`} title={section.title} />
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
							<SectionHeading id="portfolio-section-links" title="リンク" />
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
								<SectionHeading
									id="portfolio-section-adjacent"
									title={isVideo ? '次の映像' : 'ほかの作品'}
								/>
								<Grid as="ul" columns={2} columnGap="6" rowGap="4" className={listResetClassName}>
									{adjacent.prev ? (
										<li>
											<TextLink
												href={`/portfolio/${adjacent.prev.slug}`}
												variant="standalone"
												className={adjacentLinkClassName}
											>
												<span aria-hidden="true" className={css(eyebrowMonoXsLoose)}>
													← 前の作品
												</span>
												<span className={adjacentTitleClassName}>{adjacent.prev.title}</span>
											</TextLink>
										</li>
									) : null}
									{adjacent.next ? (
										<li>
											<TextLink
												href={`/portfolio/${adjacent.next.slug}`}
												variant="standalone"
												className={cx(adjacentLinkClassName, css({ textAlign: 'right' }))}
											>
												{!isVideo ? (
													<span
														aria-hidden="true"
														className={css(eyebrowMonoXsLoose, { textAlign: 'right' })}
													>
														次の作品 →
													</span>
												) : null}
												<span className={adjacentTitleClassName}>{adjacent.next.title}</span>
											</TextLink>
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

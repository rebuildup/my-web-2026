import { css } from '../../../styled-system/css';
import { Badge } from '../../editorial/primitives/Badge';
import { Container } from '../../editorial/primitives/Container';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/Flow';
import { Grid, GridItem, Split } from '../../editorial/primitives/Grid';
import { PageSection } from '../../editorial/primitives/PageSection';
import { SectionHeading } from '../../editorial/primitives/SectionHeading';
import { SkipLink } from '../../editorial/primitives/SkipLink';
import { TextLink } from '../../editorial/primitives/TextLink';
import {
	eyebrowMonoXs,
	eyebrowMonoXsLoose,
	focusRing,
	pageTitleFlush,
	rowWrapGap3,
	sizeDisplay,
	tagMonoXsCaps,
	vStackGap6,
} from '../../editorial/primitives/shared-styles';
import { MeltyFigure, PinnedArtifact, StencilTag, WorkshopInk } from '../../editorial/workshop';
import { workshopTextures } from '../../editorial/workshop/textures';
import { isFacetDerivedRole } from '../kind-labels';
import { classifyHref } from '../markdown.lexer';
import type { PortfolioAdjacent, PortfolioProject } from '../schema';
import { selectPortfolioVideo } from '../video-facade';
import { FACET_LABEL, LINK_LABEL } from '../vocabulary';
import { DEFAULT_SITE_ORIGIN, PortfolioMarkdown } from './Markdown';
import { PortfolioEvidenceNotice } from './PortfolioEvidenceNotice';
import { PortfolioMediaFigure } from './PortfolioMedia';
import { PortfolioVideoFacade } from './PortfolioVideoFacade';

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

const SECTION_DEFINITIONS: ReadonlyArray<{
	id: string;
	eyebrow: string;
	title: string;
	/**
	 * Optional muted line under the heading — used where the section
	 * pairs prose with an artifact (Issue #1266 round-2 review), so
	 * the reader knows the frames beside the text are its result.
	 */
	description?: string;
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
		eyebrow: '01',
		title: '動機 / Motivation',
		field: 'motivationMd',
	},
	{
		id: 'architecture',
		eyebrow: '02',
		title: '設計 / Architecture',
		field: 'architectureMd',
	},
	{
		id: 'constraints',
		eyebrow: '03',
		title: '制約 / Constraints',
		field: 'constraintsMd',
	},
	{
		id: 'implementation',
		eyebrow: '04',
		title: '実装 / Implementation',
		description:
			'採用した判断を説明し、右の pinned frame がその結果として公開されている画面です。判断と結果を同じ区画で対にして読めます。',
		field: 'implementationMd',
	},
	{
		id: 'evidence',
		eyebrow: '05',
		title: '成果 / Evidence',
		description:
			'判断が実現したことを確認できる資料です。証拠となるリンクは右の pinned packet にひも付けてあります。',
		field: 'evidenceMd',
	},
	{
		id: 'retrospective',
		eyebrow: '06',
		title: '振り返り / Retrospective',
		field: 'retrospectiveMd',
	},
];

/**
 * Issue #1266 design-fix — the Links rail (§07) is the canonical
 * home for a project's outbound URLs. When a case-study body links
 * the SAME url inline, the reader meets the destination twice: once
 * mid-prose, once in the rail. `stripProjectLinks` unwraps those
 * inline links to their text — the sentence keeps its words, the
 * rail keeps the link. URLs that are NOT in `project.links` are
 * untouched, so a body may still cite outside material.
 */
function stripProjectLinks(source: string, urls: ReadonlySet<string>): string {
	if (urls.size === 0) return source;
	return source.replace(/\[([^\]]*)\]\(([^)\s]+)\)/g, (match, text: string, url: string) => {
		// A markdown href may carry sentence punctuation the stored
		// link row does not (`…/repo.` vs `…/repo`); compare both.
		const bare = url.replace(/[.,;:!?)\]]+$/, '');
		return urls.has(url) || urls.has(bare) ? text : match;
	});
}

/**
 * Issue #1266 round-3 review — the evidence packet's unit is the
 * DESTINATION THE PROSE CITES, not the project's link rows. The
 * evidence markdown names what each URL confirms ("アーキテクチャ",
 * "README：機能・利用方法") at the link itself, so the packet is
 * built by reading those citations back out of the body: deduped by
 * URL, each entry carrying the author's own label — what checking
 * that link verifies — instead of repeating the bare `project.links`
 * rows the prose already unwraps to text.
 */
interface EvidenceCitation {
	/** Canonical comparison key (trailing punctuation / slashes removed). */
	readonly key: string;
	/** The href as the author wrote it, minus sentence punctuation. */
	readonly url: string;
	/** The markdown link text — what following this link confirms. */
	readonly label: string;
}

const MD_LINK_PATTERN = /\[([^\]]+)\]\(([^)\s]+)\)/g;

/** Strip sentence punctuation and trailing slashes for URL comparison only. */
function canonicalUrlKey(url: string): string {
	return url.replace(/[.,;:!?)\]]+$/, '').replace(/\/+$/, '');
}

/** Every match key a stored URL or markdown href may be compared under. */
function urlMatchKeys(url: string): string[] {
	const bare = url.replace(/[.,;:!?)\]]+$/, '');
	return [...new Set([url, bare, canonicalUrlKey(url), canonicalUrlKey(bare)])];
}

function citationLabel(raw: string): string {
	return raw.replace(/[*_`~]/g, '').trim();
}

function extractEvidenceCitations(source: string): EvidenceCitation[] {
	const citations: EvidenceCitation[] = [];
	const seen = new Set<string>();
	for (const match of source.matchAll(MD_LINK_PATTERN)) {
		const raw = (match[2] ?? '').trim();
		if (raw === '') continue;
		const bare = raw.replace(/[.,;:!?)\]]+$/, '');
		const key = canonicalUrlKey(raw);
		if (key === '' || seen.has(key)) continue;
		seen.add(key);
		citations.push({ key, url: bare === '' ? raw : bare, label: citationLabel(match[1] ?? '') });
	}
	return citations;
}

export function PortfolioDetail({ project, adjacent }: PortfolioDetailProps) {
	const cover = project.media.find((m) => m.isCover) ?? project.media[0] ?? null;
	const coverIndex = cover === null ? -1 : project.media.indexOf(cover);
	// The screens rail — the work's own non-cover media, publishable
	// rows only. These are the frames the Implementation section pins
	// beside its prose so a decision and its result read together
	// (Issue #1266 design-fix: implementation/evidence used to be
	// full-width text bands with no artifact).
	const screens = project.media.filter((m, i) => i !== coverIndex && m.url !== null).slice(0, 2);
	// Every comparison variant of every stored link URL, so the prose
	// stripper matches a markdown href whether or not it carries
	// sentence punctuation or a trailing slash the row does not.
	const linkUrls = new Set(project.links.flatMap((link) => urlMatchKeys(link.url)));
	const dedupeBody = (md: string) => stripProjectLinks(md, linkUrls);
	// Issue #1266 round-3 design review — the evidence section's
	// CONFIRMING destinations are the citations inside its own
	// markdown, deduped by URL and labelled by what the author says
	// each one verifies. They move forward into the pinned packet
	// beside the prose (成果 / Evidence reads as "here is the claim,
	// here is where to check it"), and every cited URL leaves the §07
	// rail so no destination is presented twice — the same
	// no-duplication contract `stripProjectLinks` keeps inside the
	// prose. A `project.links` row the evidence body does NOT cite
	// stays in the rail.
	const evidenceSource = project.evidenceMd ?? '';
	const evidenceCitations = extractEvidenceCitations(evidenceSource);
	const citationKeys = new Set(evidenceCitations.map((citation) => citation.key));
	const evidenceUrls = new Set(evidenceCitations.flatMap((citation) => urlMatchKeys(citation.url)));
	const evidenceBody = (md: string) => stripProjectLinks(md, evidenceUrls);
	const railLinks = project.links.filter((link) => !citationKeys.has(canonicalUrlKey(link.url)));
	// Issue #870: a `kind: 'video'` link whose URL this repository can
	// validate gets a play affordance instead of being only a line in
	// §07. The primary link is then the first NON-video link, so the
	// first viewport does not say "Video" twice. A page whose only link
	// is the video keeps the facade and drops the duplicate line.
	const video = selectPortfolioVideo(project.links);
	const primaryLink =
		project.links.find((link) => link.kind !== 'video') ??
		(video === null ? (project.links[0] ?? null) : null);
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
	// Issue #1266 round-4 — the 動機 brief card hands off to 実装:
	// the motivation section is a short pinned statement, so it
	// carries an explicit forward anchor into the section where the
	// decision becomes screens (only when that section renders).
	const hasImplementation = (project.implementationMd ?? '').trim() !== '';
	// Issue #1278 — the hero split and the no-media fallback render the
	// same role/period `<dl>`; one element keeps the two branches from
	// drifting (and from doubling the C-4 grid signature).
	const rolePeriodList = (
		<dl
			className={css({
				margin: '0',
				display: 'grid',
				gridTemplateColumns: { base: '1fr', sm: 'auto auto auto auto' },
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
					{/* Issue #1266 — "pick up the work": the hero is the
					    bench's cutting mat, the cover is the print pinned
					    at its centre, and the identity cluster is the work
					    order clipped beside it. */}
					<PageSection
						rhythm="hero"
						hero="evidence-split"
						labelledBy="portfolio-detail-heading"
						className={css({
							backgroundImage: workshopTextures.mat,
							backgroundSize: '200px 200px',
						})}
					>
						<WorkshopInk>
							<div className={css(vStackGap6)}>
								<div className={css(rowWrapGap3)}>
									<a
										href="/portfolio"
										className={css({
											fontFamily: 'mono',
											fontSize: 'xs',
											letterSpacing: '0.04em',
											textTransform: 'uppercase',
											color: 'text.muted',
											textDecoration: 'none',
											_focusVisible: focusRing,
											_hover: {
												color: 'text.default',
											},
										})}
									>
										← Back to portfolio
									</a>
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
											{/* The work order — clipped ticket carrying the
										    project's identity. */}
											<PinnedArtifact fastener="clip" tone="paper" tilt={-0.6}>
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
												{primaryLink ? (
													<p
														className={css({
															margin: '0',
															fontFamily: 'sans',
															fontSize: 'md',
														})}
													>
														<TextLink
															href={primaryLink.url}
															target="_blank"
															rel="noopener noreferrer"
														>
															{LINK_LABEL[primaryLink.kind]}
															{primaryLink.label ? ` — ${primaryLink.label}` : ''}
														</TextLink>
													</p>
												) : null}
											</PinnedArtifact>
										</div>
										{/* The print — the cover pinned to the mat,
									    Melty keeping watch at the corner. */}
										<PinnedArtifact fastener="pin" tilt={0.9} tone="paper">
											<div className={css(vStackGap6)}>
												{cover ? <PortfolioMediaFigure media={cover} loading="eager" /> : null}
												{video ? <PortfolioVideoFacade video={video} /> : null}
											</div>
											<div
												aria-hidden="true"
												className={css({
													position: 'absolute',
													bottom: '10px',
													right: '12px',
													display: { base: 'none', lg: 'block' },
												})}
											>
												<MeltyFigure pose="break" size={64} />
											</div>
										</PinnedArtifact>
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
													tone={
														project.pinned && facet === project.facets[0] ? 'accent' : 'neutral'
													}
												>
													{FACET_LABEL[facet] ?? facet}
												</Badge>
											))}
										</Cluster>
										{primaryLink ? (
											<p
												className={css({
													margin: '0',
													fontFamily: 'sans',
													fontSize: 'md',
												})}
											>
												<TextLink href={primaryLink.url} target="_blank" rel="noopener noreferrer">
													{LINK_LABEL[primaryLink.kind]}
													{primaryLink.label ? ` — ${primaryLink.label}` : ''}
												</TextLink>
											</p>
										) : null}
									</>
								)}
							</div>
							{/* ADR-0019 §2.5 — an asset published without a
							    rights record says so, on the page that shows
							    the asset. */}
							<PortfolioEvidenceNotice evidenceStatus={project.evidenceStatus} />
						</WorkshopInk>
					</PageSection>
					{SECTION_DEFINITIONS.map((section) => {
						const body = project[section.field];
						if (!body || body.trim() === '') return null;
						// Issue #1266 design-fix — Implementation earns the
						// feature beat and a screens rail when the work has
						// publishable non-cover media: the prose explains the
						// build, the pinned frames beside it ARE the result,
						// so decision → artifact reads in one glance instead
						// of across two full-width text bands.
						// Round-2 review — the same pairing now names itself:
						// a stencil tag marks the rail as the decision's
						// shipped result and each frame carries its index.
						const withScreens = section.id === 'implementation' && screens.length > 0;
						// Round-3 review — Evidence gets the confirming
						// packet: every destination the prose cites, deduped
						// and labelled by what it verifies, pinned beside
						// the prose instead of flattened into the far rail.
						const withEvidencePacket = section.id === 'evidence' && evidenceCitations.length > 0;
						return (
							<PageSection
								key={section.id}
								labelledBy={`portfolio-section-${section.id}`}
								separator
								name="prose"
								rhythm={withScreens ? 'feature' : 'body'}
								// Issue #1266 — the case-study prose is the
								// workshop's notebook: graph paper under the
								// markdown body.
								className={css({
									backgroundColor: 'workshop.paper',
									backgroundImage: workshopTextures.graph,
									backgroundSize: '120px 120px',
								})}
							>
								{/* Issue #1149 — the markdown body sections are the
								    PROSE sections the composition contract's
								    CL-11 exemption is scoped to. Naming them
								    makes the exemption exact: the hero, the
								    links section and the adjacent-works section
								    are still judged. */}
								<SectionHeading
									id={`portfolio-section-${section.id}`}
									eyebrow={section.eyebrow}
									title={section.title}
									description={section.description}
								/>
								{withScreens ? (
									<Grid template="12" gap="6" columnGap={{ base: '4', lg: '10' }}>
										<GridItem span={{ base: 12, lg: 7 }} className={css({ minWidth: '0' })}>
											<PortfolioMarkdown source={dedupeBody(body)} />
										</GridItem>
										<GridItem span={{ base: 12, lg: 5 }} className={css({ minWidth: '0' })}>
											<Stack gap="4">
												<StencilTag>result — the shipped surface</StencilTag>
												{screens.map((media, i) => (
													<PinnedArtifact
														key={media.r2Key}
														fastener="pin"
														tone="paper"
														tilt={i === 0 ? 0.7 : -0.7}
													>
														<p
															className={css({
																margin: '0',
																fontFamily: 'mono',
																fontSize: 'xs',
																letterSpacing: '0.06em',
																textTransform: 'uppercase',
																color: 'text.muted',
															})}
														>
															{/* Issue #1266 round-4 — each frame
															    names WHERE the decision shipped,
															    not just that it shipped: the
															    caption below is the recorded
															    surface (e.g. 公開版ポートフォリオ
															    一覧（rebuildup.dev）). */}
															frame {String(i + 1).padStart(2, '0')} · shipped surface
														</p>
														<PortfolioMediaFigure
															media={media}
															loading="lazy"
															frameAspectRatio="16 / 10"
														/>
														{/* Round-3 review — the caption
														    marks WHERE the decision
														    shipped: the recorded
														    surface name reads at body
														    size (caption, falling back
														    to alt) so the judgment →
														    screen pair is traceable,
														    not a footnote. */}
														<p
															className={css({
																margin: '0',
																fontFamily: 'sans',
																fontSize: 'sm',
																lineHeight: '1.6',
																color: 'text.default',
															})}
														>
															{media.caption ?? media.alt}
														</p>
													</PinnedArtifact>
												))}
											</Stack>
										</GridItem>
									</Grid>
								) : withEvidencePacket ? (
									<Grid template="12" gap="6" columnGap={{ base: '4', lg: '10' }}>
										<GridItem span={{ base: 12, lg: 7 }} className={css({ minWidth: '0' })}>
											{/* Round-3 — the prose keeps its words; every
											    cited destination lives ONCE, in the
											    packet, labelled by what it verifies. */}
											<PortfolioMarkdown source={evidenceBody(body)} />
										</GridItem>
										<GridItem span={{ base: 12, lg: 5 }} className={css({ minWidth: '0' })}>
											{/* The confirming packet — every destination
											    the evidence prose cites, deduped by URL and
											    pinned as one work order. Each entry's label
											    is the author's own words for what checking
											    it verifies; a URL that is also a project
											    link row keeps its kind eyebrow. */}
											<PinnedArtifact fastener="clip" tone="paperShade" tilt={0.8}>
												<Stack gap="3">
													<StencilTag>evidence — 確認先</StencilTag>
													<p
														className={css({
															margin: '0',
															fontFamily: 'sans',
															fontSize: 'sm',
															lineHeight: '1.6',
															color: 'text.muted',
														})}
													>
														この判断が実現したものを確認できる先です。
													</p>
													<Stack as="ul" gap="3" className={listResetClassName}>
														{evidenceCitations.map((citation) => {
															const projectLink = project.links.find(
																(link) => canonicalUrlKey(link.url) === citation.key,
															);
															const verdict = classifyHref(citation.url, DEFAULT_SITE_ORIGIN);
															const entryClass = css({
																display: 'flex',
																flexDirection: 'column',
																gap: '1',
																minWidth: '0',
																color: 'text.accent',
																textDecoration: 'underline',
																textUnderlineOffset: '0.18em',
																textDecorationThickness: '1px',
																_hover: { textDecorationThickness: '2px' },
																_focusVisible: focusRing,
															});
															const entryBody = (
																<>
																	<span className={css(eyebrowMonoXs)}>
																		{projectLink ? LINK_LABEL[projectLink.kind] : 'Source'}
																	</span>
																	{/* Round-4 — the label states what
																	    checking this link confirms; when the
																	    author cited the bare URL as its own
																	    text, the URL line below already says
																	    it — printing the label too would show
																	    the same destination twice in one entry. */}
																	{citation.label !== '' && citation.label !== citation.url ? (
																		<span
																			className={css({
																				fontFamily: 'sans',
																				fontSize: 'md',
																				fontWeight: '600',
																				overflowWrap: 'anywhere',
																			})}
																		>
																			{citation.label}
																		</span>
																	) : null}
																	<span
																		className={css({
																			fontFamily: 'mono',
																			fontSize: 'xs',
																			letterSpacing: '0.02em',
																			color: 'text.muted',
																			overflowWrap: 'anywhere',
																		})}
																	>
																		{citation.url}
																	</span>
																</>
															);
															return (
																<li key={citation.key}>
																	{verdict.outcome === 'allowed' ? (
																		<a
																			href={verdict.href}
																			target={verdict.target === '_blank' ? '_blank' : undefined}
																			rel={verdict.rel === '' ? undefined : verdict.rel}
																			className={entryClass}
																		>
																			{entryBody}
																		</a>
																	) : (
																		<span
																			className={css({
																				display: 'flex',
																				flexDirection: 'column',
																				gap: '1',
																			})}
																		>
																			{entryBody}
																		</span>
																	)}
																</li>
															);
														})}
													</Stack>
												</Stack>
											</PinnedArtifact>
										</GridItem>
									</Grid>
								) : section.id === 'motivation' ? (
									// Round-3 review — 動機 is usually a short
									// statement; pinned as the project's brief
									// card it stops reading as a lone paragraph
									// in a full-bleed band, and the flow into
									// 実装 stays tight.
									<PinnedArtifact
										fastener="clip"
										tone="paper"
										tilt={-0.8}
										className={css({ maxWidth: '46rem' })}
									>
										<Stack gap="4">
											<StencilTag>brief — 動機</StencilTag>
											<PortfolioMarkdown source={dedupeBody(body)} />
											{hasImplementation ? (
												// Round-4 — the brief does not dead-end:
												// it points into the 実装 section where
												// the same decision meets its screens.
												<a
													href="#portfolio-section-implementation"
													className={css({
														display: 'inline-flex',
														alignItems: 'center',
														alignSelf: 'flex-start',
														gap: '1',
														fontFamily: 'mono',
														fontSize: 'sm',
														color: 'text.default',
														textDecoration: 'none',
														_hover: { textDecoration: 'underline' },
														_focusVisible: focusRing,
													})}
												>
													この判断の実装 →
												</a>
											) : null}
										</Stack>
									</PinnedArtifact>
								) : (
									<PortfolioMarkdown source={dedupeBody(body)} />
								)}
							</PageSection>
						);
					})}
					{railLinks.length > 0 ? (
						<PageSection
							labelledBy="portfolio-section-links"
							separator
							tone="sunken"
							// Issue #1266 — the links are the project's tag
							// rail pinned to the pegboard.
							className={css({
								backgroundImage: workshopTextures.pegboard,
								backgroundSize: '96px 96px',
							})}
						>
							<WorkshopInk>
								{/* Issue #1166 — the links are SUPPORTING material: a
							    recessed band says so without a hue. The case-study
							    body above stays on the ground (it is the page's
							    reading surface, and the markdown's own headings
							    already divide it), and the related works below lift
							    off the page as its last statement. */}
								<SectionHeading id="portfolio-section-links" eyebrow="07" title="Links" />
								<Stack as="ul" gap="3" className={listResetClassName}>
									{railLinks.map((link) => (
										<li key={link.id}>
											<a
												href={link.url}
												target="_blank"
												rel="noopener noreferrer"
												className={css({
													display: 'inline-flex',
													gap: '3',
													alignItems: 'baseline',
													// Issue #871: a URL with no break opportunity
													// (e.g. `https://github.com/rebuildup/Aulymo_v03`)
													// is one unbreakable run. Without these three
													// properties the anchor's max-content width
													// exceeds the viewport at 390px and the WHOLE
													// document scrolls sideways (measured
													// 410 / 390). `flexWrap` lets the label and the
													// URL sit on separate lines; `minWidth: 0` lets
													// the flex item shrink below its content size;
													// `overflowWrap` supplies the break opportunity
													// inside the URL itself.
													flexWrap: 'wrap',
													minWidth: '0',
													maxWidth: '100%',
													overflowWrap: 'anywhere',
													fontFamily: 'sans',
													fontSize: 'md',
													color: 'text.accent',
													textDecoration: 'underline',
													textUnderlineOffset: '0.18em',
													textDecorationThickness: '1px',
													_focusVisible: focusRing,
													_hover: { textDecorationThickness: '2px' },
												})}
											>
												<span className={css(eyebrowMonoXs)}>{LINK_LABEL[link.kind]}</span>
												<span>{link.label ?? link.url}</span>
											</a>
										</li>
									))}
								</Stack>
							</WorkshopInk>
						</PageSection>
					) : null}
					{showAdjacent ? (
						<PageSection labelledBy="portfolio-section-adjacent" separator tone="raised">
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
								<SectionHeading
									id="portfolio-section-adjacent"
									title="隣接 project / Adjacent"
									description="このプロジェクトの前後に並ぶ project。"
								/>
								<Grid as="ul" columns={2} columnGap="6" rowGap="4" className={listResetClassName}>
									<li>
										{adjacent.prev ? (
											<a
												href={`/portfolio/${adjacent.prev.slug}`}
												className={css({
													display: 'flex',
													flexDirection: 'column',
													gap: '2',
													paddingBlock: '4',
													color: 'text.default',
													textDecoration: 'none',
													_focusVisible: {
														outline: '2px solid {colors.border.focus}',
														outlineOffset: '4px',
														borderRadius: '2px',
													},
													_hover: {
														textDecoration: 'underline',
													},
												})}
											>
												<span aria-hidden="true" className={css(eyebrowMonoXsLoose)}>
													← Previous
												</span>
												<span
													className={css({
														fontFamily: 'sans',
														fontSize: 'md',
														fontWeight: '600',
														color: 'text.default',
														lineHeight: '1.4',
													})}
												>
													{adjacent.prev.title}
												</span>
											</a>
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
											<a
												href={`/portfolio/${adjacent.next.slug}`}
												className={css({
													display: 'flex',
													flexDirection: 'column',
													gap: '2',
													paddingBlock: '4',
													color: 'text.default',
													textDecoration: 'none',
													textAlign: 'right',
													_focusVisible: {
														outline: '2px solid {colors.border.focus}',
														outlineOffset: '4px',
														borderRadius: '2px',
													},
													_hover: {
														textDecoration: 'underline',
													},
												})}
											>
												<span aria-hidden="true" className={css(eyebrowMonoXsLoose)}>
													Next →
												</span>
												<span
													className={css({
														fontFamily: 'sans',
														fontSize: 'md',
														fontWeight: '600',
														color: 'text.default',
														lineHeight: '1.4',
													})}
												>
													{adjacent.next.title}
												</span>
											</a>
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

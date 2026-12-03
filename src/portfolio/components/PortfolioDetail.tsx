import { Fragment, type ReactNode } from 'react';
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
import type { SectionTone } from '../../editorial/primitives/tone-styles';
import { CueTag } from '../../editorial/screening';
import { isFacetDerivedRole } from '../kind-labels';
import type { PortfolioAdjacent, PortfolioLink, PortfolioProject } from '../schema';
import { selectPortfolioVideo } from '../video-facade';
import { FACET_LABEL, LINK_LABEL } from '../vocabulary';
import { PortfolioMarkdown } from './Markdown';
import { PortfolioEvidenceNotice } from './PortfolioEvidenceNotice';
import { PortfolioMediaFigure } from './PortfolioMedia';
import { PortfolioVideoFacade } from './PortfolioVideoFacade';
import { type CaseAnnotation, caseAnnotationFor } from './case-annotations';
import { TitleRuns } from './title-runs';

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
		field: 'implementationMd',
	},
	{
		id: 'evidence',
		eyebrow: '05',
		title: '成果 / Evidence',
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
 * Per-section surface rhythm (Issue #1266 design-fix): the case
 * study used to run six identical ground bands, which is why the
 * page read as one long text column. The bands now alternate —
 * prose sections recess, the implementation detail and the
 * evidence payoff lift — so the composition changes as the
 * argument does. `sunken` / `raised` keep normal ink (only the
 * page ladder rebinds), so the markdown body needs no retuning.
 */
const SECTION_TONES: Readonly<Record<string, SectionTone>> = {
	motivation: 'ground',
	architecture: 'sunken',
	constraints: 'ground',
	implementation: 'sunken',
	evidence: 'raised',
	retrospective: 'ground',
};

/**
 * Per-section beat (Issue #1266 round-6, g04): the chapter's AREA
 * now matches its evidence weight — the acts that carry a diagram
 * or a published screen (implementation, evidence) keep the full
 * body beat, while the pure-prose framing acts tighten to the
 * half-beat so the heavy chapters read as the page's set pieces.
 * `compact` is the PageSection rhythm already used for "the
 * section that answers", never a density hack.
 */
const SECTION_RHYTHMS: Readonly<Record<string, 'body' | 'compact' | 'feature'>> = {
	motivation: 'body',
	architecture: 'compact',
	constraints: 'compact',
	implementation: 'body',
	evidence: 'feature',
	retrospective: 'compact',
};

export function PortfolioDetail({ project, adjacent }: PortfolioDetailProps) {
	const cover = project.media.find((m) => m.isCover) ?? project.media[0] ?? null;
	// Issue #1266 design-fix — the case study's media is partitioned
	// so no shot is asked to do two jobs. The hero keeps the cover;
	// the evidence payoff takes the first remaining screen (the
	// "published result" the reader came to verify); the
	// implementation section gets the rest as detail crops. When a
	// project publishes only the cover, evidence falls back to it —
	// the hero is then a teaser and the section is the payoff, not
	// a duplicated accident.
	const nonCoverMedia = project.media.filter((m) => m !== cover);
	const evidenceScreen = nonCoverMedia[0] ?? cover;
	const detailMedia = nonCoverMedia.slice(evidenceScreen !== cover ? 1 : 0);
	/* Issue #1266 round-3 (g04) — the case study's argument is
	   "judgment ↔ what appeared on screen", so the detail crops are
	   partitioned across the two acts that make claims: motivation
	   gets the FIRST detail crop (the screen that shows the problem
	   being answered) only when enough crops remain for the
	   implementation act to keep its own evidence; implementation
	   keeps the rest. Each act renders its prose beside its crops,
	   so a statement and the screen it produced are read together. */
	const motivationMedia =
		detailMedia.length >= 3 ? detailMedia.slice(0, 1) : ([] as typeof detailMedia);
	const implementationMedia = motivationMedia.length > 0 ? detailMedia.slice(1) : detailMedia;
	// The evidence section absorbs the reference links when it
	// renders (screen beside links is its composition); the
	// standalone end-note band then stands down so the same href
	// never prints twice. A project with links but no evidence body
	// keeps the band — the links still need a home.
	const annotation = caseAnnotationFor(project.slug);
	const hasEvidenceSection = (project.evidenceMd ?? '').trim() !== '';
	const showLinksSection = project.links.length > 0 && !hasEvidenceSection;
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
			<TitleRuns text={project.title} />
		</h1>
	);
	return (
		<>
			<SkipLink href="#portfolio-detail" />
			<main id="main">
				<article id="portfolio-detail" aria-labelledby="portfolio-detail-heading">
					<PageSection rhythm="hero" hero="evidence-split" labelledBy="portfolio-detail-heading">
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
												<TextLink href={primaryLink.url} target="_blank" rel="noopener noreferrer">
													{LINK_LABEL[primaryLink.kind]}
													{primaryLink.label ? ` — ${primaryLink.label}` : ''}
												</TextLink>
											</p>
										) : null}
									</div>
									<div className={css(vStackGap6)}>
										{cover ? <PortfolioMediaFigure media={cover} loading="eager" /> : null}
										{video ? <PortfolioVideoFacade video={video} /> : null}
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
					</PageSection>
					{SECTION_DEFINITIONS.map((section, sectionIndex) => {
						const body = project[section.field];
						if (!body || body.trim() === '') return null;
						const isEvidence = section.id === 'evidence';
						const isImplementation = section.id === 'implementation';
						const isMotivation = section.id === 'motivation';
						return (
							<PageSection
								key={section.id}
								labelledBy={`portfolio-section-${section.id}`}
								separator
								name="prose"
								rhythm={SECTION_RHYTHMS[section.id] ?? 'body'}
								tone={SECTION_TONES[section.id] ?? 'ground'}
							>
								{/* Issue #1149 — the markdown body sections are the
								    PROSE sections the composition contract's
								    CL-11 exemption is scoped to. Naming them
								    makes the exemption exact: the hero, the
								    links section and the adjacent-works section
								    are still judged. */}
								{/* Issue #1266 design expansion — each case-study
								    act opens with the booth's cue marker. */}
								<CueTag
									index={sectionIndex}
									label={section.id}
									timecodeSeed={30 + sectionIndex * 7}
									className={css({ marginBlockEnd: '4' })}
								/>
								<SectionHeading
									id={`portfolio-section-${section.id}`}
									eyebrow={section.eyebrow}
									title={section.title}
								/>
								{isEvidence ? (
									<>
										{/* Issue #1266 design-expansion round 2
										    (g04 review) — the results act leads
										    with the published screen at PROTAGONIST
										    scale (8/12, the widest frame below the
										    hero) and the reference links attached
										    to it in the remaining 4 tracks — the
										    evidence is the picture, the links are
										    its footnotes, never a trailing column
										    that competes with it. */}
										{evidenceScreen !== null || project.links.length > 0 ? (
											<Grid template="12" gap="6" className={css({ marginBlock: '8' })}>
												{evidenceScreen !== null ? (
													<GridItem span={{ base: 12, lg: project.links.length > 0 ? 8 : 12 }}>
														<Stack gap="4">
															<PortfolioMediaFigure
																media={{
																	...evidenceScreen,
																	caption:
																		annotation?.evidenceCaption ??
																		evidenceScreen.caption ??
																		evidenceScreen.alt,
																}}
																frameAspectRatio="16 / 9"
																frameObjectPosition="top"
															/>
															{/* Issue #1266 round-6 (g04) — the
														    implementation diagram's lanes
														    mapped onto THIS screen: each
														    region names where (or that) the
														    lane appears in the published
														    shot, so 設計判断 → 成果画面
														    is traced visually. */}
															<EvidenceRegionMap regions={annotation?.evidenceRegions} />
														</Stack>
													</GridItem>
												) : null}
												{project.links.length > 0 ? (
													<GridItem span={{ base: 12, lg: 4 }}>
														<EvidenceLinks links={project.links} />
													</GridItem>
												) : null}
											</Grid>
										) : null}
										<PortfolioMarkdown source={body} />
									</>
								) : isMotivation || isImplementation ? (
									<>
										{/* Issue #1266 round-9 (g04) — the
										    implementation act now OPENS with the
										    decision↔result pair: the diagram and
										    a crop of the outcome screen share one
										    view, with the region map naming where
										    each lane appears — the deep-reading
										    composition the sequential chapters
										    never gave this page. */}
										{isImplementation && annotation?.implementationDiagram ? (
											evidenceScreen !== null ? (
												<ImplementationPair
													diagram={annotation.implementationDiagram}
													screen={evidenceScreen}
													caption={annotation.evidenceCaption}
													regions={annotation.evidenceRegions}
												/>
											) : (
												<div className={css({ marginBlock: '8' })}>
													{annotation.implementationDiagram}
												</div>
											)
										) : null}
										<ProseWithScreenRail
											body={body}
											media={isMotivation ? motivationMedia : implementationMedia}
										/>
									</>
								) : (
									<PortfolioMarkdown source={body} />
								)}
							</PageSection>
						);
					})}
					{showLinksSection ? (
						<PageSection labelledBy="portfolio-section-links" separator tone="sunken">
							{/* Issue #1266 design expansion — the links band is
							    the programme's end-note cue. */}
							<CueTag
								index={7}
								label="End notes"
								timecodeSeed={77}
								className={css({ marginBlockEnd: '4' })}
							/>
							{/* Issue #1166 — the links are SUPPORTING material: a
							    recessed band says so without a hue. The case-study
							    body above stays on the ground (it is the page's
							    reading surface, and the markdown's own headings
							    already divide it), and the related works below lift
							    off the page as its last statement. */}
							<SectionHeading id="portfolio-section-links" eyebrow="07" title="Links" />
							<Stack as="ul" gap="3" className={listResetClassName}>
								{project.links.map((link) => (
									<li key={link.id}>
										<PortfolioLinkAnchor link={link} />
									</li>
								))}
							</Stack>
						</PageSection>
					) : null}
					{showAdjacent ? (
						<PageSection labelledBy="portfolio-section-adjacent" separator tone="raised">
							{/* Issue #1266 design expansion — adjacent works are
							    the next screening's title card. */}
							<CueTag
								index={8}
								label="Next screening"
								timecodeSeed={78}
								className={css({ marginBlockEnd: '4' })}
							/>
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

/**
 * One reference link, shared by the evidence column and the
 * standalone end-note band so the two presentations can never
 * drift (Issue #1266 design-fix). The Issue #871 comment moved
 * with the markup: the wrap/min-width/overflow properties are what
 * keep an unbreakable URL from scrolling the whole document at
 * 390px.
 */
function PortfolioLinkAnchor({ link }: { link: PortfolioLink }) {
	return (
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
	);
}

/**
 * The reference links as the evidence column's right-hand rail
 * (Issue #1266 design-fix): the same anchors the end-note band
 * renders, headed by a small "references" mark so the column
 * reads as evidence, not navigation.
 */
function EvidenceLinks({ links }: { links: readonly PortfolioLink[] }) {
	return (
		<Stack gap="4">
			<p
				className={css({
					margin: '0',
					fontFamily: 'mono',
					fontSize: 'xs',
					letterSpacing: '0.14em',
					textTransform: 'uppercase',
					color: 'text.muted',
				})}
			>
				References — 参照リンク
			</p>
			<Stack as="ul" gap="3" className={listResetClassName}>
				{links.map((link) => (
					<li key={link.id}>
						<PortfolioLinkAnchor link={link} />
					</li>
				))}
			</Stack>
		</Stack>
	);
}

/**
 * Prose-with-screen-rail (Issue #1266 round-3, g04 review): the
 * motivation and implementation acts argue a judgment, and the
 * published crops are the screens where that judgment appears — so
 * the markdown prose takes the wide track and the section's own
 * crops stack in the rail beside it, each captioned (`caption`
 * falls back to `alt`, the same annotation contract the old
 * full-width strip used). A section with no assigned crops renders
 * the plain markdown column — the rail never pads itself.
 */
function ProseWithScreenRail({
	body,
	media,
}: {
	body: string;
	media: PortfolioProject['media'];
}) {
	if (media.length === 0) {
		return <PortfolioMarkdown source={body} />;
	}
	return (
		<Grid
			template="12"
			gap="6"
			columnGap={{ base: '4', lg: '10' }}
			className={css({ marginBlock: '8' })}
		>
			<GridItem span={{ base: 12, lg: 7 }} className={css({ minWidth: '0' })}>
				<PortfolioMarkdown source={body} />
			</GridItem>
			<GridItem span={{ base: 12, lg: 5 }} className={css({ minWidth: '0' })}>
				<Stack gap="6">
					{media.map((item) => (
						<PortfolioMediaFigure
							key={item.id}
							media={{ ...item, caption: item.caption ?? item.alt }}
							frameAspectRatio="16 / 9"
							frameObjectPosition="top"
						/>
					))}
				</Stack>
			</GridItem>
		</Grid>
	);
}

/**
 * The region map shared by the evidence payoff and the
 * implementation pair (Issue #1266 round-9, g04): each row names a
 * region of the diagram and where — or whether — it appears on the
 * published screen, so 設計判断 → 成果画面 is traced with the eyes,
 * not only with prose. Renders nothing when the annotation carries
 * no regions.
 */
function EvidenceRegionMap({
	regions,
}: {
	regions: CaseAnnotation['evidenceRegions'];
}) {
	if (!regions || regions.length === 0) return null;
	return (
		<dl
			className={css({
				margin: '0',
				display: 'grid',
				gridTemplateColumns: {
					base: '1fr',
					sm: 'minmax(0, 14rem) minmax(0, 1fr)',
				},
				columnGap: '4',
				rowGap: '2',
			})}
		>
			{regions.map((region) => (
				<Fragment key={region.region}>
					<dt
						className={css({
							fontFamily: 'mono',
							fontSize: 'xs',
							letterSpacing: '0.04em',
							color: 'text.muted',
						})}
					>
						{region.region}
					</dt>
					<dd
						className={css({
							margin: '0',
							fontFamily: 'sans',
							fontSize: 'sm',
							lineHeight: '1.6',
							color: 'text.muted',
						})}
					>
						{region.note}
					</dd>
				</Fragment>
			))}
		</dl>
	);
}

/**
 * ImplementationPair — the detail page's own deep-reading
 * composition (Issue #1266 round-9, g04): ONE implementation
 * decision drawn as a diagram on the left, and on the right a
 * wide CROP of the published outcome screen with the short
 * annotation that says what was built and where the result
 * appears. Diagram and screen share one view — the reader does
 * not have to hold the implementation chapter in memory to read
 * the evidence chapter. The screen keeps its own `url` / alt /
 * caption contract; only the frame ratio changes (a letterbox
 * crop, `object-position: top`, so the crop reads as a cut of the
 * same shot, not a different image).
 */
function ImplementationPair({
	diagram,
	screen,
	caption,
	regions,
}: {
	diagram: ReactNode;
	screen: PortfolioProject['media'][number];
	caption?: string;
	regions?: CaseAnnotation['evidenceRegions'];
}) {
	return (
		<Grid template="12" gap="6" className={css({ marginBlock: '8' })}>
			<GridItem span={{ base: 12, lg: 5 }} className={css({ minWidth: '0' })}>
				<Stack gap="3">
					<p
						className={css({
							margin: '0',
							fontFamily: 'mono',
							fontSize: 'xs',
							letterSpacing: '0.14em',
							textTransform: 'uppercase',
							color: 'text.muted',
						})}
					>
						実装判断 / The decision
					</p>
					{diagram}
				</Stack>
			</GridItem>
			<GridItem span={{ base: 12, lg: 7 }} className={css({ minWidth: '0' })}>
				<Stack gap="4">
					<p
						className={css({
							margin: '0',
							fontFamily: 'mono',
							fontSize: 'xs',
							letterSpacing: '0.14em',
							textTransform: 'uppercase',
							color: 'text.muted',
						})}
					>
						成果画面 / Where the result appears
					</p>
					<PortfolioMediaFigure
						media={{ ...screen, caption: caption ?? screen.caption ?? screen.alt }}
						frameAspectRatio="21 / 9"
						frameObjectPosition="top"
					/>
					<EvidenceRegionMap regions={regions} />
				</Stack>
			</GridItem>
		</Grid>
	);
}

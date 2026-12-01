import { useEffect, useRef, useState } from 'react';
import { css, cx } from '../../../styled-system/css';
import { Badge } from '../../editorial/primitives/Badge';
import { Container } from '../../editorial/primitives/Container';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/Flow';
import { Grid } from '../../editorial/primitives/Grid';
import { PageSection } from '../../editorial/primitives/PageSection';
import { SectionHeading } from '../../editorial/primitives/SectionHeading';
import { SkipLink } from '../../editorial/primitives/SkipLink';
import { TextLink } from '../../editorial/primitives/TextLink';
import {
	eyebrowMonoXs,
	eyebrowMonoXsLoose,
	focusRing,
	noteMonoSm,
	pageTitleFlush,
	rowWrapGap3,
	sizeDisplay,
	tagMonoXsCaps,
	vStackGap6,
} from '../../editorial/primitives/shared-styles';
import {
	GrainOverlay,
	MeltyActor,
	SpatialRail,
	SpatialSection,
	SpatialStage,
	useSpatialRevealSections,
	useSpatialScrub,
} from '../../editorial/spatial';
import { isFacetDerivedRole } from '../kind-labels';
import type { PortfolioAdjacent, PortfolioProject } from '../schema';
import { selectPortfolioVideo } from '../video-facade';
import { FACET_LABEL, LINK_LABEL } from '../vocabulary';
import { PortfolioMarkdown } from './Markdown';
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

/**
 * Proposal B (field-ledger) case-study prose: markdown headings
 * read as survey stations — a squared rule down their leading
 * edge with a code-like inset, matching the ledger rows elsewhere.
 */
const panel = css({
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.strong',
	background: 'bg.surface',
});

const logListStyle = css({
	listStyle: 'none',
	margin: '0',
	padding: '0',
	display: 'flex',
	flexDirection: 'column',
});

const logEntryStyle = css({
	paddingBlock: '6',
	borderTopWidth: '1px',
	borderTopStyle: 'solid',
	borderTopColor: 'border.subtle',
	_first: {
		borderTopWidth: '0',
	},
});

const logEntryHeadStyle = css({
	display: 'flex',
	alignItems: 'baseline',
	justifyContent: 'space-between',
	gap: '4',
	flexWrap: 'wrap',
	paddingBlockEnd: '3',
	borderBottomWidth: '1px',
	borderBottomStyle: 'solid',
	borderBottomColor: 'border.subtle',
});

const ledgerProse = css({
	'& h3, & h4': {
		borderInlineStartWidth: '3px',
		borderInlineStartStyle: 'solid',
		borderInlineStartColor: 'border.strong',
		paddingInlineStart: '3',
	},
});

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
 * Issue #1266 round 3 (field-ledger) — the log is read RESULTS-FIRST:
 * evidence and implementation lead, the motive closes the entry.
 * This is the audit's reading order, deliberately not the canonical
 * SECTION_DEFINITIONS sequence the poster and the venue keep.
 */
const LOG_ORDER: readonly string[] = [
	'evidence',
	'implementation',
	'retrospective',
	'constraints',
	'architecture',
	'motivation',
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
		<h1
			id="portfolio-detail-heading"
			className={css({ ...pageTitleFlush, textWrap: 'balance', lineBreak: 'strict' })}
		>
			{project.title}
		</h1>
	);
	const sectionsRef = useSpatialRevealSections<HTMLElement>(70);
	const exhibitParallaxRef = useRef<HTMLDivElement | null>(null);
	// MeltyActor is decorative chrome, not article content: mount it
	// client-side only so the SSR `<article>` carries no sprite `<img>`
	// (the Issue #451 XSS boundary asserts the article emits none).
	// It renders `visibility: hidden` until the bus elects it anyway,
	// so deferring the mount one tick is visually inert.
	const [meltyMounted, setMeltyMounted] = useState(false);
	useEffect(() => setMeltyMounted(true), []);
	useSpatialScrub(exhibitParallaxRef, (progress) => {
		const el = exhibitParallaxRef.current;
		if (el) el.style.transform = `translateY(${(-progress * 24).toFixed(2)}px)`;
	});

	return (
		<>
			<SkipLink href="#portfolio-detail" />
			{/* Issue #1266 proposal B — the case study is an exhibition
			    case on the field: C.xx stations on the spine, facet
			    fields bleeding across section boundaries, Melty as the
			    case's resident. Content contract unchanged. */}
			<SpatialStage>
				<SpatialRail />
				<GrainOverlay />
				<main id="main" ref={sectionsRef}>
					<article id="portfolio-detail" aria-labelledby="portfolio-detail-heading">
						<SpatialSection
							station={{
								code: 'C.00',
								label: 'CASE',
								no: '/ CASE FILE',
								href: '/portfolio',
							}}
							ribbon={{ tone: 'field.design', overlap: '-120px', height: '200px' }}
							className={css({ position: 'relative' })}
						>
							<PageSection
								rhythm="hero"
								hero="evidence-split"
								labelledBy="portfolio-detail-heading"
								tone="field.design"
								paddingBlock={{ base: '10', lg: '14' }}
							>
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
										<>
											{/* SHT.C — the case record: catalog entry first
										    (title, summary, spec rows), then the
										    exhibit filed full-measure below. */}
											<div className={cx(panel, css({ padding: { base: '5', lg: '6' } }))}>
												<div
													className={css({
														display: 'flex',
														flexWrap: 'wrap',
														justifyContent: 'space-between',
														alignItems: 'baseline',
														gap: '3',
														paddingBlockEnd: '4',
														borderBlockEndWidth: '2px',
														borderBlockEndStyle: 'solid',
														borderBlockEndColor: 'border.strong',
													})}
												>
													<span className={css({ ...noteMonoSm, fontFamily: 'mono' })}>
														CASE — {project.slug.toUpperCase()}
													</span>
													<span
														className={css({
															...noteMonoSm,
															fontFamily: 'mono',
															color: 'text.muted',
														})}
													>
														FIELD RECORD
													</span>
												</div>
												<div
													className={css({
														display: 'grid',
														gridTemplateColumns: {
															base: '1fr',
															lg: 'minmax(0, 6fr) minmax(0, 6fr)',
														},
														gap: { base: '6', lg: '8' },
														alignItems: 'start',
													})}
												>
													<div>
														{detailHeading}
														<p
															className={css({
																margin: '4 0 0',
																fontFamily: 'sans',
																fontSize: 'lg',
																color: 'text.muted',
																lineHeight: '1.6',
																maxWidth: '60rem',
															})}
														>
															{project.summary}
														</p>
														<div className={css({ marginBlockStart: '6' })}>{rolePeriodList}</div>
														<Cluster
															aria-label="facets"
															gap="2"
															className={css({ marginBlockStart: '6' })}
														>
															{project.facets.map((facet) => (
																<Badge
																	key={facet}
																	tone={
																		project.pinned && facet === project.facets[0]
																			? 'accent'
																			: 'neutral'
																	}
																>
																	{FACET_LABEL[facet] ?? facet}
																</Badge>
															))}
														</Cluster>
														{primaryLink ? (
															<p
																className={css({
																	margin: '6 0 0',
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
													</div>
													<div ref={exhibitParallaxRef}>
														<p
															className={css({
																...noteMonoSm,
																margin: '0 0 4',
																letterSpacing: '0.14em',
															})}
														>
															EXHIBIT — COVER / VIDEO
														</p>
														<div className={css(vStackGap6)}>
															{cover ? (
																<PortfolioMediaFigure
																	media={cover}
																	loading="eager"
																	frameAspectRatio="4 / 3"
																/>
															) : null}
															{video ? <PortfolioVideoFacade video={video} /> : null}
														</div>
													</div>
												</div>
											</div>
										</>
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
										</>
									)}
								</div>
							</PageSection>
							{/* ADR-0019 §2.5 — an asset published without a
							    rights record says so, on the page that shows
							    the asset. It sits OUTSIDE the field.design
							    hero section: `Panel variant="subtle"` is not
							    allowed on field tones (layout-system.md
							    §4.3), and the disclosure keeps its boundary
							    on the ground either way. */}
							<Container className={css({ paddingBlockEnd: '8' })}>
								<PortfolioEvidenceNotice evidenceStatus={project.evidenceStatus} />
							</Container>
							{meltyMounted ? (
								<MeltyActor
									schedule={[
										{ until: 0.4, strip: 'look' },
										{ until: 0.75, strip: 'run-right' },
										{ until: 1, strip: 'wave' },
									]}
									className={css({ right: { base: '4%', lg: '9%' }, bottom: '10%' })}
								/>
							) : null}
						</SpatialSection>
						{/* Issue #1266 round 3 (field-ledger) — the case study is
						    ONE field notebook, not six ribboned sections: every
						    recorded entry rides the same sheet as a ruled log
						    entry with its station mark, read top to bottom. */}
						{SECTION_DEFINITIONS.some((section) => {
							const body = project[section.field];
							return body !== null && body !== undefined && body.trim() !== '';
						}) ? (
							<SpatialSection
								station={{ code: 'C.01', label: 'LOG' }}
								className={css({ position: 'relative' })}
							>
								<PageSection labelledBy="portfolio-case-log" separator name="prose" tone="sunken">
									<SectionHeading
										id="portfolio-case-log"
										eyebrow="01 — 06"
										title="Case log"
										description="観測ノート — 各項目は field note として一枚の帳票に記録。"
									/>
									<ol className={logListStyle}>
										{LOG_ORDER.flatMap((sectionId) =>
											SECTION_DEFINITIONS.filter((entry) => entry.id === sectionId),
										).map((section, sectionIndex) => {
											const body = project[section.field];
											if (!body || body.trim() === '') return null;
											return (
												<li key={section.id}>
													{/* Issue #1149 — the markdown body sections are the
													    PROSE sections the composition contract's
													    CL-11 exemption is scoped to. Each log entry
													    carries `data-section="prose"` so the exemption
													    stays exact. */}
													<section
														aria-labelledby={`portfolio-section-${section.id}`}
														data-section="prose"
														className={logEntryStyle}
													>
														<header className={logEntryHeadStyle}>
															<span className={css(eyebrowMonoXs)}>
																E.{String(sectionIndex + 1).padStart(2, '0')}
															</span>
															<h3
																id={`portfolio-section-${section.id}`}
																className={css({
																	margin: '0',
																	fontFamily: 'heading',
																	fontSize: 'xl',
																	fontWeight: '700',
																	color: 'text.default',
																	letterSpacing: '-0.01em',
																})}
															>
																{section.title}
															</h3>
														</header>
														<div className={ledgerProse}>
															<PortfolioMarkdown source={body} />
														</div>
													</section>
												</li>
											);
										})}
									</ol>
								</PageSection>
							</SpatialSection>
						) : null}
						{project.links.length > 0 ? (
							<SpatialSection
								station={{ code: 'C.07', label: 'LINKS' }}
								ribbon={{ tone: 'field.tool', overlap: '-100px', height: '160px' }}
								className={css({ position: 'relative' })}
							>
								<PageSection labelledBy="portfolio-section-links" separator tone="sunken">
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
								</PageSection>
							</SpatialSection>
						) : null}
						{showAdjacent ? (
							<SpatialSection
								station={{ code: 'C.08', label: 'NEXT', no: '/ ADJACENT' }}
								ribbon={{ tone: 'inverse', overlap: '-100px', height: '160px' }}
								className={css({ position: 'relative' })}
							>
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
										<Grid
											as="ul"
											columns={2}
											columnGap="6"
											rowGap="4"
											className={listResetClassName}
										>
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
								{meltyMounted ? (
									<MeltyActor
										schedule={[
											{ until: 0.5, strip: 'wave' },
											{ until: 1, strip: 'celebrate' },
										]}
										className={css({ left: { base: '6%', lg: '12%' }, bottom: '10%' })}
									/>
								) : null}
							</SpatialSection>
						) : null}
					</article>
				</main>
			</SpatialStage>
		</>
	);
}

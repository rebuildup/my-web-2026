import { useEffect, useRef, useState } from 'react';
import { css, cx } from '../../../styled-system/css';
import { Badge } from '../../editorial/primitives/Badge';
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
	rowWrapGap3,
	tagMonoXsCaps,
	vStackGap6,
} from '../../editorial/primitives/shared-styles';
import {
	GrainOverlay,
	MeltyActor,
	MeltySprite,
	PosterTag,
	SpatialPlate,
	SpatialRail,
	SpatialSection,
	SpatialStage,
	posterWrapStyle,
	useSpatialRevealSections,
	useSpatialScrub,
} from '../../editorial/spatial';
import { isFacetDerivedRole } from '../kind-labels';
import type { PortfolioAdjacent, PortfolioProject } from '../schema';
import { selectPortfolioVideo } from '../video-facade';
import { projectPeriodYear } from '../views';
import { FACET_LABEL, LINK_LABEL } from '../vocabulary';
import { PortfolioMarkdown } from './Markdown';
import { PortfolioEvidenceNotice } from './PortfolioEvidenceNotice';
import { PortfolioMediaFigure } from './PortfolioMedia';
import { PortfolioVideoFacade } from './PortfolioVideoFacade';

/**
 * PortfolioDetail — `/portfolio/[slug]` route surface.
 *
 * Issue #1266 proposal A (poster-plate): the case study is staged as
 * the print sheet's stations — D.00 cover (the work itself as the
 * hero plate, № from `displayOrder`), D.01 dossier (the markdown
 * sections + links), D.02 next (adjacent works as plates) and the
 * closing index band. The dossier contract is unchanged: same
 * sections, same omissions, same links block, same adjacent nav —
 * only the composition around it is new.
 *
 * First viewport contract:
 *   - Project name (h1)
 *   - One-sentence summary
 *   - Role (only when a role is recorded) + period + facet pills
 *   - Representative media (cover) as the hero plate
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

/* ------------------------------------------------------------------ */
/* Poster-plate case study (proposal A)                                  */
/* ------------------------------------------------------------------ */

/**
 * Proposal A (poster-plate) case-study prose: markdown headings
 * read as plate rulings — a heavy ink rule above each, matching the
 * plate grammar the rest of the page composes in.
 */
const dossierPlateStyle = css({
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.strong',
	padding: { base: '6', lg: '8' },
});

const porterProse = css({
	'& h3, & h4': {
		borderBlockStartWidth: '3px',
		borderBlockStartStyle: 'solid',
		borderBlockStartColor: 'border.strong',
		paddingBlockStart: '2',
	},
});

const heroSectionStyle = /*#__PURE__*/ css({
	position: 'relative',
	overflow: 'visible',
	borderBottomWidth: '1px',
	borderBottomStyle: 'solid',
	borderBottomColor: 'border.subtle',
	// The station mark (`D.00 — CASE`) hangs at +48px from the section
	// top and its label band runs to ~+60px; the first content row must
	// start below it on `lg` or the marginalia prints over the back
	// link. The block-end stays tight — only the start needs the
	// station clearance.
	paddingBlockStart: { base: '10', lg: '16' },
	paddingBlockEnd: { base: '10', lg: '10' },
});

const heroTitleStyle = /*#__PURE__*/ css({
	fontFamily: 'heading',
	fontWeight: '700',
	fontSize: { base: '3xl', md: '5xl', lg: '6xl' },
	lineHeight: '1.15',
	color: 'text.default',
	margin: '0',
	textWrap: 'balance',
});

const heroTitleJaStyle = /*#__PURE__*/ css({ display: 'block' });
const heroTitleEnStyle = /*#__PURE__*/ css({
	display: 'block',
	fontSize: { base: 'lg', md: 'xl' },
	fontWeight: '700',
	color: 'text.muted',
	letterSpacing: '0.08em',
	marginTop: '3',
});

const heroPlateWrapStyle = /*#__PURE__*/ css({
	position: 'relative',
	marginTop: '4',
});

const heroMeltyStyle = /*#__PURE__*/ css({
	position: 'absolute',
	right: { base: '0.5rem', lg: '1rem' },
	bottom: { base: '-2rem', lg: '-3rem' },
	width: '6rem',
	height: '6.5rem',
	pointerEvents: 'none',
	display: { base: 'none', lg: 'block' },
});

const plateMediaStyle = /*#__PURE__*/ css({
	display: 'block',
	width: '100%',
});

const adjacentPlateStyle = /*#__PURE__*/ css({
	display: 'flex',
	flexDirection: 'column',
	gap: '2',
	padding: '4',
	backgroundColor: 'bg.surface',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	color: 'text.default',
	textDecoration: 'none',
	minHeight: '9rem',
	_focusVisible: focusRing,
	_hover: {
		borderColor: 'border.strong',
	},
});

const adjacentPlateMetaStyle = /*#__PURE__*/ css({
	fontFamily: 'mono',
	fontSize: '2xs',
	letterSpacing: '0.14em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

const adjacentPlateTitleStyle = /*#__PURE__*/ css({
	fontFamily: 'sans',
	fontSize: 'md',
	fontWeight: '600',
	color: 'text.default',
	lineHeight: '1.4',
	marginTop: 'auto',
});

const adjacentPlateSpacerStyle = /*#__PURE__*/ css({
	display: 'block',
	padding: '4',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.06em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

function padNo(n: number): string {
	return String(n).padStart(3, '0');
}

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
	// Proposal A keeps the same single literal — the poster title
	// block (Ja statement + slug/№ second line) serves both branches.
	const plateNo = padNo(project.displayOrder);
	const detailHeading = (
		<h1 id="portfolio-detail-heading" className={heroTitleStyle}>
			<span className={heroTitleJaStyle}>{project.title}</span>
			<span className={heroTitleEnStyle}>
				{project.slug} — №{plateNo}
			</span>
		</h1>
	);
	const plateMetaParts: string[] = [];
	if (project.facets[0]) {
		plateMetaParts.push(FACET_LABEL[project.facets[0]] ?? project.facets[0]);
	}
	const plateYear = projectPeriodYear(project);
	if (plateYear !== null) plateMetaParts.push(String(plateYear));
	const plateMeta = plateMetaParts.join(' · ');
	const dossierSections = SECTION_DEFINITIONS.map((section) => {
		const body = project[section.field];
		if (!body || body.trim() === '') return null;
		return (
			<PageSection
				key={section.id}
				labelledBy={`portfolio-section-${section.id}`}
				separator
				name="prose"
			>
				{/* Issue #1149 — the markdown body sections are the
				    PROSE sections the composition contract's
				    CL-11 exemption is scoped to. Naming them
				    makes the exemption exact: the hero, the
				    links section and the adjacent-works section
				    are still judged. */}
				{/* Issue #1266 round 3 (poster-plate) — each dossier
				    section is a specimen plate: squared frame, the
				    heading and prose mounted inside the sheet. */}
				<div className={dossierPlateStyle}>
					<SectionHeading
						id={`portfolio-section-${section.id}`}
						eyebrow={section.eyebrow}
						title={section.title}
					/>
					<div className={porterProse}>
						<PortfolioMarkdown source={body} />
					</div>
				</div>
			</PageSection>
		);
	});
	const sectionsRef = useSpatialRevealSections<HTMLElement>(70);
	const plateParallaxRef = useRef<HTMLDivElement | null>(null);
	// MeltyActor is decorative chrome, not article content: mount it
	// client-side only so the SSR `<article>` carries no sprite `<img>`
	// (the Issue #451 XSS boundary asserts the article emits none).
	// It renders `visibility: hidden` until the bus elects it anyway,
	// so deferring the mount one tick is visually inert.
	const [meltyMounted, setMeltyMounted] = useState(false);
	useEffect(() => setMeltyMounted(true), []);
	useSpatialScrub(plateParallaxRef, (progress) => {
		const el = plateParallaxRef.current;
		if (el) el.style.transform = `translateY(${(-progress * 28).toFixed(2)}px)`;
	});

	return (
		<>
			<SkipLink href="#portfolio-detail" />
			<SpatialStage>
				<SpatialRail />
				<GrainOverlay />
				<main id="main" ref={sectionsRef}>
					<article id="portfolio-detail" aria-labelledby="portfolio-detail-heading">
						<SpatialSection
							station={{
								code: 'D.00',
								label: 'CASE',
								no: `/ №${plateNo}`,
							}}
						>
							<section
								aria-labelledby="portfolio-detail-heading"
								data-section="cover"
								data-spatial-section=""
								className={heroSectionStyle}
							>
								<div className={posterWrapStyle}>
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
									<PosterTag>Case study — №{plateNo} / the plate</PosterTag>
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
									    dead region, not a composition. Proposal A
									    frames the media column as the hero plate. */}
									{cover !== null || video !== null ? (
										<div
											className={css({
												display: 'grid',
												gridTemplateColumns: { base: '1fr', lg: 'minmax(0, 7fr) minmax(0, 5fr)' },
												gap: '6',
												alignItems: 'start',
											})}
										>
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
											<div className={css({ ...vStackGap6, order: { lg: -1 } })}>
												<div ref={plateParallaxRef} className={heroPlateWrapStyle}>
													{cover ? (
														<SpatialPlate
															index={plateNo}
															title={project.title}
															meta={plateMeta || undefined}
															className={plateMediaStyle}
														>
															<PortfolioMediaFigure media={cover} loading="eager" />
														</SpatialPlate>
													) : null}
													<MeltySprite
														strip="look"
														width={96}
														height={104}
														className={heroMeltyStyle}
													/>
												</div>
												{video ? <PortfolioVideoFacade video={video} /> : null}
											</div>
										</div>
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
								{/* ADR-0019 §2.5 — an asset published without a
								    rights record says so, on the page that shows
								    the asset. */}
								<PortfolioEvidenceNotice evidenceStatus={project.evidenceStatus} />
							</section>
							{/* the compositor's assistant — Melty walks the
							    cover plate while the visitor reads the dossier. */}
							{meltyMounted ? (
								<MeltyActor
									schedule={[
										{ until: 0.4, strip: 'look' },
										{ until: 0.75, strip: 'run-right' },
										{ until: 1, strip: 'wave' },
									]}
									width={96}
									height={104}
									className={css({
										right: { base: '4%', lg: '8%' },
										bottom: '12%',
									})}
								/>
							) : null}
						</SpatialSection>
						<SpatialSection
							station={{
								code: 'D.01',
								label: 'DOSSIER',
								no: `/ ${dossierSections.filter(Boolean).length + (project.links.length > 0 ? 1 : 0)} PLATES`,
							}}
						>
							{dossierSections}
							{project.links.length > 0 ? (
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
							) : null}
						</SpatialSection>
						{showAdjacent ? (
							<SpatialSection station={{ code: 'D.02', label: 'NEXT', no: '/ ADJACENT' }}>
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
														className={adjacentPlateStyle}
													>
														<span className={adjacentPlateMetaStyle}>← Previous plate</span>
														<span className={adjacentPlateTitleStyle}>{adjacent.prev.title}</span>
													</a>
												) : (
													<span className={adjacentPlateSpacerStyle} aria-hidden="true">
														← First project
													</span>
												)}
											</li>
											<li>
												{adjacent.next ? (
													<a
														href={`/portfolio/${adjacent.next.slug}`}
														className={cx(
															adjacentPlateStyle,
															css({ alignItems: 'flex-end', textAlign: 'right' }),
														)}
													>
														<span className={adjacentPlateMetaStyle}>Next plate →</span>
														<span className={adjacentPlateTitleStyle}>{adjacent.next.title}</span>
													</a>
												) : (
													<span
														className={cx(adjacentPlateSpacerStyle, css({ textAlign: 'right' }))}
														aria-hidden="true"
													>
														Last project →
													</span>
												)}
											</li>
										</Grid>
									</nav>
								</PageSection>
							</SpatialSection>
						) : null}
						<SpatialSection
							station={{ code: 'D.03', label: 'INDEX', no: '/ EXIT' }}
							className={css({ position: 'relative' })}
						>
							<PageSection
								labelledBy="portfolio-detail-closing-heading"
								rhythm="closing"
								tone="inverse"
								separator
								name="index"
							>
								<SectionHeading
									id="portfolio-detail-closing-heading"
									eyebrow="Index"
									title="目録に戻る"
									titleEn="Back to the ledger"
									description="この作品の前後と、公開している全作品の目録へ戻れます。"
								>
									<a
										href="/portfolio"
										className={css({
											display: 'inline-flex',
											alignItems: 'center',
											gap: '2',
											padding: '3',
											paddingInline: '5',
											backgroundColor: 'accent.solid',
											color: 'accent.onSolid',
											fontFamily: 'mono',
											fontSize: 'sm',
											letterSpacing: '0.08em',
											textTransform: 'uppercase',
											textDecoration: 'none',
											_focusVisible: focusRing,
										})}
									>
										Portfolio index →
									</a>
								</SectionHeading>
							</PageSection>
						</SpatialSection>
					</article>
				</main>
			</SpatialStage>
		</>
	);
}

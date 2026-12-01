import { useEffect, useRef, useState } from 'react';
import { css } from '../../../styled-system/css';
import { Badge } from '../../editorial/primitives/Badge';
import { Container } from '../../editorial/primitives/Container';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/Flow';
import { Grid, Split } from '../../editorial/primitives/Grid';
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
import { MeltyActor, useSpatialScrub } from '../../editorial/spatial';
import { DidacticLabel, VenueRoom, VenueShell } from '../../editorial/venue';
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
 * Proposal C (the venue) case-study prose: markdown headings read
 * as wall labels — a thin framed plaque with surface backing,
 * matching the didactic labels the gallery rooms carry.
 */
const galleryProse = css({
	'& h3, & h4': {
		display: 'inline-block',
		padding: '2',
		marginBlockEnd: '3',
		borderWidth: '1px',
		borderStyle: 'solid',
		borderColor: 'border.subtle',
		background: 'bg.surface',
	},
});

/**
 * The case vitrine: the piece hangs in a framed case with its
 * didactic label filed beneath — object first, wall text after.
 */
const vitrine = css({
	display: 'grid',
	// Single column: the didactic label files beneath the piece at
	// full measure. A side-by-side 8fr/4fr let the label's unbreakable
	// mono index (`PIECE — <SLUG>`) set a min-content floor that
	// squeezed the media track to ~300px — a small plate in a large
	// case. `minmax(0, …)` alone would still cap the plate at ~360px;
	// stacking gives the work the case's full width.
	gridTemplateColumns: '1fr',
	gap: '6',
	alignItems: 'start',
	padding: { base: '5', lg: '8' },
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	background: 'bg.surface',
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
		// `keep-all` stops CJK titles from breaking mid-word
		// (【二次創 / 作】 type orphans); `balance` still evens the
		// surviving break opportunities.
		<h1
			id="portfolio-detail-heading"
			className={css({ ...pageTitleFlush, textWrap: 'balance', wordBreak: 'keep-all' })}
		>
			{project.title}
		</h1>
	);
	// Issue #1266 proposal C — the case study is a single exhibition
	// room: E.xx rooms on the floor plan, didactic labels beside the
	// piece, Melty as the room's attendant. Content contract unchanged.
	const caseRooms = [
		{ code: 'E.00', label: 'Case' },
		...SECTION_DEFINITIONS.map((section, i) => ({
			code: `E.${String(i + 1).padStart(2, '0')}`,
			label: section.id,
		})),
		{ code: 'E.07', label: 'Links' },
		{ code: 'E.08', label: 'Next' },
	];
	const roomTones = [
		'raised',
		'field.code',
		'sunken',
		'field.writing',
		'inverse',
		'raised',
	] as const;
	const vitrineParallaxRef = useRef<HTMLDivElement | null>(null);
	// MeltyActor is decorative chrome, not article content: mount it
	// client-side only so the SSR `<article>` carries no sprite `<img>`
	// (the Issue #451 XSS boundary asserts the article emits none).
	// It renders `visibility: hidden` until the bus elects it anyway,
	// so deferring the mount one tick is visually inert.
	const [meltyMounted, setMeltyMounted] = useState(false);
	useEffect(() => setMeltyMounted(true), []);
	useSpatialScrub(vitrineParallaxRef, (progress) => {
		const el = vitrineParallaxRef.current;
		if (el) el.style.transform = `translateY(${(-progress * 20).toFixed(2)}px)`;
	});
	return (
		<>
			<SkipLink href="#portfolio-detail" />
			<VenueShell rooms={caseRooms} planLabel="Case plan">
				<main id="main">
					<article id="portfolio-detail" aria-labelledby="portfolio-detail-heading">
						<VenueRoom
							code="E.00"
							label="Case"
							no="/ CASE FILE"
							className={css({ position: 'relative' })}
						>
							<PageSection
								rhythm="hero"
								hero="evidence-split"
								labelledBy="portfolio-detail-heading"
								tone="raised"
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
											{/* The h1 takes the full measure above the
											    split: at display size a CJK case title is
											    7+ unbreakable characters and the 4fr copy
											    column (~307px) could only break it
											    mid-word. Full width it holds one line. */}
											{detailHeading}
											<Split>
												<div className={css(vStackGap6)}>
													<p
														className={css({
															margin: '0',
															fontFamily: 'sans',
															fontSize: 'lg',
															color: 'text.muted',
															lineHeight: '1.6',
															maxWidth: '60rem',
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
												{/* The piece hangs beside the wall text: the
											    vitrine case carries the work and its didactic
											    label, so the first viewport holds both the
											    title and the work itself. `Split` stacks
											    copy-then-media below `lg`, which also keeps
											    the document order a screen reader hears
											    (heading before image). A project with no
											    media keeps the plain stack — an empty
											    column would be a dead region, not a
											    composition. */}
												<div ref={vitrineParallaxRef} className={vitrine}>
													<div className={css(vStackGap6)}>
														{cover ? <PortfolioMediaFigure media={cover} loading="eager" /> : null}
														{video ? <PortfolioVideoFacade video={video} /> : null}
													</div>
													<DidacticLabel
														title={project.title}
														meta={
															[project.periodLabel, project.role].filter(Boolean).join(' — ') ||
															null
														}
														index={`PIECE — ${project.slug.toUpperCase()}`}
													/>
												</div>
											</Split>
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
								{/* ADR-0019 §2.5 — an asset published without a
							    rights record says so, on the page that shows
							    the asset. */}
								<PortfolioEvidenceNotice evidenceStatus={project.evidenceStatus} />
							</PageSection>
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
						</VenueRoom>
						{SECTION_DEFINITIONS.map((section, sectionIndex) => {
							const body = project[section.field];
							if (!body || body.trim() === '') return null;
							return (
								<VenueRoom
									key={section.id}
									code={`E.${String(sectionIndex + 1).padStart(2, '0')}`}
									label={section.id}
									className={css({ position: 'relative' })}
								>
									<PageSection
										labelledBy={`portfolio-section-${section.id}`}
										separator
										name="prose"
										tone={roomTones[sectionIndex % roomTones.length]}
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
										/>
										<div className={galleryProse}>
											<PortfolioMarkdown source={body} />
										</div>
									</PageSection>
								</VenueRoom>
							);
						})}
						{project.links.length > 0 ? (
							<VenueRoom code="E.07" label="Links" className={css({ position: 'relative' })}>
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
							</VenueRoom>
						) : null}
						{showAdjacent ? (
							<VenueRoom
								code="E.08"
								label="Next"
								no="/ ADJACENT"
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
							</VenueRoom>
						) : null}
					</article>
				</main>
			</VenueShell>
		</>
	);
}

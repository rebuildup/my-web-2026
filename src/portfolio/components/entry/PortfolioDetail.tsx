import { Fragment } from 'react';
import { css, cx } from '../../../../styled-system/css';
import { PageSection } from '../../../editorial/primitives/blocks/PageSection.tsx';
import { SectionHeading } from '../../../editorial/primitives/blocks/SectionHeading.tsx';
import { SkipLink } from '../../../editorial/primitives/blocks/SkipLink.tsx';
import { Badge } from '../../../editorial/primitives/controls/Badge.tsx';
import { Button } from '../../../editorial/primitives/controls/Button.tsx';
import { TextLink } from '../../../editorial/primitives/feedback/TextLink.tsx';
import { Breakout } from '../../../editorial/primitives/layout/Breakout.tsx';
import { Container } from '../../../editorial/primitives/layout/Container.tsx';
import { Cluster, Stack, listResetClassName } from '../../../editorial/primitives/layout/Flow.tsx';
import { Grid, GridItem } from '../../../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../../../editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../../../editorial/primitives/media/materialSymbolPaths.ts';
import {
	eyebrowMonoXs,
	eyebrowMonoXsLoose,
	focusRing,
	rowWrapGap3,
	tagMonoXsCaps,
} from '../../../editorial/primitives/type/shared-styles.ts';
import type { SectionTone } from '../../../editorial/primitives/type/tone-styles.ts';
import { CueTag } from '../../../editorial/screening';
import type { CanonWork } from '../../../editorial/screening/canon';
import { isFacetDerivedRole } from '../../data/kind-labels.ts';
import type { PortfolioAdjacent, PortfolioLink, PortfolioProject } from '../../data/schema.ts';
import { FACET_LABEL, LINK_LABEL } from '../../data/vocabulary.ts';
import { selectPortfolioVideo } from '../../media/facade.ts';
import { PortfolioMarkdown } from '../Markdown';
import { PortfolioVideoFacade } from '../PortfolioVideoFacade';
import { TitleRuns } from '../cards/title-runs.tsx';
import { PortfolioMediaFigure } from '../lists/Media.tsx';
import { PortfolioEvidenceNotice } from './PortfolioEvidenceNotice';
import { type CaseAnnotation, caseAnnotationFor } from './annotations.tsx';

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
	/**
	 * The work's primary operation, promoted to a button in the hero
	 * identity cluster (goal §15.3 Work detail: デモ・配布・ソースを
	 * 別の操作名で表示). Optional and proposal-agnostic — absent (the
	 * canonical default) the hero renders the plain text link it has
	 * always rendered, so no other surface changes.
	 */
	primaryAction?: { readonly label: string; readonly href: string; readonly external?: boolean };
	/**
	 * Issue #1266 (goal §15) — locked editorial canon record for the
	 * lead works (work-native material, all verified actions, honest
	 * diagram, and related work pointers).
	 */
	canonWork?: CanonWork;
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

export function PortfolioDetail({
	project,
	adjacent,
	primaryAction,
	canonWork,
}: PortfolioDetailProps) {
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
	const rolePeriodList = canonWork ? (
		<p
			lang="ja"
			className={css({
				margin: '0',
				fontFamily: 'mono',
				fontSize: 'sm',
				letterSpacing: '0.03em',
				color: '#dfd6ff',
			})}
		>
			{`担当: ${canonWork.roleJa} / ${canonWork.year}`}
		</p>
	) : hasRole || hasPeriod ? (
		<dl
			className={css({
				margin: '0',
				display: 'grid',
				gridTemplateColumns: { base: '1fr', sm: 'auto auto auto auto' },
				columnGap: '6',
				rowGap: '2',
				fontFamily: 'sans',
				fontSize: 'sm',
				color: '#d2cadf',
			})}
		>
			{hasRole ? (
				<>
					<dt className={css({ ...tagMonoXsCaps, color: '#b7adc9' })}>Role</dt>
					<dd className={css({ margin: '0', color: '#f4f1fb' })}>{project.role}</dd>
				</>
			) : null}
			{hasPeriod ? (
				<>
					<dt className={css({ ...tagMonoXsCaps, color: '#b7adc9' })}>Period</dt>
					<dd className={css({ margin: '0', color: '#f4f1fb' })}>{project.periodLabel}</dd>
				</>
			) : null}
		</dl>
	) : null;
	// Issue #1278 — one `<h1>` literal for both hero branches: the
	// a11y heading/landmark gate counts source occurrences.
	const detailHeading = (
		<h1
			id="portfolio-detail-heading"
			className={css({
				margin: '0',
				fontFamily: 'heading',
				fontSize: { base: '1.9rem', lg: 'clamp(2rem, 2.9vw, 2.75rem)' },
				fontWeight: '700',
				lineHeight: '1.2',
				letterSpacing: '-0.025em',
				color: '#ffffff',
				textWrap: 'balance',
			})}
		>
			<TitleRuns text={project.title} />
		</h1>
	);
	const heroActions = canonWork?.actions.length
		? canonWork.actions
		: primaryAction
			? [primaryAction]
			: [];
	const hasHeroVisual = canonWork !== undefined || cover !== null || video !== null;
	const renderSeparateVideoSection = video !== null && (canonWork !== undefined || cover !== null);
	return (
		<>
			<SkipLink href="#portfolio-detail" />
			<main id="main">
				<article id="portfolio-detail" aria-labelledby="portfolio-detail-heading">
					{/* Issue #1266 (proposal J) — dark cinema screening stage matching
					    Home and Portfolio Explorer, tightened so title, role, actions
					    and work-native artwork sit cleanly inside the 1440×900 first view. */}
					<PageSection
						rhythm="hero"
						hero="evidence-split"
						labelledBy="portfolio-detail-heading"
						className={css({
							backgroundColor: '#171322',
							color: '#ffffff',
							paddingBlockStart: { base: '6', lg: '8' },
							paddingBlockEnd: { base: '8', lg: '10' },
						})}
					>
						<div className={css({ display: 'flex', flexDirection: 'column', gap: '5' })}>
							<div
								className={css({
									...rowWrapGap3,
									alignItems: 'center',
									paddingBlockEnd: '4',
									borderBottomWidth: '1px',
									borderBottomStyle: 'solid',
									borderBottomColor: 'rgba(223, 214, 255, 0.16)',
								})}
							>
								<a
									href="/portfolio"
									className={css({
										fontFamily: 'sans',
										fontSize: 'xs',
										fontWeight: '600',
										letterSpacing: '0.04em',
										color: '#dfd6ff',
										textDecoration: 'none',
										_focusVisible: focusRing,
										_hover: {
											color: '#ffffff',
											textDecoration: 'underline',
										},
									})}
								>
									← 作品一覧に戻る
								</a>
								{canonWork ? (
									<span
										aria-hidden="true"
										className={css({
											fontFamily: 'mono',
											fontSize: 'xs',
											letterSpacing: '0.08em',
											color: '#b7adc9',
										})}
									>
										{`· ${canonWork.mediumJa} · ${canonWork.year}`}
									</span>
								) : project.facets[0] ? (
									<span
										aria-hidden="true"
										className={css({
											...eyebrowMonoXsLoose,
											color: '#b7adc9',
										})}
									>
										· {FACET_LABEL[project.facets[0]]}
									</span>
								) : null}
							</div>

							{hasHeroVisual ? (
								<div
									className={css({
										display: 'grid',
										gridTemplateColumns: { base: '1fr', lg: 'minmax(0, 0.92fr) minmax(0, 1.08fr)' },
										gap: { base: '6', lg: '10' },
										alignItems: 'start',
									})}
								>
									<div
										className={css({
											display: 'flex',
											flexDirection: 'column',
											gap: '4',
											minWidth: '0',
										})}
									>
										{detailHeading}
										{rolePeriodList}
										<p
											lang="ja"
											className={css({
												margin: '0',
												fontFamily: 'sans',
												fontSize: 'md',
												color: '#d2cadf',
												lineHeight: '1.7',
											})}
										>
											{canonWork?.descriptionJa ?? project.summary}
										</p>
										{heroActions.length > 0 ? (
											<div
												className={css({
													display: 'flex',
													flexWrap: 'wrap',
													gap: '3',
													alignItems: 'center',
													marginBlockStart: '2',
												})}
											>
												{heroActions.map((action, index) => (
													<Button
														key={action.href}
														as="a"
														href={action.href}
														target={action.external ? '_blank' : undefined}
														rel={action.external ? 'noopener noreferrer' : undefined}
														variant={index === 0 ? 'primary' : 'secondary'}
														data-testid={
															index === 0 ? 'portfolio-detail-primary-action' : undefined
														}
														className={
															index === 0
																? css({
																		backgroundColor: '#dfd6ff',
																		color: '#171322',
																		fontWeight: '700',
																		_hover: { backgroundColor: '#eee8ff', color: '#171322' },
																	})
																: css({
																		backgroundColor: 'transparent',
																		color: '#ffffff',
																		borderColor: '#7c7296',
																		_hover: {
																			backgroundColor: 'rgba(223, 214, 255, 0.14)',
																			borderColor: '#c5b6ff',
																			color: '#ffffff',
																		},
																	})
														}
													>
														{action.label}
													</Button>
												))}
											</div>
										) : primaryLink ? (
											<p
												className={css({
													margin: '0',
													marginBlockStart: '1',
													fontFamily: 'sans',
													fontSize: 'md',
												})}
											>
												<a
													href={primaryLink.url}
													target="_blank"
													rel="noopener noreferrer"
													className={css({
														color: '#dfd6ff',
														fontWeight: '600',
														textDecoration: 'underline',
														textUnderlineOffset: '0.2em',
														_hover: { color: '#ffffff' },
														_focusVisible: focusRing,
													})}
												>
													{LINK_LABEL[primaryLink.kind]}
													{primaryLink.label ? ` — ${primaryLink.label}` : ''}
												</a>
											</p>
										) : null}
										<Cluster aria-label="facets" gap="2">
											{project.facets.map((facet) => (
												<Badge
													key={facet}
													tone={
														project.pinned && facet === project.facets[0] ? 'accent' : 'neutral'
													}
													className={css({
														backgroundColor: 'rgba(223, 214, 255, 0.12)',
														color: '#e4dff0',
														borderColor: 'rgba(223, 214, 255, 0.28)',
													})}
												>
													{FACET_LABEL[facet] ?? facet}
												</Badge>
											))}
										</Cluster>
									</div>

									<div className={css({ minWidth: '0' })}>
										{canonWork ? (
											<figure
												className={css({
													margin: '0',
													borderRadius: 'sm',
													borderWidth: '1px',
													borderStyle: 'solid',
													borderColor: 'rgba(223, 214, 255, 0.18)',
													backgroundColor: '#0e0b16',
													overflow: 'hidden',
												})}
											>
												<div
													className={css({
														display: 'flex',
														alignItems: 'center',
														justifyContent: 'center',
														padding: { base: '3', lg: '4' },
														backgroundColor: '#0e0b16',
													})}
												>
													<img
														src={canonWork.material.src}
														alt={canonWork.material.alt}
														width={canonWork.material.width}
														height={canonWork.material.height}
														loading="eager"
														decoding="async"
														className={css({
															display: 'block',
															width: '100%',
															maxHeight: { base: '260px', lg: '380px' },
															height: 'auto',
															objectFit: 'contain',
														})}
													/>
												</div>
												<figcaption
													className={css({
														paddingBlock: '2',
														paddingInline: '4',
														borderTopWidth: '1px',
														borderTopStyle: 'solid',
														borderTopColor: 'rgba(223, 214, 255, 0.14)',
														backgroundColor: '#1f1930',
														fontFamily: 'mono',
														fontSize: 'xs',
														color: '#c4bad9',
													})}
												>
													{canonWork.material.caption}
												</figcaption>
											</figure>
										) : cover ? (
											<div
												className={css({
													borderRadius: 'sm',
													borderWidth: '1px',
													borderStyle: 'solid',
													borderColor: 'rgba(223, 214, 255, 0.18)',
													backgroundColor: '#0e0b16',
													padding: '3',
													'& img': {
														maxHeight: { base: '260px', lg: '380px' },
														objectFit: 'contain',
														backgroundColor: '#0e0b16',
														borderColor: 'transparent',
													},
													'& figcaption': {
														backgroundColor: '#1e192d',
														color: '#e4dff0',
														paddingBlock: '2',
														paddingInline: '3',
														borderRadius: 'xs',
													},
												})}
											>
												<PortfolioMediaFigure media={cover} loading="eager" />
											</div>
										) : video ? (
											<PortfolioVideoFacade video={video} />
										) : null}
									</div>
								</div>
							) : (
								<div className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
									{detailHeading}
									{rolePeriodList}
									<p
										lang="ja"
										className={css({
											margin: '0',
											fontFamily: 'sans',
											fontSize: 'md',
											color: '#d2cadf',
											lineHeight: '1.7',
											maxWidth: '720px',
										})}
									>
										{project.summary}
									</p>
									<Cluster aria-label="facets" gap="2">
										{project.facets.map((facet) => (
											<Badge
												key={facet}
												tone={project.pinned && facet === project.facets[0] ? 'accent' : 'neutral'}
												className={css({
													backgroundColor: 'rgba(223, 214, 255, 0.12)',
													color: '#e4dff0',
													borderColor: 'rgba(223, 214, 255, 0.28)',
												})}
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
											<a
												href={primaryLink.url}
												target="_blank"
												rel="noopener noreferrer"
												className={css({
													color: '#dfd6ff',
													fontWeight: '600',
													textDecoration: 'underline',
													textUnderlineOffset: '0.2em',
													_hover: { color: '#ffffff' },
													_focusVisible: focusRing,
												})}
											>
												{LINK_LABEL[primaryLink.kind]}
												{primaryLink.label ? ` — ${primaryLink.label}` : ''}
											</a>
										</p>
									) : null}
								</div>
							)}
						</div>
					</PageSection>
					{/* ADR-0019 §2.5 — an asset published without a rights record
					    says so on the page ground right beneath the dark stage so
					    the disclosure panel keeps full contrast. */}
					{project.evidenceStatus !== 'reviewed' ? (
						<Container className={css({ paddingBlockStart: '4' })}>
							<PortfolioEvidenceNotice evidenceStatus={project.evidenceStatus} />
						</Container>
					) : null}
					{/* Dedicated playable screening band when both cover/material and video exist. */}
					{renderSeparateVideoSection && video ? (
						<PageSection
							labelledBy="portfolio-section-screening"
							separator
							rhythm="compact"
							tone="sunken"
						>
							<CueTag
								index={0}
								label="Screening"
								timecodeSeed={19}
								className={css({ marginBlockEnd: '4' })}
							/>
							<SectionHeading id="portfolio-section-screening" title="デモ・映像を見る" />
							<div className={css({ marginBlockStart: '6', maxWidth: '820px' })}>
								<PortfolioVideoFacade video={video} />
							</div>
						</PageSection>
					) : null}
					{/* Issue #1266 (goal §15.4) — honest conceptual diagram from public source. */}
					{canonWork?.diagram ? (
						<PageSection labelledBy="portfolio-section-diagram" separator rhythm="compact">
							<CueTag
								index={1}
								label="Reel breakdown"
								timecodeSeed={24}
								className={css({ marginBlockEnd: '4' })}
							/>
							<SectionHeading
								id="portfolio-section-diagram"
								eyebrow={canonWork.diagram.eyebrow}
								title={canonWork.diagram.heading}
							/>
							<figure
								className={css({
									margin: '0',
									marginBlockStart: '6',
									maxWidth: '760px',
								})}
							>
								<div
									className={css({
										borderWidth: '1px',
										borderStyle: 'solid',
										borderColor: 'border.subtle',
										borderRadius: 'sm',
										backgroundColor: '#f1f1f7',
										overflow: 'hidden',
									})}
								>
									<img
										src={canonWork.diagram.src}
										alt={canonWork.diagram.alt}
										width={canonWork.diagram.width}
										height={canonWork.diagram.height}
										loading="lazy"
										decoding="async"
										className={css({
											display: 'block',
											width: '100%',
											height: 'auto',
										})}
									/>
								</div>
								<figcaption
									className={css({
										marginBlockStart: '3',
										fontFamily: 'mono',
										fontSize: 'xs',
										color: 'text.muted',
									})}
								>
									{canonWork.diagram.caption}
								</figcaption>
							</figure>
							<p
								lang="ja"
								className={css({
									margin: '0',
									marginBlockStart: '4',
									maxWidth: '680px',
									fontFamily: 'sans',
									fontSize: 'md',
									lineHeight: '1.7',
									color: 'text.muted',
								})}
							>
								{canonWork.diagram.note}
							</p>
						</PageSection>
					) : null}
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
										{/* Issue #1266 round-12/18 (g04) — the
										    outcome chapter is the detail page's
										    strongest scene: the published
										    screen ONCE at full measure, framed
										    on the band where this work's
										    features actually appear (round 18
										    tightened the crop — the nav and
										    margins no longer photobomb the
										    shot). The round-11 square crops
										    stay retired — `object-fit: cover`
										    re-framed the page's own headings
										    mid-word at the frame edge. The
										    region map underneath still traces
										    each diagram lane onto (or off) the
										    screen, and the reference links
										    close the chapter as a quiet row —
										    the image owns the beat, the
										    annotations support it. */}
										{evidenceScreen !== null || project.links.length > 0 ? (
											<div className={css({ marginBlock: '8' })}>
												{evidenceScreen !== null ? (
													<Stack gap="4">
														{/* Issue #1266 round-13 (g04) —
														    the outcome screen is the page's
														    LARGEST exhibit: it breaks out
														    of the canonical 1024 px measure
														    to the declared 1440 px wide
														    measure (Breakout's owned escape,
														    never a margin hack), so the
														    published result is physically
														    bigger than the hero cover it
														    is the proof of. The role eyebrow
														    names the frame's job — this is
														    where the decisions appear, not
														    another cover. */}
														<p className={css({ ...eyebrowMonoXs, margin: '0' })}>
															Published screen — 公開画面 · 判断の結果
														</p>
														{/* Issue #1266 round-28 (g04) — the
														    screen "receives" the SAME lane
														    label the implementation diagram
														    draws (`deliveryLane` is verbatim
														    the diagram's lane eyebrow), so
														    scrolling 実装 → 成果 traces one
														    labelled path instead of making
														    the reader assemble it from
														    prose. */}
														{annotation?.deliveryLane ? (
															<p
																className={css({
																	...eyebrowMonoXs,
																	margin: '0',
																	marginBlockStart: '2',
																	color: 'text.default',
																})}
															>
																配信経路 — served by {annotation.deliveryLane}
															</p>
														) : null}
														<Breakout variant="wide">
															<PortfolioMediaFigure
																media={{
																	...evidenceScreen,
																	caption:
																		annotation?.evidenceCaption ??
																		evidenceScreen.caption ??
																		evidenceScreen.alt,
																}}
																// Issue #1266 round-18 (g04) —
																// the tighter frame crops
																// to the works-display band;
																// the per-slug anchor picks
																// WHICH band of the bitmap
																// survives (`top` remains
																// the default for captures
																// whose feature sits high).
																frameAspectRatio={annotation?.evidenceFrameAspectRatio ?? '16 / 9'}
																frameObjectPosition={
																	annotation?.evidenceFrameObjectPosition ?? 'top'
																}
																// Issue #1266 round-29 (g04) —
																// the screen itself carries the
																// callouts: numbered badges pin
																// the regions that embody this
																// work's decisions, with the
																// legend underneath.
																frameOverlay={
																	annotation?.evidenceMarkers?.length ? (
																		<EvidenceScreenMarkers markers={annotation.evidenceMarkers} />
																	) : undefined
																}
															/>
														</Breakout>
														<EvidenceRegionMap regions={annotation?.evidenceRegions} />
														{annotation?.evidenceMarkers?.length ? (
															<EvidenceMarkerLegend markers={annotation.evidenceMarkers} />
														) : null}
													</Stack>
												) : null}
												{project.links.length > 0 ? (
													<div
														className={css({
															marginBlockStart: evidenceScreen !== null ? '8' : '0',
														})}
													>
														<EvidenceLinks links={project.links} />
													</div>
												) : null}
											</div>
										) : null}
										<PortfolioMarkdown source={body} />
									</>
								) : isMotivation || isImplementation ? (
									<>
										{/* Issue #1266 round-11/12/18 (g04) — the
										    implementation act is the DESIGN
										    chapter: the structure diagram
										    plus one annotation row per lane
										    (構成図 + 注釈, read side by side
										    since round 18). The outcome screen
										    does not appear here — it lives
										    once, large, in the
										    成果 chapter, so no judgment is
										    argued twice. */}
										{isImplementation && annotation?.implementationDiagram ? (
											/* Issue #1266 round-18 (g04) — the
											    実装 chapter's diagram is its
											    first-glance exhibit AND its
											    annotations now sit BESIDE it,
											    not under it: the drawn
											    decision and the fact each lane
											    rests on are read together, at
											    the top of the chapter, before
											    the prose rail begins. A project
											    without notes keeps the diagram
											    at full measure. */
											<div className={css({ marginBlock: '8' })}>
												{/* Issue #1266 round-29 (g04) — the
												    side column was too narrow for the
												    notes: at 5/12 the region labels
												    left the note text ~150px, which
												    wrapped every few characters. The
												    pair is now even (6/6): the new
												    vertical connection diagram reads
												    fine at half measure, and the
												    annotations get the width they
												    need. */}
												<Grid template="12" gap="6" columnGap={{ base: '4', lg: '10' }}>
													<GridItem
														span={{
															base: 12,
															lg: annotation.implementationNotes?.length ? 6 : 12,
														}}
														className={css({ minWidth: '0' })}
													>
														{annotation.implementationDiagram}
													</GridItem>
													{annotation.implementationNotes?.length ? (
														<GridItem
															span={{ base: 12, lg: 6 }}
															className={css({ minWidth: '0', alignSelf: 'start' })}
														>
															<EvidenceRegionMap regions={annotation.implementationNotes} />
														</GridItem>
													) : null}
												</Grid>
											</div>
										) : null}
										{isMotivation && annotation?.motivationDiagram ? (
											/* Issue #1266 round-19 (g04) — the
											   motivation chapter's prose can be a
											   single sentence, so the before →
											   decision → after figure the slug
											   annotation carries sits BESIDE the
											   prose at the chapter's top: the
											   cover→implementation transition
											   keeps a visual beat instead of
											   sagging into whitespace. */
											<div className={css({ marginBlock: '8' })}>
												<Grid template="12" gap="6" columnGap={{ base: '4', lg: '10' }}>
													<GridItem span={{ base: 12, lg: 7 }} className={css({ minWidth: '0' })}>
														{annotation.motivationDiagram}
													</GridItem>
													<GridItem
														span={{ base: 12, lg: 5 }}
														className={css({ minWidth: '0', alignSelf: 'start' })}
													>
														{motivationMedia.length > 0 ? (
															<ProseWithScreenRail body={body} media={motivationMedia} />
														) : (
															<PortfolioMarkdown source={body} />
														)}
													</GridItem>
												</Grid>
											</div>
										) : (
											<ProseWithScreenRail
												body={body}
												media={isMotivation ? motivationMedia : implementationMedia}
											/>
										)}
										{/* Issue #1266 round-13 (g04) — the
										    implementation chapter closes by
										    pointing INTO the outcome chapter:
										    each diagram lane is bound to the
										    matching spot on the published
										    screen in one short caption, and the
										    link jumps to the evidence section's
										    detailed region map — so 判断 →
										    公開画面 reads as one composition,
										    not two adjacent chapters. Rendered
										    only when the project actually has an
										    evidence chapter to land on. */}
										{isImplementation && hasEvidenceSection && annotation?.outcomeTrace ? (
											<DecisionOutcomeBridge trace={annotation.outcomeTrace} />
										) : null}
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
					{canonWork?.related && canonWork.related.length > 0 ? (
						<PageSection
							labelledBy="portfolio-section-related"
							separator
							rhythm="compact"
							tone="sunken"
						>
							<CueTag
								index={7}
								label="Next reel"
								timecodeSeed={75}
								className={css({ marginBlockEnd: '4' })}
							/>
							<SectionHeading id="portfolio-section-related" eyebrow="Next Reel" title="関連作品" />
							<Stack
								as="ul"
								gap="3"
								className={cx(listResetClassName, css({ marginBlockStart: '4' }))}
							>
								{canonWork.related.map((item) => (
									<li key={item.slug}>
										<a
											href={`/portfolio/${item.slug}`}
											className={css({
												display: 'inline-flex',
												alignItems: 'center',
												gap: '2',
												fontFamily: 'sans',
												fontSize: 'md',
												fontWeight: '600',
												color: 'text.default',
												textDecoration: 'underline',
												textUnderlineOffset: '0.2em',
												_hover: { color: 'text.accent' },
												_focusVisible: focusRing,
											})}
										>
											<span>{item.label}</span>
											<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
										</a>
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
 * The reference links as the evidence chapter's closing row
 * (Issue #1266 design-fix; full-width since round-12, g04): the
 * same anchors the end-note band renders, headed by a small
 * "references" mark so the row reads as evidence, not navigation.
 */
function EvidenceLinks({ links }: { links: readonly PortfolioLink[] }) {
	return (
		/* Issue #1266 round-12 (g04) — the links now close the chapter
		   as ONE quiet row under the full-measure screen: the image
		   owns the beat, so the references sit on the same baseline
		   instead of claiming a column of their own. */
		<div
			className={css({
				display: 'flex',
				flexWrap: 'wrap',
				alignItems: 'baseline',
				gap: '4',
			})}
		>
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
			<Cluster
				as="ul"
				gap="6"
				align="baseline"
				className={cx(listResetClassName, css({ margin: '0' }))}
			>
				{links.map((link) => (
					<li key={link.id}>
						<PortfolioLinkAnchor link={link} />
					</li>
				))}
			</Cluster>
		</div>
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
 * DecisionOutcomeBridge — the signpost that makes 実装 and 成果 one
 * composition (Issue #1266 round-13, g04). It restates the
 * implementation diagram's lanes as a short lane → screen-spot
 * table (`outcomeTrace`) and links into the evidence chapter's
 * detailed region map, so the reader can trace a design decision
 * from the diagram to the published screen without holding two
 * chapters in memory at once.
 */
function DecisionOutcomeBridge({
	trace,
}: {
	trace: NonNullable<CaseAnnotation['outcomeTrace']>;
}) {
	return (
		<div
			className={css({
				marginBlock: '8',
				padding: '6',
				borderWidth: '1px',
				borderStyle: 'solid',
				borderColor: 'border.subtle',
				borderRadius: 'md',
			})}
		>
			<p className={css({ ...eyebrowMonoXs, margin: '0', marginBlockEnd: '4' })}>
				Decision → outcome — 設計判断から公開画面へ
			</p>
			<EvidenceRegionMap regions={trace} />
			<p className={css({ margin: '0', marginBlockStart: '4' })}>
				<TextLink href="#portfolio-section-evidence">
					<span>成果章 — 公開画面の対応箇所（領域マップ）</span>
					<span aria-hidden="true"> →</span>
				</TextLink>
			</p>
		</div>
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
					// Issue #1266 round-29 (g04) — 14rem left the note
					// column ~150px inside the half-width rail, which
					// wrapped Japanese every few characters; 11rem
					// keeps the region label scannable and roughly
					// doubles the note's measure.
					sm: 'minmax(0, 11rem) minmax(0, 1fr)',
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
 * The numbered badge shared by the on-screen markers and the
 * legend (Issue #1266 round-29, g04): the operation fill (ink)
 * with the inverse label, so the pin reads on both light and
 * dark captures; the strong-rule border keeps it a boundary the
 * eye can find against any bitmap content.
 */
const evidenceMarkerBadgeClass = css({
	display: 'inline-flex',
	alignItems: 'center',
	justifyContent: 'center',
	width: '24px',
	height: '24px',
	borderRadius: 'full',
	backgroundColor: 'bg.accent',
	color: 'text.inverse',
	fontFamily: 'mono',
	fontSize: 'xs',
	fontWeight: '700',
	lineHeight: '1',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.strong',
});

/**
 * EvidenceScreenMarkers — the on-screen half of the outcome
 * chapter's callouts (Issue #1266 round-29, g04). Each badge is
 * positioned by percentage of the frame box so the pin lands on
 * the same spot of the bitmap at every viewport width; the whole
 * overlay is aria-hidden because `EvidenceMarkerLegend` carries
 * the same words as text.
 */
function EvidenceScreenMarkers({
	markers,
}: {
	markers: NonNullable<CaseAnnotation['evidenceMarkers']>;
}) {
	return (
		<span
			aria-hidden="true"
			className={css({ position: 'absolute', inset: '0', pointerEvents: 'none' })}
		>
			{markers.map((marker, index) => (
				<span
					key={marker.label}
					className={css({
						position: 'absolute',
						transform: 'translate(-50%, -50%)',
					})}
					// Percentage geometry is data, not a Panda token —
					// `left: '32%'` inside css() emits a `left_32%` class
					// with NO rule behind it (same trap PageSection
					// documents), so every pin collapsed to the frame's
					// top-left corner and rendered half-clipped.
					style={{ left: marker.left, top: marker.top }}
				>
					<span className={evidenceMarkerBadgeClass}>{index + 1}</span>
				</span>
			))}
		</span>
	);
}

/**
 * EvidenceMarkerLegend — the text half of the outcome callouts:
 * the same numbered badges and the same labels the on-screen pins
 * carry, so a reader who cannot see the overlay (or prefers text)
 * still gets which region embodies which decision.
 */
function EvidenceMarkerLegend({
	markers,
}: {
	markers: NonNullable<CaseAnnotation['evidenceMarkers']>;
}) {
	return (
		<ol
			className={css({
				margin: '0',
				marginBlockStart: '6',
				padding: '0',
				listStyle: 'none',
				display: 'flex',
				flexDirection: 'column',
				gap: '2',
			})}
		>
			{markers.map((marker, index) => (
				<li
					key={marker.label}
					className={css({ display: 'flex', gap: '3', alignItems: 'baseline' })}
				>
					<span className={evidenceMarkerBadgeClass} style={{ flexShrink: 0 }}>
						{index + 1}
					</span>
					<span
						className={css({
							fontFamily: 'sans',
							fontSize: 'sm',
							lineHeight: '1.6',
							color: 'text.muted',
						})}
					>
						{marker.label}
					</span>
				</li>
			))}
		</ol>
	);
}

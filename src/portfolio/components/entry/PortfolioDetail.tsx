import { css } from '../../../../styled-system/css';
import {
	FieldActionLink,
	FieldPaper,
	FigStamp,
	MarginNote,
	SpecimenSheet,
	Tape,
} from '../../../editorial/field-notes';
import type { CanonWork } from '../../../editorial/field-notes/canon.ts';
import { PageSection } from '../../../editorial/primitives/blocks/PageSection.tsx';
import { SectionHeading } from '../../../editorial/primitives/blocks/SectionHeading.tsx';
import { SkipLink } from '../../../editorial/primitives/blocks/SkipLink.tsx';
import { Badge } from '../../../editorial/primitives/controls/Badge.tsx';
import { Panel } from '../../../editorial/primitives/feedback/Panel.tsx';
import { TextLink } from '../../../editorial/primitives/feedback/TextLink.tsx';
import { Cluster, Stack, listResetClassName } from '../../../editorial/primitives/layout/Flow.tsx';
import { Grid, Split } from '../../../editorial/primitives/layout/Grid.tsx';
import {
	eyebrowMonoXs,
	eyebrowMonoXsLoose,
	focusRing,
	noteMonoSm,
	rowWrapGap3,
	tagMonoXsCaps,
	vStackGap6,
} from '../../../editorial/primitives/type/shared-styles.ts';
import { isFacetDerivedRole } from '../../data/kind-labels.ts';
import type { PortfolioAdjacent, PortfolioMedia, PortfolioProject } from '../../data/schema.ts';
import { FACET_LABEL, LINK_LABEL } from '../../data/vocabulary.ts';
import { selectPortfolioVideo } from '../../media/facade.ts';
import { PortfolioMarkdown } from '../Markdown.tsx';
import { PortfolioVideoFacade } from '../PortfolioVideoFacade.tsx';
import { formatProjectPeriod } from '../cards/Works.tsx';
import { PortfolioMediaFigure, isDeliverableMedia } from '../lists/Media.tsx';
import { TitleRuns } from '../showcase/title-runs.tsx';
import { PortfolioEvidenceNotice } from './PortfolioEvidenceNotice';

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
	 * Goal §15 canon metadata when this slug is one of the lead works
	 * (work-native specimen plate, verified actions, conceptual
	 * diagram, related-work pointers).
	 */
	canonWork?: CanonWork;
	/**
	 * The work's primary operation, promoted to a cobalt primary button
	 * in the hero dossier (goal §15.3 Work detail). Optional — absent
	 * `canonWork` and `primaryAction`, the hero falls back to the
	 * project's first non-video link.
	 */
	primaryAction?: { readonly label: string; readonly href: string; readonly external?: boolean };
}

/**
 * Issue #1266 v2 — the case study reads as a filed exhibit: every
 * numbered section eyebrow carries its `FIG.n` stamp in the margin
 * hand, the same grammar the field log uses for chapters.
 */
function figEyebrow(fig: string, label: string) {
	return (
		<span className={css({ display: 'inline-flex', alignItems: 'center', gap: '2' })}>
			<FigStamp fig={fig} />
			{label}
		</span>
	);
}

/**
 * Round-7 review (Issue #1266): the 実装 section must show ONE of
 * the prose's design judgments as a figure, not only describe it —
 * and the 成果 section must show where that judgment surfaced on
 * the public screen. The judgment is the in-app / external-API role
 * split, and it is detected from the AUTHORED body itself: the
 * diagram renders only when the markdown actually names both sides
 * (`Hono` = the external HTTP boundary, `TanStack` = the in-app UI /
 * internal-ops side), so no project inherits a figure its text does
 * not support.
 */
interface RoleSplit {
	readonly inApp: string;
	readonly external: string;
}

function detectRoleSplit(project: PortfolioProject): RoleSplit | null {
	const text = [project.implementationMd, project.architectureMd]
		.filter((body): body is string => typeof body === 'string' && body.trim() !== '')
		.join('\n');
	if (!text.includes('Hono') || !text.includes('TanStack')) return null;
	return { inApp: 'TanStack Start', external: 'Hono' };
}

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

export function PortfolioDetail({
	project,
	adjacent,
	canonWork,
	primaryAction,
}: PortfolioDetailProps) {
	// Round-16 review (Issue #1266): every figure this page mounts
	// must be DELIVERABLE — a `url: null` row has no bytes (the media
	// host is not configured for this runtime), so it counts as no
	// media and the page falls back to its typographic compositions
	// instead of painting placeholder frames at figure scale.
	const deliverable = project.media.filter(isDeliverableMedia);
	const cover = deliverable.find((m) => m.isCover) ?? deliverable[0] ?? null;
	// The work's OTHER published frames — the material the 実装
	// annotation and the 成果 plates draw on so each section's figure
	// carries a different read than the hero's 全景 (round-16 review:
	// 冒頭・実装・成果 used to repeat the same top screen).
	const galleryMedia = deliverable.filter((m) => !m.isCover);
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
	const roleSplit = detectRoleSplit(project);
	const implFigure = galleryMedia[0] ?? cover;
	const implFigureIsCover = implFigure !== null && implFigure === cover;
	const hasRole =
		project.role !== null && project.role.trim() !== '' && !isFacetDerivedRole(project.role);
	const displayedPeriod = formatProjectPeriod(project);
	const hasPeriod = displayedPeriod !== null;
	const effectiveActions =
		canonWork && canonWork.actions.length > 0
			? canonWork.actions
			: primaryAction
				? [primaryAction]
				: [];
	const hasVisualSpecimen = Boolean(canonWork?.material) || cover !== null || video !== null;
	let visibleSectionIndex = 0;

	const rolePeriodList = (
		<dl
			className={css({
				margin: '0',
				display: 'grid',
				gridTemplateColumns: { base: '1fr', sm: 'auto auto auto auto' },
				columnGap: '5',
				rowGap: '2',
				fontFamily: 'sans',
				fontSize: 'sm',
				color: 'text.muted',
			})}
		>
			{hasRole ? (
				<>
					<dt className={css(tagMonoXsCaps)}>Role</dt>
					<dd className={css({ margin: '0', color: 'text.default' })}>{project.role}</dd>
				</>
			) : null}
			{hasPeriod ? (
				<>
					<dt className={css(tagMonoXsCaps)}>Period</dt>
					<dd className={css({ margin: '0', color: 'text.default' })}>{displayedPeriod}</dd>
				</>
			) : null}
		</dl>
	);

	// One `<h1>` literal shared by both hero branches; `keep-all` +
	// `TitleRuns` (`<wbr />` at script boundaries) prevents Japanese/Latin
	// titles (e.g. `宇部高専祭ウェブサイト2025`) from splitting mid-word.
	const detailHeading = (
		<h1
			id="portfolio-detail-heading"
			lang="ja"
			className={css({
				margin: '0',
				fontFamily: 'heading',
				fontSize: 'clamp(1.5rem, 2.3vw, 2.15rem)',
				fontWeight: '700',
				lineHeight: '1.22',
				letterSpacing: '-0.025em',
				color: 'text.default',
				wordBreak: 'keep-all',
				overflowWrap: 'break-word',
				textWrap: 'balance',
			})}
		>
			<TitleRuns text={project.title} />
		</h1>
	);

	const dossierActions =
		effectiveActions.length > 0 ? (
			<div
				className={css({
					display: 'flex',
					flexWrap: 'wrap',
					alignItems: 'center',
					gap: '3',
				})}
			>
				{effectiveActions.map((action, index) => (
					<FieldActionLink
						key={action.href}
						href={action.href}
						target={action.external ? '_blank' : undefined}
						rel={action.external ? 'noopener noreferrer' : undefined}
						variant={index === 0 ? 'primary' : 'secondary'}
						data-testid={index === 0 ? 'portfolio-detail-primary-action' : undefined}
					>
						{action.label}
					</FieldActionLink>
				))}
			</div>
		) : primaryLink ? (
			<p
				className={css({
					margin: '0',
					fontFamily: 'sans',
					fontSize: 'md',
				})}
			>
				<TextLink href={primaryLink.url} target="_blank" rel="noopener noreferrer">
					{primaryLink.kind === 'other' && primaryLink.label
						? primaryLink.label
						: `${LINK_LABEL[primaryLink.kind]}${primaryLink.label ? ` — ${primaryLink.label}` : ''}`}
				</TextLink>
			</p>
		) : null;

	const dossierRightColumn = (
		<div
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '4',
				alignSelf: 'start',
				minWidth: '0',
			})}
		>
			<div className={css(rowWrapGap3)}>
				<a
					href="/portfolio"
					className={css({
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.04em',
						color: 'text.muted',
						textDecoration: 'none',
						_focusVisible: focusRing,
						_hover: {
							color: 'text.default',
							textDecoration: 'underline',
						},
					})}
				>
					← 作品一覧に戻る
				</a>
				{!canonWork && project.facets[0] ? (
					<span aria-hidden="true" className={css(eyebrowMonoXsLoose)}>
						· {FACET_LABEL[project.facets[0]]}
					</span>
				) : null}
				{canonWork ? (
					<span className={css(eyebrowMonoXsLoose)}>
						{`${canonWork.mediumJa} / ${canonWork.year}`}
					</span>
				) : null}
			</div>

			{detailHeading}

			{canonWork ? (
				<dl
					className={css({
						margin: '0',
						display: 'grid',
						gridTemplateColumns: 'auto 1fr',
						columnGap: '4',
						rowGap: '1',
						paddingBlock: '3',
						borderBlockWidth: '1px',
						borderBlockStyle: 'solid',
						borderBlockColor: 'border.subtle',
						fontSize: 'sm',
					})}
				>
					<dt className={css({ fontFamily: 'mono', fontSize: 'xs', color: 'text.muted' })}>担当</dt>
					<dd lang="ja" className={css({ margin: '0', fontWeight: '700', color: 'text.default' })}>
						{canonWork.roleJa}
					</dd>
					<dt className={css({ fontFamily: 'mono', fontSize: 'xs', color: 'text.muted' })}>
						実物・根拠
					</dt>
					<dd lang="ja" className={css({ margin: '0', color: 'text.default' })}>
						{canonWork.evidenceSummaryJa}
					</dd>
				</dl>
			) : (
				rolePeriodList
			)}

			<p
				lang="ja"
				className={css({
					margin: '0',
					fontFamily: 'sans',
					fontSize: 'md',
					color: 'text.muted',
					lineHeight: '1.7',
				})}
			>
				{canonWork?.descriptionJa ?? project.summary}
			</p>

			{dossierActions}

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

			{(canonWork?.related && canonWork.related.length > 0) ||
			(video !== null && canonWork?.diagram) ? (
				<FieldPaper
					as="aside"
					className={css({
						marginBlockStart: '2',
						padding: '4',
						display: 'flex',
						flexDirection: 'column',
						gap: '4',
					})}
				>
					{video !== null && canonWork?.diagram ? (
						<div className={css({ display: 'flex', flexDirection: 'column', gap: '2' })}>
							<div
								className={css({
									display: 'flex',
									alignItems: 'baseline',
									justifyContent: 'space-between',
									gap: '2',
									flexWrap: 'wrap',
								})}
							>
								<p className={css({ ...eyebrowMonoXs, margin: '0' })}>
									OBSERVATION NOTE — 観察要約
								</p>
								<FigStamp fig="FIG.02" />
							</div>
							<p
								lang="ja"
								className={css({
									margin: '0',
									fontFamily: 'sans',
									fontSize: 'xs',
									lineHeight: '1.65',
									color: 'text.muted',
								})}
							>
								{canonWork.diagram.note}
							</p>
							<p className={css({ margin: '0', fontFamily: 'mono', fontSize: 'xs' })}>
								<TextLink href="#portfolio-diagram-heading">実装の模式図を見る ↓</TextLink>
							</p>
						</div>
					) : null}
					{canonWork?.related && canonWork.related.length > 0 ? (
						<div
							className={css({
								display: 'flex',
								flexDirection: 'column',
								gap: '2',
								...(video !== null && canonWork.diagram
									? {
											paddingBlockStart: '3',
											borderBlockStartWidth: '1px',
											borderBlockStartStyle: 'solid',
											borderBlockStartColor: 'border.subtle',
										}
									: {}),
							})}
						>
							<div
								className={css({
									display: 'flex',
									flexWrap: 'wrap',
									alignItems: 'baseline',
									justifyContent: 'space-between',
									gap: '2',
								})}
							>
								<h2
									id="portfolio-related-heading"
									lang="ja"
									className={css({
										margin: '0',
										fontFamily: 'heading',
										fontSize: 'sm',
										fontWeight: '700',
										color: 'text.default',
									})}
								>
									関連作品
								</h2>
								<FigStamp fig="REF.01" />
							</div>
							<ul
								className={css({
									margin: '0',
									padding: '0',
									listStyle: 'none',
									display: 'flex',
									flexDirection: 'column',
									gap: '2',
								})}
							>
								{canonWork.related.map((item) => (
									<li key={item.slug}>
										<TextLink href={`/portfolio/${item.slug}`}>{item.label}</TextLink>
									</li>
								))}
							</ul>
						</div>
					) : null}
				</FieldPaper>
			) : null}
		</div>
	);

	return (
		<>
			<SkipLink href="#portfolio-detail" />
			<main id="main">
				<article id="portfolio-detail" aria-labelledby="portfolio-detail-heading">
					<PageSection
						rhythm="hero"
						hero="evidence-split"
						paired="both"
						labelledBy="portfolio-detail-heading"
					>
						{hasVisualSpecimen ? (
							<div
								className={css({
									display: 'grid',
									gridTemplateColumns: { base: '1fr', lg: 'minmax(0, 11fr) minmax(0, 9fr)' },
									gap: { base: '6', lg: '10' },
									alignItems: 'start',
								})}
							>
								{/* Left (~55%): Field Notes mounted specimen sheet with tape corners,
								    FIG.01 stamp, curated work-native artwork (or project cover),
								    and honest material caption directly beneath the plate. */}
								<div className={css(vStackGap6)}>
									{canonWork?.material ? (
										<FieldPaper
											as="figure"
											className={css({ margin: '0', padding: { base: '3', lg: '4' } })}
										>
											<div id="portfolio-fig-01" className={css({ position: 'relative' })}>
												<Tape position="top-left" rotate={-6} width="72px" />
												<Tape position="top-right" rotate={5} width="64px" />
												<div
													className={css({
														backgroundColor: 'bg.subtle',
														borderWidth: '1px',
														borderStyle: 'solid',
														borderColor: 'note.grid',
														borderRadius: '2px',
														padding: '2',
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
															height: 'auto',
															maxHeight: { base: '320px', lg: '460px' },
															objectFit: 'contain',
														})}
													/>
												</div>
												<figcaption
													className={css({
														display: 'flex',
														alignItems: 'baseline',
														justifyContent: 'space-between',
														gap: '3',
														flexWrap: 'wrap',
														marginBlockStart: '3',
														paddingBlockStart: '2',
														borderBlockStartWidth: '1px',
														borderBlockStartStyle: 'solid',
														borderBlockStartColor: 'note.grid',
													})}
												>
													<FigStamp fig="FIG.01" />
													<MarginNote flag="reference" className={css({ fontSize: 'xs' })}>
														{canonWork.material.caption}
													</MarginNote>
												</figcaption>
											</div>
										</FieldPaper>
									) : cover ? (
										<FieldPaper as="div" className={css({ padding: { base: '3', lg: '4' } })}>
											<div id="portfolio-fig-01" className={css({ position: 'relative' })}>
												<Tape position="top-left" rotate={-6} width="72px" />
												<PortfolioMediaFigure media={cover} loading="eager" />
												<div
													className={css({
														display: 'flex',
														alignItems: 'baseline',
														justifyContent: 'space-between',
														gap: '3',
														marginBlockStart: '3',
														paddingBlockStart: '2',
														borderBlockStartWidth: '1px',
														borderBlockStartStyle: 'solid',
														borderBlockStartColor: 'note.grid',
													})}
												>
													<FigStamp fig="FIG.01" />
													<MarginNote flag="reference" className={css({ fontSize: 'xs' })}>
														標本シート — specimen plate
													</MarginNote>
												</div>
											</div>
										</FieldPaper>
									) : null}
									{video ? <PortfolioVideoFacade video={video} /> : null}
								</div>
								{/* Right (~45%, aligned to top; ordered first on mobile so
								    title + primary actions sit above the fold): Field Notes archival dossier */}
								<div className={css({ order: { base: -1, lg: 0 }, minWidth: '0' })}>
									{dossierRightColumn}
								</div>
							</div>
						) : (
							<div className={css({ maxWidth: '720px' })}>{dossierRightColumn}</div>
						)}
						{/* ADR-0019 §2.5 — an asset published without a
						    rights record says so, on the page that shows
						    the asset. */}
						<PortfolioEvidenceNotice evidenceStatus={project.evidenceStatus} />
					</PageSection>

					{canonWork?.diagram ? (
						<PageSection labelledBy="portfolio-diagram-heading" separator>
							<SpecimenSheet
								eyebrow={`観察図版 — ${canonWork.diagram.eyebrow}`}
								title={canonWork.diagram.heading}
								titleLevel="h2"
								titleId="portfolio-diagram-heading"
								meta="PUBLIC IMPLEMENTATION"
								fig="FIG.02"
								tape="top-left"
								rotate={-0.3}
								scale
							>
								<div
									className={css({
										display: 'grid',
										gridTemplateColumns: { base: '1fr', lg: 'minmax(0, 7fr) minmax(0, 5fr)' },
										gap: { base: '5', lg: '8' },
										alignItems: 'start',
									})}
								>
									<figure className={css({ margin: '0', minWidth: '0' })}>
										<div
											className={css({
												backgroundColor: 'bg.canvas',
												borderWidth: '1px',
												borderStyle: 'solid',
												borderColor: 'note.grid',
												borderRadius: '2px',
												padding: '3',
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
											lang="ja"
											className={css({
												marginBlockStart: '2',
												fontFamily: 'mono',
												fontSize: 'xs',
												color: 'text.muted',
											})}
										>
											{canonWork.diagram.caption}
										</figcaption>
									</figure>
									<div
										className={css({
											display: 'flex',
											flexDirection: 'column',
											gap: '4',
											minWidth: '0',
										})}
									>
										<p
											lang="ja"
											className={css({
												margin: '0',
												fontFamily: 'sans',
												fontSize: 'sm',
												lineHeight: '1.75',
												color: 'text.default',
											})}
										>
											{canonWork.diagram.note}
										</p>
										<div
											className={css({
												paddingBlockStart: '3',
												borderBlockStartWidth: '1px',
												borderBlockStartStyle: 'solid',
												borderBlockStartColor: 'border.subtle',
												display: 'flex',
												flexDirection: 'column',
												gap: '2',
											})}
										>
											<p
												className={css({
													margin: '0',
													fontFamily: 'mono',
													fontSize: 'xs',
													letterSpacing: '0.08em',
													color: 'text.muted',
												})}
											>
												{`実物・根拠 — ${canonWork.evidenceSummaryJa}`}
											</p>
											<ul
												className={css({
													margin: '0',
													padding: '0',
													listStyle: 'none',
													display: 'flex',
													flexDirection: 'column',
													gap: '2',
												})}
											>
												{canonWork.actions.map((action) => (
													<li key={action.href}>
														<TextLink
															href={action.href}
															target={action.external ? '_blank' : undefined}
															rel={action.external ? 'noopener noreferrer' : undefined}
														>
															{action.label}
														</TextLink>
													</li>
												))}
											</ul>
										</div>
									</div>
								</div>
							</SpecimenSheet>
						</PageSection>
					) : null}

					{SECTION_DEFINITIONS.map((section) => {
						const body = project[section.field];
						if (!body || body.trim() === '') return null;
						const sectionNumber = String(++visibleSectionIndex).padStart(2, '0');
						// Design-fix round (Issue #1266): the 動機→実装→成果
						// flow stops being six identical text bands. The
						// motivation section names the plate it argues
						// toward; implementation pairs its prose with a
						// plate-reference annotation (thumbnail + caption
						// + anchor back to FIG.01); evidence mounts the
						// remaining media beside its prose so figure,
						// annotation and the links section that follows
						// sit adjacently.
						const isMotivation = section.id === 'motivation';
						const isImplementation = section.id === 'implementation';
						const isEvidence = section.id === 'evidence';
						// Round-16: the 成果 plates are the deliverable
						// gallery frames — the same set the 実装
						// annotation draws its first frame from, so the
						// two sections never argue about different
						// pictures and no undeliverable row mounts a
						// grey frame.
						const extraMedia = isEvidence
							? // The frame the 実装 annotation already mounts
								// does not repeat here — each figure keeps ONE
								// role (round-16: no screen twice).
								galleryMedia.filter((media) => media !== implFigure)
							: [];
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
								<SectionHeading
									id={`portfolio-section-${section.id}`}
									eyebrow={figEyebrow(`FIG.${sectionNumber}`, sectionNumber)}
									title={section.title}
								/>
								{isEvidence && (extraMedia.length > 0 || (roleSplit !== null && cover !== null)) ? (
									// Round-15 review (Issue #1266): the 成果
									// chapter's MAIN figure is the plate that
									// shows the outcome best — the BoundaryReceipt
									// zoom of the public screen's operating face —
									// mounted FIRST at reading size. The remaining
									// media demote to supplementary plates, each
									// with a caption that says what it shows
									// (stored caption, else the row's alt).
									<Stack gap="6" className={css({ marginBlockEnd: '8' })}>
										<p className={css({ margin: '0' })}>
											<MarginNote flag="done">
												成果の記録 —
												以下の図版が実物の証拠です。本文と末尾のリンクから対応関係を確認できます。
											</MarginNote>
										</p>
										{roleSplit !== null && cover !== null ? (
											// Round-7 review (Issue #1266): the 成果
											// section shows WHERE the implementation
											// judgment surfaced — a zoomed crop of
											// the public screen's operating face plus
											// a short note, not only the full plates.
											// Round-15: it leads the section — it IS
											// the outcome's main figure.
											<BoundaryReceipt media={cover} />
										) : null}
										{extraMedia.length > 0 ? (
											<Grid columns={2} gap="4">
												{extraMedia.map((media) => (
													<PortfolioMediaFigure
														key={media.id}
														media={media}
														frameAspectRatio="16 / 9"
														captionFallback={media.alt.trim() !== '' ? media.alt : undefined}
													/>
												))}
											</Grid>
										) : null}
									</Stack>
								) : null}
								{isMotivation ? (
									<p className={css({ margin: '0', marginBlockEnd: '6' })}>
										<MarginNote flag="reference">
											この動機に対応する画面は冒頭の図版（FIG.01）を参照してください。
										</MarginNote>
									</p>
								) : null}
								{isImplementation && implFigure !== null ? (
									<Split gap="6">
										<div className={css({ minWidth: '0' })}>
											<PortfolioMarkdown source={body} />
										</div>
										<PlateAnnotation
											media={implFigure}
											objectPosition={implFigureIsCover ? 'left bottom' : 'left top'}
											plateRef={implFigureIsCover ? 'FIG.01' : 'GALLERY'}
											anchorHref={implFigureIsCover ? '#portfolio-fig-01' : undefined}
											note="実装の記述に対応する画面 — この節で説明している設計判断が図版上に表れています。"
										/>
									</Split>
								) : (
									<PortfolioMarkdown source={body} />
								)}
								{/* Round-7 review (Issue #1266): the prose's
								    design judgment rendered as a small
								    diagram — 全景・実装・成果の図版がそれぞれ
								    異なる読みどころを持つ。 */}
								{isImplementation && roleSplit !== null ? (
									<div className={css({ marginBlockStart: '8' })}>
										<RoleSplitFigure split={roleSplit} />
									</div>
								) : null}
							</PageSection>
						);
					})}
					{project.links.length > 0 ? (
						<PageSection labelledBy="portfolio-section-links" separator tone="sunken">
							{/* Issue #1166 — the links are SUPPORTING material: a
							    recessed band says so without a hue. The case-study
							    body above stays on the ground (it is the page's
							    reading surface, and the markdown's own headings
							    already divide it), and the related works below lift
							    off the page as its last statement. */}
							<SectionHeading
								id="portfolio-section-links"
								eyebrow={figEyebrow('FIG.07', '07')}
								title="Links"
							/>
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
											{link.kind === 'other' && link.label ? null : (
												<span className={css(eyebrowMonoXs)}>{LINK_LABEL[link.kind]}</span>
											)}
											<span>{link.label ?? link.url}</span>
										</a>
									</li>
								))}
							</Stack>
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

/**
 * PlateAnnotation — the margin note a case study pins beside the
 * implementation prose (design-fix round, Issue #1266; crop
 * re-vocabularied by the round-3 review).
 *
 * Round-3 fix: the hero plate is a wide 16/9-ish mount, so the old
 * annotation re-mounted the SAME crop and added no information.
 * The reference print is now a PORTRAIT detail crop (`4 / 5`) of the
 * same bitmap — `object-fit: cover` keeps the full height of the
 * capture and narrows the window.
 *
 * Round-6 fix (defect): the centred crop cut the LEFT edge of every
 * text line — the screenshot's headings lost their line-starts and
 * the visible text could not be read through. The frame now anchors
 * `left top`: the portrait window still reads a different region
 * than the hero's wide crop, but the reading edge (where every
 * line begins) stays inside the frame, so the referenced content
 * is legible end to start. The FIG.01 anchor still jumps to the
 * hero mount.
 */
function PlateAnnotation({
	media,
	note,
	objectPosition = 'left top',
	plateRef = 'FIG.01',
	anchorHref = '#portfolio-fig-01',
}: {
	media: PortfolioMedia;
	note: string;
	/**
	 * Round-16 review (Issue #1266): the crop anchor. The cover's
	 * annotation anchors `left bottom` so it reads a DIFFERENT
	 * region than the hero's 全景 and the 成果 receipt's top band;
	 * a gallery frame keeps `left top` (the reading edge).
	 */
	objectPosition?: string;
	/** The plate reference the eyebrow names — `FIG.01` for the cover, `GALLERY` for another frame. */
	plateRef?: string;
	/** The back-link target; `undefined` drops it when the plate is not the hero cover. */
	anchorHref?: string;
}) {
	return (
		<SpecimenSheet
			eyebrow={`PLATE REF — ${plateRef} · DETAIL CROP`}
			meta="縦 crop — 行頭側を残す"
			fig="REF.01"
			tape="top-left"
			rotate={0.5}
		>
			<PortfolioMediaFigure
				media={media}
				frameAspectRatio="4 / 5"
				frameObjectPosition={objectPosition}
			/>
			<p className={css({ margin: '0' })}>
				<MarginNote flag="reference">{note}</MarginNote>
			</p>
			<p className={css({ margin: '0' })}>
				<MarginNote flag="reference">
					hero の横 crop とは別の領域 — 行頭を残す縦 crop で、文は行頭から読み切れます
				</MarginNote>
			</p>
			{anchorHref ? (
				<p className={css({ margin: '0' })}>
					<a
						href={anchorHref}
						className={css({
							fontFamily: 'mono',
							fontSize: 'sm',
							color: 'text.accent',
							textDecoration: 'underline',
							textUnderlineOffset: '0.18em',
							textDecorationThickness: '1px',
							_focusVisible: focusRing,
						})}
					>
						{plateRef} を見る ↑
					</a>
				</p>
			) : null}
		</SpecimenSheet>
	);
}

/**
 * RoleSplitFigure — the 実装 section's diagram figure (round-7
 * review, Issue #1266).
 *
 * The prose states the judgment in one sentence; this sheet draws
 * it: two panels — 画面内 (in-app UI / internal ops) and 外部向け
 * (the external HTTP boundary) — separated by the boundary rule,
 * so the split is legible before the reader parses the sentence.
 * Real labels only: the technology names come from `detectRoleSplit`,
 * which fires solely when the authored markdown names both sides.
 */
function RoleSplitFigure({ split }: { split: RoleSplit }) {
	return (
		<SpecimenSheet
			eyebrow="ROLE SPLIT — 設計判断の図"
			title="役割分担"
			titleLevel="h3"
			meta="画面内 ⇄ 外部向け — 1 Worker"
			fig="SPLIT.01"
			tape="top-left"
			rotate={-0.5}
		>
			<div
				className={css({
					display: 'grid',
					gridTemplateColumns: { base: '1fr', md: 'minmax(0, 1fr) auto minmax(0, 1fr)' },
					gap: { base: '4', md: '6' },
					alignItems: 'stretch',
				})}
			>
				<RolePanel
					eyebrow="画面内 — IN-APP"
					name={split.inApp}
					note="UI と内部処理 — server functions が画面の操作を閉じる"
				/>
				<div
					aria-hidden="true"
					className={css({
						display: 'flex',
						flexDirection: { base: 'row', md: 'column' },
						alignItems: 'center',
						justifyContent: 'center',
						gap: '2',
					})}
				>
					<BoundaryRule />
					<span
						className={css({
							...noteMonoSm,
							color: 'text.muted',
							whiteSpace: 'nowrap',
							writingMode: { base: 'horizontal-tb', md: 'vertical-rl' },
						})}
					>
						境界 / boundary
					</span>
					<BoundaryRule />
				</div>
				<RolePanel
					eyebrow="外部向け — EXTERNAL"
					name={split.external}
					note="HTTP 境界 — /api/v1 ・ webhooks ・ oauth を外部へ開く"
				/>
			</div>
			<p className={css({ margin: '0' })}>
				<MarginNote flag="reference">
					本文の設計判断を図化 — 画面内の操作と外部向け API の役割分担（FIG.04 の本文に対応）
				</MarginNote>
			</p>
		</SpecimenSheet>
	);
}

/** One side of the role split — a labelled panel, not a picture. */
function RolePanel({ eyebrow, name, note }: { eyebrow: string; name: string; note: string }) {
	return (
		<Panel variant="subtle" padding="4" className={css({ minWidth: '0' })}>
			<p
				className={css({
					margin: '0',
					fontFamily: 'mono',
					fontSize: 'xs',
					letterSpacing: '0.08em',
					textTransform: 'uppercase',
					color: 'text.muted',
				})}
			>
				{eyebrow}
			</p>
			<p
				className={css({
					margin: '0',
					marginBlockStart: '2',
					fontFamily: 'sans',
					fontSize: 'xl',
					fontWeight: '700',
					lineHeight: '1.3',
					color: 'text.default',
				})}
			>
				{name}
			</p>
			<p
				className={css({
					margin: '0',
					marginBlockStart: '2',
					fontFamily: 'sans',
					fontSize: 'sm',
					lineHeight: '1.6',
					color: 'text.muted',
					textWrap: 'pretty',
				})}
			>
				{note}
			</p>
		</Panel>
	);
}

/**
 * The hairline between the two role panels — a surveyor's rule:
 * horizontal on narrow layouts, vertical between the panels on wide
 * ones. Decorative (`aria-hidden` on the parent).
 */
function BoundaryRule() {
	return (
		<span
			className={css({
				display: 'block',
				flex: '1 1 0%',
				backgroundColor: 'border.strong',
				opacity: '0.55',
				width: { base: 'auto', md: '1px' },
				height: { base: '1px', md: 'auto' },
			})}
		/>
	);
}

/**
 * BoundaryReceipt — the 成果 section's "where it surfaced" figure
 * (round-7 review, Issue #1266).
 *
 * The hero plate is the wide 全景 and the 実装 annotation is a
 * portrait detail crop; this third reading zooms the cover's TOP
 * band (`21 / 9`, anchored `left top` so the reading edge survives —
 * the round-6 defect rule) — the masthead / navigation region,
 * i.e. the 画面内 side of the role split made visible. The note
 * names what the crop shows and links back to the 実装 diagram, so
 * figure → judgment → figure reads as one argument.
 */
function BoundaryReceipt({ media }: { media: PortfolioMedia }) {
	return (
		<SpecimenSheet
			eyebrow="DETAIL — 境界の表れ"
			title="公開面のどこに表れたか"
			titleLevel="h3"
			meta="cover 上端の拡大 crop"
			fig="REF.02"
			tape="top-left"
			rotate={0.5}
		>
			<PortfolioMediaFigure
				media={media}
				frameAspectRatio="21 / 9"
				frameObjectPosition="left top"
			/>
			<p className={css({ margin: '0' })}>
				<MarginNote flag="done">
					公開ページの操作面そのもの — 画面内側は TanStack Start が担い、外部向け API は同じ Worker
					の別 prefix（/api/v1）を Hono が担う
				</MarginNote>
			</p>
			<p className={css({ margin: '0' })}>
				<MarginNote flag="reference">
					hero の全景（FIG.01）とは別の読みどころ — 上端の操作面を拡大して読む
				</MarginNote>
			</p>
			<p className={css({ margin: '0' })}>
				<a
					href="#portfolio-section-implementation"
					className={css({
						fontFamily: 'mono',
						fontSize: 'sm',
						color: 'text.accent',
						textDecoration: 'underline',
						textUnderlineOffset: '0.18em',
						textDecorationThickness: '1px',
						_focusVisible: focusRing,
					})}
				>
					実装の役割分担図を見に行く ↑
				</a>
			</p>
		</SpecimenSheet>
	);
}

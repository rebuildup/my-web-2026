import { css } from '../../../styled-system/css';
import { FigStamp, MarginNote, SpecimenSheet, Tape } from '../../editorial/field-notes';
import { Badge } from '../../editorial/primitives/Badge';
import { Button } from '../../editorial/primitives/Button';
import { Container } from '../../editorial/primitives/Container';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/Flow';
import { Grid, Split } from '../../editorial/primitives/Grid';
import { PageSection } from '../../editorial/primitives/PageSection';
import { Panel } from '../../editorial/primitives/Panel';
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
import { isFacetDerivedRole } from '../kind-labels';
import type { PortfolioAdjacent, PortfolioMedia, PortfolioProject } from '../schema';
import { selectPortfolioVideo } from '../video-facade';
import { FACET_LABEL, LINK_LABEL } from '../vocabulary';
import { PortfolioMarkdown } from './Markdown';
import { PortfolioEvidenceNotice } from './PortfolioEvidenceNotice';
import { PortfolioMediaFigure, isDeliverableMedia } from './PortfolioMedia';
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
	/**
	 * The work's primary operation, promoted to a button in the hero
	 * identity cluster (goal §15.3 Work detail). Optional — absent the
	 * hero renders the plain text link it has always rendered.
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

export function PortfolioDetail({ project, adjacent, primaryAction }: PortfolioDetailProps) {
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
	// Round-7 review (Issue #1266): the 実装 diagram and the 成果
	// boundary receipt share ONE detected judgment — computed once
	// so the two figures can never argue about different splits.
	const roleSplit = detectRoleSplit(project);
	// Round-16 review (Issue #1266): the 実装 annotation's figure is
	// the work's FIRST gallery frame when one exists — a different
	// screen than the hero's 全景 — and otherwise a LOWER crop of the
	// cover (`left bottom` keeps the reading edge while showing the
	// region the top-band 成果 receipt does not). Each of the three
	// figures now has its own read: 全景 / 判断箇所の拡大 / 公開面の
	// 操作面.
	const implFigure = galleryMedia[0] ?? cover;
	const implFigureIsCover = implFigure !== null && implFigure === cover;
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
			{project.title}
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
								{/* Issue #1266 (proposal K) — the detail page
								    IS the specimen sheet: the margin note
								    names what the sheet records. */}
								<MarginNote flag="reference">標本シート — specimen sheet</MarginNote>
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
										{primaryAction ? (
											<div>
												<Button
													as="a"
													href={primaryAction.href}
													target={primaryAction.external ? '_blank' : undefined}
													rel={primaryAction.external ? 'noopener noreferrer' : undefined}
													variant="primary"
													data-testid="portfolio-detail-primary-action"
												>
													{primaryAction.label}
												</Button>
											</div>
										) : null}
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
										{cover ? (
											// Issue #1266 (proposal K) — the cover is the
											// sheet's mounted print: tape on the corner,
											// the FIG stamp pinned to the mat's foot.
											// Design-fix round: the plate carries an
											// anchor so the body sections can point
											// back at the exact screen they describe.
											<div id="portfolio-fig-01" className={css({ position: 'relative' })}>
												<Tape position="top-left" rotate={-6} width="72px" />
												<PortfolioMediaFigure media={cover} loading="eager" />
												<span
													className={css({
														position: 'absolute',
														bottom: '-14px',
														right: '10px',
														backgroundColor: 'note.paper',
														paddingInline: '1',
													})}
												>
													<FigStamp fig="FIG.01" />
												</span>
											</div>
										) : null}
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
									{primaryAction ? (
										<div>
											<Button
												as="a"
												href={primaryAction.href}
												target={primaryAction.external ? '_blank' : undefined}
												rel={primaryAction.external ? 'noopener noreferrer' : undefined}
												variant="primary"
												data-testid="portfolio-detail-primary-action"
											>
												{primaryAction.label}
											</Button>
										</div>
									) : null}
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
					{SECTION_DEFINITIONS.map((section) => {
						const body = project[section.field];
						if (!body || body.trim() === '') return null;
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
									eyebrow={figEyebrow(`FIG.${section.eyebrow}`, section.eyebrow)}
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
												成果の記録 — the plates below are the receipts; the prose and the project
												links that follow name what they evidence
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
											この動機が形になった画面は FIG.01 — the plate pinned to the hero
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
											note="実装の記述が対応する画面 — the decisions this section records are visible on the plate"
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
											<span className={css(eyebrowMonoXs)}>{LINK_LABEL[link.kind]}</span>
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

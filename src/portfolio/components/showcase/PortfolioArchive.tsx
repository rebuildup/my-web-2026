import { Fragment } from 'react';
import { css, cx } from '../../../../styled-system/css';
import { FigStamp, Reveal, Tape } from '../../../editorial/field-notes';
import { Badge } from '../../../editorial/primitives/controls/Badge.tsx';
import { listResetClassName } from '../../../editorial/primitives/layout/Flow.tsx';
import { Grid, GridItem } from '../../../editorial/primitives/layout/Grid.tsx';
import { focusRing, noteSansSmBody } from '../../../editorial/primitives/type/shared-styles.ts';
import type { PortfolioFacet, PortfolioMedia, PortfolioProject } from '../../data/schema.ts';
import { PORTFOLIO_FACETS } from '../../data/schema.ts';
import { FACET_LABEL, FACET_LABEL_JA } from '../../data/vocabulary.ts';
import { selectPortfolioVideo } from '../../media/facade.ts';
import { hasPeriodLabel, hasRecordedRole } from '../../views.ts';
import { PortfolioMediaFigure, isDeliverableMedia } from '../lists/Media.tsx';
import { TitleRuns } from './title-runs.tsx';

/**
 * PortfolioArchive — the catalogue layer of `/portfolio` (Issue #1318).
 *
 * The page is a two-layer surface (`docs/visual/site-concept-2026.md`
 * §5, audit finding #4 of `docs/verification/design/site-audit-2026-11-28.md`):
 *
 *   1. `SelectedWorks` — the curated exhibition band. It answers
 *      "what does this site stand behind" and carries the media.
 *   2. This archive — the COMPLETE public index, rendered as compact
 *      rows grouped by facet instead of the former uniform card
 *      grid. It answers "where is the work I am looking for". Each
 *      facet opens with a `DomainEntrance` threshold — the domain
 *      heading beside its representative work's figure and caption
 *      at reading size (round-6 review) — and the rows themselves
 *      stay typography, not posters: a catalog row is a line, not a
 *      card.
 *
 * Why facet groups and not another card grid
 * -----------------------------------------
 * The card grid treated all ~74 works as equals, which is exactly
 * the audit's finding #2 (等質カードグリッド乱用): every row paid
 * for a cover frame, a summary and a pill cluster whether or not the
 * visitor wanted any of it. The archive instead files each work
 * under its PRIMARY facet — `facets[0]`, the same rule `ProjectCard`'s
 * eyebrow word and `SelectedWorks`' category mark already apply — so
 * the facet filter chips above and the group headings here speak one
 * vocabulary. A work carrying several facets is filed once, under
 * its first; the remaining facets stay reachable through the filter.
 *
 * Band/list duplication is RESOLVED BY MARKING, not by hiding: a
 * work the band exhibits keeps its archive row (the archive claims
 * completeness — "every published work is here" — and a silent gap
 * would make that claim false) and carries a quiet `Selected` badge
 * that ties the row back to the exhibition above.
 *
 * Every row is server-rendered. The production smoke
 * (`e2e/prod-portfolio.spec.ts`) asserts each published slug appears
 * in the `/portfolio` HTML, so the archive must never defer rows to
 * a client-only expansion — there is no "show more" inside it. The
 * loader's cursor pagination still applies above 100 rows and the
 * route's `Load more` button appends them here unchanged.
 */
export interface PortfolioArchiveProps {
	projects: readonly PortfolioProject[];
	/**
	 * Slugs the Selected works band is exhibiting. Rows for these
	 * works render a `Selected` badge; the set is resolved by the
	 * caller (`resolveSelectedWorks`) so band and archive can never
	 * disagree about which works are curated.
	 */
	selectedSlugs: ReadonlySet<string>;
}

/** The facet a work is filed under — its first, or `other` when untagged. */
function primaryFacet(project: PortfolioProject): PortfolioFacet {
	return project.facets[0] ?? 'other';
}

/**
 * `2025 — Video production` style provenance for the row's quiet
 * meta line. Only RECORDED facts print: `periodLabel` when the row
 * carries one and `role` only when it is a person's role (the
 * facet-derived kind words are suppressed by `hasRecordedRole`, the
 * same guard the card and the detail page apply — Issue #813).
 */
function archiveMeta(project: PortfolioProject): string | null {
	const parts: string[] = [];
	if (hasPeriodLabel(project) && project.periodLabel) parts.push(project.periodLabel);
	if (hasRecordedRole(project) && project.role) parts.push(project.role);
	return parts.length > 0 ? parts.join(' · ') : null;
}

const groupCountClassName = /*#__PURE__*/ css({
	fontFamily: 'mono',
	fontSize: 'xs',
	fontWeight: '400',
	fontVariantNumeric: 'tabular-nums',
	color: 'text.muted',
});

/**
 * Facet exhibit spec (round-14 review, Issue #1266).
 *
 * The round-13 archive still showed every domain's showpiece in
 * the same `3 / 2` frame, so 開発 / 映像 / デザイン read as one
 * undifferentiated index. Each domain now declares the frame its
 * work actually is:
 *
 *   - `develop` — 操作画面: wide `16 / 10`, cropped from the
 *     reading edge (`left top`) so a screen's own header survives;
 *   - `video`   — 特徴が伝わるフレーム: `16 / 9`, centred — a
 *     motion still reads as a frame, not a screenshot;
 *   - `design`  — 造形が読める画像: portrait `4 / 5`, top-anchored
 *     — the form is the content, so the figure gets a taller,
 *     narrower plate and a narrower entrance column;
 *   - `other`   — the neutral `3 / 2` fallback.
 *
 * `splitWidth` is the SPLIT strip's figure measure — sized to the
 * same work type, so a mid-index break announces what kind of
 * work follows before the titles are read.
 */
interface FacetExhibit {
	readonly frameAspectRatio: string;
	readonly frameObjectPosition: string;
	readonly splitWidth: string;
	/** Entrance column split: heading / figure spans at `lg`. */
	readonly headingSpan: number;
	readonly figureSpan: number;
}

const FACET_EXHIBIT: Record<PortfolioFacet, FacetExhibit> = {
	develop: {
		frameAspectRatio: '16 / 10',
		frameObjectPosition: 'left top',
		splitWidth: '30rem',
		headingSpan: 5,
		figureSpan: 7,
	},
	video: {
		frameAspectRatio: '16 / 9',
		frameObjectPosition: 'center',
		// Round-18 review (Issue #1266, g04 defect): `26rem` is not a
		// Panda `sizes` step, so `max-w_26rem` generated NO rule and
		// the strip rendered at the full 960px measure — the
		// "大判枠" the review kept flagging. `24rem` is the nearest
		// valid step and keeps the facet ordering (develop 30 >
		// video/other 24 > design 20).
		splitWidth: '24rem',
		headingSpan: 5,
		figureSpan: 7,
	},
	design: {
		frameAspectRatio: '4 / 5',
		frameObjectPosition: 'center top',
		// Same invalid-token fix: `16rem` generated no rule; `20rem`
		// is the smallest valid `sizes` step.
		splitWidth: '20rem',
		headingSpan: 6,
		figureSpan: 6,
	},
	other: {
		frameAspectRatio: '3 / 2',
		frameObjectPosition: 'left top',
		splitWidth: '24rem',
		headingSpan: 5,
		figureSpan: 7,
	},
};

/**
 * The media a row's thumbnail shows — cover first, else the first
 * row. Round-16 review (Issue #1266, g04 defect): a row whose
 * `url` is `null` has no deliverable bytes (the media host is not
 * configured for this runtime), so it counts as NO media here —
 * the row, the domain entrance and the split strip all fall back
 * to their typographic compositions instead of mounting a large
 * empty placeholder figure.
 */
function rowMedia(project: PortfolioProject): PortfolioMedia | null {
	const usable = project.media.filter(isDeliverableMedia);
	return usable.find((m) => m.isCover) ?? usable[0] ?? null;
}

function isLandscape(media: PortfolioMedia): boolean {
	return media.width !== null && media.height !== null && media.width > media.height;
}

function isPortrait(media: PortfolioMedia): boolean {
	return media.width !== null && media.height !== null && media.height > media.width;
}

/**
 * The work a domain's showpiece should be (round-14 review,
 * Issue #1266): not "the first row with a cover" but the row whose
 * imagery matches what the domain IS —
 *
 *   - `video` prefers a project that actually publishes a playable
 *     video (`selectPortfolioVideo`), because its cover IS the
 *     characteristic frame the domain promises;
 *   - `develop` prefers a landscape cover — an operation screen is
 *     wide;
 *   - `design` prefers a portrait cover — the form is readable
 *     only when the plate is tall;
 *   - `other` / no match falls back to the first cover, then any
 *     media — the entrance stays honest rather than fabricating
 *     a frame.
 */
function pickExhibitProject(
	projects: readonly PortfolioProject[],
	facet: PortfolioFacet,
): PortfolioProject | null {
	// Round-16 review (Issue #1266): "has media" now means DELIVERABLE
	// media — a `url: null` row cannot paint a frame, so a domain
	// whose works only carry undeliverable rows gets the
	// typographic entrance, not a grey exhibit.
	const withMedia = projects.filter((p) => p.media.some(isDeliverableMedia));
	if (withMedia.length === 0) return null;
	if (facet === 'video') {
		const withVideo = withMedia.find((p) => selectPortfolioVideo(p.links) !== null);
		if (withVideo) return withVideo;
	}
	if (facet === 'develop') {
		const landscape = withMedia.find((p) => {
			const media = rowMedia(p);
			return media !== null && isLandscape(media);
		});
		if (landscape) return landscape;
	}
	if (facet === 'design') {
		const portrait = withMedia.find((p) => {
			const media = rowMedia(p);
			return media !== null && isPortrait(media);
		});
		if (portrait) return portrait;
	}
	return (
		withMedia.find((p) => p.media.some((m) => m.isCover && isDeliverableMedia(m))) ?? withMedia[0]
	);
}

/**
 * DomainEntrance — the per-facet threshold the archive crosses
 * (round-6 design review, Issue #1266).
 *
 * The round-4 entrance pinned a THUMBNAIL beside the domain
 * heading; the review read the long index as one undifferentiated
 * row stream because the category switch never got a plate of its
 * own. The entrance is now a two-column spread: the domain heading
 * and count on one side, the group's representative work — figure
 * AND caption at full column width — on the other, so heading and
 * face are read together as ONE threshold before the dense index
 * resumes underneath.
 *
 * The representative is chosen by `pickExhibitProject` — the work
 * whose imagery matches the domain (round-14 review, Issue #1266) —
 * mounted at reading size in the facet's own frame. The
 * whole entrance is a link into that work's case study: it is an
 * entrance, not decoration. A domain whose works carry no media
 * keeps the heading alone — the entrance stays honest rather than
 * fabricating a frame.
 *
 * Markup contract: NO `<li>` and no `data-slug` — the archive's
 * completeness contract counts rows, and the entrance is chrome,
 * not a row.
 */
function DomainEntrance({
	facet,
	domainIndex,
	projects: groupProjects,
}: {
	facet: PortfolioFacet;
	domainIndex: number;
	projects: readonly PortfolioProject[];
}) {
	// Round-14 review (Issue #1266): the representative is no longer
	// "the first row with a cover" — `pickExhibitProject` chooses the
	// work whose imagery IS the domain's showpiece (a playable-video
	// cover for 映像, a landscape screen for 開発, a portrait form
	// for デザイン), and the figure mounts in the facet's own frame.
	const exhibit = FACET_EXHIBIT[facet];
	const plateProject = pickExhibitProject(groupProjects, facet);
	const cover = plateProject ? rowMedia(plateProject) : null;
	const plateMeta = plateProject ? archiveMeta(plateProject) : null;
	return (
		<Reveal>
			<Grid template="12" gap="6" columnGap={{ base: '4', lg: '10' }}>
				<GridItem span={{ base: 12, lg: exhibit.headingSpan }} className={css({ minWidth: '0' })}>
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
						{`DOMAIN ${String(domainIndex + 1).padStart(2, '0')} — ${FACET_LABEL[facet]}`}
					</p>
					<h3
						className={css({
							display: 'flex',
							alignItems: 'baseline',
							gap: '3',
							flexWrap: 'wrap',
							margin: '0',
							marginBlockStart: '2',
							fontFamily: 'heading',
							fontSize: '3xl',
							fontWeight: '700',
							lineHeight: '1.15',
							letterSpacing: '-0.02em',
							color: 'text.default',
						})}
					>
						<span lang="ja">{FACET_LABEL_JA[facet]}</span>{' '}
						<span
							lang="en"
							className={css({
								fontWeight: '500',
								fontSize: 'lg',
								color: 'text.muted',
							})}
						>
							{FACET_LABEL[facet]}
						</span>
						<span className={groupCountClassName}>{groupProjects.length}</span>
					</h3>
					<p
						className={css({
							margin: '0',
							marginBlockStart: '4',
							fontFamily: 'sans',
							fontSize: 'md',
							lineHeight: '1.6',
							color: 'text.muted',
							textWrap: 'pretty',
							maxWidth: '30rem',
						})}
					>
						{groupProjects.length} 件 — 作品名は下の索引で走査できます。
					</p>
				</GridItem>
				{plateProject && cover ? (
					<GridItem span={{ base: 12, lg: exhibit.figureSpan }} className={css({ minWidth: '0' })}>
						<a
							href={`/portfolio/${plateProject.slug}`}
							aria-label={
								cover.caption || cover.alt ? undefined : `${plateProject.title} の詳細を見る`
							}
							className={css({
								display: 'block',
								position: 'relative',
								_focusVisible: focusRing,
							})}
						>
							<Tape position="top-left" rotate={-6} width="56px" />
							{/* Round-10 review (Issue #1266): `left top` anchors
							    the crop on the capture's reading edge — the same
							    rule the detail page's tall plate already keeps.
							    Round-14: the frame itself is now the facet's —
							    a screen for 開発, a frame for 映像, a form for
							    デザイン — so the domain's showpiece reads as
							    what the work IS before the title is read. */}
							<PortfolioMediaFigure
								media={cover}
								// Round-18 review (Issue #1266, g04 defect):
								// the domain entrance IS the category
								// transition's real work — it loads
								// eagerly so the plate is painted long
								// before a reader (or a capture) reaches
								// it, never a grey reserved box.
								loading="eager"
								frameAspectRatio={exhibit.frameAspectRatio}
								frameObjectPosition={exhibit.frameObjectPosition}
							/>
						</a>
						<div
							className={css({
								display: 'flex',
								alignItems: 'baseline',
								justifyContent: 'space-between',
								gap: '3',
								flexWrap: 'wrap',
								marginBlockStart: '3',
							})}
						>
							<a
								href={`/portfolio/${plateProject.slug}`}
								className={css({
									fontFamily: 'heading',
									fontSize: 'lg',
									fontWeight: '600',
									lineHeight: '1.3',
									color: 'text.default',
									textDecoration: 'underline',
									textUnderlineOffset: '0.18em',
									textDecorationThickness: '1px',
									textDecorationColor: 'border.strong',
									wordBreak: 'keep-all',
									_focusVisible: focusRing,
									_hover: { textDecorationColor: 'currentColor' },
								})}
							>
								<TitleRuns text={plateProject.title} />
							</a>
							{plateMeta ? <span className={metaClassName}>{plateMeta}</span> : null}
						</div>
						<p className={cx(summaryClassName, css({ marginBlockStart: '1' }))}>
							{plateProject.summary}
						</p>
					</GridItem>
				) : null}
			</Grid>
		</Reveal>
	);
}

const rowClassName = /*#__PURE__*/ css({
	display: 'block',
	paddingBlock: '3',
	// Row separators are hairlines, not boxes (layout-system.md §4):
	// longhand border props — the `borderBottom` shorthand is the
	// section-separator property C-1 reserves for PageSection.
	borderBottomWidth: '1px',
	borderBottomStyle: 'solid',
	borderBottomColor: 'border.subtle',
});

const rowHeadClassName = /*#__PURE__*/ css({
	display: 'flex',
	alignItems: 'baseline',
	gap: '3',
	flexWrap: 'wrap',
	// `minWidth: 0` keeps a long unbroken title from pushing the row
	// head past the measure.
	minWidth: '0',
});

const indexNumberClassName = /*#__PURE__*/ css({
	fontFamily: 'mono',
	fontSize: 'xs',
	fontVariantNumeric: 'tabular-nums',
	letterSpacing: '0.04em',
	color: 'text.muted',
});

const titleLinkClassName = /*#__PURE__*/ css({
	fontFamily: 'heading',
	fontSize: 'lg',
	fontWeight: '600',
	lineHeight: '1.3',
	letterSpacing: '-0.01em',
	color: 'text.default',
	textDecoration: 'underline',
	textUnderlineOffset: '0.18em',
	textDecorationThickness: '1px',
	textDecorationColor: 'border.strong',
	// Same mid-word-break rule as the SelectedWorks titles
	// (round-4 defect review, Issue #1266): `keep-all` + the
	// script-boundary `<wbr>`s `TitleRuns` emits make the index
	// rows break only where a reader would look — never inside
	// 「ウェブサイト」.
	wordBreak: 'keep-all',
	_focusVisible: focusRing,
	_hover: { textDecorationColor: 'currentColor' },
});

const summaryClassName = /*#__PURE__*/ css(noteSansSmBody, {
	marginBlockStart: '1',
	lineClamp: '2',
});

const metaClassName = /*#__PURE__*/ css({
	margin: '0',
	marginBlockStart: '1',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.04em',
	color: 'text.muted',
});

/**
 * Round-15 review (Issue #1266): the ledger row's thumbnail frame.
 * One squat `4 / 3` catalog mark for EVERY facet — deliberately NOT
 * the facet's plate frame, so a portrait design thumb can never
 * set the row's height. ~4.5rem tall at the `sm` thumb width,
 * shorter than any two-line row, so the text column owns the row's
 * rhythm and the large DomainEntrance / ArchiveSplit plates keep
 * the 緩急 between exhibits and index lines.
 */
const ROW_THUMB_FRAME = '4 / 3';

/**
 * The row's supplementary note — the media caption relocated from
 * the thumbnail column into the body-width text column (round-15
 * g04 defect fix). Quieter than the summary, same measure.
 */
const thumbCaptionClassName = /*#__PURE__*/ css(noteSansSmBody, {
	margin: '0',
	marginBlockStart: '1',
	color: 'text.muted',
	textWrap: 'pretty',
});

function ArchiveRow({
	project,
	number,
	selected,
}: {
	project: PortfolioProject;
	number: number;
	selected: boolean;
}) {
	const meta = archiveMeta(project);
	// Round-15 review (Issue #1266, g04 defect): the row thumbnail
	// mounts in ONE squat catalog frame (`ROW_THUMB_FRAME`), not the
	// facet's plate frame — a portrait `4 / 5` plate used to make
	// the thumbnail column the tallest thing in a short row, so the
	// row stretched vertically and left a dead column beside the
	// text. The thumb is now a fixed ~4.5rem-tall index mark that
	// never sets the row's height; the facet's frame still owns
	// the DomainEntrance and ArchiveSplit plates where the work is
	// shown at reading size.
	//
	// The media's own caption moves OUT of the thumbnail column
	// into the text column (`hideCaption` on the figure): under a
	// 6rem plate it wrapped a few characters per line — the
	// review's 「数文字ずつ折り返し」 defect. As a body-width line
	// it reads as the row's supplementary note, same column as
	// the summary and meta.
	const thumb = rowMedia(project);
	const thumbCaption = thumb?.caption?.trim() ? thumb.caption : null;
	return (
		<li className={rowClassName} data-slug={project.slug} data-selected={selected || undefined}>
			<div
				className={css({
					display: 'flex',
					alignItems: 'flex-start',
					gap: '4',
				})}
			>
				<div className={css({ flex: '1', minWidth: '0' })}>
					<div className={rowHeadClassName}>
						<span aria-hidden="true" className={indexNumberClassName}>
							{String(number).padStart(2, '0')}
						</span>
						<a href={`/portfolio/${project.slug}`} className={titleLinkClassName}>
							<TitleRuns text={project.title} />
						</a>
						{selected ? <Badge tone="neutral">Selected</Badge> : null}
					</div>
					<p className={summaryClassName}>{project.summary}</p>
					{meta ? <p className={metaClassName}>{meta}</p> : null}
					{thumbCaption ? <p className={thumbCaptionClassName}>{thumbCaption}</p> : null}
				</div>
				{thumb ? (
					<a
						href={`/portfolio/${project.slug}`}
						aria-label={
							thumb.caption
								? `${thumb.caption} — ${project.title}`
								: `${project.title} — case study`
						}
						className={css({
							flexShrink: '0',
							width: { base: '4.5rem', sm: '6rem' },
							display: 'block',
							_focusVisible: focusRing,
						})}
					>
						<PortfolioMediaFigure
							media={thumb}
							loading="lazy"
							frameAspectRatio={ROW_THUMB_FRAME}
							frameObjectPosition="left top"
							hideCaption
						/>
					</a>
				) : null}
			</div>
		</li>
	);
}

/**
 * ArchiveSplit — the mid-index visual break (round-9 review, Issue
 * #1266).
 *
 * The round-6 DomainEntrance marks where a FACET begins; inside a
 * long facet the rows still ran at one density for dozens of
 * entries, so 流し読み lost both the group's subdivisions and the
 * reader's place in the catalogue. Every `ARCHIVE_SPLIT_EVERY`
 * rows the index now crosses a SPLIT strip: a plate number, the
 * catalog-number range it covers, and the chunk's representative
 * work — figure AND caption when the chunk publishes media, a
 * typographic subheading when it does not.
 *
 * Markup contract: the strip is chrome, not a row — no `<li>`, no
 * `data-slug` — so the archive's completeness count
 * (`PortfolioArchive.test.tsx`, the prod smoke) is unchanged, and
 * every work still renders as its own ledger row.
 */
function ArchiveSplit({
	fig,
	facet,
	from,
	to,
	project,
}: {
	fig: string;
	facet: PortfolioFacet;
	from: number;
	to: number;
	project: PortfolioProject;
}) {
	const exhibit = FACET_EXHIBIT[facet];
	const cover = rowMedia(project);
	const meta = archiveMeta(project);
	return (
		<div
			className={css({
				paddingBlock: '8',
				borderBlockStartWidth: '1px',
				borderBlockStartStyle: 'solid',
				borderBlockStartColor: 'border.subtle',
				borderBlockEndWidth: '1px',
				borderBlockEndStyle: 'solid',
				borderBlockEndColor: 'border.subtle',
				display: 'flex',
				flexDirection: 'column',
				gap: '4',
			})}
		>
			<p
				className={css({
					margin: '0',
					display: 'flex',
					alignItems: 'baseline',
					gap: '3',
					flexWrap: 'wrap',
					fontFamily: 'mono',
					fontSize: 'xs',
					letterSpacing: '0.08em',
					color: 'text.muted',
				})}
			>
				<FigStamp fig={fig} />
				<span>{`WORKS ${String(from).padStart(2, '0')}–${String(to).padStart(2, '0')}`}</span>
				<span>{`${to - from + 1} 件 — この区切りの代表作`}</span>
			</p>
			{cover ? (
				// Round-10 review (Issue #1266): the strip used to reprint
				// the representative's title + meta + summary — the same
				// introduction the ledger row directly below already
				// carries. The split is now a pure SIGNPOST: plate
				// number, row range, and the chunk's figure (its own
				// media caption, never the row's summary) as the visual
				// marker for the works that follow.
				// Round-14: the figure mounts in the FACET's frame at
				// the facet's split measure, so a break inside 開発
				// shows a screen, inside 映像 a frame, inside
				// デザイン a form — the break itself announces the
				// kind of work that follows.
				<a
					href={`/portfolio/${project.slug}`}
					aria-label={
						cover.caption ? `${cover.caption} — ${project.title}` : `${project.title} — case study`
					}
					className={css({
						display: 'block',
						maxWidth: exhibit.splitWidth,
						_focusVisible: focusRing,
					})}
				>
					<PortfolioMediaFigure
						media={cover}
						// Round-18 review (Issue #1266, g04 defect): the
						// split strip is a signpost plate — few in
						// number and meant to be SEEN at the break, so
						// it loads eagerly instead of risking an
						// unpainted grey frame mid-index.
						loading="eager"
						frameAspectRatio={exhibit.frameAspectRatio}
						frameObjectPosition={exhibit.frameObjectPosition}
					/>
				</a>
			) : (
				// No media in this chunk — the break still marks the
				// subdivision with a typographic subheading instead of
				// fabricating a frame.
				<a
					href={`/portfolio/${project.slug}`}
					className={css({
						display: 'inline-flex',
						alignItems: 'baseline',
						gap: '3',
						flexWrap: 'wrap',
						fontFamily: 'heading',
						fontSize: 'xl',
						fontWeight: '700',
						lineHeight: '1.3',
						color: 'text.default',
						textDecoration: 'underline',
						textUnderlineOffset: '0.18em',
						textDecorationThickness: '1px',
						textDecorationColor: 'border.strong',
						wordBreak: 'keep-all',
						_focusVisible: focusRing,
						_hover: { textDecorationColor: 'currentColor' },
					})}
				>
					<TitleRuns text={project.title} />
					{meta ? <span className={metaClassName}>{meta}</span> : null}
				</a>
			)}
		</div>
	);
}

/** Rows per SPLIT strip — the "every few works" cadence. */
const ARCHIVE_SPLIT_EVERY = 8;

/**
 * The chunk's representative work (round-14 review, Issue #1266):
 * the same facet-aware choice the DomainEntrance makes — the work
 * whose imagery IS the domain's showpiece — so a SPLIT strip and
 * the domain entrance can never pick different faces for the same
 * kind of work.
 */
function splitRepresentative(
	chunk: readonly PortfolioProject[],
	facet: PortfolioFacet,
): PortfolioProject {
	return pickExhibitProject(chunk, facet) ?? chunk[0];
}

export function PortfolioArchive({ projects, selectedSlugs }: PortfolioArchiveProps) {
	// File each work once, under its primary facet, in the closed
	// enum's canonical order — the same order the filter chips read.
	const groups = PORTFOLIO_FACETS.map((facet) => ({
		facet,
		projects: projects.filter((project) => primaryFacet(project) === facet),
	})).filter((group) => group.projects.length > 0);

	// Chunk each facet's rows and pre-compute the continuous catalog
	// numbers, so a SPLIT strip can name the exact row range it
	// covers (`WORKS 09–16`) without a mutable counter inside JSX.
	let cursor = 1;
	const sections = groups.map(({ facet, projects: groupProjects }) => {
		const chunks: { rows: PortfolioProject[]; from: number; to: number }[] = [];
		for (let i = 0; i < groupProjects.length; i += ARCHIVE_SPLIT_EVERY) {
			const rows = groupProjects.slice(i, i + ARCHIVE_SPLIT_EVERY);
			const from = cursor;
			cursor += rows.length;
			chunks.push({ rows, from, to: cursor - 1 });
		}
		return { facet, projects: groupProjects, chunks };
	});

	return (
		<div id="portfolio-archive" data-testid="portfolio-archive">
			{sections.map(({ facet, projects: groupProjects, chunks }, domainIndex) => (
				<div
					key={facet}
					data-facet={facet}
					className={css({
						// Round-6 design review (Issue #1266): the domain
						// threshold is now a two-column ENTRANCE — heading
						// on one side, the representative work's figure
						// and caption at reading size on the other —
						// above a whitespace break + hairline, so the
						// category switch registers mid-scroll while the
						// rows below stay a dense, complete ledger.
						paddingBlockStart: domainIndex === 0 ? '6' : '16',
						paddingBlockEnd: '10',
						borderBlockStartWidth: domainIndex === 0 ? '0' : '1px',
						borderBlockStartStyle: 'solid',
						borderBlockStartColor: 'border.subtle',
					})}
				>
					{/* Round-10 review (Issue #1266): the domain's persistent
					    marker — pinned to the viewport's top edge on the
					    sheet's own paper while this facet's rows scroll past,
					    so the current DOMAIN is readable mid-index. The next
					    facet's marker arrives and takes the pin over. */}
					<div
						className={css({
							position: 'sticky',
							top: '0',
							zIndex: '10',
							display: 'flex',
							alignItems: 'baseline',
							gap: '3',
							flexWrap: 'wrap',
							paddingBlock: '2',
							marginBlockEnd: '4',
							backgroundColor: 'note.paper',
							borderBlockEndWidth: '1px',
							borderBlockEndStyle: 'solid',
							borderBlockEndColor: 'border.subtle',
						})}
					>
						<span
							className={css({
								fontFamily: 'mono',
								fontSize: 'xs',
								letterSpacing: '0.08em',
								textTransform: 'uppercase',
								color: 'text.muted',
							})}
						>
							{`DOMAIN ${String(domainIndex + 1).padStart(2, '0')} — ${FACET_LABEL[facet]}`}
						</span>
						<span
							lang="ja"
							className={css({ fontFamily: 'sans', fontSize: 'sm', color: 'text.default' })}
						>
							{FACET_LABEL_JA[facet]}
						</span>
						<span className={groupCountClassName}>{groupProjects.length} 件</span>
					</div>
					<div className={css({ marginBlockEnd: '8' })}>
						<DomainEntrance facet={facet} domainIndex={domainIndex} projects={groupProjects} />
					</div>
					{chunks.map((chunk, chunkIndex) => (
						<Fragment key={chunk.from}>
							{chunkIndex > 0 ? (
								<ArchiveSplit
									fig={`SPLIT.${String(chunkIndex).padStart(2, '0')}`}
									facet={facet}
									from={chunk.from}
									to={chunk.to}
									project={splitRepresentative(chunk.rows, facet)}
								/>
							) : null}
							<ol className={listResetClassName}>
								{chunk.rows.map((project, rowIndex) => (
									<ArchiveRow
										key={project.id}
										project={project}
										number={chunk.from + rowIndex}
										selected={selectedSlugs.has(project.slug)}
									/>
								))}
							</ol>
						</Fragment>
					))}
				</div>
			))}
		</div>
	);
}

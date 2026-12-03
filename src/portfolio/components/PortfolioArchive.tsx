import { Fragment } from 'react';
import { css, cx } from '../../../styled-system/css';
import { FigStamp, Reveal, Tape } from '../../editorial/field-notes';
import { Badge } from '../../editorial/primitives/Badge';
import { listResetClassName } from '../../editorial/primitives/Flow';
import { Grid, GridItem } from '../../editorial/primitives/Grid';
import { focusRing, noteSansSmBody } from '../../editorial/primitives/shared-styles';
import type { PortfolioFacet, PortfolioProject } from '../schema';
import { PORTFOLIO_FACETS } from '../schema';
import { hasPeriodLabel, hasRecordedRole } from '../views';
import { FACET_LABEL, FACET_LABEL_JA } from '../vocabulary';
import { PortfolioMediaFigure } from './PortfolioMedia';
import { TitleRuns } from './title-runs';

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
 * The representative is the group's first work that actually
 * publishes a cover (falling back to any media row) — the same
 * choice the thumbnail made, now mounted at reading size. The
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
	const plateProject =
		groupProjects.find((p) => p.media.some((m) => m.isCover)) ??
		groupProjects.find((p) => p.media.length > 0) ??
		null;
	const cover = plateProject
		? (plateProject.media.find((m) => m.isCover) ?? plateProject.media[0])
		: null;
	const plateMeta = plateProject ? archiveMeta(plateProject) : null;
	return (
		<Reveal>
			<Grid template="12" gap="6" columnGap={{ base: '4', lg: '10' }}>
				<GridItem span={{ base: 12, lg: 5 }} className={css({ minWidth: '0' })}>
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
					<GridItem span={{ base: 12, lg: 7 }} className={css({ minWidth: '0' })}>
						<a
							href={`/portfolio/${plateProject.slug}`}
							className={css({
								display: 'block',
								position: 'relative',
								_focusVisible: focusRing,
							})}
						>
							<Tape position="top-left" rotate={-6} width="56px" />
							{/* Round-10 review (Issue #1266): `left top` anchors
							    the crop on the capture's reading edge — the same
							    rule the detail page's tall plate already keeps. */}
							<PortfolioMediaFigure
								media={cover}
								loading="lazy"
								frameAspectRatio="3 / 2"
								frameObjectPosition="left top"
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
	return (
		<li className={rowClassName} data-slug={project.slug} data-selected={selected || undefined}>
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
	from,
	to,
	project,
}: {
	fig: string;
	from: number;
	to: number;
	project: PortfolioProject;
}) {
	const cover = project.media.find((m) => m.isCover) ?? project.media[0] ?? null;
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
				<a
					href={`/portfolio/${project.slug}`}
					className={css({
						display: 'block',
						maxWidth: { md: '24rem' },
						_focusVisible: focusRing,
					})}
				>
					<PortfolioMediaFigure
						media={cover}
						loading="lazy"
						frameAspectRatio="3 / 2"
						frameObjectPosition="left top"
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
 * The chunk's representative work: the first row that publishes a
 * cover, else any media, else the chunk's first row — the same
 * preference order `DomainEntrance` applies at facet scale.
 */
function splitRepresentative(chunk: readonly PortfolioProject[]): PortfolioProject {
	return (
		chunk.find((p) => p.media.some((m) => m.isCover)) ??
		chunk.find((p) => p.media.length > 0) ??
		chunk[0]
	);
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
									from={chunk.from}
									to={chunk.to}
									project={splitRepresentative(chunk.rows)}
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

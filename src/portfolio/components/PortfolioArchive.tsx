import { css } from '../../../styled-system/css';
import { Tape } from '../../editorial/field-notes';
import { Badge } from '../../editorial/primitives/Badge';
import { listResetClassName } from '../../editorial/primitives/Flow';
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
 *      grid. It answers "where is the work I am looking for" and
 *      carries no media: a catalog row is typography, not a poster.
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
 * The domain entrance's representative plate (round-4 design
 * review, Issue #1266): one small cover — the group's first work
 * that actually publishes media — pinned beside the domain
 * heading with a tape corner, so scrolling the long index hits a
 * visual "you are entering 開発 / 映像 / …" marker instead of an
 * undifferentiated row stream. It links to that work's case study:
 * the plate is an entrance, not decoration. A domain whose works
 * carry no media keeps the heading alone — the entrance stays
 * honest rather than fabricating a frame.
 */
function DomainPlate({ project }: { project: PortfolioProject }) {
	const cover = project.media.find((m) => m.isCover) ?? project.media[0];
	if (!cover) return null;
	return (
		<a
			href={`/portfolio/${project.slug}`}
			className={css({
				display: 'block',
				position: 'relative',
				flexShrink: '0',
				width: { base: '6rem', md: '8rem' },
				_focusVisible: focusRing,
			})}
		>
			<Tape position="top-left" rotate={-6} width="40px" />
			<PortfolioMediaFigure media={cover} loading="lazy" frameAspectRatio="4 / 3" />
		</a>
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

export function PortfolioArchive({ projects, selectedSlugs }: PortfolioArchiveProps) {
	// File each work once, under its primary facet, in the closed
	// enum's canonical order — the same order the filter chips read.
	const groups = PORTFOLIO_FACETS.map((facet) => ({
		facet,
		projects: projects.filter((project) => primaryFacet(project) === facet),
	})).filter((group) => group.projects.length > 0);

	// Continuous catalog numbering across the groups, in render order.
	let next = 1;

	return (
		<div id="portfolio-archive" data-testid="portfolio-archive">
			{groups.map(({ facet, projects: groupProjects }, domainIndex) => {
				// The domain's face — its first work that publishes a
				// cover (falling back to any media row). Named under
				// the heading so the entrance says WHAT the domain
				// holds, not only what it is called.
				const plateProject =
					groupProjects.find((p) => p.media.some((m) => m.isCover)) ??
					groupProjects.find((p) => p.media.length > 0) ??
					null;
				return (
					<div
						key={facet}
						data-facet={facet}
						className={css({
							// Round-4 design review (Issue #1266): the long
							// archive reads as a per-domain INDEX — each
							// facet opens with a whitespace break +
							// hairline, a display-size domain heading and
							// a representative plate, so the domain
							// differences register mid-scroll while the
							// rows below stay a dense, complete ledger.
							paddingBlockStart: domainIndex === 0 ? '6' : '16',
							paddingBlockEnd: '10',
							borderBlockStartWidth: domainIndex === 0 ? '0' : '1px',
							borderBlockStartStyle: 'solid',
							borderBlockStartColor: 'border.subtle',
						})}
					>
						<div
							className={css({
								display: 'flex',
								alignItems: 'flex-end',
								justifyContent: 'space-between',
								gap: '6',
								flexWrap: 'wrap',
								marginBlockEnd: '4',
							})}
						>
							<div className={css({ minWidth: '0' })}>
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
										fontSize: '2xl',
										fontWeight: '700',
										lineHeight: '1.3',
										color: 'text.default',
									})}
								>
									<span lang="ja">{FACET_LABEL_JA[facet]}</span>{' '}
									<span
										lang="en"
										className={css({ fontWeight: '500', fontSize: 'lg', color: 'text.muted' })}
									>
										{FACET_LABEL[facet]}
									</span>
									<span className={groupCountClassName}>{groupProjects.length}</span>
								</h3>
								{plateProject ? (
									<p
										className={css({
											margin: '0',
											marginBlockStart: '2',
											fontFamily: 'mono',
											fontSize: 'xs',
											letterSpacing: '0.04em',
											color: 'text.muted',
										})}
									>
										{`face — ${plateProject.title}`}
									</p>
								) : null}
							</div>
							{plateProject ? <DomainPlate project={plateProject} /> : null}
						</div>
						<ol className={listResetClassName}>
							{groupProjects.map((project) => {
								const number = next;
								next += 1;
								return (
									<ArchiveRow
										key={project.id}
										project={project}
										number={number}
										selected={selectedSlugs.has(project.slug)}
									/>
								);
							})}
						</ol>
					</div>
				);
			})}
		</div>
	);
}

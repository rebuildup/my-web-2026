import { Link } from '@tanstack/react-router';
import { css, cx } from '../../../../styled-system/css';
import { ControlLink } from '../../../editorial/primitives/controls/ControlLink.tsx';
import {
	CATALOGUE_EXHIBIT_GRID,
	CATALOGUE_HUB_GRID,
	CATALOGUE_INDEX_GRID,
	CATALOGUE_WATCH_GRID,
	Cluster,
	Stack,
	listResetClassName,
} from '../../../editorial/primitives/layout/Flow.tsx';
import {
	bodySansMd,
	eyebrowMonoXs,
	focusRing,
	noteSansSm,
	pageTitle,
} from '../../../editorial/primitives/type/shared-styles.ts';
import type { PortfolioLink, PortfolioProject } from '../../data/schema.ts';
import { FACET_LABEL, FACET_LABEL_JA, LINK_LABEL } from '../../data/vocabulary.ts';
import { PortfolioMediaFigure } from '../lists/Media.tsx';
import {
	PORTFOLIO_VIEW_DEFINITIONS,
	type PortfolioView,
	type PortfolioViewDefinition,
} from './contract.ts';

/**
 * The four `/portfolio` compositions (Issue #1556).
 *
 * One file, four views, because they share one job — render the same
 * catalogue four different ways — and share the small helpers below
 * (cover resolution, the year, the facet word). Splitting them into four
 * modules would have produced four copies of those helpers.
 *
 * Each view is deliberately NOT a variation of the others:
 *
 *   `AllGallery`      — compact 16:9 thumbnails on a dense grid; the
 *                       visitor is scanning for a known work.
 *   `DevelopGallery`  — one large frame per work, alternating sides on
 *                       `lg`, with purpose / stack / real links; the
 *                       visitor is reading how it was made.
 *   `VideoGallery`    — 16:9 frames with a play mark; the visitor is
 *                       choosing something to watch (the approved embed
 *                       lives on the work's own page, never inline).
 *   `DesignGallery`   — CSS-column masonry at the media's OWN ratio, so
 *                       a tall poster stays tall and a wide frame stays
 *                       wide; the visitor is looking.
 *
 * All four link to `/portfolio/<slug>` with a plain anchor: the detail
 * surface owns the reading experience, and a card is not a control whose
 * interaction contract this page should restate. The header (which IS a
 * control) is the persistent shell's job (Issue #1616).
 */

/** The cover for a work: the flagged cover, else its first media. */
function coverOf(project: PortfolioProject) {
	return project.media.find((media) => media.isCover) ?? project.media[0] ?? null;
}

/** The work's year — `periodStart` is an epoch ms in the schema. */
function yearOf(project: PortfolioProject): string | null {
	if (!Number.isFinite(project.periodStart) || project.periodStart <= 0) return null;
	return String(new Date(project.periodStart).getUTCFullYear());
}

/** The work's kind words, in the catalogue's facet order, deduplicated. */
function kindWords(project: PortfolioProject): string {
	const words = project.facets.map((facet) => FACET_LABEL_JA[facet]);
	return [...new Set(words)].join(' · ');
}

/**
 * The links worth printing on a development row: the repository, the
 * public demo, a release. `article` / `shop` / `other` are reachable on
 * the detail page; a row that printed every stored link would be a link
 * dump, not an introduction.
 */
const ROW_LINK_KINDS = new Set<PortfolioLink['kind']>(['repo', 'demo', 'release']);

function rowLinks(project: PortfolioProject): readonly PortfolioLink[] {
	return project.links.filter((link) => ROW_LINK_KINDS.has(link.kind)).slice(0, 3);
}

/* -------------------------------------------------------------------------- */
/* Hub — the four entries (the 2025 hub's job)                                */
/* -------------------------------------------------------------------------- */

/**
 * The view selector. Real links (`?view=`), so the current view is
 * shareable, reloadable and reachable with the browser's back button —
 * the 2025 hub's behaviour, which a toggle button would lose.
 *
 * The four faces are one list: a visitor picks a WAY of looking, not a
 * filter to stack. Counts are the honest per-view totals (a multi-facet
 * work is counted in each view it belongs to).
 */
export function ViewEntries({
	active,
	counts,
}: {
	active: PortfolioView;
	counts: ReadonlyMap<PortfolioView, number>;
}) {
	return (
		<nav aria-label="見方 / Views" className={css({ minWidth: '0' })}>
			<ul className={cx(listResetClassName, css(CATALOGUE_HUB_GRID))}>
				{PORTFOLIO_VIEW_DEFINITIONS.map((definition) => (
					<li key={definition.view} className={css({ minWidth: '0' })}>
						<ViewEntry
							definition={definition}
							count={counts.get(definition.view) ?? 0}
							isActive={definition.view === active}
						/>
					</li>
				))}
			</ul>
		</nav>
	);
}

function ViewEntry({
	definition,
	count,
	isActive,
}: {
	definition: PortfolioViewDefinition;
	count: number;
	isActive: boolean;
}) {
	return (
		<Link
			to="."
			search={definition.view === 'all' ? {} : { view: definition.view }}
			aria-current={isActive ? 'page' : undefined}
			className={css({
				display: 'grid',
				gap: '1',
				padding: '3',
				borderRadius: 'md',
				backgroundColor: 'bg.surface',
				borderWidth: '1px',
				borderStyle: 'solid',
				borderColor: 'border.subtle',
				textDecoration: 'none',
				color: 'text.default',
				_focusVisible: focusRing,
				// The current view keeps the Home face rule: a filled
				// surface, not a colour-only tint (WCAG 1.4.1).
				'&[aria-current="page"]': {
					backgroundColor: 'bg.subtle',
					borderColor: 'border.strong',
				},
			})}
		>
			<span className={css(eyebrowMonoXs)}>{definition.labelEn}</span>
			<span
				className={css({
					fontFamily: 'heading',
					fontSize: 'md',
					fontWeight: '700',
					display: 'flex',
					alignItems: 'baseline',
					gap: '2',
				})}
			>
				{definition.labelJa}
				<span className={css(noteSansSm)}>{count}</span>
			</span>
			<span className={css(noteSansSm)}>{definition.purposeJa}</span>
		</Link>
	);
}

/* -------------------------------------------------------------------------- */
/* All — compact overview                                                     */
/* -------------------------------------------------------------------------- */

export function AllGallery({ projects }: { projects: readonly PortfolioProject[] }) {
	return (
		<ul
			data-portfolio-view="all"
			className={cx(listResetClassName, css(CATALOGUE_INDEX_GRID, { gap: { base: '3', md: '4' } }))}
		>
			{projects.map((project) => (
				<li key={project.id} className={css({ minWidth: '0' })}>
					<ControlLink
						href={`/portfolio/${project.slug}`}
						className={css({
							display: 'grid',
							gap: '2',
							textDecoration: 'none',
							color: 'text.default',
						})}
					>
						<CompactFrame project={project} frameAspectRatio="16 / 9" />
						<span className={css({ display: 'grid', gap: '0.5', minWidth: '0' })}>
							{/* Two lines, not a single ellipsised line: the title
							    IS the work's name, and `NullOto ソフトウェア型…`
							    truncated to `NullOto ソフ…` is unreadable. The
							    clamp keeps the grid's rhythm without renaming
							    the work. */}
							<span
								className={css(bodySansMd, {
									fontWeight: '600',
									lineClamp: '2',
									overflowWrap: 'anywhere',
								})}
							>
								{project.title}
							</span>
							<span className={css(noteSansSm)}>
								{[kindWords(project), yearOf(project)].filter(Boolean).join(' · ')}
							</span>
						</span>
					</ControlLink>
				</li>
			))}
		</ul>
	);
}

/** A thumbnail frame that degrades to the honest placeholder. */
function CompactFrame({
	project,
	frameAspectRatio,
}: {
	project: PortfolioProject;
	frameAspectRatio?: string;
}) {
	const candidate = coverOf(project);
	const cover = candidate?.url ? candidate : null;
	if (!cover) {
		// The frame stays — the grid's rhythm IS the frame — but it says
		// what it is missing instead of being a grey rectangle that is
		// indistinguishable from a failed load. The label is the same in
		// every view and in the note voice; the work's own title is already
		// the caption directly below, so repeating it inside the box would
		// print it twice.
		return (
			<span
				className={css({
					display: 'grid',
					placeItems: 'end center',
					aspectRatio: frameAspectRatio ?? '4 / 3',
					backgroundColor: 'bg.subtle',
					borderRadius: 'sm',
					padding: '3',
					minWidth: '0',
				})}
			>
				<span className={css(noteSansSm, { color: 'text.muted' })}>プレビュー未登録</span>
			</span>
		);
	}
	return (
		<PortfolioMediaFigure
			media={cover}
			frameAspectRatio={frameAspectRatio}
			withCaption={false}
			className={css({ borderRadius: 'sm', overflow: 'hidden' })}
		/>
	);
}

/**
 * The Video view's frame.
 *
 * A video work in this catalogue usually has no R2 poster — the motion
 * lives behind the detail page's approved embed, and the index never
 * fetches a third-party thumbnail (AGENTS.md §3: no outbound
 * third-party read at runtime). Painting that case with the still-image
 * views' 「プレビュー未登録」 label would print the same sentence ten
 * times down one page, so the poster-less tile is a plain 16:9 surface
 * with a hairline edge instead: the play glyph drawn over it is the
 * tile's meaning, and a still image without a preview is a different
 * statement from a video without a poster.
 */
function VideoFrame({ project }: { project: PortfolioProject }) {
	const candidate = coverOf(project);
	const cover = candidate?.url ? candidate : null;
	if (!cover) {
		return (
			<span
				aria-hidden="true"
				className={css({
					display: 'block',
					aspectRatio: '16 / 9',
					backgroundColor: 'bg.subtle',
					borderWidth: '1px',
					borderStyle: 'solid',
					borderColor: 'border.subtle',
					borderRadius: 'sm',
				})}
			/>
		);
	}
	return (
		<PortfolioMediaFigure
			media={cover}
			frameAspectRatio="16 / 9"
			withCaption={false}
			className={css({ borderRadius: 'sm', overflow: 'hidden' })}
		/>
	);
}

/* -------------------------------------------------------------------------- */
/* Development — large alternating rows                                       */
/* -------------------------------------------------------------------------- */

export function DevelopGallery({ projects }: { projects: readonly PortfolioProject[] }) {
	return (
		<Stack
			as="ul"
			data-portfolio-view="development"
			gap={{ base: '10', md: '16' }}
			className={listResetClassName}
		>
			{projects.map((project, index) => (
				<li key={project.id} className={css({ minWidth: '0' })}>
					<DevelopRow project={project} reversed={index % 2 === 1} />
				</li>
			))}
		</Stack>
	);
}

/**
 * One development exhibit: the media takes two thirds of the row on
 * `lg` and the reading side one third, alternating sides down the page
 * so the eye zig-zags instead of running down a column. On SP the same
 * two parts stack — media first, because the image is what the visitor
 * came for.
 *
 * Only what the row can honestly say: the summary (the work's own
 * purpose), the recorded stack, and the links worth opening. No tag
 * rows, no technology prose.
 */
function DevelopRow({ project, reversed }: { project: PortfolioProject; reversed: boolean }) {
	const links = rowLinks(project);
	const candidate = coverOf(project);
	// A media row whose `composeMediaUrl` resolved to `null` is "no
	// cover" for this view: the grid views reserve a box for it (the
	// ratio is known and the placeholder is honest inside a tile), but a
	// large exhibit must not be a large empty rectangle.
	const cover = candidate?.url ? candidate : null;
	return (
		<article
			className={css(CATALOGUE_EXHIBIT_GRID, {
				columnGap: { base: '0', lg: '6' },
				rowGap: { base: '4', lg: '0' },
				alignItems: 'center',
			})}
		>
			{/*
			 * A work with no cover renders NO frame. The 16:9 box used to
			 * stay as an empty placeholder, which put a 584x328 grey
			 * rectangle on the page for every work that has no screenshot
			 * yet — the largest object in the row, and the least
			 * informative. That row becomes a text exhibit instead: the
			 * absence reads as a narrower entry, never as a broken image.
			 */}
			{cover ? (
				<div
					className={css({
						gridColumn: { base: 'auto', lg: 'span 7' },
						// `order` does the alternation, so the DOM keeps the
						// reading order (title → media) for assistive tech and
						// for the SP stack.
						order: { base: '0', lg: reversed ? '2' : '0' },
						minWidth: '0',
					})}
				>
					<PortfolioMediaFigure
						media={cover}
						frameAspectRatio="16 / 9"
						withCaption={false}
						className={css({ borderRadius: 'md', overflow: 'hidden' })}
					/>
				</div>
			) : null}
			<div
				className={css({
					// No cover: the copy takes the wider side of the row, so a
					// text-only exhibit is not a narrow column in a wide blank.
					gridColumn: { base: 'auto', lg: cover ? 'span 5' : 'span 8' },
					order: { base: '1', lg: reversed ? '1' : '2' },
					minWidth: '0',
				})}
			>
				<Stack gap="2" className={css({ overflowWrap: 'anywhere' })}>
					<span className={css(eyebrowMonoXs)}>
						{[kindWords(project), yearOf(project)].filter(Boolean).join(' · ')}
					</span>
					<h3
						className={css({
							margin: '0',
							fontFamily: 'heading',
							fontSize: 'xl',
							fontWeight: '700',
							letterSpacing: '-0.01em',
						})}
					>
						<ControlLink
							href={`/portfolio/${project.slug}`}
							className={css({ color: 'text.default', textDecoration: 'none' })}
						>
							{project.title}
						</ControlLink>
					</h3>
					<p className={css(bodySansMd, { margin: '0', color: 'text.muted' })}>{project.summary}</p>
					{project.technologies.length > 0 ? (
						<p className={css(noteSansSm, { margin: '0' })}>{project.technologies.join(' / ')}</p>
					) : null}
					{links.length > 0 ? (
						<Cluster as="ul" gap="3" className={listResetClassName}>
							{links.map((link) => (
								<li key={link.id}>
									<a
										href={link.url}
										target="_blank"
										rel="noopener noreferrer"
										className={css(noteSansSm, {
											color: 'text.accent',
											textDecoration: 'underline',
											textUnderlineOffset: '0.18em',
										})}
									>
										{link.label ?? LINK_LABEL[link.kind]}
									</a>
								</li>
							))}
						</Cluster>
					) : null}
				</Stack>
			</div>
		</article>
	);
}

/* -------------------------------------------------------------------------- */
/* Video — 16:9 frames with a play mark                                       */
/* -------------------------------------------------------------------------- */

export function VideoGallery({ projects }: { projects: readonly PortfolioProject[] }) {
	return (
		<ul
			data-portfolio-view="video"
			className={cx(listResetClassName, css(CATALOGUE_WATCH_GRID, { gap: { base: '4', md: '6' } }))}
		>
			{projects.map((project) => (
				<li key={project.id} className={css({ minWidth: '0' })}>
					<ControlLink
						href={`/portfolio/${project.slug}`}
						className={css({
							display: 'grid',
							gap: '2',
							textDecoration: 'none',
							color: 'text.default',
						})}
					>
						<span className={css({ position: 'relative', display: 'block' })}>
							<VideoFrame project={project} />
							{/* The play mark is a hint, not a control: the frame's
							    whole surface is the link, and the actual player
							    (with its consent) lives on the work's page. A
							    second focusable target here would be a duplicate. */}
							<span
								aria-hidden="true"
								className={css({
									position: 'absolute',
									inset: '0',
									display: 'grid',
									placeItems: 'center',
								})}
							>
								<span
									className={css({
										display: 'grid',
										placeItems: 'center',
										// `boxSize` (not width/height) keeps the mark off
										// the C-3 section-scale heuristic, which reads a
										// bare `height` as block-padding scale on a
										// surface-bearing element.
										boxSize: '11',
										borderRadius: '50%',
										backgroundColor: 'bg.inverse',
										color: 'text.inverse',
										fontSize: 'md',
										lineHeight: '1',
									})}
								>
									▶
								</span>
							</span>
						</span>
						<span className={css({ display: 'grid', gap: '0.5', minWidth: '0' })}>
							<span className={css(bodySansMd, { fontWeight: '600', overflowWrap: 'anywhere' })}>
								{project.title}
							</span>
							<span className={css(noteSansSm)}>
								{[kindWords(project), yearOf(project)].filter(Boolean).join(' · ')}
							</span>
						</span>
					</ControlLink>
				</li>
			))}
		</ul>
	);
}

/* -------------------------------------------------------------------------- */
/* Design — variable-ratio masonry                                            */
/* -------------------------------------------------------------------------- */

/**
 * The shows-its-shape view. CSS columns keep EVERY media at its own
 * ratio (a poster stays tall, a frame stays wide) instead of cropping
 * everything into one box — and `break-inside: avoid` keeps a caption
 * with its image. SP is a single column; the cascade is a layout
 * decision, not a stretch of the mobile stack.
 */
export function DesignGallery({ projects }: { projects: readonly PortfolioProject[] }) {
	return (
		<ul
			data-portfolio-view="design"
			className={cx(
				listResetClassName,
				css({
					columns: { base: '1', md: '2', lg: '3' },
					columnGap: { base: '3', md: '4' },
				}),
			)}
		>
			{projects.map((project) => (
				<li
					key={project.id}
					className={css({
						breakInside: 'avoid',
						marginBlockEnd: { base: '4', md: '5' },
						minWidth: '0',
					})}
				>
					<ControlLink
						href={`/portfolio/${project.slug}`}
						className={css({
							display: 'grid',
							gap: '2',
							textDecoration: 'none',
							color: 'text.default',
						})}
					>
						<CompactFrame project={project} />
						<span className={css({ display: 'grid', gap: '0.5', minWidth: '0' })}>
							<span className={css(bodySansMd, { fontWeight: '600', overflowWrap: 'anywhere' })}>
								{project.title}
							</span>
							<span className={css(noteSansSm)}>
								{[kindWords(project), yearOf(project)].filter(Boolean).join(' · ')}
							</span>
						</span>
					</ControlLink>
				</li>
			))}
		</ul>
	);
}

/* -------------------------------------------------------------------------- */
/* Pager                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * The page group, centred under the list: ← 1 2 3 →, with the current
 * page marked `aria-current` and the arrows disabled (not hidden) at the
 * ends so the control never changes shape as you move. Every entry is a
 * real `?page=` link, so back/forward and reload restore the page.
 *
 * Only the views that paginate render it (`all`, `design`); the issue
 * puts it at the CENTRE of the list, never as a per-view afterthought.
 */
export function Pager({ page, pageCount }: { page: number; pageCount: number }) {
	if (pageCount <= 1) return null;
	const pages = Array.from({ length: pageCount }, (_, index) => index + 1);
	return (
		<Cluster
			as="nav"
			aria-label="ページ / Pages"
			gap="1"
			justify="center"
			className={css({ paddingBlockStart: '6' })}
		>
			<PagerStep to={page - 1} disabled={page <= 1} label="前のページ / Previous page" glyph="←" />
			<Cluster as="ul" gap="1" className={listResetClassName}>
				{pages.map((value) => (
					<li key={value}>
						<Link
							to="."
							search={(previous) => ({ ...previous, page: value === 1 ? undefined : value })}
							// The router marks a link `aria-current="page"` when
							// its PATH matches, ignoring `?page=`, which made all
							// seven entries current at once. `includeSearch` makes
							// the comparison the one the reader sees.
							activeOptions={{ exact: true, includeSearch: true }}
							aria-current={value === page ? 'page' : undefined}
							aria-label={`${value} ページ目`}
							className={css({
								display: 'grid',
								placeItems: 'center',
								minWidth: '9',
								height: '9',
								borderRadius: 'md',
								fontSize: 'sm',
								fontWeight: '600',
								textDecoration: 'none',
								color: 'text.default',
								_focusVisible: focusRing,
								'&:not([aria-current="page"])': {
									color: 'text.muted',
									_hover: { color: 'text.default' },
								},
								'&[aria-current="page"]': {
									backgroundColor: 'bg.surface',
									borderWidth: '1px',
									borderStyle: 'solid',
									borderColor: 'border.strong',
								},
							})}
						>
							{value}
						</Link>
					</li>
				))}
			</Cluster>
			<PagerStep
				to={page + 1}
				disabled={page >= pageCount}
				label="次のページ / Next page"
				glyph="→"
			/>
		</Cluster>
	);
}

function PagerStep({
	to,
	disabled,
	label,
	glyph,
}: {
	to: number;
	disabled: boolean;
	label: string;
	glyph: string;
}) {
	const face = {
		display: 'grid',
		placeItems: 'center',
		minWidth: '9',
		height: '9',
		borderRadius: 'md',
		fontSize: 'sm',
		color: 'text.default',
		textDecoration: 'none',
		_focusVisible: focusRing,
	} as const;
	if (disabled) {
		return (
			<span
				aria-disabled="true"
				aria-label={label}
				className={css(face, { color: 'text.disabled' })}
			>
				{glyph}
			</span>
		);
	}
	return (
		<Link
			to="."
			search={(previous) => ({ ...previous, page: to === 1 ? undefined : to })}
			activeOptions={{ exact: true, includeSearch: true }}
			aria-label={label}
			className={css(face, { _hover: { backgroundColor: 'bg.subtle' } })}
		>
			{glyph}
		</Link>
	);
}

/**
 * The page's own heading line: what this catalogue is, and which way of
 * looking is on screen. One `<h1>`, one line of context — no eyebrow /
 * title / description stack for its own sake.
 */
export function ViewHeading({ view, total }: { view: PortfolioView; total: number }) {
	const definition = PORTFOLIO_VIEW_DEFINITIONS.find((entry) => entry.view === view);
	const suffix = definition && view !== 'all' ? ` — ${definition.labelJa}` : '';
	return (
		<header className={css({ display: 'grid', gap: '2', minWidth: '0' })}>
			<h1 id="portfolio-heading" lang="ja" className={css(pageTitle)}>
				{`制作物${suffix}`}
				<span lang="en" className={css({ color: 'text.muted', fontSize: 'md', fontWeight: '500' })}>
					{` / ${definition?.labelEn ?? 'All'} · ${total}`}
				</span>
			</h1>
			<p
				className={css(noteSansSm, {
					margin: '0',
					// Left-aligned ON PURPOSE: this line belongs to the `<h1>`
					// above it, which sits on the catalogue canvas edge. Centring
					// the paragraph alone put it 129px right of its own heading.
					maxWidth: 'measure',
				})}
			>
				公開している制作物を、目的別の見方で並べています。各作品のページに、制作の目的・技術・公開先をまとめています。
			</p>
		</header>
	);
}

/** Empty state for a view / filter combination that resolves nothing. */
export function ViewEmpty({ view }: { view: PortfolioView }) {
	return (
		<p className={css(noteSansSm, { margin: '0' })} data-portfolio-empty={view}>
			この見方に該当する公開作品はまだありません。
		</p>
	);
}

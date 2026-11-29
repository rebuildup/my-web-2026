import { css, cx } from '../../../styled-system/css';
import { Container } from '../../editorial/primitives/Container';
import { Cluster, Stack } from '../../editorial/primitives/Flow';
import { PageSection } from '../../editorial/primitives/PageSection';
import { Panel } from '../../editorial/primitives/Panel';
import { SectionHeading } from '../../editorial/primitives/SectionHeading';
import { TextLink } from '../../editorial/primitives/TextLink';
import { MediaPlaceholder } from '../../portfolio/components/MediaPlaceholder';
import { PortfolioMediaFigure } from '../../portfolio/components/PortfolioMedia';
import type { PortfolioFacet, PortfolioProject } from '../../portfolio/schema';
import { PORTFOLIO_FACETS } from '../../portfolio/schema';
import { projectPeriodYear } from '../../portfolio/views';
import { FACET_LABEL, type ProposalData, coverOf, slugHash, slugPoint } from './-data';
import { Drift, Reveal } from './-motion';
import { proposalClosingTitle } from './-styles';

/**
 * Proposal C — "Atlas" (Issue #1364).
 *
 * Axis: data-poetic index. The catalogue is drawn as a chart, not a
 * list: the home hero is a constellation of cover-nodes whose
 * positions are a stable hash of each slug, and the portfolio page
 * re-reads the same data as strata (year × facet). Every position is
 * deterministic and labelled as such — the chart is a reading aid,
 * never a fabricated geography.
 */

/**
 * Facet → field-step colour, as PRE-BAKED atomic classes. Panda's
 * extractor only sees literals, so a `css({ backgroundColor: facetVar })`
 * would emit nothing — each entry is its own literal `css()` call.
 */
const FACET_FIELD_CLASS: Record<PortfolioFacet, string> = {
	develop: css({ backgroundColor: 'accent.field.code' }),
	video: css({ backgroundColor: 'accent.field.tool' }),
	design: css({ backgroundColor: 'accent.field.design' }),
	other: css({ backgroundColor: 'accent.field.writing' }),
};

function NodeThumb({ project, size = 120 }: { project: PortfolioProject; size?: number }) {
	const cover = coverOf(project);
	if (!cover?.url) {
		return (
			<div style={{ width: size, height: size }}>
				<MediaPlaceholder ratio="1 / 1" label="media 未整備" />
			</div>
		);
	}
	// The frame width is per-call geometry — an inline style, because a
	// `css({ width: `${size}px` })` template literal emits a class with
	// NO rule (Panda extracts literals only; #1374 defect 1).
	return (
		<div style={{ width: size, maxWidth: '100%' }}>
			<PortfolioMediaFigure
				media={cover}
				loading="lazy"
				frameAspectRatio="1 / 1"
				className={css({ width: '100%' })}
			/>
		</div>
	);
}

/** The node itself — thumb + title, shared by both layouts. */
function NodeAnchor({ project, size = 120 }: { project: PortfolioProject; size?: number }) {
	return (
		<a
			href={`/portfolio/${project.slug}`}
			className={css({
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				gap: '1',
				width: '100%',
				textDecoration: 'none',
				color: 'inherit',
			})}
			aria-label={`${project.title} — case study`}
		>
			<NodeThumb project={project} size={size} />
			<span
				className={css({
					fontFamily: 'mono',
					fontSize: '2xs',
					letterSpacing: '0.04em',
					color: 'text.muted',
					textAlign: 'center',
					lineHeight: '1.3',
				})}
			>
				{project.title}
			</span>
		</a>
	);
}

function NodeLink({
	project,
	x,
	y,
	drift,
	index,
}: {
	project: PortfolioProject;
	x: number;
	y: number;
	drift: number;
	index: number;
}) {
	return (
		<Drift
			speed={drift}
			// Geometry MUST travel as an inline style: Panda's extractor
			// only sees literals, so `css({ left: `${x}%` })` emits a
			// class with no rule and every node parks at `auto` — the
			// stacked overlap #1374 defect 1 reported.
			style={{ left: `${x}%`, top: `${y}%` }}
			className={css({ position: 'absolute' })}
		>
			{/* Drift owns the outer transform (scroll parallax), so the
			    -50%/-50% centering lives on this inner wrapper — the two
			    transforms never fight. */}
			<div className={css({ transform: 'translate(-50%, -50%)' })}>
				<NodeAnchor project={project} size={index < 3 ? 128 : 104} />
			</div>
		</Drift>
	);
}

/* ------------------------------------------------------------------ */
/* Home surface — the catalogue as a constellation                     */
/* ------------------------------------------------------------------ */

/**
 * Constellation grid (Issue #1374 defect 1).
 *
 * The first cut mapped `slugPoint` straight into percentages, which
 * had two failures the owner review caught on a 390 px viewport:
 *
 *   1. Panda's extractor never saw the computed `left`/`top` (they
 *      were template literals inside `css()`), so EVERY node rendered
 *      at `auto`/`auto` — all eight stacked on the field's top-left
 *      corner, on top of each other and beside the nav.
 *   2. Even with real coordinates, eight ~150 px nodes scattered by
 *      hash over a 326 px field cannot avoid each other — collision
 *      is probabilistic, not impossible.
 *
 * The fix is structural, not a nudge: positions are computed on a
 * fixed cell grid (one node per cell, probed deterministically from
 * the slug hash, with a small in-cell jitter so the field still
 * reads organic), cells under the title plate are excluded, and the
 * whole absolute chart is a DESKTOP-ONLY rendering — below `lg` the
 * same nodes render as a wrapped index where overlap is impossible
 * by construction.
 */
const ATLAS_GRID_COLS = 4;
const ATLAS_GRID_ROWS = 3;

/** Cell indices (row-major) the bottom-left title plate owns. */
const ATLAS_PLATE_CELLS = new Set([8, 9]); // bottom row, left two columns

interface AtlasCell {
	col: number;
	row: number;
}

/** Free cells in row-major order. */
const ATLAS_FREE_CELLS: readonly AtlasCell[] = Array.from(
	{ length: ATLAS_GRID_COLS * ATLAS_GRID_ROWS },
	(_, i) => ({ col: i % ATLAS_GRID_COLS, row: Math.floor(i / ATLAS_GRID_COLS) }),
).filter((c) => !ATLAS_PLATE_CELLS.has(c.row * ATLAS_GRID_COLS + c.col));

/** Deterministic in-cell jitter in [-1, 1] from the slug hash. */
function slugJitter(slug: string, salt: string): number {
	return slugHash(`${slug}::${salt}`) * 2 - 1;
}

export function AtlasHome({ data }: { data: ProposalData }) {
	const nodes = data.selected.slice(0, 8);
	// One node per free cell: probe forward from the slug-hash index
	// until an unclaimed cell is found — deterministic, spread, and
	// collision-free for any roster up to the free-cell count.
	const usedCells = new Set<number>();
	const placed = nodes.map((project, i) => {
		const freeIndex = Math.floor(slugHash(project.slug) * ATLAS_FREE_CELLS.length);
		let cell: AtlasCell | undefined;
		for (let probe = 0; probe < ATLAS_FREE_CELLS.length; probe += 1) {
			const candidate = ATLAS_FREE_CELLS[(freeIndex + probe) % ATLAS_FREE_CELLS.length];
			const key = candidate.row * ATLAS_GRID_COLS + candidate.col;
			if (!usedCells.has(key)) {
				usedCells.add(key);
				cell = candidate;
				break;
			}
		}
		// More nodes than free cells cannot happen with the current
		// roster (8 ≤ 10); fall back to the hash point rather than
		// dropping a work from the chart.
		const p = cell ? null : slugPoint(project.slug);
		const jx = slugJitter(project.slug, 'x');
		const jy = slugJitter(project.slug, 'y');
		const x = cell ? ((cell.col + 0.5 + jx * 0.36) / ATLAS_GRID_COLS) * 100 : 8 + (p?.x ?? 0) * 84;
		const y = cell ? ((cell.row + 0.5 + jy * 0.36) / ATLAS_GRID_ROWS) * 100 : 12 + (p?.y ?? 0) * 72;
		return {
			project,
			x: Math.min(94, Math.max(6, x)),
			y: Math.min(92, Math.max(8, y)),
			drift: (i % 2 === 0 ? 1 : -1) * (0.04 + (i % 4) * 0.02),
			index: i,
		};
	});
	// Connect consecutive nodes in selection order — a reading path,
	// drawn as hairlines in the same field.
	const lines = placed.slice(1).map((n, i) => {
		const prev = placed[i];
		return {
			x1: prev.x,
			y1: prev.y,
			x2: n.x,
			y2: n.y,
			key: `${prev.project.slug}-${n.project.slug}`,
		};
	});

	return (
		<>
			<PageSection rhythm="hero">
				<Container>
					<div className={css({ position: 'relative' })}>
						{/* DESKTOP — the chart field. Nodes drift at different
						    rates, so the constellation has depth on scroll.
						    Below `lg` the absolute chart cannot keep nodes
						    apart (the field is narrower than a node row), so
						    the same works render as a wrapped index instead. */}
						<div
							className={css({
								display: { base: 'none', lg: 'block' },
								position: 'relative',
								height: '640px',
								borderWidth: '1px',
								borderStyle: 'solid',
								borderColor: 'border.subtle',
								bg: 'bg.subtle',
							})}
						>
							{/* The hairlines are decoration; the nodes and the
							    title plate inside are real content, so the
							    field itself must NOT be aria-hidden. */}
							<svg
								aria-hidden="true"
								className={css({ position: 'absolute', inset: '0', width: '100%', height: '100%' })}
								viewBox="0 0 100 100"
								preserveAspectRatio="none"
							>
								{lines.map((l) => (
									<line
										key={l.key}
										x1={l.x1}
										y1={l.y1}
										x2={l.x2}
										y2={l.y2}
										// SVG presentation attributes as inline
										// style: Panda's `stroke`/`strokeWidth`
										// utilities emit classes the css-standards
										// vocabulary does not define (#1374).
										style={{
											stroke: 'var(--colors-border-subtle)',
											strokeWidth: 0.4,
										}}
									/>
								))}
							</svg>
							{placed.map((n) => (
								<NodeLink
									key={n.project.slug}
									project={n.project}
									x={n.x}
									y={n.y}
									drift={n.drift}
									index={n.index}
								/>
							))}
							{/* Title plate — the chart's legend, bottom-left. The
							    grid cells it covers are excluded from placement. */}
							<Panel
								variant="surface"
								padding="6"
								className={css({
									position: 'absolute',
									left: '16px',
									bottom: '16px',
									maxWidth: 'sm',
								})}
							>
								<Stack gap="2">
									<h1
										className={css({
											margin: '0',
											fontFamily: 'heading',
											fontSize: { base: '2xl', lg: '4xl' },
											fontWeight: '700',
											lineHeight: '1.15',
										})}
									>
										my-web-2026
									</h1>
									<p
										className={css({
											margin: '0',
											fontSize: 'md',
											lineHeight: '1.6',
											color: 'text.muted',
										})}
									>
										{data.projects.length} projects plotted. Node positions are a stable hash of
										each slug — a chart of the catalogue, not geography.
									</p>
								</Stack>
							</Panel>
						</div>

						{/* MOBILE — the same nodes as a wrapped index. No absolute
						    positions means no overlap is possible; the chart's
						    reading aid survives as order + labels. */}
						<div
							className={css({
								display: { base: 'block', lg: 'none' },
								borderWidth: '1px',
								borderStyle: 'solid',
								borderColor: 'border.subtle',
								bg: 'bg.subtle',
								padding: '5',
							})}
						>
							<h1
								className={css({
									margin: '0',
									marginBlockEnd: '4',
									fontFamily: 'heading',
									fontSize: '2xl',
									fontWeight: '700',
									lineHeight: '1.15',
								})}
							>
								my-web-2026
							</h1>
							<div
								className={css({
									display: 'flex',
									flexWrap: 'wrap',
									gap: '5',
								})}
							>
								{nodes.map((project, i) => (
									<div key={project.slug} className={css({ flex: '0 1 148px', minWidth: '104px' })}>
										<NodeAnchor project={project} size={i < 3 ? 96 : 80} />
									</div>
								))}
							</div>
							<p
								className={css({
									margin: '0',
									marginBlockStart: '4',
									fontSize: 'sm',
									lineHeight: '1.6',
									color: 'text.muted',
								})}
							>
								{data.projects.length} projects indexed. Order follows the editorial selection; the
								desktop chart plots the same works as a constellation.
							</p>
						</div>
						<p
							className={css({
								margin: '0',
								marginBlockStart: '4',
								fontFamily: 'mono',
								fontSize: 'xs',
								color: 'text.muted',
							})}
						>
							fig. 01 — selected works as nodes · drag-free, scroll-reactive
						</p>
					</div>
				</Container>
			</PageSection>

			{/* FACET BARS — the same catalogue read as proportions. */}
			<PageSection rhythm="body" tone="sunken">
				<Container>
					<SectionHeading
						eyebrow="Distribution"
						title="What the works are made of"
						description="Facet counts across the whole public catalogue."
					/>
					<Stack gap="4">
						{PORTFOLIO_FACETS.map((facet) => {
							const count = data.facetCounts[facet];
							const pct = data.projects.length
								? Math.round((count / data.projects.length) * 100)
								: 0;
							return (
								<div key={facet}>
									<div
										className={css({
											display: 'flex',
											justifyContent: 'space-between',
											alignItems: 'baseline',
											marginBlockEnd: '1',
										})}
									>
										<span
											className={css({
												fontFamily: 'mono',
												fontSize: 'sm',
												letterSpacing: '0.06em',
											})}
										>
											{FACET_LABEL[facet] ?? facet}
										</span>
										<span
											className={css({
												fontFamily: 'mono',
												fontSize: 'sm',
												fontVariantNumeric: 'tabular-nums',
												color: 'text.muted',
											})}
										>
											{count} · {pct}%
										</span>
									</div>
									<div
										className={css({
											height: '10px',
											bg: 'bg.surface',
											borderRadius: 'full',
											overflow: 'hidden',
										})}
									>
										<div
											className={cx(
												css({ height: '100%', borderRadius: 'full' }),
												FACET_FIELD_CLASS[facet],
											)}
											style={{ width: `${Math.max(pct, 2)}%` }}
										/>
									</div>
								</div>
							);
						})}
					</Stack>
					<TextLink variant="standalone" href="/portfolio">
						browse the shipped index →
					</TextLink>
				</Container>
			</PageSection>

			{/* CLOSING */}
			<PageSection rhythm="closing" tone="inverse">
				<Container>
					<Stack gap="4" className={css({ alignItems: 'flex-start' })}>
						<h2 className={proposalClosingTitle}>
							{data.mediaCount} frames of evidence behind the dots.
						</h2>
					</Stack>
				</Container>
			</PageSection>
		</>
	);
}

/* ------------------------------------------------------------------ */
/* Portfolio surface — strata: year × facet                            */
/* ------------------------------------------------------------------ */

/**
 * The strata year for one work (Issue #1374 defect 3).
 *
 * `periodStart` is the D1 column's UNIX-ms convention — reading it as
 * a year keyed every stratum under a 13-digit epoch ("74 works, 58
 * years"). `projectPeriodYear` owns the ms→year conversion; the
 * fallback is the row's `updatedAt` instant under the same
 * convention, and a project with neither usable value lands in year
 * 0 rather than printing a wrong year.
 */
function yearOf(project: PortfolioProject): number {
	const periodYear = projectPeriodYear(project);
	if (periodYear !== null) return periodYear;
	const updated = project.updatedAt;
	if (Number.isFinite(updated) && updated > 0) {
		const year = new Date(updated).getUTCFullYear();
		if (Number.isFinite(year)) return year;
	}
	return 0;
}

export function AtlasPortfolio({ data }: { data: ProposalData }) {
	// Strata 1 — by year (desc), covers in display order.
	const byYear = new Map<number, PortfolioProject[]>();
	for (const project of data.projects) {
		const y = Math.floor(yearOf(project));
		const list = byYear.get(y) ?? [];
		list.push(project);
		byYear.set(y, list);
	}
	const years = [...byYear.entries()].sort((a, b) => b[0] - a[0]);
	const maxYearCount = Math.max(...years.map(([, list]) => list.length), 1);

	return (
		<>
			{/* HERO — the index as a plotted field. */}
			<PageSection rhythm="hero">
				<Container>
					<Stack gap="4" className={css({ maxWidth: '44em' })}>
						<p
							className={css({
								margin: '0',
								fontFamily: 'mono',
								fontSize: 'xs',
								letterSpacing: '0.12em',
								textTransform: 'uppercase',
								color: 'text.muted',
							})}
						>
							Portfolio — plotted
						</p>
						<h1
							className={css({
								margin: '0',
								fontFamily: 'heading',
								fontSize: { base: '4xl', lg: '5xl' },
								fontWeight: '700',
								lineHeight: '1.05',
								letterSpacing: '-0.02em',
							})}
						>
							{data.projects.length} works, {years.length} years.
						</h1>
						<p
							className={css({
								margin: '0',
								fontSize: 'md',
								lineHeight: '1.7',
								color: 'text.muted',
							})}
						>
							The catalogue read as strata — year bands below, facet columns after. Same rows,
							different instrument.
						</p>
					</Stack>
				</Container>
			</PageSection>

			{/* STRATA — year bands; bar length ∝ works that year. */}
			<PageSection rhythm="feature" tone="sunken">
				<Container>
					<SectionHeading
						eyebrow="Strata"
						title="By year"
						description="Each band is one year of published work; the rail length is the count."
					/>
					<Stack gap="6">
						{years.map(([year, list], i) => (
							<Reveal key={year} delay={Math.min(i, 5) * 60}>
								<div>
									<div
										className={css({
											display: 'flex',
											alignItems: 'baseline',
											gap: '4',
											marginBlockEnd: '3',
										})}
									>
										<span
											className={css({
												fontFamily: 'heading',
												fontSize: '3xl',
												fontWeight: '700',
												fontVariantNumeric: 'tabular-nums',
												minWidth: '4em',
											})}
										>
											{year}
										</span>
										<div
											className={css({
												flex: '1 1 auto',
												height: '8px',
												bg: 'bg.surface',
												borderRadius: 'full',
												overflow: 'hidden',
											})}
										>
											<div
												className={css({ height: '100%', bg: 'bg.accent', borderRadius: 'full' })}
												style={{ width: `${Math.round((list.length / maxYearCount) * 100)}%` }}
											/>
										</div>
										<span
											className={css({
												fontFamily: 'mono',
												fontSize: 'sm',
												color: 'text.muted',
											})}
										>
											{list.length} works
										</span>
									</div>
									<Cluster gap="4" align="start">
										{list.map((project) => (
											<div
												key={project.slug}
												className={css({ flex: '0 1 180px', minWidth: '140px' })}
											>
												<a
													href={`/portfolio/${project.slug}`}
													className={css({ textDecoration: 'none', color: 'inherit' })}
												>
													<Stack gap="1">
														<NodeThumb project={project} size={150} />
														<span
															className={css({
																fontFamily: 'mono',
																fontSize: 'xs',
																color: 'text.muted',
															})}
														>
															{project.title}
														</span>
														<span
															className={css({
																fontFamily: 'mono',
																fontSize: '2xs',
																letterSpacing: '0.05em',
															})}
														>
															{project.facets.map((f) => FACET_LABEL[f] ?? f).join(' · ')}
														</span>
													</Stack>
												</a>
											</div>
										))}
									</Cluster>
								</div>
							</Reveal>
						))}
					</Stack>
				</Container>
			</PageSection>

			{/* FACET COLUMNS — the same rows read across classification. */}
			<PageSection rhythm="body">
				<Container>
					<SectionHeading
						eyebrow="Columns"
						title="By facet"
						description="Works can sit in several columns — the counts overlap by design."
					/>
					<div
						className={css({
							display: 'flex',
							flexWrap: 'wrap',
							gap: '6',
						})}
					>
						{PORTFOLIO_FACETS.map((facet) => {
							const items = data.projects.filter((p) => p.facets.includes(facet));
							return (
								<div key={facet} className={css({ flex: '1 1 240px', minWidth: '200px' })}>
									<Stack gap="3">
										<Cluster gap="2">
											<span
												aria-hidden="true"
												className={cx(
													css({
														width: '10px',
														height: '10px',
														borderRadius: 'sm',
														display: 'inline-block',
														flexShrink: 0,
													}),
													FACET_FIELD_CLASS[facet],
												)}
											/>
											<h3
												className={css({
													margin: '0',
													fontFamily: 'heading',
													fontSize: 'xl',
													fontWeight: '700',
												})}
											>
												{FACET_LABEL[facet] ?? facet}
											</h3>
											<span
												className={css({
													fontFamily: 'mono',
													fontSize: 'xs',
													color: 'text.muted',
												})}
											>
												{items.length}
											</span>
										</Cluster>
										{items.slice(0, 4).map((project) => (
											<a
												key={project.slug}
												href={`/portfolio/${project.slug}`}
												className={css({
													display: 'flex',
													alignItems: 'center',
													gap: '3',
													textDecoration: 'none',
													color: 'inherit',
												})}
											>
												<span className={css({ width: '56px', flexShrink: 0 })}>
													<NodeThumb project={project} size={56} />
												</span>
												<span
													className={css({
														fontSize: 'sm',
														lineHeight: '1.4',
													})}
												>
													{project.title}
												</span>
											</a>
										))}
										{items.length > 4 ? (
											<p
												className={css({
													margin: '0',
													fontFamily: 'mono',
													fontSize: 'xs',
													color: 'text.muted',
												})}
											>
												+{items.length - 4} more
											</p>
										) : null}
									</Stack>
								</div>
							);
						})}
					</div>
				</Container>
			</PageSection>
		</>
	);
}

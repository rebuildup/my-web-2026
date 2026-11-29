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
import { FACET_LABEL, type ProposalData, coverOf, slugHash, slugPoint, workMeta } from './-data';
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
	return (
		<PortfolioMediaFigure
			media={cover}
			loading="lazy"
			frameAspectRatio="1 / 1"
			className={css({ width: `${size}px`, maxWidth: '100%' })}
		/>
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
			className={css({
				position: 'absolute',
				left: `${x}%`,
				top: `${y}%`,
			})}
		>
			{/* Drift owns the outer transform (scroll parallax), so the
			    -50%/-50% centering lives on this inner wrapper — the two
			    transforms never fight. */}
			<div className={css({ transform: 'translate(-50%, -50%)' })}>
				<a
					href={`/portfolio/${project.slug}`}
					className={css({
						display: 'flex',
						flexDirection: 'column',
						alignItems: 'center',
						gap: '1',
						textDecoration: 'none',
						color: 'inherit',
					})}
					aria-label={`${project.title} — case study`}
				>
					<NodeThumb project={project} size={index < 3 ? 128 : 104} />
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
			</div>
		</Drift>
	);
}

/* ------------------------------------------------------------------ */
/* Home surface — the catalogue as a constellation                     */
/* ------------------------------------------------------------------ */

export function AtlasHome({ data }: { data: ProposalData }) {
	const nodes = data.selected.slice(0, 8);
	// Deterministic positions: slugPoint ∈ [0,1] mapped into the field
	// with margins so nodes never clip the edges.
	const placed = nodes.map((project, i) => {
		const p = slugPoint(project.slug);
		return {
			project,
			x: 8 + p.x * 84,
			y: 12 + p.y * 72,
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
						{/* The chart field — nodes drift at different rates,
						    so the constellation has depth on scroll. */}
						<div
							className={css({
								position: 'relative',
								height: { base: '560px', lg: '640px' },
								borderWidth: '1px',
								borderStyle: 'solid',
								borderColor: 'border.subtle',
								bg: 'bg.subtle',
							})}
							aria-hidden="true"
						>
							<svg
								className={css({ position: 'absolute', inset: '0', width: '100%', height: '100%' })}
								viewBox="0 0 100 100"
								preserveAspectRatio="none"
							>
								<title>Reading path connecting the selected works in order</title>
								{lines.map((l) => (
									<line
										key={l.key}
										x1={l.x1}
										y1={l.y1}
										x2={l.x2}
										y2={l.y2}
										className={css({ stroke: 'border.subtle', strokeWidth: 0.4 })}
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
							{/* Title plate — the chart's legend, bottom-left. */}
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

function yearOf(project: PortfolioProject): number {
	return project.periodStart || project.updatedAt / 1000 / 31556952 + 1970;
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

import { css } from '../../../styled-system/css';
import { Container } from '../../editorial/primitives/Container';
import { Cluster, Stack } from '../../editorial/primitives/Flow';
import { Grid, GridItem } from '../../editorial/primitives/Grid';
import { PageSection } from '../../editorial/primitives/PageSection';
import { Panel } from '../../editorial/primitives/Panel';
import { SectionHeading } from '../../editorial/primitives/SectionHeading';
import { TextLink } from '../../editorial/primitives/TextLink';
import type { SectionTone } from '../../editorial/primitives/tone-styles';
import { MediaPlaceholder } from '../../portfolio/components/MediaPlaceholder';
import { PortfolioMediaFigure } from '../../portfolio/components/PortfolioMedia';
import type { PortfolioProject } from '../../portfolio/schema';
import { FACET_LABEL, type ProposalData, coverOf, workMeta } from './-data';
import { Drift, Melty, Reveal } from './-motion';
import { proposalClosingTitle } from './-styles';

/**
 * Proposal A — "Exhibition" (Issue #1364).
 *
 * Axis: artwork-led editorial. Covers own the page — the hero is a
 * full-bleed plate with a caption riding its lower edge, works hang
 * as oversized plates on field-tone bands, and Melty appears once as
 * a look-pose guide. Motion is scroll parallax on the hero layers
 * (Drift) and IO clip-wipes on section arrivals (Reveal).
 */

function WorkCover({
	project,
	ratio,
	eager = false,
}: {
	project: PortfolioProject;
	ratio: string;
	eager?: boolean;
}) {
	const cover = coverOf(project);
	if (!cover?.url) return <MediaPlaceholder ratio={ratio} label="media 未整備" />;
	return (
		<PortfolioMediaFigure
			media={cover}
			loading={eager ? 'eager' : 'lazy'}
			frameAspectRatio={ratio}
		/>
	);
}

function WorkTitle({ project }: { project: PortfolioProject }) {
	return (
		<a
			href={`/portfolio/${project.slug}`}
			className={css({
				color: 'inherit',
				textDecoration: 'none',
				fontFamily: 'heading',
				fontWeight: '700',
				lineHeight: '1.15',
				textWrap: 'balance',
				_hover: { textDecoration: 'underline', textUnderlineOffset: '0.18em' },
				_focusVisible: {
					outlineWidth: '2px',
					outlineStyle: 'solid',
					outlineColor: 'border.focus',
					outlineOffset: '2px',
				},
			})}
		>
			{project.title}
		</a>
	);
}

function MetaLine({ project }: { project: PortfolioProject }) {
	const meta = workMeta(project);
	if (!meta) return null;
	return (
		<p
			className={css({
				margin: '0',
				fontFamily: 'mono',
				fontSize: 'xs',
				letterSpacing: '0.05em',
				color: 'text.muted',
			})}
		>
			{meta}
		</p>
	);
}

/* ------------------------------------------------------------------ */
/* Home surface                                                        */
/* ------------------------------------------------------------------ */

export function ExhibitionHome({ data }: { data: ProposalData }) {
	const lead = data.selected[0] ?? data.withCover[0];
	const wall = data.selected.slice(0, 6);
	return (
		<>
			{/* HERO — the lead cover IS the first view. Two cover layers
			    drift at different scroll rates (Drift), and the caption
			    plate rides the media's lower edge. */}
			<PageSection rhythm="hero" hero="media-band">
				<Container>
					<Grid template="12" gap="6">
						<GridItem span={{ base: 12, lg: 5 }} className={css({ minWidth: '0' })}>
							<Stack gap="4">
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
									Selected work — cover story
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
									my-web-2026
								</h1>
								<p
									className={css({
										margin: '0',
										fontSize: 'md',
										lineHeight: '1.7',
										color: 'text.muted',
										textWrap: 'pretty',
										maxWidth: '34em',
									})}
								>
									Softwareを作りながら、映像やデザインも作る developer / creator。公開中の作品は{' '}
									{data.projects.length} projects、
									{data.mediaCount} media。
								</p>
								<Stack gap="2" className={css({ alignItems: 'flex-start' })}>
									<TextLink variant="standalone" href="/portfolio">
										全作品を見る — /portfolio
									</TextLink>
									<TextLink variant="standalone" href="/proposals/exhibition/portfolio">
										この案の portfolio →
									</TextLink>
								</Stack>
							</Stack>
						</GridItem>
						<GridItem span={{ base: 12, lg: 7 }} className={css({ minWidth: '0' })}>
							{lead ? (
								<div className={css({ position: 'relative' })}>
									{/* Back layer — second selection cover peeking
									    from behind, counter-drifting. */}
									{data.selected[1] ? (
										<Drift speed={-0.1} className={css({ position: 'absolute', inset: '0' })}>
											<div
												className={css({
													position: 'absolute',
													top: '-8%',
													right: '-4%',
													width: '46%',
													transform: 'rotate(4deg)',
												})}
											>
												<WorkCover project={data.selected[1]} ratio="4 / 3" eager />
											</div>
										</Drift>
									) : null}
									<Drift speed={0.06}>
										<Reveal>
											<div className={css({ position: 'relative' })}>
												<WorkCover project={lead} ratio="16 / 10" eager />
												<Panel
													variant="surface"
													padding="4"
													className={css({
														position: 'absolute',
														bottom: '16',
														left: '16',
														maxWidth: 'sm',
													})}
												>
													<Stack gap="1">
														<WorkTitle project={lead} />
														<MetaLine project={lead} />
													</Stack>
												</Panel>
												{/* Melty cameo — the guide looks toward
												    the caption, not the reader. */}
												<div
													className={css({
														position: 'absolute',
														top: '-28px',
														right: '8%',
													})}
												>
													<Melty pose="look-left" size={110} />
												</div>
											</div>
										</Reveal>
									</Drift>
								</div>
							) : null}
						</GridItem>
					</Grid>
				</Container>
			</PageSection>

			{/* EXHIBITION WALL — selected works as oversized plates on a
			    field band. Each row alternates media/copy sides. */}
			<PageSection rhythm="feature" tone="field.code">
				<Container>
					<SectionHeading
						eyebrow="Exhibition"
						title="Selected works"
						description="The committed selection — works the site treats as its proof. Covers at exhibition scale."
					/>
					<Stack gap="0">
						{wall.map((project, i) => (
							<Reveal key={project.slug} delay={(i % 3) * 60}>
								<Grid
									template="12"
									gap="6"
									className={css({
										paddingBlock: '8',
										borderTopWidth: i === 0 ? '0' : '1px',
										borderTopStyle: 'solid',
										borderTopColor: 'border.subtle',
									})}
								>
									<GridItem
										span={{ base: 12, lg: i % 2 === 0 ? 7 : 5 }}
										start={{ base: 1, lg: i % 2 === 0 ? 1 : 8 }}
										className={css({ minWidth: '0', order: { base: 1, lg: i % 2 === 0 ? 0 : 1 } })}
									>
										<WorkCover project={project} ratio="16 / 10" />
									</GridItem>
									<GridItem
										span={{ base: 12, lg: i % 2 === 0 ? 4 : 6 }}
										start={{ base: 1, lg: i % 2 === 0 ? 9 : 1 }}
										className={css({
											minWidth: '0',
											display: 'flex',
											flexDirection: 'column',
											justifyContent: 'center',
											gap: '3',
											order: { base: 2, lg: i % 2 === 0 ? 1 : 0 },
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
											{String(i + 1).padStart(2, '0')} —{' '}
											{project.facets.map((f) => FACET_LABEL[f] ?? f).join(' · ')}
										</p>
										<h3
											className={css({
												margin: '0',
												fontFamily: 'heading',
												fontSize: { base: 'xl', lg: '2xl' },
												fontWeight: '700',
												lineHeight: '1.2',
											})}
										>
											<WorkTitle project={project} />
										</h3>
										<MetaLine project={project} />
										<p
											className={css({
												margin: '0',
												fontSize: 'md',
												lineHeight: '1.6',
												color: 'text.muted',
												textWrap: 'pretty',
											})}
										>
											{project.summary}
										</p>
										<TextLink variant="standalone" href={`/portfolio/${project.slug}`}>
											case study →
										</TextLink>
									</GridItem>
								</Grid>
							</Reveal>
						))}
					</Stack>
				</Container>
			</PageSection>

			{/* INDEX — the catalogue as numbers on a sunken well, with
			    Melty reading along. */}
			<PageSection rhythm="body" tone="sunken">
				<Container>
					<Grid template="12" gap="6">
						<GridItem span={{ base: 12, lg: 8 }} className={css({ minWidth: '0' })}>
							<SectionHeading
								eyebrow="Index"
								title="The whole catalogue"
								description="Every public project, counted. The full ledger lives on /portfolio."
							/>
							<Stack gap="3">
								{(
									[
										['projects', String(data.projects.length)],
										['media', String(data.mediaCount)],
										['with cover', String(data.withCover.length)],
										['develop', String(data.facetCounts.develop)],
										['video', String(data.facetCounts.video)],
										['design', String(data.facetCounts.design)],
									] as const
								).map(([label, value]) => (
									<div
										key={label}
										className={css({
											display: 'flex',
											justifyContent: 'space-between',
											alignItems: 'baseline',
											borderBottomWidth: '1px',
											borderBottomStyle: 'solid',
											borderBottomColor: 'border.subtle',
											paddingBlock: '2',
										})}
									>
										<span
											className={css({
												fontFamily: 'mono',
												fontSize: 'sm',
												color: 'text.muted',
											})}
										>
											{label}
										</span>
										<span
											className={css({
												fontFamily: 'heading',
												fontSize: '2xl',
												fontWeight: '700',
												fontVariantNumeric: 'tabular-nums',
											})}
										>
											{value}
										</span>
									</div>
								))}
							</Stack>
							<TextLink variant="standalone" href="/portfolio">
								open the real index →
							</TextLink>
						</GridItem>
						<GridItem
							span={{ base: 12, lg: 4 }}
							start={{ base: 1, lg: 10 }}
							className={css({ minWidth: '0' })}
						>
							<Stack gap="4" className={css({ alignItems: 'flex-start' })}>
								<Melty pose="look-down" size={140} />
								<p
									className={css({
										margin: '0',
										fontSize: 'md',
										lineHeight: '1.6',
										color: 'text.muted',
										maxWidth: '26em',
									})}
								>
									Melty keeps the count honest — every number above is read from the same catalogue
									the shipped pages use.
								</p>
							</Stack>
						</GridItem>
					</Grid>
				</Container>
			</PageSection>

			{/* CLOSING — inverse plate. */}
			<PageSection rhythm="closing" tone="inverse">
				<Container>
					<Stack gap="4" className={css({ alignItems: 'flex-start' })}>
						<h2 className={proposalClosingTitle}>Every cover above is a real project.</h2>
						<TextLink variant="standalone" href="/portfolio">
							browse the shipped portfolio →
						</TextLink>
					</Stack>
				</Container>
			</PageSection>
		</>
	);
}

/* ------------------------------------------------------------------ */
/* Portfolio surface                                                   */
/* ------------------------------------------------------------------ */

const FACET_ORDER = ['develop', 'video', 'design', 'other'] as const;

export function ExhibitionPortfolio({ data }: { data: ProposalData }) {
	const featured = data.selected.slice(0, 4);
	const rest = data.projects;
	return (
		<>
			{/* HERO — contact-sheet mosaic: one lead plate + a ring of
			    smaller covers, all real media. */}
			<PageSection rhythm="hero" hero="media-band">
				<Container>
					<Stack gap="6">
						<Stack gap="2" className={css({ maxWidth: '40em' })}>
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
								Portfolio — exhibition view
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
								{data.projects.length} works, hung on the wall.
							</h1>
						</Stack>
						{featured.length > 0 ? (
							<Cluster gap="4" align="start">
								<div className={css({ flex: '2 1 560px', minWidth: '0' })}>
									<Reveal>
										<WorkCover project={featured[0]} ratio="16 / 9" eager />
									</Reveal>
								</div>
								{featured.slice(1).map((project, i) => (
									<div
										key={project.slug}
										className={css({ flex: '1 1 200px', minWidth: '0' })}
										style={{ transform: `translateY(${i * 18}px)` }}
									>
										<Reveal delay={i * 80}>
											<WorkCover project={project} ratio="4 / 3" />
										</Reveal>
									</div>
								))}
							</Cluster>
						) : null}
					</Stack>
				</Container>
			</PageSection>

			{/* FEATURED — the committed selection as large alternating plates. */}
			<PageSection rhythm="feature">
				<Container>
					<SectionHeading
						eyebrow="Curated"
						title="Selected works"
						description="The editorial selection, at plate scale."
					/>
					<Stack gap="0">
						{data.selected.map((project, i) => (
							<Reveal key={project.slug}>
								<Grid template="12" gap="6" className={css({ paddingBlock: '8' })}>
									<GridItem span={{ base: 12, lg: 8 }} className={css({ minWidth: '0' })}>
										<WorkCover project={project} ratio="16 / 10" />
									</GridItem>
									<GridItem
										span={{ base: 12, lg: 4 }}
										start={{ base: 1, lg: 9 }}
										className={css({
											minWidth: '0',
											display: 'flex',
											flexDirection: 'column',
											justifyContent: 'end',
											gap: '3',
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
											No.{String(i + 1).padStart(2, '0')} —{' '}
											{project.facets.map((f) => FACET_LABEL[f] ?? f).join(' · ')}
										</p>
										<h3
											className={css({
												margin: '0',
												fontFamily: 'heading',
												fontSize: 'xl',
												fontWeight: '700',
												lineHeight: '1.2',
											})}
										>
											<WorkTitle project={project} />
										</h3>
										<MetaLine project={project} />
									</GridItem>
								</Grid>
							</Reveal>
						))}
					</Stack>
				</Container>
			</PageSection>

			{/* FACET HANGS — each classification gets its own colour field
			    band with that facet's covers. */}
			{FACET_ORDER.map((facet) => {
				const items = data.projects.filter((p) => p.facets.includes(facet));
				if (items.length === 0) return null;
				const tone: SectionTone =
					facet === 'develop'
						? 'field.code'
						: facet === 'video'
							? 'field.tool'
							: facet === 'design'
								? 'field.design'
								: 'field.writing';
				return (
					<PageSection key={facet} rhythm="body" tone={tone}>
						<Container>
							<SectionHeading
								eyebrow={`${items.length} works`}
								title={FACET_LABEL[facet] ?? facet}
							/>
							<Cluster gap="4" align="start">
								{items.slice(0, 6).map((project) => (
									<div
										key={project.slug}
										className={css({ flex: '1 1 220px', minWidth: '0', maxWidth: '360px' })}
									>
										<Stack gap="2">
											<WorkCover project={project} ratio="4 / 3" />
											<WorkTitle project={project} />
											<MetaLine project={project} />
										</Stack>
									</div>
								))}
							</Cluster>
						</Container>
					</PageSection>
				);
			})}

			{/* FULL INDEX — every project, uniform plates. */}
			<PageSection rhythm="closing">
				<Container>
					<SectionHeading
						eyebrow="Complete"
						title="Every project"
						description="The unfiltered catalogue — the same rows the shipped /portfolio lists."
					/>
					<div
						className={css({
							display: 'flex',
							flexWrap: 'wrap',
							gap: '5',
						})}
					>
						{rest.map((project) => (
							<div
								key={project.slug}
								className={css({ flex: '1 1 260px', minWidth: '0', maxWidth: '380px' })}
							>
								<Stack gap="2">
									<WorkCover project={project} ratio="16 / 10" />
									<h3
										className={css({
											margin: '0',
											fontFamily: 'heading',
											fontSize: 'lg',
											fontWeight: '700',
											lineHeight: '1.25',
										})}
									>
										<WorkTitle project={project} />
									</h3>
									<MetaLine project={project} />
									<p
										className={css({
											margin: '0',
											fontSize: 'sm',
											lineHeight: '1.6',
											color: 'text.muted',
											textWrap: 'pretty',
										})}
									>
										{project.summary}
									</p>
								</Stack>
							</div>
						))}
					</div>
				</Container>
			</PageSection>
		</>
	);
}

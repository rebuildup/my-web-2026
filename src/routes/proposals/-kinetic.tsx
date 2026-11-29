import { useState } from 'react';
import { css, cx } from '../../../styled-system/css';
import { Container } from '../../editorial/primitives/Container';
import { Stack } from '../../editorial/primitives/Flow';
import { PageSection } from '../../editorial/primitives/PageSection';
import { Panel } from '../../editorial/primitives/Panel';
import { SectionHeading } from '../../editorial/primitives/SectionHeading';
import { TextLink } from '../../editorial/primitives/TextLink';
import { ToggleChip } from '../../editorial/primitives/ToggleChip';
import { MediaPlaceholder } from '../../portfolio/components/MediaPlaceholder';
import { PortfolioMediaFigure } from '../../portfolio/components/PortfolioMedia';
import type { PortfolioFacet, PortfolioProject } from '../../portfolio/schema';
import { PORTFOLIO_FACETS } from '../../portfolio/schema';
import { FACET_LABEL, type ProposalData, coverOf, workMeta } from './-data';
import { Drift, Melty, Reveal } from './-motion';

/**
 * Proposal B — "Kinetic ledger" (Issue #1364).
 *
 * Axis: kinetic typography + character. The page is read as a
 * poster: oversized display lines wipe in on scroll (clip-path
 * reveals), Melty is the recurring guide (look poses aim the eye,
 * a run strip crosses the field band), and covers arrive as small
 * plates pinned to ledger rows. Motion is the protagonist — every
 * section enters with direction, and Drift gives the ghost numerals
 * and plates different scroll rates.
 */

function KineticTitle({
	project,
	className,
}: {
	project: PortfolioProject;
	className?: string;
}) {
	return (
		<a
			href={`/portfolio/${project.slug}`}
			className={cx(
				css({
					color: 'inherit',
					textDecoration: 'none',
					fontFamily: 'heading',
					fontWeight: '700',
					lineHeight: '1.05',
					letterSpacing: '-0.02em',
					textWrap: 'balance',
					_hover: { textDecoration: 'underline', textUnderlineOffset: '0.12em' },
					_focusVisible: {
						outlineWidth: '2px',
						outlineStyle: 'solid',
						outlineColor: 'border.focus',
						outlineOffset: '2px',
					},
				}),
				className,
			)}
		>
			{project.title}
		</a>
	);
}

function Thumb({ project, ratio = '4 / 3' }: { project: PortfolioProject; ratio?: string }) {
	const cover = coverOf(project);
	if (!cover?.url) return <MediaPlaceholder ratio={ratio} label="media 未整備" />;
	return <PortfolioMediaFigure media={cover} loading="lazy" frameAspectRatio={ratio} />;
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

/** A ledger row — giant index + display title + thumb plate. */
function LedgerRow({
	project,
	index,
	reverse,
}: {
	project: PortfolioProject;
	index: number;
	reverse?: boolean;
}) {
	return (
		<Reveal>
			<div
				className={css({
					display: 'flex',
					flexDirection: { base: 'column', lg: 'row' },
					alignItems: 'center',
					gap: { base: '4', lg: '8' },
					paddingBlock: '6',
					borderTopWidth: '1px',
					borderTopStyle: 'solid',
					borderTopColor: 'border.subtle',
				})}
			>
				<div
					className={css({
						flex: '0 0 auto',
						fontFamily: 'mono',
						fontSize: 'sm',
						color: 'text.muted',
						fontVariantNumeric: 'tabular-nums',
						minWidth: '3em',
					})}
				>
					{String(index + 1).padStart(2, '0')}
				</div>
				<div className={css({ flex: '1 1 auto', minWidth: '0' })}>
					<KineticTitle
						project={project}
						className={css({ fontSize: { base: '2xl', lg: '4xl' } })}
					/>
					<MetaLine project={project} />
				</div>
				<div
					className={css({
						flex: '0 1 300px',
						minWidth: '180px',
						order: { base: -1, lg: reverse ? -1 : 0 },
					})}
				>
					<Thumb project={project} />
				</div>
			</div>
		</Reveal>
	);
}

/* ------------------------------------------------------------------ */
/* Home surface                                                        */
/* ------------------------------------------------------------------ */

export function KineticHome({ data }: { data: ProposalData }) {
	const rows = data.selected.slice(0, 6);
	const lead = data.selected[0];
	return (
		<>
			{/* HERO — kinetic poster. Ghost numeral drifts behind the
			    display lines; Melty aims at the headline. */}
			<PageSection rhythm="hero">
				<Container>
					{/* `overflow: hidden` is load-bearing (Issue #1374 defect
					    2): the ghost numeral is a Drift layer that translates
					    on scroll and is positioned to bleed (`top: -0.35em`),
					    so without a clip it paints over the proposal chrome
					    and the public nav. Decorative layers stay inside
					    their section; `pointer-events: none` already keeps
					    them from eating clicks. */}
					<div className={css({ position: 'relative', overflow: 'hidden' })}>
						<Drift
							speed={0.18}
							className={css({ position: 'absolute', inset: '0', pointerEvents: 'none' })}
						>
							<span
								aria-hidden="true"
								className={css({
									position: 'absolute',
									// Inset 0, not a bleed: the hero clips
									// (`overflow: hidden` above), so a negative
									// offset would slice the glyph at the clip
									// edge instead of bleeding off-page.
									top: '0',
									right: '0',
									fontFamily: 'heading',
									fontSize: { base: '9rem', lg: '14rem' },
									fontWeight: '700',
									lineHeight: '1',
									color: 'border.strong',
								})}
							>
								{data.projects.length}
							</span>
						</Drift>
						<Stack gap="6" className={css({ position: 'relative' })}>
							<Reveal>
								<h1
									className={css({
										margin: '0',
										fontFamily: 'heading',
										fontSize: { base: '3.5rem', lg: '6rem' },
										fontWeight: '700',
										lineHeight: '0.98',
										letterSpacing: '-0.03em',
									})}
								>
									works in
									<br />
									public.
								</h1>
							</Reveal>
							<Reveal delay={120}>
								<div
									className={css({
										display: 'flex',
										alignItems: 'flex-end',
										gap: '5',
										flexWrap: 'wrap',
									})}
								>
									<p
										className={css({
											margin: '0',
											fontSize: 'md',
											lineHeight: '1.7',
											color: 'text.muted',
											maxWidth: '36em',
											flex: '1 1 320px',
										})}
									>
										my-web-2026 — {data.projects.length} projects, {data.mediaCount} media, one
										small companion. The selected works below are the proof.
									</p>
									<Melty pose="look-right" size={130} />
								</div>
							</Reveal>
							<Reveal delay={200}>
								<Stack gap="2" className={css({ alignItems: 'flex-start' })}>
									<TextLink variant="standalone" href="/portfolio">
										open the catalogue →
									</TextLink>
								</Stack>
							</Reveal>
						</Stack>
					</div>
				</Container>
			</PageSection>

			{/* LEDGER — selected works as kinetic rows. */}
			<PageSection rhythm="feature">
				<Container>
					<SectionHeading
						eyebrow="Ledger"
						title="Selected works"
						description="Each row enters on scroll; the cover plate rides beside the title."
					/>
					<Stack gap="0">
						{rows.map((project, i) => (
							<LedgerRow key={project.slug} project={project} index={i} reverse={i % 2 === 1} />
						))}
					</Stack>
				</Container>
			</PageSection>

			{/* FIELD BAND — Melty runs the strip while the copy explains
			    what is in progress. */}
			<PageSection rhythm="body" tone="field.writing">
				<Container>
					<Stack gap="6">
						<SectionHeading
							eyebrow="In progress"
							title="Still being made"
							description="The roster lives on /now; here it is one sentence and one run cycle."
						/>
						<div
							className={css({ display: 'flex', alignItems: 'center', gap: '6', flexWrap: 'wrap' })}
						>
							<Melty pose="run-left" size={120} />
							<p
								className={css({
									margin: '0',
									fontSize: 'lg',
									lineHeight: '1.6',
									maxWidth: '40em',
								})}
							>
								New tools, new films, this site itself — the work never stops at publish.
							</p>
							{lead ? <Thumb project={lead} ratio="4 / 3" /> : null}
						</div>
					</Stack>
				</Container>
			</PageSection>

			{/* CLOSING */}
			<PageSection rhythm="closing" tone="inverse">
				<Container>
					<Stack gap="4" className={css({ alignItems: 'flex-start' })}>
						<h2
							className={css({
								margin: '0',
								fontFamily: 'heading',
								fontSize: { base: '2xl', lg: '4xl' },
								fontWeight: '700',
								lineHeight: '1.05',
								letterSpacing: '-0.02em',
							})}
						>
							{data.projects.length} works and counting.
						</h2>
						<TextLink variant="standalone" href="/portfolio">
							see all of them →
						</TextLink>
					</Stack>
				</Container>
			</PageSection>
		</>
	);
}

/* ------------------------------------------------------------------ */
/* Portfolio surface — the catalogue as a kinetic ledger               */
/* ------------------------------------------------------------------ */

export function KineticPortfolio({ data }: { data: ProposalData }) {
	const [facet, setFacet] = useState<PortfolioFacet | 'all'>('all');
	const rows =
		facet === 'all' ? data.projects : data.projects.filter((p) => p.facets.includes(facet));
	return (
		<>
			{/* HERO — the word IS the page. */}
			<PageSection rhythm="hero">
				<Container>
					{/* Same clip contract as KineticHome (Issue #1374): the
					    `№` ghost drifts and bleeds off the baseline — it must
					    never reach the nav above the hero. */}
					<div className={css({ position: 'relative', overflow: 'hidden' })}>
						<Drift
							speed={0.22}
							className={css({ position: 'absolute', inset: '0', pointerEvents: 'none' })}
						>
							<span
								aria-hidden="true"
								className={css({
									position: 'absolute',
									// Inset 0 — see KineticHome: the hero clips,
									// so a negative offset slices the glyph.
									bottom: '0',
									left: '0',
									fontFamily: 'heading',
									fontSize: { base: '8rem', lg: '13rem' },
									fontWeight: '700',
									lineHeight: '1',
									color: 'border.subtle',
								})}
							>
								№
							</span>
						</Drift>
						<Stack gap="4" className={css({ position: 'relative' })}>
							<Reveal>
								<h1
									className={css({
										margin: '0',
										fontFamily: 'heading',
										fontSize: { base: '3.5rem', lg: '6rem' },
										fontWeight: '700',
										lineHeight: '0.98',
										letterSpacing: '-0.03em',
									})}
								>
									portfolio.
								</h1>
							</Reveal>
							<Reveal delay={100}>
								<p
									className={css({
										margin: '0',
										fontSize: 'md',
										lineHeight: '1.7',
										color: 'text.muted',
										maxWidth: '38em',
									})}
								>
									{rows.length} entries in the ledger
									{facet !== 'all' ? ` under ${FACET_LABEL[facet] ?? facet}` : ''}. Scroll — every
									title lands with its cover plate.
								</p>
							</Reveal>
						</Stack>
					</div>
				</Container>
			</PageSection>

			{/* FACET TABS — typographic filter. */}
			<PageSection rhythm="body" tone="sunken">
				<Container>
					<fieldset
						className={css({
							display: 'flex',
							gap: '2',
							flexWrap: 'wrap',
							alignItems: 'center',
							borderWidth: '0',
							margin: '0',
							padding: '0',
							minWidth: '0',
						})}
					>
						<legend
							className={css({
								fontFamily: 'mono',
								fontSize: 'xs',
								letterSpacing: '0.08em',
								color: 'text.muted',
								padding: '0',
							})}
						>
							facet —
						</legend>
						{(['all', ...PORTFOLIO_FACETS] as const).map((f) => (
							<ToggleChip key={f} type="button" active={facet === f} onClick={() => setFacet(f)}>
								{f === 'all' ? 'all' : (FACET_LABEL[f] ?? f)}
							</ToggleChip>
						))}
					</fieldset>
				</Container>
			</PageSection>

			{/* LEDGER — every project as a kinetic row. */}
			<PageSection rhythm="feature">
				<Container>
					<Stack gap="0">
						{rows.map((project, i) => (
							<LedgerRow key={project.slug} project={project} index={i} reverse={i % 2 === 1} />
						))}
					</Stack>
					{rows.length === 0 ? (
						<Panel variant="subtle" padding="10" className={css({ marginBlock: '8' })}>
							<p className={css({ margin: '0', color: 'text.muted' })}>
								No public projects under this facet.
							</p>
						</Panel>
					) : null}
				</Container>
			</PageSection>
		</>
	);
}

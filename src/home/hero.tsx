import { css } from '../../styled-system/css';
import { Button } from '../editorial/primitives/Button';
import { EditorialIndex } from '../editorial/primitives/EditorialIndex';
import { Grid, GridItem } from '../editorial/primitives/Grid';
import { PageSection } from '../editorial/primitives/PageSection';
import { focusRing, sizeTitle } from '../editorial/primitives/shared-styles';
import { MeltyFigure, NoteCard, PinnedArtifact, Polaroid } from '../editorial/workshop';
import { WORKSHOP_INK_REBINDS } from '../editorial/workshop/ink';
import { BenchLayer, BenchSurface, WorkshopStage } from '../editorial/workshop/stage';
import { workshopTextures } from '../editorial/workshop/textures';
import { SiteMark } from './mark';

/**
 * Hero — the home page's entry, rebuilt as the Workshop Floor's
 * "today's workbench" diorama (Issue #1266, Proposal L).
 *
 * What changed and what did not
 * -----------------------------
 * The CONTRACT is unchanged: one `h1` whose accessible name is
 * `my-web-2026`, the self-introduction copy, one `/about` link and one
 * `/portfolio` link, the evidence rail of resolved works, and the
 * page's own section index. The COMPOSITION is new: instead of a
 * statement column beside an index rail, the hero is a bench seen
 * from above — the statement is the day's JOB TICKET clipped to the
 * mat, the works are prints pinned around it, Melty keeps the bench,
 * and the section index is a strip of tags on the shelf rail.
 *
 * Motion: `WorkshopStage` drives `--ws-cam` from scroll (camera.ts);
 * the back dressing layer parallaxes against the mid content layer.
 * Under `prefers-reduced-motion` or on touch the variable never moves
 * and the resting frame is the whole frame.
 */

/**
 * The home page's section index — unchanged entries; only the
 * mounting changed (a tag strip on the bench rail, not a column).
 */
const SECTION_INDEX = [
	{ id: 'explore', number: '00', title: 'サイト案内' },
	{ id: 'current', number: '01', title: '現在地' },
	{ id: 'status', number: '02', title: 'サイトの状態' },
	{ id: 'contact', number: '03', title: 'お問い合わせ' },
] as const;

/**
 * One work exhibited by the hero's evidence rail — the narrow shape
 * the route maps out of the portfolio obligation's rows (`home` never
 * imports `portfolio`, AGENTS.md §3).
 */
export interface HomeHeroWork {
	readonly slug: string;
	readonly title: string;
	readonly meta: string | null;
	readonly coverUrl: string;
	readonly coverAlt: string;
	readonly coverWidth: number | null;
	readonly coverHeight: number | null;
}

/**
 * The bench dressing — Melty at work, a memo, a offcut of mat. All of
 * it is `aria-hidden`: the scene is decoration, the contract lives in
 * the content layers. Hidden below `lg` so the phone bench stays
 * uncluttered and nothing covers the reading column.
 */
function BenchDressing() {
	return (
		<div
			aria-hidden="true"
			className={css({
				position: 'absolute',
				inset: '0',
				pointerEvents: 'none',
				display: { base: 'none', lg: 'block' },
			})}
		>
			{/* Melty — the resident, mid-task over the offcut mat. */}
			<div
				className={css({
					position: 'absolute',
					top: '6%',
					right: '4%',
					transform: 'rotate(4deg)',
				})}
			>
				<MeltyFigure pose="working" size={104} />
			</div>
			{/* The offcut cutting mat the prints are being laid out on. */}
			<div
				className={css({
					position: 'absolute',
					top: '38%',
					right: '10%',
					width: '34%',
					height: '46%',
					borderRadius: '6px',
					backgroundColor: 'workshop.mat',
					backgroundImage: workshopTextures.mat,
					backgroundSize: '200px 200px',
					boxShadow: '0 14px 30px rgba(11, 16, 32, 0.25)',
					transform: 'rotate(-3deg)',
				})}
			/>
			{/* A pinned memo in the corner — the bench's own shorthand. */}
			<div
				className={css({
					position: 'absolute',
					top: '12%',
					left: '38%',
					width: '13rem',
					transform: 'rotate(-5deg)',
				})}
			>
				<NoteCard color="tape">
					<p className={css({ margin: '0', fontFamily: 'mono', fontSize: 'xs' })}>
						切り出し待ち — prints to pin
					</p>
				</NoteCard>
			</div>
			{/* A driver and a pair of pliers resting on the bench edge. */}
			<svg
				aria-hidden="true"
				focusable="false"
				viewBox="0 0 220 60"
				className={css({
					position: 'absolute',
					bottom: '4%',
					left: '2%',
					width: 'min(220px, 24%)',
					height: 'auto',
					opacity: '0.85',
				})}
			>
				{/* screwdriver — red handle, steel shaft */}
				<g transform="translate(8 30) rotate(-8)">
					<rect x="0" y="-7" width="52" height="14" rx="7" fill="var(--colors-workshop-tool-red)" />
					<rect
						x="48"
						y="-2.5"
						width="86"
						height="5"
						rx="2.5"
						fill="var(--colors-workshop-metal)"
					/>
					<rect
						x="128"
						y="-4"
						width="10"
						height="8"
						rx="2"
						fill="var(--colors-workshop-metal)"
						opacity="0.7"
					/>
				</g>
				{/* pliers — blue grips, steel jaws */}
				<g transform="translate(120 34) rotate(6)">
					<path d="M0 0 L34 -14 L40 -8 L10 8 Z" fill="var(--colors-workshop-tool-blue)" />
					<path d="M0 10 L34 -4 L40 2 L10 16 Z" fill="var(--colors-workshop-tool-blue)" />
					<circle cx="2" cy="4" r="7" fill="var(--colors-workshop-tool-blue)" />
				</g>
			</svg>
		</div>
	);
}

/**
 * One cover on the bench — a pinned print that IS the link. The whole
 * artifact lifts on hover/focus (the "pick it up" gesture); the lead
 * work gets the polaroid frame, the rest get smaller prints in a row.
 */
function BenchWorkPrint({ work, lead }: { work: HomeHeroWork; lead?: boolean }) {
	return (
		<a
			href={`/portfolio/${work.slug}`}
			data-testid="home-hero-work"
			data-slug={work.slug}
			className={css({
				display: 'block',
				color: 'inherit',
				textDecoration: 'none',
				minWidth: '0',
				_focusVisible: focusRing,
			})}
		>
			{lead ? (
				<Polaroid
					src={work.coverUrl}
					alt={work.coverAlt}
					width={work.coverWidth ?? undefined}
					height={work.coverHeight ?? undefined}
					caption={work.title}
				/>
			) : (
				<PinnedArtifact fastener="pin" tilt={1.4} tone="paperShade">
					<img
						src={work.coverUrl}
						alt={work.coverAlt}
						width={work.coverWidth ?? undefined}
						height={work.coverHeight ?? undefined}
						loading="lazy"
						decoding="async"
						className={css({
							display: 'block',
							width: '100%',
							height: 'auto',
							aspectRatio: '4 / 3',
							objectFit: 'cover',
							// Issue #1266 round-3 review — covers are page
							// screenshots whose title band leads; the centre
							// crop cut it at the frame's top edge.
							objectPosition: 'top',
							backgroundColor: 'bg.subtle',
						})}
					/>
					<span
						className={css({
							display: 'block',
							marginBlockStart: '2',
							fontFamily: 'mono',
							// Issue #1266 vision review — the print caption
							// names the work; at `xs` it read as a smudge
							// on the dark bench.
							fontSize: 'sm',
							letterSpacing: '0.04em',
							color: 'text.default',
						})}
					>
						{work.title}
						{work.meta ? (
							<span className={css({ color: 'text.muted' })}> — {work.meta}</span>
						) : null}
					</span>
				</PinnedArtifact>
			)}
		</a>
	);
}

/**
 * The evidence rail — the selection's covers laid out on the bench's
 * cutting mat, lead print largest. Absent covers simply do not
 * render; the rail is evidence, never a fabricated frame.
 */
function BenchWorksRail({ works }: { works: readonly HomeHeroWork[] }) {
	const [lead, ...rest] = works;
	if (!lead) return null;
	return (
		<div data-testid="home-hero-works">
			<p
				className={css({
					margin: '0',
					// The rail label sits directly on the bare bench —
					// wood grain, no paper behind it — and its taped
					// polaroid reaches ~20px upward, so the gap must
					// clear the strip or the tape kisses the label's
					// baseline (mobile vision review).
					// Issue #1266 round-2 vision review — at `text.muted`
					// the quiet-ink rebind still read as a smudge on the
					// busy wood in the day appearance; `text.default` is
					// the ink role that clears 4.5:1 on every material.
					marginBlockEnd: '8',
					fontFamily: 'mono',
					// Issue #1266 vision review — the rail marker names
					// the evidence below it; `xs` vanished on the dark
					// bench. `sm` keeps it a marker, not a headline.
					fontSize: 'sm',
					fontWeight: '600',
					letterSpacing: '0.08em',
					textTransform: 'uppercase',
					color: 'text.default',
				})}
			>
				Selected works
			</p>
			<div className={css({ maxWidth: '26rem' })}>
				<BenchWorkPrint work={lead} lead />
			</div>
			{/* C-8: bounded twice — the route caps `heroWorks` at three
			    and every print links into `/portfolio/<slug>`, the
			    index owner of the full set. */}
			{rest.length > 0 ? (
				<div
					className={css({
						display: 'grid',
						gridTemplateColumns: { base: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
						gap: '4',
						marginBlockStart: '4',
					})}
				>
					{rest.map((work) => (
						<BenchWorkPrint key={work.slug} work={work} />
					))}
				</div>
			) : null}
		</div>
	);
}

export function Hero({ works }: { works?: readonly HomeHeroWork[] }) {
	return (
		<PageSection
			labelledBy="hero-title"
			rhythm="hero"
			hero="statement"
			name="hero"
			testId="home-hero"
		>
			<WorkshopStage testId="home-hero-stage" style={WORKSHOP_INK_REBINDS}>
				{/* The bench surface — wood floor under everything. */}
				<BenchSurface />
				{/* Back layer — the dressing parallaxes least: it is far
				    away on the bench. The layer is pinned to the stage's
				    own box so the absolute dressing has a real frame. */}
				<BenchLayer depth="back" className={css({ position: 'absolute', inset: '0' })}>
					<BenchDressing />
				</BenchLayer>
				{/* Mid layer — the day's work: the job ticket (the page's
				    own statement) beside the evidence prints and the tag
				    index. DOM order is the reading order: statement,
				    evidence, index. */}
				<BenchLayer depth="mid" className={css({ paddingBlockEnd: '16' })}>
					{/* The column gap must stay narrow at `base`: 11 gaps ×
					    40px = 440px exceeds a phone's measure, which collapses
					    every `minmax(0, 1fr)` track to 0px and lets the
					    span-12 items overflow the stage — the job ticket's
					    text was clipped at the right edge (mobile geometry
					    audit, same defect class as the dotfiles hero fix).
					    The wide beat is a desktop composition; phones get
					    the compact gap. */}
					<Grid template="12" gap={{ base: '10', lg: '6' }} columnGap={{ base: '4', lg: '6' }}>
						<GridItem span={{ base: 12, lg: 7 }}>
							{/* The job ticket — the statement clipped to the
							    bench. `clip` fastener, paper stock, the
							    slight tilt of a sheet laid down in a hurry. */}
							<PinnedArtifact fastener="clip" tone="paperShade" tilt={-0.8}>
								<p
									className={css({
										margin: '0',
										marginBlockEnd: '4',
										fontFamily: 'mono',
										fontSize: 'sm',
										letterSpacing: '0.08em',
										textTransform: 'uppercase',
										color: 'text.muted',
									})}
								>
									Today's workbench
								</p>
								<h1 id="hero-title" className={css({ margin: '0' })}>
									<SiteMark className={css({ height: '20', width: 'auto' })} />
									<span className={css({ srOnly: true })}>my-web-2026</span>
								</h1>
								<p
									lang="ja"
									className={css({
										margin: '0',
										marginBlockStart: '6',
										fontFamily: 'sans',
										fontSize: sizeTitle,
										fontWeight: '700',
										lineHeight: '1.4',
										color: 'text.default',
										textWrap: 'balance',
									})}
									data-testid="home-hero-lead"
								>
									木村友亮 / samuido です。ソフトウェアを作りながら、映像やデザインも作る developer
									/ creator。
								</p>
								<p
									lang="ja"
									className={css({
										margin: '0',
										marginBlockStart: '4',
										fontFamily: 'sans',
										fontSize: 'md',
										lineHeight: '1.7',
										color: 'text.default',
										textWrap: 'pretty',
									})}
								>
									After Effects 向けのツールを BOOTH で配布し、高専祭の公式サイトを作り、MV
									などの映像制作も受けてきた。今は宇部高専 制御情報工学科の4年生として、Web
									アプリを中心に制作を続けている。
								</p>
								<div className={css({ marginBlockStart: '6', display: 'flex', gap: '4' })}>
									<Button as="a" href="/about" variant="primary" data-testid="home-hero-about">
										About me
									</Button>
									<Button
										as="a"
										href="/portfolio"
										variant="secondary"
										data-testid="home-hero-portfolio"
									>
										Portfolio
									</Button>
								</div>
							</PinnedArtifact>
						</GridItem>
						<GridItem span={{ base: 12, lg: 4 }} start={{ lg: 9 }}>
							{/* Evidence first, then the page's own index as a
							    pinned tag strip — same entries the rail used
							    to publish, now lying on the bench. */}
							<div className={css({ display: 'flex', flexDirection: 'column', gap: '8' })}>
								{works && works.length > 0 ? <BenchWorksRail works={works} /> : null}
								<PinnedArtifact fastener="tape" edge="top-right" tilt={0.9} tone="paper">
									<EditorialIndex
										ariaLabel="Index"
										items={SECTION_INDEX.map((entry) => ({
											href: `#${entry.id}`,
											// The entry's own `number` is the contract
											// (Issue #1279); render it, not a recount.
											number: entry.number,
											label: entry.title,
										}))}
									/>
								</PinnedArtifact>
							</div>
						</GridItem>
					</Grid>
				</BenchLayer>
				{/* Front layer — reserved for the nearest objects; today it
				    carries the offcut shavings at the bench's foot so the
				    dolly has a foreground to pass. */}
				<BenchLayer depth="front">
					<div
						aria-hidden="true"
						className={css({
							position: 'absolute',
							left: '50%',
							bottom: '2%',
							width: '70%',
							height: '10px',
							transform: 'translateX(-50%)',
							borderRadius: 'full',
							background:
								'radial-gradient(ellipse at center, rgba(11,16,32,0.22) 0%, transparent 70%)',
							pointerEvents: 'none',
						})}
					/>
				</BenchLayer>
			</WorkshopStage>
		</PageSection>
	);
}

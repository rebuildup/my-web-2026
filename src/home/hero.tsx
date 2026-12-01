import { css } from '../../styled-system/css';
import { Button } from '../editorial/primitives/Button';
import { EditorialIndex } from '../editorial/primitives/EditorialIndex';
import { Stack, listResetClassName } from '../editorial/primitives/Flow';
import { Grid, GridItem } from '../editorial/primitives/Grid';
import { PageSection } from '../editorial/primitives/PageSection';
import { TextLink } from '../editorial/primitives/TextLink';
import { focusRing, sizeTitle } from '../editorial/primitives/shared-styles';
import { SiteMark } from './mark';

/**
 * Hero — top section of the home page.
 *
 * Issue #925 second pass: the hero is back to being the page's
 * editorial entry — the 現在地 statement in normal flow content.
 * The advertising surfaces are a separate axis and live in
 * `src/home/ads/` (leaderboard strip, in-feed link card, search
 * listing, display rectangles), placed around the content sections
 * by the composer the way a real monetized page mixes formats.
 * See `docs/verification/home/925-ad-reproduction/README.md`.
 *
 * Issue #1135 — the hero is the page's FOCAL composition, and it
 * used to be a single left column: the statement occupied the
 * measure's left half and the right half of a 1440 px viewport
 * stayed empty from the masthead down to the first section. The
 * L-C review recorded that as the page's largest visual defect
 * ("右半分が空白のまま", `docs/verification/design/1135-lc-review/`).
 *
 * The fix is an asymmetric 12-track composition, not a wider
 * paragraph:
 *
 *   - the statement keeps the 7/12 column (the reading measure the
 *     copy was written for),
 *   - the page's own section index takes the 4/12 column on the
 *     opposite side, aligned to the BOTTOM of the statement, so the
 *     composition reads as a diagonal (dense top-left, light
 *     bottom-right) instead of a column with a hole in it,
 *   - the index labels are the section titles the page already
 *     publishes — the rail restates them, it does not invent copy.
 *
 * Invariants kept (e2e/smoke.spec.ts, e2e/about.spec.ts):
 *   - exactly one `<h1>` on the page, accessible name `my-web-2026`
 *   - the section stays `aria-labelledby="hero-title"`
 *   - one visible `/about` link and one visible `/portfolio` link
 *     inside the section (the Issue #500 one-click contract)
 */

/**
 * The home page's section index.
 *
 * Every entry is an anchor into a section the page renders, and
 * every label is the section's own published title — the rail is a
 * restatement, so the two can never disagree. The anchors are the
 * `id` each owning section declares (`ExploreSection` → `explore`,
 * `CurrentProjects` → `current`, the composer's status band →
 * `status`, the closing band → `contact`).
 */
const SECTION_INDEX = [
	{ id: 'explore', number: '00', title: 'サイト案内' },
	{ id: 'current', number: '01', title: '現在地' },
	{ id: 'status', number: '02', title: 'サイトの状態' },
	{ id: 'contact', number: '03', title: 'お問い合わせ' },
] as const;

/**
 * One work exhibited by the hero's evidence rail (Issue #1339).
 *
 * The narrow shape the route maps out of the portfolio obligation's
 * rows — `home` never imports `portfolio` (AGENTS.md §3), the same
 * rule `HomeAdProject` already follows. `coverUrl` is guaranteed
 * non-null by the mapper: a work whose cover cannot be resolved is
 * dropped before it reaches this component, so the rail never paints
 * a fabricated frame.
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
 * Frame treatments shared by the lead plate and the strip rows —
 * plain style objects (the `shared-styles` pattern) so the row
 * variant can spread the frame and add its own metrics inside one
 * `css()` call.
 */
const plateFrameStyle = {
	display: 'block',
	width: '100%',
	objectFit: 'cover',
	backgroundColor: 'bg.subtle',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	borderRadius: '6px',
	filter: 'saturate(0.88) contrast(1.04)',
	transition: 'filter 200ms ease',
	_hover: { filter: 'saturate(1) contrast(1)' },
} as const;

const plateTitleStyle = {
	fontFamily: 'sans',
	fontSize: 'sm',
	fontWeight: '600',
	lineHeight: '1.4',
	color: 'text.default',
	textWrap: 'balance',
} as const;

const plateMetaStyle = {
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.04em',
	color: 'text.muted',
} as const;

/**
 * The lead plate — the selection's first work at rail width. The
 * whole artifact is the link: cover, title and provenance line move
 * together, so the evidence reads as one exhibit, not a list of
 * thumbnails.
 */
function HeroLeadPlate({ work }: { work: HomeHeroWork }) {
	return (
		<a
			href={`/portfolio/${work.slug}`}
			data-testid="home-hero-work"
			data-slug={work.slug}
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '2',
				color: 'inherit',
				textDecoration: 'none',
				_focusVisible: focusRing,
			})}
		>
			<img
				src={work.coverUrl}
				alt={work.coverAlt}
				width={work.coverWidth ?? undefined}
				height={work.coverHeight ?? undefined}
				loading="eager"
				decoding="async"
				className={css(plateFrameStyle)}
				style={{ aspectRatio: '16 / 10' }}
			/>
			<span className={css(plateTitleStyle)}>{work.title}</span>
			{work.meta ? <span className={css(plateMetaStyle)}>{work.meta}</span> : null}
		</a>
	);
}

/**
 * The hero's evidence rail (Issue #1339, Epic #1266 wave 3,
 * `docs/visual/hero-protagonist-vocabulary.md` §3.4): the home
 * protagonist is the positioning statement PLUS proof that the work
 * exists, so the right column now carries the selection's covers —
 * a lead plate at exhibition scale with the next works as
 * hairline-separated rows — above the section index it already
 * published. Every plate links to the work's case study; the rail
 * is a media path into `/portfolio`, not a second catalogue.
 *
 * `works` is optional: the route supplies up to three resolved
 * selection entries that have a usable cover. With none (an empty
 * catalogue, a media outage) the rail simply does not render and
 * the hero keeps its pre-#1339 shape — the statement and the index
 * are the contract, the evidence is the enhancement.
 */
function HeroWorksRail({ works }: { works: readonly HomeHeroWork[] }) {
	const [lead, ...rest] = works;
	if (!lead) return null;
	return (
		<div data-testid="home-hero-works">
			<p
				className={css({
					margin: '0',
					marginBlockEnd: '3',
					fontFamily: 'mono',
					fontSize: 'xs',
					letterSpacing: '0.08em',
					textTransform: 'uppercase',
					color: 'text.muted',
				})}
			>
				Selected works
			</p>
			<Stack as="ul" gap="0" className={listResetClassName}>
				<li className={css({ paddingBlockEnd: '3' })}>
					<HeroLeadPlate work={lead} />
				</li>
				{/* C-8: the enumeration is bounded twice over — the route
				    caps `heroWorks` at three and every row links into
				    `/portfolio/<slug>`, the index owner of the full set. */}
				{rest.map((work) => (
					<li
						key={work.slug}
						className={css({
							paddingBlock: '3',
							borderTopWidth: '1px',
							borderTopStyle: 'solid',
							borderTopColor: 'border.subtle',
						})}
					>
						<a
							href={`/portfolio/${work.slug}`}
							data-testid="home-hero-work"
							data-slug={work.slug}
							className={css({
								display: 'flex',
								alignItems: 'center',
								gap: '3',
								color: 'inherit',
								textDecoration: 'none',
								_focusVisible: focusRing,
							})}
						>
							<img
								src={work.coverUrl}
								alt={work.coverAlt}
								width={work.coverWidth ?? undefined}
								height={work.coverHeight ?? undefined}
								loading="lazy"
								decoding="async"
								className={css({
									...plateFrameStyle,
									flexShrink: '0',
									width: '18',
								})}
								style={{ aspectRatio: '4 / 3' }}
							/>
							<span
								className={css({
									display: 'flex',
									flexDirection: 'column',
									gap: '1',
									minWidth: '0',
								})}
							>
								<span className={css(plateTitleStyle)}>{work.title}</span>
								{work.meta ? <span className={css(plateMetaStyle)}>{work.meta}</span> : null}
							</span>
						</a>
					</li>
				))}
			</Stack>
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
			<Grid template="12" gap="6">
				<GridItem span={7}>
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
						Personal site
					</p>
					{/* Issue #1386 — this component is retired from the page
					    composition (the composer owns the single page `h1`);
					    the heading is demoted so the home page unit keeps
					    exactly one `h1` while this specimen stays renderable
					    in Storybook. `aria-labelledby="hero-title"` still
					    names the section. */}
					<h2 id="hero-title" className={css({ margin: '0' })}>
						{/* Issue #1135 — the identity mark was a 94 px sticker
						    above a 32 px statement: the page's only identity
						    asset read as an ornament and the statement carried
						    the whole entry. The mark is now a display-tier
						    anchor (118 px) and the statement is the loudest
						    element, in that order. */}
						<SiteMark className={css({ height: '20', width: 'auto' })} />
						<span className={css({ srOnly: true })}>my-web-2026</span>
					</h2>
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
						木村友亮 / samuido です。ソフトウェアを作りながら、映像やデザインも作る developer /
						creator。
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
						<Button as="a" href="/portfolio" variant="secondary" data-testid="home-hero-portfolio">
							Portfolio
						</Button>
					</div>
				</GridItem>
				{/* The evidence + index rail. `alignSelf: 'end'` puts it
				    on the statement's baseline — the bottom-right of the
				    hero carries the page's own structure. Issue #1339:
				    the evidence sheet leads the column (the works are
				    the proof the statement claims) and the section index
				    closes it under a hairline. */}
				<GridItem span={4} start={9} className={css({ alignSelf: 'end' })}>
					<Stack gap="6">
						{works && works.length > 0 ? <HeroWorksRail works={works} /> : null}
						<div
							className={css({
								borderTopWidth: '1px',
								borderTopStyle: 'solid',
								borderTopColor: 'border.subtle',
							})}
						>
							<EditorialIndex
								ariaLabel="Index"
								items={SECTION_INDEX.map((entry) => ({
									href: `#${entry.id}`,
									// Issue #1279 — the rail printed `index + 1`
									// (01–04) while the sections it indexes are
									// eyebrowed 00–03, so the index numbers and
									// the section numbers disagreed on the same
									// page. The entry's own `number` is the
									// contract; render it, not a recount.
									number: entry.number,
									label: entry.title,
								}))}
							/>
						</div>
					</Stack>
				</GridItem>
			</Grid>
		</PageSection>
	);
}

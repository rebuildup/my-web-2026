import { css, cx } from '../../styled-system/css';
import { Breakout } from '../editorial/primitives/Breakout';
import { Button } from '../editorial/primitives/Button';
import { EditorialIndex } from '../editorial/primitives/EditorialIndex';
import { Stack } from '../editorial/primitives/Flow';
import { Grid, GridItem } from '../editorial/primitives/Grid';
import { PageSection } from '../editorial/primitives/PageSection';
import { focusRing, sizeTitle } from '../editorial/primitives/shared-styles';
import { Reveal } from '../editorial/reveal/Reveal';
import { SiteMark } from './mark';

/**
 * Hero — top section of the home page.
 *
 * Issue #925 second pass: the hero is the page's editorial entry —
 * the 現在地 statement in normal flow content. The advertising
 * surfaces are a separate axis and live in `src/home/ads/`.
 *
 * Issue #1135 gave the hero an asymmetric 12-track composition
 * (statement 7/12 + section index 4/12) after the L-C review flagged
 * the empty right half.
 *
 * Issue #1355 (Epic #1266 wave 4, `docs/visual/art-direction-2026.md`)
 * turns the entry into the canon's `media-band` protagonist: the
 * first view is dominated by REAL work imagery, not by text. The
 * statement stays — it is the caption the media hangs on — but the
 * composition is now three-layer (canon §4.4):
 *
 *   - ground:    mono page ground + one `accent.field.design` bleed
 *                shape exiting the viewport's top-right corner
 *                (deco grammar §4.3 — one bleed shape per viewport,
 *                `aria-hidden`, `pointer-events: none`),
 *   - content:   the 12-track copy/index grid + a viewport-wide
 *                media band (Breakout) where the selection's lead
 *                cover fills the plate and the next works overlap
 *                its lower edge as framed media plates,
 *   - foreground: a Melty `look` still cameo at the band's lower
 *                edge (canon §3.2 layer 2 — rights-attested sprite,
 *                decorative, one per screen).
 *
 * Motion (canon §7): the copy cluster and the band arrive through
 * `Reveal` — a one-time directional wipe + rise (`revealRise`) fired
 * by IntersectionObserver after mount, transform/clip-path only,
 * reduced-motion renders the resting document unchanged. Hover
 * reactions on the plates stay inside the 200 ms state-change
 * grammar (§7.3).
 *
 * Invariants kept (e2e/smoke.spec.ts, e2e/about.spec.ts):
 *   - exactly one `<h1>` on the page, accessible name `my-web-2026`
 *   - the section stays `aria-labelledby="hero-title"`
 *   - one visible `/about` link inside the section (the Issue #500
 *     one-click contract) — band plates link to `/portfolio/*` or
 *     `/tools`, never `/about`
 */

/**
 * The home page's section index.
 *
 * Every entry is an anchor into a section the page renders, and
 * every label is the section's own published title — the rail is a
 * restatement, so the two can never disagree.
 */
const SECTION_INDEX = [
	{ id: 'explore', number: '00', title: 'サイト案内' },
	{ id: 'current', number: '01', title: '現在地' },
	{ id: 'status', number: '02', title: 'サイトの状態' },
	{ id: 'contact', number: '03', title: 'お問い合わせ' },
] as const;

/**
 * One work exhibited by the hero's media band (Issue #1339 shape,
 * promoted to band scale by #1355).
 *
 * The narrow shape the route maps out of the portfolio obligation's
 * rows — `home` never imports `portfolio` (AGENTS.md §3), the same
 * rule `HomeAdProject` already follows. `coverUrl` is guaranteed
 * non-null by the mapper: a work whose cover cannot be resolved is
 * dropped before it reaches this component, so the band never paints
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
 * Fallback band plates when the selection resolves no cover (empty
 * catalogue, media outage). The hero's `media-band` declaration
 * (composition contract CL-14) promises media in the first view, so
 * the band degrades to committed tool-preview captures — real site
 * imagery with clear rights — instead of collapsing to a text hero.
 * They link to `/tools`, the index that owns those previews.
 */
const FALLBACK_BAND_PLATES: readonly {
	src: string;
	alt: string;
	href: string;
	label: string;
	width: number;
	height: number;
}[] = [
	{
		src: '/tool-previews/prototype.webp',
		alt: 'Tools index — prototype tool preview',
		href: '/tools',
		label: 'Tools',
		width: 1200,
		height: 669,
	},
	{
		src: '/tool-previews/color-palette.webp',
		alt: 'Tools index — color-palette tool preview',
		href: '/tools',
		label: 'Tools',
		width: 1200,
		height: 669,
	},
	{
		src: '/tool-previews/pomodoro.webp',
		alt: 'Tools index — pomodoro tool preview',
		href: '/tools',
		label: 'Tools',
		width: 1200,
		height: 669,
	},
];

interface BandPlate {
	readonly key: string;
	readonly src: string;
	readonly alt: string;
	readonly href: string;
	readonly label: string;
	readonly width?: number;
	readonly height?: number;
}

function toBandPlates(works: readonly HomeHeroWork[] | undefined): readonly BandPlate[] {
	if (works && works.length > 0) {
		return works.slice(0, 3).map((work) => ({
			key: work.slug,
			src: work.coverUrl,
			alt: work.coverAlt,
			href: `/portfolio/${work.slug}`,
			label: work.title,
			width: work.coverWidth ?? undefined,
			height: work.coverHeight ?? undefined,
		}));
	}
	return FALLBACK_BAND_PLATES.map((plate) => ({ ...plate, key: plate.src }));
}

/**
 * The lead plate — the selection's first work at band scale. The
 * whole artifact is the link: cover fills the viewport-wide band and
 * the next works overlap its lower edge as framed plates, so the
 * evidence reads as one composed exhibit (canon §4.5: media owns
 * 7–8 tracks' worth of attention; here it owns the band).
 */
function HeroBand({ plates }: { plates: readonly BandPlate[] }) {
	const [lead, ...rest] = plates;
	if (!lead) return null;
	return (
		<div
			className={css({
				position: 'relative',
				aspectRatio: { base: '4 / 3', lg: '21 / 9' },
				overflow: 'hidden',
				backgroundColor: 'bg.subtle',
			})}
			data-testid="home-hero-band"
		>
			<a
				href={lead.href}
				aria-label={lead.label}
				className={css({
					position: 'absolute',
					inset: '0',
					display: 'block',
					transition: 'transform 240ms ease',
					_focusVisible: focusRing,
					_hover: { transform: 'scale(1.015)' },
				})}
			>
				<img
					src={lead.src}
					alt={lead.alt}
					width={lead.width}
					height={lead.height}
					loading="eager"
					decoding="async"
					className={css({
						width: '100%',
						height: '100%',
						objectFit: 'cover',
						display: 'block',
					})}
				/>
			</a>
			{/* The overlapping evidence plates — canon §4.4 "重なりは
			    意図的に": each plate is a framed media plate crossing
			    the lead's lower edge, so the layers read as depth
			    rather than a thumbnail row. Aria-hidden duplicates are
			    avoided: each plate is its own labelled link. */}
			{rest.map((plate, index) => (
				<a
					key={plate.key}
					href={plate.href}
					aria-label={plate.label}
					data-testid="home-hero-band-plate"
					className={cx(
						css({
							position: 'absolute',
							width: { base: '34%', lg: '24%' },
							aspectRatio: '4 / 3',
							display: 'block',
							transition: 'transform 200ms ease',
							_focusVisible: focusRing,
							_hover: { transform: 'translateY(-2px)' },
						}),
						// Placement is a per-index literal pair — Panda
						// extracts `css()` objects statically, so the two
						// anchor positions are separate calls, not a
						// runtime ternary inside one object. The pair is
						// staggered along the band's lower edge: the
						// plates overlap visually (canon §4.4) but their
						// centres stay clear of each other, so every
						// plate keeps a full-size hit target (verified
						// with Playwright `elementFromPoint` — a
						// same-corner stack left the top plate's centre
						// covered by the one below it).
						index === 0
							? css({ bottom: { base: '8', lg: '14' }, right: { base: '3', lg: '6' } })
							: css({ bottom: { base: '0', lg: '2' }, right: { base: '28', lg: '60' } }),
					)}
				>
					{/* The frame lives on a child span, not the link —
					    the UI contract (C-6) keeps `<a>` chrome-free so
					    interactive elements stay text-like. */}
					<span
						className={css({
							display: 'block',
							width: '100%',
							height: '100%',
							borderWidth: '1px',
							borderStyle: 'solid',
							borderColor: 'border.strong',
							borderRadius: '8px',
							overflow: 'hidden',
						})}
					>
						<img
							src={plate.src}
							alt={plate.alt}
							width={plate.width}
							height={plate.height}
							loading={index === 0 ? 'eager' : 'lazy'}
							decoding="async"
							className={css({
								width: '100%',
								height: '100%',
								objectFit: 'cover',
								display: 'block',
							})}
						/>
					</span>
				</a>
			))}
			{/* Motif cameo (canon §3.2 layer 2 / §3.3 rule 1): the
			    rights-attested Melty look pose peers over the band's
			    lower edge — decorative, one per screen, never blocking
			    the plates' hit areas. */}
			<img
				src="/pets/melty/look-right.webp"
				alt=""
				aria-hidden="true"
				className={css({
					position: 'absolute',
					bottom: { base: '-4', lg: '-6' },
					left: { base: '5', lg: '9' },
					height: { base: '20', lg: '32' },
					width: 'auto',
					pointerEvents: 'none',
					userSelect: 'none',
				})}
			/>
		</div>
	);
}

export function Hero({ works }: { works?: readonly HomeHeroWork[] }) {
	const plates = toBandPlates(works);
	return (
		// The bleed shape needs a positioned ancestor that is NOT the
		// section's content container (Breakout owns the only
		// measure escape), so the hero wraps its PageSection in a
		// relative box. `zIndex: -1` keeps the field disc UNDER the
		// copy and the band — it is ground decoration, not an overlay.
		<div className={css({ position: 'relative' })}>
			<div
				aria-hidden="true"
				className={css({
					position: 'absolute',
					top: { base: '-4', lg: '-8' },
					right: { base: '-10', lg: '-4' },
					width: { base: '44', lg: '64' },
					aspectRatio: '1',
					borderRadius: 'full',
					backgroundColor: 'accent.field.design',
					pointerEvents: 'none',
					zIndex: '-1',
				})}
			/>
			<PageSection
				labelledBy="hero-title"
				rhythm="hero"
				hero="media-band"
				name="hero"
				testId="home-hero"
			>
				<Grid template="12" gap="6">
					<GridItem span={7} className={css({ alignSelf: 'center', position: 'relative' })}>
						<Stack gap="6">
							<Reveal delay={0}>
								<p
									className={css({
										margin: '0',
										fontFamily: 'mono',
										fontSize: 'sm',
										letterSpacing: '0.08em',
										textTransform: 'uppercase',
										color: 'text.muted',
									})}
								>
									Personal site
								</p>
							</Reveal>
							<Reveal delay={80}>
								<h1 id="hero-title" className={css({ margin: '0' })}>
									{/* Issue #1135 — the identity mark is a
									    display-tier anchor; #1355 keeps it as the
									    hero's "face" (canon §3.2 layer 1) while the
									    media band carries the protagonist role. */}
									<SiteMark className={css({ height: '20', width: 'auto' })} />
									<span className={css({ srOnly: true })}>my-web-2026</span>
								</h1>
							</Reveal>
							<Reveal delay={160}>
								<p
									lang="ja"
									className={css({
										margin: '0',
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
							</Reveal>
							<Reveal delay={240}>
								<p
									lang="ja"
									className={css({
										margin: '0',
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
							</Reveal>
							<Reveal delay={320}>
								<div className={css({ display: 'flex', gap: '4' })}>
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
							</Reveal>
						</Stack>
					</GridItem>
					{/* The section index keeps its bottom-right anchor —
					    the page's own structure stays legible next to the
					    media protagonist. Issue #1339's evidence rail is
					    superseded by the band below (same works, band
					    scale); the index is what remains. */}
					<GridItem span={4} start={9} className={css({ alignSelf: 'end', position: 'relative' })}>
						<Reveal delay={200}>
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
										// Issue #1279 — the entry's own `number`
										// is the contract; render it, not a recount.
										number: entry.number,
										label: entry.title,
									}))}
								/>
							</div>
						</Reveal>
					</GridItem>
				</Grid>
				{/* The protagonist: a viewport-wide media band under the
				    title block (variant contract — canon §5 `/`: "hero を
				    作品の額縁に"). `Breakout` owns the measure escape;
				    `Reveal` owns the entrance. */}
				<Reveal delay={120} className={css({ marginBlockStart: '10' })}>
					<Breakout variant="viewport">
						<HeroBand plates={plates} />
					</Breakout>
					<p
						className={css({
							margin: '0',
							marginBlockStart: '3',
							fontFamily: 'mono',
							fontSize: 'xs',
							letterSpacing: '0.08em',
							textTransform: 'uppercase',
							color: 'text.muted',
						})}
					>
						Selected works
					</p>
				</Reveal>
			</PageSection>
		</div>
	);
}

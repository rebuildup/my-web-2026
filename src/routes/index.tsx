import { createFileRoute } from '@tanstack/react-router';
import { type ComponentPropsWithoutRef, useEffect, useRef, useState } from 'react';
import { css, cx } from '../../styled-system/css';
import { ABOUT_DATA } from '../about/profile/data.ts';
import { ABOUT_LINKS } from '../about/profile/links.ts';
import { ScrollRegion } from '../editorial/blocks/table.tsx';
import { PetCompanion, petSafeAreaStyle } from '../editorial/mascot';
import { PUBLIC_NAV_ITEMS } from '../editorial/menu/PublicNav.tsx';
import { ROUTE_LABELS } from '../editorial/menu/route-labels.ts';
import { SkipLink } from '../editorial/primitives/blocks/SkipLink.tsx';
import { Button } from '../editorial/primitives/controls/Button.tsx';
import { useControlHoverMotion } from '../editorial/primitives/controls/control-hover.ts';
import { BrandGlyph, X_PATH } from '../editorial/primitives/media/BrandGlyph.tsx';
import { MaterialSymbol } from '../editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../editorial/primitives/media/materialSymbolPaths.ts';
import {
	EXTENSION_PATH,
	MAIL_PATH,
} from '../editorial/primitives/media/materialSymbolToolPaths.ts';
import {
	bodySansMd,
	controlMotionClass,
	focusRing,
	noteSansSm,
	sizeTitle,
} from '../editorial/primitives/type/shared-styles.ts';
import {
	BUTTON_POP_MOTION,
	HOME_HERO_FLOW_MOTION,
	HOME_HERO_MOTION,
	HOME_REVEAL_MOTION,
	HOME_WORK_SWEEP_MOTION,
	usePrefersReducedMotion,
} from '../editorial/reduced-motion';
import { CounterTile } from '../home/access/tiles';
import { ProfileIcon } from '../home/profile-icon.tsx';
import { getDiscordPresence } from '../home/public';
import {
	HOME_REACTIONS_TARGET,
	KNOWN_INCIDENTS,
	SYSTEM_SERVICES,
	getCurrentProjects,
	getHomeCounter,
	getHomeDataSource,
	getHomeGitHubActivity,
	getHomeReactions,
	getHomeSystemStatus,
	recordHomeHit,
} from '../home/public';
import { ReactionsWidget } from '../home/reactions/widget';
import { socialIcons } from '../home/social-icons.ts';
import { listHomeWorks } from '../portfolio/public';

/**
 * TanStack Start route binding for the canonical home surface.
 *
 * Routing is framework-owned here; page composition and its data
 * obligations live under src/home/.
 *
 * The loader records an access hit before reading the counter so the
 * tile reflects the current request, then pulls reactions + system
 * status in parallel. Record-then-read ordering on the counter is
 * part of the contract (per ADR-0012); `Promise.all` is only used
 * for the read paths.
 */
export const Route = createFileRoute('/')({
	loader: async () => {
		await recordHomeHit({ data: {} });
		// The base date the current-projects section computes every
		// derived value against. One `observedAt` serves both the status
		// tiles and the section, so "3 日前" and the status snapshot can
		// never disagree about which day they describe (Issue #316).
		const observedAt = new Date().toISOString();
		const today = observedAt.slice(0, 10);
		const [
			statuses,
			reactions,
			counter,
			dataSource,
			projects,
			works,
			githubActivity,
			discordPresence,
		] = await Promise.all([
			getHomeSystemStatus(),
			getHomeReactions({ data: { target: HOME_REACTIONS_TARGET } }),
			getHomeCounter({ data: {} }),
			// Issue #377 — which data source this runtime reads. The
			// home renders an indicator for every mode except the
			// deployed production Worker.
			getHomeDataSource(),
			getCurrentProjects({ data: { today } }),
			listHomeWorks().catch(() => []),
			// Issue #319 — the committed GitHub activity snapshot,
			// projected for the status card. Same committed-data rule
			// as the projects section: no runtime fetch.
			getHomeGitHubActivity({ data: {} }).catch(() => null),
			// Issue #320 — Discord presence card from the D1 snapshot
			// the operator-side Gateway script pushes via
			// PUT /api/v1/presence/discord. Degrades cleanly when the
			// row is missing/stale/invalid. No runtime fetch to
			// Discord from the Worker.
			getDiscordPresence(),
		]);
		return {
			services: SYSTEM_SERVICES,
			statuses,
			observedAt,
			// Issue #502: the committed incident records. There is no
			// runtime fetch here on purpose — the published list is
			// exactly what the repository holds.
			incidents: KNOWN_INCIDENTS,
			reactions,
			counter,
			// Issue #316: the current-project records. Composed from
			// committed artefacts only (the owner's roster plus the
			// generated git snapshot) — the section makes a claim about
			// *now*, and a claim that changes without a commit cannot be
			// reviewed. There is no runtime fetch here.
			projects,
			githubActivity,
			dataSource,
			works,
			// Issue #320 — Discord presence card from the D1 snapshot.
			// Optional: degrades to unavailable when missing/stale.
			discordPresence,
		};
	},
	/**
	 * Home head metadata (Issue #418).
	 *
	 * The home route had no `head()`, so it inherited the root
	 * fallback title (`my-web-2026`) and declared no description and
	 * no canonical at all — the flagship URL of the site was the one
	 * page a crawler could not resolve to a canonical document. The
	 * public-route head gate (`test/workerd/seo-head.test.ts`)
	 * now fails on that, which is the point of the gate.
	 *
	 * The description restates the page's hero self-introduction
	 * rather than inventing copy: `src/home/hero.tsx` says the same
	 * thing on the page, and every claim in it is grounded in
	 * `docs/personal/domain.md` §8–§9 and the published portfolio
	 * (`src/portfolio/seed.ts`).
	 *
	 * Canonical is the origin WITH its trailing slash — `/` is the
	 * home document and the gate derives the expected value from the
	 * route id, so `/` and `` must not disagree. The same link is
	 * also the sitemap entry's target (Issue #420): the sitemap
	 * contract is that every `<loc>` IS the page's canonical URL, and
	 * `script/checkSitemapRouteCoverage.test.mjs` asserts this
	 * literal and the sitemap inventory agree, so the two cannot
	 * drift apart silently.
	 */
	head: () => {
		const title = 'my-web-2026 — rebuildup.dev';
		const description =
			'木村友亮 / samuido — ソフトウェアを作りながら、映像やデザインも作る developer / creator。After Effects 向けツールや Web アプリ、映像・デザインの制作物を公開しています。';
		const url = 'https://rebuildup.dev/';
		return {
			meta: [
				{ title },
				{ name: 'description', content: description },
				{ property: 'og:type', content: 'website' },
				{ property: 'og:title', content: title },
				{ property: 'og:description', content: description },
				{ property: 'og:url', content: url },
				{ name: 'twitter:card', content: 'summary' },
			],
			links: [{ rel: 'canonical', href: url }],
		};
	},
	component: HomeRoute,
});

// The profile bands are the local `/api/v1/github-profile/*` surfaces:
// this baseline already carries the renderer redesign, so the same
// endpoints the site publishes are the ones the page embeds.
const PROFILE_BASE = '/api/v1/github-profile';

const PROFILE_CARDS = [
	{
		id: 'identity',
		alt: 'Profile — avatar, name and Discord presence',
		height: 132,
		mobileHeight: 168,
	},
	{
		id: 'vitals',
		alt: 'GitHub vitals — streak, contributions and stars',
		height: 192,
		mobileHeight: 328,
	},
	{
		id: 'top-languages',
		alt: 'Top programming languages by repository bytes',
		height: 156,
		mobileHeight: 232,
	},
	{
		id: 'activity-map',
		alt: 'GitHub activity map — repositories and recent events',
		height: 456,
		mobileHeight: 440,
	},
	{ id: 'stack', alt: 'Technology stack', height: 180, mobileHeight: 216 },
] as const;

function ProfileBand({ id, alt, height, mobileHeight }: (typeof PROFILE_CARDS)[number]) {
	const src = `${PROFILE_BASE}/${id}`;
	return (
		<picture>
			<source
				media="(max-width: 767px) and (prefers-color-scheme: dark)"
				srcSet={`${src}?theme=dark&layout=mobile`}
				width={400}
				height={mobileHeight}
			/>
			<source
				media="(max-width: 767px)"
				srcSet={`${src}?theme=light&layout=mobile`}
				width={400}
				height={mobileHeight}
			/>
			<source media="(prefers-color-scheme: dark)" srcSet={`${src}?theme=dark`} />
			<img
				src={`${src}?theme=light`}
				alt={alt}
				width={800}
				height={height}
				loading={id === 'identity' ? 'eager' : 'lazy'}
				decoding="async"
				className={css({ display: 'block', width: '100%', height: 'auto' })}
			/>
		</picture>
	);
}

const socialLinks = ABOUT_LINKS.filter(
	(link) => link.external && Object.hasOwn(socialIcons, link.id),
);
const pageIcons: Record<string, string> = {
	// Material Symbols (Apache-2.0): work and person.
	'/portfolio':
		'M160-120q-33 0-56.5-23.5T80-200v-440q0-33 23.5-56.5T160-720h160v-80q0-33 23.5-56.5T400-880h160q33 0 56.5 23.5T640-800v80h160q33 0 56.5 23.5T880-640v440q0 33-23.5 56.5T800-120H160Zm0-80h640v-440H160v440Zm240-520h160v-80H400v80Z',
	'/tools': EXTENSION_PATH,
	'/about':
		'M480-480q-66 0-113-47t-47-113q0-66 47-113t113-47q66 0 113 47t47 113q0 66-47 113t-113 47ZM160-160v-112q0-34 17.5-62.5T224-378q62-31 126-46.5T480-440q66 0 130 15.5T736-378q29 15 46.5 43.5T800-272v112H160Zm80-80h480v-32q0-11-5.5-20T700-306q-54-27-109-40.5T480-360q-56 0-111 13.5T260-306q-9 5-14.5 14t-5.5 20v32Zm240-320q33 0 56.5-23.5T560-640q0-33-23.5-56.5T480-720q-33 0-56.5 23.5T400-640q0 33 23.5 56.5T480-560Z',
	'/contact': MAIL_PATH,
};
const footerPages = [
	'/portfolio',
	'/tools',
	'/commission',
	'/contact',
	'/about',
	'/now',
	'/activity',
	'/links',
];

const heroPhrases = [
	{ text: '時間を', start: 150 },
	{ text: '溶かしています', start: 255 },
	{ text: '🫠', start: 455 },
];
const heroTitle = heroPhrases.map(({ text }) => text).join('');
const heroGlyphs = heroPhrases.flatMap(({ text, start }) =>
	Array.from(text, (glyph, index) => ({ glyph, delay: start + index * 22 })),
);

function MediaLink({
	className,
	onPointerEnter,
	onPointerLeave,
	pop = true,
	...props
}: ComponentPropsWithoutRef<'a'> & { pop?: boolean }) {
	const hover = useControlHoverMotion(usePrefersReducedMotion(), { iconPopScale: 0.35 });
	return (
		<a
			{...props}
			ref={hover.rootRef}
			onPointerEnter={(event) => {
				onPointerEnter?.(event);
				if (event.pointerType !== 'touch') hover.onPointerEnter(event);
			}}
			onPointerLeave={(event) => {
				onPointerLeave?.(event);
				if (event.pointerType !== 'touch') hover.onPointerLeave(event);
			}}
			data-motion={BUTTON_POP_MOTION}
			className={cx(
				css({
					position: 'relative',
					color: 'text.default',
					textDecoration: 'none',
					_focusVisible: focusRing,
					_motionSafe: pop
						? {
								_hover: {
									animationName: 'buttonPop',
									animationDuration: '200ms',
									animationTimingFunction: 'ease-out',
								},
							}
						: undefined,
					_motionReduce: { _hover: { opacity: 0.8 } },
				}),
				controlMotionClass,
				className,
			)}
		/>
	);
}

function LinkLabel({ text, stagger = false }: { text: string; stagger?: boolean }) {
	const reduced = usePrefersReducedMotion();
	return Array.from(text, (char, index) => (
		<span
			key={`${index}-${char}`}
			data-btn-char=""
			data-motion={HOME_HERO_MOTION}
			style={
				stagger && !reduced
					? { animationDelay: `var(--profile-delay, ${55 + index * 22}ms)` }
					: undefined
			}
			className={css({ display: 'inline-block', whiteSpace: 'pre' })}
		>
			{char}
		</span>
	));
}

function HeroFlow({ covers }: { covers: readonly string[] }) {
	const flow = useRef<HTMLDivElement>(null);
	const reduced = usePrefersReducedMotion();
	// Region-local on purpose: the reduced-motion gate pairs animation
	// declarations with the preference read and the data-motion hook
	// inside the same top-level region, so the drift table cannot live
	// at module scope.
	const drift = [
		css({ _motionSafe: { animation: 'heroFlow 34s linear infinite' } }),
		css({ _motionSafe: { animation: 'heroFlow 45s linear infinite' } }),
		css({ _motionSafe: { animation: 'heroFlow 56s linear infinite' } }),
	];
	useEffect(() => {
		if (reduced) return;
		let frame = 0;
		const update = () => {
			frame = 0;
			if (flow.current)
				flow.current.style.transform = `translateY(${Math.round(window.scrollY * 0.14)}px)`;
		};
		const onScroll = () => {
			if (!frame) frame = requestAnimationFrame(update);
		};
		update();
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => {
			window.removeEventListener('scroll', onScroll);
			if (frame) cancelAnimationFrame(frame);
		};
	}, [reduced]);
	const columns = ['first', 'second', 'third'].map((key, slot) => ({
		key,
		covers: covers.filter((_, index) => index % 3 === slot),
	}));
	return (
		<div
			ref={flow}
			aria-hidden="true"
			className={css({
				position: 'absolute',
				insetBlock: '0',
				// Parent-width basis, not `100vw` (Issue #1516 task 7):
				// `100vw` counts the classic-scrollbar width and ignores
				// the pet safe-area padding, so the layer stuck out on
				// Windows and intermediate widths. `insetInline: 0`
				// fills the header's own box — the header spans the
				// full grid row while the hero text keeps the 800px
				// measure — and can never exceed it.
				insetInline: '0',
				display: 'flex',
				justifyContent: 'space-around',
				gap: '6',
				overflow: 'hidden',
				pointerEvents: 'none',
				opacity: '0.14',
				willChange: 'transform',
			})}
			style={{
				maskImage:
					'linear-gradient(to bottom, transparent 0%, black 20%, black 75%, transparent 100%)',
				WebkitMaskImage:
					'linear-gradient(to bottom, transparent 0%, black 20%, black 75%, transparent 100%)',
			}}
		>
			{columns.map((column, index) => (
				<div
					key={column.key}
					data-motion={HOME_HERO_FLOW_MOTION}
					data-motion-state={reduced ? 'reduced' : 'animated'}
					className={cx(
						css({
							display: index === 2 ? { base: 'none', md: 'flex' } : 'flex',
							flexDirection: 'column',
							gap: '4',
							width: { base: '42vw', md: 'min(22vw, 280px)' },
							flexShrink: '0',
						}),
						drift[index],
					)}
				>
					{['first', 'second'].map((copy) =>
						column.covers.map((src) => (
							<img
								key={`${column.key}-${copy}-${src}`}
								src={src}
								alt=""
								aria-hidden="true"
								decoding="async"
								loading="lazy"
								fetchPriority="low"
								className={css({
									display: 'block',
									width: '100%',
									aspectRatio: '3 / 2',
									objectFit: 'cover',
									borderRadius: 'md',
									filter: 'grayscale(1) brightness(0.62)',
								})}
							/>
						)),
					)}
				</div>
			))}
		</div>
	);
}

function HomeHero({
	onComplete,
	background,
}: {
	onComplete: (complete: true) => void;
	background?: readonly string[];
}) {
	const hero = useRef<HTMLElement>(null);
	useEffect(() => {
		const element = hero.current;
		if (!element) return;
		let active = true;
		// Wait for the actual intro: hero* keyframes that finish. The
		// background waterfall loops forever — including it would hold
		// `introComplete` back and keep the sections below unmounted.
		const intro = element
			.getAnimations({ subtree: true })
			.filter(
				(animation) =>
					animation instanceof CSSAnimation &&
					animation.animationName.startsWith('hero') &&
					animation.effect?.getTiming().iterations !== Number.POSITIVE_INFINITY,
			);
		void Promise.allSettled(intro.map((animation) => animation.finished)).then(() => {
			if (active) onComplete(true);
		});
		return () => {
			active = false;
		};
	}, [onComplete]);
	const { discordPresence } = Route.useLoaderData();
	const hover = useControlHoverMotion(usePrefersReducedMotion(), { displayType: true });
	const { handle, firstName, lastName } = ABOUT_DATA.identity;
	const fullName = [firstName, lastName].filter(Boolean).join(' ');
	return (
		<header
			ref={hero}
			className={css({
				position: 'relative',
				display: 'grid',
				minHeight:
					'calc(100svh - var(--analytics-consent-offset, 0px) - clamp(3.75rem, 8svh, 5rem))',
				paddingBlock: { base: '6', md: '10' },
				fontFamily: 'sans',
			})}
		>
			{background?.length ? <HeroFlow covers={background} /> : null}
			<div
				data-motion={HOME_HERO_MOTION}
				className={css({
					position: 'relative',
					display: 'grid',
					alignSelf: 'center',
					alignItems: 'center',
					gridTemplateColumns: { base: 'minmax(0, 1fr)', md: 'auto 1fr' },
					columnGap: '3',
					rowGap: '4',
					// The header spans the full grid row so `HeroFlow`'s
					// `insetInline: 0` layer bleeds to the viewport edges;
					// the hero CONTENT re-applies the 800px column measure
					// (`--gutter` inherits from `main`) so text alignment
					// stays identical to the other sections.
					width: 'min(800px, 100% - var(--gutter) * 2)',
					marginInline: 'auto',
					_motionSafe: {
						'& [data-hero-portrait]': {
							transformOrigin: '50% 75%',
							animation: 'heroSettle 480ms ease-out backwards',
						},
						'& strong > [data-btn-char], & [data-hero-glyph]': {
							animation: 'heroLetter 365ms cubic-bezier(0.22, 0.7, 0.32, 1) backwards',
						},
						'& [data-hero-glyph]:last-child': {
							transformOrigin: '50% 80%',
							animation: 'heroSettle 410ms ease-out backwards',
						},
						'& [data-hero-name], & [data-hero-year], & p, & [data-hero-links]': {
							animation: 'heroDetail 310ms ease-out backwards',
						},
						'& [data-hero-name]': { animationDelay: '180ms' },
						'& p': { animationDelay: '410ms' },
						'& [data-hero-year]': { animationDelay: '480ms' },
						'& [data-hero-links="social"]': { animationDelay: { base: '480ms', md: '205ms' } },
						'& [data-hero-links="work"]': { animationDelay: '525ms' },
						'& [data-hero-links="more"]': { animationDelay: '590ms' },
						'&:focus-within [data-hero-links], & > a:focus-visible span, & > a:focus-visible strong':
							{
								animationDuration: '0s',
								'--profile-delay': '0s',
								animationDelay: '0s',
							},
					},
				})}
			>
				<MediaLink
					href="/about"
					aria-label={`${handle} ${fullName}`}
					className={css({
						display: 'flex',
						alignItems: 'center',
						marginInlineStart: { base: '70px', md: '78px' },
						width: 'fit-content',
						borderRadius: 'md',
					})}
				>
					<span
						data-btn-icon=""
						data-hero-portrait=""
						className={css({
							position: 'absolute',
							insetInlineEnd: { base: 'calc(100% + 4px)', md: 'calc(100% + 6px)' },
							// The character's feet end at y=768 in the 1024-unit icon.
							bottom: { base: '-18px', lg: '-20px' },
							translate: '0 25%',
							display: 'flex',
							width: { base: '76px', md: 'clamp(84px, 50vw - 336px, 116px)' },
							aspectRatio: '1',
							'& svg': {
								width: '100%',
								height: '100%',
							},
						})}
					>
						<ProfileIcon />
						{discordPresence?.statusLabel === 'Online' && (
							<span
								role="img"
								aria-label="Discord: Online"
								className={css({
									position: 'absolute',
									right: '1',
									bottom: '1',
									width: '3',
									height: '3',
									borderRadius: 'full',
									backgroundColor: '#32b77b',
									border: '2px solid',
									borderColor: 'bg.canvas',
								})}
							/>
						)}
					</span>
					<span
						className={css({
							display: 'flex',
							flexWrap: 'wrap',
							alignItems: 'center',
							columnGap: '3',
							'& > *': { overflow: 'hidden', lineHeight: '1.5' },
						})}
					>
						<strong className={css({ fontSize: 'xl' })}>
							<LinkLabel text={handle} stagger />
						</strong>
						<span data-hero-name="" className={css(noteSansSm)}>
							{' '}
							<LinkLabel text={fullName} />
						</span>
					</span>
				</MediaLink>
				<div
					className={css({
						position: 'relative',
						gridColumn: '1 / -1',
						gridRow: '2',
						paddingInlineStart: { base: '4', md: '6' },
					})}
				>
					<div
						className={css({
							display: 'flex',
							alignItems: 'baseline',
							flexWrap: 'wrap',
							gap: '2',
						})}
					>
						<h1
							ref={hover.rootRef}
							onPointerEnter={hover.onPointerEnter}
							onPointerLeave={hover.onPointerLeave}
							aria-label={heroTitle}
							className={css(sizeTitle, {
								margin: '0',
								overflow: 'hidden',
								fontWeight: '700',
								lineHeight: '1.4',
								'& > span:nth-child(-n+2)': {
									WebkitTextStroke: '0.16em var(--colors-bg-canvas)',
									paintOrder: 'stroke fill',
								},
							})}
						>
							{heroGlyphs.map(({ glyph, delay }) => (
								<span
									key={delay}
									aria-hidden="true"
									data-hero-glyph=""
									data-btn-char=""
									className={css({ display: 'inline-block' })}
									style={{ animationDelay: `${delay}ms` }}
								>
									{glyph}
								</span>
							))}
						</h1>
						<span data-hero-year="" className={css(noteSansSm)}>
							高専4年
						</span>
					</div>
					<p className={css(bodySansMd, { marginBlockStart: '2', paddingInlineStart: '1px' })}>
						Web制作 / 映像制作 / ツール制作
					</p>
				</div>
				<nav
					aria-label="SNS"
					data-hero-links="social"
					className={css({
						display: 'flex',
						alignItems: 'center',
						gap: '1',
						flexWrap: 'wrap',
						gridColumn: { md: '2' },
						gridRow: { md: '1' },
					})}
				>
					{ABOUT_LINKS.filter(({ id }) => ['x-tech', 'x-design', 'github'].includes(id)).map(
						(link) => (
							<Button
								key={link.id}
								as="a"
								href={link.url}
								target="_blank"
								rel="noopener noreferrer"
								variant="ghost"
								size="sm"
								aria-label={
									link.id === 'github'
										? `GitHub ${link.description}`
										: link.id === 'x-tech'
											? 'X 開発'
											: 'X 映像'
								}
								icon={
									<BrandGlyph d={link.id === 'github' ? socialIcons.github : X_PATH} size={14} />
								}
							>
								{link.id === 'github' ? link.description : link.id === 'x-tech' ? '開発' : '映像'}
							</Button>
						),
					)}
				</nav>
				<nav
					aria-label="主なページ"
					className={css({
						gridColumn: '1 / -1',
						display: 'flex',
						flexWrap: 'wrap',
						alignItems: 'center',
						gap: '2',
					})}
				>
					<div
						data-hero-links="work"
						className={css({ display: 'flex', gap: '2', flexWrap: 'wrap' })}
					>
						{[
							['/portfolio', '作品を見る'],
							['/tools', 'Webツールを使う'],
						].map(([href, label]) => (
							<Button
								key={href}
								as="a"
								href={href}
								variant="secondary"
								frame="subtle"
								size="sm"
								icon={<MaterialSymbol d={pageIcons[href]} size={14} />}
							>
								{label}
							</Button>
						))}
					</div>
					<div
						data-hero-links="more"
						className={css({ display: 'flex', gap: '2', flexWrap: 'wrap' })}
					>
						<Button
							as="a"
							href="/links"
							variant="ghost"
							size="sm"
							icon={<MaterialSymbol d={ARROW_FORWARD_PATH} size={14} />}
						>
							リンク集
						</Button>
						<Button
							as="a"
							href="/contact"
							variant="ghost"
							size="sm"
							icon={<MaterialSymbol d={MAIL_PATH} size={14} />}
						>
							お問い合わせ
						</Button>
					</div>
				</nav>
			</div>
		</header>
	);
}

function HomeFooter() {
	const { counter } = Route.useLoaderData();
	const linkLabel = (href: string) =>
		PUBLIC_NAV_ITEMS.find((item) => item.to === href)?.labelJa ?? ROUTE_LABELS[href].label;
	const pageButton = (href: string, label: string) => (
		<Button
			key={href}
			as="a"
			href={href}
			variant="ghost"
			size="sm"
			className={css({ justifyContent: 'flex-start', paddingInline: { base: '1', sm: '2' } })}
			icon={<MaterialSymbol d={pageIcons[href] ?? ARROW_FORWARD_PATH} size={14} />}
		>
			{label}
		</Button>
	);
	// Four equal columns, four links per column, column 2 blank:
	// [4 links][air][4 links][air]. On narrow screens the group
	// wrappers collapse into `display: contents` so the links
	// wrap as a flat two-column list.
	const linkGroups = [footerPages.slice(0, 4), footerPages.slice(4)];
	const linkColumnClass = css({
		display: { base: 'contents', md: 'grid' },
		gap: '1',
		alignContent: 'start',
		justifyItems: 'start',
	});
	return (
		<footer
			className={css({
				display: 'grid',
				// Base is the flat two-column link list the comment
				// above describes: `display: contents` on the group
				// wrappers hands the eight buttons to this grid, and
				// two `minmax(0, 1fr)` tracks wrap them two-per-row
				// instead of stacking them in one column (Issue #1516
				// task 7). Every track is `minmax(0, …)` and every item
				// may shrink (`minWidth: 0` below), so the `auto`
				// columns can give way before the footer outgrows the
				// pet-safe-area-reduced column at md / Windows
				// scrollbar widths.
				gridTemplateColumns: {
					base: 'repeat(2, minmax(0, 1fr))',
					md: 'minmax(0, auto) minmax(40px, 160px) minmax(0, auto) minmax(0, auto)',
				},
				'& > *': { minWidth: '0' },
				columnGap: { md: '8' },
				rowGap: '4',
				paddingBlockStart: '6',
				borderTopWidth: '1px',
				borderColor: 'border.subtle',
			})}
		>
			<div
				className={css({
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'flex-start',
					gap: '2',
					// Full row on the two-column mobile grid so the
					// link list starts on its own row.
					gridColumn: { base: '1 / -1', md: 'auto' },
				})}
			>
				<div className={css({ display: 'flex', alignItems: 'center', gap: '3' })}>
					<MediaLink
						href="/"
						aria-label="ホーム"
						className={css({
							display: 'flex',
							borderRadius: 'full',
							'& svg': { width: { base: '12', md: '16' }, height: { base: '12', md: '16' } },
						})}
					>
						<ProfileIcon />
					</MediaLink>
					<div
						className={css({
							display: 'flex',
							flexDirection: 'column',
							alignItems: 'flex-start',
							gap: '1',
						})}
					>
						<MediaLink
							href="/"
							className={css({
								fontWeight: '700',
								fontSize: 'lg',
								borderRadius: 'md',
								_hover: { textDecoration: 'underline', textUnderlineOffset: '0.2em' },
							})}
						>
							<span className={css({ display: 'inline-flex', overflow: 'hidden' })}>
								<LinkLabel text={ABOUT_DATA.identity.handle} />
							</span>
						</MediaLink>
						<nav
							aria-label="SNS・ショップ"
							className={css({ display: 'flex', alignItems: 'center' })}
						>
							{socialLinks.map((link) => (
								<MediaLink
									key={link.id}
									href={link.url}
									target="_blank"
									rel="noopener noreferrer"
									aria-label={link.title}
									title={link.title}
									className={css({
										display: 'grid',
										placeItems: 'center',
										width: '10',
										height: '10',
										borderRadius: 'md',
										overflow: 'hidden',
									})}
								>
									<span
										data-btn-fill=""
										aria-hidden="true"
										className={css({
											position: 'absolute',
											borderRadius: 'full',
											backgroundColor: 'bg.subtle',
											opacity: '0',
											pointerEvents: 'none',
										})}
									/>
									<span data-btn-icon="" className={css({ display: 'flex', position: 'relative' })}>
										<BrandGlyph d={socialIcons[link.id]} size={20} />
									</span>
								</MediaLink>
							))}
						</nav>
					</div>
				</div>
				<div className={css({ marginBlockStart: 'auto' })}>
					<CounterTile data={counter} compact />
				</div>
			</div>
			<div aria-hidden="true" className={css({ display: { base: 'none', md: 'block' } })} />
			<nav aria-label="サイト内ページ" className={css({ display: 'contents' })}>
				{linkGroups.map((group) => (
					<div key={group[0]} className={linkColumnClass}>
						{group.map((href) => pageButton(href, linkLabel(href)))}
					</div>
				))}
			</nav>
			<a
				id="data-notice"
				href="/privacy#data-notice"
				className={css({
					gridColumn: '1 / -1',
					justifySelf: 'start',
					fontFamily: 'sans',
					fontSize: 'sm',
					color: 'text.muted',
					textDecoration: 'underline',
					textUnderlineOffset: '0.18em',
					textDecorationThickness: '1px',
					_hover: { color: 'text.default', textDecorationThickness: '2px' },
					_focusVisible: focusRing,
				})}
			>
				データと保持期間 / <span lang="en">Data and retention</span>
			</a>
		</footer>
	);
}

type HomeWork = Awaited<ReturnType<typeof listHomeWorks>>[number];

const workFrame = css({
	'& [data-work-frame]': {
		position: 'relative',
		_motionSafe: {
			_after: {
				content: '""',
				position: 'absolute',
				inset: '-50%',
				pointerEvents: 'none',
				backgroundImage:
					'linear-gradient(to bottom right, transparent 45%, rgba(255,255,255,0.28) 50%, transparent 53%)',
				opacity: 0,
			},
		},
	},
	'& [data-work-color]': {
		position: 'absolute',
		inset: '0',
		pointerEvents: 'none',
		// The outer mask clears toward the bottom right while the inner reveal finishes.
		clipPath: 'polygon(100% 100%, 100% 100%, 100% 100%)',
		_motionSafe: { transition: 'clip-path 320ms cubic-bezier(0.55, 0, 0.45, 1)' },
	},
	'& [data-work-color] img': {
		clipPath: 'polygon(0 0, 0 0, 0 0)',
		_motionSafe: { transition: 'clip-path 0s 320ms' },
	},
	_hover: {
		'& [data-work-color]': {
			clipPath: 'polygon(100% 100%, -100% 100%, 100% -100%)',
			_motionSafe: { transition: 'none' },
		},
		'& [data-work-color] img': {
			clipPath: 'polygon(0 0, 200% 0, 0 200%)',
			_motionSafe: { transition: 'clip-path 520ms cubic-bezier(0.55, 0, 0.45, 1)' },
		},
	},
	_motionSafe: {
		'& [data-work-frame]:not([data-btn-char])': {
			transition: 'translate 260ms cubic-bezier(0.22, 1.45, 0.36, 1)',
		},
		_hover: { '& [data-work-frame]:not([data-btn-char])': { translate: '0 -3px' } },
		_active: { '& [data-work-frame]': { translate: '0 0' } },
	},
});

function WorkCover({ work, thumbnail = false }: { work: HomeWork; thumbnail?: boolean }) {
	const [failed, setFailed] = useState(false);
	if (!work.cover || failed) return <span className={css(noteSansSm)}>{work.title}</span>;
	const image = {
		src: work.cover,
		loading: 'lazy',
		decoding: 'async',
		className: css({
			display: 'block',
			width: '100%',
			height: '100%',
			objectFit: thumbnail ? 'cover' : 'contain',
		}),
	} as const;
	return (
		<>
			<img
				{...image}
				alt=""
				aria-hidden="true"
				style={{ filter: 'grayscale(1)' }}
				onError={() => setFailed(true)}
			/>
			<span data-work-color="">
				<img {...image} alt="" aria-hidden="true" />
			</span>
		</>
	);
}

function WorkLink({ work, duplicate }: { work: HomeWork; duplicate: boolean }) {
	const reduced = usePrefersReducedMotion();
	return (
		<MediaLink
			pop={false}
			href={`/portfolio/${work.slug}`}
			aria-label={work.title}
			aria-hidden={duplicate || undefined}
			tabIndex={duplicate ? -1 : undefined}
			data-motion-state={reduced ? 'reduced' : 'animated'}
			className={cx(
				workFrame,
				controlMotionClass,
				css({
					display: 'grid',
					alignContent: 'start',
					minWidth: '0',
					scrollSnapAlign: 'center',
					gridTemplateColumns: 'minmax(0, 1fr)',
					// The sweep lives in the component region, not the
					// shared `workFrame` table: the reduced-motion gate
					// pairs animation declarations with the preference
					// read and the data-motion hook in one region.
					_hover: {
						_motionSafe: {
							'& [data-work-frame]::after': {
								animation: 'workColorSweep 520ms cubic-bezier(0.55, 0, 0.45, 1)',
							},
						},
					},
				}),
			)}
		>
			<span
				data-work-frame=""
				data-motion={HOME_WORK_SWEEP_MOTION}
				className={css({
					display: 'grid',
					placeItems: 'center',
					gridTemplateRows: 'minmax(0, 1fr)',
					gridTemplateColumns: 'minmax(0, 1fr)',
					overflow: 'hidden',
					aspectRatio: { base: '4 / 3', md: '16 / 9' },
					width: '100%',
					backgroundColor: 'bg.surface',
					borderRadius: 'md',
				})}
			>
				<WorkCover work={work} />
			</span>
		</MediaLink>
	);
}

function WorkCaption({ work }: { work: HomeWork }) {
	const reduced = usePrefersReducedMotion();
	const caption = useRef<HTMLDivElement>(null);
	const shown = useRef(work.slug);
	useEffect(() => {
		// The caption must NOT remount on work change: the subtree holds
		// tabbable links, and a remount drops keyboard focus held inside
		// it. Replay the heroDetail one-shot on the stable node instead —
		// the same visual, without the focus loss.
		if (shown.current === work.slug) return;
		shown.current = work.slug;
		const element = caption.current;
		if (!element || reduced) return;
		element.style.animation = 'none';
		void element.offsetHeight;
		element.style.animation = '';
	}, [work.slug, reduced]);
	return (
		<div
			ref={caption}
			data-work-caption=""
			data-motion={HOME_REVEAL_MOTION}
			data-motion-state={reduced ? 'reduced' : 'animated'}
			className={css({
				width: 'fit-content',
				maxWidth: 'min(800px, var(--slide), 100% - 2 * var(--gutter))',
				marginInline: 'auto',
				display: 'flex',
				alignItems: 'center',
				minHeight: '9',
				gap: { base: '2', md: '4' },
				whiteSpace: 'nowrap',
				_motionSafe: { animation: 'heroDetail 220ms ease-out backwards' },
			})}
		>
			<MediaLink
				href={`/portfolio/${work.slug}`}
				aria-label={work.title}
				title={work.title}
				className={css({
					minWidth: '0',
					flexShrink: work.links.length ? { base: '1', sm: '0' } : '0',
					maxWidth: work.links.length ? { base: '100%', sm: '42%', md: '40%' } : '65%',
					textOverflow: 'ellipsis',
					fontSize: 'md',
					fontWeight: '600',
					lineHeight: '1.6',
					overflow: 'hidden',
					_hover: { textDecoration: 'underline', textUnderlineOffset: '0.2em' },
				})}
			>
				<LinkLabel text={work.title} />
			</MediaLink>
			{work.description && (
				<p
					title={work.description}
					className={css(noteSansSm, {
						minWidth: '0',
						overflow: 'hidden',
						textOverflow: 'ellipsis',
						display: work.links.length ? { base: 'none', sm: 'block' } : 'block',
					})}
				>
					{work.description}
				</p>
			)}
			{work.links.length > 0 && (
				<ScrollRegion
					label={`${work.title} の関連リンク`}
					className={css({
						display: 'flex',
						gap: '1',
						maxWidth: 'max(116px, 48%)',
						scrollbarWidth: 'none',
						flexShrink: '0',
					})}
				>
					{work.links.map(({ href, label }) => {
						const icon = label === 'X' ? X_PATH : socialIcons[label.toLowerCase()];
						return (
							<MediaLink
								key={href}
								href={href}
								target="_blank"
								rel="noopener noreferrer"
								aria-label={label}
								title={label}
								className={css({
									display: 'inline-flex',
									alignItems: 'center',
									justifyContent: 'center',
									gap: '1',
									flexShrink: '0',
									minWidth: '9',
									height: '9',
									paddingInline: '2',
									borderRadius: 'md',
									fontSize: 'sm',
									fontWeight: '600',
									_hover: { backgroundColor: 'bg.subtle' },
									_focusVisible: { outlineOffset: '-2px' },
								})}
							>
								<span data-btn-icon="" className={css({ display: 'flex' })}>
									{icon ? (
										<BrandGlyph d={icon} size={16} />
									) : (
										<MaterialSymbol
											d={ARROW_FORWARD_PATH}
											size={16}
											className={css({ rotate: '-45deg' })}
										/>
									)}
								</span>
								{label !== 'X' && (
									<span
										className={css({ display: { base: 'none', lg: 'block' }, overflow: 'hidden' })}
									>
										<LinkLabel text={label} />
									</span>
								)}
							</MediaLink>
						);
					})}
				</ScrollRegion>
			)}
		</div>
	);
}

function slideStride(row: HTMLElement) {
	const first = row.firstElementChild;
	return first
		? first.getBoundingClientRect().width + Number.parseFloat(getComputedStyle(row).columnGap)
		: 0;
}

function scrollIndexOf(row: HTMLElement, buffer: number, count: number) {
	const stride = slideStride(row);
	if (!stride) return null;
	const position = Math.round(row.scrollLeft / stride) - buffer;
	return { position, index: (position + count) % count };
}

function WorkThumbnail({
	work,
	index,
	selected,
	onSelect,
}: {
	work: HomeWork;
	index: number;
	selected: boolean;
	onSelect: () => void;
}) {
	const hover = useControlHoverMotion(usePrefersReducedMotion(), { frameTravel: true });
	return (
		<button
			type="button"
			ref={hover.rootRef}
			onPointerEnter={hover.onPointerEnter}
			onPointerLeave={hover.onPointerLeave}
			data-motion={BUTTON_POP_MOTION}
			aria-label={work.title}
			aria-current={selected ? 'true' : undefined}
			onClick={onSelect}
			className={cx(
				workFrame,
				css({
					flex: 'none',
					width: 'var(--thumb)',
					aspectRatio: '4 / 3',
					scrollSnapAlign: 'center',
					border: 'none',
					padding: '0',
					borderRadius: 'sm',
					backgroundColor: 'transparent',
					cursor: 'pointer',
					opacity: 0.65,
					_focusVisible: focusRing,
					_hover: {
						opacity: 1,
						_motionSafe: {
							'& [data-work-frame]::after': {
								animation: 'workColorSweep 520ms cubic-bezier(0.55, 0, 0.45, 1)',
							},
						},
					},
					'&[aria-current]': { opacity: 1 },
					'&[aria-current] [data-work-frame]': {
						outline: '2px solid',
						outlineColor: 'text.default',
						outlineOffset: '2px',
					},
					_motionSafe: { animation: 'heroDetail 310ms ease-out backwards' },
				}),
			)}
			style={{ animationDelay: `${Math.min(index, 5) * 35}ms` }}
		>
			<span
				data-work-frame=""
				data-btn-char=""
				data-motion={HOME_WORK_SWEEP_MOTION}
				className={css({
					pointerEvents: 'none',
					display: 'block',
					width: '100%',
					height: '100%',
					overflow: 'hidden',
					borderRadius: 'sm',
					backgroundColor: 'bg.surface',
				})}
			>
				<WorkCover work={work} thumbnail />
			</span>
		</button>
	);
}

function WorkGallery({ works }: { works: readonly HomeWork[] }) {
	const track = useRef<HTMLDivElement>(null);
	const map = useRef<HTMLDivElement>(null);
	const [current, setCurrent] = useState(0);
	const reduced = usePrefersReducedMotion();
	const count = works.length;
	// One extra neighbour beyond each end keeps both edges filled during a wrap.
	const buffer = count > 1 ? 2 : 0;
	const slides = [...works.slice(count - buffer), ...works, ...works.slice(0, buffer)];
	useEffect(() => {
		const row = track.current;
		if (!row || count < 2) return;
		let timer: number;
		const sync = () => {
			const read = scrollIndexOf(row, buffer, count);
			if (!read) return;
			const { position, index } = read;
			// The caption swaps its content when `current` changes. While the
			// focus sits inside it, a swap can still remove the focused link
			// (each work's related-link set differs), so the caption holds
			// its work until the focus moves on.
			if (!document.activeElement?.closest('[data-work-caption]')) setCurrent(index);
			window.clearTimeout(timer);
			if (position !== index) {
				timer = window.setTimeout(() => {
					row.scrollLeft = (index + buffer) * slideStride(row);
				}, 140);
			}
		};
		row.scrollLeft = buffer * slideStride(row);
		row.addEventListener('scroll', sync);
		return () => {
			window.clearTimeout(timer);
			row.removeEventListener('scroll', sync);
		};
	}, [count, buffer]);
	useEffect(() => {
		const strip = map.current;
		const item = strip?.children[current];
		if (!strip || !(item instanceof HTMLElement)) return;
		const center = (behavior: ScrollBehavior) =>
			strip.scrollTo({
				left: item.offsetLeft + (item.offsetWidth - strip.clientWidth) / 2,
				behavior,
			});
		center(reduced ? 'instant' : 'smooth');
		const resize = () => center('instant');
		window.addEventListener('resize', resize);
		return () => window.removeEventListener('resize', resize);
	}, [current, reduced]);
	return (
		<section
			id="works"
			aria-labelledby="works-heading"
			data-motion={HOME_REVEAL_MOTION}
			onBlur={(event) => {
				// `sync` defers `setCurrent` while the focus sits inside the
				// caption. Once the focus leaves it, catch the caption up to
				// the scroll position that was held back — unless the focus
				// is moving to another spot inside the caption itself.
				const next = event.relatedTarget;
				if (next instanceof Element && next.closest('[data-work-caption]')) return;
				const row = track.current;
				if (!row) return;
				const read = scrollIndexOf(row, buffer, count);
				if (read) setCurrent(read.index);
			}}
			data-motion-state={reduced ? 'reduced' : 'animated'}
			className={css({
				'--slide': { base: '82%', md: 'min(68%, 1000px)' },
				display: 'grid',
				gridTemplateColumns: 'minmax(0, 1fr)',
				gap: { base: '3', md: '5' },
				_motionSafe: { animation: 'heroDetail 420ms ease-out 800ms backwards' },
			})}
		>
			<h2 id="works-heading" className={css({ srOnly: true })}>
				作品
			</h2>
			<ScrollRegion
				ref={map}
				label="作品を選択"
				className={css({
					'--thumb': { base: '52px', md: '72px' },
					'--slots': { base: '3', md: '5' },
					position: 'relative',
					display: 'flex',
					gap: '8px',
					width: 'max-content',
					// Leave a partial thumbnail at each edge when the selection is centered.
					maxWidth: 'min(100%, calc((var(--thumb) + 8px) * var(--slots) + var(--thumb) * 0.5))',
					marginInline: 'auto',
					paddingBlock: '8px',
					paddingInline: '4px',
					scrollSnapType: 'x mandatory',
					scrollbarWidth: 'none',
				})}
			>
				{works.map((work, index) => (
					<WorkThumbnail
						key={work.slug}
						work={work}
						index={index}
						selected={index === current}
						onSelect={() => {
							const row = track.current;
							if (!row) return;
							const adjacent = count > 2 && Math.abs(current - index) === count - 1;
							const target = adjacent ? (index === 0 ? count : -1) : index;
							row.scrollTo({
								left: (buffer + target) * slideStride(row),
								behavior: reduced ? 'instant' : 'smooth',
							});
						}}
					/>
				))}
			</ScrollRegion>
			<ScrollRegion
				ref={track}
				label="作品ギャラリー"
				className={css({
					display: 'grid',
					gridAutoFlow: 'column',
					gridAutoColumns: '100%',
					width: '100%',
					marginInline: 'auto',
					paddingInline: 'calc((100% - var(--slide)) / 2)',
					gap: { base: '3', md: '5' },
					scrollSnapType: 'x mandatory',
					scrollbarWidth: 'none',
					paddingBlock: '1',
					_motionSafe: { animation: 'heroDetail 380ms ease-out 180ms backwards' },
				})}
			>
				{slides.map((work, index) => {
					const duplicate = index < buffer || index >= count + buffer;
					const side = index < buffer ? 'before' : duplicate ? 'after' : 'work';
					return <WorkLink key={`${side}-${work.slug}`} work={work} duplicate={duplicate} />;
				})}
			</ScrollRegion>
			{works[current] && <WorkCaption work={works[current]} />}
		</section>
	);
}

function HomeRoute() {
	const data = Route.useLoaderData();
	const [introComplete, setIntroComplete] = useState(false);
	const { works } = data;
	return (
		// Issue #767 — the fixed companion occupies the bottom-right
		// corner; the page reserves that corridor so its text never
		// scrolls underneath. See `src/editorial/mascot/behavior/safe-area.ts`.
		<div className={petSafeAreaStyle}>
			<SkipLink />
			<main
				id="main"
				className={css({
					display: 'grid',
					gridTemplateColumns: '1fr minmax(0, min(800px, 100% - var(--gutter) * 2)) 1fr',
					'--gutter': { base: '16px', md: '24px', lg: '32px' },
					'& > *': { gridColumn: '2', minWidth: '0' },
					'& > #works, & > header': { gridColumn: '1 / -1' },
					rowGap: { base: '6', md: '8' },
					paddingBlockEnd: { base: '6', md: '10' },
					color: 'text.default',
				})}
			>
				<HomeHero
					onComplete={setIntroComplete}
					background={works.flatMap((work) => (work.cover ? [work.cover] : []))}
				/>
				{works.length > 0 && <WorkGallery works={works} />}
				<section
					id="github"
					aria-labelledby="github-heading"
					className={css({ display: 'grid', gap: '3' })}
				>
					<h2 id="github-heading" className={css({ srOnly: true })}>
						GitHub
					</h2>
					{PROFILE_CARDS.map((card) =>
						introComplete ? (
							<ProfileBand key={card.id} {...card} />
						) : (
							<div
								key={card.id}
								aria-hidden="true"
								className={css({
									aspectRatio: { base: 'var(--mobile-ratio)', md: 'var(--desktop-ratio)' },
								})}
								style={
									{
										'--mobile-ratio': `400 / ${card.mobileHeight}`,
										'--desktop-ratio': `800 / ${card.height}`,
									} as React.CSSProperties
								}
							/>
						),
					)}
				</section>
				<ReactionsWidget data={data.reactions} />
				<HomeFooter />
			</main>
			<PetCompanion />
		</div>
	);
}

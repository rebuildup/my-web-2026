import { Await, Link, createFileRoute } from '@tanstack/react-router';
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { css, cx } from '../../styled-system/css';
import { ABOUT_DATA } from '../about/profile/data.ts';
import { ABOUT_LINKS } from '../about/profile/links.ts';
import { ScrollRegion } from '../editorial/blocks/table.tsx';
import { PetCompanion } from '../editorial/mascot';
import { AnalyticsConsentEntry } from '../editorial/measurement/AnalyticsConsent.tsx';
import { PUBLIC_NAV_ITEMS } from '../editorial/menu/PublicNav.tsx';
import { ROUTE_LABELS } from '../editorial/menu/route-labels.ts';
import { SkipLink } from '../editorial/primitives/blocks/SkipLink.tsx';
import { Button } from '../editorial/primitives/controls/Button.tsx';
import { ControlLink } from '../editorial/primitives/controls/ControlLink.tsx';
import { useControlHoverMotion } from '../editorial/primitives/controls/control-hover.ts';
import {
	PAGE_MEASURE_GRID,
	gridFlowGap3,
	rowWrapGap2,
	singleTrackFlow,
	spaceRamp4to6,
} from '../editorial/primitives/layout/Flow.tsx';
import { AccountMark } from '../editorial/primitives/media/AccountMark.tsx';
import { BrandGlyph, X_PATH } from '../editorial/primitives/media/BrandGlyph.tsx';
import { MaterialSymbol } from '../editorial/primitives/media/Symbol.tsx';
import { EXTENSION_PATH, MAIL_PATH } from '../editorial/primitives/media/materialSymbolNavPaths.ts';
import { ARROW_FORWARD_PATH } from '../editorial/primitives/media/materialSymbolPaths.ts';
import {
	bodySansMd,
	controlMotionClass,
	focusRing,
	noteSansSm,
	sizeTitle,
} from '../editorial/primitives/type/shared-styles.ts';
import { CounterTile } from '../home/access/tiles.tsx';
import { ProfileIcon } from '../home/profile-icon.tsx';
import {
	HOME_REACTIONS_TARGET,
	getDiscordPresence,
	getHomeCounter,
	loadPageReactions,
	recordHomeHit,
	unavailableCounter,
} from '../home/public';
import { PageReactions } from '../home/reactions/widget.tsx';
import { socialIcons } from '../home/social-icons.ts';
import { isPublishedPage } from '../i18n/router/publication.ts';
import { listHomeWorks } from '../portfolio/public';

// A blocked optional request must not replace the profile with a 503.
async function optionalHomeData<T>(read: (signal: AbortSignal) => Promise<T>): Promise<T | null> {
	const controller = new AbortController();
	let timer: ReturnType<typeof setTimeout> | undefined;
	const expired = new Promise<null>((resolve) => {
		timer = setTimeout(() => {
			controller.abort();
			resolve(null);
		}, 4000);
	});
	try {
		return await Promise.race([read(controller.signal), expired]);
	} catch {
		return null;
	} finally {
		clearTimeout(timer);
	}
}

export const Route = createFileRoute('/')({
	loader: async () => {
		// ADR-0012: never retry a hit; the server can have counted it.
		const counter = optionalHomeData(async (signal) => {
			await recordHomeHit({ data: {}, signal }).catch(() => null);
			signal.throwIfAborted();
			return getHomeCounter({ data: {}, signal });
		});
		const discordPresence = optionalHomeData((signal) => getDiscordPresence({ signal }));
		const reactions = loadPageReactions(HOME_REACTIONS_TARGET);
		const works = await optionalHomeData((signal) => listHomeWorks({ signal }));
		return { works: works ?? [], discordPresence, counter, reactions };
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

const github = ABOUT_LINKS.find((link) => link.id === 'github');
const githubLabel = github && `${ABOUT_DATA.identity.handle} の GitHub（@${github.description}）`;
const PROFILE_CARDS = [
	{
		id: 'identity',
		alt: `${ABOUT_DATA.identity.handle} のプロフィールと Discord の状態`,
		height: 132,
		mobileHeight: 168,
	},
	{
		id: 'vitals',
		alt: 'GitHub の活動日数、貢献数とスター数',
		height: 192,
		mobileHeight: 328,
	},
	{
		id: 'top-languages',
		alt: 'リポジトリの容量に占めるプログラミング言語の割合',
		height: 156,
		mobileHeight: 232,
	},
	{
		id: 'activity-map',
		alt: '最近の GitHub の活動とリポジトリ別の記録',
		height: 456,
		mobileHeight: 440,
	},
	{ id: 'stack', alt: '使用している技術', height: 180, mobileHeight: 216 },
] as const;

type ProfileCard = (typeof PROFILE_CARDS)[number];

function ProfileBands() {
	const [missing, setMissing] = useState<ReadonlySet<ProfileCard['id']>>(() => new Set());
	const reportFailure = (id: ProfileCard['id']) =>
		setMissing((previous) => (previous.has(id) ? previous : new Set([...previous, id])));
	return (
		<>
			{missing.size > 0 && (
				<output className={css({ overflowWrap: 'anywhere' })}>
					{missing.size === PROFILE_CARDS.length
						? '画像を表示できませんでした。'
						: '一部の画像を表示できませんでした。'}
					活動の詳細は GitHub で確認できます。
					{missing.has('identity') && github && (
						<a
							href={github.url}
							className={css({
								display: 'inline-flex',
								alignItems: 'center',
								minHeight: '11',
								maxWidth: '100%',
								minWidth: '0',
								overflowWrap: 'anywhere',
								textDecoration: 'underline',
								textUnderlineOffset: '0.2em',
							})}
						>
							{githubLabel}
						</a>
					)}
				</output>
			)}
			{PROFILE_CARDS.filter((card) => !missing.has(card.id)).map((card) => (
				<ProfileBand key={card.id} {...card} onFailure={reportFailure} />
			))}
		</>
	);
}

function ProfileBand({
	id,
	alt,
	height,
	mobileHeight,
	onFailure,
}: ProfileCard & { onFailure: (id: ProfileCard['id']) => void }) {
	const src = `${PROFILE_BASE}/${id}`;
	const surface = ['vitals', 'top-languages', 'activity-map'].includes(id) ? '&surface=home' : '';
	const picture = (
		<picture>
			<source
				media="(max-width: 767px) and (prefers-color-scheme: dark)"
				srcSet={`${src}?theme=dark&layout=mobile${surface}`}
				width={400}
				height={mobileHeight}
			/>
			<source
				media="(max-width: 767px)"
				srcSet={`${src}?theme=light&layout=mobile${surface}`}
				width={400}
				height={mobileHeight}
			/>
			<source media="(prefers-color-scheme: dark)" srcSet={`${src}?theme=dark${surface}`} />
			<img
				ref={(image) => {
					// A failed server-rendered request may precede hydration.
					if (image?.complete && !image.naturalWidth) onFailure(id);
				}}
				onError={() => onFailure(id)}
				src={`${src}?theme=light${surface}`}
				alt={alt}
				width={800}
				height={height}
				loading={id === 'identity' ? 'eager' : 'lazy'}
				decoding="async"
				className={css({ display: 'block', width: '100%', height: 'auto' })}
			/>
		</picture>
	);
	return id === 'identity' && github ? (
		<a
			href={github.url}
			target="_blank"
			rel="noopener noreferrer"
			aria-label={githubLabel}
			className={css({ display: 'block', _focusVisible: focusRing })}
		>
			{picture}
		</a>
	) : (
		picture
	);
}

// The two X accounts are distinct destinations, so Home links them
// directly — the hero carries three, the footer all five (#1813).
const socialLinks = ['x-tech', 'x-design', 'github', 'youtube', 'booth'].flatMap((id) =>
	ABOUT_LINKS.filter((link) => link.external && link.id === id),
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
const footerPages = ['/portfolio', '/tools', '/contact', '/about', '/links', '/privacy'].filter(
	isPublishedPage,
);

const heroPhrases = [
	{ text: '時間を', start: 150 },
	{ text: '溶かしています', start: 255 },
	{ text: '🫠', start: 455 },
];
const heroTitle = heroPhrases.map(({ text }) => text).join('');
const heroGlyphs = heroPhrases.flatMap(({ text, start }) =>
	Array.from(text, (glyph, index) => ({ glyph, delay: start + index * 22 })),
);

function LinkLabel({ text, stagger = false }: { text: string; stagger?: boolean }) {
	return Array.from(text, (char, index) => (
		<span
			key={`${index}-${char}`}
			data-btn-char=""
			style={stagger ? { animationDelay: `var(--profile-delay, ${55 + index * 22}ms)` } : undefined}
			className={css({ display: 'inline-block', whiteSpace: 'pre' })}
		>
			{char}
		</span>
	));
}

function HeroFlow({ covers }: { covers: readonly string[] }) {
	const flow = useRef<HTMLDivElement>(null);
	// The drift table lives inside the component so the animation
	// declarations stay in the same region that applies them.
	const drift = [
		css({ animation: 'heroFlow 34s linear infinite' }),
		css({ animation: 'heroFlow 45s linear infinite' }),
		css({ animation: 'heroFlow 56s linear infinite' }),
	];
	useEffect(() => {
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
	}, []);
	if (!covers.length) return null;
	const columns = ['first', 'second', 'third'].map((key, slot) => ({
		key,
		covers: Array.from(
			{ length: Math.max(9, covers.length) },
			(_, i) => covers[(i + slot) % covers.length],
		),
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
				opacity: '0.09',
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
					className={cx(
						css({
							display: index === 2 ? { base: 'none', md: 'flex' } : 'flex',
							flexDirection: 'column',
							alignSelf: 'flex-start',
							width: { base: '42vw', md: 'min(22vw, 280px)' },
							flexShrink: '0',
						}),
						drift[index],
					)}
				>
					{['first', 'second'].map((copy) => (
						<div
							key={copy}
							className={css({
								display: 'flex',
								flexDirection: 'column',
								gap: '4',
								paddingBlockEnd: '4',
							})}
						>
							{Array.from(column.covers, (src, i) => ({ src, key: `${src}-${i}` })).map(
								({ src, key }) => (
									<span
										key={key}
										style={{ backgroundImage: `url(${JSON.stringify(src)})` }}
										className={css({
											display: 'block',
											width: '100%',
											aspectRatio: '3 / 2',
											backgroundPosition: 'center',
											backgroundSize: 'cover',
											borderRadius: 'md',
											filter: 'grayscale(1) brightness(0.62)',
										})}
									/>
								),
							)}
						</div>
					))}
				</div>
			))}
		</div>
	);
}

function SocialIconLink({ link }: { link: (typeof socialLinks)[number] }) {
	const purpose = link.id === 'x-tech' ? 'development' : link.id === 'x-design' ? 'video' : null;
	const label = `${link.title} ${link.description}`;
	return (
		<ControlLink
			href={link.url}
			target={link.external ? '_blank' : undefined}
			rel={link.external ? 'noopener noreferrer' : undefined}
			aria-label={label}
			title={label}
			className={css({
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				width: '40px',
				minWidth: '40px',
				height: '40px',
				gap: '1',
				paddingInline: '0',
				borderRadius: 'md',
				overflow: 'hidden',
				fontSize: 'sm',
				fontWeight: '600',
				flexShrink: '0',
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
				{purpose ? (
					<AccountMark purpose={purpose} />
				) : (
					<BrandGlyph d={socialIcons[link.id]} size={20} />
				)}
			</span>
		</ControlLink>
	);
}

function HomeHero({ background }: { background?: readonly string[] }) {
	const { discordPresence } = Route.useLoaderData();
	const hover = useControlHoverMotion({ displayType: true });
	const { handle, firstName, lastName } = ABOUT_DATA.identity;
	const fullName = [firstName, lastName].filter(Boolean).join(' ');
	return (
		<header
			className={css({
				position: 'relative',
				display: 'grid',
				minHeight:
					'calc(100svh - var(--analytics-consent-offset, 0px) - clamp(6.5rem, 13svh, 8rem))',
				paddingBlock: { base: '6', md: '10' },
				fontFamily: 'sans',
			})}
		>
			{background?.length ? <HeroFlow covers={background} /> : null}
			<div
				className={css({
					position: 'relative',
					display: 'grid',
					alignSelf: 'center',
					alignItems: 'center',
					gridTemplateColumns: { base: 'minmax(0, 1fr)', md: 'minmax(0, auto) minmax(0, 1fr)' },
					columnGap: '3',
					rowGap: '4',
					// The header spans the full grid row so `HeroFlow`'s
					// `insetInline: 0` layer bleeds to the viewport edges;
					// the hero CONTENT re-applies the 800px column measure
					// (`--gutter` inherits from the root) so text alignment
					// stays identical to the other sections.
					width: '{sizes.measure-fluid}',
					marginInline: 'auto',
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
				})}
			>
				<ControlLink
					href="/about"
					aria-label={`${handle} ${fullName} 自己紹介`}
					className={css({
						display: 'flex',
						alignItems: 'center',
						marginInlineStart: { base: '70px', md: '78px' },
						maxWidth: { base: 'calc(100% - 70px)', md: 'calc(100% - 78px)' },
						minWidth: '0',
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
						{/* Keep the boundary explicit. A null Await fallback lets
						    this request suspend the entire server-rendered route. */}
						<Suspense fallback={null}>
							<Await promise={discordPresence}>
								{(presence) =>
									presence?.statusLabel === 'Online' ? (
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
									) : null
								}
							</Await>
						</Suspense>
					</span>
					<span
						className={css({
							display: 'flex',
							flexWrap: 'wrap',
							alignItems: 'center',
							columnGap: '3',
							minWidth: '0',
							overflowWrap: 'anywhere',
							'& > *': { minWidth: '0', maxWidth: '100%', lineHeight: '1.5', overflow: 'clip' },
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
				</ControlLink>
				<div
					className={css({
						position: 'relative',
						gridColumn: '1 / -1',
						gridRow: '2',
						paddingInlineStart: spaceRamp4to6,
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
					{socialLinks
						.filter((link) => ['x-tech', 'x-design', 'github'].includes(link.id))
						.map((link) =>
							link.id !== 'github' ? (
								<SocialIconLink key={link.id} link={link} />
							) : (
								<Button
									key={link.id}
									as="a"
									href={link.url}
									target="_blank"
									rel="noopener noreferrer"
									variant="ghost"
									size="sm"
									aria-label={`${link.title} ${link.description}`}
									className={css({
										height: '40px',
										'& [data-btn-icon]': { width: '20px', height: '20px' },
									})}
									icon={<BrandGlyph d={socialIcons.github} size={20} />}
								>
									{link.description}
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
					<div data-hero-links="work" className={css(rowWrapGap2)}>
						{[
							['/portfolio', '作品を見る'],
							['/tools', 'Webツールを使う'],
						]
							.filter(([href]) => isPublishedPage(href))
							.map(([href, label]) => (
								<Button
									key={href}
									as={Link}
									to={href}
									variant="secondary"
									frame="subtle"
									size="sm"
									icon={<MaterialSymbol d={pageIcons[href]} size={14} />}
								>
									{label}
								</Button>
							))}
					</div>
					<div data-hero-links="more" className={css(rowWrapGap2)}>
						{(
							[
								['/links', 'リンク集', ARROW_FORWARD_PATH],
								['/contact', 'お問い合わせ', MAIL_PATH],
							] as const
						)
							.filter(([href]) => isPublishedPage(href))
							.map(([href, label, path]) => (
								<Button
									key={href}
									as={Link}
									to={href}
									variant="ghost"
									size="sm"
									icon={<MaterialSymbol d={path} size={14} />}
								>
									{label}
								</Button>
							))}
					</div>
				</nav>
			</div>
		</header>
	);
}

function HomeFooter() {
	const { counter } = Route.useLoaderData();
	const linkLabel = (href: string) =>
		href === '/privacy'
			? 'プライバシー'
			: (PUBLIC_NAV_ITEMS.find((item) => item.to === href)?.labelJa ?? ROUTE_LABELS[href].label);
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
	const linkGroups = [footerPages.slice(0, 3), footerPages.slice(3)];
	const linkColumnClass = css({
		display: { base: 'contents', md: 'grid' },
		gap: '1',
		alignContent: 'start',
		justifyItems: 'start',
	});
	const footerIdentityClass = css({
		display: 'grid',
		gridTemplateColumns: 'auto minmax(0, 1fr)',
		alignItems: 'center',
		gap: '3',
		maxWidth: '100%',
	});
	return (
		<footer
			className={css({
				display: 'grid',
				gridTemplateColumns: {
					base: 'repeat(2, minmax(0, 1fr))',
					md: 'minmax(0, 1fr) max-content max-content',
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
				<div className={footerIdentityClass}>
					<span
						data-footer-avatar=""
						aria-hidden="true"
						className={css({
							display: 'flex',
							borderRadius: 'full',
							'& svg': {
								width: { base: '48px', md: '64px' },
								height: { base: '48px', md: '64px' },
							},
						})}
					>
						<ProfileIcon />
					</span>
					<div
						className={css({
							display: 'flex',
							flexDirection: 'column',
							alignItems: 'flex-start',
							minWidth: '0',
							maxWidth: '100%',
							gap: '1',
						})}
					>
						<ControlLink
							href="/"
							aria-label={ABOUT_DATA.identity.handle}
							className={css({
								fontWeight: '700',
								fontSize: 'lg',
								borderRadius: 'md',
								_hover: { textDecoration: 'underline', textUnderlineOffset: '0.2em' },
							})}
						>
							<span
								className={css({
									display: 'inline-block',
									overflow: 'clip',
									verticalAlign: 'bottom',
									maxWidth: '100%',
									overflowWrap: 'anywhere',
								})}
							>
								<LinkLabel text={ABOUT_DATA.identity.handle} />
							</span>
						</ControlLink>
						<nav
							aria-label="SNS・ショップ"
							className={css({ display: 'flex', alignItems: 'center', flexWrap: 'wrap' })}
						>
							{socialLinks.map((link) => (
								<SocialIconLink key={link.id} link={link} />
							))}
						</nav>
					</div>
				</div>
				<div className={css({ marginBlockStart: 'auto' })}>
					<Suspense fallback={<CounterTile compact data={unavailableCounter()} />}>
						<Await promise={counter}>
							{(value) => <CounterTile compact data={value ?? unavailableCounter()} />}
						</Await>
					</Suspense>
				</div>
				{/* Consent settings entry (Issue #495 / PR #1821 review):
				    Home has no shared nav, so the footer's auxiliary column
				    carries the same quiet reopen control the nav hosts on
				    every other public page. */}
				<AnalyticsConsentEntry className={css({ marginBlockStart: '2' })} />
			</div>
			<nav aria-label="サイト内ページ" className={css({ display: 'contents' })}>
				{linkGroups.map((group) => (
					<div key={group[0]} className={linkColumnClass}>
						{group.map((href) => pageButton(href, linkLabel(href)))}
					</div>
				))}
			</nav>
		</footer>
	);
}

type HomeWork = Awaited<ReturnType<typeof listHomeWorks>>[number];

const workFrame = css({
	'& [data-work-frame]': {
		position: 'relative',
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
	'& [data-work-color]': {
		position: 'absolute',
		inset: '0',
		pointerEvents: 'none',
		// The outer mask clears toward the bottom right while the inner reveal finishes.
		clipPath: 'polygon(100% 100%, 100% 100%, 100% 100%)',
		transition: 'clip-path {durations.mask} {easings.sweep}',
	},
	'& [data-work-color] img': {
		clipPath: 'polygon(0 0, 0 0, 0 0)',
		transition: 'clip-path 0s 320ms',
	},
	_hover: {
		'& [data-work-color]': {
			clipPath: 'polygon(100% 100%, -100% 100%, 100% -100%)',
			transition: 'none',
		},
		'& [data-work-color] img': {
			clipPath: 'polygon(0 0, 200% 0, 0 200%)',
			transition: 'clip-path {durations.sweep} {easings.sweep}',
		},
		'& [data-work-frame]:not([data-btn-char])': { translate: '0 -3px' },
	},
	'& [data-work-frame]:not([data-btn-char])': {
		transition: 'translate {durations.spring} {easings.spring}',
	},
	_active: { '& [data-work-frame]': { translate: '0 0' } },
});

function WorkCover({
	work,
	thumbnailIndex,
	slideIndex,
}: { work: HomeWork; thumbnailIndex?: number; slideIndex?: number }) {
	const thumbnail = thumbnailIndex !== undefined;
	const [failed, setFailed] = useState<string | null>(null);
	const [loaded, setLoaded] = useState<string | null>(null);
	if (!work.cover || failed === work.cover)
		return (
			<span
				data-cover-title=""
				className={css(noteSansSm, { overflowWrap: 'anywhere', textWrap: 'pretty' })}
			>
				{work.title}
			</span>
		);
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
	// The pending mark is the work's rail number, never the title: the
	// caption below already names the work, and repeating it inside the
	// frame printed the same name twice — both copies splitting
	// mid-word at 320px / 200% text (supervisor review, PR #1821). The
	// number matches the thumbnail rail's pending labels, so the stage
	// and the rail still correspond while the image is in flight.
	const pendingLabel =
		thumbnailIndex !== undefined
			? String(thumbnailIndex + 1)
			: slideIndex !== undefined
				? String(slideIndex + 1)
				: work.title;
	return (
		<>
			{loaded !== work.cover ? (
				<span
					data-cover-pending=""
					aria-hidden="true"
					className={css(noteSansSm, {
						position: 'absolute',
						inset: '0',
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						padding: thumbnail ? '0' : '3',
						overflowWrap: 'anywhere',
						textWrap: 'pretty',
					})}
				>
					{pendingLabel}
				</span>
			) : null}
			<img
				{...image}
				alt={work.title}
				ref={(element) => {
					if (element?.complete && element.naturalWidth) setLoaded(work.cover);
					else if (element?.complete) setFailed(work.cover);
				}}
				style={{ filter: 'grayscale(1)' }}
				onLoad={() => setLoaded(work.cover)}
				onError={() => setFailed(work.cover)}
			/>
			<span data-work-color="">
				<img {...image} alt="" aria-hidden="true" />
			</span>
		</>
	);
}

function WorkLink({
	work,
	duplicate,
	selected,
	slideIndex,
}: { work: HomeWork; duplicate: boolean; selected: boolean; slideIndex: number }) {
	return (
		<ControlLink
			pop={false}
			href={`/portfolio/${work.slug}`}
			aria-label={work.title}
			aria-hidden={duplicate || undefined}
			data-current-work={selected || undefined}
			tabIndex={duplicate ? -1 : undefined}
			className={cx(
				workFrame,
				controlMotionClass,
				css({
					display: 'grid',
					alignContent: 'start',
					minWidth: '0',
					scrollSnapAlign: 'center',
					gridTemplateColumns: 'minmax(0, 1fr)',
					_hover: {
						'& [data-work-frame]::after': {
							animation: 'workColorSweep {durations.sweep} {easings.sweep}',
						},
					},
				}),
			)}
		>
			<span
				data-work-frame=""
				className={css({
					display: 'grid',
					placeItems: 'center',
					gridTemplateRows: 'minmax(0, 1fr)',
					gridTemplateColumns: 'minmax(0, 1fr)',
					overflow: 'hidden',
					aspectRatio: { base: '4 / 3', md: '16 / 9' },
					'@media (scripting: none)': {
						aspectRatio: 'auto',
						'& > img': { height: 'auto' },
						'& [data-work-color]': { display: 'none' },
						'& [data-cover-pending]': { display: 'none' },
					},
					width: '100%',
					backgroundColor: 'bg.surface',
					borderRadius: 'md',
				})}
			>
				<WorkCover work={work} slideIndex={slideIndex} />
			</span>
		</ControlLink>
	);
}

function WorkCaption({ work }: { work: HomeWork }) {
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
		if (!element) return;
		element.style.animation = 'none';
		void element.offsetHeight;
		element.style.animation = '';
	}, [work.slug]);
	return (
		<div
			ref={caption}
			data-work-caption=""
			className={css({
				width: 'fit-content',
				maxWidth: 'min({sizes.measure}, var(--slide), 100% - 2 * var(--gutter))',
				marginInline: 'auto',
				display: 'flex',
				alignItems: 'center',
				minHeight: '9',
				gap: { base: '2', md: '4' },
				flexWrap: 'wrap',
				justifyContent: 'center',
				rowGap: '1',
				animation: 'heroDetail 220ms ease-out backwards',
			})}
		>
			<ControlLink
				href={`/portfolio/${work.slug}`}
				aria-label={work.title}
				title={work.title}
				className={css({
					minWidth: '0',
					maxWidth: '100%',
					overflowWrap: 'anywhere',
					textWrap: 'balance',
					fontSize: 'md',
					fontWeight: '600',
					lineHeight: '1.6',
					_hover: { textDecoration: 'underline', textUnderlineOffset: '0.2em' },
				})}
			>
				<span className={css({ display: 'block', overflow: 'clip', maxWidth: '100%' })}>
					<LinkLabel text={work.title} />
				</span>
			</ControlLink>
			{work.description && (
				<p
					title={work.description}
					className={css(noteSansSm, {
						minWidth: '0',
						overflowWrap: 'anywhere',
						display: work.links.length ? { base: 'none', sm: 'block' } : 'block',
					})}
				>
					{work.description}
				</p>
			)}
			{work.links.length > 0 && (
				// Not a ScrollRegion: `flexWrap` means this row can never
				// overflow, so it is a named landmark, not a scroll box —
				// a tabindex here would add a Tab stop whose sequential
				// focus wraps back onto the region (SC 2.4.3 flake).
				// biome-ignore lint/a11y/useSemanticElements: `<section>` would be the semantic element, but the keyboard-walk contract admits only interactive tags on a Tab stop — `role="region"` keeps the landmark on an allowed tag.
				<div
					role="region"
					aria-label={`${work.title} の関連リンク`}
					className={css({
						display: 'flex',
						gap: '1',
						maxWidth: '100%',
						flexWrap: 'wrap',
						justifyContent: 'center',
						flexShrink: '0',
					})}
				>
					{work.links.map(({ href, label, showLabelOnMobile }) => {
						const icon = label === 'X' ? X_PATH : socialIcons[label.toLowerCase()];
						return (
							<ControlLink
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
									minHeight: '9',
									maxWidth: '100%',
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
										className={css({
											display: showLabelOnMobile ? 'block' : { base: 'none', lg: 'block' },
											minWidth: '0',
											overflow: 'hidden',
											whiteSpace: 'normal',
											textWrap: 'balance',
										})}
									>
										<LinkLabel text={label} />
									</span>
								)}
							</ControlLink>
						);
					})}
				</div>
			)}
		</div>
	);
}

function slideLeft(row: HTMLElement, slot: number) {
	const slide = row.children[slot];
	if (!slide) return 0;
	const box = slide.getBoundingClientRect();
	return (
		row.scrollLeft +
		box.left +
		box.width / 2 -
		row.getBoundingClientRect().left -
		row.clientWidth / 2
	);
}

function scrollIndexOf(row: HTMLElement, buffer: number, count: number) {
	const slot = Array.from(row.children).reduce(
		(best, _, i) =>
			Math.abs(slideLeft(row, i) - row.scrollLeft) < Math.abs(slideLeft(row, best) - row.scrollLeft)
				? i
				: best,
		0,
	);
	const position = slot - buffer;
	return { position, index: ((position % count) + count) % count };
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
	const hover = useControlHoverMotion({ frameTravel: true });
	return (
		<button
			type="button"
			ref={hover.rootRef}
			onPointerEnter={hover.onPointerEnter}
			onPointerLeave={hover.onPointerLeave}
			aria-label={work.title}
			title={work.title}
			aria-current={selected ? 'true' : undefined}
			onClick={onSelect}
			className={cx(
				workFrame,
				css({
					flex: 'none',
					width: 'var(--thumb)',
					aspectRatio: '4 / 3',
					'&:has([data-cover-title])': {
						opacity: 1,
						width: 'max-content',
						maxWidth: '100%',
						aspectRatio: 'auto',
						minHeight: 'calc(var(--thumb) * 0.75)',
					},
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
						'& [data-work-frame]::after': {
							animation: 'workColorSweep {durations.sweep} {easings.sweep}',
						},
					},
					'&[aria-current]': { opacity: 1 },
					'&[aria-current] [data-work-frame]': {
						outline: '2px solid',
						outlineColor: 'text.default',
						outlineOffset: '2px',
					},
					animation: 'heroDetail 310ms ease-out backwards',
				}),
			)}
			style={{ animationDelay: `${Math.min(index, 5) * 35}ms` }}
		>
			<span
				data-work-frame=""
				data-btn-char=""
				className={css({
					pointerEvents: 'none',
					display: 'block',
					'&:has([data-cover-title])': {
						display: 'grid',
						placeItems: 'center',
						paddingInline: '2',
					},
					width: '100%',
					height: '100%',
					overflow: 'hidden',
					borderRadius: 'sm',
					backgroundColor: 'bg.surface',
				})}
			>
				<WorkCover work={work} thumbnailIndex={index} />
			</span>
		</button>
	);
}

function WorkGallery({ works }: { works: readonly HomeWork[] }) {
	const track = useRef<HTMLDivElement>(null);
	const map = useRef<HTMLDivElement>(null);
	const wrapTimer = useRef<number>(undefined);
	const [current, setCurrent] = useState(0);
	const count = works.length;
	// One extra neighbour beyond each end keeps both edges filled during a wrap.
	// Until scroll synchronisation is available, show exactly the work
	// described by the caption and ordinary links to the other works.
	const [interactive, setInteractive] = useState(false);
	useEffect(() => {
		const strip = map.current;
		const enable = () => {
			if (!strip?.contains(document.activeElement)) setInteractive(true);
		};
		enable();
		const leave = (event: FocusEvent) => {
			if (!(event.relatedTarget instanceof Node && strip?.contains(event.relatedTarget)))
				setInteractive(true);
		};
		strip?.addEventListener('focusout', leave);
		return () => strip?.removeEventListener('focusout', leave);
	}, []);
	const buffer = interactive && count > 1 ? 2 : 0;
	const slides = interactive
		? [...works.slice(count - buffer), ...works, ...works.slice(0, buffer)]
		: works.slice(0, 1);
	useLayoutEffect(() => {
		const row = track.current;
		const strip = map.current;
		if (!row || !strip || count < 2 || !buffer) return;
		let width = row.clientWidth;
		let shownIndex = 0;
		const sync = () => {
			if (row.clientWidth !== width) return;
			window.clearTimeout(wrapTimer.current);
			const { position, index } = scrollIndexOf(row, buffer, count);
			// A related site can disappear on the next slide. Move focus to
			// the stable title link before swapping the destinations, without
			// pulling the deck back to the old item or scrolling the page.
			const caption = document.activeElement?.closest('[data-work-caption]');
			if (caption && row.parentElement?.contains(caption) && index !== shownIndex) {
				caption.querySelector<HTMLAnchorElement>('a')?.focus({ preventScroll: true });
			}
			shownIndex = index;
			setCurrent(index);
			if (position !== index) {
				wrapTimer.current = window.setTimeout(() => {
					row.scrollTo({ left: slideLeft(row, buffer + index), behavior: 'instant' });
				}, 140);
			}
		};
		const centerSlide = (slot: number) => {
			width = row.clientWidth;
			row.scrollTo({ left: slideLeft(row, slot), behavior: 'instant' });
			sync();
		};
		// Tab can reach the caption before the next scroll event. Select the
		// focused slide now, even when the browser only reveals part of it.
		const focusSlide = (event: FocusEvent) => {
			const link = event.target;
			if (
				!(link instanceof HTMLAnchorElement) ||
				link.parentElement !== row ||
				link.tabIndex < 0 ||
				!link.matches(':focus-visible')
			)
				return;
			centerSlide(Array.from(row.children).indexOf(link));
		};
		const moveSelection = (event: KeyboardEvent) => {
			const step = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
			if (!step || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
			const target = event.target;
			const fromThumb = target instanceof HTMLButtonElement && target.parentElement === strip;
			if (event.currentTarget === strip && !fromThumb) return;
			event.preventDefault();
			const from = fromThumb ? Array.from(strip.children).indexOf(target) : shownIndex;
			const index = (from + step + count) % count;
			centerSlide(buffer + index);
			const selected = fromThumb
				? strip.children[index]
				: target instanceof HTMLAnchorElement
					? row.children[buffer + index]
					: null;
			if (selected instanceof HTMLElement) selected.focus({ preventScroll: true });
		};
		const resize = new ResizeObserver(() => {
			if (row.clientWidth !== width) centerSlide(buffer + shownIndex);
		});
		centerSlide(buffer);
		resize.observe(row);
		row.addEventListener('scroll', sync);
		row.addEventListener('focusin', focusSlide);
		row.addEventListener('keydown', moveSelection);
		strip.addEventListener('keydown', moveSelection);
		return () => {
			window.clearTimeout(wrapTimer.current);
			resize.disconnect();
			row.removeEventListener('scroll', sync);
			row.removeEventListener('focusin', focusSlide);
			row.removeEventListener('keydown', moveSelection);
			strip.removeEventListener('keydown', moveSelection);
		};
	}, [count, buffer]);
	useEffect(() => {
		if (!interactive) return;
		const strip = map.current;
		const item = strip?.children[current];
		if (!strip || !(item instanceof HTMLElement)) return;
		const center = (behavior: ScrollBehavior) =>
			strip.scrollTo({
				left: slideLeft(strip, current),
				behavior,
			});
		center('smooth');
		const resize = () => center('instant');
		window.addEventListener('resize', resize);
		return () => window.removeEventListener('resize', resize);
	}, [current, interactive]);
	return (
		<section
			id="works"
			aria-labelledby="works-heading"
			className={css({
				'--slide': { base: '82%', md: 'min(68%, 1000px)' },
				display: 'grid',
				gridTemplateColumns: 'minmax(0, 1fr)',
				gap: { base: '3', md: '5' },
				animation: 'heroDetail 420ms ease-out 800ms backwards',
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
					'&:has([data-cover-title]), &:has(> a)': {
						maxWidth: 'min(100% - 2rem, {sizes.measure})',
						scrollbarWidth: 'auto',
					},
					// The unenhanced rail contains titles of unequal width.
					// Aim native focus scrolling at the centre, not the first
					// visible pixel of a partly clipped title. Preserve the
					// normal snap behaviour for the interactive thumbnails.
					'&:has(> a)': {
						scrollPadding: '0 calc(50% - 1px)',
					},
					marginInline: 'auto',
					paddingBlock: '8px',
					paddingInline: '4px',
					scrollSnapType: 'x mandatory',
					scrollbarWidth: 'none',
				})}
			>
				{works.map((work, index) =>
					interactive ? (
						<WorkThumbnail
							key={work.slug}
							work={work}
							index={index}
							selected={index === current}
							onSelect={() => {
								const row = track.current;
								if (!row) return;
								window.clearTimeout(wrapTimer.current);
								const adjacent = count > 2 && Math.abs(current - index) === count - 1;
								const target = adjacent ? (index === 0 ? count : -1) : index;
								row.scrollTo({
									left: slideLeft(row, buffer + target),
									behavior: 'smooth',
								});
							}}
						/>
					) : (
						<ControlLink
							key={work.slug}
							href={`/portfolio/${work.slug}`}
							aria-current={index === 0 ? 'true' : undefined}
							aria-label={work.title}
							title={work.title}
							className={css({
								display: 'inline-flex',
								alignItems: 'center',
								flexShrink: '0',
								minHeight: 'calc(var(--thumb) * 0.75)',
								maxWidth: '100%',
								overflowWrap: 'anywhere',
								scrollSnapAlign: 'center',
								textDecoration: 'underline',
							})}
						>
							{work.title}
						</ControlLink>
					),
				)}
			</ScrollRegion>
			<ScrollRegion
				ref={track}
				label="作品ギャラリー"
				className={css({
					display: 'grid',
					gridAutoFlow: 'column',
					gridAutoColumns: '100%',
					// A missing still is a short text link. Loaded neighbours
					// should not reserve a full-bleed empty stage for it.
					'&:has([data-current-work] [data-cover-title])': {
						'& [data-work-frame]': {
							aspectRatio: 'auto',
							minHeight: '7rem',
							paddingInline: '4',
							'& > img': { maxHeight: '7rem' },
						},
						'& + [data-work-caption] > p': { display: 'none' },
					},
					width: '100%',
					marginInline: 'auto',
					paddingInline: 'calc((100% - var(--slide)) / 2)',
					gap: { base: '3', md: '5' },
					scrollSnapType: 'x mandatory',
					scrollbarWidth: 'none',
					paddingBlock: '1',
					animation: 'heroDetail 380ms ease-out 180ms backwards',
				})}
			>
				{slides.map((work, index) => {
					const duplicate = index < buffer || index >= count + buffer;
					const side = index < buffer ? 'before' : duplicate ? 'after' : 'work';
					const workIndex = (((index - buffer) % count) + count) % count;
					return (
						<WorkLink
							key={`${side}-${work.slug}`}
							work={work}
							duplicate={duplicate}
							selected={index === current + buffer}
							slideIndex={workIndex}
						/>
					);
				})}
			</ScrollRegion>
			{works[current] && <WorkCaption work={works[current]} />}
		</section>
	);
}

function HomeRoute() {
	const { works, reactions } = Route.useLoaderData();
	// Keep the public reading grid. PetSprite yields to overlapping content at rest.
	return (
		<>
			<SkipLink />
			<main
				id="main"
				className={css(PAGE_MEASURE_GRID, {
					'& > #works, & > header': { gridColumn: '1 / -1' },
					// Direct links are positioned before the consent bar measures
					// itself. Keep the offscreen hero's footprint stable while a
					// section is targeted, without forcing the reader to scroll.
					'&:has(> section:target) > header': {
						minHeight: 'calc(100svh - clamp(6.5rem, 13svh, 8rem))',
					},
				})}
			>
				<HomeHero background={works.flatMap((work) => (work.cover ? [work.cover] : []))} />
				{works.length > 0 && <WorkGallery works={works} />}
				<section
					id="github"
					aria-labelledby="github-heading"
					className={css(gridFlowGap3, singleTrackFlow)}
				>
					{/* Native picture dimensions reserve the bands even without JS.
					    A direct visit must never depend on a hero animation finishing. */}
					<h2 id="github-heading" className={css({ srOnly: true })}>
						GitHub
					</h2>
					<ProfileBands />
				</section>
				<PageReactions target={HOME_REACTIONS_TARGET} data={reactions} />
				<HomeFooter />
			</main>
			<PetCompanion />
		</>
	);
}

import { Await, Link, createFileRoute } from '@tanstack/react-router';
import { Suspense, useState } from 'react';
import { css } from '../../styled-system/css';
import { ABOUT_DATA } from '../about/profile/data.ts';
import { ABOUT_LINKS } from '../about/profile/links.ts';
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
	spaceRamp4to6,
} from '../editorial/primitives/layout/Flow.tsx';
import { BrandGlyph, X_PATH } from '../editorial/primitives/media/BrandGlyph.tsx';
import { MaterialSymbol } from '../editorial/primitives/media/Symbol.tsx';
import { EXTENSION_PATH, MAIL_PATH } from '../editorial/primitives/media/materialSymbolNavPaths.ts';
import { ARROW_FORWARD_PATH } from '../editorial/primitives/media/materialSymbolPaths.ts';
import { bodySansMd, noteSansSm, sizeTitle } from '../editorial/primitives/type/shared-styles.ts';
import { ProfileIcon } from '../home/profile-icon.tsx';
import { getDiscordPresence, recordHomeHit } from '../home/public';
import { socialIcons } from '../home/social-icons.ts';
import { isPublishedPage } from '../i18n/router/publication.ts';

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
		const hit = optionalHomeData((signal) => recordHomeHit({ data: {}, signal })).then(() => null);
		const discordPresence = optionalHomeData((signal) => getDiscordPresence({ signal }));
		return { discordPresence, hit };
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
				<output>
					{missing.size === PROFILE_CARDS.length
						? '画像を表示できませんでした。'
						: '一部の画像を表示できませんでした。'}
					活動の詳細は GitHub で確認できます。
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
				ref={(image) => {
					// A failed server-rendered request may precede hydration.
					if (image?.complete && !image.naturalWidth) onFailure(id);
				}}
				onError={() => onFailure(id)}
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

// Two identical X marks cannot tell a touch user which account to open.
function xPurpose(id: string) {
	if (id === 'x-tech') return '開発';
	if (id === 'x-design') return '映像';
	return null;
}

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

function HomeHero() {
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
					'calc(100svh - var(--analytics-consent-offset, 0px) - clamp(3.75rem, 8svh, 5rem))',
				paddingBlock: { base: '6', md: '10' },
				fontFamily: 'sans',
			})}
		>
			<div
				className={css({
					position: 'relative',
					display: 'grid',
					alignSelf: 'center',
					alignItems: 'center',
					gridTemplateColumns: { base: 'minmax(0, 1fr)', md: 'minmax(0, auto) minmax(0, 1fr)' },
					columnGap: '3',
					rowGap: '4',
					// The hero CONTENT re-applies the 800px column measure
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
						marginInlineStart: { base: '80px', md: 'clamp(90px, 50vw - 330px, 122px)' },
						maxWidth: {
							base: 'calc(100% - 80px)',
							md: 'calc(100% - clamp(90px, 50vw - 330px, 122px))',
						},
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
							// The background disc fills the entire icon, including the area below the feet.
							bottom: '0',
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
							'& > *': { minWidth: '0', maxWidth: '100%', lineHeight: '1.5' },
						})}
					>
						<strong className={css({ fontSize: 'xl' })}>
							<LinkLabel text={handle} stagger />
						</strong>
						<span data-hero-name="" className={css(noteSansSm)}>
							{' '}
							<LinkLabel text={fullName} />
						</span>
						<span
							className={css(noteSansSm, {
								textDecoration: 'underline',
								textUnderlineOffset: '0.2em',
							})}
						>
							{' '}
							自己紹介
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
					{ABOUT_LINKS.filter(({ id }) => ['x-tech', 'x-design', 'github'].includes(id)).map(
						(link) => {
							const purpose = xPurpose(link.id);
							return (
								<Button
									key={link.id}
									as="a"
									href={link.url}
									target="_blank"
									rel="noopener noreferrer"
									variant="ghost"
									size="sm"
									aria-label={
										purpose
											? `${purpose} ${link.title} ${link.description}`
											: `${link.title} ${link.description}`
									}
									icon={
										<BrandGlyph d={link.id === 'github' ? socialIcons.github : X_PATH} size={14} />
									}
								>
									{purpose ?? link.description}
								</Button>
							);
						},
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
	return (
		<footer
			className={css({
				display: 'grid',
				gridTemplateColumns: {
					base: 'repeat(2, minmax(0, 1fr))',
					md: 'minmax(0, auto) minmax(40px, 160px) minmax(0, auto) minmax(0, auto)',
				},
				'& > *': { minWidth: '0' },
				'& nav[aria-label]': { maxWidth: '100%', flexWrap: 'wrap' },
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
				<div
					className={css({
						display: 'flex',
						alignItems: 'center',
						gap: '3',
						flexWrap: 'wrap',
						maxWidth: '100%',
					})}
				>
					<ControlLink
						href="/"
						aria-label="ホーム"
						className={css({
							display: 'flex',
							borderRadius: 'full',
							'& svg': { width: { base: '12', md: '16' }, height: { base: '12', md: '16' } },
						})}
					>
						<ProfileIcon />
					</ControlLink>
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
							className={css({
								fontWeight: '700',
								fontSize: 'lg',
								borderRadius: 'md',
								_hover: { textDecoration: 'underline', textUnderlineOffset: '0.2em' },
							})}
						>
							<span className={css({ display: 'inline-block', overflowWrap: 'anywhere' })}>
								<LinkLabel text={ABOUT_DATA.identity.handle} />
							</span>
						</ControlLink>
						<nav
							aria-label="SNS・ショップ"
							className={css({ display: 'flex', flexWrap: 'wrap', alignItems: 'center' })}
						>
							{socialLinks.map((link) => {
								const purpose = xPurpose(link.id);
								if (purpose || link.id === 'booth') {
									return (
										<Button
											key={link.id}
											as="a"
											href={link.url}
											target="_blank"
											rel="noopener noreferrer"
											variant="ghost"
											size="sm"
											aria-label={
												purpose
													? `${purpose} ${link.title} ${link.description}`
													: `${link.title} ${link.description}`
											}
											icon={<BrandGlyph d={socialIcons[link.id]} size={16} />}
										>
											{purpose ?? link.title}
										</Button>
									);
								}
								return (
									<ControlLink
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
										<span
											data-btn-icon=""
											className={css({ display: 'flex', position: 'relative' })}
										>
											<BrandGlyph d={socialIcons[link.id]} size={20} />
										</span>
									</ControlLink>
								);
							})}
						</nav>
					</div>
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
		</footer>
	);
}

function HomeRoute() {
	return (
		<>
			<SkipLink />
			<main
				id="main"
				className={css(PAGE_MEASURE_GRID, {
					'& > header': { gridColumn: '1 / -1' },
					// Direct links are positioned before the consent bar measures
					// itself. Keep the offscreen hero's footprint stable while a
					// section is targeted, without forcing the reader to scroll.
					'&:has(> section:target) > header': {
						minHeight: 'calc(100svh - clamp(3.75rem, 8svh, 5rem))',
					},
				})}
			>
				<HomeHero />
				<section id="github" aria-labelledby="github-heading" className={css(gridFlowGap3)}>
					{/* Native picture dimensions reserve the bands even without JS.
					    A direct visit must never depend on a hero animation finishing. */}
					<h2 id="github-heading" className={css({ fontSize: 'md', fontWeight: 'bold' })}>
						{github ? (
							<a
								href={github.url}
								className={css({
									display: 'inline-flex',
									alignItems: 'center',
									minHeight: '11',
									textDecoration: 'underline',
									textUnderlineOffset: '0.2em',
								})}
							>
								{ABOUT_DATA.identity.handle} の GitHub（@{github.description}）
							</a>
						) : (
							'GitHub'
						)}
					</h2>
					<ProfileBands />
				</section>
				<HomeFooter />
			</main>
		</>
	);
}

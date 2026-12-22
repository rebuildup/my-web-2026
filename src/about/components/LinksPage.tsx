import { css, cx } from '../../../styled-system/css';
import { SkipLink } from '../../editorial/primitives/blocks/SkipLink.tsx';
import { ControlLink } from '../../editorial/primitives/controls/ControlLink.tsx';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Container } from '../../editorial/primitives/layout/Container.tsx';
import { listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { BrandGlyph, X_PATH } from '../../editorial/primitives/media/BrandGlyph.tsx';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol.tsx';
import {
	ARROW_FORWARD_PATH,
	CODE_BRACKETS_PATH,
	COMPUTER_PATH,
	OPEN_IN_NEW_PATH,
	PUBLIC_PATH,
	SPORTS_ESPORTS_PATH,
} from '../../editorial/primitives/media/materialSymbolPaths.ts';
import {
	EDIT_NOTE_PATH,
	MAIL_PATH,
} from '../../editorial/primitives/media/materialSymbolToolPaths.ts';
import {
	noteMonoSm,
	noteSansMd,
	noteSansSm,
	pageTitle,
} from '../../editorial/primitives/type/shared-styles.ts';
import type { AboutLink, AboutLinkGroup } from '../profile/links.ts';

export interface LinksPageProps {
	readonly groups: readonly AboutLinkGroup[];
}

const BRAND_ICONS: Readonly<Record<string, string>> = {
	'x-samuido': X_PATH,
	'x-tech': X_PATH,
	'x-design': X_PATH,
	github:
		'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12',
	youtube:
		'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.121 2.136c1.872.505 9.377.505 9.376-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
	booth:
		'M3 7h4V6a5 5 0 0 1 10 0v1h4l1 15H2ZM9 7h6V6a3 3 0 0 0-6 0ZM7 10v2a5 5 0 0 0 10 0v-2h-2v2a3 3 0 0 1-6 0v-2Z',
	linkedin:
		'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
	discord:
		'M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z',
	bluesky:
		'M5.202 2.857C7.954 4.922 10.913 9.11 12 11.358c1.087-2.247 4.046-6.436 6.798-8.501C20.783 1.366 24 .213 24 3.883c0 .732-.42 6.156-.667 7.037-.856 3.061-3.978 3.842-6.755 3.37 4.854.826 6.089 3.562 3.422 6.299-5.065 5.196-7.28-1.304-7.847-2.97-.104-.305-.152-.448-.153-.327 0-.121-.05.022-.153.327-.568 1.666-2.782 8.166-7.847 2.97-2.667-2.737-1.432-5.473 3.422-6.3-2.777.473-5.899-.308-6.755-3.369C.42 10.04 0 4.615 0 3.883c0-3.67 3.217-2.517 5.202-1.026',
	zenn: 'M.264 23.771h4.984c.264 0 .498-.147.645-.352L19.614.874c.176-.293-.029-.645-.381-.645h-4.72c-.235 0-.44.117-.557.323L.03 23.361c-.088.176.029.41.234.41zM17.445 23.419l6.479-10.408c.205-.323-.029-.733-.41-.733h-4.691c-.176 0-.352.088-.44.235l-6.655 10.643c-.176.264.029.616.352.616h4.779c.234-.001.468-.118.586-.353z',
	qiita:
		'M12 0C5.3726 0 0 5.3726 0 12s5.3726 12 12 12c3.3984 0 6.4665-1.413 8.6498-3.6832-.383-.0574-.7746-.2062-1.1466-.4542-.7145-.4763-1.3486-.9263-1.6817-1.674-1.2945 1.3807-3.0532 1.835-5.1822 2.0503-4.311.4359-8.0456-1.4893-8.4979-6.2996-.1922-2.045.2628-3.989 1.1804-5.582l-.5342-2.1009c-.0862-.3652.2498-.7126.6057-.6262l1.8456.448c1.0974-.9012 2.4249-1.49 3.8892-1.638 1.2526-.1267 2.467.0834 3.571.5624l1.7348-1.0494c.3265-.1974.7399.0257.7711.4164l.1 2.4747v.0002c1.334 1.4084 2.2424 3.3319 2.4478 5.516.116 1.2339-.012 2.1776-.339 3.078-.1531.4215-.1992.7778.0776 1.1305.2674.3408.6915 1.0026 1.1644.8917.7107-.1666 1.4718-.1223 1.9422.1715C23.4925 15.9525 24 14.0358 24 12c0-6.6274-5.3726-12-12-12Zm-.0727 5.727a5.2731 5.2731 0 0 0-.6146.0273c-2.2084.2233-3.9572 1.8135-4.4937 3.8484l-1.1319.0902.0495.2499.9598-.4492c.002.1339.008.2053.0207.3407.2667 2.8371 2.6364 3.3981 5.4677 3.1118 2.8312-.2863 5.0517-1.3114 4.785-4.1486-.013-.1361-.0324-.2068-.0553-.3392l1.0397.2257.0242-.229-1.0906-.207c-.0342-.1687-.0765-.271-.1264-.4327l1.1208-.1374-.0158-.2019-1.1499.1409a5.1093 5.1093 0 0 0-.1665-.4259l1.2665-.4042-.0397-.2536-1.3471.4667c-.819-1.7168-2.5002-2.8224-4.4546-2.8482Z',
	note: 'M0 .279c4.623 0 10.953-.235 15.498-.117 6.099.156 8.39 2.813 8.468 9.374.077 3.71 0 14.335 0 14.335h-6.598c0-9.296.04-10.83 0-13.759-.078-2.578-.814-3.807-2.795-4.041-2.097-.235-7.975-.04-7.975-.04v17.84H0Z',
	wantedly:
		'M18.453 14.555c-.171-.111-.658-.764-2.006-3.982a9.192 9.192 0 0 0-.237-.526l-.274-.664-2.362-5.702H8.85l2.362 5.702 2.362 5.706 2.181 5.267a.196.196 0 0 0 .362 0l2.373-5.682a.1.1 0 0 0-.037-.119zm-8.85 0c-.171-.111-.658-.764-2.006-3.982a8.971 8.971 0 0 0-.236-.525l-.276-.665-2.36-5.702H0l2.362 5.702 2.362 5.706 2.181 5.267a.196.196 0 0 0 .362 0l2.374-5.682a.098.098 0 0 0-.038-.119ZM24 6.375a2.851 2.851 0 0 1-2.851 2.852 2.851 2.851 0 0 1-2.852-2.852 2.851 2.851 0 0 1 2.852-2.851A2.851 2.851 0 0 1 24 6.375Z',
	osu: 'M7.698 10.362c-.1855-.2184-.4189-.3905-.7002-.5162-.2813-.1257-.6104-.1885-.9874-.1885s-.7046.0628-.9829.1885-.5088.2978-.6912.5162c-.1827.2185-.3203.4773-.413.7765-.0928.2993-.1391.6194-.1391.9516.0927.2933.2303.5491.413.7675.1824.2185.4129.3891.6912.5116.2783.1226.6059.1841.9829.1841s.7061-.0615.9875-.1841c.2813-.1226.5146-.2931.7002-.5116.1855-.2184.3231-.4742.413-.7675.0897-.2931.1346-.6104.1346-.9516 0-.3411-.0449-.6612-.1346-.9605-.0899-.2992-.2276-.558-.4131-.7765zm-.965 2.8096c-.1467.2484-.3875.3725-.7227.3725-.3291 0-.567-.1241-.7136-.3725-.1467-.2483-.2199-.6059-.2199-1.0727s.0732-.8243.7136-1.4452c.3352 0 .5759.1243.7227.3725.1466.2484.2199.6059.2199 1.0727.0001.4668-.0733.8245-.2199 1.0727z',
};

const SYMBOL_ICONS: Readonly<Record<string, string>> = {
	// On this site.
	portfolio: COMPUTER_PATH,
	contact: MAIL_PATH,
	commission: EDIT_NOTE_PATH,
	// External services without a Simple Icons brand asset.
	atcoder: CODE_BRACKETS_PATH,
	gitty: CODE_BRACKETS_PATH,
	tetrio: SPORTS_ESPORTS_PATH,
	// Duolingo ships no Simple Icons asset either; the honest category
	// mark for a language-learning service is the globe. (Round-4 audit:
	// the id previously fell through both maps and rendered an empty
	// SVG tile.)
	duolingo: PUBLIC_PATH,
};

/** One icon tile (the row's leading mark), shared by every link face. */
const iconTileClass = css({
	display: 'grid',
	placeItems: 'center',
	flexShrink: '0',
	width: '9',
	height: '9',
	borderRadius: 'sm',
	backgroundColor: 'bg.subtle',
	color: 'text.default',
});

/**
 * Per-service icon marks. Every link id resolves to its real mark:
 * a Simple Icons brand glyph (CC0, committed) for the 12 services
 * that ship one, or an honest Material Symbol category mark for the
 * three that do not (AtCoder, Gitty, TETR.IO).
 */
function LinkIcon({ link, size = 18 }: { link: AboutLink; size?: number }) {
	const symbol = SYMBOL_ICONS[link.id];
	return symbol ? (
		<MaterialSymbol d={symbol} size={size} />
	) : (
		<BrandGlyph d={BRAND_ICONS[link.id]} size={size} />
	);
}

/**
 * `/links` page composition (Issue #390, redesigned for #1569).
 *
 * Presentation only — the inventory lives in `src/about/profile/links.ts`
 * and reaches the page through the route, never through a fetch.
 *
 * The page is a directory in the Home tone (off-white ground, flat
 * `bg.surface` faces, radius md — Issue #1554): the on-site
 * destinations are the featured row, each external group is a shared
 * row grammar (icon tile + name + handle) separated by group
 * headings, never by stacked white bands.
 */
export function LinksPage({ groups }: LinksPageProps) {
	const visibleGroups = groups.filter((group) => group.links.length > 0);
	const siteGroup = visibleGroups.find((group) => group.id === 'site');
	const directoryGroups = visibleGroups.filter((group) => group.id !== 'site');
	return (
		<>
			<SkipLink />
			<main id="main" className={css({ paddingBlock: { base: '6', md: '10' } })}>
				<Container variant="wide">
					<div className={css({ display: 'grid', gap: { base: '6', md: '8' } })}>
						<header className={css({ display: 'grid', gap: '2' })}>
							<h1 lang="ja" className={css(pageTitle)}>
								リンク集 / Links
							</h1>
							<p lang="ja" className={css(noteSansMd, { maxWidth: '640px' })}>
								公開している外部アカウントとサイト内ページの一覧です。
							</p>
						</header>
						{visibleGroups.length === 0 ? (
							<LinksEmptyState />
						) : (
							<>
								{siteGroup ? <SiteCardRow group={siteGroup} /> : null}
								{directoryGroups.map((group) => (
									<LinkGroupSection key={group.id} group={group} />
								))}
							</>
						)}
						<p lang="ja" className={css(noteSansSm, { paddingBlockEnd: '2' })}>
							連絡先は
							<TextLink href="/contact">/contact</TextLink>
							に掲載している verified channel を参照してください。
						</p>
					</div>
				</Container>
			</main>
		</>
	);
}

/**
 * The on-site destinations are the page's featured directory: ONE
 * shared white face (`bg.surface`, radius `md`, no hairline) holding
 * three compact rows in the same grammar as the external ledger below
 * (icon tile + title/description + transition arrow on one visual
 * line). PC gives each row its own compartment (3 parallel columns)
 * only when the measure allows it; SP reflows the same face into
 * three rows — never one big tile per link (2026-12-23 owner HOLD on
 * card density).
 */
function SiteCardRow({ group }: { group: AboutLinkGroup }) {
	return (
		<section
			aria-labelledby={`links-group-${group.id}`}
			className={css({ display: 'grid', gap: '3' })}
		>
			<GroupHeading group={group} />
			<ul
				className={cx(
					listResetClassName,
					css({
						display: 'grid',
						gridTemplateColumns: { base: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
						gap: '1',
						padding: '2',
						backgroundColor: 'bg.surface',
						borderRadius: 'md',
					}),
				)}
			>
				{group.links.map((link) => (
					<li key={link.id} className={css({ minWidth: '0' })}>
						<SiteRow link={link} />
					</li>
				))}
			</ul>
		</section>
	);
}

function SiteRow({ link }: { link: AboutLink }) {
	return (
		<ControlLink
			href={link.url}
			className={css({
				display: 'flex',
				alignItems: 'center',
				gap: '3',
				minWidth: '0',
				width: '100%',
				paddingBlock: '2.5',
				paddingInline: '2',
				borderRadius: 'sm',
				_hover: { backgroundColor: 'bg.subtle' },
			})}
		>
			<span className={iconTileClass}>
				<LinkIcon link={link} />
			</span>
			<span className={css({ display: 'grid', gap: '1', minWidth: '0', flex: '1' })}>
				<span
					lang="ja"
					className={css({
						fontFamily: 'heading',
						fontSize: 'md',
						fontWeight: '700',
						lineHeight: '1.5',
						color: 'text.default',
					})}
				>
					{link.title}
				</span>
				<span lang="ja" className={css(noteSansSm)}>
					{link.description}
				</span>
			</span>
			<MaterialSymbol
				d={ARROW_FORWARD_PATH}
				size={16}
				className={css({ rotate: '-45deg', color: 'text.muted', flexShrink: '0' })}
			/>
		</ControlLink>
	);
}

/**
 * One external directory group: heading + rows sharing one grammar
 * (icon tile + name + handle), so the whole directory reads as a
 * single ledger instead of stacked white panels.
 */
function LinkGroupSection({ group }: { group: AboutLinkGroup }) {
	return (
		<section
			aria-labelledby={`links-group-${group.id}`}
			className={css({ display: 'grid', gap: '3' })}
		>
			<GroupHeading group={group} />
			<ul
				data-testid={`links-group-${group.id}`}
				className={cx(listResetClassName, css({ display: 'grid', gap: '1' }))}
			>
				{group.links.map((link) => (
					<li key={link.id} className={css({ minWidth: '0' })}>
						<LinkRow link={link} />
					</li>
				))}
			</ul>
		</section>
	);
}

function LinksEmptyState() {
	return (
		<div className={css({ display: 'grid', gap: '2' })}>
			<h2
				lang="ja"
				className={css({
					margin: '0',
					fontFamily: 'heading',
					fontSize: 'xl',
					fontWeight: '700',
					lineHeight: '1.4',
					color: 'text.default',
				})}
			>
				公開しているリンクはまだありません
			</h2>
			<p lang="ja" className={css(noteSansMd, { maxWidth: '640px' })}>
				連絡先は
				<TextLink href="/contact">/contact</TextLink>
				に掲載している verified channel を参照してください。
			</p>
		</div>
	);
}

function GroupHeading({ group }: { group: AboutLinkGroup }) {
	return (
		<h2
			id={`links-group-${group.id}`}
			lang="ja"
			className={css({
				margin: '0',
				display: 'flex',
				alignItems: 'center',
				gap: '2',
				fontFamily: 'heading',
				fontSize: 'lg',
				fontWeight: '700',
				lineHeight: '1.4',
				color: 'text.default',
			})}
		>
			{group.label}
			<span lang="en" className={css(noteMonoSm)}>
				{group.labelEn} · {group.links.length} 件
			</span>
		</h2>
	);
}

function LinkRow({ link }: { link: AboutLink }) {
	const host = link.external ? linkHost(link.url) : null;
	return (
		<ControlLink
			href={link.url}
			{...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
			className={css({
				display: 'flex',
				alignItems: 'center',
				gap: '3',
				minWidth: '0',
				width: '100%',
				paddingBlock: '2',
				paddingInline: '2',
				borderRadius: 'sm',
				_hover: { backgroundColor: 'bg.subtle' },
			})}
		>
			<span className={iconTileClass}>
				<LinkIcon link={link} />
			</span>
			<span className={css({ display: 'grid', gap: '1', minWidth: '0', flex: '1' })}>
				<span
					lang="ja"
					className={css({
						fontFamily: 'sans',
						fontSize: 'md',
						fontWeight: '600',
						lineHeight: '1.5',
						color: 'text.default',
					})}
				>
					{link.title}
				</span>
				<span lang="en" className={css(noteMonoSm, { overflowWrap: 'anywhere' })}>
					{link.description}
					{host ? ` · ${host}` : ''}
				</span>
			</span>
			<MaterialSymbol
				d={link.external ? OPEN_IN_NEW_PATH : ARROW_FORWARD_PATH}
				size={16}
				className={css({ color: 'text.muted', flexShrink: '0' })}
			/>
		</ControlLink>
	);
}

function linkHost(url: string): string | null {
	try {
		return new URL(url).hostname;
	} catch {
		return null;
	}
}

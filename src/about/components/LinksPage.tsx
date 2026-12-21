import { css, cx } from '../../../styled-system/css';
import { SkipLink } from '../../editorial/primitives/blocks/SkipLink.tsx';
import { ControlLink } from '../../editorial/primitives/controls/ControlLink.tsx';
import { Panel } from '../../editorial/primitives/feedback/Panel.tsx';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Container } from '../../editorial/primitives/layout/Container.tsx';
import { listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { Grid } from '../../editorial/primitives/layout/Grid.tsx';
import { BrandGlyph, X_PATH } from '../../editorial/primitives/media/BrandGlyph.tsx';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol.tsx';
import {
	ARROW_FORWARD_PATH,
	CODE_BRACKETS_PATH,
	COMPUTER_PATH,
	OPEN_IN_NEW_PATH,
	PERSON_PATH,
	PUBLIC_PATH,
	SPORTS_ESPORTS_PATH,
} from '../../editorial/primitives/media/materialSymbolPaths.ts';
import {
	EDIT_NOTE_PATH,
	MAIL_PATH,
	MENU_BOOK_PATH,
} from '../../editorial/primitives/media/materialSymbolToolPaths.ts';
import {
	noteMonoSm,
	noteSansMd,
	noteSansSm,
	pageTitle,
} from '../../editorial/primitives/type/shared-styles.ts';
import type { AboutLink, AboutLinkGroup } from '../profile/links.ts';

/**
 * `/links` page composition (Issue #390, redesigned for #1569).
 *
 * Presentation only — the inventory lives in `src/about/profile/links.ts`
 * and reaches the page through the route, never through a fetch.
 *
 * The page is a directory, so it is built as a card surface in the
 * Home tone (off-white ground, flat `bg.surface` faces, radius md —
 * Issue #1554): the on-site destinations are the featured row, each
 * external group sits on one white Panel, and every link is an icon +
 * label + short note row so a visitor can identify the service before
 * the click. No e-mail address is carried here — contact-shaped
 * requests are pointed at `/contact` (Issue #390), also from the
 * honest empty state when nothing is publishable.
 */

export interface LinksPageProps {
	readonly groups: readonly AboutLinkGroup[];
}

/**
 * Per-service icon marks.
 *
 * Brand glyphs are committed SVG paths (Simple Icons, CC0) — the same
 * marks the Home footer draws — so service identification never needs
 * a third-party favicon request at runtime; the committed-inventory
 * contract of this page keeps every pixel local. `X_PATH` lives in the
 * editorial `BrandGlyph` module; the GitHub / YouTube / BOOTH paths
 * are restated here instead of imported from `src/home/social-icons.ts`
 * because the architecture check forbids `about` from importing `home`
 * (peer obligations). Everything else draws a Material Symbol from the
 * shipped path modules, classified by what the service IS.
 */
const BRAND_ICONS: Readonly<Record<string, string>> = {
	'x-samuido': X_PATH,
	'x-tech': X_PATH,
	'x-design': X_PATH,
	github:
		'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12',
	youtube:
		'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.121 2.136c1.872.505 9.377.505 9.377.505s7.505 0 9.376-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
	booth:
		'M3 7h4V6a5 5 0 0 1 10 0v1h4l1 15H2ZM9 7h6V6a3 3 0 0 0-6 0ZM7 10v2a5 5 0 0 0 10 0v-2h-2v2a3 3 0 0 1-6 0v-2Z',
};

const SYMBOL_ICONS: Readonly<Record<string, string>> = {
	// On this site.
	portfolio: COMPUTER_PATH,
	contact: MAIL_PATH,
	commission: EDIT_NOTE_PATH,
	// Accounts.
	linkedin: PERSON_PATH,
	discord: PUBLIC_PATH,
	bluesky: PUBLIC_PATH,
	// Development.
	zenn: CODE_BRACKETS_PATH,
	qiita: CODE_BRACKETS_PATH,
	atcoder: CODE_BRACKETS_PATH,
	wantedly: PERSON_PATH,
	note: EDIT_NOTE_PATH,
	gitty: CODE_BRACKETS_PATH,
	// Games & more.
	tetrio: SPORTS_ESPORTS_PATH,
	osu: SPORTS_ESPORTS_PATH,
	duolingo: MENU_BOOK_PATH,
};

const GROUP_ICONS: Readonly<Record<string, string>> = {
	site: COMPUTER_PATH,
	accounts: PERSON_PATH,
	development: CODE_BRACKETS_PATH,
	games: SPORTS_ESPORTS_PATH,
};

const FALLBACK_GROUP_ICON = PUBLIC_PATH;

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

function LinkIcon({ link, size = 18 }: { link: AboutLink; size?: number }) {
	const brand = BRAND_ICONS[link.id];
	const symbol = SYMBOL_ICONS[link.id] ?? PUBLIC_PATH;
	return brand ? <BrandGlyph d={brand} size={size} /> : <MaterialSymbol d={symbol} size={size} />;
}

/**
 * The hostname an external row points at — the directory's cheapest
 * honest wayfinding (which service, before the click). `null` for
 * internal `/path` rows and for URLs that do not parse.
 */
function linkHost(url: string): string | null {
	try {
		return new URL(url).hostname;
	} catch {
		return null;
	}
}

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
								<DirectoryPanels groups={directoryGroups} />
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
 * The on-site destinations are the page's featured row: three white
 * Home-basis cards (flat `bg.surface`, radius `md`, no hairline — the
 * face `src/routes/index.tsx` hand-rolls for its own card frames) that
 * read at a glance before the external directory below.
 */
function SiteCardRow({ group }: { group: AboutLinkGroup }) {
	return (
		<section
			aria-labelledby={`links-group-${group.id}`}
			className={css({ display: 'grid', gap: '3' })}
		>
			<GroupHeading group={group} />
			<Grid columns={3} gap="3">
				{group.links.map((link) => (
					<SiteCard key={link.id} link={link} />
				))}
			</Grid>
		</section>
	);
}

function SiteCard({ link }: { link: AboutLink }) {
	return (
		<ControlLink
			href={link.url}
			className={css({
				display: 'grid',
				alignContent: 'start',
				gap: '3',
				minWidth: '0',
				padding: '4',
				backgroundColor: 'bg.surface',
				borderRadius: 'md',
				transition: 'translate {durations.spring} {easings.spring}',
				_hover: { translate: '0 -3px' },
				_active: { translate: '0 0' },
			})}
		>
			<span className={css({ display: 'flex', alignItems: 'center' })}>
				<span className={iconTileClass}>
					<LinkIcon link={link} size={20} />
				</span>
				<MaterialSymbol
					d={ARROW_FORWARD_PATH}
					size={16}
					className={css({ rotate: '-45deg', marginInlineStart: 'auto', color: 'text.muted' })}
				/>
			</span>
			<span className={css({ display: 'grid', gap: '1', minWidth: '0' })}>
				<span
					lang="ja"
					className={css({
						fontFamily: 'heading',
						fontSize: 'lg',
						fontWeight: '700',
						lineHeight: '1.25',
						color: 'text.default',
					})}
				>
					{link.title}
				</span>
				<span lang="ja" className={css(noteSansSm)}>
					{link.description}
				</span>
			</span>
		</ControlLink>
	);
}

/**
 * The external directory: one white Panel per group. The largest
 * group (Accounts) spans the full row with a two-column row grid;
 * the two smaller groups sit side by side — sizes differ with the
 * content instead of repeating one uniform band.
 */
function DirectoryPanels({ groups }: { groups: readonly AboutLinkGroup[] }) {
	if (groups.length === 0) return null;
	const [first, second, ...rest] = groups;
	return (
		<div className={css({ display: 'grid', gap: { base: '4', md: '6' } })}>
			{first ? (
				<section aria-labelledby={`links-group-${first.id}`}>
					<DirectoryPanel group={first} columns={{ base: 1, md: 2 }} />
				</section>
			) : null}
			{second || rest.length > 0 ? (
				<Grid columns={2} gap={{ base: '4', md: '6' }}>
					{[second, ...rest].map((group) =>
						group ? (
							<section key={group.id} aria-labelledby={`links-group-${group.id}`}>
								<DirectoryPanel group={group} columns={1} />
							</section>
						) : null,
					)}
				</Grid>
			) : null}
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
			<MaterialSymbol
				d={GROUP_ICONS[group.id] ?? FALLBACK_GROUP_ICON}
				size={16}
				className={css({ color: 'text.muted' })}
			/>
			{group.label}
			<span lang="en" className={css(noteMonoSm)}>
				{group.labelEn} · {group.links.length} 件
			</span>
		</h2>
	);
}

function DirectoryPanel({
	group,
	columns,
}: {
	group: AboutLinkGroup;
	columns: 1 | { base: 1; md: 2 };
}) {
	const rowColumns =
		columns === 1
			? 'repeat(1, minmax(0, 1fr))'
			: { base: 'repeat(1, minmax(0, 1fr))', md: 'repeat(2, minmax(0, 1fr))' };
	return (
		<Panel padding="4" radius="md" className={css({ display: 'grid', gap: '3', minWidth: '0' })}>
			<GroupHeading group={group} />
			<ul
				data-testid={`links-group-${group.id}`}
				className={cx(
					listResetClassName,
					css({
						display: 'grid',
						gridTemplateColumns: rowColumns,
						gap: '1',
						columnGap: '4',
					}),
				)}
			>
				{group.links.map((link) => (
					<li key={link.id} className={css({ minWidth: '0' })}>
						<LinkRow link={link} />
					</li>
				))}
			</ul>
		</Panel>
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

function LinksEmptyState() {
	return (
		<Panel padding="6" radius="md" className={css({ display: 'grid', gap: '2' })}>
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
		</Panel>
	);
}

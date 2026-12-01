import { css, cx } from '../../../styled-system/css';
import { Container } from '../../editorial/primitives/Container';
import { MaterialSymbol } from '../../editorial/primitives/MaterialSymbol';
import { SkipLink } from '../../editorial/primitives/SkipLink';
import {
	CODE_BRACKETS_PATH,
	COMPUTER_PATH,
	PERSON_PATH,
	PUBLIC_PATH,
	SPORTS_ESPORTS_PATH,
} from '../../editorial/primitives/material-symbol-paths';
import {
	bodySansMdReset,
	focusRing,
	ledeSansLg,
	noteMonoSm,
	pageTitleFlush,
} from '../../editorial/primitives/shared-styles';
import { VenueRoom } from '../../editorial/venue/floor-plan';
import type { AboutLink, AboutLinkGroup } from '../links';

/**
 * `/links` — the-venue redesign (Issue #1266, round 3).
 *
 * The page is the building's TENANT DIRECTORY: the lobby states
 * the register, each group is a directory board in its own room,
 * and every destination is a listing — name in the didactic
 * voice, the route engraved as the listing's address line. No
 * PageSection stack.
 */
export interface LinksPageProps {
	readonly groups: readonly AboutLinkGroup[];
}

const board = css({
	position: 'relative',
	paddingBlock: { base: '14', lg: '20' },
	borderTopWidth: '1px',
	borderTopStyle: 'solid',
	borderTopColor: 'border.subtle',
});

const boardTag = css({
	...noteMonoSm,
	position: 'absolute',
	top: '5',
	insetInlineEnd: '5',
	letterSpacing: '0.18em',
});

const boardFrame = css({
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.strong',
	background: 'bg.surface',
});

const listing = css({
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	background: 'bg.canvas',
	padding: { base: '4', lg: '5' },
});

const GROUP_ICONS: Readonly<Record<string, string>> = {
	site: COMPUTER_PATH,
	accounts: PERSON_PATH,
	development: CODE_BRACKETS_PATH,
	games: SPORTS_ESPORTS_PATH,
};
const FALLBACK_GROUP_ICON = PUBLIC_PATH;

function linkHost(url: string): string | null {
	try {
		return new URL(url).hostname;
	} catch {
		return null;
	}
}

/** Issue #1266 round 3 — the the-venue imposes its own directory
 *  sequence on the committed group order (site → accounts →
 *  development → games): the reading order is a design decision,
 *  not a data property. */
const GROUP_ORDER: Record<string, number> = { games: 0, accounts: 1, development: 2, site: 3 };

export function LinksPage({ groups }: LinksPageProps) {
	const visibleGroups = groups
		.filter((group) => group.links.length > 0)
		.sort((a, b) => GROUP_ORDER[a.id] - GROUP_ORDER[b.id]);
	const total = visibleGroups.reduce((n, g) => n + g.links.length, 0);
	return (
		<>
			<SkipLink />
			<header className={board}>
				<Container>
					<span className={boardTag}>LOBBY · DIRECTORY</span>
					<div
						className={css({
							display: 'grid',
							gridTemplateColumns: { base: '1fr', lg: '7fr 5fr' },
							gap: { base: '8', lg: '12' },
							alignItems: 'end',
							marginBlockStart: '4',
						})}
					>
						<div>
							<p className={css({ ...noteMonoSm, margin: '0' })}>my-web-2026 · /links</p>
							<h1
								id="links-hero-title"
								className={css(pageTitleFlush, {
									marginBlockStart: '3',
									fontSize: { base: '3xl', lg: '4xl' },
								})}
							>
								リンク集 / Links
								<span
									className={css({
										display: 'block',
										fontFamily: 'mono',
										fontSize: '0.3em',
										fontWeight: '400',
										color: 'text.muted',
										letterSpacing: '0.12em',
									})}
								>
									TENANT DIRECTORY — PUBLIC ROUTES
								</span>
							</h1>
							<p
								className={css(ledeSansLg, {
									marginBlockStart: '4',
									maxWidth: '36rem',
									textWrap: 'pretty',
								})}
							>
								公開している外部アカウントとサイト内ページの一覧です。連絡先は /contact
								に掲載している verified channel を参照してください。
							</p>
						</div>
						<div className={css({ textAlign: { lg: 'end' } })}>
							<p
								className={css({
									fontFamily: 'heading',
									fontSize: { base: '5xl', lg: '6xl' },
									fontWeight: '800',
									lineHeight: '1',
									fontVariantNumeric: 'tabular-nums',
									margin: '0',
								})}
							>
								{total}
							</p>
							<p className={css({ ...noteMonoSm, marginBlockStart: '2' })}>
								listings · {visibleGroups.length} boards
							</p>
						</div>
					</div>
				</Container>
			</header>

			<main id="main">
				{visibleGroups.length === 0 ? (
					<section className={board}>
						<Container>
							<h2
								className={css({
									fontFamily: 'heading',
									fontSize: 'xl',
									fontWeight: '700',
									margin: '0',
								})}
							>
								公開しているリンクはまだありません
							</h2>
							<p
								className={css({
									...bodySansMdReset,
									marginBlockStart: '4',
									color: 'text.muted',
									maxWidth: '640px',
								})}
							>
								連絡先は
								<a href="/contact" className={inlineLinkStyle}>
									/contact
								</a>
								に掲載している verified channel を参照してください。
							</p>
						</Container>
					</section>
				) : (
					visibleGroups.map((group, index) => (
						<VenueRoom
							key={group.id}
							code={`DIR.${String(index + 1).padStart(2, '0')}`}
							label={group.labelEn}
							no={`/ ${group.links.length} LISTINGS`}
						>
							<DirectoryBoard group={group} index={index + 1} />
						</VenueRoom>
					))
				)}
			</main>
		</>
	);
}

function DirectoryBoard({ group, index }: { group: AboutLinkGroup; index: number }) {
	const icon = GROUP_ICONS[group.id] ?? FALLBACK_GROUP_ICON;
	return (
		<section
			className={css({
				paddingBlock: { base: '5', lg: '5' },
				paddingInlineEnd: { base: '5', lg: '10' },
				paddingInlineStart: { base: '5', lg: '44' },
			})}
			aria-labelledby={`links-group-${group.id}`}
			data-testid={`links-group-${group.id}`}
		>
			<div className={css({ maxWidth: '44rem' })}>
				<p className={css({ ...noteMonoSm, margin: '0' })}>
					DIRECTORY BOARD {String(index).padStart(2, '0')}
				</p>
				<h2
					id={`links-group-${group.id}`}
					className={css(pageTitleFlush, {
						marginBlockStart: '1',
						fontSize: { base: 'xl', lg: '2xl' },
					})}
				>
					<span className={css({ display: 'inline-flex', alignItems: 'center', gap: '3' })}>
						<MaterialSymbol d={icon} size={18} />
						{group.label}
					</span>
				</h2>
			</div>
			<div
				className={css({
					display: 'grid',
					gridTemplateColumns: { base: '1fr', md: 'repeat(2, 1fr)' },
					gap: '4',
					marginBlockStart: '3',
				})}
			>
				{group.links.map((link) => (
					<Listing key={link.id} link={link} />
				))}
			</div>
		</section>
	);
}

function Listing({ link }: { link: AboutLink }) {
	const host = link.external ? linkHost(link.url) : null;
	return (
		<div className={listing}>
			<a
				href={link.url}
				{...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
				className={css({
					textDecoration: 'none',
					color: 'inherit',
					display: 'block',
					_focusVisible: focusRing,
				})}
			>
				<span
					lang="ja"
					className={css({
						fontFamily: 'heading',
						fontSize: { base: 'md', lg: 'lg' },
						fontWeight: '700',
						color: 'text.default',
					})}
				>
					{link.title}
				</span>
				<span lang="en" className={css({ ...noteMonoSm, display: 'block', marginBlockStart: '1' })}>
					{link.description}
					{host ? ` · ${host}` : ''}
				</span>
				<span
					className={css({
						fontFamily: 'mono',
						fontSize: { base: 'xs', lg: 'sm' },
						fontWeight: '600',
						color: 'text.accent',
						textDecoration: 'underline',
						textUnderlineOffset: '0.18em',
						overflowWrap: 'break-word',
						display: 'inline-block',
						marginBlockStart: '3',
					})}
				>
					{link.url}
					{link.external ? <span aria-hidden="true"> ↗</span> : null}
				</span>
			</a>
		</div>
	);
}

const inlineLinkStyle = css({
	color: 'text.accent',
	textDecoration: 'underline',
	textUnderlineOffset: '0.18em',
});

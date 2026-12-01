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
import type { AboutLink, AboutLinkGroup } from '../links';

/**
 * `/links` — field-ledger redesign (Issue #1266, round 3).
 *
 * The page is a GAZETTEER: sectors surveyed on the sheet, each
 * destination logged as a coordinate row — sector code, name,
 * description, and the route itself as a mono readout. No
 * PageSection stack; the bench is one continuous index card.
 */
export interface LinksPageProps {
	readonly groups: readonly AboutLinkGroup[];
}

const sheet = css({
	position: 'relative',
	paddingBlock: { base: '12', lg: '18' },
	borderTopWidth: '1px',
	borderTopStyle: 'solid',
	borderTopColor: 'border.strong',
});

const sheetTag = css({
	...noteMonoSm,
	position: { base: 'static', lg: 'absolute' },
	top: '5',
	insetInlineEnd: '5',
	letterSpacing: '0.18em',
});

const readout = css({
	fontFamily: 'mono',
	fontWeight: '700',
	lineHeight: '1',
	fontVariantNumeric: 'tabular-nums',
});

const panel = css({
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.strong',
	background: 'bg.surface',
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

/** Issue #1266 round 3 — the field-ledger imposes its own directory
 *  sequence on the committed group order (site → accounts →
 *  development → games): the reading order is a design decision,
 *  not a data property. */
const GROUP_ORDER: Record<string, number> = { development: 0, site: 1, games: 2, accounts: 3 };

export function LinksPage({ groups }: LinksPageProps) {
	const visibleGroups = groups
		.filter((group) => group.links.length > 0)
		.sort((a, b) => GROUP_ORDER[a.id] - GROUP_ORDER[b.id]);
	const total = visibleGroups.reduce((n, g) => n + g.links.length, 0);
	return (
		<>
			<SkipLink />
			<header className={cx(sheet, css({ paddingBlock: { base: '14', lg: '22' } }))}>
				<Container>
					<span className={sheetTag}>GZ.00 / INDEX</span>
					{/* GZ.00 ledger header: one instrument band across the
					    full measure, then the subject line and lede as a
					    single-column log entry — no side column. */}
					<div
						className={css({
							display: 'flex',
							flexWrap: 'wrap',
							justifyContent: 'space-between',
							alignItems: 'baseline',
							gap: '3',
							paddingBlockEnd: '5',
							borderBlockEndWidth: '2px',
							borderBlockEndStyle: 'solid',
							borderBlockEndColor: 'border.strong',
						})}
					>
						<span className={css({ ...noteMonoSm, letterSpacing: '0.1em' })}>
							/links · FIELD INDEX
						</span>
						<span
							className={css({
								...noteMonoSm,
								fontVariantNumeric: 'tabular-nums',
								letterSpacing: '0.12em',
								color: 'text.muted',
							})}
						>
							SHT.LN / {visibleGroups.length} SECTORS · {total} ENTRIES
						</span>
					</div>
					<div className={css({ marginBlockStart: '8', maxWidth: '56rem' })}>
						<p className={css({ ...noteMonoSm, margin: '0' })}>my-web-2026 · /links</p>
						<h1
							id="links-hero-title"
							className={css(pageTitleFlush, {
								marginBlockStart: '4',
								fontSize: { base: '3xl', lg: '5xl' },
							})}
						>
							リンク集 / Links{' '}
							<span
								className={css({
									fontFamily: 'mono',
									fontSize: '0.4em',
									color: 'text.muted',
									marginInlineStart: '2',
								})}
							>
								/ GAZETTEER
							</span>
						</h1>
						<p
							className={css(ledeSansLg, {
								marginBlockStart: '6',
								textWrap: 'pretty',
							})}
						>
							公開している外部アカウントとサイト内ページの一覧です。連絡先は /contact に掲載している
							verified channel を参照してください。
						</p>
						<p
							className={cx(
								readout,
								css({ ...noteMonoSm, marginBlockStart: '8', color: 'text.muted' }),
							)}
						>
							LOGGED — {total} ENTRIES ACROSS {visibleGroups.length} SECTORS
						</p>
					</div>
				</Container>
			</header>

			<main id="main">
				{visibleGroups.length === 0 ? (
					<section className={sheet}>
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
						<SectorSheet key={group.id} group={group} index={index + 1} />
					))
				)}
			</main>
		</>
	);
}

function SectorSheet({ group, index }: { group: AboutLinkGroup; index: number }) {
	const icon = GROUP_ICONS[group.id] ?? FALLBACK_GROUP_ICON;
	const sector = `SEC-${String(index).padStart(2, '0')}`;
	return (
		<section
			className={sheet}
			aria-labelledby={`links-group-${group.id}`}
			data-testid={`links-group-${group.id}`}
		>
			<Container>
				<span className={sheetTag}>
					{sector} / {group.labelEn.toUpperCase()}
				</span>
				<div className={css({ marginBlockStart: '6' })}>
					<div
						className={css({
							display: 'flex',
							alignItems: 'baseline',
							gap: { base: '4', lg: '8' },
							flexWrap: 'wrap',
							paddingBlockEnd: '4',
							borderBottomWidth: '2px',
							borderBottomStyle: 'solid',
							borderBottomColor: 'border.strong',
						})}
					>
						<p
							className={cx(
								readout,
								css({ fontSize: { base: '3xl', lg: '5xl' }, color: 'text.muted' }),
							)}
							aria-hidden="true"
						>
							{sector}
						</p>
						<h2
							id={`links-group-${group.id}`}
							className={css(pageTitleFlush, {
								fontSize: { base: 'xl', lg: '2xl' },
							})}
						>
							<span className={css({ display: 'inline-flex', alignItems: 'center', gap: '3' })}>
								<MaterialSymbol d={icon} size={18} />
								{group.label}
							</span>
						</h2>
						<p className={css({ ...noteMonoSm, marginBlockStart: '0', fontFamily: 'mono' })}>
							{group.links.length} waypoints
						</p>
					</div>
					<ul
						className={css({
							listStyle: 'none',
							margin: '0',
							padding: '0',
							borderBottomWidth: '1px',
							borderBottomStyle: 'solid',
							borderBottomColor: 'border.subtle',
						})}
					>
						{group.links.map((link) => (
							<Waypoint key={link.id} link={link} />
						))}
					</ul>
				</div>
			</Container>
		</section>
	);
}

function Waypoint({ link }: { link: AboutLink }) {
	const host = link.external ? linkHost(link.url) : null;
	return (
		<li
			className={css({
				borderTopWidth: '1px',
				borderTopStyle: 'solid',
				borderTopColor: 'border.subtle',
			})}
		>
			<a
				href={link.url}
				{...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
				className={css({
					display: 'grid',
					gridTemplateColumns: { base: '1fr', md: 'minmax(0,5fr) minmax(0,7fr)' },
					gap: { base: '2', md: '8' },
					paddingBlock: '4',
					alignItems: 'baseline',
					textDecoration: 'none',
					color: 'inherit',
					_hover: { background: 'bg.surface' },
					_focusVisible: focusRing,
				})}
			>
				<span>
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
					<span lang="en" className={css({ ...noteMonoSm, display: 'block' })}>
						{link.description}
						{host ? ` · ${host}` : ''}
					</span>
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
					})}
				>
					{link.url}
					{link.external ? <span aria-hidden="true"> ↗</span> : null}
				</span>
			</a>
		</li>
	);
}

const inlineLinkStyle = css({
	color: 'text.accent',
	textDecoration: 'underline',
	textUnderlineOffset: '0.18em',
});

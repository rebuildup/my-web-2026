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
 * `/links` — poster-plate redesign (Issue #1266, round 3).
 *
 * The page is the volume's TABLE OF CONTENTS made navigable: a
 * frontispiece counts the entries, a contents spread lists the
 * groups as large folio numerals, and each group is a directory
 * spread whose rows set the destination itself as the imprint
 * line. No PageSection stack.
 */
export interface LinksPageProps {
	readonly groups: readonly AboutLinkGroup[];
}

const spread = css({
	position: 'relative',
	paddingBlock: { base: '14', lg: '20' },
	borderTopWidth: '1px',
	borderTopStyle: 'solid',
	borderTopColor: 'border.subtle',
});

const spreadTag = css({
	...noteMonoSm,
	position: 'absolute',
	top: '5',
	insetInlineEnd: '5',
	letterSpacing: '0.2em',
});

const displayFigure = css({
	fontFamily: 'heading',
	fontSize: { base: '7xl', lg: '9xl' },
	fontWeight: '800',
	lineHeight: '0.9',
	letterSpacing: '-0.04em',
	fontVariantNumeric: 'tabular-nums',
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

export function LinksPage({ groups }: LinksPageProps) {
	const visibleGroups = groups.filter((group) => group.links.length > 0);
	const total = visibleGroups.reduce((n, g) => n + g.links.length, 0);
	return (
		<>
			<SkipLink />
			<header
				className={cx(
					spread,
					css({
						minHeight: { lg: '50vh' },
						paddingBlock: { lg: '16' },
						display: 'flex',
						flexDirection: 'column',
						justifyContent: 'flex-end',
					}),
				)}
			>
				<Container>
					<span className={spreadTag}>SP.00 / INDEX</span>
					<div
						className={css({
							display: 'grid',
							gridTemplateColumns: { base: '1fr', lg: '7fr 5fr' },
							gap: { base: '8', lg: '12' },
							alignItems: 'end',
						})}
					>
						<div>
							<p className={css({ ...noteMonoSm, margin: '0' })}>my-web-2026 · /links</p>
							<h1
								id="links-hero-title"
								className={css(pageTitleFlush, {
									marginBlockStart: '4',
									fontSize: { base: '4xl', lg: '7xl' },
								})}
							>
								リンク集 / Links
								<span
									className={css({ display: 'block', fontSize: '0.35em', color: 'text.muted' })}
								>
									the directory index
								</span>
							</h1>
							<p
								className={css(ledeSansLg, {
									marginBlockStart: '6',
									maxWidth: '34rem',
									textWrap: 'pretty',
								})}
							>
								公開している外部アカウントとサイト内ページの一覧です。連絡先は /contact
								に掲載している verified channel を参照してください。
							</p>
						</div>
						<div className={css({ textAlign: { lg: 'end' } })}>
							<p className={displayFigure} aria-hidden="true">
								{total}
							</p>
							<p className={css({ ...noteMonoSm, marginBlockStart: '3' })}>
								entries · {visibleGroups.length} groups
							</p>
						</div>
					</div>
				</Container>
			</header>

			<main id="main">
				{visibleGroups.length === 0 ? (
					<section className={spread}>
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
						<GroupSpread key={group.id} group={group} index={index + 1} spreadNo={index + 1} />
					))
				)}
			</main>
		</>
	);
}

function GroupSpread({
	group,
	index,
	spreadNo,
}: { group: AboutLinkGroup; index: number; spreadNo: number }) {
	const icon = GROUP_ICONS[group.id] ?? FALLBACK_GROUP_ICON;
	return (
		<section
			className={spread}
			aria-labelledby={`links-group-${group.id}`}
			data-testid={`links-group-${group.id}`}
		>
			<Container>
				<span className={spreadTag}>
					SP.{String(spreadNo).padStart(2, '0')} / {group.labelEn.toUpperCase()}
				</span>
				<div
					className={css({
						display: 'grid',
						gridTemplateColumns: { base: '1fr', lg: '3fr 9fr' },
						gap: { base: '6', lg: '10' },
					})}
				>
					<div>
						<p
							className={cx(
								displayFigure,
								css({ fontSize: { base: '5xl', lg: '7xl' }, color: 'text.muted' }),
							)}
							aria-hidden="true"
						>
							{String(index).padStart(2, '0')}
						</p>
						<h2
							id={`links-group-${group.id}`}
							className={css(pageTitleFlush, {
								marginBlockStart: '3',
								fontSize: { base: '2xl', lg: '4xl' },
							})}
						>
							<span className={css({ display: 'inline-flex', alignItems: 'center', gap: '3' })}>
								<MaterialSymbol d={icon} size={20} />
								{group.label}
							</span>
						</h2>
						<p className={css({ ...noteMonoSm, marginBlockStart: '3' })}>
							{group.links.length} entries
						</p>
					</div>
					<ul className={css({ listStyle: 'none', margin: '0', padding: '0' })}>
						{group.links.map((link) => (
							<LinkEntry key={link.id} link={link} />
						))}
					</ul>
				</div>
			</Container>
		</section>
	);
}

function LinkEntry({ link }: { link: AboutLink }) {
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
					paddingBlock: '5',
					textDecoration: 'none',
					color: 'inherit',
					alignItems: 'baseline',
					_hover: { background: 'bg.surface' },
					_focusVisible: focusRing,
				})}
			>
				<span>
					<span
						lang="ja"
						className={css({
							fontFamily: 'heading',
							fontSize: { base: 'lg', lg: 'xl' },
							fontWeight: '700',
							color: 'text.default',
						})}
					>
						{link.title}
					</span>
					<span
						lang="en"
						className={css({ ...noteMonoSm, display: 'block', marginBlockStart: '1' })}
					>
						{link.description}
						{host ? ` · ${host}` : ''}
					</span>
				</span>
				<span
					className={css({
						fontFamily: 'mono',
						fontSize: { base: 'sm', lg: 'md' },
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

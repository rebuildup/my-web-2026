import { css, cx } from '../../../styled-system/css';
import { EditorialIndex } from '../../editorial/primitives/EditorialIndex';
import { Stack, listResetClassName } from '../../editorial/primitives/Flow';
import { Grid } from '../../editorial/primitives/Grid';
import { MaterialSymbol } from '../../editorial/primitives/MaterialSymbol';
import { PageHero } from '../../editorial/primitives/PageHero';
import { PageSection } from '../../editorial/primitives/PageSection';
import { SectionHeading } from '../../editorial/primitives/SectionHeading';
import { SkipLink } from '../../editorial/primitives/SkipLink';
import {
	CODE_BRACKETS_PATH,
	COMPUTER_PATH,
	PERSON_PATH,
	PUBLIC_PATH,
	SPORTS_ESPORTS_PATH,
} from '../../editorial/primitives/material-symbol-paths';
import { focusRing, inlineIconRow } from '../../editorial/primitives/shared-styles';
import { LeaderCountdown, MarqueeWord } from '../../editorial/screening';
import { ABOUT_LINK_GROUPS, type AboutLinkGroup } from '../links';

/**
 * `/links` page composition (Issue #390).
 *
 * Presentation only — the inventory lives in `src/about/links.ts`
 * and reaches the page through the route, never through a fetch.
 *
 * Layout mirrors `/contact`: skip link → hero → one section per
 * link group → a closing note that points contact-shaped requests
 * at `/contact` (the page deliberately carries no e-mail address —
 * Issue #390 keeps private channels out of this surface).
 *
 * The component renders whatever `groups` it is given — the route
 * adapter passes the committed `ABOUT_LINK_GROUPS`. A group with no
 * links is not rendered at all, and when NOTHING is publishable the
 * page renders an honest empty message rather than an empty frame
 * (same contract as `SkillsList` / `CareerTimeline`).
 */
export interface LinksPageProps {
	readonly groups: readonly AboutLinkGroup[];
}

/**
 * The directory's own group index with link counts.
 *
 * Issue #1163 — the entry's right column. The groups are the page's
 * own division, so the index says how the shelf is arranged.
 */
function LinksIndex({ groups }: { readonly groups: readonly AboutLinkGroup[] }) {
	return (
		<EditorialIndex
			ariaLabel="Groups"
			items={groups.map((group, index) => ({
				href: `#links-group-${group.id}`,
				number: String(index + 1).padStart(2, '0'),
				label: group.label,
				meta: `${group.links.length} 件`,
			}))}
		/>
	);
}

export function LinksPage({ groups }: LinksPageProps) {
	const visibleGroups = groups.filter((group) => group.links.length > 0);
	return (
		<>
			<SkipLink />
			{/* Issue #1163 — the right column carries the directory's own
			    groups with their counts, so the reader knows how the list
			    is divided before scrolling it. */}
			<PageHero
				labelledBy="links-hero-title"
				eyebrow="my-web-2026 · /links"
				title="リンク集 / Links"
				description="公開している外部アカウントとサイト内ページの一覧です。連絡先は /contact に掲載している verified channel を参照してください。"
				asideLabel="Groups"
				aside={<LinksIndex groups={visibleGroups} />}
			/>
			<main id="main">
				{visibleGroups.length === 0 ? (
					<LinksEmptyState />
				) : (
					visibleGroups.map((group, index) => (
						<LinkGroupSection key={group.id} group={group} index={index + 1} />
					))
				)}
				{/* Issue #1266 design expansion — the directory ends the
				    way a programme ends: a "fin" title card and the
				    leader's countdown, both decorative. */}
				<div
					className={css({
						display: 'flex',
						flexDirection: 'column',
						alignItems: 'center',
						gap: '6',
						paddingBlock: '16',
					})}
				>
					<MarqueeWord>Fin</MarqueeWord>
					<LeaderCountdown seed={61} />
				</div>
			</main>
		</>
	);
}

function LinksEmptyState() {
	return (
		<PageSection labelledBy="links-empty-title" separator>
			<h2
				id="links-empty-title"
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
			<p
				lang="ja"
				className={css({
					margin: '0',
					marginBlockStart: '4',
					fontFamily: 'sans',
					fontSize: 'md',
					lineHeight: '1.6',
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
		</PageSection>
	);
}

/**
 * One glyph per link group (Issue #1298 — the audit's 「グループ別の
 * 視覚的手がかりなし」 finding): the directory is generic, so each
 * section heading carries the group's own mark. `PUBLIC_PATH` is the
 * fallback for a group nobody has classified yet. Real favicon
 * fetches were rejected: they would add a third-party image request
 * per row for a page whose contract is "committed inventory only".
 */
const GROUP_ICONS: Readonly<Record<string, string>> = {
	site: COMPUTER_PATH,
	accounts: PERSON_PATH,
	development: CODE_BRACKETS_PATH,
	games: SPORTS_ESPORTS_PATH,
};

const FALLBACK_GROUP_ICON = PUBLIC_PATH;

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

function LinkGroupSection({ group, index }: { group: AboutLinkGroup; index: number }) {
	const icon = GROUP_ICONS[group.id] ?? FALLBACK_GROUP_ICON;
	// Issue #1266 design-fix — the four groups no longer share one
	// composition. A group whose rows never leave the site is the
	// directory's own doorway index and renders at entrance scale
	// (numbered, display-size titles); every other group is an
	// external account ledger and renders as a dense name+account
	// index with the destination de-emphasized to a mono host.
	const internal = group.links.every((link) => !link.external);
	return (
		<PageSection labelledBy={`links-group-${group.id}`} separator>
			<SectionHeading
				id={`links-group-${group.id}`}
				eyebrow={
					<span className={css(inlineIconRow)}>
						<MaterialSymbol d={icon} size={14} />
						{`${String(index).padStart(2, '0')} — ${group.labelEn}`}
					</span>
				}
				title={group.label}
				variant="default"
			/>
			{internal ? <SiteEntranceList group={group} /> : <ExternalAccountIndex group={group} />}
		</PageSection>
	);
}

/**
 * The on-site group as entrance doors (Issue #1266 design-fix):
 * each internal destination is a numbered, display-size row — the
 * way a programme lists its auditoriums before the show. No
 * sprocket rails and no credit-line hairlines: this group is the
 * page's own wayfinding, so it gets the biggest type on the page.
 */
function SiteEntranceList({ group }: { group: AboutLinkGroup }) {
	return (
		<Stack
			as="ul"
			gap="0"
			data-testid={`links-group-${group.id}`}
			className={cx(
				listResetClassName,
				css({ borderBlockEnd: '1px solid {colors.border.subtle}' }),
			)}
		>
			{group.links.map((link, linkIndex) => (
				<li key={link.id}>
					<a
						href={link.url}
						className={css({
							display: 'flex',
							alignItems: 'baseline',
							flexWrap: 'wrap',
							gap: '3',
							paddingBlock: '5',
							borderBlockStart: '1px solid {colors.border.subtle}',
							color: 'inherit',
							textDecoration: 'none',
							_hover: {
								'& [data-entrance-title]': {
									textDecoration: 'underline',
									textUnderlineOffset: '0.12em',
									textDecorationThickness: '2px',
								},
							},
							_focusVisible: focusRing,
						})}
					>
						<span
							aria-hidden="true"
							className={css({
								fontFamily: 'mono',
								fontSize: 'sm',
								letterSpacing: '0.08em',
								color: 'text.muted',
								flexShrink: '0',
							})}
						>
							{String(linkIndex + 1).padStart(2, '0')}
						</span>
						<span
							data-entrance-title
							className={css({
								fontFamily: 'heading',
								fontSize: { base: 'xl', md: '2xl' },
								fontWeight: '700',
								lineHeight: '1.2',
								letterSpacing: '-0.01em',
								color: 'text.default',
							})}
						>
							{link.title}
						</span>
						<span
							className={css({
								fontFamily: 'sans',
								fontSize: 'sm',
								color: 'text.muted',
							})}
						>
							— {link.description}
						</span>
						<span
							aria-hidden="true"
							className={css({
								marginInlineStart: 'auto',
								fontFamily: 'sans',
								fontSize: 'lg',
								color: 'text.muted',
							})}
						>
							→
						</span>
					</a>
				</li>
			))}
		</Stack>
	);
}

/**
 * The external groups as a dense account index (Issue #1266
 * design-fix): two columns of compact ledger rows — service name,
 * the account handle it resolves to, and only the bare host of the
 * destination in quiet mono at the row's end. The full URL stays in
 * the href; what the eye reads is "who / where", not "how".
 */
function ExternalAccountIndex({ group }: { group: AboutLinkGroup }) {
	return (
		<Grid
			as="ul"
			columns={2}
			gap="0"
			columnGap="10"
			data-testid={`links-group-${group.id}`}
			className={cx(
				listResetClassName,
				css({ borderBlockEnd: '1px solid {colors.border.subtle}' }),
			)}
		>
			{group.links.map((link) => {
				const host = linkHost(link.url);
				return (
					<li
						key={link.id}
						className={css({
							paddingBlock: '2',
							borderBlockStart: '1px solid {colors.border.subtle}',
							minWidth: '0',
						})}
					>
						<a
							href={link.url}
							{...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
							className={css({
								display: 'flex',
								alignItems: 'baseline',
								flexWrap: 'wrap',
								gap: '2',
								minWidth: '0',
								color: 'inherit',
								textDecoration: 'none',
								_hover: {
									'& [data-index-title]': {
										textDecoration: 'underline',
										textUnderlineOffset: '0.14em',
									},
								},
								_focusVisible: focusRing,
							})}
						>
							<span
								data-index-title
								className={css({
									fontFamily: 'sans',
									fontSize: 'md',
									fontWeight: '600',
									lineHeight: '1.5',
									color: 'text.default',
									flexShrink: '0',
								})}
							>
								{link.title}
							</span>
							<span
								className={css({
									fontFamily: 'sans',
									fontSize: 'sm',
									color: 'text.muted',
									minWidth: '0',
								})}
							>
								— {link.description}
							</span>
							{host ? (
								<span
									className={css({
										marginInlineStart: 'auto',
										fontFamily: 'mono',
										fontSize: 'xs',
										letterSpacing: '0.02em',
										color: 'text.muted',
										flexShrink: '0',
									})}
								>
									{host}
								</span>
							) : null}
						</a>
					</li>
				);
			})}
		</Grid>
	);
}

const inlineLinkStyle = css({
	color: 'text.accent',
	textDecoration: 'underline',
	textUnderlineOffset: '0.18em',
});

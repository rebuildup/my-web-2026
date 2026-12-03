import { Fragment } from 'react';
import { css, cx } from '../../../styled-system/css';
import { Container } from '../../editorial/primitives/Container';
import { EditorialIndex } from '../../editorial/primitives/EditorialIndex';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/Flow';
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
import { focusRing } from '../../editorial/primitives/shared-styles';
import { CueTag, LeaderCountdown, MarqueeWord, SceneBreak } from '../../editorial/screening';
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
	// Issue #1266 design-expansion round 2 (g03 review) — the page is
	// TWO compositions, not four identical sections: groups whose rows
	// never leave the site are the site's own entrances and render as
	// a display-type doorway band straight under the hero; every other
	// group is reference inventory and renders as a dense multi-column
	// index under one section heading. The entrance-vs-index difference
	// reads from scale and whitespace before any heading is read.
	const entranceGroups = visibleGroups.filter((group) =>
		group.links.every((link) => !link.external),
	);
	const indexGroups = visibleGroups.filter((group) => group.links.some((link) => link.external));
	/* Issue #1266 round-6 (g03) — the hero's group index numbers
	   EVERY visible group in page order; the body must print the
	   SAME ordinal on the matching band or a skimming reader
	   cannot land on the group the index named. One map, shared
	   by both compositions. */
	const groupNumbers = new Map(visibleGroups.map((group, index) => [group.id, index + 1]));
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
					<>
						{entranceGroups.length > 0 ? (
							<nav aria-label="On this site">
								<Container className={css({ paddingBlock: '10' })}>
									<Stack gap="0">
										{entranceGroups.map((group) => (
											<EntranceGroup
												key={group.id}
												group={group}
												number={groupNumbers.get(group.id) ?? 0}
											/>
										))}
									</Stack>
								</Container>
							</nav>
						) : null}
						{indexGroups.length > 0 ? (
							<PageSection labelledBy="links-index-heading" separator>
								<CueTag
									index={1}
									label="Elsewhere"
									timecodeSeed={62}
									className={css({ marginBlockEnd: '4' })}
								/>
								<SectionHeading
									id="links-index-heading"
									eyebrow="External index"
									title="外部リンク / Elsewhere"
									titleEn="Accounts, development & more"
									description="公開している外部アカウントと開発・ゲームの足跡。行は参照用の索引で、サイト内の主要な行き先は上の入口にあります。"
								/>
								{/* Issue #1266 round-3 (g03) — the external
								    groups ARE the page's structure now: each
								    group is one band — its heading holds the
								    left rail, its link rows the right. Round-5
								    (g03) differentiates the bands themselves:
								    heading size, inline start and the air
								    above each group all differ, so the three
								    entrances are findable before any label
								    is read. */}
								<Stack gap="0" className={css({ marginBlockStart: '8' })}>
									{indexGroups.map((group, groupIndex) => (
										<Fragment key={group.id}>
											{/* Issue #1266 design-fix round 5 (g03) —
											    each group changeover is a scene
											    turn: a band marks where one
											    destination shelf ends and the
											    next begins, so アカウント /
											    開発 / ゲーム read as three
											    programmes, not one ruled list. */}
											{groupIndex > 0 ? (
												<SceneBreak
													scene={groupIndex + 2}
													label={group.labelEn}
													timecodeSeed={70 + groupIndex}
												/>
											) : null}
											{/* Issue #1266 round-10 (g03) — the
											    unified band is differentiated
											    again, but by the review's own
											    grammar: heading SIZE,
											    WHITESPACE and COLUMN
											    PLACEMENT differ per group,
											    while the link rows keep one
											    comparable format. Each
											    group's heading is STICKY, so
											    the category the hero index
											    named stays visible for the
											    whole scroll through its
											    rows. */}
											<IndexGroupSection
												group={group}
												number={groupNumbers.get(group.id) ?? 0}
												variant={INDEX_GROUP_VARIANTS[groupIndex % INDEX_GROUP_VARIANTS.length]}
											/>
										</Fragment>
									))}
								</Stack>
							</PageSection>
						) : null}
					</>
				)}
				{/* Issue #1266 design expansion — the directory ends the
				    way a programme ends: a "fin" title card and the
				    leader's countdown, both decorative. */}
				{/* Issue #1266 round-3 (g03) — the FIN card steps back:
				    smaller ghost type and tighter air, so the directory
				    ends quietly instead of upstaging the link rows. */}
				<div
					className={css({
						display: 'flex',
						flexDirection: 'column',
						alignItems: 'center',
						gap: '3',
						paddingBlock: '6',
					})}
				>
					<MarqueeWord subdued>Fin</MarqueeWord>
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

/**
 * An all-internal group as ENTRANCE doors (Issue #1266
 * design-expansion round 2, g03 review): each destination is a
 * numbered row set at display scale with a full beat of whitespace
 * above and below — the way a programme lists its auditoriums before
 * the show. No section heading, no hairline ledger: this band IS the
 * page's first answer, so it carries the biggest type and the most
 * air. The `links-group-<id>` anchor stays on the wrapper so the
 * hero's group index still lands here.
 */
function EntranceGroup({ group, number }: { group: AboutLinkGroup; number: number }) {
	const icon = GROUP_ICONS[group.id] ?? FALLBACK_GROUP_ICON;
	return (
		<div id={`links-group-${group.id}`} className={css({ minWidth: '0' })}>
			{/* When more than one entrance group ever exists, its label
			    rides the same quiet eyebrow grammar the index groups
			    use — never a second hero. */}
			<p
				className={css({
					display: 'flex',
					alignItems: 'center',
					gap: '2',
					margin: '0',
					marginBlockEnd: '2',
					fontFamily: 'mono',
					fontSize: 'xs',
					letterSpacing: '0.14em',
					textTransform: 'uppercase',
					color: 'text.muted',
				})}
			>
				<MaterialSymbol d={icon} size={14} />
				{/* Issue #1266 round-6 (g03) — the entrance band prints
				    the SAME ordinal the hero's group index assigned,
				    so "02 — accounts" in the index lands on a band
				    that says 02. */}
				<span aria-hidden="true" className={css({ color: 'text.muted' })}>
					{String(number).padStart(2, '0')} —{' '}
				</span>
				{/* Issue #1266 round-4 (g03) — the entrance band names
				    the group in the SAME bilingual form the hero's
				    group index and the external bands use, so the
				    top index and the body can never drift apart. */}
				<span lang="ja">{group.label}</span>
				<span lang="en"> / {group.labelEn}</span>
			</p>
			<ul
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
								gap: '4',
								paddingBlock: '8',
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
									fontSize: 'md',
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
									fontSize: { base: '3xl', lg: '5xl' },
									fontWeight: '700',
									lineHeight: '1.1',
									letterSpacing: '-0.02em',
									color: 'text.default',
								})}
							>
								{link.title}
							</span>
							<span
								className={css({
									fontFamily: 'sans',
									fontSize: 'md',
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
									fontSize: 'xl',
									color: 'text.muted',
								})}
							>
								→
							</span>
						</a>
					</li>
				))}
			</ul>
		</div>
	);
}

/**
 * One external group as a directory BAND (Issue #1266, g03 —
 * grammar history below).
 *
 * Every variant keeps the same contract: the h3 carries the
 * `links-group-<id>` anchor the hero's group index links to, the
 * ordinal printed beside the icon is the number the index assigned,
 * and `ExternalAccountIndex` renders the same name / handle /
 * domain row format so links stay comparable across groups.
 *
 * Round-7 gave each group its own composition (rail / masthead /
 * airy); round-9 collapsed them into one band grammar and its
 * review still read THIN — uniform rows with only a scene band
 * between them. Round-10 restores differentiation on the review's
 * own terms: heading size, whitespace and column placement differ
 * per group (see `INDEX_GROUP_VARIANTS`), the row format stays
 * shared, and every group's heading pins while its rows scroll so
 * the hero index's category is always identifiable.
 */
/**
 * The three group compositions (Issue #1266 round-10, g03), cycled
 * in page order: `rail` keeps the heading in a left column beside
 * the rows, `masthead` lifts the heading to a full-width band above
 * them, `end` moves the rail to the right edge. Heading size,
 * whitespace and column placement all differ — that is the review's
 * differentiation grammar — while `ExternalAccountIndex` keeps ONE
 * row format so links stay comparable across groups.
 */
const INDEX_GROUP_VARIANTS = ['rail', 'masthead', 'end'] as const;
type IndexGroupVariant = (typeof INDEX_GROUP_VARIANTS)[number];

/**
 * The persistent group marker: the heading pins to the top of the
 * viewport while its own rows scroll past, on the section's ground
 * colour so nothing shows through. `top: 0` is safe — `/links` has
 * no fixed site chrome above it.
 */
const stickyMarkerStyle = css({
	position: 'sticky',
	top: '0',
	zIndex: '1',
	backgroundColor: 'bg.canvas',
	paddingBlock: '3',
});

function IndexGroupSection({
	group,
	number,
	variant,
}: {
	group: AboutLinkGroup;
	number: number;
	variant: IndexGroupVariant;
}) {
	const icon = GROUP_ICONS[group.id] ?? FALLBACK_GROUP_ICON;
	const headingBody = (
		<>
			<span aria-hidden="true" className={css({ color: 'text.muted' })}>
				{String(number).padStart(2, '0')}
			</span>
			<MaterialSymbol d={icon} size={16} />
			<span lang="ja">{group.label}</span>
			<span lang="en" className={css({ color: 'text.muted' })}>
				{' '}
				/ {group.labelEn}
			</span>
		</>
	);
	const countLine = (
		<p
			className={css({
				margin: '0',
				marginBlockStart: '2',
				fontFamily: 'mono',
				fontSize: 'xs',
				letterSpacing: '0.04em',
				color: 'text.muted',
			})}
		>
			{group.links.length} links
		</p>
	);
	const heading = (size: 'md' | 'lg' | 'xl') => (
		<h3
			className={css({
				display: 'flex',
				alignItems: 'center',
				flexWrap: 'wrap',
				gap: '2',
				margin: '0',
				fontFamily: 'mono',
				fontSize: { base: 'md', lg: size },
				fontWeight: size === 'xl' ? '700' : '500',
				letterSpacing: size === 'xl' ? '0.1em' : '0.14em',
				textTransform: 'uppercase',
				color: 'text.default',
			})}
		>
			{headingBody}
		</h3>
	);
	/* `rail` — the left-rail band: compact mono heading beside the
	       rows, the roomiest beat of the three. */
	if (variant === 'rail') {
		return (
			<div
				id={`links-group-${group.id}`}
				className={css({
					display: 'grid',
					gridTemplateColumns: { base: '1fr', lg: 'minmax(0, 15rem) minmax(0, 1fr)' },
					columnGap: '10',
					rowGap: '4',
					alignItems: 'start',
					paddingBlock: '10',
					minWidth: '0',
				})}
			>
				{/* The grid item stretches the full row height so the
				    sticky child inside has somewhere to travel. */}
				<div className={css({ alignSelf: 'stretch', minWidth: '0' })}>
					<div className={stickyMarkerStyle}>
						{heading('lg')}
						{countLine}
					</div>
				</div>
				<ExternalAccountIndex group={group} />
			</div>
		);
	}
	/* `masthead` — the full-width band: the biggest heading on the
	       page, its own air above and below, rows underneath. While
	       its rows scroll the band itself stays pinned — the
	       strongest persistent marker of the three. */
	if (variant === 'masthead') {
		return (
			<div
				id={`links-group-${group.id}`}
				className={css({
					paddingBlock: '14',
					minWidth: '0',
				})}
			>
				<div
					className={cx(
						stickyMarkerStyle,
						css({
							paddingBlock: '4',
							borderBlockEndWidth: '1px',
							borderBlockEndStyle: 'solid',
							borderBlockEndColor: 'border.subtle',
							marginBlockEnd: '6',
						}),
					)}
				>
					<Cluster gap="3" align="baseline">
						{heading('xl')}
						<span className={css({ marginInlineStart: 'auto' })}>{countLine}</span>
					</Cluster>
				</div>
				<ExternalAccountIndex group={group} />
			</div>
		);
	}
	/* `end` — the trailing rail: rows take the wide column FIRST,
	       the compact heading pins on the right edge. */
	return (
		<div
			id={`links-group-${group.id}`}
			className={css({
				display: 'grid',
				gridTemplateColumns: { base: '1fr', lg: 'minmax(0, 1fr) minmax(0, 15rem)' },
				columnGap: '10',
				rowGap: '4',
				alignItems: 'start',
				paddingBlock: '8',
				minWidth: '0',
			})}
		>
			<div
				className={css({ alignSelf: 'stretch', minWidth: '0', gridColumn: { base: '1', lg: '2' } })}
			>
				<div className={stickyMarkerStyle}>
					{heading('md')}
					{countLine}
				</div>
			</div>
			<div className={css({ gridColumn: { base: '1', lg: '1' }, minWidth: '0' })}>
				<ExternalAccountIndex group={group} />
			</div>
		</div>
	);
}

/**
 * The external group's link rows as an aligned directory (Issue
 * #1266 round-3, g03): every row is the same three-column grid —
 * name · handle · domain — so the eye scans one column for the
 * service, one for the account and one for the destination host
 * instead of re-parsing a proportional line per row. The full URL
 * stays in the href; what the eye reads is "who / where", not
 * "how". One density for every group (round-9): the directory is
 * a reference index, not a poster.
 */
function ExternalAccountIndex({ group }: { group: AboutLinkGroup }) {
	return (
		<ul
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
							minWidth: '0',
							borderBlockStart: '1px solid {colors.border.subtle}',
						})}
					>
						<a
							href={link.url}
							{...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
							className={css({
								display: 'grid',
								gridTemplateColumns: {
									base: '1fr',
									sm: 'minmax(0, 11rem) minmax(0, 1fr) auto',
								},
								columnGap: '4',
								rowGap: '1',
								alignItems: 'baseline',
								paddingBlock: '3',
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
									minWidth: '0',
								})}
							>
								{link.title}
							</span>
							<span
								className={css({
									fontFamily: 'sans',
									fontSize: 'sm',
									lineHeight: '1.5',
									color: 'text.muted',
									minWidth: '0',
								})}
							>
								{link.description}
							</span>
							{host ? (
								<span
									className={css({
										fontFamily: 'mono',
										fontSize: 'xs',
										letterSpacing: '0.02em',
										color: 'text.muted',
										justifySelf: 'end',
										whiteSpace: 'nowrap',
									})}
								>
									{host}
								</span>
							) : null}
						</a>
					</li>
				);
			})}
		</ul>
	);
}

const inlineLinkStyle = css({
	color: 'text.accent',
	textDecoration: 'underline',
	textUnderlineOffset: '0.18em',
});

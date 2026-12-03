import { Fragment } from 'react';
import { css, cx } from '../../../styled-system/css';
import { Container } from '../../editorial/primitives/Container';
import { EditorialIndex } from '../../editorial/primitives/EditorialIndex';
import { Stack, listResetClassName } from '../../editorial/primitives/Flow';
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
											{/* Issue #1266 round-7 (g03) — the three
											    external groups no longer share one
											    band grammar: the first keeps the
											    rail-and-ledger directory, the
											    second lifts its heading to a
											    full-width masthead over denser
											    rows, and the last opens on air —
											    heading position, row density and
											    the beat above each group all
											    differ, while the name · handle ·
											    domain alignment stays. */}
											<IndexGroupSection
												group={group}
												index={groupIndex}
												number={groupNumbers.get(group.id) ?? 0}
												variant={groupIndex === 0 ? 'rail' : groupIndex === 1 ? 'masthead' : 'airy'}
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
 * One external group as a directory BAND (Issue #1266 round-3,
 * g03 review): the group's heading holds the left rail — icon,
 * bilingual label, link count — while the link rows take the right
 * and align into name / handle / domain columns. The h3 keeps the
 * `links-group-<id>` anchor the hero's group index links to; the
 * section-level h2 above owns the page outline.
 *
 * Issue #1266 round-6 (g03) — the round-5 stagger (per-group
 * inline offsets and stepped heading sizes) is REMOVED: it broke
 * the very pairing the review asks for. Every band now shares ONE
 * rail width, ONE heading step and ONE beat of air, so the left
 * category heading and the right link rows read as a single
 * addressable unit — and the ordinal printed beside the icon is
 * the same number the hero's group index assigned.
 */
/**
 * The three external-group compositions (Issue #1266 round-7, g03).
 *
 * The round-6 bands were uniform — same rail, same heading step,
 * same row padding — so アカウント / 開発 / ゲーム read as one
 * ruled list the review could only navigate by label. Each group
 * now owns a different grammar while the row's three-column
 * alignment (name · handle · domain) stays identical:
 *
 *   - `rail`    — the directory band: heading in the left rail,
 *                 rows at standard density (accounts).
 *   - `masthead`— the heading lifts to a full-width display line
 *                 ABOVE the rows, which tighten to a denser ledger
 *                 (development).
 *   - `airy`    — a quiet eyebrow heading and rows given room to
 *                 breathe, the sparsest group read as a short
 *                 programme note rather than a ledger (games).
 */
type IndexGroupVariant = 'rail' | 'masthead' | 'airy';

function IndexGroupSection({
	group,
	index,
	number,
	variant,
}: {
	group: AboutLinkGroup;
	index: number;
	number: number;
	variant: IndexGroupVariant;
}) {
	if (variant === 'masthead') {
		return <MastheadGroupSection group={group} number={number} />;
	}
	if (variant === 'airy') {
		return <AiryGroupSection group={group} number={number} />;
	}
	return <RailGroupSection group={group} index={index} number={number} />;
}

/** The shared heading facts every variant prints identically. */
function groupHeadingParts(group: AboutLinkGroup, number: number) {
	return { ordinal: String(number).padStart(2, '0'), count: `${group.links.length} links` };
}

/** `rail` — heading in the left rail, rows at standard density. */
function RailGroupSection({
	group,
	index,
	number,
}: {
	group: AboutLinkGroup;
	index: number;
	number: number;
}) {
	const icon = GROUP_ICONS[group.id] ?? FALLBACK_GROUP_ICON;
	const { ordinal, count } = groupHeadingParts(group, number);
	return (
		<div
			id={`links-group-${group.id}`}
			className={css({
				display: 'grid',
				gridTemplateColumns: { base: '1fr', lg: 'minmax(0, 15rem) minmax(0, 1fr)' },
				columnGap: '10',
				rowGap: '4',
				alignItems: 'start',
				paddingBlock: '8',
				minWidth: '0',
			})}
		>
			<div className={css({ minWidth: '0' })}>
				<h3
					className={css({
						display: 'flex',
						alignItems: 'center',
						gap: '2',
						margin: '0',
						fontFamily: 'mono',
						fontSize: { base: 'md', lg: 'lg' },
						fontWeight: '500',
						letterSpacing: '0.14em',
						textTransform: 'uppercase',
						color: index === 0 ? 'text.default' : 'text.muted',
					})}
				>
					<span aria-hidden="true" className={css({ color: 'text.muted' })}>
						{ordinal}
					</span>
					<MaterialSymbol d={icon} size={index === 0 ? 18 : 14} />
					{group.label}
					<span lang="en" className={css({ color: 'text.muted' })}>
						{' '}
						/ {group.labelEn}
					</span>
				</h3>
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
					{count}
				</p>
			</div>
			<ExternalAccountIndex group={group} density="standard" />
		</div>
	);
}

/**
 * `masthead` — the heading leaves the rail and becomes a full-width
 * display line over the rows; the ledger underneath runs denser
 * (tighter row padding) so the group reads as a different document
 * from the directory band above it.
 */
function MastheadGroupSection({
	group,
	number,
}: {
	group: AboutLinkGroup;
	number: number;
}) {
	const icon = GROUP_ICONS[group.id] ?? FALLBACK_GROUP_ICON;
	const { ordinal, count } = groupHeadingParts(group, number);
	return (
		<div id={`links-group-${group.id}`} className={css({ minWidth: '0' })}>
			<h3
				className={css({
					display: 'flex',
					alignItems: 'baseline',
					flexWrap: 'wrap',
					gap: '3',
					margin: '0',
					paddingBlock: '4',
					borderBlockStartWidth: '1px',
					borderBlockStartStyle: 'solid',
					borderBlockStartColor: 'border.strong',
					fontFamily: 'heading',
					fontSize: { base: 'xl', lg: '2xl' },
					fontWeight: '700',
					letterSpacing: '-0.01em',
					lineHeight: '1.2',
					color: 'text.default',
				})}
			>
				<span aria-hidden="true" className={css({ color: 'text.muted' })}>
					{ordinal}
				</span>
				<MaterialSymbol d={icon} size={22} />
				<span lang="ja">{group.label}</span>
				<span
					lang="en"
					className={css({
						fontFamily: 'mono',
						fontSize: { base: 'sm', lg: 'md' },
						fontWeight: '500',
						letterSpacing: '0.08em',
						color: 'text.muted',
					})}
				>
					/ {group.labelEn}
				</span>
				<span
					className={css({
						marginInlineStart: 'auto',
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.04em',
						color: 'text.muted',
					})}
				>
					{count}
				</span>
			</h3>
			<ExternalAccountIndex group={group} density="dense" />
		</div>
	);
}

/**
 * `airy` — the sparsest group: a quiet eyebrow heading and rows set
 * with the most air on the page, so three links read as a short
 * programme note, not a ledger squeezed to match the others.
 */
function AiryGroupSection({
	group,
	number,
}: {
	group: AboutLinkGroup;
	number: number;
}) {
	const icon = GROUP_ICONS[group.id] ?? FALLBACK_GROUP_ICON;
	const { ordinal, count } = groupHeadingParts(group, number);
	return (
		<div
			id={`links-group-${group.id}`}
			className={css({
				display: 'grid',
				gridTemplateColumns: { base: '1fr', lg: 'minmax(0, 15rem) minmax(0, 1fr)' },
				columnGap: '10',
				rowGap: '6',
				alignItems: 'start',
				paddingBlock: '14',
				minWidth: '0',
			})}
		>
			<div className={css({ minWidth: '0' })}>
				<p
					className={css({
						display: 'flex',
						alignItems: 'center',
						gap: '2',
						margin: '0',
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.14em',
						textTransform: 'uppercase',
						color: 'text.muted',
					})}
				>
					<span aria-hidden="true">{ordinal}</span>
					<MaterialSymbol d={icon} size={14} />
					<span lang="ja">{group.label}</span>
					<span lang="en">/ {group.labelEn}</span>
				</p>
				<p
					className={css({
						margin: '0',
						marginBlockStart: '3',
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.04em',
						color: 'text.muted',
					})}
				>
					{count}
				</p>
			</div>
			<ExternalAccountIndex group={group} density="airy" />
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
 * "how".
 */
function ExternalAccountIndex({
	group,
	density = 'standard',
}: {
	group: AboutLinkGroup;
	/**
	 * Issue #1266 round-7 (g03) — the row's three-column alignment is
	 * identical across densities; only the air inside each row
	 * changes, so a group's composition can differ without the
	 * name · handle · domain comparison breaking.
	 */
	density?: 'standard' | 'dense' | 'airy';
}) {
	const rowPadding = density === 'dense' ? '2' : density === 'airy' ? '5' : '3';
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
								paddingBlock: rowPadding,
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

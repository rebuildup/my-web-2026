import { css, cx } from '../../../styled-system/css';
import { EditorialIndex } from '../../editorial/primitives/blocks/EditorialIndex.tsx';
import { PageHero } from '../../editorial/primitives/blocks/PageHero.tsx';
import { PageSection } from '../../editorial/primitives/blocks/PageSection.tsx';
import { SectionHeading } from '../../editorial/primitives/blocks/SectionHeading.tsx';
import { SkipLink } from '../../editorial/primitives/blocks/SkipLink.tsx';
import { Container } from '../../editorial/primitives/layout/Container.tsx';
import { Stack, listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol.tsx';
import {
	CODE_BRACKETS_PATH,
	COMPUTER_PATH,
	PERSON_PATH,
	PUBLIC_PATH,
	SPORTS_ESPORTS_PATH,
} from '../../editorial/primitives/media/materialSymbolPaths.ts';
import { focusRing } from '../../editorial/primitives/type/shared-styles.ts';
import {
	ArchivalStamp,
	CueTag,
	LeaderCountdown,
	MarqueeWord,
	PerforationRails,
	TimecodeChip,
} from '../../editorial/screening';
import type { AboutLink, AboutLinkGroup } from '../profile/links.ts';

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
				/* Issue #1266 round-12 (g03) — the index row and the
				   body band heading are ONE type: ordinal · bilingual
				   label · `N 件` count. The index prints the same
				   label pair the band heading does, so a group named
				   at the top reads identically where it lands. */
				label: `${group.label} / ${group.labelEn}`,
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
	/* Issue #1266 round-14 (g03) — the external list is ONE
	   programme cut into reels: each reel numbers its rows
	   continuously across the section so a reader landing
	   mid-list can see both the reel they are in and how far
	   the programme has run. `entryStart` is the running count
	   of external entries before this group. */
	const externalEntryTotal = indexGroups.reduce((sum, group) => sum + group.links.length, 0);
	const reelEntryStarts = new Map<string, number>();
	let runningEntries = 0;
	for (const group of indexGroups) {
		reelEntryStarts.set(group.id, runningEntries);
		runningEntries += group.links.length;
	}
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
				description="公開している外部アカウントとサイト内ページの一覧です。連絡先は /contact の案内を参照してください。"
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
								{/* Issue #1266 round-3/14 (g03) — the external
								    groups ARE the page's structure now: each
								    group is one programme reel — a film-strip
								    segment whose header (ordinal · bilingual
								    label · count · entry range) announces the
								    section at programme-guide scale, so the
								    three reels are findable before any row
								    is read. */}
								<Stack gap="0" className={css({ marginBlockStart: '8' })}>
									{indexGroups.map((group, groupIndex) => (
										/* Issue #1266 round-14 (g03) — NO black
										   intermission bands between reels: the
										   boundary is whitespace plus the reel
										   header's own scale (large ordinal,
										   bilingual label, count, entry range),
										   and each reel is wrapped in
										   perforation rails so the strip itself
										   marks the changeover. */
										<IndexGroupSection
											key={group.id}
											group={group}
											number={groupNumbers.get(group.id) ?? 0}
											reelIndex={groupIndex}
											reelCount={indexGroups.length}
											entryStart={reelEntryStarts.get(group.id) ?? 0}
											entryTotal={externalEntryTotal}
										/>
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
				に掲載している連絡先を参照してください。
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
 * The programme-board wording each external reel carries — the
 * section-specific ornament the round-14 review asked for. A real
 * programme lists a FEATURE, a SUPPORTING reel and a SHORTS block;
 * the stamp names which one this group is, so the three sections
 * differ before any label is read. Unknown groups get no stamp —
 * the reel header still works without it.
 */
const GROUP_REEL_STAMP: Readonly<Record<string, string>> = {
	accounts: 'Feature',
	development: 'Supporting',
	games: 'Shorts',
};

/**
 * The visit PURPOSE each development destination serves (Issue
 * #1266 round-22, g03). The review read the development reel as
 * "the same thin rows as accounts — the use only appears after the
 * heading is read", so the row itself now leads with what the
 * visitor can DO there: read a technical article, check a contest
 * record, see a profile. The labels restate what each service
 * publishes; a link id nobody has classified falls back to the
 * group's own noun rather than inventing a purpose.
 */
const LINK_PURPOSE: Readonly<Record<string, string>> = {
	zenn: '技術記事',
	qiita: '技術記事',
	atcoder: 'コンテスト記録',
	wantedly: 'プロフィール',
	note: 'エッセイ',
	gitty: 'コード',
};

const DEVELOPMENT_GROUP_FALLBACK_PURPOSE = '記録';

/**
 * The row grammar each external reel speaks (round-22, g03). The
 * film motifs stay, but the SECTION BREAK now carries information:
 * `accounts` reads as a credential ledger (service ↔ identifier,
 * two aligned columns), `development` reads as a purpose index
 * (what you can do there first, the destination second), and every
 * other reel keeps the dense three-column directory. The difference
 * is column role and scale — visible before any heading is read.
 */
type LinkRowKind = 'accounts' | 'development' | 'directory';

function linkRowKind(group: AboutLinkGroup): LinkRowKind {
	if (group.id === 'accounts') return 'accounts';
	if (group.id === 'development') return 'development';
	return 'directory';
}

const pad2 = (value: number) => String(value).padStart(2, '0');

/**
 * One external group as a programme REEL (Issue #1266, g03 —
 * grammar history below).
 *
 * Round-14 (g03) makes the directory itself the programme board:
 * each group is a film-strip segment (`PerforationRails` top and
 * bottom) whose header is set at programme-guide scale — a large
 * display ordinal, the bilingual label as the reel's title, the
 * group's own icon, a mono meta line naming the reel's place in
 * the programme (`REEL 02 OF 03 — ENTRIES 10–18 / 18`) with its
 * section stamp and timecode, and the `N 件` count held at the
 * header's right edge in the same position the hero's group index
 * puts it. Whitespace (`paddingBlock`) plus that header strength —
 * NOT the retired black intermission bands — mark each act break.
 * The rows stay the dense directory `ExternalAccountIndex`
 * renders, now numbered continuously so "how many remain" is
 * readable at a glance.
 */
function IndexGroupSection({
	group,
	number,
	reelIndex,
	reelCount,
	entryStart,
	entryTotal,
}: {
	group: AboutLinkGroup;
	number: number;
	reelIndex: number;
	reelCount: number;
	entryStart: number;
	entryTotal: number;
}) {
	const icon = GROUP_ICONS[group.id] ?? FALLBACK_GROUP_ICON;
	const stamp = GROUP_REEL_STAMP[group.id];
	const entryEnd = entryStart + group.links.length;
	return (
		<div
			id={`links-group-${group.id}`}
			className={css({
				paddingBlock: '12',
				minWidth: '0',
			})}
		>
			<PerforationRails>
				<header
					className={css({
						display: 'flex',
						alignItems: 'flex-end',
						justifyContent: 'space-between',
						flexWrap: 'wrap',
						gap: '6',
						marginBlockEnd: '6',
					})}
				>
					<div
						className={css({
							display: 'flex',
							alignItems: 'baseline',
							gap: '4',
							minWidth: '0',
						})}
					>
						{/* The ordinal is the hero index's own number at
						    display scale — `02`, `03`, `04` — so a reader
						    landing on `#links-group-accounts` sees the
						    same ordinal the index printed. */}
						<span
							aria-hidden="true"
							className={css({
								fontFamily: 'heading',
								fontSize: { base: '5xl', lg: '7xl' },
								fontWeight: '800',
								lineHeight: '0.85',
								letterSpacing: '-0.03em',
								fontVariantNumeric: 'tabular-nums',
								color: 'text.muted',
								flexShrink: '0',
							})}
						>
							{pad2(number)}
						</span>
						<div className={css({ minWidth: '0' })}>
							<h3
								className={css({
									margin: '0',
									fontFamily: 'heading',
									fontSize: { base: '2xl', lg: '4xl' },
									fontWeight: '800',
									lineHeight: '1.08',
									letterSpacing: '-0.02em',
									color: 'text.default',
								})}
							>
								<span lang="ja">{group.label}</span>
								<span
									lang="en"
									className={css({
										fontSize: '0.55em',
										fontWeight: '500',
										color: 'text.muted',
									})}
								>
									{' '}
									/ {group.labelEn}
								</span>
							</h3>
							{/* The programme meta line: which reel this is,
							    which entries it runs, the section stamp and
							    the reel's timecode — all mono fine print. */}
							<p
								className={css({
									display: 'flex',
									alignItems: 'center',
									flexWrap: 'wrap',
									gap: '3',
									margin: '0',
									marginBlockStart: '2',
									fontFamily: 'mono',
									fontSize: 'xs',
									fontWeight: '500',
									letterSpacing: '0.14em',
									textTransform: 'uppercase',
									color: 'text.muted',
								})}
							>
								<MaterialSymbol d={icon} size={14} />
								<span>
									REEL {pad2(reelIndex + 1)} OF {pad2(reelCount)} — ENTRIES {pad2(entryStart + 1)}–
									{pad2(entryEnd)} / {pad2(entryTotal)}
								</span>
								{stamp ? <ArchivalStamp>{stamp}</ArchivalStamp> : null}
								<TimecodeChip seed={70 + reelIndex} />
							</p>
						</div>
					</div>
					{/* The count sits at the header's right edge — the
					    same ordinal · label · count position the hero's
					    group index prints, in the index's own `N 件`
					    phrasing so the two surfaces cannot drift. */}
					<p
						className={css({
							margin: '0',
							paddingBlockEnd: '1',
							fontFamily: 'mono',
							fontSize: { base: 'sm', lg: 'md' },
							fontWeight: '600',
							letterSpacing: '0.08em',
							fontVariantNumeric: 'tabular-nums',
							color: 'text.default',
							whiteSpace: 'nowrap',
						})}
					>
						{group.links.length} 件
					</p>
				</header>
				{/* Round-22 (g03) — the reel's row grammar is chosen by
				    the group's own id, so the section break carries
				    information: accounts pair service with identifier,
				    development leads with the visit purpose. */}
				<ExternalLinkRows group={group} entryStart={entryStart} kind={linkRowKind(group)} />
			</PerforationRails>
		</div>
	);
}

/**
 * One reel's rows in the grammar its group speaks (round-22, g03).
 * `accounts` gets the credential ledger, `development` the
 * purpose-first index, everything else the dense directory.
 */
function ExternalLinkRows({
	group,
	entryStart,
	kind,
}: {
	group: AboutLinkGroup;
	entryStart: number;
	kind: LinkRowKind;
}) {
	if (kind === 'accounts') {
		return <AccountServiceIndex group={group} entryStart={entryStart} />;
	}
	if (kind === 'development') {
		return <PurposeVisitIndex group={group} entryStart={entryStart} />;
	}
	return (
		<ExternalAccountIndex group={group} entryStart={entryStart} shorts={group.id === 'games'} />
	);
}

/**
 * The accounts reel as a CREDENTIAL INDEX (round-23, g03): the
 * review asked that "which service" and "which account of mine"
 * be followed in ONE gaze — so each row is now a strict pairing:
 * the service name at display-adjacent size on the left, the
 * account's own identifier (@handle / display name) in mono at
 * full ink on the right, the destination host as quiet fine print
 * beside it. Name column flexes, handle column is `auto` — the
 * pairing lands on the same baseline of every row, which is what
 * separates this reel's column grammar from the development
 * reel's purpose grouping below.
 */
function AccountServiceIndex({
	group,
	entryStart,
}: {
	group: AboutLinkGroup;
	entryStart: number;
}) {
	return (
		<ul
			data-testid={`links-group-${group.id}`}
			className={cx(
				listResetClassName,
				css({ borderBlockEnd: '1px solid {colors.border.subtle}' }),
			)}
		>
			{group.links.map((link, linkIndex) => {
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
									sm: '2rem minmax(0, 1fr) auto auto',
								},
								columnGap: '4',
								rowGap: '1',
								alignItems: 'baseline',
								paddingBlock: '4',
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
								aria-hidden="true"
								className={css({
									fontFamily: 'mono',
									fontSize: 'xs',
									fontVariantNumeric: 'tabular-nums',
									letterSpacing: '0.06em',
									color: 'text.muted',
								})}
							>
								{pad2(entryStart + linkIndex + 1)}
							</span>
							<span
								data-index-title
								className={css({
									fontFamily: 'sans',
									fontSize: 'lg',
									fontWeight: '700',
									lineHeight: '1.4',
									color: 'text.default',
									minWidth: '0',
								})}
							>
								{link.title}
							</span>
							{/* The identifier column — the account's own
							    name (@handle / display name) — is set in
							    mono at full ink and right-aligned, so
							    service ↔ handle pairs read down the
							    row's same baseline. */}
							<span
								className={css({
									fontFamily: 'mono',
									fontSize: 'md',
									fontWeight: '600',
									lineHeight: '1.5',
									letterSpacing: '0.02em',
									color: 'text.default',
									justifySelf: 'end',
									whiteSpace: 'nowrap',
									overflowWrap: 'anywhere',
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

/**
 * The development reel as a PURPOSE INDEX (round-25, g03): the
 * review read the round-23 version as still "one thin column of
 * rows per purpose" — the purposes stacked vertically so nothing
 * could be compared at a glance. Now each purpose is ONE BLOCK —
 * the purpose title with its links gathered inside it — and the
 * blocks themselves sit in a multi-column grid, so 技術記事 /
 * コンテスト記録 / プロフィール / エッセイ / コード read side by
 * side like programme panels. A visitor picks WHY they are coming
 * before WHICH service serves it, and the purposes can be
 * compared without scrolling the whole reel. Grouping never
 * reorders the committed inventory (first-appearance order is
 * preserved, and the committed order already clusters by purpose);
 * the continuous entry numbers still count the FLAT inventory.
 */
function PurposeVisitIndex({
	group,
	entryStart,
}: {
	group: AboutLinkGroup;
	entryStart: number;
}) {
	/* Group by purpose in first-appearance order. The committed
	   inventory already clusters by purpose, so the blocks land
	   in the same sequence the flat list used to print. */
	const purposeGroups: { purpose: string; links: AboutLink[] }[] = [];
	for (const link of group.links) {
		const purpose = LINK_PURPOSE[link.id] ?? DEVELOPMENT_GROUP_FALLBACK_PURPOSE;
		const existing = purposeGroups.find((entry) => entry.purpose === purpose);
		if (existing) {
			existing.links.push(link);
		} else {
			purposeGroups.push({ purpose, links: [link] });
		}
	}
	/* Continuous programme numbering survives the grouping: the
	   number a row carries is its position in the FLAT inventory,
	   so `07` means the same entry it meant before. */
	const entryNumbers = new Map<string, number>(
		group.links.map((link, linkIndex) => [link.id, entryStart + linkIndex + 1]),
	);
	return (
		<ul
			data-testid={`links-group-${group.id}`}
			className={cx(
				listResetClassName,
				css({
					display: 'grid',
					gridTemplateColumns: {
						base: '1fr',
						md: 'repeat(2, minmax(0, 1fr))',
						lg: 'repeat(3, minmax(0, 1fr))',
					},
					columnGap: '8',
					rowGap: '8',
					alignItems: 'start',
					borderBlockEnd: '1px solid {colors.border.subtle}',
				}),
			)}
		>
			{purposeGroups.map((purposeGroup) => (
				<li
					key={purposeGroup.purpose}
					className={css({
						minWidth: '0',
						display: 'flex',
						flexDirection: 'column',
						gap: '2',
						borderBlockStartWidth: '1px',
						borderBlockStartStyle: 'solid',
						borderBlockStartColor: 'border.strong',
						paddingBlockStart: '3',
					})}
				>
					{/* The purpose head — the visit purpose as the
					    block's own title, with the block's entry
					    count held at the same baseline. */}
					<div
						className={css({
							display: 'flex',
							alignItems: 'baseline',
							justifyContent: 'space-between',
							gap: '3',
						})}
					>
						<span
							className={css({
								fontFamily: 'sans',
								fontSize: 'md',
								fontWeight: '700',
								lineHeight: '1.4',
								letterSpacing: '0.02em',
								color: 'text.default',
							})}
						>
							{purposeGroup.purpose}
						</span>
						<span
							className={css({
								fontFamily: 'mono',
								fontSize: 'xs',
								letterSpacing: '0.06em',
								fontVariantNumeric: 'tabular-nums',
								color: 'text.muted',
								whiteSpace: 'nowrap',
							})}
						>
							{purposeGroup.links.length} 件
						</span>
					</div>
					<ul className={listResetClassName}>
						{purposeGroup.links.map((link) => {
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
											display: 'block',
											paddingBlock: '2',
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
											className={css({
												display: 'flex',
												alignItems: 'baseline',
												gap: '2',
												minWidth: '0',
											})}
										>
											<span
												aria-hidden="true"
												className={css({
													fontFamily: 'mono',
													fontSize: 'xs',
													fontVariantNumeric: 'tabular-nums',
													letterSpacing: '0.06em',
													color: 'text.muted',
													flexShrink: '0',
												})}
											>
												{pad2(entryNumbers.get(link.id) ?? entryStart + 1)}
											</span>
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
											{host ? (
												<span
													className={css({
														fontFamily: 'mono',
														fontSize: 'xs',
														letterSpacing: '0.02em',
														color: 'text.muted',
														marginInlineStart: 'auto',
														whiteSpace: 'nowrap',
														flexShrink: '0',
													})}
												>
													{host}
												</span>
											) : null}
										</span>
										<span
											className={css({
												display: 'block',
												marginBlockStart: '1',
												paddingInlineStart: '5',
												fontFamily: 'sans',
												fontSize: 'sm',
												lineHeight: '1.5',
												color: 'text.muted',
											})}
										>
											{link.description}
										</span>
									</a>
								</li>
							);
						})}
					</ul>
				</li>
			))}
		</ul>
	);
}

/**
 * The external group's link rows as an aligned directory (Issue
 * #1266 round-3, g03): every row is the same three-column grid —
 * name · handle · domain — so the eye scans one column for the
 * service, one for the account and one for the destination host
 * instead of re-parsing a proportional line per row. The full URL
 * stays in the href; what the eye reads is "who / where", not
 * "how". Round-14 (g03) adds the programme-board details: every
 * row leads with its continuous entry number (`entryStart` +
 * position), so the three reels read as one schedule (`01`–`18`),
 * and the SHORTS reel (`games`) sets its few entries side by side
 * in three columns — the way a programme gives a shorts block its
 * own spread instead of another page of fine print.
 */
function ExternalAccountIndex({
	group,
	entryStart,
	shorts = false,
}: {
	group: AboutLinkGroup;
	entryStart: number;
	shorts?: boolean;
}) {
	return (
		<ul
			data-testid={`links-group-${group.id}`}
			className={cx(
				listResetClassName,
				css({ borderBlockEnd: '1px solid {colors.border.subtle}' }),
				// The SHORTS reel spreads its entries across three
				// columns at `lg`; every other reel keeps the single
				// full-width column.
				shorts
					? css({
							display: 'grid',
							gridTemplateColumns: { base: '1fr', lg: 'repeat(3, minmax(0, 1fr))' },
							columnGap: '6',
						})
					: undefined,
			)}
		>
			{group.links.map((link, linkIndex) => {
				const host = linkHost(link.url);
				return (
					<li
						key={link.id}
						className={css({
							minWidth: '0',
							/* Issue #1266 round-25 (g03) — the SHORTS
							   reel drops its per-cell hairlines: three
							   quiet columns of name / handle / host
							   carry their own lightness into the FIN
							   card instead of ending on ruled rows. */
							...(shorts ? {} : { borderBlockStart: '1px solid {colors.border.subtle}' }),
						})}
					>
						<a
							href={link.url}
							{...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
							className={css({
								display: 'grid',
								// SHORTS cells stack their fields
								// vertically — a third-width column cannot
								// hold the full row grid.
								gridTemplateColumns: shorts
									? '1fr'
									: {
											base: '1fr',
											sm: '2rem minmax(0, 10rem) minmax(0, 1fr) auto',
										},
								columnGap: '4',
								rowGap: '1',
								alignItems: 'baseline',
								paddingBlock: shorts ? '2' : '3',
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
							{/* The continuous programme number — `01`–`18`
							    across the three reels — is the schedule
							    board's own wayfinding. */}
							<span
								aria-hidden="true"
								className={css({
									fontFamily: 'mono',
									fontSize: 'xs',
									fontVariantNumeric: 'tabular-nums',
									letterSpacing: '0.06em',
									color: 'text.muted',
								})}
							>
								{pad2(entryStart + linkIndex + 1)}
							</span>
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
										...(shorts ? {} : { justifySelf: 'end' }),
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

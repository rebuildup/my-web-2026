import { css, cx } from '../../../styled-system/css';
import { EditorialIndex } from '../../editorial/primitives/blocks/EditorialIndex.tsx';
import { PageHero } from '../../editorial/primitives/blocks/PageHero.tsx';
import { PageSection } from '../../editorial/primitives/blocks/PageSection.tsx';
import { SectionHeading } from '../../editorial/primitives/blocks/SectionHeading.tsx';
import { SkipLink } from '../../editorial/primitives/blocks/SkipLink.tsx';
import { Stack, listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { Grid, Split } from '../../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol.tsx';
import {
	CODE_BRACKETS_PATH,
	COMPUTER_PATH,
	PERSON_PATH,
	PUBLIC_PATH,
	SPORTS_ESPORTS_PATH,
} from '../../editorial/primitives/media/materialSymbolPaths.ts';
import {
	focusRing,
	inlineIconRow,
	noteMonoSm,
	vStackGap1,
} from '../../editorial/primitives/type/shared-styles.ts';
import { PinnedArtifact } from '../../editorial/workshop/artifact.tsx';
import { Pin } from '../../editorial/workshop/decor.tsx';
import { JobTicket, StencilTag } from '../../editorial/workshop/devices.tsx';
import { WorkshopInk } from '../../editorial/workshop/ink.tsx';
import { Corkboard, PegboardPanel, Shelf } from '../../editorial/workshop/surfaces/shelf.tsx';
import { workshopTextures } from '../../editorial/workshop/surfaces/textures.ts';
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
				label: group.label,
				meta: `${group.links.length} 件`,
			}))}
		/>
	);
}

export function LinksPage({ groups }: LinksPageProps) {
	const visibleGroups = groups.filter((group) => group.links.length > 0);
	// Issue #1266 design-fix — the directory splits by DESTINATION,
	// not by source order: groups whose links never leave the site
	// are entrances and get the threshold treatment right under the
	// hero index; external groups become dense scannable boards
	// below. The partition is data-derived (every link internal), so
	// a future mixed group still lands in the external boards.
	const entranceGroups = visibleGroups.filter((group) =>
		group.links.every((link) => !link.external),
	);
	const boardGroups = visibleGroups.filter((group) => !group.links.every((link) => !link.external));
	return (
		<>
			<SkipLink />
			{/* Issue #1163 — the right column carries the directory's own
			    groups with their counts, so the reader knows how the list
			    is divided before scrolling it. */}
			{/* Issue #1266 (Proposal L) — the supplier catalogue hangs
			    on the pegboard: the entry is the wall the reference
			    sheets are pegged to, the group index its own label rail. */}
			<WorkshopInk>
				<PageHero
					labelledBy="links-hero-title"
					eyebrow="my-web-2026 · /links"
					title="リンク集 / Links"
					description="公開している外部アカウントとサイト内ページの一覧です。連絡先は /contact に掲載している確認済みの窓口を参照してください。"
					asideLabel="Groups"
					aside={<LinksIndex groups={visibleGroups} />}
					className={css({
						backgroundColor: 'workshop.benchPale',
						backgroundImage: workshopTextures.pegboard,
						backgroundSize: '96px 96px',
					})}
				/>
			</WorkshopInk>
			<main id="main">
				{visibleGroups.length === 0 ? (
					<LinksEmptyState />
				) : (
					<>
						{entranceGroups.map((group) => (
							<EntranceSection
								key={group.id}
								group={group}
								index={visibleGroups.indexOf(group) + 1}
							/>
						))}
						{boardGroups.map((group) => (
							<LinkGroupSection
								key={group.id}
								group={group}
								index={visibleGroups.indexOf(group) + 1}
							/>
						))}
					</>
				)}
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
				に掲載している確認済みの窓口を参照してください。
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
 * EntranceSection — the on-site group's threshold treatment
 * (Issue #1266 design-fix). Internal destinations are not reference
 * sheets pinned to the wall: they are DOORS, so each link gets an
 * entrance-scale card — large title, one-line qualifier, an explicit
 * "enter" affordance — laid on the counter wood right under the hero
 * index the reader just scanned. The `links-group-<id>` anchor and
 * `data-testid` stay on the same elements the board groups use, so
 * the hero index and the e2e contract are unchanged.
 */
function EntranceSection({ group, index }: { group: AboutLinkGroup; index: number }) {
	const icon = GROUP_ICONS[group.id] ?? FALLBACK_GROUP_ICON;
	return (
		<PageSection
			labelledBy={`links-group-${group.id}`}
			separator
			className={css({
				backgroundColor: 'workshop.benchPale',
				backgroundImage: workshopTextures.woodPale,
				backgroundSize: '240px 120px',
			})}
		>
			<WorkshopInk>
				<SectionHeading
					id={`links-group-${group.id}`}
					eyebrow={
						<span className={css(inlineIconRow)}>
							<MaterialSymbol d={icon} size={14} />
							{`${String(index).padStart(2, '0')} — ${group.labelEn}`}
						</span>
					}
					title={group.label}
					description="このサイトの中の入口。外部アカウントは下の掲示板にまとめています。"
					variant="default"
				/>
				<Grid
					as="ul"
					columns={3}
					gap="4"
					data-testid={`links-group-${group.id}`}
					className={cx(listResetClassName, css({ margin: '0', marginBlockStart: '8' }))}
				>
					{group.links.map((link, linkIndex) => (
						<li key={link.id} className={css({ minWidth: '0' })}>
							<PinnedArtifact
								fastener={linkIndex % 2 === 0 ? 'tape' : 'pin'}
								tone="paper"
								tilt={linkIndex % 2 === 0 ? -0.8 : 0.7}
							>
								<a
									href={link.url}
									className={css({
										display: 'flex',
										flexDirection: 'column',
										gap: '2',
										minWidth: '0',
										color: 'text.default',
										textDecoration: 'none',
										_focusVisible: focusRing,
									})}
								>
									<span
										lang="ja"
										className={css({
											fontFamily: 'heading',
											fontSize: { base: 'xl', lg: '2xl' },
											fontWeight: '700',
											lineHeight: '1.25',
											letterSpacing: '-0.01em',
										})}
									>
										{link.title}
									</span>
									<span className={css(noteMonoSm)}>{link.description}</span>
									<span
										aria-hidden="true"
										className={css({
											fontFamily: 'mono',
											fontSize: 'sm',
											color: 'text.accent',
											textDecoration: 'underline',
											textUnderlineOffset: '0.18em',
										})}
									>
										{link.url} →
									</span>
								</a>
							</PinnedArtifact>
						</li>
					))}
				</Grid>
			</WorkshopInk>
		</PageSection>
	);
}

/**
 * The board surface each external group hangs on — the workshop
 * material IS the grouping cue (Issue #1266 design-fix): the
 * accounts are pinned reference sheets on cork, the development
 * links rack on the pegboard, everything else keeps the counter
 * shelf. `pin` picks the fastener colour per group so the boards
 * stay distinguishable at a glance.
 */
const GROUP_BOARD: Readonly<
	Record<string, { surface: 'cork' | 'pegboard' | 'shelf'; pin: 'red' | 'lamp' | 'metal' }>
> = {
	accounts: { surface: 'cork', pin: 'red' },
	development: { surface: 'pegboard', pin: 'metal' },
	games: { surface: 'cork', pin: 'lamp' },
};

/**
 * The section heading every link group shares — id, eyebrow and
 * title are the anchor/index contract, so they stay identical
 * across the per-group compositions below.
 */
function LinkGroupHeading({
	group,
	index,
}: {
	group: AboutLinkGroup;
	index: number;
}) {
	const icon = GROUP_ICONS[group.id] ?? FALLBACK_GROUP_ICON;
	return (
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
	);
}

/**
 * LinkGroupSection — dispatch by group. Round-2 design review
 * (Issue #1266): the external groups must differ BEFORE a single
 * URL is read, so each known group gets its own composition —
 * purpose clusters on cork for accounts, job tickets on the
 * pegboard for development, cartridges on the shelf for games.
 * An unclassified group keeps the generic pinned-rows board.
 */
function LinkGroupSection({ group, index }: { group: AboutLinkGroup; index: number }) {
	if (group.id === 'accounts') {
		return <AccountsPurposeBoard group={group} index={index} />;
	}
	if (group.id === 'development') {
		return <DevelopmentTicketWall group={group} index={index} />;
	}
	if (group.id === 'games') {
		return <GamesCartridgeShelf group={group} index={index} />;
	}
	return <GenericLinkGroupSection group={group} index={index} />;
}

/**
 * AccountsPurposeBoard — the accounts corkboard split by PURPOSE,
 * not by service (round-2 review): a visitor choosing where to
 * follow the owner reads 発信 / 作品公開 / 交流 first, then scans
 * only the cluster they want. The cluster headings are real `h3`s
 * so the subdivision survives without the pin colours.
 */
const ACCOUNT_CLUSTERS: readonly {
	readonly id: string;
	readonly label: string;
	readonly labelEn: string;
	readonly blurb: string;
	readonly linkIds: readonly string[];
}[] = [
	{
		id: 'broadcast',
		label: '発信',
		labelEn: 'Broadcasting',
		blurb: '技術・デザイン・日々の話題を分けた投稿アカウント。',
		linkIds: ['x-samuido', 'x-tech', 'x-design', 'bluesky'],
	},
	{
		id: 'works',
		label: '作品公開',
		labelEn: 'Published works',
		blurb: '動画と配布物の公開先。',
		linkIds: ['youtube', 'booth'],
	},
	{
		id: 'community',
		label: '交流・経歴',
		labelEn: 'Community & profile',
		blurb: 'コミュニティ参加と経歴プロフィール。',
		linkIds: ['discord', 'github', 'linkedin'],
	},
];

function AccountsPurposeBoard({ group, index }: { group: AboutLinkGroup; index: number }) {
	return (
		<PageSection labelledBy={`links-group-${group.id}`} separator>
			<LinkGroupHeading group={group} index={index} />
			<Corkboard className={css({ marginBlockStart: '6' })}>
				<div
					data-testid={`links-group-${group.id}`}
					className={css({ display: 'flex', flexDirection: 'column', gap: '8' })}
				>
					{ACCOUNT_CLUSTERS.map((cluster) => {
						const links = cluster.linkIds
							.map((id) => group.links.find((link) => link.id === id))
							.filter((link): link is AboutLink => link !== undefined);
						if (links.length === 0) return null;
						return (
							<div key={cluster.id} className={css({ minWidth: '0' })}>
								<h3 className={css({ margin: '0' })}>
									<StencilTag>
										{cluster.label} / {cluster.labelEn}
									</StencilTag>
								</h3>
								<p
									className={css({
										margin: '0',
										marginBlockStart: '2',
										fontFamily: 'sans',
										fontSize: 'sm',
										lineHeight: '1.6',
										color: 'text.muted',
									})}
								>
									{cluster.blurb}
								</p>
								<Stack
									as="ul"
									gap="0"
									className={cx(listResetClassName, css({ margin: '0', marginBlockStart: '3' }))}
								>
									{links.map((link) => (
										<LinkRow key={link.id} link={link} pinColor="red" />
									))}
								</Stack>
							</div>
						);
					})}
				</div>
			</Corkboard>
		</PageSection>
	);
}

/**
 * DevelopmentTicketWall — development profiles are work orders,
 * not reference rows: each link is a perforated JobTicket clipped
 * to the pegboard, grouped by what the profile IS for (writing vs
 * recorded results). The ticket's stub edge and binder clip carry
 * the "specimen on file" reading the row stack could not.
 */
const DEVELOPMENT_CLUSTERS: readonly {
	readonly id: string;
	readonly label: string;
	readonly labelEn: string;
	readonly blurb: string;
	readonly linkIds: readonly string[];
}[] = [
	{
		id: 'writing',
		label: '記事・技術発信',
		labelEn: 'Writing',
		blurb: '技術記事と開発メモの公開先。',
		linkIds: ['zenn', 'qiita', 'note'],
	},
	{
		id: 'profiles',
		label: '実績・プロフィール',
		labelEn: 'Profiles',
		blurb: '競技実績と職歴・制作プロフィール。',
		linkIds: ['atcoder', 'wantedly', 'gitty'],
	},
];

function DevelopmentTicketWall({ group, index }: { group: AboutLinkGroup; index: number }) {
	return (
		<PageSection labelledBy={`links-group-${group.id}`} separator>
			<LinkGroupHeading group={group} index={index} />
			<PegboardPanel className={css({ marginBlockStart: '6' })}>
				<div
					data-testid={`links-group-${group.id}`}
					className={css({ display: 'flex', flexDirection: 'column', gap: '8' })}
				>
					{DEVELOPMENT_CLUSTERS.map((cluster) => {
						const links = cluster.linkIds
							.map((id) => group.links.find((link) => link.id === id))
							.filter((link): link is AboutLink => link !== undefined);
						if (links.length === 0) return null;
						return (
							<div key={cluster.id} className={css({ minWidth: '0' })}>
								<h3 className={css({ margin: '0' })}>
									<StencilTag>
										{cluster.label} / {cluster.labelEn}
									</StencilTag>
								</h3>
								<p
									className={css({
										margin: '0',
										marginBlockStart: '2',
										fontFamily: 'sans',
										fontSize: 'sm',
										lineHeight: '1.6',
										color: 'text.muted',
									})}
								>
									{cluster.blurb}
								</p>
								<Grid
									as="ul"
									columns={3}
									gap="4"
									className={cx(listResetClassName, css({ margin: '0', marginBlockStart: '4' }))}
								>
									{links.map((link, linkIndex) => (
										<li key={link.id} className={css({ minWidth: '0' })}>
											<JobTicket tone="paper" tilt={linkIndex % 2 === 0 ? -0.7 : 0.6}>
												<a
													href={link.url}
													target="_blank"
													rel="noopener noreferrer"
													className={css({
														display: 'flex',
														flexDirection: 'column',
														gap: '2',
														minWidth: '0',
														color: 'text.default',
														textDecoration: 'none',
														_focusVisible: focusRing,
													})}
												>
													<span
														className={css({
															fontFamily: 'heading',
															fontSize: 'lg',
															fontWeight: '700',
															lineHeight: '1.25',
														})}
													>
														{link.title}
													</span>
													<span className={css(noteMonoSm)}>{link.description}</span>
													<span
														className={css({
															fontFamily: 'mono',
															fontSize: 'xs',
															color: 'text.muted',
															overflowWrap: 'anywhere',
														})}
													>
														{link.url} ↗
													</span>
												</a>
											</JobTicket>
										</li>
									))}
								</Grid>
							</div>
						);
					})}
				</div>
			</PegboardPanel>
		</PageSection>
	);
}

/**
 * GamesCartridgeShelf — three game profiles read as cartridges
 * lined up on the counter shelf: one row, each a pinned print
 * with the service name at display size. Small inventory, so the
 * composition is a shelf, not a board.
 */
function GamesCartridgeShelf({ group, index }: { group: AboutLinkGroup; index: number }) {
	const icon = GROUP_ICONS[group.id] ?? FALLBACK_GROUP_ICON;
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
			<Shelf className={css({ marginBlockStart: '6' })}>
				<Grid
					as="ul"
					columns={3}
					gap="4"
					data-testid={`links-group-${group.id}`}
					className={cx(listResetClassName, css({ margin: '0' }))}
				>
					{group.links.map((link, linkIndex) => (
						<li key={link.id} className={css({ minWidth: '0' })}>
							<PinnedArtifact
								fastener={linkIndex % 2 === 0 ? 'tape' : 'pin'}
								tone="paper"
								tilt={linkIndex % 2 === 0 ? -0.9 : 0.8}
							>
								<a
									href={link.url}
									target="_blank"
									rel="noopener noreferrer"
									className={css({
										display: 'flex',
										flexDirection: 'column',
										gap: '2',
										minWidth: '0',
										color: 'text.default',
										textDecoration: 'none',
										_focusVisible: focusRing,
									})}
								>
									<span
										className={css({
											fontFamily: 'heading',
											fontSize: { base: 'xl', lg: '2xl' },
											fontWeight: '700',
											lineHeight: '1.25',
										})}
									>
										{link.title}
									</span>
									<span className={css(noteMonoSm)}>{link.description}</span>
									<span
										className={css({
											fontFamily: 'mono',
											fontSize: 'xs',
											color: 'text.muted',
											overflowWrap: 'anywhere',
										})}
									>
										{linkHost(link.url) ?? link.url} ↗
									</span>
								</a>
							</PinnedArtifact>
						</li>
					))}
				</Grid>
			</Shelf>
		</PageSection>
	);
}

/**
 * GenericLinkGroupSection — the fallback board for a group nobody
 * has classified yet: pinned reference rows on the material
 * `GROUP_BOARD` assigns (cork / pegboard / shelf).
 */
function GenericLinkGroupSection({ group, index }: { group: AboutLinkGroup; index: number }) {
	const board = GROUP_BOARD[group.id] ?? { surface: 'cork' as const, pin: 'red' as const };
	const rows = (
		<Stack as="ul" gap="0" data-testid={`links-group-${group.id}`} className={listResetClassName}>
			{group.links.map((link) => (
				<LinkRow key={link.id} link={link} pinColor={board.pin} />
			))}
		</Stack>
	);
	return (
		<PageSection labelledBy={`links-group-${group.id}`} separator>
			<LinkGroupHeading group={group} index={index} />
			{board.surface === 'cork' ? (
				<Corkboard className={css({ marginBlockStart: '6' })}>{rows}</Corkboard>
			) : board.surface === 'pegboard' ? (
				<PegboardPanel className={css({ marginBlockStart: '6' })}>{rows}</PegboardPanel>
			) : (
				<Shelf className={css({ marginBlockStart: '6' })}>{rows}</Shelf>
			)}
		</PageSection>
	);
}

function LinkRow({
	link,
	pinColor = 'red',
}: {
	link: AboutLink;
	pinColor?: 'red' | 'lamp' | 'metal';
}) {
	const host = link.external ? linkHost(link.url) : null;
	return (
		// Issue #1266 (Proposal L) — each reference sheet is pegged:
		// the row carries its own push pin and the gutter keeps the
		// pin clear of the title column. The pin colour is the
		// group's board colour (design-fix), so the fastener itself
		// carries the grouping.
		<Split
			as="li"
			rowGap="2"
			separated
			className={css({ position: 'relative', paddingInlineStart: '7' })}
		>
			<Pin color={pinColor} />
			<div className={css(vStackGap1)}>
				<span
					lang="ja"
					className={css({
						fontFamily: 'sans',
						fontSize: 'lg',
						fontWeight: '600',
						color: 'text.default',
					})}
				>
					{link.title}
				</span>
				<span lang="en" className={css(noteMonoSm)}>
					{link.description}
					{host ? ` · ${host}` : ''}
				</span>
			</div>
			{/* Issue #1266 design-fix — the scan axis is SERVICE +
			    ACCOUNT (title and qualifier); the URL is the payload,
			    not the headline, so it drops to mono small print
			    instead of competing with the service name at `md`. */}
			<a
				href={link.url}
				{...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
				className={css({
					display: 'inline-flex',
					alignItems: 'center',
					gap: '2',
					alignSelf: { base: 'start', lg: 'center' },
					fontFamily: 'mono',
					fontSize: 'sm',
					fontWeight: '500',
					color: 'text.muted',
					textDecoration: 'underline',
					textUnderlineOffset: '0.18em',
					textDecorationThickness: '1px',
					textDecorationColor: 'border.strong',
					wordBreak: 'break-all',
					_hover: { textDecorationColor: 'currentColor', color: 'text.default' },
					_focusVisible: focusRing,
				})}
			>
				<span>{link.url}</span>
				{link.external ? <span aria-hidden="true">↗</span> : null}
			</a>
		</Split>
	);
}

const inlineLinkStyle = css({
	color: 'text.accent',
	textDecoration: 'underline',
	textUnderlineOffset: '0.18em',
});

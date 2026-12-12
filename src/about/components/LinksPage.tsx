import { css, cx } from '../../../styled-system/css';
import { FieldPaper, FigStamp, Tape } from '../../editorial/field-notes';
import { EditorialIndex } from '../../editorial/primitives/blocks/EditorialIndex.tsx';
import { PageHero } from '../../editorial/primitives/blocks/PageHero.tsx';
import { PageSection } from '../../editorial/primitives/blocks/PageSection.tsx';
import { SkipLink } from '../../editorial/primitives/blocks/SkipLink.tsx';
import { listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { Grid, GridItem } from '../../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol.tsx';
import {
	CODE_BRACKETS_PATH,
	COMPUTER_PATH,
	PERSON_PATH,
	PUBLIC_PATH,
	SPORTS_ESPORTS_PATH,
} from '../../editorial/primitives/media/materialSymbolPaths.ts';
import { focusRing, noteMonoSm } from '../../editorial/primitives/type/shared-styles.ts';
import type { AboutLink, AboutLinkGroup } from '../profile/links.ts';

/**
 * `/links` page composition (Issue #390; entrance + dense-index
 * rebuild in the Issue #1266 design-fix round).
 *
 * Presentation only — the inventory lives in `src/about/links.ts`
 * and reaches the page through the route, never through a fetch.
 *
 * Layout: skip link → hero → the 「このサイト」 entrances mounted
 * in the hero's own whitespace (round-7 review, Issue #1266: the
 * three on-site links are the page's primary doors and belong in
 * the opening composition, not buried as group 01 of the ledger) →
 * ONE directory section holding the external groups. Every group —
 * the entrance sheet and the ledger blocks — carries the SAME
 * `0n — labelEn` numbering the hero's classification index prints,
 * so index row, entrance sheet and ledger heading correspond by
 * number, spacing and type size. Rows pair the service name with
 * its ID in one cell and push the domain/path to the right edge as
 * auxiliary information. A closing note still points
 * contact-shaped requests at `/contact` (the page deliberately
 * carries no e-mail address — Issue #390 keeps private channels out
 * of this surface).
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
/**
 * The group's seal — the SAME marked glyph the hero index row, the
 * entrance sheet and the ledger heading all carry (round-9 review,
 * Issue #1266: 「冒頭のグループ索引と本文の各群を、同じ順序と視覚的な
 * 目印で結びつける」). A small bordered cell around the group's
 * MaterialSymbol, so index row and group heading correspond by
 * ORDER, by NUMBER (`0n`) and by MARK — not by words alone.
 */
function GroupSeal({ icon }: { icon: string }) {
	return (
		<span
			aria-hidden="true"
			className={css({
				display: 'inline-flex',
				alignItems: 'center',
				justifyContent: 'center',
				flexShrink: '0',
				width: '6',
				height: '6',
				borderWidth: '1px',
				borderStyle: 'solid',
				borderColor: 'border.subtle',
				borderRadius: 'sm',
				backgroundColor: 'note.stock',
				color: 'text.muted',
			})}
		>
			<MaterialSymbol d={icon} size={14} />
		</span>
	);
}

/**
 * The group's shared mark (round-12 review, Issue #1266): the SAME
 * seal + `FIG.0n` stamp pair the hero's classification index, the
 * entrance sheet and every ledger heading all carry, so an index
 * row and its target group correspond by NUMBER and by MARK — not
 * by words alone. Both marks are decorative (`aria-hidden` inside
 * `GroupSeal` / `FigStamp` is text but paired with the ordinal
 * line), the words carry the meaning.
 */
function GroupMarker({ group, index }: { group: AboutLinkGroup; index: number }) {
	return (
		<span
			className={css({
				display: 'inline-flex',
				alignItems: 'baseline',
				gap: '2',
				flexShrink: '0',
			})}
		>
			<GroupSeal icon={GROUP_ICONS[group.id] ?? FALLBACK_GROUP_ICON} />
			<FigStamp fig={`FIG.${String(index).padStart(2, '0')}`} />
		</span>
	);
}

function LinksIndex({ groups }: { readonly groups: readonly AboutLinkGroup[] }) {
	return (
		<EditorialIndex
			ariaLabel="Groups"
			items={groups.map((group, index) => ({
				href: `#links-group-${group.id}`,
				// The ordinal the group headings print — `0n — labelEn`
				// — so an index row and its target heading correspond
				// by number, by the shared seal+FIG mark and by count.
				number: String(index + 1).padStart(2, '0'),
				marker: <GroupMarker group={group} index={index + 1} />,
				// Bilingual label — the same `label / labelEn` pairing
				// the group headings print, so an index row and its
				// target heading correspond by words as well as number.
				label: `${group.label} / ${group.labelEn}`,
				meta: `${group.links.length} 件`,
			}))}
		/>
	);
}

export function LinksPage({ groups }: LinksPageProps) {
	const visibleGroups = groups.filter((group) => group.links.length > 0);
	// Round-7 review (Issue #1266): 「このサイト」 is the page's
	// primary entrance — its links mount inside the hero as the
	// opening composition, while the external groups continue as
	// the directory list below. Both surfaces keep the group's
	// ORIGINAL index number, so the hero's classification index,
	// the entrance sheet and each ledger heading all speak `0n`.
	const entranceGroup = visibleGroups.find((group) => group.id === 'site') ?? null;
	const directoryGroups = visibleGroups
		.map((group, index) => ({ group, index: index + 1 }))
		.filter(({ group }) => group !== entranceGroup);
	const entranceIndex = entranceGroup ? visibleGroups.indexOf(entranceGroup) + 1 : 0;
	return (
		<>
			<SkipLink />
			{/* Issue #1163 — the right column carries the directory's own
			    groups with their counts, so the reader knows how the list
			    is divided before scrolling it. */}
			<PageHero
				labelledBy="links-hero-title"
				eyebrow="FIELD LOG — CH.00 · /links · reference shelf"
				title="リンク集 / Links"
				description="公開している外部アカウントとサイト内ページの一覧です。連絡先は /contact に掲載している窓口を参照してください。"
			/>
			<main id="main">
				{visibleGroups.length === 0 ? (
					<LinksEmptyState />
				) : (
					/* Round-19 review (Issue #1266, g03): the hero's group
					   index and the lower list are ONE continuous index —
					   the 「このサイト」 entrance sheet opens the same
					   ledger the external groups continue, and the group
					   index is a marginal nav rail beside the directory,
					   so the eye travels index → group → target without
					   a break. The standalone 「リンク一覧」 intro section
					   is gone — the page is no longer read twice.
					   Round-24 review (Issue #1266, g03 — fourth round):
					   the entrances now stand as their OWN top
					   composition above the directory grid — the site's
					   internal doors are grouped at the head
					   independently, and only the external groups share
					   the rail column. */
					<PageSection label="Links index" separator>
						{entranceGroup ? <SiteEntrances group={entranceGroup} index={entranceIndex} /> : null}
						{/* Round-23 review (Issue #1266, g03 — third
						    round): the content column widens so each
						    group's band spans more of the sheet. Round-24
						    (g03): the rail takes 4/12 — the bilingual
						    `label / labelEn` rows plus the count meta
						    squeezed and wrapped inside 3/12, so all four
						    groups now fit the rail at one glance. */}
						<Grid template="12" gap={{ base: '6', lg: '10' }}>
							<GridItem span={{ base: 12, lg: 8 }}>
								{directoryGroups.map(({ group, index }) => (
									<DirectoryGroup key={group.id} group={group} index={index} />
								))}
							</GridItem>
							{/* Round-26 review (Issue #1266, g03): the
							    rail is bound to the body as ONE sheet —
							    a full-height hairline spine runs beside
							    the directory groups (the GridItem's own
							    edge rule + inset), so the sticky index
							    never visually detaches in the lower
							    stretch where 開発 and ゲーム・その他
							    continue the ledger. */}
							<GridItem
								span={{ base: 12, lg: 4 }}
								className={css({
									borderInlineStartWidth: { lg: '1px' },
									borderInlineStartStyle: { lg: 'solid' },
									borderInlineStartColor: { lg: 'border.subtle' },
									paddingInlineStart: { lg: '6' },
								})}
							>
								<div
									className={css({
										position: 'sticky',
										top: '0',
										zIndex: '10',
										paddingBlock: '2',
										backgroundColor: 'note.paper',
									})}
								>
									<p
										className={css({
											...noteMonoSm,
											margin: '0',
											marginBlockEnd: '2',
											letterSpacing: '0.08em',
											textTransform: 'uppercase',
										})}
									>
										INDEX — GROUPS / 群の索引
									</p>
									<LinksIndex groups={visibleGroups} />
									{/* Round-23 review (Issue #1266, g03):
									    the rail used to end on empty paper —
									    it now closes with the shelf's own
									    reading rule, so the right column
									    stays occupied while the groups scroll
									    past and names WHAT the whitespace and
									    grounds below are delimiting. */}
									<p
										className={css({
											...noteMonoSm,
											margin: '0',
											marginBlockStart: '4',
											color: 'text.muted',
											letterSpacing: '0.04em',
										})}
									>
										各群は余白と地色で区切られています — groups are delimited by whitespace and
										ground.
									</p>
								</div>
							</GridItem>
						</Grid>
					</PageSection>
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
				に掲載している窓口を参照してください。
			</p>
		</PageSection>
	);
}

/**
 * The 「このサイト」 entrance sheet (round-7 review, Issue #1266).
 *
 * The three on-site links are the page's PRIMARY doors — they mount
 * inside the hero as a mounted sheet, not as ledger row 01. The
 * sheet keeps the directory's own grammar so the page still reads
 * as one index: the same `FIG.0n` stamp, the same `0n — labelEn`
 * ordinal line the classification index and the ledger headings
 * print, and the same `links-group-*` anchor the index jumps to.
 * What changes is the WEIGHT: entrance rows set the destination at
 * title size beside its path, where ledger rows keep the quiet
 * directory voice.
 */
function SiteEntrances({ group, index }: { group: AboutLinkGroup; index: number }) {
	const ordinal = String(index).padStart(2, '0');
	// Round-20 review (Issue #1266, g03 — third round): the first
	// destination cluster sits almost against the section beat —
	// the `8` margin used to open a dead band between the hero
	// and the first door.
	return (
		<div id={`links-group-${group.id}`} className={css({ marginBlockStart: '2' })}>
			<FieldPaper
				className={css({
					padding: { base: '5', md: '6' },
					transform: 'rotate(-0.4deg)',
				})}
			>
				<Tape position="top-right" rotate={6} width="56px" />
				<div
					className={css({ display: 'flex', alignItems: 'baseline', gap: '3', flexWrap: 'wrap' })}
				>
					<p
						className={css({
							margin: '0',
							display: 'inline-flex',
							alignItems: 'center',
							gap: '2',
							fontFamily: 'mono',
							fontSize: 'sm',
							fontVariantNumeric: 'tabular-nums',
							letterSpacing: '0.04em',
							color: 'text.muted',
						})}
					>
						<GroupMarker group={group} index={index} />
						{`${ordinal} — ${group.labelEn}`}
					</p>
					<h2
						className={css({
							margin: '0',
							fontFamily: 'heading',
							// Round-18 review (Issue #1266, g03): the
							// entrance sheet is group 01 of the same
							// directory — its heading takes the same
							// `3xl` step the ledger groups now do.
							fontSize: '3xl',
							fontWeight: '700',
							lineHeight: '1.3',
							color: 'text.default',
						})}
					>
						{group.label}
						<span lang="en" className={css({ color: 'text.muted', fontSize: 'lg' })}>
							{' '}
							/ {group.labelEn}
						</span>
					</h2>
					<span className={css({ ...noteMonoSm, marginInlineStart: 'auto', whiteSpace: 'nowrap' })}>
						{group.links.length} 件
					</span>
				</div>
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
					サイト内の主要な入口 — 外部アカウントは下の索引に続きます。
				</p>
				<ul
					data-testid={`links-group-${group.id}`}
					className={cx(
						listResetClassName,
						css({
							display: 'flex',
							flexDirection: 'column',
							minWidth: '0',
							marginBlockStart: '4',
							borderBlockStartWidth: '1px',
							borderBlockStartStyle: 'solid',
							borderBlockStartColor: 'border.subtle',
						}),
					)}
				>
					{group.links.map((link, linkIndex) => (
						<EntranceRow key={link.id} link={link} index={linkIndex + 1} />
					))}
				</ul>
			</FieldPaper>
		</div>
	);
}

/**
 * One entrance row: the door's name at title weight with its path
 * at the right edge — bigger than a ledger row because these are
 * the site's own pages, not third-party accounts.
 */
function EntranceRow({ link, index }: { link: AboutLink; index: number }) {
	return (
		<li
			className={css({
				// Same four-column ledger as the directory rows
				// (round-9 review): number / destination / qualifier /
				// path — the entrance keeps its larger type but the
				// columns still line up.
				display: 'grid',
				gridTemplateColumns: {
					base: 'minmax(0, 1fr)',
					md: 'auto minmax(0, 1.2fr) minmax(0, 1fr) auto',
				},
				columnGap: '6',
				rowGap: '1',
				alignItems: 'baseline',
				paddingBlock: '4',
				borderBlockEndWidth: '1px',
				borderBlockEndStyle: 'solid',
				borderBlockEndColor: 'border.subtle',
				'&:last-child': {
					borderBlockEndWidth: '0',
				},
			})}
		>
			<span
				className={css({
					fontFamily: 'mono',
					fontSize: 'sm',
					fontVariantNumeric: 'tabular-nums',
					color: 'text.muted',
					flexShrink: '0',
				})}
			>
				{String(index).padStart(2, '0')}
			</span>
			<a
				href={link.url}
				{...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
				className={css({
					fontFamily: 'sans',
					fontSize: 'xl',
					fontWeight: '700',
					lineHeight: '1.3',
					color: 'text.accent',
					textDecoration: 'underline',
					textUnderlineOffset: '0.18em',
					textDecorationThickness: '1px',
					_hover: { textDecorationThickness: '2px' },
					_focusVisible: focusRing,
					minWidth: '0',
				})}
			>
				{link.title}
			</a>
			<span className={css({ ...noteMonoSm, minWidth: '0' })}>{link.description}</span>
			<span
				className={css({
					fontFamily: 'mono',
					fontSize: 'xs',
					color: 'text.muted',
					justifySelf: { base: 'start', md: 'end' },
					whiteSpace: 'nowrap',
				})}
			>
				{link.url}
			</span>
		</li>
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
 * Round-16 review (Issue #1266): the three external groups used to
 * render as one repeated heading + rows pattern, so アカウント /
 * 開発 / ゲーム read as a single undifferentiated index. Each group
 * now declares its own COMPOSITION — a shelf note that says what
 * kind of index the block is, the whitespace its start is owed, the
 * row density and the service-name size — while every row keeps the
 * SAME four-column ledger (number / name / qualifier / domain), so
 * the name and domain columns still line up across the whole
 * directory and the sticky `0n — labelEn` markers keep their
 * scroll-position identity.
 */
interface DirectoryTreatment {
	/** One-line shelf note printed under the group's marker. */
	readonly note: string;
	/** Row padding — the long accounts shelf stays dense; the small games shelf breathes. */
	readonly rowPadding: '2' | '3' | '4';
	/** Service-name size — a three-row shelf reads larger per row. */
	readonly nameSize: 'md' | 'lg';
	/**
	 * Round-20 review (Issue #1266, g03): the ground the group's
	 * rows are mounted on — the spatial half of 「サイト内の入口、
	 * 交流先、開発プロフィール、趣味のリンクの違い」. `ledger`
	 * keeps the open ruled column; `stock` mounts the rows on a
	 * notebook-stock offcut; `plate` raises them on a surface
	 * sheet. The entrance sheet's taped `FieldPaper` is the
	 * fourth treatment, so all four groups read apart at a glance.
	 * Round-23 (g03): the sticky heading band takes the SAME
	 * ground (`ground` below), so each group reads as one mounted
	 * shelf from its heading to its last row — not as a heading
	 * on paper above a coloured box.
	 */
	readonly plate: 'ledger' | 'stock' | 'plate';
	/**
	 * Round-22 review (Issue #1266, g03): the group's COLUMN
	 * INDENT — how far its rows sit in from the group's own
	 * heading edge. The four groups must differ SPATIALLY before
	 * any heading is read: the entrance sheet is a pinned plate,
	 * the accounts shelf is a flush open ledger, the development
	 * shelf is an indented stock offcut and the games shelf is a
	 * deeply inset raised plate — ground, indent, density and
	 * name size all vary together.
	 */
	readonly inset: '0' | '3' | '5';
	/**
	 * Round-23 review (Issue #1266, g03): the token the group's
	 * sticky heading band and row plate share — `note.paper` for
	 * the open ledger, `note.stock` for the offcut, `bg.surface`
	 * for the raised plate — so a group's heading and its rows
	 * read as ONE delimited band while it scrolls past the rail.
	 */
	readonly ground: 'note.paper' | 'note.stock' | 'bg.surface';
	/**
	 * Round-23 review (Issue #1266, g03): the whitespace a group
	 * start is owed, widened so each shelf's threshold is visible
	 * while scanning — the accounts break stays modest, the
	 * development and games shelves open on deeper beats so the
	 * page's four destination kinds map onto four distinct
	 * positions before any link name is read.
	 */
	readonly gap: '20' | '28' | '36' | '48';
	/**
	 * Round-25 review (Issue #1266, g03): the row LAYOUT — `1`
	 * keeps the ruled ledger rows every group shares; `2` mounts
	 * the rows as a two-column card index (lg and up). Round-26
	 * (g03) retired the `2` treatment: the card index broke the
	 * name/destination column alignment the directory depends on,
	 * so every shipped group is `1` — the option stays for a
	 * future group whose rows genuinely want it.
	 */
	readonly columns: 1 | 2;
}

const DIRECTORY_TREATMENT: Readonly<Record<string, DirectoryTreatment>> = {
	accounts: {
		note: 'アカウント — SNS とコミュニティの公開入口',
		rowPadding: '2',
		nameSize: 'md',
		gap: '20',
		plate: 'ledger',
		inset: '0',
		ground: 'note.paper',
		// Round-26 (g03): the nine-entry shelf returns to the shared
		// ruled ledger — the two-column card index broke the column
		// alignment the directory depends on; density stays via
		// `rowPadding`, not a second layout grammar.
		columns: 1,
	},
	development: {
		note: '開発 — 技術記事・プロフィール・競技の公開記録',
		rowPadding: '3',
		nameSize: 'md',
		gap: '28',
		// Round-26 (g03): ONE sheet, not four mounted objects —
		// every external group rides the open ledger on the page
		// ground so the sticky rail and the body read as a single
		// index volume; the groups differ by note, density,
		// whitespace threshold and sticky tab, not by ground.
		plate: 'ledger',
		inset: '0',
		ground: 'note.paper',
		columns: 1,
	},
	games: {
		note: 'ゲーム・その他 — ゲーム内の公開プロフィール',
		rowPadding: '4',
		// Round-26 (g03): the service-name size unifies to `md` so
		// link names and destinations share ONE column position
		// across every list on the page.
		nameSize: 'md',
		// Round-25 (g03): the development shelf's last row and the
		// games heading used to sit close enough that the boundary
		// was only a heading — the break now opens on the deepest
		// beat on the page so 「次の棚へ移った」 reads from
		// whitespace while scrolling, not from the heading alone.
		// Round-26 keeps it — the dev→games break is the directory's
		// one deliberate threshold.
		gap: '48',
		plate: 'ledger',
		inset: '0',
		ground: 'note.paper',
		columns: 1,
	},
};

const DEFAULT_TREATMENT: DirectoryTreatment = {
	note: '',
	rowPadding: '2',
	nameSize: 'md',
	gap: '28',
	plate: 'ledger',
	inset: '0',
	ground: 'note.paper',
	columns: 1,
};

/**
 * The mounted grounds a group's rows can take (round-20). `stock`
 * is the same `note.stock` fill `FieldPaper` uses, minus the tape
 * and the rotation — a clipped offcut rather than a pinned sheet;
 * `plate` is the raised `bg.surface`, a step lighter than both the
 * paper ground and the stock offcut. Both keep the hairline so
 * the band edge stays a rule, not a control boundary.
 */
const PLATE_CLASS: Readonly<Record<DirectoryTreatment['plate'], string>> = {
	ledger: css({}),
	stock: css({
		backgroundColor: 'note.stock',
		borderWidth: '1px',
		borderStyle: 'solid',
		borderColor: 'border.subtle',
		borderRadius: 'sm',
		// Round-23 (g03): the mounted shelves breathe a step more so
		// each ground reads as a delimited band, not a tinted list.
		padding: { base: '5', md: '7' },
	}),
	plate: css({
		backgroundColor: 'bg.surface',
		borderWidth: '1px',
		borderStyle: 'solid',
		borderColor: 'border.subtle',
		borderRadius: 'sm',
		padding: { base: '5', md: '7' },
	}),
};

function directoryTreatment(group: AboutLinkGroup): DirectoryTreatment {
	return DIRECTORY_TREATMENT[group.id] ?? DEFAULT_TREATMENT;
}

/**
 * One group of the directory — heading directly above its rows
 * (round-5 review, Issue #1266: 「群見出しと対応する行を近づけ」).
 * The block keeps the `links-group-*` anchor the hero's Groups
 * index jumps to, and the group break is carried by whitespace
 * plus a hairline — never by a new surface. Round-16: the break's
 * depth, the shelf note, the row density and the name size come
 * from the group's own treatment, so the three external shelves
 * are composed differently while their columns still align.
 */
function DirectoryGroup({ group, index }: { group: AboutLinkGroup; index: number }) {
	const treatment = directoryTreatment(group);
	return (
		<div
			id={`links-group-${group.id}`}
			className={css({
				// Round-12 review (Issue #1266): a group's start is a
				// THRESHOLD — deep whitespace plus the hairline makes
				// each section findable while scanning the page.
				// Round-16: the depth is per-group (`treatment.gap`)
				// so the shelves do not all open at the same rhythm.
				paddingBlock: treatment.gap,
				borderBlockStartWidth: '1px',
				borderBlockStartStyle: 'solid',
				borderBlockStartColor: 'border.subtle',
			})}
		>
			{/* Round-10 review (Issue #1266): the heading row is now the
			    group's PERSISTENT marker — sticky at the viewport's top
			    edge on the sheet's own paper, so while a group's rows
			    scroll past, its `0n — labelEn` seal stays pinned until
			    the next group's marker arrives and takes over. Same
			    number, same position, same whitespace as the hero's
			    classification index. */}
			<div
				className={css({
					position: 'sticky',
					top: '0',
					zIndex: '10',
					display: 'flex',
					alignItems: 'baseline',
					gap: '3',
					flexWrap: 'wrap',
					// Round-25 review (Issue #1266, g03): the band used
					// to be a ground-coloured strip with only a bottom
					// rule, so while scrolling the development shelf's
					// last rows and the games heading read as one
					// continuing surface. The band is now a TAB — a
					// full hairline, rounded corners, inline padding
					// and a step of air inside the rule — on the
					// group's own ground, so each pinned heading is a
					// delimited shelf marker and 「次の分類へ移った」
					// is visible mid-scroll.
					paddingBlock: '2',
					paddingInline: '3',
					borderWidth: '1px',
					borderStyle: 'solid',
					borderColor: 'border.subtle',
					borderRadius: 'sm',
					backgroundColor: treatment.ground,
				})}
			>
				<p
					className={css({
						margin: '0',
						display: 'inline-flex',
						alignItems: 'center',
						gap: '2',
						fontFamily: 'mono',
						// Round-7 review (Issue #1266): the ordinal speaks
						// the SAME voice the hero's classification index
						// uses (`EditorialIndex` number: mono / sm /
						// tabular-nums / muted) so index row and group
						// heading correspond by number AND type size.
						fontSize: 'sm',
						fontVariantNumeric: 'tabular-nums',
						letterSpacing: '0.04em',
						color: 'text.muted',
					})}
				>
					<GroupMarker group={group} index={index} />
					{`${String(index).padStart(2, '0')} — ${group.labelEn}`}
				</p>
				<h3
					className={css({
						margin: '0',
						fontFamily: 'heading',
						// Round-18 review (Issue #1266, g03): the group
						// heading is the scan target — `3xl` keeps a
						// category break unmistakable against the
						// `md`/`lg` ledger rows beneath it while the
						// sticky marker holds the section's place.
						fontSize: '3xl',
						fontWeight: '700',
						lineHeight: '1.3',
						color: 'text.default',
					})}
				>
					{group.label}
					<span lang="en" className={css({ color: 'text.muted', fontSize: 'lg' })}>
						{' '}
						/ {group.labelEn}
					</span>
				</h3>
				{/* Round-18: the count is ONE fact — it must never
				    wrap the digit away from 件. */}
				<span className={css({ ...noteMonoSm, marginInlineStart: 'auto', whiteSpace: 'nowrap' })}>
					{group.links.length} 件
				</span>
			</div>
			{/* Round-16 review (Issue #1266): the shelf note — one line
			    that says what kind of index this block is, so the three
			    external groups no longer open with identical
			    heading + rows. Round-22 (g03): on a mounted plate the
			    note moves INSIDE the ground as the plate's own
			    caption — the ledger keeps it above the open column —
			    so the note's POSITION is part of the group's spatial
			    signature, not just its words. */}
			{treatment.plate === 'ledger' && treatment.note ? (
				<p
					className={css({
						margin: '0',
						marginBlockStart: '3',
						fontFamily: 'sans',
						fontSize: 'sm',
						lineHeight: '1.6',
						color: 'text.muted',
						textWrap: 'pretty',
						maxWidth: '40rem',
					})}
				>
					{treatment.note}
				</p>
			) : null}
			{/* Round-20 review (Issue #1266, g03): the rows mount on
			    the group's own plate — ledger stays open, the other
			    shelves sit on a stock offcut or a raised sheet, so
			    the four groups differ by GROUND before any heading
			    is read. Round-22 (g03): `marginInlineStart` carries
			    the group's column indent (`treatment.inset`) — the
			    ledger sits flush, the stock offcut steps in, the
			    raised plate steps in furthest — so ground AND column
			    role both mark the group boundary. */}
			<div
				className={cx(
					PLATE_CLASS[treatment.plate],
					css({
						marginBlockStart: '4',
						marginInlineStart: treatment.inset === '0' ? '0' : treatment.inset,
					}),
				)}
			>
				{treatment.plate !== 'ledger' && treatment.note ? (
					<p
						className={css({
							margin: '0',
							marginBlockEnd: '3',
							fontFamily: 'sans',
							fontSize: 'sm',
							lineHeight: '1.6',
							color: 'text.muted',
							textWrap: 'pretty',
						})}
					>
						{treatment.note}
					</p>
				) : null}
				<ul
					data-testid={`links-group-${group.id}`}
					className={cx(
						listResetClassName,
						treatment.columns === 2
							? css({
									// Round-25 (g03): the accounts shelf is a
									// two-column card INDEX at `lg` — nine
									// handles scan as a directory, not as
									// nine repetitions of one ruled row.
									display: 'grid',
									gridTemplateColumns: {
										base: 'minmax(0, 1fr)',
										lg: 'repeat(2, minmax(0, 1fr))',
									},
									columnGap: '6',
									minWidth: '0',
								})
							: css({
									display: 'flex',
									flexDirection: 'column',
									minWidth: '0',
								}),
					)}
				>
					{group.links.map((link, linkIndex) =>
						treatment.columns === 2 ? (
							<DirectoryCardRow key={link.id} link={link} index={linkIndex + 1} />
						) : (
							<DirectoryRow
								key={link.id}
								link={link}
								index={linkIndex + 1}
								rowPadding={treatment.rowPadding}
								nameSize={treatment.nameSize}
							/>
						),
					)}
				</ul>
			</div>
		</div>
	);
}

/**
 * One index row: the row number, the service name and its ID
 * (handle / qualifier) share the leading cell so they can be
 * checked against each other at a glance; the destination —
 * hostname for external rows, the internal path for site rows —
 * sits at the right edge as auxiliary information (round-5 review,
 * Issue #1266).
 */
function DirectoryRow({
	link,
	index,
	rowPadding = '2',
	nameSize = 'md',
}: {
	link: AboutLink;
	index: number;
	/** Round-16: the group's own row density (`DirectoryTreatment`). */
	rowPadding?: '2' | '3' | '4';
	/** Round-16: the group's own service-name size. */
	nameSize?: 'md' | 'lg';
}) {
	const host = link.external ? linkHost(link.url) : link.url;
	return (
		<li
			className={css({
				// Round-9 review (Issue #1266): the row is a real
				// four-column ledger — index / service name / handle /
				// domain — so handles and domains line up vertically
				// across rows instead of floating inside one wrapped
				// cell. `minmax(0, …)` keeps long unbroken values from
				// pushing the row past the measure. Round-16: the SAME
				// grid serves every group — only the row's density and
				// name size vary, so the columns still align across
				// the whole directory.
				display: 'grid',
				gridTemplateColumns: {
					base: 'minmax(0, 1fr)',
					md: 'auto minmax(0, 1.2fr) minmax(0, 1fr) auto',
				},
				columnGap: '6',
				rowGap: '1',
				alignItems: 'baseline',
				paddingBlock: rowPadding,
				borderBlockEndWidth: '1px',
				borderBlockEndStyle: 'solid',
				borderBlockEndColor: 'border.subtle',
				'&:last-child': {
					borderBlockEndWidth: '0',
				},
			})}
		>
			<span
				className={css({
					fontFamily: 'mono',
					fontSize: 'sm',
					fontVariantNumeric: 'tabular-nums',
					color: 'text.muted',
					flexShrink: '0',
				})}
			>
				{String(index).padStart(2, '0')}
			</span>
			<a
				href={link.url}
				{...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
				className={css({
					fontFamily: 'sans',
					fontSize: nameSize,
					fontWeight: '600',
					color: 'text.accent',
					textDecoration: 'underline',
					textUnderlineOffset: '0.18em',
					textDecorationThickness: '1px',
					_hover: { textDecorationThickness: '2px' },
					_focusVisible: focusRing,
					minWidth: '0',
				})}
			>
				{link.title}
			</a>
			<span className={css({ ...noteMonoSm, minWidth: '0' })}>{link.description}</span>
			<span
				className={css({
					fontFamily: 'mono',
					fontSize: 'xs',
					color: 'text.muted',
					justifySelf: { base: 'start', md: 'end' },
					display: 'inline-flex',
					alignItems: 'baseline',
					gap: '1',
					whiteSpace: 'nowrap',
				})}
			>
				{host}
				{host ? <span aria-hidden="true">↗</span> : null}
			</span>
		</li>
	);
}

/**
 * One card of a two-column shelf (round-25 review, Issue #1266,
 * g03): the accounts group's nine entries stop imitating the
 * ruled ledger rows — each card is a compact index entry: the
 * ordinal, the service name at link weight and the host pinned
 * to the line's end on top, the handle/qualifier as a quiet
 * second line beneath. Every fact the ledger row carried is
 * still here; only the composition changes, so the shelf reads
 * as a directory of accounts rather than a repetition of rows.
 */
function DirectoryCardRow({ link, index }: { link: AboutLink; index: number }) {
	const host = link.external ? linkHost(link.url) : link.url;
	return (
		<li
			className={css({
				minWidth: '0',
				paddingBlock: '3',
				borderBlockEndWidth: '1px',
				borderBlockEndStyle: 'solid',
				borderBlockEndColor: 'border.subtle',
				display: 'flex',
				flexDirection: 'column',
				gap: '1',
			})}
		>
			<span
				className={css({
					display: 'inline-flex',
					alignItems: 'baseline',
					gap: '2',
					minWidth: '0',
					flexWrap: 'wrap',
				})}
			>
				<span
					aria-hidden="true"
					className={css({
						fontFamily: 'mono',
						fontSize: 'xs',
						fontVariantNumeric: 'tabular-nums',
						color: 'text.muted',
						flexShrink: '0',
					})}
				>
					{String(index).padStart(2, '0')}
				</span>
				<a
					href={link.url}
					{...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
					className={css({
						fontFamily: 'sans',
						fontSize: 'md',
						fontWeight: '600',
						color: 'text.accent',
						textDecoration: 'underline',
						textUnderlineOffset: '0.18em',
						textDecorationThickness: '1px',
						_hover: { textDecorationThickness: '2px' },
						_focusVisible: focusRing,
						minWidth: '0',
					})}
				>
					{link.title}
				</a>
				{host ? (
					<span
						aria-hidden="true"
						className={css({
							marginInlineStart: 'auto',
							fontFamily: 'mono',
							fontSize: 'xs',
							color: 'text.muted',
							whiteSpace: 'nowrap',
						})}
					>
						{host} ↗
					</span>
				) : null}
			</span>
			<span className={css({ ...noteMonoSm, color: 'text.muted', paddingInlineStart: '6' })}>
				{link.description}
			</span>
		</li>
	);
}

const inlineLinkStyle = css({
	color: 'text.accent',
	textDecoration: 'underline',
	textUnderlineOffset: '0.18em',
});

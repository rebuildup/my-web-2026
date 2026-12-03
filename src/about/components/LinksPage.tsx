import { css, cx } from '../../../styled-system/css';
import { FieldPaper, FigStamp } from '../../editorial/field-notes';
import { EditorialIndex } from '../../editorial/primitives/EditorialIndex';
import { listResetClassName } from '../../editorial/primitives/Flow';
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
import { focusRing, inlineIconRow, noteMonoSm } from '../../editorial/primitives/shared-styles';
import { ABOUT_LINK_GROUPS, type AboutLink, type AboutLinkGroup } from '../links';

/**
 * `/links` page composition (Issue #390; entrance + dense-index
 * rebuild in the Issue #1266 design-fix round).
 *
 * Presentation only — the inventory lives in `src/about/links.ts`
 * and reaches the page through the route, never through a fetch.
 *
 * Layout: skip link → hero → the `site` group as the ENTRANCE band
 * (the three internal pages are the page's protagonist, so they open
 * the directory as large doors instead of hiding mid-list) → ONE
 * external index: every non-site group is a ledger row whose heading
 * sits at left and whose links sit at right in aligned
 * name / handle / domain columns (round-3 follow-up — the three
 * look-alike group sections read as unrelated lists, not a
 * directory). A closing note still points contact-shaped requests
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
	// Round-3 follow-up (Issue #1266): the external groups are ONE
	// index, not three look-alike sections — the `site` doors keep
	// their entrance band, and every other group becomes a row of
	// the same ledger: heading at left, aligned link rows at right.
	const siteGroupIndex = visibleGroups.findIndex((group) => group.id === SITE_GROUP_ID);
	const siteGroup = siteGroupIndex >= 0 ? visibleGroups[siteGroupIndex] : undefined;
	// Each external group keeps its position in `visibleGroups` so the
	// ledger numbers agree with the hero's Groups index even when the
	// `site` group is not first.
	const externalGroups = visibleGroups
		.map((group, index) => ({ group, index: index + 1 }))
		.filter((entry) => entry.group.id !== SITE_GROUP_ID);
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
				description="公開している外部アカウントとサイト内ページの一覧です。連絡先は /contact に掲載している verified channel を参照してください。"
				asideLabel="Groups"
				aside={<LinksIndex groups={visibleGroups} />}
			/>
			<main id="main">
				{visibleGroups.length === 0 ? (
					<LinksEmptyState />
				) : (
					<>
						{siteGroup ? <EntranceSection group={siteGroup} index={siteGroupIndex + 1} /> : null}
						{externalGroups.length > 0 ? (
							<ExternalIndexSection groups={externalGroups} fig={siteGroup ? 'FIG.02' : 'FIG.01'} />
						) : null}
					</>
				)}
			</main>
		</>
	);
}

/** The group that IS this site — rendered as the entrance band. */
const SITE_GROUP_ID = 'site';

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

function groupEyebrow(group: AboutLinkGroup, index: number) {
	const icon = GROUP_ICONS[group.id] ?? FALLBACK_GROUP_ICON;
	return (
		<span className={css(inlineIconRow)}>
			<MaterialSymbol d={icon} size={14} />
			<FigStamp fig={`FIG.${String(index).padStart(2, '0')}`} />
			{`${String(index).padStart(2, '0')} — ${group.labelEn}`}
		</span>
	);
}

/**
 * The entrance band — the site's own pages as three large doors.
 * The whole card is the link: a visitor who came for `/portfolio`
 * or `/contact` meets it at display size, not as row three of an
 * index. `Grid` keeps the 3-up sheet on desktop and pairs the doors
 * on tablet; on phones they stack full-width.
 */
function EntranceSection({ group, index }: { group: AboutLinkGroup; index: number }) {
	return (
		<PageSection labelledBy={`links-group-${group.id}`} separator>
			<SectionHeading
				id={`links-group-${group.id}`}
				eyebrow={groupEyebrow(group, index)}
				title={group.label}
				variant="default"
			/>
			<Grid
				as="ul"
				columns={3}
				gap="4"
				data-testid={`links-group-${group.id}`}
				className={listResetClassName}
			>
				{group.links.map((link) => (
					<EntranceDoor key={link.id} link={link} />
				))}
			</Grid>
		</PageSection>
	);
}

function EntranceDoor({ link }: { link: AboutLink }) {
	return (
		<FieldPaper as="li" className={css({ padding: '0' })}>
			<a
				href={link.url}
				className={css({
					display: 'flex',
					flexDirection: 'column',
					gap: '2',
					height: '100%',
					padding: { base: '5', md: '6' },
					color: 'text.default',
					textDecoration: 'none',
					_hover: { backgroundColor: 'bg.subtle' },
					_focusVisible: focusRing,
				})}
			>
				<span
					className={css({
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.06em',
						color: 'text.muted',
					})}
				>
					{link.url}
				</span>
				<span
					className={css({
						fontFamily: 'heading',
						fontSize: 'xl',
						fontWeight: '700',
						lineHeight: '1.3',
						color: 'text.default',
					})}
				>
					{link.title}
				</span>
				<span
					className={css({
						marginBlockStart: 'auto',
						display: 'flex',
						alignItems: 'baseline',
						justifyContent: 'space-between',
						gap: '3',
					})}
				>
					<span
						lang="ja"
						className={css({ fontFamily: 'sans', fontSize: 'sm', color: 'text.muted' })}
					>
						{link.description}
					</span>
					<span aria-hidden="true" className={css({ color: 'text.accent', fontSize: 'lg' })}>
						→
					</span>
				</span>
			</a>
		</FieldPaper>
	);
}

/**
 * The external index — ONE section holding every non-site group as
 * a ledger row (round-3 follow-up, Issue #1266). Each group is a
 * two-cell row: the group's own heading at left (icon, JA label,
 * EN label, entry count — the same numbering the hero's Groups
 * index uses, so the two surfaces agree), and its links at right
 * as aligned columns: name · handle · domain. Groups are separated
 * by a single hairline inside the sheet — tighter than the
 * alternating-tone sections they replace, which read as three
 * unrelated lists instead of one directory.
 */
function ExternalIndexSection({
	groups,
	fig,
}: {
	groups: readonly { group: AboutLinkGroup; index: number }[];
	/** Plate number — `FIG.02` behind the entrance band, `FIG.01` without it. */
	fig: string;
}) {
	return (
		<PageSection labelledBy="links-index-heading" separator>
			<SectionHeading
				id="links-index-heading"
				eyebrow={
					<span className={css({ display: 'inline-flex', alignItems: 'center', gap: '2' })}>
						<FigStamp fig={fig} />
						INDEX — External
					</span>
				}
				title="外部リンク"
				titleEn="External index"
				variant="default"
			/>
			<div className={css({ marginBlockStart: '8' })}>
				{groups.map(({ group, index }) => (
					<ExternalIndexGroup key={group.id} group={group} index={index} />
				))}
			</div>
		</PageSection>
	);
}

/**
 * One ledger line of the index: group heading cell + link rows.
 * Below `lg` the two cells stack (heading first, rows under it);
 * the `14rem` label column keeps every group's row grid starting
 * at the same x, so name / handle / domain edges align across the
 * whole index, not just inside one group.
 */
function ExternalIndexGroup({ group, index }: { group: AboutLinkGroup; index: number }) {
	const icon = GROUP_ICONS[group.id] ?? FALLBACK_GROUP_ICON;
	return (
		<div
			id={`links-group-${group.id}`}
			className={css({
				display: 'grid',
				gridTemplateColumns: { base: 'minmax(0, 1fr)', lg: '14rem minmax(0, 1fr)' },
				columnGap: '6',
				rowGap: '4',
				// Round-4 design review (Issue #1266): the three domain
				// groups read as ONE index only if the whitespace says
				// where one domain ends and the next begins — the
				// gutter between groups doubles (`6` → `10`), while
				// the rows INSIDE a group tighten (`2` → `1`), so
				// "which field is this" lands before any entry.
				paddingBlock: '10',
				borderBlockStartWidth: '1px',
				borderBlockStartStyle: 'solid',
				borderBlockStartColor: 'border.subtle',
			})}
		>
			<div className={css({ minWidth: '0' })}>
				<p
					className={css({
						margin: '0',
						display: 'inline-flex',
						alignItems: 'center',
						gap: '2',
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.08em',
						color: 'text.muted',
					})}
				>
					<MaterialSymbol d={icon} size={14} />
					{`${String(index).padStart(2, '0')} — ${group.labelEn}`}
				</p>
				<h3
					className={css({
						margin: '0',
						marginBlockStart: '2',
						fontFamily: 'heading',
						// The domain word is the index's signpost — it
						// prints one step above the row titles so the
						// reader knows WHICH field they are entering
						// before the first entry (round-4 review).
						fontSize: '2xl',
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
				<p className={css({ ...noteMonoSm, marginBlockStart: '2' })}>{group.links.length} 件</p>
			</div>
			<ul
				data-testid={`links-group-${group.id}`}
				className={cx(
					listResetClassName,
					css({
						display: 'flex',
						flexDirection: 'column',
						minWidth: '0',
					}),
				)}
			>
				{group.links.map((link, linkIndex) => (
					<ExternalIndexRow key={link.id} link={link} index={linkIndex + 1} />
				))}
			</ul>
		</div>
	);
}

const externalIndexRowStyle = css({
	display: 'grid',
	// NAME · HANDLE · DOMAIN — three aligned columns on `md`+; on
	// phones the cells stack in reading order (name, handle, domain).
	gridTemplateColumns: { base: 'minmax(0, 1fr)', md: 'minmax(0, 1.3fr) minmax(0, 1fr) auto' },
	columnGap: '4',
	rowGap: '1',
	alignItems: 'baseline',
	// Round-4 design review (Issue #1266): rows inside one domain
	// pack tighter (`2` → `1`) so the group reads as a single
	// ruled list, while the domain gutter above breathes.
	paddingBlock: '1',
	borderBlockEndWidth: '1px',
	borderBlockEndStyle: 'solid',
	borderBlockEndColor: 'border.subtle',
	'&:last-child': {
		borderBlockEndWidth: '0',
	},
});

function ExternalIndexRow({ link, index }: { link: AboutLink; index: number }) {
	const host = link.external ? linkHost(link.url) : null;
	return (
		<li className={externalIndexRowStyle}>
			<span
				className={css({
					display: 'inline-flex',
					alignItems: 'baseline',
					gap: '2',
					minWidth: '0',
				})}
			>
				<span
					className={css({
						fontFamily: 'mono',
						fontSize: 'xs',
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
					})}
				>
					{link.title}
				</a>
			</span>
			<span className={css(noteMonoSm)}>{link.description}</span>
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
				{host ?? '—'}
				{host ? <span aria-hidden="true">↗</span> : null}
			</span>
		</li>
	);
}

const inlineLinkStyle = css({
	color: 'text.accent',
	textDecoration: 'underline',
	textUnderlineOffset: '0.18em',
});

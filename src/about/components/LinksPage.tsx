import { css } from '../../../styled-system/css';
import { FieldPaper, FigStamp } from '../../editorial/field-notes';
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
import { focusRing, inlineIconRow, noteMonoSm } from '../../editorial/primitives/shared-styles';
import type { SectionTone } from '../../editorial/primitives/tone-styles';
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
 * the directory as large doors instead of hiding mid-list) → one
 * dense ruled index per external group. External rows scan
 * vertically — name, account and destination host share ONE row —
 * and the groups are separated by alternating section stock
 * (`sunken` / `ground`) rather than by cards. A closing note still
 * points contact-shaped requests at `/contact` (the page
 * deliberately carries no e-mail address — Issue #390 keeps private
 * channels out of this surface).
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
					visibleGroups.map((group, index) =>
						group.id === SITE_GROUP_ID ? (
							<EntranceSection key={group.id} group={group} index={index + 1} />
						) : (
							<ExternalGroupSection
								key={group.id}
								group={group}
								index={index + 1}
								tone={index % 2 === 0 ? 'sunken' : 'ground'}
							/>
						),
					)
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
 * One external group as a dense ruled index. Each row is ONE flow —
 * index number, title link, account qualifier, destination host —
 * so the eye scans down a single column instead of zig-zagging
 * between a left text block and a centred URL (the IndexCard layout
 * the design review rejected). Hairlines separate rows; the section
 * tone alternates between groups for stock separation.
 */
function ExternalGroupSection({
	group,
	index,
	tone,
}: {
	group: AboutLinkGroup;
	index: number;
	tone: SectionTone;
}) {
	return (
		<PageSection labelledBy={`links-group-${group.id}`} separator tone={tone}>
			<SectionHeading
				id={`links-group-${group.id}`}
				eyebrow={groupEyebrow(group, index)}
				title={group.label}
				variant="default"
			/>
			<Stack as="ul" gap="0" data-testid={`links-group-${group.id}`} className={listResetClassName}>
				{group.links.map((link, linkIndex) => (
					<ExternalLinkRow key={link.id} link={link} index={linkIndex + 1} />
				))}
			</Stack>
		</PageSection>
	);
}

const externalRowStyle = css({
	display: 'flex',
	flexWrap: 'wrap',
	alignItems: 'baseline',
	gap: '3',
	paddingBlock: '2.5',
	borderBlockEndWidth: '1px',
	borderBlockEndStyle: 'solid',
	borderBlockEndColor: 'border.subtle',
	'&:last-child': {
		borderBlockEndWidth: '0',
	},
});

function ExternalLinkRow({ link, index }: { link: AboutLink; index: number }) {
	const host = link.external ? linkHost(link.url) : null;
	return (
		<li className={externalRowStyle}>
			<span
				className={css({
					fontFamily: 'mono',
					fontSize: 'xs',
					color: 'text.muted',
					minWidth: '2.5ch',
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
			<span className={css(noteMonoSm)}>{link.description}</span>
			{host ? (
				<span
					className={css({
						marginInlineStart: 'auto',
						fontFamily: 'mono',
						fontSize: 'xs',
						color: 'text.muted',
						display: 'inline-flex',
						alignItems: 'baseline',
						gap: '1',
					})}
				>
					{host}
					<span aria-hidden="true">↗</span>
				</span>
			) : null}
		</li>
	);
}

const inlineLinkStyle = css({
	color: 'text.accent',
	textDecoration: 'underline',
	textUnderlineOffset: '0.18em',
});

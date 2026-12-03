import { css } from '../../../styled-system/css';
import { EditorialIndex } from '../../editorial/primitives/EditorialIndex';
import { Stack, listResetClassName } from '../../editorial/primitives/Flow';
import { Split } from '../../editorial/primitives/Grid';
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
import {
	focusRing,
	inlineIconRow,
	ledeSansLg,
	noteMonoSm,
	pageTitle,
	vStackGap1,
} from '../../editorial/primitives/shared-styles';
import { Corkboard, Pin, WorkshopInk } from '../../editorial/workshop';
import { workshopTextures } from '../../editorial/workshop/textures';
import { ABOUT_LINK_GROUPS, type AboutLink, type AboutLinkGroup } from '../links';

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
			{/* Issue #1266 (Proposal L) — the supplier catalogue hangs
			    on the pegboard: the entry is the wall the reference
			    sheets are pegged to, the group index its own label rail. */}
			<WorkshopInk>
				<PageHero
					labelledBy="links-hero-title"
					eyebrow="my-web-2026 · /links"
					title="リンク集 / Links"
					description="公開している外部アカウントとサイト内ページの一覧です。連絡先は /contact に掲載している verified channel を参照してください。"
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
					visibleGroups.map((group, index) => (
						<LinkGroupSection key={group.id} group={group} index={index + 1} />
					))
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
			{/* Issue #1266 (Proposal L) — the directory is the
			    workshop's bulletin board: each group's rows are
			    pinned to the cork as one cluster. The `data-testid`
			    and list semantics stay on the same `<ul>`. */}
			<Corkboard className={css({ marginBlockStart: '6' })}>
				<Stack
					as="ul"
					gap="0"
					data-testid={`links-group-${group.id}`}
					className={listResetClassName}
				>
					{group.links.map((link) => (
						<LinkRow key={link.id} link={link} />
					))}
				</Stack>
			</Corkboard>
		</PageSection>
	);
}

function LinkRow({ link }: { link: AboutLink }) {
	const host = link.external ? linkHost(link.url) : null;
	return (
		// Issue #1266 (Proposal L) — each reference sheet is pegged:
		// the row carries its own push pin and the gutter keeps the
		// pin clear of the title column.
		<Split
			as="li"
			rowGap="2"
			separated
			className={css({ position: 'relative', paddingInlineStart: '7' })}
		>
			<Pin color="red" />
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
			<a
				href={link.url}
				{...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
				className={css({
					display: 'inline-flex',
					alignItems: 'center',
					gap: '2',
					alignSelf: { base: 'start', lg: 'center' },
					fontFamily: 'sans',
					fontSize: 'md',
					fontWeight: '600',
					color: 'text.accent',
					textDecoration: 'underline',
					textUnderlineOffset: '0.18em',
					textDecorationThickness: '1px',
					wordBreak: 'break-all',
					_hover: { textDecorationThickness: '2px' },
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

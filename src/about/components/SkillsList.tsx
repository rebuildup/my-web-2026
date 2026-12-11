import { css, cx } from '../../../styled-system/css';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { Grid } from '../../editorial/primitives/layout/Grid.tsx';
import { bodySansMd, noteSansSmBody } from '../../editorial/primitives/type/shared-styles.ts';
import { ArchivalStamp, FilmFramePlate, PerforationRails } from '../../editorial/screening';
import { SKILL_CATEGORY_LABELS, type SkillEntry, groupSkillsByContext } from '../profile/skills.ts';

/**
 * SkillsList — the evidence-linked skills view, grouped by the body
 * of work each technology primarily belongs to (Issue #391 data,
 * Issue #1296 presentation; chapter compositions Issue #1266
 * design-expansion round 2).
 *
 * Presentation only: it renders whatever `skills` it is given. The
 * data contract lives in `src/about/skills.ts` — every entry already
 * carries its evidence links, the current/past split, its primary
 * `context`, and (by construction) no proficiency claim.
 *
 * Why context groups (Issue #1296)
 * -------------------------------
 * The previous 「現在使用 / 過去に使用」 split was a toolchain
 * inventory: eighteen undifferentiated rows that never said WHICH
 * work a technology belonged to. The audit read that as momentum
 * loss. Grouping by `context` (the platform, Tastile, the After
 * Effects tools, past work) makes the project relationship visible;
 * the 「過去の制作」 group still keeps finished work visually
 * separate from the current toolchain, and each skill's evidence
 * row continues to name every work that demonstrates the use —
 * including the ones outside its primary group.
 *
 * Why three compositions (Issue #1266, g01 review)
 * ----------------------------------------------
 * The design review read the section as "the same density of rows
 * continuing" — four groups of identical ledger lines broke the
 * rhythm the page's opening acts established. Each context group is
 * now a programme CHAPTER with its own projection treatment:
 *
 *   - `platform` — the feature presentation: the site's own stack
 *     reads as the programme's main reel, a dense two-column ledger
 *     inside a `FilmFramePlate` (the gate the notes are projected
 *     through);
 *   - `tastile` / `creative-tools` — the supporting reels: each
 *     skill becomes a small programme card (name, family, one-line
 *     summary, evidence links) on a 3-up sheet, a different density
 *     from the ledger;
 *   - `past` — the archive print: finished work drops to a muted
 *     credits crawl on a sunken panel under an `ArchivalStamp`,
 *     visually subordinate to the current toolchain it no longer
 *     belongs to.
 *
 * Composes `Badge`-free editorial primitives and the screening
 * vocabulary only — no route, no binding, no peer obligation — so
 * the Storybook story stands alone.
 */

export interface SkillsListProps {
	readonly skills: readonly SkillEntry[];
	/**
	 * Issue #1266 round-10 (g01) — the `/about` act structure puts ONE
	 * showcase work at the axis of 興味 → 技術 → 経験, and the review
	 * asked the 技術 list to read the technologies that supported THAT
	 * work's production decision first. `priorityContextId` names the
	 * context group owning those skills (its chapter leads the list);
	 * `prioritySkillIds` are the exact entries that sort ahead inside
	 * every group. Both are optional — the standalone story and any
	 * other caller render the committed order unchanged.
	 */
	readonly priorityContextId?: string;
	readonly prioritySkillIds?: ReadonlySet<string>;
}

const groupLabelStyle = css({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'lg',
	fontWeight: '700',
	letterSpacing: '-0.01em',
	color: 'text.default',
});

const groupDescriptionStyle = css(noteSansSmBody);

const reelMarkerStyle = css({
	fontFamily: 'mono',
	fontSize: 'xs',
	fontWeight: '500',
	letterSpacing: '0.14em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

const groupCountStyle = css({
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.08em',
	fontVariantNumeric: 'tabular-nums',
	color: 'text.muted',
});

/* The ledger row — shared by the feature reel and the archive
   crawl. Tight padding, a quiet sans name, the category as bare
   mono text instead of a Badge pill, and the evidence links
   trailing at the row's end (Issue #1266 design-fix g01: the
   skills list is reference material, not a second protagonist). */
const itemStyle = css({
	display: 'flex',
	flexDirection: 'column',
	gap: '1',
	// Issue #1266 round-9 (g01) — the list is REFERENCE material now
	// that the 興味 act carries the showcase: rows tighten so the
	// whole repertoire reads as one dense spec sheet.
	paddingBlock: '1',
	borderBlockStartWidth: '1px',
	borderBlockStartColor: 'border.subtle',
	borderBlockStartStyle: 'solid',
});

const nameStyle = css({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'md',
	fontWeight: '600',
	lineHeight: '1.4',
	color: 'text.default',
});

const categoryStyle = css({
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.04em',
	color: 'text.muted',
});

const summaryStyle = css(noteSansSmBody);

const evidenceListStyle = css({
	listStyle: 'none',
	margin: '0',
	padding: '0',
	fontFamily: 'sans',
	fontSize: 'sm',
});

const emptyStyle = css({
	paddingBlock: '8',
	color: 'text.muted',
});

function SkillItem({ skill }: { skill: SkillEntry }) {
	return (
		<li className={itemStyle}>
			<Cluster as="header" align="baseline" gap="3">
				<h4 className={nameStyle}>{skill.name}</h4>
				<span className={categoryStyle}>{SKILL_CATEGORY_LABELS[skill.category]}</span>
				{skill.evidence.length > 0 ? (
					<Cluster
						as="ul"
						gap="3"
						align="baseline"
						aria-label={`${skill.name} の根拠`}
						className={cx(evidenceListStyle, css({ marginInlineStart: 'auto' }))}
					>
						{skill.evidence.map((evidence) => (
							<li key={evidence.href}>
								<TextLink
									href={evidence.href}
									rel={evidence.href.startsWith('http') ? 'noreferrer' : undefined}
								>
									{evidence.label}
								</TextLink>
							</li>
						))}
					</Cluster>
				) : null}
			</Cluster>
			{skill.summary ? <p className={summaryStyle}>{skill.summary}</p> : null}
		</li>
	);
}

/* -------------------------------------------------------------------------- */
/* Chapter shell — the "REEL n" marker every group opens with                  */
/* -------------------------------------------------------------------------- */

function ChapterHeader({
	reel,
	label,
	href,
	count,
	stamp,
}: {
	reel: string;
	label: string;
	href?: string;
	count: number;
	stamp?: string;
}) {
	return (
		<header
			className={css({
				display: 'flex',
				flexWrap: 'wrap',
				alignItems: 'baseline',
				gap: '3',
			})}
		>
			<span aria-hidden="true" className={reelMarkerStyle}>
				{reel}
			</span>
			<h3 className={groupLabelStyle}>
				{href ? (
					<TextLink href={href} rel={href.startsWith('http') ? 'noreferrer' : undefined}>
						{label}
					</TextLink>
				) : (
					label
				)}
			</h3>
			{stamp ? <ArchivalStamp>{stamp}</ArchivalStamp> : null}
			<span className={css({ marginInlineStart: 'auto' })}>
				<span className={groupCountStyle}>{String(count).padStart(2, '0')} entries</span>
			</span>
		</header>
	);
}

function ChapterFrame({
	reel,
	bucket,
	stamp,
	children,
}: {
	reel: string;
	bucket: {
		context: { label: string; href?: string; description?: string };
		skills: readonly SkillEntry[];
	};
	stamp?: string;
	children: React.ReactNode;
}) {
	const { context, skills } = bucket;
	return (
		<Stack as="section" gap="3" aria-label={context.label}>
			<Stack gap="1">
				<ChapterHeader
					reel={reel}
					label={context.label}
					href={context.href}
					count={skills.length}
					stamp={stamp}
				/>
				{context.description ? (
					<p className={groupDescriptionStyle}>{context.description}</p>
				) : null}
			</Stack>
			{children}
		</Stack>
	);
}

/* -------------------------------------------------------------------------- */
/* The three chapter compositions                                             */
/* -------------------------------------------------------------------------- */

type ChapterVariant = 'ledger' | 'cards' | 'archive';

/**
 * Which projection each context group gets. `platform` is the
 * feature reel (the site's own stack — the densest evidence), the
 * two product reels get the card sheet, and `past` is the archive
 * print. An undeclared context falls back to the card sheet rather
 * than fabricating a treatment.
 */
const CHAPTER_VARIANT: Readonly<Record<string, ChapterVariant>> = {
	platform: 'ledger',
	past: 'archive',
};

function chapterVariant(contextId: string): ChapterVariant {
	return CHAPTER_VARIANT[contextId] ?? 'cards';
}

/**
 * `ledger` — the feature reel: the platform stack as a two-column
 * dense ledger inside a film-frame plate, so the longest group
 * reads as ONE projected document instead of eight more rows.
 */
function LedgerChapter({ bucket, reel }: { bucket: ChapterBucket; reel: string }) {
	return (
		<ChapterFrame reel={reel} bucket={bucket}>
			{/* Issue #1266 round-11 (g01) — the plate's timecode chip
			    is pinned to the upper-right corner, and at `padding:
			    '4'` it sat ON the first ledger row's heading (the
			    TanStack Start card's tail was hidden under it). The
			    chip now owns its own top margin: `paddingBlockStart:
			    '12'` clears the ~37px the chip occupies, so the
			    timecode decorates the plate's edge instead of a
			    heading. */}
			<FilmFramePlate
				timecodeSeed={35}
				className={css({ paddingBlockStart: '12', paddingBlockEnd: '4', paddingInline: '4' })}
			>
				<ul
					className={cx(
						listResetClassName,
						css({
							display: 'grid',
							gridTemplateColumns: {
								base: '1fr',
								lg: 'repeat(2, minmax(0, 1fr))',
								xl: 'repeat(3, minmax(0, 1fr))',
							},
							columnGap: '6',
						}),
					)}
				>
					{bucket.skills.map((skill) => (
						<SkillItem key={skill.id} skill={skill} />
					))}
				</ul>
			</FilmFramePlate>
		</ChapterFrame>
	);
}

/* The programme card — the supporting reels' density: one bordered
   plate per skill, smaller than the ledger row because the chapter
   itself is the frame. */
const cardStyle = css({
	display: 'flex',
	flexDirection: 'column',
	gap: '2',
	minWidth: '0',
	height: '100%',
	padding: '3',
	backgroundColor: 'bg.surface',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	borderRadius: 'sm',
});

const cardNameStyle = css({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'md',
	fontWeight: '600',
	lineHeight: '1.4',
	color: 'text.default',
});

const cardEvidenceStyle = css({
	listStyle: 'none',
	margin: '0',
	padding: '0',
	fontFamily: 'sans',
	fontSize: 'sm',
	display: 'flex',
	flexWrap: 'wrap',
	gap: '2',
});

function SkillCard({ skill }: { skill: SkillEntry }) {
	return (
		<li className={cardStyle}>
			<Cluster as="header" align="baseline" gap="2">
				<h4 className={cardNameStyle}>{skill.name}</h4>
				<span className={categoryStyle}>{SKILL_CATEGORY_LABELS[skill.category]}</span>
			</Cluster>
			{skill.summary ? <p className={summaryStyle}>{skill.summary}</p> : null}
			{skill.evidence.length > 0 ? (
				<Cluster
					as="ul"
					gap="2"
					align="baseline"
					aria-label={`${skill.name} の根拠`}
					className={cardEvidenceStyle}
				>
					{skill.evidence.map((evidence) => (
						<li key={evidence.href}>
							<TextLink
								href={evidence.href}
								rel={evidence.href.startsWith('http') ? 'noreferrer' : undefined}
							>
								{evidence.label}
							</TextLink>
						</li>
					))}
				</Cluster>
			) : null}
		</li>
	);
}

/**
 * `cards` — the supporting reels: each skill its own small plate on
 * a 3-up sheet. Perforation rails above and below keep the sheet
 * reading as a strip of frames.
 */
function CardsChapter({ bucket, reel }: { bucket: ChapterBucket; reel: string }) {
	return (
		<ChapterFrame reel={reel} bucket={bucket}>
			<PerforationRails>
				<Grid
					as="ul"
					columns={3}
					gap="3"
					equalRows
					className={cx(listResetClassName, css({ paddingBlock: '3' }))}
				>
					{bucket.skills.map((skill) => (
						<SkillCard key={skill.id} skill={skill} />
					))}
				</Grid>
			</PerforationRails>
		</ChapterFrame>
	);
}

/**
 * `archive` — the past-work print: finished tools drop to a muted
 * ledger on a sunken panel under an archival stamp, so the archive
 * reads as reference material beside (not inside) the current
 * toolchain's projections.
 */
function ArchiveChapter({ bucket, reel }: { bucket: ChapterBucket; reel: string }) {
	return (
		<ChapterFrame reel={reel} bucket={bucket} stamp="Past work">
			<div
				className={css({
					padding: '4',
					backgroundColor: 'bg.subtle',
					borderWidth: '1px',
					borderStyle: 'solid',
					borderColor: 'border.subtle',
					borderRadius: 'sm',
				})}
			>
				<ul className={listResetClassName}>
					{bucket.skills.map((skill) => (
						<SkillItem key={skill.id} skill={skill} />
					))}
				</ul>
			</div>
		</ChapterFrame>
	);
}

type ChapterBucket = {
	readonly context: {
		readonly id: string;
		readonly label: string;
		readonly description?: string;
		readonly href?: string;
	};
	readonly skills: readonly SkillEntry[];
};

export function SkillsList({ skills, priorityContextId, prioritySkillIds }: SkillsListProps) {
	const groups = groupSkillsByContext(skills);
	/* Round-10 (g01): the axis work's evidence reads FIRST — its
	   context chapter leads, and the cited skills sort ahead inside
	   every group. Stable sorts keep committed order everywhere
	   else; an undeclared priority id simply matches nothing. */
	const orderedGroups =
		priorityContextId === undefined
			? groups
			: [
					...groups.filter((bucket) => bucket.context.id === priorityContextId),
					...groups.filter((bucket) => bucket.context.id !== priorityContextId),
				];
	const orderSkills = (list: readonly SkillEntry[]): readonly SkillEntry[] =>
		prioritySkillIds === undefined || prioritySkillIds.size === 0
			? list
			: [...list].sort(
					(a, b) => Number(prioritySkillIds.has(b.id)) - Number(prioritySkillIds.has(a.id)),
				);
	if (groups.length === 0) {
		return (
			<Stack as="output" gap="2" className={emptyStyle}>
				<p className={css(bodySansMd)}>根拠となる制作記録が確認できた技術はまだありません。</p>
			</Stack>
		);
	}
	return (
		<Stack gap="6">
			{orderedGroups.map((bucket, index) => {
				const reel = `REEL ${String(index + 1).padStart(2, '0')}`;
				const variant = chapterVariant(bucket.context.id);
				const chapter = { ...bucket, skills: orderSkills(bucket.skills) };
				if (variant === 'ledger') {
					return <LedgerChapter key={bucket.context.id} bucket={chapter} reel={reel} />;
				}
				if (variant === 'archive') {
					return <ArchiveChapter key={bucket.context.id} bucket={chapter} reel={reel} />;
				}
				return <CardsChapter key={bucket.context.id} bucket={chapter} reel={reel} />;
			})}
		</Stack>
	);
}

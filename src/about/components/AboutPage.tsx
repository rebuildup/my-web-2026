import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { css, cx } from '../../../styled-system/css';
import { PetCompanion, petSafeAreaStyle } from '../../editorial/mascot';
import { SkipLink } from '../../editorial/primitives/blocks/SkipLink.tsx';
import { Badge } from '../../editorial/primitives/controls/Badge.tsx';
import { Button } from '../../editorial/primitives/controls/Button.tsx';
import { ControlLink } from '../../editorial/primitives/controls/ControlLink.tsx';
import { Disclosure } from '../../editorial/primitives/controls/Disclosure.tsx';
import { Panel } from '../../editorial/primitives/feedback/Panel.tsx';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol.tsx';
import {
	ARROW_FORWARD_PATH,
	CODE_BRACKETS_PATH,
	COMPUTER_PATH,
	TV_PATH,
} from '../../editorial/primitives/media/materialSymbolPaths.ts';
import {
	bodySansMd,
	noteSansSm,
	pageTitle,
	rowWrapGap3,
} from '../../editorial/primitives/type/shared-styles.ts';
import { SKILL_ICON_GROUPS } from '../profile/skills.ts';
import type { AboutPageData } from '../profile/types.ts';

/**
 * AboutPage — `/about` route surface (presentation only).
 *
 * Issue #1555 (owner review round 4 — 全体構成の再設計). The page is
 * ONE continuous composition on the home route's reading grid, and it
 * is narrated as a single figure — 「この人物は誰か → 何を作れるか →
 * それを裏づける経歴 → 実際の作品 → 次の操作」:
 *
 *   1. 人物導入 — the page PROTAGONIST, on the bare canvas ground with
 *      no card under the breadcrumb (the home hero's voice): portrait,
 *      handle, name (h1), affiliation, lead, the 制作領域 line, and
 *      the SNS row read as ONE block.
 *   2. 何を作れるか — the page's SINGLE white plane: the Web / 映像 /
 *      ツール areas (colored glyph + label + note, NOT tiles) flow
 *      directly into the 48-skill icon wall's two category rows. One
 *      information boundary, one heading.
 *   3. 経歴 — the vertical-axis timeline figure on the ground: the
 *      裏づけ of the person introduced above, 現在地 highlighted.
 *   4. 制作物 — the asymmetric media grid on the ground (1 large + 2
 *      small); only the work covers are planes (media frames), the
 *      home `WorkLink` pattern.
 *   5. リンク — the site-internal ghost `Button` row.
 *
 * Planes appear at exactly two kinds of boundary: the capability
 * catalogue (one surface) and published media (cover frames). Every
 * text section sits on the ground, the way home renders its hero and
 * prose — no per-section white cards, no stacked boxes under the
 * breadcrumb. Spacing follows the golden-ratio ramp in three levels:
 * the hero→capability handoff (8/10 — one continuous unit), the
 * chapter gaps (10/16), and in-group gaps (2–4).
 *
 * `portrait` and `social` arrive as rendered nodes from the route:
 * the glyph assets (the home `ProfileIcon`, the brand glyph paths in
 * `src/home/social-icons.ts`) are home-owned, and `about` may not
 * import `home` (AGENTS.md §3) — the route composes them, the page
 * owns the placement.
 *
 * The companion character (Issue #274) is not a section: it is a
 * page-level floating overlay drawn once after the footer.
 */

export interface AboutPageProps {
	data: AboutPageData;
	/**
	 * Route-owned page chrome rendered inside the page footer (Issue
	 * #1296): the reactions widget and the compact privacy pointer.
	 */
	footerExtras?: ReactNode;
	/** Route-supplied portrait glyph (the home `ProfileIcon`). */
	portrait?: ReactNode;
	/** Route-supplied SNS icon link row (home brand glyphs). */
	social?: ReactNode;
}

/**
 * The page reads on the home route's exact column: one 800px measure
 * between two flexible gutters, every direct child on column 2.
 * (`src/routes/index.tsx` `HomeRoute` main.) Children carry their own
 * chapter spacing so the page owns one explicit three-level rhythm
 * instead of one uniform row gap.
 */
const pageGrid = css({
	display: 'grid',
	gridTemplateColumns: '1fr minmax(0, min({sizes.measure}, 100% - var(--gutter) * 2)) 1fr',
	'--gutter': { base: '{spacing.4}', md: '{spacing.6}', lg: '{spacing.8}' },
	'& > *': { gridColumn: '2', minWidth: '0' },
	rowGap: '0',
	paddingBlockEnd: { base: '10', md: '16' },
	color: 'text.default',
});

/** Section heading — stacked, full width, the home title voice. */
const sectionHeading = css({
	margin: '0',
	fontFamily: 'heading',
	fontWeight: '700',
	fontSize: 'lg',
	lineHeight: '1.4',
	letterSpacing: '-0.01em',
});

/** Small Japanese section note (the home muted note voice). */
const sectionNote = css(noteSansSm, {
	margin: '0',
});

/**
 * Chapter gap — the LARGE beat between the page's acts (level 2 of
 * the spacing hierarchy). The hero→capability handoff is deliberately
 * tighter (see `handoffGap`): the two read as one unit.
 */
const chapterGap = css.raw({
	marginBlockStart: { base: '10', md: '16' },
});

/** Hero → capability: one continuous unit, a smaller beat than a chapter gap. */
const handoffGap = css.raw({
	marginBlockStart: { base: '8', md: '10' },
});

/** Heading → content: the shared in-section beat (level 3). */
const headingGap = css.raw({
	display: 'grid',
	gap: '4',
});

export function AboutPage({ data, footerExtras, portrait, social }: AboutPageProps) {
	return (
		// Issue #767 — the fixed companion occupies the bottom-right
		// corner; the page reserves that corridor so its text never
		// scrolls underneath. See `src/editorial/mascot/behavior/safe-area.ts`.
		<div className={petSafeAreaStyle}>
			<SkipLink href="#about-main" />
			<main id="about-main" className={pageGrid}>
				<IdentityHero identity={data.identity} portrait={portrait} social={social} />
				<CapabilitySection />
				<HistorySection entries={data.career} />
				<WorksSection projects={data.experience} />
				<SiteLinksSection />
				{footerExtras ? <div className={css(chapterGap)}>{footerExtras}</div> : null}
			</main>
			<PetCompanion />
		</div>
	);
}

/* -------------------------------------------------------------------------- */
/* 1. 人物導入 — the protagonist, on the ground                               */
/* -------------------------------------------------------------------------- */

/**
 * The identity block: name・所属・制作領域・SNS as ONE unit, no card.
 * The portrait anchors the block at the left; the name is the page's
 * h1 at the home hero's display voice; the 制作領域 line closes the
 * unit and hands the reader to the capability section below.
 */
function IdentityHero({
	identity,
	portrait,
	social,
}: {
	identity: AboutPageData['identity'];
	portrait?: ReactNode;
	social?: ReactNode;
}) {
	return (
		<section
			aria-labelledby="about-identity-heading"
			className={css({
				display: 'grid',
				rowGap: '4',
				paddingBlockStart: { base: '10', md: '16' },
			})}
		>
			<div
				className={css({
					display: 'flex',
					alignItems: 'center',
					gap: '4',
					minWidth: '0',
				})}
			>
				{portrait ? (
					<span
						aria-hidden="true"
						className={css({
							display: 'flex',
							width: { base: '64px', md: '96px' },
							aspectRatio: '1',
							flexShrink: '0',
							'& > *': { width: '100%', height: '100%' },
						})}
					>
						{portrait}
					</span>
				) : null}
				<span
					className={css({
						display: 'flex',
						flexDirection: 'column',
						minWidth: '0',
						gap: '1',
					})}
				>
					<strong className={css({ fontSize: 'xl', lineHeight: '1.2' })}>{identity.handle}</strong>
					<h1 id="about-identity-heading" className={css(pageTitle, { margin: '0' })}>{identity.name}</h1>
					{/* Round-3 audit: the Before profile carried the affiliation
					    and the school year — keep them on the hero as its own
					    attribute line. */}
					<p
						lang="ja"
						className={css({
							margin: '0',
							fontFamily: 'sans',
							fontSize: 'sm',
							color: 'text.muted',
						})}
					>
						{identity.role}
					</p>
				</span>
			</div>
			<p lang="ja" className={css(bodySansMd, { margin: '0' })}>
				{identity.lead}
			</p>
			{/* The 制作領域 line — the same sentence the home hero carries.
			    It closes the identity unit and hands off to the capability
			    section below; the area columns there unpack it. */}
			<p lang="ja" className={css(bodySansMd, { margin: '0' })}>
				Web制作 / 映像制作 / ツール制作
			</p>
			{social ? (
				<nav
					aria-label="SNS"
					className={css({ display: 'flex', alignItems: 'center', gap: '1', flexWrap: 'wrap' })}
				>
					{social}
				</nav>
			) : null}
		</section>
	);
}

/* -------------------------------------------------------------------------- */
/* 2. 何を作れるか — the page's single white plane                            */
/* -------------------------------------------------------------------------- */

/** The three maker areas: label + one line, colored category glyph. */
const MAKER_AREAS: ReadonlyArray<{
	label: string;
	note: string;
	icon: string;
	hue: string;
}> = [
	{
		label: 'Web制作',
		note: 'サイト・アプリ・ツールの設計と実装',
		icon: CODE_BRACKETS_PATH,
		hue: 'accent.category.code',
	},
	{
		label: '映像制作',
		note: 'MV・モーショングラフィックス・ロゴ',
		icon: TV_PATH,
		hue: 'accent.category.design',
	},
	{
		label: 'ツール制作',
		note: '配布・運用まで含む product',
		icon: COMPUTER_PATH,
		hue: 'accent.category.tool',
	},
];

/**
 * The capability section — the ONE information boundary the page
 * draws. Inside a single white plane, the three 制作領域 columns (the
 * hero's 領域 line, unpacked) sit above the two 48-skill category
 * rows, so areas and skills read as one answer to 「この人物が何を
 * 作れるか」 — not three floating tiles plus a detached icon band.
 * SP stacks the areas as icon-left rows so the notes never wrap
 * character by character (re-audit).
 */
function CapabilitySection() {
	return (
		<section aria-labelledby="about-skills-heading" className={css(handoffGap, headingGap)}>
			<h2 id="about-skills-heading" className={sectionHeading}>
				スキル / Skills
			</h2>
			<Panel variant="surface" radius="lg" padding="6">
				<div
					className={css({
						display: 'grid',
						rowGap: { base: '6', md: '8' },
					})}
				>
					{/* The three areas: one row of columns on md, stacked
					    icon-left rows on SP — shared glyph size, label and
					    note baselines, no per-area boxes. */}
					<ul
						aria-label="制作の分野"
						className={css({
							listStyle: 'none',
							margin: '0',
							padding: '0',
							display: 'grid',
							gap: '4',
							gridTemplateColumns: { base: 'minmax(0, 1fr)', md: 'repeat(3, minmax(0, 1fr))' },
						})}
					>
						{MAKER_AREAS.map((area) => (
							<li
								key={area.label}
								className={css({
									display: 'flex',
									alignItems: 'flex-start',
									gap: '3',
									minWidth: '0',
								})}
							>
								<MaterialSymbol
									d={area.icon}
									size={24}
									className={css({ color: area.hue, flexShrink: '0', marginBlockStart: '1' })}
								/>
								<span
									className={css({
										display: 'flex',
										flexDirection: 'column',
										gap: '1',
										minWidth: '0',
									})}
								>
									<span
										lang="ja"
										className={css({
											fontFamily: 'sans',
											fontSize: 'md',
											fontWeight: '700',
											lineHeight: '1.5',
										})}
									>
										{area.label}
									</span>
									<span lang="ja" className={css(noteSansSm, { margin: '0' })}>
										{area.note}
									</span>
								</span>
							</li>
						))}
					</ul>
					{/* Skills — two category rows, grouped per the committed
					    stack lane grouping (the same `Design & media` /
					    `Code & platform` lanes the GitHub profile renders). The
					    icon FILES are the committed public assets
					    (`public/github-profile/skills/*.svg`); the id lists are
					    authored content owned by `about/profile/skills.ts`,
					    which cross-checks every id against the committed files. */}
					{SKILL_ICON_GROUPS.map((group) => (
						<div key={group.label} className={css({ display: 'grid', gap: '3' })}>
							<h3
								className={css({
									margin: '0',
									fontFamily: 'mono',
									fontSize: 'xs',
									fontWeight: '600',
									letterSpacing: '0.06em',
									textTransform: 'uppercase',
									color: 'text.muted',
								})}
							>
								{group.label}
							</h3>
							<ul
								aria-label={group.label}
								className={css({
									listStyle: 'none',
									margin: '0',
									padding: '0',
									display: 'flex',
									flexWrap: 'wrap',
									alignItems: 'center',
									gap: '3',
								})}
							>
								{group.icons.map((icon) => (
									<li key={icon.id} title={icon.title}>
										<img
											src={icon.src}
											alt=""
											width={32}
											height={32}
											loading="lazy"
											decoding="async"
											className={css({
												display: 'block',
												width: '32px',
												height: '32px',
												borderRadius: 'sm',
											})}
										/>
										<span
											className={css({
												position: 'absolute',
												width: '1px',
												height: '1px',
												overflow: 'hidden',
												clipPath: 'inset(50%)',
											})}
										>
											{icon.title}
										</span>
									</li>
								))}
							</ul>
						</div>
					))}
				</div>
			</Panel>
		</section>
	);
}

/* -------------------------------------------------------------------------- */
/* 3. 経歴 — the axis timeline figure (the profile's 裏づけ)                   */
/* -------------------------------------------------------------------------- */

const timelineList = css({
	listStyle: 'none',
	margin: '0',
	padding: '0',
	display: 'grid',
	gap: '4',
	position: 'relative',
	// The axis: one vertical line every node sits on.
	paddingInlineStart: '6',
	_before: {
		content: '""',
		position: 'absolute',
		insetBlock: '1',
		insetInlineStart: '4px',
		width: '2px',
		backgroundColor: 'border.subtle',
	},
});

const timelineRow = css({
	display: 'flex',
	gap: '3',
	alignItems: 'baseline',
	position: 'relative',
	minWidth: '0',
	// The node: a filled circle riding the axis.
	_before: {
		content: '""',
		position: 'absolute',
		insetInlineStart: '-6px',
		top: '0.5em',
		width: '10px',
		height: '10px',
		borderRadius: 'full',
		backgroundColor: 'bg.surface',
		border: '2px solid',
		borderColor: 'accent.category.code',
		transform: 'translateX(-50%)',
	},
});

const timelineRowCurrent = css({
	_before: {
		backgroundColor: 'accent.category.code',
		borderColor: 'accent.category.code',
		width: '14px',
		height: '14px',
	},
});

const historyDate = css({
	fontFamily: 'mono',
	fontSize: 'xs',
	color: 'text.muted',
	flexShrink: '0',
	width: '7ch',
});

const historyTitle = css({
	fontFamily: 'sans',
	fontSize: 'md',
	color: 'text.default',
});

/**
 * The timeline figure on the bare ground: one vertical axis, a node
 * per verified entry, the CURRENT state entry carrying the filled
 * node + the 「現在地」 badge (the highlight answers "where am I on
 * this line" without a word of prose). Entries whose record carries a
 * summary keep the line itself as the visible 要点; the summaries
 * live behind the one collapsed toggle below the rows. The section
 * reads as the 裏づけ of the person introduced above — the axis ends
 * at 現在地, and the works grid below is what that line produced.
 */
function HistorySection({ entries }: { entries: AboutPageData['career'] }) {
	// Round-3 audit: the axis shows the MAJOR entries (awards, published
	// works, the current state); activity texture sits behind the one
	// collapsed Details toggle. The file's own order IS the chronological
	// order (the data contract test pins it), and the planned entry keeps
	// a 予定 badge so 予定と実績 never read as the same kind of row.
	const major = entries.filter((entry) => entry.tier !== 'detail');
	const details = entries.filter((entry) => entry.tier === 'detail');
	const currentIndex = major.findIndex((entry) => entry.kind === 'state');
	return (
		<section aria-labelledby="about-history-heading" className={css(chapterGap, headingGap)}>
			<h2 id="about-history-heading" className={sectionHeading}>
				経歴 / History
			</h2>
			{major.length === 0 ? (
				<p lang="ja" className={sectionNote}>
					公開が承認された経歴項目はまだありません。
				</p>
			) : (
				<>
					<ul className={timelineList}>
						{major.map((entry, index) => (
							<li
								key={entry.id}
								className={cx(timelineRow, index === currentIndex && timelineRowCurrent)}
							>
								<span className={historyDate}>{entry.dateLabel}</span>
								<span lang="ja" className={historyTitle}>
									{entry.title}
								</span>
								{entry.kind === 'planned' ? <Badge tone="neutral">予定</Badge> : null}
								{index === currentIndex ? <Badge tone="accent">現在地</Badge> : null}
							</li>
						))}
					</ul>
					{details.length > 0 ? (
						<Disclosure summary={<span className={css(noteSansSm)}>詳しく見る / Details</span>}>
							<ul
								className={css({
									listStyle: 'none',
									margin: '0',
									padding: '0',
									display: 'grid',
									gap: '2',
									paddingBlockStart: '2',
								})}
							>
								{details.map((entry) => (
									<li key={entry.id} lang="ja" className={css(noteSansSm)}>
										<span
											className={cx(
												historyDate,
												css({ display: 'inline-block', marginInlineEnd: '2' }),
											)}
										>
											{entry.dateLabel}
										</span>
										{entry.title}
									</li>
								))}
							</ul>
						</Disclosure>
					) : null}
				</>
			)}
		</section>
	);
}

/* -------------------------------------------------------------------------- */
/* 4. 制作物 — the asymmetric media grid                                      */
/* -------------------------------------------------------------------------- */

const workFrame = css({
	display: 'block',
	aspectRatio: '16 / 9',
	borderRadius: 'md',
	overflow: 'hidden',
	backgroundColor: 'bg.surface',
});

const workThumb = css({
	display: 'block',
	width: '100%',
	height: '100%',
	objectFit: 'cover',
});

/**
 * The asymmetric grid: EXACTLY three works, 1 large + 2 small, no
 * remainder. The large work spans the two left columns and both rows
 * (its 16:9 frame fills the double area); the two smalls stack in the
 * right column. A catalogue with fewer than three renders the plain
 * grid instead — an asymmetric layout with a hole is the defect, not
 * the composition. The covers are the section's only planes (media
 * frames, the home `WorkLink` basis); titles sit under the frames on
 * the ground.
 */
function WorksSection({ projects }: { projects: AboutPageData['experience'] }) {
	// The works pickup shows THREE projects, no more: the bento (1 large +
	// 2 small) needs exactly three so no slot is left half-filled, and the
	// full catalogue has its own owner — the "もっと見る" link hands the
	// visitor to /portfolio instead of duplicating it here.
	// Round-3 audit: a slot must never sit empty — the pickup walks the
	// narrative order and takes the first three projects that can render
	// their OWN published cover (a project without a usable cover stays
	// reachable through /portfolio, never faked here).
	const coverBearing = projects.filter((p) => (p.media.find((m) => m.isCover) ?? p.media[0])?.url);
	const pickup = coverBearing.slice(0, 3);
	const [first, ...rest] = pickup;
	const bento = pickup.length === 3 && first !== undefined;
	return (
		<section aria-labelledby="about-works-heading" className={css(chapterGap, headingGap)}>
			<h2 id="about-works-heading" className={sectionHeading}>
				制作物 / Works
			</h2>
			{projects.length === 0 ? (
				<p lang="ja" className={sectionNote}>
					公開作品はまだありません。
				</p>
			) : bento && first ? (
				<div
					className={css({
						display: 'grid',
						// SP keeps the hierarchy too: the large work takes the full
						// width (both columns) and the two auxiliaries sit beside
						// each other — not three equal stacked rows (round-3 audit).
						gridTemplateColumns: {
							base: 'repeat(2, minmax(0, 1fr))',
							md: 'repeat(3, minmax(0, 1fr))',
						},
						gridTemplateRows: {
							base: 'repeat(2, minmax(0, auto))',
							md: 'repeat(2, minmax(0, 1fr))',
						},
						gap: '4',
					})}
				>
					<ControlLink
						href={`/portfolio/${first.slug}`}
						className={css({
							display: 'grid',
							gap: '2',
							minWidth: '0',
							gridColumn: '1 / 3',
							gridRow: { base: '1', md: '1 / 3' },
							alignContent: 'start',
						})}
					>
						<span className={workFrame}>
							<ProjectThumb project={first} />
						</span>
						<span lang="ja" className={workTitle}>
							{first.title}
						</span>
					</ControlLink>
					{rest.slice(0, 2).map((project) => (
						<ControlLink
							key={project.id}
							href={`/portfolio/${project.slug}`}
							className={css({ display: 'grid', gap: '2', minWidth: '0', alignContent: 'start' })}
						>
							<span className={workFrame}>
								<ProjectThumb project={project} />
							</span>
							<span lang="ja" className={workTitle}>
								{project.title}
							</span>
						</ControlLink>
					))}
				</div>
			) : (
				<div
					className={css({
						display: 'grid',
						gridTemplateColumns: { base: 'minmax(0, 1fr)', md: 'repeat(3, minmax(0, 1fr))' },
						gap: '4',
					})}
				>
					{projects.map((project) => (
						<ControlLink
							key={project.id}
							href={`/portfolio/${project.slug}`}
							className={css({ display: 'grid', gap: '2', minWidth: '0' })}
						>
							<span className={workFrame}>
								<ProjectThumb project={project} />
							</span>
							<span lang="ja" className={workTitle}>
								{project.title}
							</span>
						</ControlLink>
					))}
				</div>
			)}
			<ControlLink
				href="/portfolio"
				className={css({
					display: 'inline-flex',
					alignItems: 'center',
					gap: '1',
					fontFamily: 'sans',
					fontSize: 'sm',
					width: 'fit-content',
					borderRadius: 'md',
				})}
			>
				もっと見る / Portfolio
				<MaterialSymbol d={ARROW_FORWARD_PATH} size={14} />
			</ControlLink>
		</section>
	);
}

const workTitle = css({
	fontFamily: 'sans',
	fontSize: 'sm',
	color: 'text.default',
	whiteSpace: 'nowrap',
	overflow: 'hidden',
	textOverflow: 'ellipsis',
});

/* -------------------------------------------------------------------------- */
/* 5. リンク                                                                   */
/* -------------------------------------------------------------------------- */

/** The site-internal reference row — the same ghost `Button` row the home hero and footer use. */
const SITE_REFERENCE_LINKS: ReadonlyArray<{ href: string; label: string }> = [
	{ href: '/links', label: 'リンク集' },
	{ href: '/commission', label: '制作依頼' },
	{ href: '/keyboard', label: 'キーボード配列' },
	{ href: '/stack', label: '開発スタック' },
];

function SiteLinksSection() {
	return (
		<nav
			aria-label="サイト内リファレンス"
			className={css(rowWrapGap3, chapterGap, {
				justifyContent: { base: 'flex-start', md: 'flex-start' },
			})}
		>
			{SITE_REFERENCE_LINKS.map((item) => (
				<Button
					key={item.href}
					as="a"
					href={item.href}
					variant="ghost"
					size="sm"
					icon={<MaterialSymbol d={ARROW_FORWARD_PATH} size={14} />}
				>
					{item.label}
				</Button>
			))}
		</nav>
	);
}

/* -------------------------------------------------------------------------- */
/* Work thumbnail                                                             */
/* -------------------------------------------------------------------------- */

/**
 * One featured-work cover. The media URL is composed by the portfolio
 * loader from the published media row; when the object cannot be
 * fetched (unbound media domain, missing object) the frame swaps to
 * the plain fill instead of rendering the broken-image glyph — the
 * same non-destructive fallback the portfolio media figure paints.
 */
type WorkProject = AboutPageData['experience'][number];

function ProjectThumb({ project }: { project: WorkProject }) {
	const cover = project.media.find((m) => m.isCover) ?? project.media[0] ?? null;
	// A media row with no published URL paints the same plain fill the
	// null-media branch paints: an `<img>` with no `src` renders as the
	// browser's broken-image glyph, which is an error state, not a fact.
	if (cover === null || cover.url === null) {
		return (
			<span
				aria-hidden="true"
				className={css({
					display: 'block',
					width: '100%',
					height: '100%',
					backgroundColor: 'bg.subtle',
				})}
			/>
		);
	}
	return <WorkThumb cover={cover} />;
}

function WorkThumb({ cover }: { cover: AboutPageData['experience'][number]['media'][number] }) {
	const [errored, setErrored] = useState(false);
	const imgRef = useRef<HTMLImageElement>(null);
	// A cover whose request fails BEFORE hydration (the SSR `<img>` 404s
	// while the client bundle is still downloading) fires no `onError` a
	// React handler sees — the browser's broken-image glyph would persist
	// for the page's whole life. On mount, an img that already finished
	// loading with no natural width IS a failed load: retire it to the
	// plain fill, exactly as a post-hydration `onError` would.
	useEffect(() => {
		const img = imgRef.current;
		if (img?.complete && img.naturalWidth === 0) setErrored(true);
	}, []);
	return (
		<span
			role={errored ? undefined : 'img'}
			aria-label={errored ? undefined : cover.alt}
			className={css({
				display: 'block',
				width: '100%',
				height: '100%',
				backgroundColor: errored ? 'bg.subtle' : 'transparent',
			})}
		>
			{errored ? null : (
				<img
					ref={imgRef}
					src={cover.url ?? undefined}
					alt=""
					width={cover.width ?? undefined}
					height={cover.height ?? undefined}
					loading="lazy"
					decoding="async"
					onError={() => setErrored(true)}
					className={workThumb}
				/>
			)}
		</span>
	);
}

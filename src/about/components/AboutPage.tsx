import type { ReactNode } from 'react';
import { useState } from 'react';
import { css, cx } from '../../../styled-system/css';
import { PetCompanion, petSafeAreaStyle } from '../../editorial/mascot';
import { SkipLink } from '../../editorial/primitives/blocks/SkipLink.tsx';
import { Button } from '../../editorial/primitives/controls/Button.tsx';
import { ControlLink } from '../../editorial/primitives/controls/ControlLink.tsx';
import { Disclosure } from '../../editorial/primitives/controls/Disclosure.tsx';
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
	rowWrapGap3,
	sizeTitle,
} from '../../editorial/primitives/type/shared-styles.ts';
import type { SkillCategory } from '../profile/skills.ts';
import type { AboutPageData } from '../profile/types.ts';

/**
 * AboutPage — `/about` route surface (presentation only).
 *
 * Issue #1555 (owner review round 2 — zero-base rebuild). The page is
 * FIVE blocks on the home route's reading grid (`src/routes/index.tsx`):
 * the same off-white canvas, the same 800px measure, headings on top
 * and full width. The previous submission's editorial page primitives
 * (`PageHero`, `SectionHeading variant="spread"`, the card-grid
 * multiplication of Skills) are gone — the page composes the same
 * controls the home hero composes (`ProfileIcon` portrait, name, a
 * one-line copy, the SNS icon row, `Button` / `ControlLink`).
 *
 * Reading order (mirrors `my-web-2025` `AboutStitchClient.tsx`, the
 * information-design source of truth):
 *   1. Hero        — portrait + name + one-line copy + SNS icon row
 *   2. 自己紹介     — one or two sentences, nothing more
 *   3. スキル       — one icon row, no per-skill cards, no prose
 *   4. 経歴         — one line per entry; entry details live behind a
 *                     collapsed toggle readers opt into
 *   5. 制作物・リンク — thumbnail-led featured works + "もっと見る" to
 *                     /portfolio + the site-internal link row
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
 * (`src/routes/index.tsx` `HomeRoute` main.)
 */
const pageGrid = css({
	display: 'grid',
	gridTemplateColumns: '1fr minmax(0, min({sizes.measure}, 100% - var(--gutter) * 2)) 1fr',
	'--gutter': { base: '{spacing.4}', md: '{spacing.6}', lg: '{spacing.8}' },
	'& > *': { gridColumn: '2', minWidth: '0' },
	rowGap: { base: '6', md: '8' },
	paddingBlockEnd: { base: '6', md: '10' },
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

export function AboutPage({ data, footerExtras, portrait, social }: AboutPageProps) {
	const { identity, skills, experience } = data;
	return (
		// Issue #767 — the fixed companion occupies the bottom-right
		// corner; the page reserves that corridor so its text never
		// scrolls underneath. See `src/editorial/mascot/behavior/safe-area.ts`.
		<div className={petSafeAreaStyle}>
			<SkipLink href="#about-main" />
			<main id="about-main" className={pageGrid}>
				<Hero identity={identity} portrait={portrait} social={social} />
				<BioSection />
				<SkillsSection skills={skills} />
				<HistorySection entries={data.career} />
				<WorksSection projects={experience} />
				<SiteLinksSection />
				{footerExtras ? <div>{footerExtras}</div> : null}
			</main>
			<PetCompanion />
		</div>
	);
}

/* -------------------------------------------------------------------------- */
/* 1. Hero                                                                    */
/* -------------------------------------------------------------------------- */

function Hero({
	identity,
	portrait,
	social,
}: {
	identity: AboutPageData['identity'];
	portrait?: ReactNode;
	social?: ReactNode;
}) {
	return (
		<header
			className={css({
				display: 'grid',
				rowGap: '3',
				paddingBlock: { base: '6', md: '10' },
				fontFamily: 'sans',
			})}
		>
			<div className={css({ display: 'flex', alignItems: 'flex-end', gap: '3' })}>
				{portrait ? (
					<span
						aria-hidden="true"
						className={css({
							display: 'flex',
							width: { base: '64px', md: '84px' },
							aspectRatio: '1',
							flexShrink: '0',
							'& > *': { width: '100%', height: '100%' },
						})}
					>
						{portrait}
					</span>
				) : null}
				<span className={css({ display: 'flex', flexDirection: 'column', minWidth: '0' })}>
					<strong className={css({ fontSize: 'lg', lineHeight: '1.2' })}>{identity.handle}</strong>
					<h1 className={css(sizeTitle, { margin: '0', fontWeight: '700', lineHeight: '1.3' })}>
						{identity.name}
					</h1>
				</span>
			</div>
			{/* The hero copy is the identity `lead` (one line); the
			    自己紹介 block below renders `shortBio` — the two
			    sentences stay distinct so the hero does not repeat
			    the bio the next block owns. */}
			<p lang="ja" className={css(bodySansMd, { margin: '0' })}>
				{identity.lead}
			</p>
			{social ? (
				<nav
					aria-label="SNS"
					className={css({ display: 'flex', alignItems: 'center', gap: '1', flexWrap: 'wrap' })}
				>
					{social}
				</nav>
			) : null}
		</header>
	);
}

/* -------------------------------------------------------------------------- */
/* 2. 自己紹介                                                                 */
/* -------------------------------------------------------------------------- */

function BioSection() {
	return (
		<section aria-labelledby="about-bio-heading" className={css({ display: 'grid', gap: '2' })}>
			<h2 id="about-bio-heading" className={sectionHeading}>
				自己紹介 / Profile
			</h2>
			<p lang="ja" className={css(bodySansMd, { margin: '0' })}>
				Web制作/映像制作/ツール制作などをしている高専生です
			</p>
		</section>
	);
}

/* -------------------------------------------------------------------------- */
/* 3. スキル                                                                   */
/* -------------------------------------------------------------------------- */

/** Decorative per-family glyph for the icon row. */
const SKILL_ICONS: Readonly<Record<SkillCategory, string>> = {
	language: CODE_BRACKETS_PATH,
	framework: CODE_BRACKETS_PATH,
	platform: COMPUTER_PATH,
	sdk: COMPUTER_PATH,
	tool: ARROW_FORWARD_PATH,
	'design-tool': TV_PATH,
};

function SkillsSection({ skills }: { skills: AboutPageData['skills'] }) {
	return (
		<section aria-labelledby="about-skills-heading" className={css({ display: 'grid', gap: '3' })}>
			<h2 id="about-skills-heading" className={sectionHeading}>
				スキル / Skills
			</h2>
			{skills.length === 0 ? (
				<p lang="ja" className={sectionNote}>
					掲載できるスキルはまだありません。
				</p>
			) : (
				<ul
					aria-label="使用している技術"
					className={css({
						listStyle: 'none',
						margin: '0',
						padding: '0',
						display: 'flex',
						flexWrap: 'wrap',
						alignItems: 'center',
						gap: '2',
					})}
				>
					{skills.map((skill) => (
						<li
							key={skill.id}
							title={skill.name}
							className={css({
								display: 'flex',
								alignItems: 'center',
								gap: '1',
								padding: '1',
								borderRadius: 'md',
							})}
						>
							<MaterialSymbol
								d={SKILL_ICONS[skill.category]}
								size={22}
								className={css({ color: 'text.default' })}
							/>
							<span className={css(noteSansSm)}>{skill.name}</span>
						</li>
					))}
				</ul>
			)}
		</section>
	);
}

/* -------------------------------------------------------------------------- */
/* 4. 経歴                                                                     */
/* -------------------------------------------------------------------------- */

const historyRow = css({
	display: 'flex',
	gap: '3',
	alignItems: 'baseline',
	minWidth: '0',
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
 * One line per entry. Entries whose record carries a summary keep the
 * line itself as the visible 要点; the summaries live behind the one
 * collapsed toggle below the rows — a reader who wants the detail
 * expands it, everyone else scans the years.
 */
function HistorySection({ entries }: { entries: AboutPageData['career'] }) {
	const detailed = entries.filter((entry) => entry.summary);
	return (
		<section aria-labelledby="about-history-heading" className={css({ display: 'grid', gap: '3' })}>
			<h2 id="about-history-heading" className={sectionHeading}>
				経歴 / History
			</h2>
			{entries.length === 0 ? (
				<p lang="ja" className={sectionNote}>
					公開が承認された経歴項目はまだありません。
				</p>
			) : (
				<>
					<ul
						className={css({
							listStyle: 'none',
							margin: '0',
							padding: '0',
							display: 'grid',
							gap: '1',
						})}
					>
						{entries.map((entry) => (
							<li key={entry.id} className={historyRow}>
								<span className={historyDate}>{entry.dateLabel}</span>
								<span lang="ja" className={historyTitle}>
									{entry.title}
								</span>
							</li>
						))}
					</ul>
					{detailed.length > 0 ? (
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
								{detailed.map((entry) => (
									<li key={entry.id} lang="ja" className={css(noteSansSm)}>
										<span
											className={cx(
												historyDate,
												css({ display: 'inline-block', marginInlineEnd: '2' }),
											)}
										>
											{entry.dateLabel}
										</span>
										{entry.summary}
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
/* 5. 制作物・リンク                                                            */
/* -------------------------------------------------------------------------- */

function WorksSection({ projects }: { projects: AboutPageData['experience'] }) {
	return (
		<section aria-labelledby="about-works-heading" className={css({ display: 'grid', gap: '3' })}>
			<h2 id="about-works-heading" className={sectionHeading}>
				制作物 / Works
			</h2>
			{projects.length === 0 ? (
				<p lang="ja" className={sectionNote}>
					公開作品はまだありません。
				</p>
			) : (
				<div
					className={css({
						display: 'grid',
						gridTemplateColumns: {
							base: 'minmax(0, 1fr)',
							md: 'repeat(3, minmax(0, 1fr))',
						},
						gap: '3',
					})}
				>
					{projects.map((project) => {
						const cover = project.media.find((m) => m.isCover) ?? project.media[0] ?? null;
						return (
							<ControlLink
								key={project.id}
								href={`/portfolio/${project.slug}`}
								className={css({ display: 'grid', gap: '1', minWidth: '0' })}
							>
								<span
									className={css({
										display: 'block',
										aspectRatio: '16 / 9',
										borderRadius: 'md',
										overflow: 'hidden',
										backgroundColor: 'bg.subtle',
									})}
								>
									{cover?.url ? <WorkThumb cover={cover} /> : null}
								</span>
								<span
									className={css({
										fontFamily: 'sans',
										fontSize: 'sm',
										color: 'text.default',
										whiteSpace: 'nowrap',
										overflow: 'hidden',
										textOverflow: 'ellipsis',
									})}
								>
									{project.title}
								</span>
							</ControlLink>
						);
					})}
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

/** The site-internal reference row — the same ghost `Button` row the home hero and footer use. */
const SITE_REFERENCE_LINKS: ReadonlyArray<{ href: string; label: string }> = [
	{ href: '/links', label: 'リンク集' },
	{ href: '/commission', label: '制作依頼' },
	{ href: '/keyboard', label: 'キーボード配列' },
	{ href: '/stack', label: '開発スタック' },
];

function SiteLinksSection() {
	return (
		<nav aria-label="サイト内リファレンス" className={css(rowWrapGap3)}>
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
function WorkThumb({ cover }: { cover: AboutPageData['experience'][number]['media'][number] }) {
	const [errored, setErrored] = useState(false);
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
					src={cover.url ?? undefined}
					alt=""
					width={cover.width ?? undefined}
					height={cover.height ?? undefined}
					loading="lazy"
					decoding="async"
					onError={() => setErrored(true)}
					className={css({
						display: 'block',
						width: '100%',
						height: '100%',
						objectFit: 'cover',
					})}
				/>
			)}
		</span>
	);
}

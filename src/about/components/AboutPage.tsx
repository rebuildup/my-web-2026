import { Fragment, type ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { PetCompanion, petSafeAreaStyle } from '../../editorial/pet';
import { Badge } from '../../editorial/primitives/Badge';
import { Container } from '../../editorial/primitives/Container';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/Flow';
import { Grid, GridItem } from '../../editorial/primitives/Grid';
import { MaterialSymbol } from '../../editorial/primitives/MaterialSymbol';
import { PageSection } from '../../editorial/primitives/PageSection';
import { SectionHeading } from '../../editorial/primitives/SectionHeading';
import { SkipLink } from '../../editorial/primitives/SkipLink';
import { TextLink } from '../../editorial/primitives/TextLink';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/material-symbol-paths';
import {
	bodySansMd,
	eyebrowMonoSm,
	eyebrowMonoXs,
	eyebrowMonoXsLoose,
	focusRing,
	noteSansMd,
	noteSansSm,
	rowGap3,
	sizeTitle,
	spaceSection,
} from '../../editorial/primitives/shared-styles';
import { CueTag, FilmFrame, SceneBreak } from '../../editorial/screening';
import { PortfolioMediaFigure } from '../../portfolio/components/PortfolioMedia';
import type { PortfolioLink, PortfolioProject } from '../../portfolio/schema';
import type { CareerEntry } from '../career';
import type { SkillEntry } from '../skills';
import type { AboutPageData } from '../types';
import { AboutHero } from './AboutHero';
import { AboutSectionSpy } from './AboutSectionSpy';
import { CareerTimeline } from './CareerTimeline';
import { SkillsList } from './SkillsList';

/**
 * AboutPage — `/about` route surface (presentation only).
 *
 * Reading order (per `docs/personal/domain.md` §12):
 *   - Hero: identity (name + handle + role)
 *   - 01 — Identity      (name / handle / role cluster as data)
 *   - 02 — Interests     (the throughlines that connect portfolio items)
 *   - 03 — Skills        (evidence-linked toolchain, current vs past)
 *   - 04 — Experience    (curated narrative subset of /portfolio)
 *   - 05 — Career        (verified history timeline, Issue #389)
 *   - 06 — Current       (today)
 *   - 07 — Future        (active vs parked)
 *   - Footer             (finds-me-elsewhere external handles)
 *
 * The companion character (Issue #274) is not a section and owns no
 * number: owner instruction 2026-11-01 moved Melty to a page-level
 * floating overlay, drawn once after the footer.
 *
 * The Hero adopts the same 4/12 (rail) + 8/12 (lead) grid split
 * as the home hero. The body sections use the spread
 * `SectionHeading` variant so the heading cluster sits in the
 * narrow left column and the section body sits in the wide right
 * column — same coordinate system as the home / portfolio
 * surfaces.
 *
 * Each section heading is `01`–`05` (the page header is the hero).
 * Numbers stay in editorial order; inserting / removing a section
 * means renumbering the remaining ones (per the home `01`–`04`
 * pattern).
 *
 * Per narrative invariant (`docs/personal/domain.md` §11.4) the
 * page must NOT hard-code skill percentages or "current value"
 * metrics that drift; the experience list and the
 * external-handles list are both derived from data the page
 * can stand behind at deploy time.
 */

export interface AboutPageProps {
	data: AboutPageData;
	/**
	 * Route-owned chrome rendered inside the page footer (Issue
	 * #1296): the reactions widget and the compact privacy pointer
	 * used to trail the page as sibling bands AFTER the footer,
	 * which read as legal chrome tacked onto the editorial close.
	 * The route still owns the data; the page owns the placement.
	 */
	footerExtras?: ReactNode;
}

const FACET_LABEL: Readonly<Record<string, string>> = {
	develop: 'Develop',
	video: 'Video',
	design: 'Design',
	other: 'Other',
};

/**
 * On-site reference links in the footer (Issue #390 added `/links`
 * and `/commission`; `/keyboard` predates them; Issue #381 added
 * `/stack`). Order is editorial.
 */
const SITE_REFERENCE_LINKS: ReadonlyArray<{ href: string; label: string }> = [
	{ href: '/links', label: 'リンク集 / Links' },
	{ href: '/commission', label: '制作依頼 / Commission' },
	{ href: '/keyboard', label: 'キーボード配列 / Keyboard' },
	{ href: '/stack', label: '開発スタック / Stack' },
];

const bodyText = css({
	fontFamily: 'sans',
	fontSize: 'md',
	color: 'text.default',
	lineHeight: '1.6',
});

export function AboutPage({ data, footerExtras }: AboutPageProps) {
	const { identity, interests, skills, experience, career, current, future, externalHandles } =
		data;
	// Issue #1296 — `planned` entries are intentions with a date, not
	// facts (the knowledge model keeps the kinds distinct). They must
	// not sit inside the verified-history timeline where a recruiter
	// reads "what happened"; they move to the Future section's plan
	// lane, next to the active/parked intentions they belong with.
	const careerHistory = career.filter((entry) => entry.kind !== 'planned');
	const careerPlans = career.filter((entry) => entry.kind === 'planned');
	/* Issue #1266 round-25 (g01) — the 興味 → 技術 → 経験 flow is
	   re-seated around the mid-page protagonist: the representative
	   work now opens the 経験 act at full measure (with the cited
	   production decision and evidence trail beside it), the 技術
	   chapter stays the dense reference appendix that proves the
	   「built with」 claim, and the 興味 chapter keeps the throughline
	   posture as a compact index. `showcaseWorkFor` still picks the
	   axis work by evidence (the experience project the skills list
	   cites most often), so the annotation can never name a tool the
	   record does not carry. Ties and the all-zero case fall back to
	   narrative order. */
	const showcase = showcaseWorkFor(experience, skills);
	/* Issue #1266 round-10 (g01) — the skills chapter reads the
	   showcase's decision FIRST: the context group that owns the
	   skills citing the axis work leads the list, and those skills
	   sort ahead inside their group. `prioritySkillIds` is the same
	   evidence set the decision annotation names, so the order can
	   never point at a tool the record does not carry. */
	const prioritySkillIds = new Set(showcase?.skills.map((skill) => skill.id) ?? []);
	const priorityContextId = showcase?.skills[0]?.context;
	return (
		// Issue #767 — the fixed companion occupies the bottom-right
		// corner; the page reserves that corridor so its text never
		// scrolls underneath. See `src/editorial/pet/safe-area.ts`.
		<div className={petSafeAreaStyle}>
			<SkipLink href="#about-main" />
			<AboutSectionSpy />
			{/* Issue #1340 — the entry is the page's own poster
			    (`AboutHero`): the person IS the first view, not a
			    shared text-block hero. */}
			<AboutHero identity={identity} />
			<main id="about-main">
				{/* Issue #1266 (proposal J) — the lobby becomes the
				    programme: the poster hero hands off to the reel
				    through a scene break, so the section ordinals
				    below read as scenes, not as a generic list. */}
				<SceneBreak scene={1} label="Programme" timecodeSeed={29} />
				<IdentitySection identity={identity} />
				<InterestsSection interests={interests} />
				{/* Issue #1266 round-11 (g01) — 技術 is the REFERENCE
				    appendix now: the act carries the skills ledger
				    alone (the cited-works cover strip is retired —
				    the 経験 act now shows the representative work
				    once, large), and the chapter order the evidence
				    supports still leads with the axis work's own
				    context group. */}
				<SkillsSection
					skills={skills}
					priorityContextId={priorityContextId}
					prioritySkillIds={prioritySkillIds}
				/>
				{/* Issue #1266 round-25 (g01) — the 経験 act is the
				    mid-page protagonist: the axis work takes the full
				    measure with its production decision and evidence
				    trail beside it, while the remaining published works
				    drop to a dense reference-stills row (narrative
				    order puts my-web-2025 first among them). */}
				<ExperienceSection
					projects={experience}
					showcase={showcase}
					interestTitles={interests.map((interest) => interest.title)}
				/>
				<CareerSection entries={careerHistory} />
				<CurrentSection items={current} />
				<FutureSection active={future.active} parked={future.parked} plans={careerPlans} />
			</main>
			<ExternalHandlesFooter handles={externalHandles} extras={footerExtras} />
			<PetCompanion />
		</div>
	);
}

/* -------------------------------------------------------------------------- */
/* Hero                                                                       */
/* -------------------------------------------------------------------------- */

// The hero composition moved to `AboutHero.tsx` (Issue #1340): the
// `/about` protagonist is the person, so the entry is a poster —
// display-scale name on a raised plate — not the shared PageHero
// text block. `NarrativeIndex` moved with it.

/* -------------------------------------------------------------------------- */
/* Identity section                                                           */
/* -------------------------------------------------------------------------- */

function IdentitySection({ identity }: { identity: AboutPageData['identity'] }) {
	const rows: ReadonlyArray<{ label: string; value: string }> = [
		{ label: 'Name', value: identity.name },
		{ label: 'Handle', value: identity.handle },
		{ label: 'Role', value: identity.role },
	];
	return (
		<PageSection labelledBy="about-section-identity" separator>
			{/* Issue #1266 design expansion — the lobby reads as a
			    programme: each act opens with the booth's cue. */}
			<CueTag
				index={0}
				label="Programme"
				timecodeSeed={20}
				className={css({ marginBlockEnd: '4' })}
			/>
			<SectionHeading
				id="about-section-identity"
				eyebrow="01 — Identity"
				title="人物像 / Identity"
				description="学校・制作・開発の surface が分かれても、一人の人物から自然に生えているように。"
				variant="spread"
			>
				<dl
					className={css({
						margin: '0',
						display: 'grid',
						gridTemplateColumns: 'auto 1fr',
						columnGap: '6',
						rowGap: '3',
						fontFamily: 'sans',
						fontSize: 'md',
						color: 'text.default',
					})}
				>
					{rows.map((row) => (
						<Fragment key={row.label}>
							<dt className={css(eyebrowMonoXs)}>{row.label}</dt>
							<dd lang="ja" className={css({ margin: '0' })}>
								{row.value}
							</dd>
						</Fragment>
					))}
				</dl>
			</SectionHeading>
		</PageSection>
	);
}

/* -------------------------------------------------------------------------- */
/* Interests section                                                          */
/* -------------------------------------------------------------------------- */

/**
 * The cover a project publishes, or `null` — the same selection
 * rule `ExperienceCard` applies (`isCover` first, then the first
 * media row). Shared so the evidence rails can never disagree
 * with the stills grid about which frame is "the" cover.
 */
function projectCover(project: PortfolioProject) {
	return project.media.find((media) => media.isCover) ?? project.media[0] ?? null;
}

/**
 * The round-9 showcase pick (Issue #1266, g01): ONE representative
 * work for the 興味 → 技術 → 経験 flow, chosen by evidence rather
 * than by position — the experience project whose slug the skills
 * list cites most often. `null` when no project resolves a cover,
 * so the section degrades to the throughlines alone exactly as the
 * old reel did.
 */
interface ShowcasePick {
	readonly project: PortfolioProject;
	readonly cover: NonNullable<ReturnType<typeof projectCover>>;
	readonly skills: readonly SkillEntry[];
}

function showcaseWorkFor(
	projects: readonly PortfolioProject[],
	skills: readonly SkillEntry[],
): ShowcasePick | null {
	let best: ShowcasePick | null = null;
	for (const project of projects) {
		const cover = projectCover(project);
		if (cover === null || cover.url === null) continue;
		const cited = skills.filter((skill) =>
			skill.evidence.some((evidence) => evidence.href.includes(`/portfolio/${project.slug}`)),
		);
		if (best === null || cited.length > best.skills.length) {
			best = { project, cover, skills: cited };
		}
	}
	return best;
}

/** The visible word for a portfolio evidence link's kind. */
const PORTFOLIO_LINK_KIND_LABEL: Readonly<Record<PortfolioLink['kind'], string>> = {
	repo: 'Repository',
	demo: 'Demo',
	release: 'Release',
	article: 'Article',
	shop: 'Shop',
	video: 'Video',
	other: 'Link',
};

/** The host an evidence link points at — the trail's cheapest wayfinding. */
function portfolioLinkHost(url: string): string | null {
	try {
		return new URL(url).hostname;
	} catch {
		return null;
	}
}

function portfolioLinkIsExternal(url: string): boolean {
	return url.startsWith('https://');
}

/**
 * ShowcaseWork — the mid-page protagonist of the 経験 act
 * (Issue #1266, g01 round-25): ONE representative work at full
 * measure, with the throughline titles it embodies, the ONE cited
 * production decision, and the project's own evidence trail beside
 * the frame. Every value is derived from committed data — the stack
 * from the skills that cite THIS slug, the trail from the project's
 * published links — so the scene can never invent a claim.
 */
function ShowcaseWork({
	showcase,
	interestTitles,
	timecodeSeed,
}: {
	showcase: ShowcasePick;
	/** The throughline titles this work is read through. */
	interestTitles: readonly string[];
	timecodeSeed: number;
}) {
	const { project, cover, skills: citedSkills } = showcase;
	const type = project.facets[0]
		? (FACET_LABEL[project.facets[0]] ?? project.facets[0])
		: 'Project';
	/* The one decision, derived not authored: the skills that cite
	   THIS slug are the recorded evidence for how the work was
	   built. Names carry the stack; the first skill's committed
	   summary carries the approach in the data owner's own words.
	   With no cited skill the row degrades to a pointer at the
	   skills chapter instead of inventing a claim. */
	const decision =
		citedSkills.length > 0 ? (
			<>
				<span className={css({ fontFamily: 'mono' })}>
					{citedSkills.map((skill) => skill.name).join(' × ')}
				</span>
				{citedSkills[0].summary ? ` — ${citedSkills[0].summary}` : ''}
			</>
		) : (
			'根拠リンクは技術章を参照 / see the skills chapter'
		);
	return (
		<Stack
			as="figure"
			gap="6"
			aria-label="代表作 / Signature work"
			className={css({ margin: '0', minWidth: '0' })}
		>
			<figcaption
				className={css({
					fontFamily: 'mono',
					fontSize: 'xs',
					letterSpacing: '0.14em',
					textTransform: 'uppercase',
					color: 'text.muted',
				})}
			>
				代表作 / Signature work
			</figcaption>
			<header
				className={css({ display: 'flex', flexDirection: 'column', gap: '2', minWidth: '0' })}
			>
				<h3
					className={css({
						margin: '0',
						fontFamily: 'heading',
						fontSize: { base: '2xl', lg: '4xl' },
						fontWeight: '800',
						lineHeight: '1.1',
						letterSpacing: '-0.02em',
						color: 'text.default',
					})}
				>
					{project.title}
				</h3>
				<p
					className={css({
						margin: '0',
						display: 'flex',
						alignItems: 'baseline',
						flexWrap: 'wrap',
						gap: '3',
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.06em',
						color: 'text.muted',
					})}
				>
					<span>{type}</span>
					{project.periodLabel ? <span>{project.periodLabel}</span> : null}
					{project.role ? <span>— {project.role}</span> : null}
				</p>
			</header>
			<Grid template="12" gap="6" columnGap={{ base: '4', lg: '10' }}>
				<GridItem span={{ base: 12, lg: 7 }} className={css({ minWidth: '0' })}>
					<FilmFrame
						src={cover.url as string}
						alt={cover.alt || project.title}
						width={cover.width}
						height={cover.height}
						timecodeSeed={timecodeSeed}
						aspectRatio="16 / 10"
						href={`/portfolio/${project.slug}`}
					/>
				</GridItem>
				<GridItem span={{ base: 12, lg: 5 }} className={css({ minWidth: '0' })}>
					<Stack gap="6">
						<p lang="ja" className={css(noteSansMd)}>
							{project.summary}
						</p>
						{/* The placard's annotation answers the review's
						    three questions in one glance: 何に関心を持ち
						    (the throughline titles), 何を作り (the credits
						    and summary above), どの技術を使ったか (the
						    cited-skills decision). */}
						<dl
							className={css({
								margin: '0',
								display: 'grid',
								gridTemplateColumns: 'auto 1fr',
								columnGap: '4',
								rowGap: '2',
								fontFamily: 'sans',
								fontSize: 'sm',
								lineHeight: '1.6',
								color: 'text.default',
							})}
						>
							<dt className={css(eyebrowMonoXs)}>制作姿勢 / Posture</dt>
							<dd className={css({ margin: '0' })}>{interestTitles.join(' · ')}</dd>
							<dt className={css(eyebrowMonoXs)}>使った技術 / Built with</dt>
							<dd className={css({ margin: '0' })}>{decision}</dd>
						</dl>
						{project.links.length > 0 ? (
							<div className={css({ display: 'flex', flexDirection: 'column', gap: '2' })}>
								<p className={css(eyebrowMonoXs)}>制作過程 / Trail</p>
								<Stack as="ul" gap="2" className={listResetClassName}>
									{project.links.map((link) => {
										const host = portfolioLinkHost(link.url);
										const external = portfolioLinkIsExternal(link.url);
										return (
											<li key={link.id}>
												<a
													href={link.url}
													{...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
													className={css({
														display: 'flex',
														alignItems: 'baseline',
														gap: '2',
														fontFamily: 'sans',
														fontSize: 'sm',
														lineHeight: '1.5',
														color: 'text.default',
														textDecoration: 'underline',
														textUnderlineOffset: '0.16em',
														textDecorationThickness: '1px',
														_focusVisible: focusRing,
													})}
												>
													<span className={css(eyebrowMonoXs)}>
														{PORTFOLIO_LINK_KIND_LABEL[link.kind]}
													</span>
													<span>{link.label ?? host ?? link.url}</span>
													{external ? <span aria-hidden="true">↗</span> : null}
												</a>
											</li>
										);
									})}
								</Stack>
							</div>
						) : null}
						<TextLink
							href={`/portfolio/${project.slug}`}
							className={css({ alignSelf: 'flex-start' })}
						>
							case study — {project.title}
						</TextLink>
					</Stack>
				</GridItem>
			</Grid>
		</Stack>
	);
}

function InterestsSection({ interests }: { interests: AboutPageData['interests'] }) {
	return (
		/* Issue #1166 — the page's sections get a surface rhythm.
		   The L-C review (F-13) recorded nine body sections on one
		   flat ground: every band looked the same, so the reader had
		   no way to feel the change of subject. The monochrome ladder
		   (sunken / raised) marks the CONTENT's kinds — thinking,
		   record, now — and the closing section is lifted off the page
		   as its last statement. No hue: a colour field here would be
		   decoration, and the contract forbids it. The closing band is
		   `raised`, not `inverse`: the neutral Badge inside it (the
		   「Active」/「Parked」 labels) has no ink pair that survives
		   the inverse plate — light label on a light pill — so the
		   page turns with the monochrome ladder instead. */
		<PageSection labelledBy="about-section-interests" separator tone="sunken">
			{/* Issue #1266 design expansion — the lobby reads as a
			    programme: each act opens with the booth's cue. */}
			<CueTag index={1} label="Notes" timecodeSeed={27} className={css({ marginBlockEnd: '4' })} />
			<SectionHeading
				id="about-section-interests"
				eyebrow="02 — Interests"
				title="興味 / Throughlines"
				description="バラバラに見える活動が同じ人物から出てくる理由。プロジェクトを貫く throughline。"
				variant="spread"
			>
				{/* Issue #1266 round-25 (g01) — the 興味 act keeps the
				    throughline posture as a compact index: the
				    representative work moved to the 経験 act's
				    protagonist, so this chapter only has to make the
				    working posture findable — two columns of named
				    throughlines, not another poster scene. */}
				<p className={css(eyebrowMonoXs)}>制作姿勢 — Working posture</p>
				<Grid
					as="ol"
					columns={2}
					gap="6"
					className={cx(listResetClassName, css({ marginBlockStart: '4' }))}
				>
					{interests.map((interest, index) => (
						<li
							key={interest.title}
							className={css({
								display: 'flex',
								flexDirection: 'column',
								gap: '2',
								minWidth: '0',
								borderBlockStartWidth: '1px',
								borderBlockStartStyle: 'solid',
								borderBlockStartColor: 'border.subtle',
								paddingBlockStart: '4',
							})}
						>
							<header
								className={css({
									display: 'flex',
									alignItems: 'baseline',
									gap: '3',
								})}
							>
								<span aria-hidden="true" className={css(eyebrowMonoXsLoose)}>
									{String(index + 1).padStart(2, '0')}
								</span>
								<h3
									className={css({
										margin: '0',
										fontFamily: 'heading',
										fontSize: 'lg',
										fontWeight: '700',
										color: 'text.default',
										letterSpacing: '-0.01em',
									})}
								>
									{interest.title}
								</h3>
							</header>
							<p
								lang="ja"
								className={css({
									margin: '0',
									fontFamily: 'sans',
									fontSize: 'sm',
									lineHeight: '1.6',
									color: 'text.default',
								})}
							>
								{interest.description}
							</p>
						</li>
					))}
				</Grid>
			</SectionHeading>
		</PageSection>
	);
}

/* -------------------------------------------------------------------------- */
/* Skills section                                                             */
/* -------------------------------------------------------------------------- */

function SkillsSection({
	skills,
	priorityContextId,
	prioritySkillIds,
}: {
	skills: readonly SkillEntry[];
	priorityContextId?: string;
	prioritySkillIds?: ReadonlySet<string>;
}) {
	return (
		/* Issue #1266 round-20 (g01) — 技術 is demoted to the page
		   ground: it used to lift off as a `raised` plate, which gave
		   the reference ledger the same visual weight as the acts it
		   supports. On `ground` it reads as the appendix it is — the
		   興味 act's work + posture scene and the 経験 stills keep the
		   eye; this chapter only has to be findable. */
		<PageSection labelledBy="about-section-skills" separator>
			{/* Issue #1266 design expansion — the lobby reads as a
			    programme: each act opens with the booth's cue. */}
			<CueTag
				index={2}
				label="Repertoire"
				timecodeSeed={34}
				className={css({ marginBlockEnd: '4' })}
			/>
			<SectionHeading
				id="about-section-skills"
				eyebrow="03 — Skills"
				title="技術 / Skills"
				description="制作記録で裏付けられた技術だけを掲載。習熟度の数値化はしません。"
				variant="spread"
			>
				{/* Issue #1266 round-20 (g01) — the chapter opens by
				    naming its own job: 技術 supports the works and the
				    current activity shown in the neighbouring acts;
				    it does not lead them. One quiet reference line
				    before the ledger keeps the mid-page answer to
				    「何をどう作る人か」 on the work + posture scene
				    above, with this list as its evidence. */}
				<p
					className={css({
						margin: '0',
						marginBlockEnd: '6',
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.08em',
						textTransform: 'uppercase',
						color: 'text.muted',
					})}
				>
					参照 — 作品と活動を支える技術の記録 / reference
				</p>
				{/* Issue #1266 round-11 (g01) — 技術 is the reference
				    appendix: the cited-works cover strip is retired
				    (the 興味 act already shows the representative
				    work once, large), so the chapter list takes the
				    whole right column as the dense spec sheet it
				    now is. */}
				<SkillsList
					skills={skills}
					priorityContextId={priorityContextId}
					prioritySkillIds={prioritySkillIds}
				/>
			</SectionHeading>
		</PageSection>
	);
}

/* -------------------------------------------------------------------------- */
/* Experience section                                                         */
/* -------------------------------------------------------------------------- */

function ExperienceSection({
	projects,
	showcase,
	interestTitles,
}: {
	projects: readonly PortfolioProject[];
	/** The representative work the act is built around, when one resolves. */
	showcase: ShowcasePick | null;
	interestTitles: readonly string[];
}) {
	const visible = projects.filter((project) => project.slug !== showcase?.project.slug);
	const hasWorks = showcase !== null || visible.length > 0;
	const showEmpty = !showcase && visible.length === 0;
	/* Round-25 (g01): the remaining published works are the REFERENCE
	   stills now — the axis work owns the protagonist above them, so
	   this row only has to prove the range exists. Three or more take
	   the 3-up sheet; a shorter tail keeps pairs so no lone orphan
	   still floats. */
	const columns = visible.length >= 3 ? 3 : 2;
	return (
		<PageSection labelledBy="about-section-experience" separator tone="raised" rhythm="feature">
			{/* Issue #1266 design expansion — the lobby reads as a
			    programme: each act opens with the booth's cue. */}
			<CueTag
				index={3}
				label="Showtimes"
				timecodeSeed={41}
				className={css({ marginBlockEnd: '4' })}
			/>
			{/* The protagonist act takes the full measure: the heading
			    stack sits on top and the work scene below it is not
			    squeezed into the spread variant's 8/12 column. */}
			<SectionHeading
				id="about-section-experience"
				eyebrow="04 — Experience"
				title="経験 / Selected work"
				description="公開作品の中から語り順で選んだ subset。canonical list は /portfolio 側。"
				variant="default"
			/>
			<Stack gap="10">
				{showcase ? (
					<ShowcaseWork showcase={showcase} interestTitles={interestTitles} timecodeSeed={41} />
				) : null}
				{showEmpty ? (
					<output
						className={css({
							display: 'flex',
							flexDirection: 'column',
							gap: '3',
							paddingBlock: '8',
							color: 'text.muted',
						})}
					>
						<p className={css(bodySansMd)}>
							現在、narrative subset に該当する公開作品はありません。
						</p>
					</output>
				) : null}
				{visible.length > 0 ? (
					<div className={css({ minWidth: '0' })}>
						<p className={css(eyebrowMonoXs)}>その他の公開作 — Reference stills</p>
						<Grid
							as="ol"
							columns={columns}
							gap="4"
							equalRows
							className={cx(listResetClassName, css({ marginBlockStart: '4' }))}
						>
							{visible.map((project) => (
								<li key={project.id} className={css({ minWidth: '0' })}>
									<ExperienceCard project={project} />
								</li>
							))}
						</Grid>
					</div>
				) : null}
				{hasWorks ? (
					<p
						lang="ja"
						className={css({
							margin: '0',
							fontFamily: 'sans',
							fontSize: 'sm',
							color: 'text.muted',
						})}
					>
						すべての作品と解説は <TextLink href="/portfolio">/portfolio</TextLink> にあります。
					</p>
				) : null}
			</Stack>
		</PageSection>
	);
}

/* Round-25 (g01): the reference stills are DENSE — a 16/9 cover
   frame with the credits stacked under it. The wide premiere plate
   retired with the showcase move: the axis work now owns the
   protagonist scene above, so these cards only have to prove the
   range exists at a glance. */
const cardLinkStyle = css({
	height: '100%',
	display: 'flex',
	flexDirection: 'column',
	gap: '3',
	padding: '3',
	/* Round-25 (g01): the act sits on the `raised` plate, so the
	   reference stills step DOWN to `bg.subtle` wells — demoted
	   under the protagonist instead of competing cards. */
	backgroundColor: 'bg.subtle',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	borderRadius: 'sm',
	color: 'inherit',
	textDecoration: 'none',
	transitionProperty: 'border-color',
	transitionDuration: '150ms',
	_hover: { borderColor: 'border.strong' },
	_focusVisible: focusRing,
});

function ExperienceCard({ project }: { project: PortfolioProject }) {
	const type = project.facets[0]
		? (FACET_LABEL[project.facets[0]] ?? project.facets[0])
		: 'Project';
	// The cover frame is the work's own still — `isCover` first,
	// then the first asset, then nothing (the card degrades to its
	// text block rather than printing an empty frame).
	const cover = projectCover(project);
	return (
		<a href={`/portfolio/${project.slug}`} className={cardLinkStyle}>
			{cover ? (
				<PortfolioMediaFigure media={cover} frameAspectRatio="16 / 9" frameObjectPosition="top" />
			) : null}
			<header
				className={css({
					display: 'flex',
					alignItems: 'baseline',
					flexWrap: 'wrap',
					gap: '3',
				})}
			>
				<span aria-hidden="true" className={css(eyebrowMonoXsLoose)}>
					{type}
				</span>
				{project.periodLabel ? (
					<span
						className={css({
							fontFamily: 'mono',
							fontSize: 'xs',
							letterSpacing: '0.04em',
							color: 'text.muted',
						})}
					>
						{project.periodLabel}
					</span>
				) : null}
			</header>
			<h3
				className={css({
					margin: '0',
					fontFamily: 'heading',
					fontSize: 'lg',
					fontWeight: '700',
					lineHeight: '1.3',
					letterSpacing: '-0.01em',
					color: 'text.default',
				})}
			>
				{project.title}
			</h3>
			{project.role ? (
				<p lang="ja" className={css(noteSansSm)}>
					役割: {project.role}
				</p>
			) : null}
			<p lang="ja" className={css(noteSansSm)}>
				{project.summary}
			</p>
		</a>
	);
}

/* -------------------------------------------------------------------------- */
/* Career section                                                             */
/* -------------------------------------------------------------------------- */

function CareerSection({ entries }: { entries: readonly CareerEntry[] }) {
	return (
		<PageSection labelledBy="about-section-career" separator>
			{/* Issue #1266 design expansion — the lobby reads as a
			    programme: each act opens with the booth's cue. */}
			<CueTag index={4} label="Ledger" timecodeSeed={48} className={css({ marginBlockEnd: '4' })} />
			<SectionHeading
				id="about-section-career"
				eyebrow="05 — Career"
				title="経歴 / History"
				description="旧サイトの年表を出典つきで再構成し、確認済みの項目だけを掲載しています。"
				variant="spread"
			>
				<CareerTimeline entries={entries} />
			</SectionHeading>
		</PageSection>
	);
}

/* -------------------------------------------------------------------------- */
/* Current section                                                            */
/* -------------------------------------------------------------------------- */

function CurrentSection({ items }: { items: readonly string[] }) {
	return (
		/* Issue #1266 round-25 (g01) — 「現在」 is the page's second
		   protagonist beat: after the mid-page work scene the reader
		   needs air and a focal statement of what the person is
		   doing NOW, so the section takes the `feature` rhythm, the
		   full measure (not the spread column), and a single ruled
		   column at display-adjacent size instead of the dense
		   two-up plates it used to share with every other act. */
		<PageSection labelledBy="about-section-current" separator tone="sunken" rhythm="feature">
			{/* Issue #1266 design expansion — the lobby reads as a
			    programme: each act opens with the booth's cue. */}
			<CueTag
				index={5}
				label="Now showing"
				timecodeSeed={55}
				className={css({ marginBlockEnd: '4' })}
			/>
			<SectionHeading
				id="about-section-current"
				eyebrow="06 — Current"
				title="現在 / Today"
				description="今、時間を割いていること。半年程度の freshness を想定。"
				variant="default"
			/>
			{/* `default` takes no children slot — the focal list is
			    the section body at the full measure below the
			    heading stack. */}
			<Stack as="ol" gap="0" className={listResetClassName}>
				{items.map((item, index) => (
					<li
						key={item}
						className={css({
							display: 'flex',
							gap: '4',
							alignItems: 'baseline',
							borderBlockStartWidth: '1px',
							borderBlockStartStyle: 'solid',
							borderBlockStartColor: 'border.subtle',
							paddingBlock: '6',
							minWidth: '0',
						})}
					>
						<span
							aria-hidden="true"
							className={css({
								fontFamily: 'mono',
								fontSize: 'xs',
								letterSpacing: '0.14em',
								textTransform: 'uppercase',
								color: 'text.muted',
								flexShrink: '0',
							})}
						>
							Now {String(index + 1).padStart(2, '0')}
						</span>
						<span
							className={css({
								fontFamily: 'sans',
								fontSize: { base: 'lg', lg: 'xl' },
								lineHeight: '1.7',
								color: 'text.default',
							})}
						>
							{item}
						</span>
					</li>
				))}
			</Stack>
		</PageSection>
	);
}

/* -------------------------------------------------------------------------- */
/* Future section                                                             */
/* -------------------------------------------------------------------------- */

function FutureSection({
	active,
	parked,
	plans,
}: {
	active: readonly string[];
	parked: readonly string[];
	plans: readonly CareerEntry[];
}) {
	return (
		<PageSection labelledBy="about-section-future" separator tone="raised">
			{/* Issue #1266 design expansion — the lobby reads as a
			    programme: each act opens with the booth's cue. */}
			<CueTag
				index={6}
				label="Coming soon"
				timecodeSeed={62}
				className={css({ marginBlockEnd: '4' })}
			/>
			<SectionHeading
				id="about-section-future"
				eyebrow="07 — Future"
				title="今後 / Active & parked"
				description="active = 今、方向として進めていること。parked = 意図的に保留しているもの。"
				variant="spread"
			>
				{plans.length > 0 ? <PlanLane entries={plans} /> : null}
				<Grid columns={2} columnGap="6" rowGap="6">
					<FutureColumn tone="active" label="Active" items={active} />
					<FutureColumn tone="parked" label="Parked" items={parked} />
				</Grid>
			</SectionHeading>
		</PageSection>
	);
}

/**
 * The dated-plan lane (Issue #1296). `kind: 'planned'` career entries
 * are intentions with a date — keeping them here, visually distinct
 * from both the verified timeline and the undated active/parked
 * lists, is what stops a future date from reading as a fact.
 */
function PlanLane({ entries }: { entries: readonly CareerEntry[] }) {
	return (
		<Stack
			as="section"
			gap="3"
			aria-label="予定 / Planned"
			className={css({ marginBlockEnd: '6' })}
		>
			<span className={css(eyebrowMonoXs)}>予定 / Planned</span>
			<Stack as="ul" gap="0" className={listResetClassName}>
				{entries.map((entry) => (
					<li
						key={entry.id}
						className={css({
							display: 'flex',
							gap: '3',
							alignItems: 'baseline',
							borderBlockStartWidth: '1px',
							borderBlockStartStyle: 'solid',
							borderBlockStartColor: 'border.subtle',
							paddingBlock: '3',
						})}
					>
						<span
							className={css({
								fontFamily: 'mono',
								fontSize: 'sm',
								letterSpacing: '0.04em',
								color: 'text.muted',
								minWidth: '7ch',
								flexShrink: '0',
							})}
						>
							{entry.dateLabel}
						</span>
						<span className={bodyText}>{entry.title}</span>
					</li>
				))}
			</Stack>
		</Stack>
	);
}

function FutureColumn({
	tone,
	label,
	items,
}: {
	tone: 'active' | 'parked';
	label: string;
	items: readonly string[];
}) {
	return (
		<Stack gap="4">
			<header className={css(rowGap3)}>
				<Badge tone={tone === 'active' ? 'accent' : 'neutral'}>{label}</Badge>
			</header>
			<Stack as="ul" gap="4" className={cx(listResetClassName, bodyText)}>
				{items.map((item) => (
					<li
						key={item}
						className={css({
							display: 'flex',
							gap: '3',
							alignItems: 'baseline',
							borderBlockStartWidth: '1px',
							borderBlockStartStyle: 'solid',
							borderBlockStartColor: 'border.subtle',
							paddingBlockStart: '3',
						})}
					>
						<span aria-hidden="true" className={css(eyebrowMonoXsLoose)}>
							{tone === 'active' ? '◆' : '·'}
						</span>
						<span>{item}</span>
					</li>
				))}
			</Stack>
		</Stack>
	);
}

/* -------------------------------------------------------------------------- */
/* External handles footer                                                    */
/* -------------------------------------------------------------------------- */

function ExternalHandlesFooter({
	handles,
	extras,
}: {
	handles: AboutPageData['externalHandles'];
	extras?: ReactNode;
}) {
	return (
		<footer
			aria-labelledby="about-footer-heading"
			className={css({
				paddingBlock: spaceSection,
			})}
		>
			<Container>
				<Stack gap="6">
					<Stack gap="2">
						<span aria-hidden="true" className={css(eyebrowMonoSm)}>
							08 — Finds me elsewhere
						</span>
						<h2
							id="about-footer-heading"
							className={css({
								margin: '0',
								fontFamily: 'heading',
								fontSize: sizeTitle,
								fontWeight: '700',
								lineHeight: '1.15',
								letterSpacing: '-0.02em',
								color: 'text.default',
							})}
						>
							他の場所で見つける / Elsewhere
						</h2>
					</Stack>
					<Cluster as="ul" gap="3" className={listResetClassName}>
						{handles.map((handle) => (
							<li key={handle.href}>
								<TextLink
									variant="chip"
									href={handle.href}
									target="_blank"
									rel="noopener noreferrer"
								>
									{handle.label}
									<span aria-hidden="true">↗</span>
								</TextLink>
							</li>
						))}
					</Cluster>
					<nav aria-label="サイト内リファレンス">
						<Cluster as="ul" gap="3" className={listResetClassName}>
							{SITE_REFERENCE_LINKS.map((item) => (
								<li key={item.href}>
									<TextLink variant="chip" href={item.href}>
										{item.label}
										<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
									</TextLink>
								</li>
							))}
						</Cluster>
					</nav>
					{extras}
				</Stack>
			</Container>
		</footer>
	);
}

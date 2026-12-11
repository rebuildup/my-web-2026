import { Fragment, type ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { PetCompanion, petSafeAreaStyle } from '../../editorial/mascot/index.ts';
import { PageSection } from '../../editorial/primitives/blocks/PageSection.tsx';
import { SectionHeading } from '../../editorial/primitives/blocks/SectionHeading.tsx';
import { SkipLink } from '../../editorial/primitives/blocks/SkipLink.tsx';
import { Badge } from '../../editorial/primitives/controls/Badge.tsx';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Container } from '../../editorial/primitives/layout/Container.tsx';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { Grid } from '../../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/media/materialSymbolPaths.ts';
import {
	cardTitleClassName,
	cardTitleLinkClassName,
} from '../../editorial/primitives/type/card-title.ts';
import {
	bodySansMd,
	eyebrowMonoSm,
	eyebrowMonoXs,
	eyebrowMonoXsLoose,
	noteSansMd,
	rowGap3,
	rowWrapGap3,
	sizeTitle,
	spaceSection,
} from '../../editorial/primitives/type/shared-styles.ts';
import { PinnedArtifact } from '../../editorial/workshop/artifact.tsx';
import { WorkshopInk } from '../../editorial/workshop/ink.tsx';
import { Corkboard } from '../../editorial/workshop/surfaces/shelf.tsx';
import { workshopTextures } from '../../editorial/workshop/surfaces/textures.ts';
import { PortfolioMediaFigure } from '../../portfolio/components/lists/Media.tsx';
import type { PortfolioProject } from '../../portfolio/data/schema.ts';
import { hasPeriodLabel, hasRecordedRole } from '../../portfolio/views';
import type { CareerEntry } from '../profile/career.ts';
import type { SkillEntry } from '../profile/skills.ts';
import type { AboutPageData } from '../profile/types.ts';
import { CareerTimeline } from './CareerTimeline';
import { SkillsList } from './SkillsList';
import { AboutHero } from './chrome/Hero.tsx';
import { AboutSectionSpy } from './chrome/SectionSpy.tsx';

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
			<AboutHero identity={identity} works={experience} />
			<main id="about-main">
				<IdentitySection identity={identity} />
				<InterestsSection interests={interests} />
				{/* Issue #1266 design-fix — the representative works now
				    precede the toolchain inventory: the reader meets
				    WHAT the person builds (with covers and roles)
				    before the detailed skill ledger continues below at
				    reduced density (the L review's /about finding). */}
				<ExperienceSection projects={experience} skills={skills} />
				<SkillsSection skills={skills} />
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
			<SectionHeading
				id="about-section-identity"
				eyebrow="01 — Identity"
				title="人物像 / Identity"
				description="学校・制作・開発の surface が分かれても、一人の人物から自然に生えているように。"
				variant="spread"
			>
				{/* Issue #1266 (Proposal L) — the maker's card: the
				    identity record is the bench portrait's ID plate,
				    clipped to the section like a tool's registration
				    card. */}
				<PinnedArtifact fastener="clip" tilt={-0.7} tone="paper">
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
				</PinnedArtifact>
			</SectionHeading>
		</PageSection>
	);
}

/* -------------------------------------------------------------------------- */
/* Interests section                                                          */
/* -------------------------------------------------------------------------- */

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
		   page turns with the monochrome ladder instead.
		   Issue #1266 (Proposal L) — the thinking band is now the
		   maker's notebook: graph stock (`workshop.paper`) instead of
		   the flat `sunken` step. The tone prop is dropped rather
		   than overridden — two `background-color` declarations on
		   one element would make the winner a stylesheet-order
		   accident; the paper surface carries the same recessed
		   read and `WorkshopInk` below keeps muted ink at AA. */
		<PageSection
			labelledBy="about-section-interests"
			separator
			className={css({
				backgroundColor: 'workshop.paper',
				backgroundImage: workshopTextures.graph,
				backgroundSize: '24px 24px',
			})}
		>
			{/* Issue #1266 (Proposal L) — the throughlines are the
			    maker's notebook: graph stock under the thinking. */}
			<WorkshopInk>
				<SectionHeading
					id="about-section-interests"
					eyebrow="02 — Interests"
					title="興味 / Throughlines"
					description="バラバラに見える活動が同じ人物から出てくる理由。プロジェクトを貫く throughline。"
					variant="spread"
				>
					<Stack as="ol" gap="10" className={listResetClassName}>
						{interests.map((interest, index) => (
							<li
								key={interest.title}
								className={css({
									display: 'flex',
									flexDirection: 'column',
									gap: '2',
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
										fontSize: 'md',
										lineHeight: '1.6',
										color: 'text.default',
									})}
								>
									{interest.description}
								</p>
							</li>
						))}
					</Stack>
				</SectionHeading>
			</WorkshopInk>
		</PageSection>
	);
}

/* -------------------------------------------------------------------------- */
/* Skills section                                                             */
/* -------------------------------------------------------------------------- */

function SkillsSection({ skills }: { skills: readonly SkillEntry[] }) {
	return (
		// Issue #1266 (Proposal L) — the toolchain hangs on the shop's
		// own pegboard: skills are the instruments racked by the bench.
		<PageSection
			labelledBy="about-section-skills"
			separator
			className={css({
				backgroundColor: 'workshop.benchPale',
				backgroundImage: workshopTextures.pegboard,
				backgroundSize: '96px 96px',
			})}
		>
			<WorkshopInk>
				<SectionHeading
					id="about-section-skills"
					eyebrow="04 — Skills"
					title="技術 / Skills"
					description="制作記録で裏付けられた技術だけを掲載。習熟度の数値化はしません。"
					variant="spread"
				>
					<SkillsList skills={skills} />
				</SectionHeading>
			</WorkshopInk>
		</PageSection>
	);
}

/* -------------------------------------------------------------------------- */
/* Experience section                                                         */
/* -------------------------------------------------------------------------- */

function ExperienceSection({
	projects,
	skills,
}: {
	projects: readonly PortfolioProject[];
	skills: readonly SkillEntry[];
}) {
	return (
		<PageSection labelledBy="about-section-experience" separator tone="sunken">
			<SectionHeading
				id="about-section-experience"
				eyebrow="03 — Experience"
				title="経験 / Selected work"
				description="公開作品の中から代表的なものを抜粋しています。すべての作品は /portfolio でご覧いただけます。"
				variant="spread"
			>
				{projects.length === 0 ? (
					<output
						className={css({
							display: 'flex',
							flexDirection: 'column',
							gap: '3',
							paddingBlock: '8',
							color: 'text.muted',
						})}
					>
						<p className={css(bodySansMd)}>現在、掲載できる公開作品はありません。</p>
					</output>
				) : (
					/* Issue #1266 (Proposal L) — the narrative subset is
					   the shop's own wall: the selected work is pinned
					   to cork, same surface the portfolio hero uses. */
					<Corkboard>
						<Stack as="ol" gap="0" className={listResetClassName}>
							{projects.map((project) => (
								<li key={project.id}>
									<ExperienceCard
										project={project}
										relatedSkills={relatedSkillsFor(project, skills)}
									/>
								</li>
							))}
						</Stack>
					</Corkboard>
				)}
				<p
					lang="ja"
					className={css({
						margin: '0',
						marginBlockStart: '6',
						fontFamily: 'sans',
						fontSize: 'sm',
						color: 'text.muted',
					})}
				>
					すべての作品と解説は <TextLink href="/portfolio">/portfolio</TextLink> にあります。
				</p>
			</SectionHeading>
		</PageSection>
	);
}

/**
 * The skills whose evidence names THIS project — the "related tech
 * readable nearby" half of the design-fix contract. Matching is on
 * the evidence href (`/portfolio/<slug>`), the same internal route
 * the skills ledger links to; a skill demonstrated elsewhere does
 * not appear here even when it shares a context group.
 */
function relatedSkillsFor(
	project: PortfolioProject,
	skills: readonly SkillEntry[],
): readonly SkillEntry[] {
	const href = `/portfolio/${project.slug}`;
	return skills.filter((skill) => skill.evidence.some((evidence) => evidence.href === href));
}

function ExperienceCard({
	project,
	relatedSkills,
}: {
	project: PortfolioProject;
	relatedSkills: readonly SkillEntry[];
}) {
	const type = project.facets[0]
		? (FACET_LABEL[project.facets[0]] ?? project.facets[0])
		: 'Project';
	// The representative work's own cover — the artifact the reader
	// should recognise BEFORE reading the copy (design-fix). A media
	// row without a composed URL (unbound media domain) is treated
	// as absent: the card then falls back to a title+description
	// composition rather than an empty frame (same rule the
	// portfolio exhibition band now applies).
	const cover = project.media.find((m) => m.isCover) ?? project.media[0] ?? null;
	const hasCover = cover !== null && cover.url !== null;
	const showRole = hasRecordedRole(project);
	const showPeriod = hasPeriodLabel(project);
	return (
		<article
			className={css({
				display: 'grid',
				gridTemplateColumns: {
					base: '1fr',
					lg: hasCover ? 'minmax(0, 5fr) minmax(0, 7fr)' : '1fr',
				},
				gap: '6',
				paddingBlock: '8',
				borderBlockStartWidth: '1px',
				borderBlockStartColor: 'border.subtle',
				borderBlockStartStyle: 'solid',
			})}
		>
			{hasCover && cover ? (
				<a
					href={`/portfolio/${project.slug}`}
					aria-label={cover.caption || cover.alt ? undefined : `${project.title} の詳細を見る`}
					className={css({
						display: 'block',
						minWidth: '0',
						alignSelf: 'start',
						textDecoration: 'none',
						_focusVisible: {
							outline: '2px solid {colors.border.focus}',
							outlineOffset: '4px',
							borderRadius: '6px',
						},
					})}
				>
					<PortfolioMediaFigure media={cover} loading="lazy" frameAspectRatio="16 / 9" />
				</a>
			) : null}
			<div
				className={css({
					display: 'flex',
					flexDirection: 'column',
					gap: '3',
					minWidth: '0',
				})}
			>
				<header className={css(rowWrapGap3)}>
					<span aria-hidden="true" className={css(eyebrowMonoXsLoose)}>
						{type}
					</span>
					{showPeriod && project.periodLabel ? (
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
				<h3 className={cardTitleClassName}>
					<a href={`/portfolio/${project.slug}`} className={cardTitleLinkClassName}>
						{project.title}
					</a>
				</h3>
				{/* The role leads the copy: "what the person DID on this
				    work" is the fact the section exists to prove, so it
				    sits above the summary at body weight, not buried
				    in a note line. */}
				{showRole && project.role ? (
					<p
						lang="ja"
						className={css({
							margin: '0',
							fontFamily: 'sans',
							fontSize: 'md',
							fontWeight: '600',
							lineHeight: '1.5',
							color: 'text.default',
						})}
					>
						役割 — {project.role}
					</p>
				) : null}
				<p lang="ja" className={css(noteSansMd)}>
					{project.summary}
				</p>
				{relatedSkills.length > 0 ? (
					<p
						className={css({
							margin: '0',
							display: 'flex',
							flexWrap: 'wrap',
							alignItems: 'baseline',
							gap: '2',
							fontFamily: 'mono',
							fontSize: 'xs',
							letterSpacing: '0.04em',
							color: 'text.muted',
						})}
					>
						<span aria-hidden="true">tech →</span>
						{relatedSkills.slice(0, 8).map((skill, index) => (
							<span key={skill.id}>
								{index > 0 ? <span aria-hidden="true"> · </span> : null}
								<a
									href="#about-section-skills"
									className={css({
										color: 'text.accent',
										textDecoration: 'underline',
										textUnderlineOffset: '0.18em',
										textDecorationThickness: '1px',
										_focusVisible: {
											outline: '2px solid {colors.border.focus}',
											outlineOffset: '2px',
										},
									})}
								>
									{skill.name}
								</a>
							</span>
						))}
					</p>
				) : null}
			</div>
		</article>
	);
}

/* -------------------------------------------------------------------------- */
/* Career section                                                             */
/* -------------------------------------------------------------------------- */

function CareerSection({ entries }: { entries: readonly CareerEntry[] }) {
	return (
		<PageSection labelledBy="about-section-career" separator>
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
		<PageSection labelledBy="about-section-current" separator tone="sunken">
			<SectionHeading
				id="about-section-current"
				eyebrow="06 — Current"
				title="現在 / Today"
				description="今、時間を割いていること。"
				variant="spread"
			>
				{/* Issue #1266 round-6 — the 技術・経歴・現在 run of
				    left-heading/right-list bands gets one physical break:
				    「現在」 is the maker's pinned today-note on the bench,
				    not another ruled list. */}
				<PinnedArtifact fastener="clip" tone="paper" tilt={0.7}>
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
								<MaterialSymbol
									className={css({
										flexShrink: '0',
										color: 'text.muted',
									})}
									d={ARROW_FORWARD_PATH}
									size={12}
								/>
								<span>{item}</span>
							</li>
						))}
					</Stack>
				</PinnedArtifact>
			</SectionHeading>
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
			<SectionHeading
				id="about-section-future"
				eyebrow="07 — Future"
				title="今後 / Active & parked"
				description="今進めている方向（Active）と、あえて保留にしているもの（Parked）です。"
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

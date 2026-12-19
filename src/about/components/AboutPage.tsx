import type { ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { PetCompanion, petSafeAreaStyle } from '../../editorial/mascot';
import { PageHero } from '../../editorial/primitives/blocks/PageHero.tsx';
import { PageSection } from '../../editorial/primitives/blocks/PageSection.tsx';
import { SectionHeading } from '../../editorial/primitives/blocks/SectionHeading.tsx';
import { SkipLink } from '../../editorial/primitives/blocks/SkipLink.tsx';
import { Badge } from '../../editorial/primitives/controls/Badge.tsx';
import { Panel } from '../../editorial/primitives/feedback/Panel.tsx';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Container } from '../../editorial/primitives/layout/Container.tsx';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { Grid } from '../../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol.tsx';
import {
	ARROW_FORWARD_PATH,
	CODE_BRACKETS_PATH,
	COMPUTER_PATH,
	EMOTICONS_PATH,
	INFO_PATH,
	OPEN_IN_NEW_PATH,
	PERSON_PATH,
	PUBLIC_PATH,
	TV_PATH,
} from '../../editorial/primitives/media/materialSymbolPaths.ts';
import {
	cardTitleClassName,
	cardTitleLinkClassName,
} from '../../editorial/primitives/type/card-title.ts';
import {
	bodySansMd,
	noteSansSm,
	rowWrapGap3,
	sizeTitle,
	spaceSection,
} from '../../editorial/primitives/type/shared-styles.ts';
import type { PortfolioProject } from '../../portfolio/data/schema.ts';
import type { CareerEntry, CareerEntryKind } from '../profile/career.ts';
import {
	SKILL_CATEGORY_LABELS,
	SKILL_CONTEXTS,
	type SkillCategory,
	type SkillEntry,
	groupSkillsByContext,
} from '../profile/skills.ts';
import type { AboutPageData } from '../profile/types.ts';
import { AboutSectionSpy } from './AboutSectionSpy.tsx';

/**
 * AboutPage — `/about` route surface (presentation only).
 *
 * Layout (Issue #1555): the page is rebuilt in the style of the
 * home route (`src/routes/index.tsx`) — flat sections on the 800 px
 * reading measure (`PageSection` default `containerVariant`, no tone
 * plates), a stacked `SectionHeading` (no numbered eyebrows) above
 * each body, and every body composed as a `Grid` of flat `Panel`
 * cards. A card carries an icon + title, a short summary, and where
 * the data backs it a link; the card markup is inlined here, and the
 * former child renderers (`SkillsList`, `CareerTimeline`, the hero's
 * `NarrativeIndex` aside, `PlanLane`) are gone.
 *
 * Reading order (per `docs/personal/domain.md` §12):
 *   - Hero: identity (name + handle + role)
 *   - Identity   (name / handle / role cluster as data)
 *   - Interests  (the throughlines that connect portfolio items)
 *   - Skills     (evidence-linked toolchain, current vs past)
 *   - Experience (curated narrative subset of /portfolio)
 *   - Career     (verified history timeline, Issue #389)
 *   - Current    (today)
 *   - Future     (plans, active vs parked)
 *   - Footer     (finds-me-elsewhere external handles)
 *
 * Section ids stay `about-section-identity` … `about-section-future`:
 * `AboutSectionSpy` observes them by convention and its strip must
 * keep working across this rebuild.
 *
 * The companion character (Issue #274) is not a section: owner
 * instruction 2026-11-01 moved Melty to a page-level floating
 * overlay, drawn once after the footer.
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

/** Career kinds keep the knowledge-model vocabulary on the cards. */
const CAREER_KIND_LABELS: Readonly<Record<CareerEntryKind, string>> = {
	event: '出来事',
	state: '現在の状態',
	planned: '予定',
};

const CAREER_KIND_TONES: Readonly<Record<CareerEntryKind, 'accent' | 'neutral'>> = {
	event: 'neutral',
	state: 'accent',
	planned: 'neutral',
};

/** Decorative per-category glyph for the skill cards. */
const SKILL_CATEGORY_ICONS: Readonly<Record<SkillCategory, string>> = {
	language: CODE_BRACKETS_PATH,
	framework: CODE_BRACKETS_PATH,
	platform: COMPUTER_PATH,
	sdk: COMPUTER_PATH,
	tool: OPEN_IN_NEW_PATH,
	'design-tool': TV_PATH,
};

const bodyText = css({
	fontFamily: 'sans',
	fontSize: 'md',
	color: 'text.default',
	lineHeight: '1.6',
});

const cardMetaStyle = css({
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.04em',
	color: 'text.muted',
});

const cardSummaryStyle = css({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'md',
	lineHeight: '1.6',
	color: 'text.default',
});

const cardLinkListStyle = css({
	listStyle: 'none',
	margin: '0',
	padding: '0',
	fontFamily: 'sans',
	fontSize: 'sm',
});

export function AboutPage({ data, footerExtras }: AboutPageProps) {
	const { identity, interests, skills, experience, career, current, future, externalHandles } =
		data;
	// Issue #1296 — `planned` entries are intentions with a date, not
	// facts (the knowledge model keeps the kinds distinct). They must
	// not sit inside the verified-history timeline where a recruiter
	// reads "what happened"; they move to the Future section's grid,
	// next to the active/parked intentions they belong with.
	const careerHistory = career.filter((entry) => entry.kind !== 'planned');
	const careerPlans = career.filter((entry) => entry.kind === 'planned');
	return (
		// Issue #767 — the fixed companion occupies the bottom-right
		// corner; the page reserves that corridor so its text never
		// scrolls underneath. See `src/editorial/mascot/behavior/safe-area.ts`.
		<div className={petSafeAreaStyle}>
			<SkipLink href="#about-main" />
			<AboutSectionSpy />
			<Hero identity={identity} />
			<main id="about-main">
				<IdentitySection identity={identity} />
				<InterestsSection interests={interests} />
				<SkillsSection skills={skills} />
				<ExperienceSection projects={experience} />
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

/**
 * Title-led hero: identity only. Issue #1555 removes the
 * `NarrativeIndex` aside — the wayfinding role it played is owned by
 * `AboutSectionSpy`, and the hero keeps the whitespace-as-title-page
 * composition the `PageHero` primitive documents for pages with no
 * right-column content.
 */
function Hero({ identity }: { identity: AboutPageData['identity'] }) {
	return (
		<PageHero
			labelledBy="about-hero-title"
			eyebrow="/about · profile"
			title={identity.name}
			description={identity.role}
		>
			<p
				lang="ja"
				className={css({
					margin: '0',
					marginBlockStart: '4',
					fontFamily: 'sans',
					fontSize: 'md',
					lineHeight: '1.6',
					color: 'text.muted',
				})}
			>
				{identity.lead}
			</p>
			{identity.secondary ? (
				<p
					lang="ja"
					className={css({
						margin: '0',
						marginBlockStart: '4',
						fontFamily: 'sans',
						fontSize: 'md',
						lineHeight: '1.6',
						color: 'text.muted',
					})}
				>
					{identity.secondary}
				</p>
			) : null}
		</PageHero>
	);
}

/* -------------------------------------------------------------------------- */
/* Card                                                                       */
/* -------------------------------------------------------------------------- */

interface CardLink {
	readonly label: string;
	readonly href: string;
}

interface InfoCardProps {
	/** Decorative Material Symbol glyph identifying the card's kind. */
	readonly icon: string;
	readonly title?: string;
	/** In-page target for a linked card title (e.g. `/portfolio/<slug>`). */
	readonly titleHref?: string;
	readonly badge?: { readonly label: string; readonly tone: 'accent' | 'neutral' };
	/** Small mono line under the title row (dates, context labels). */
	readonly meta?: string;
	/** The card's short summary — Japanese copy, verbatim from data. */
	readonly summary?: string;
	/** Optional trailing link list (evidence, provenance sources). */
	readonly links?: readonly CardLink[];
	readonly linksLabel?: string;
	readonly children?: ReactNode;
}

/**
 * InfoCard — the one flat card every body section composes from
 * (Issue #1555). Inlined here on purpose: the section bodies are the
 * only consumers, and a child renderer per section is what the
 * rebuild removes. `Panel` carries the surface vocabulary; the card
 * adds icon / title / summary / optional link on top of it.
 */
function InfoCard({
	icon,
	title,
	titleHref,
	badge,
	meta,
	summary,
	links,
	linksLabel,
	children,
}: InfoCardProps) {
	return (
		<Panel as="article" variant="surface" frame padding="6">
			<Stack gap="3">
				{icon || title || badge ? (
					<header className={css(rowWrapGap3)}>
						{icon ? (
							<MaterialSymbol
								d={icon}
								size={20}
								className={css({ color: 'text.muted', flexShrink: '0' })}
							/>
						) : null}
						{title ? (
							<h3 className={cardTitleClassName}>
								{titleHref ? (
									<a href={titleHref} className={cardTitleLinkClassName}>
										{title}
									</a>
								) : (
									title
								)}
							</h3>
						) : null}
						{badge ? <Badge tone={badge.tone}>{badge.label}</Badge> : null}
					</header>
				) : null}
				{meta ? <p className={cardMetaStyle}>{meta}</p> : null}
				{summary ? (
					<p lang="ja" className={cardSummaryStyle}>
						{summary}
					</p>
				) : null}
				{children}
				{links && links.length > 0 ? (
					<Cluster
						as="ul"
						gap="4"
						align="start"
						aria-label={linksLabel}
						className={cardLinkListStyle}
					>
						{links.map((link) => (
							<li key={link.href}>
								<TextLink
									href={link.href}
									rel={link.href.startsWith('http') ? 'noreferrer' : undefined}
								>
									{link.label}
								</TextLink>
							</li>
						))}
					</Cluster>
				) : null}
			</Stack>
		</Panel>
	);
}

/* -------------------------------------------------------------------------- */
/* Identity section                                                           */
/* -------------------------------------------------------------------------- */

function IdentitySection({ identity }: { identity: AboutPageData['identity'] }) {
	const rows: ReadonlyArray<{ label: string; value: string; icon: string }> = [
		{ label: 'Name', value: identity.name, icon: PERSON_PATH },
		{ label: 'Handle', value: identity.handle, icon: PUBLIC_PATH },
		{ label: 'Role', value: identity.role, icon: COMPUTER_PATH },
	];
	return (
		<PageSection labelledBy="about-section-identity">
			<SectionHeading
				variant="spread"
				id="about-section-identity"
				title="人物像 / Identity"
				description="学校・制作・開発の surface が分かれても、一人の人物から自然に生えているように。"
			>
				<Grid columns={3}>
					{rows.map((row) => (
						<InfoCard key={row.label} icon={row.icon} title={row.label} summary={row.value} />
					))}
				</Grid>
			</SectionHeading>
		</PageSection>
	);
}

/* -------------------------------------------------------------------------- */
/* Interests section                                                          */
/* -------------------------------------------------------------------------- */

/** Decorative glyph per throughline card, in narrative order. */
const INTEREST_ICONS: ReadonlyArray<string> = [
	CODE_BRACKETS_PATH,
	OPEN_IN_NEW_PATH,
	EMOTICONS_PATH,
	INFO_PATH,
];

function InterestsSection({ interests }: { interests: AboutPageData['interests'] }) {
	return (
		<PageSection labelledBy="about-section-interests">
			<SectionHeading
				variant="spread"
				id="about-section-interests"
				title="興味 / Throughlines"
				description="バラバラに見える活動が同じ人物から出てくる理由。プロジェクトを貫く throughline。"
			>
				<Grid columns={2}>
					{interests.map((interest, index) => (
						<InfoCard
							key={interest.title}
							icon={INTEREST_ICONS[index] ?? ARROW_FORWARD_PATH}
							title={interest.title}
							summary={interest.description}
						/>
					))}
				</Grid>
			</SectionHeading>
		</PageSection>
	);
}

/* -------------------------------------------------------------------------- */
/* Skills section                                                             */
/* -------------------------------------------------------------------------- */

function skillContextLabel(skill: SkillEntry): string | undefined {
	return SKILL_CONTEXTS.find((context) => context.id === skill.context)?.label;
}

function SkillsSection({ skills }: { skills: readonly SkillEntry[] }) {
	const buckets = groupSkillsByContext(skills);
	return (
		<PageSection labelledBy="about-section-skills">
			<SectionHeading
				variant="spread"
				id="about-section-skills"
				title="技術 / Skills"
				description="制作記録で裏付けられた技術だけを掲載。習熟度の数値化はしません。"
			>
				{buckets.length === 0 ? (
					<output
						className={css({
							display: 'flex',
							flexDirection: 'column',
							gap: '3',
							paddingBlock: '8',
							color: 'text.muted',
						})}
					>
						<p className={css(bodySansMd)}>根拠となる制作記録が確認できた技術はまだありません。</p>
					</output>
				) : (
					<Grid columns={2}>
						{buckets.flatMap((bucket) =>
							bucket.skills.map((skill) => (
								<InfoCard
									key={skill.id}
									icon={SKILL_CATEGORY_ICONS[skill.category]}
									title={skill.name}
									badge={{
										label: SKILL_CATEGORY_LABELS[skill.category],
										tone: skill.category === 'language' ? 'accent' : 'neutral',
									}}
									meta={skillContextLabel(skill)}
									summary={skill.summary}
									links={skill.evidence}
									linksLabel={`${skill.name} の根拠`}
								/>
							)),
						)}
					</Grid>
				)}
			</SectionHeading>
		</PageSection>
	);
}

/* -------------------------------------------------------------------------- */
/* Experience section                                                         */
/* -------------------------------------------------------------------------- */

function ExperienceSection({ projects }: { projects: readonly PortfolioProject[] }) {
	return (
		<PageSection labelledBy="about-section-experience">
			<SectionHeading
				variant="spread"
				id="about-section-experience"
				title="経験 / Selected work"
				description="公開作品の中から語り順で選んだ subset。canonical list は /portfolio 側。"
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
						<p className={css(bodySansMd)}>
							現在、narrative subset に該当する公開作品はありません。
						</p>
					</output>
				) : (
					<Grid columns={2}>
						{projects.map((project) => (
							<InfoCard
								key={project.id}
								icon={ARROW_FORWARD_PATH}
								title={project.title}
								titleHref={`/portfolio/${project.slug}`}
								meta={
									[
										project.facets[0]
											? (FACET_LABEL[project.facets[0]] ?? project.facets[0])
											: undefined,
										project.periodLabel,
									]
										.filter(Boolean)
										.join(' / ') || undefined
								}
								summary={project.summary}
							>
								{project.role ? (
									<p lang="ja" className={css(noteSansSm)}>
										役割: {project.role}
									</p>
								) : null}
							</InfoCard>
						))}
					</Grid>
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

/* -------------------------------------------------------------------------- */
/* Career section                                                             */
/* -------------------------------------------------------------------------- */

function CareerSection({ entries }: { entries: readonly CareerEntry[] }) {
	return (
		<PageSection labelledBy="about-section-career">
			<SectionHeading
				variant="spread"
				id="about-section-career"
				title="経歴 / History"
				description="旧サイトの年表を出典つきで再構成し、確認済みの項目だけを掲載しています。"
			>
				{entries.length === 0 ? (
					<output
						className={css({
							display: 'flex',
							flexDirection: 'column',
							gap: '3',
							paddingBlock: '8',
							color: 'text.muted',
						})}
					>
						<p className={css(bodySansMd)}>公開が承認された経歴項目はまだありません。</p>
						<p className={css(noteSansSm)}>
							旧サイトの記録は確認待ちの項目として保持しています。確認が済み次第、ここに表示されます。
						</p>
					</output>
				) : (
					<Grid columns={2}>
						{entries.map((entry) => (
							<InfoCard
								key={entry.id}
								icon={INFO_PATH}
								title={entry.title}
								badge={{
									label: CAREER_KIND_LABELS[entry.kind],
									tone: CAREER_KIND_TONES[entry.kind],
								}}
								meta={entry.dateLabel}
								summary={entry.summary}
								links={entry.sources.map((source) => ({
									label: source.label ?? source.url,
									href: source.url,
								}))}
								linksLabel={`${entry.title} の出典`}
							/>
						))}
					</Grid>
				)}
			</SectionHeading>
		</PageSection>
	);
}

/* -------------------------------------------------------------------------- */
/* Current section                                                            */
/* -------------------------------------------------------------------------- */

function CurrentSection({ items }: { items: readonly string[] }) {
	return (
		<PageSection labelledBy="about-section-current">
			<SectionHeading
				variant="spread"
				id="about-section-current"
				title="現在 / Today"
				description="今、時間を割いていること。半年程度の freshness を想定。"
			>
				<Grid columns={2}>
					{items.map((item) => (
						<InfoCard key={item} icon={ARROW_FORWARD_PATH} summary={item} />
					))}
				</Grid>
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
		<PageSection labelledBy="about-section-future">
			<SectionHeading
				variant="spread"
				id="about-section-future"
				title="今後 / Active & parked"
				description="active = 今、方向として進めていること。parked = 意図的に保留しているもの。"
			>
				<Grid columns={2}>
					{plans.map((entry) => (
						<InfoCard
							key={entry.id}
							icon={ARROW_FORWARD_PATH}
							title={entry.title}
							badge={{ label: CAREER_KIND_LABELS[entry.kind], tone: CAREER_KIND_TONES[entry.kind] }}
							meta={entry.dateLabel}
							summary={entry.summary}
						/>
					))}
					<InfoCard icon={ARROW_FORWARD_PATH} title="Active">
						<Stack as="ul" gap="3" className={cx(listResetClassName, bodyText)}>
							{active.map((item) => (
								<li key={item}>{item}</li>
							))}
						</Stack>
					</InfoCard>
					<InfoCard icon={INFO_PATH} title="Parked">
						<Stack as="ul" gap="3" className={cx(listResetClassName, bodyText)}>
							{parked.map((item) => (
								<li key={item}>{item}</li>
							))}
						</Stack>
					</InfoCard>
				</Grid>
			</SectionHeading>
		</PageSection>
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
			{/* Issue #1521 — the page reads on the 800 px measure. The
			    footer's "elsewhere" block sits on the same column as the
			    sections above it, so the closing band shares the page's
			    single width decision. */}
			<Container>
				<Stack gap="6">
					<h2
						id="about-footer-heading"
						className={css(sizeTitle, {
							margin: '0',
							fontFamily: 'heading',
							fontWeight: '700',
							lineHeight: '1.15',
							letterSpacing: '-0.02em',
							color: 'text.default',
						})}
					>
						他の場所で見つける / Elsewhere
					</h2>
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

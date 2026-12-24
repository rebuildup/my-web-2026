import type { ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { PetCompanion, petSafeAreaStyle } from '../../editorial/mascot';
import { SkipLink } from '../../editorial/primitives/blocks/SkipLink.tsx';
import { PageSection } from '../../editorial/primitives/blocks/scaffold/PageSection.tsx';
import { SectionHeading } from '../../editorial/primitives/blocks/scaffold/SectionHeading.tsx';
import { Badge } from '../../editorial/primitives/controls/Badge.tsx';
import { ControlLink } from '../../editorial/primitives/controls/ControlLink.tsx';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Container } from '../../editorial/primitives/layout/Container.tsx';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { Grid } from '../../editorial/primitives/layout/Grid.tsx';
import {
	cardTitleClassName,
	cardTitleLinkClassName,
} from '../../editorial/primitives/type/card-title.ts';
import {
	bodySansMd,
	eyebrowMonoSm,
	eyebrowMonoXs,
	noteSansSm,
	pageTitleHero,
} from '../../editorial/primitives/type/shared-styles.ts';
import type { PortfolioProject } from '../../portfolio/data/schema.ts';
import type { CareerEntry } from '../profile/career.ts';
import type { SkillEntry } from '../profile/skills.ts';
import type { AboutPageData } from '../profile/types.ts';
import { AboutSectionSpy } from './AboutSectionSpy.tsx';
import { CareerTimeline } from './CareerTimeline.tsx';
import { SkillsList } from './SkillsList.tsx';

/**
 * AboutPage — `/about` route surface (presentation only).
 *
 * Composition (Issue #1555, owner re-review of the released build)
 * ----------------------------------------------------
 * The owner's verdict on the shipped page was "そもそも何も変わって
 * ない": seven identical text sections, each one an eyebrow + heading
 * + long prose, 6,944 px at 1280. The rebuild keeps the page's JOB and
 * replaces the SHAPE with Home's visual language
 * (`src/routes/index.tsx`, the approved reference):
 *
 *   - Hero — the real work covers, then the identity cluster in Home's
 *     three voices (fact chips → statement → sub-line) and Home's CTA
 *     row. One statement sentence, not a self-explanation.
 *   - 01 Works (`#about-works`) — the curated experience subset as
 *     media, 16:9, two up. `interests` fold in here as the one-line
 *     "通底していること" strip: they explain why these four sit
 *     together, which is a caption for the works, not a chapter.
 *   - 02 Skills (`#about-skills`) — the evidence-linked toolchain,
 *     grouped by body of work, two columns on PC.
 *   - 03 Record (`#about-record`) — verified history beside
 *     current / active / parked / planned, two columns on PC: the
 *     "what happened" and "what is happening" halves answer the same
 *     question and belong on one screen.
 *   - Elsewhere — the external handles footer (unchanged contract).
 *
 * What was removed, and why
 * -------------------------
 *   - The narrative index rail: it repeated the seven section titles
 *     the reader was about to see, in the hero's aside.
 *   - The identity `<dl>`: name / handle / role again, directly under a
 *     hero that had just said all three.
 *   - The seven heartbeat headings: five of them carried a paragraph of
 *     rationale that described the page instead of the person.
 *   - The two prose chapters (`Today` / `Active & parked`): the same
 *     facts survive as short lists inside the record chapter, where a
 *     reader scanning chronology actually wants them.
 *
 * Data is unchanged: `identity`, `interests`, `skills`, `experience`,
 * `career`, `current`, `future`, `externalHandles` all still render.
 * The reading order is the one `docs/personal/domain.md` §12 fixes.
 *
 * The companion character (Issue #274) is not a section and owns no
 * heading; the safe-area wrapper keeps its corridor clear (Issue #767).
 */
export interface AboutPageProps {
	readonly data: AboutPageData;
	/**
	 * Route-owned chrome rendered inside the page footer (Issue
	 * #1296): the reactions widget and the compact privacy pointer.
	 * The route still owns the data; the page owns the placement.
	 */
	readonly footerExtras?: ReactNode;
}

const FACET_LABEL: Readonly<Record<string, string>> = {
	develop: 'Develop',
	video: 'Video',
	design: 'Design',
	other: 'Other',
};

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
	// reads "what happened"; the record chapter keeps them in the
	// right-hand lane, under 「予定」.
	const careerHistory = career.filter((entry) => entry.kind !== 'planned');
	const careerPlans = career.filter((entry) => entry.kind === 'planned');
	return (
		<div className={petSafeAreaStyle}>
			<SkipLink href="#about-main" />
			<AboutSectionSpy />
			<main id="about-main">
				<Hero identity={identity} projects={experience} />
				<WorksSection projects={experience} interests={interests} />
				<SkillsSection skills={skills} />
				<RecordSection
					entries={careerHistory}
					plans={careerPlans}
					current={current}
					active={future.active}
					parked={future.parked}
				/>
			</main>
			<ExternalHandlesFooter handles={externalHandles} extras={footerExtras} />
			<PetCompanion />
		</div>
	);
}

/* -------------------------------------------------------------------------- */
/* Hero                                                                       */
/* -------------------------------------------------------------------------- */

/** The cover of a work, or its first media — the same rule as `/portfolio`. */
function coverOf(project: PortfolioProject) {
	return project.media.find((media) => media.isCover) ?? project.media[0] ?? null;
}

/** The work's year — `periodStart` is an epoch ms in the schema. */
function yearOf(project: PortfolioProject): string {
	if (!Number.isFinite(project.periodStart) || project.periodStart <= 0) return '';
	return String(new Date(project.periodStart).getUTCFullYear());
}

/** The work's kind words, in the catalogue's facet order, deduplicated. */
function kindWords(project: PortfolioProject): string {
	return [...new Set(project.facets.map((facet) => FACET_LABEL[facet] ?? facet))].join(' · ');
}

/**
 * Home's hero, in Home's voices (Issue #1563 / #1618).
 *
 * The page opens with the person's own material — the covers of the
 * works this page is about — and then says who is speaking in the same
 * three tiers Home uses: muted facts, a statement, a sub-line. The
 * chips are DERIVED from `identity.role` (split on the authored ` / `),
 * so a snapshot edit can never leave a stale fact behind.
 *
 * The cover strip is decorative: `aria-hidden`, and it is not the only
 * place the works appear — the works chapter below carries every one of
 * them with its title and link. It is hidden below `md` rather than
 * stacked, because four stacked 16:9 frames push the identity cluster
 * off the first screen on a phone; the phone keeps the person first.
 */
function Hero({
	identity,
	projects,
}: {
	identity: AboutPageData['identity'];
	projects: readonly PortfolioProject[];
}) {
	const facts = identity.role
		.split(' / ')
		.map((part) => part.trim())
		.filter(Boolean);
	const covers = projects
		.map((project) => ({ project, media: coverOf(project) }))
		.filter(
			(
				entry,
			): entry is { project: PortfolioProject; media: NonNullable<ReturnType<typeof coverOf>> } =>
				Boolean(entry.media?.url),
		)
		.slice(0, 4);
	return (
		<PageSection
			labelledBy="about-hero-title"
			rhythm="hero"
			data-section="profile"
			containerVariant="wide"
		>
			{covers.length > 0 ? (
				<div
					aria-hidden="true"
					className={css({ display: { base: 'none', md: 'block' }, marginBlockEnd: '10' })}
				>
					{/* As many tracks as there are covers: a four-track strip with
					    two covers leaves two holes, which reads as a failed load
					    rather than as a variety of work. */}
					<Grid columns={covers.length >= 4 ? 4 : 2} gap="3">
						{covers.map(({ project, media }) => (
							<img
								key={project.id}
								src={media.url ?? ''}
								alt=""
								aria-hidden="true"
								width={media.width ?? undefined}
								height={media.height ?? undefined}
								loading="lazy"
								decoding="async"
								className={css({
									width: '100%',
									aspectRatio: '16 / 9',
									objectFit: 'cover',
									borderRadius: 'md',
									backgroundColor: 'bg.subtle',
								})}
							/>
						))}
					</Grid>
				</div>
			) : null}
			<Stack gap="4" className={css({ alignItems: 'center', textAlign: 'center' })}>
				{facts.length > 0 ? (
					<Cluster gap="2" className={css({ justifyContent: 'center' })}>
						{facts.map((fact) => (
							<Badge key={fact} tone="neutral">
								{fact}
							</Badge>
						))}
						<Badge tone="neutral">{identity.handle}</Badge>
					</Cluster>
				) : null}
				<h1 id="about-hero-title" className={css(pageTitleHero)}>
					{identity.name}
				</h1>
				<p
					lang="ja"
					className={css(bodySansMd, {
						margin: '0',
						maxWidth: 'measure',
						color: 'text.default',
						textWrap: 'pretty',
					})}
				>
					{identity.lead}
				</p>
				<Cluster gap="3" className={css({ justifyContent: 'center', marginBlockStart: '2' })}>
					<ControlLink href="#about-works" variant="chip">
						作品を見る
					</ControlLink>
					<ControlLink href="#about-record" variant="chip">
						記録を見る
					</ControlLink>
					<ControlLink to="/links" variant="chip">
						リンク集
					</ControlLink>
					<ControlLink to="/contact" variant="chip">
						お問い合わせ
					</ControlLink>
				</Cluster>
			</Stack>
		</PageSection>
	);
}

/* -------------------------------------------------------------------------- */
/* 01 — Works                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * The curated experience subset, as media.
 *
 * The previous surface printed the subset as four `article`s of text: a
 * mono facet, a title, a summary and a role line — no image, on a page
 * whose owner asked for the real work. A cover, a title, one fact line
 * and a two-line summary is the Home card voice, and the detail page
 * owns the reading.
 *
 * `interests` ride above as the "通底していること" strip: the
 * throughlines are the reason these four works sit next to each other,
 * so they are a caption for the set, not a chapter of their own.
 */
function WorksSection({
	projects,
	interests,
}: {
	projects: readonly PortfolioProject[];
	interests: AboutPageData['interests'];
}) {
	return (
		/*
		 * Issue #1657 (2026-12-24 re-audit): the three body chapters share
		 * ONE content lane. This section used the wide canvas while the two
		 * below it kept the reading measure, so the spread grid put their
		 * content columns at 496 and 533 — a 37px drift the layout gate
		 * reports. The hero above keeps `wide` (its cover strip is the one
		 * full-canvas composition); the chapters read on the measure.
		 */
		<PageSection labelledBy="about-section-works" data-section="works">
			<SectionHeading
				id="about-section-works"
				eyebrow="01 — Works"
				title="つくったもの"
				titleEn="Works"
				description="公開している作品の中から、語り順で選んだ 4 点。すべて /portfolio の詳細に繋がっています。"
				variant="spread"
			>
				{interests.length > 0 ? (
					<Stack as="ul" gap="2" className={cx(listResetClassName, css({ marginBlockEnd: '8' }))}>
						{interests.map((interest) => (
							<li
								key={interest.title}
								className={css({
									display: 'flex',
									gap: '3',
									alignItems: 'baseline',
									flexWrap: 'wrap',
								})}
							>
								<span className={css(eyebrowMonoXs, { color: 'text.muted' })}>
									{interest.title}
								</span>
								<span lang="ja" className={css(noteSansSm)}>
									{interest.description}
								</span>
							</li>
						))}
					</Stack>
				) : null}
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
						<p className={css(bodySansMd)}>該当する公開作品が見つかりませんでした。</p>
					</output>
				) : (
					<Grid as="ul" columns={2} gap="6" className={listResetClassName}>
						{projects.map((project) => (
							<li key={project.id} className={css({ minWidth: '0' })}>
								<WorkCard project={project} />
							</li>
						))}
					</Grid>
				)}
				<p className={css(noteSansSm, { marginBlockStart: '6' })}>
					すべての作品と解説は <TextLink href="/portfolio">/portfolio</TextLink> にあります。
				</p>
			</SectionHeading>
		</PageSection>
	);
}

function WorkCard({ project }: { project: PortfolioProject }) {
	const media = coverOf(project);
	const facts = [kindWords(project), yearOf(project)].filter(Boolean).join(' · ');
	return (
		<article className={css({ display: 'flex', minWidth: '0' })}>
			{/*
			 * ONE link per card, wrapping the frame AND the title.
			 *
			 * The first cut had two anchors (frame, title) and the frame
			 * anchor's only content was an `<img>`: for a work whose cover
			 * row carries an empty `alt`, that anchor had NO accessible
			 * name at all — axe `link-name` on the built tree, and a
			 * screen reader announcing "link" twice for one work. The
			 * owner's own words are the other half of the same fix: the
			 * whole card is the target.
			 */}
			<a
				href={`/portfolio/${project.slug}`}
				className={css({
					display: 'flex',
					flexDirection: 'column',
					gap: '3',
					minWidth: '0',
					textDecoration: 'none',
					color: 'text.default',
					_focusVisible: {
						outlineWidth: '2px',
						outlineStyle: 'solid',
						outlineColor: 'border.focus',
						outlineOffset: '2px',
					},
				})}
			>
				{media?.url ? (
					<img
						src={media.url}
						alt={media.alt}
						width={media.width ?? undefined}
						height={media.height ?? undefined}
						loading="lazy"
						decoding="async"
						className={css({
							display: 'block',
							width: '100%',
							aspectRatio: '16 / 9',
							objectFit: 'cover',
							backgroundColor: 'bg.subtle',
							borderRadius: 'md',
						})}
					/>
				) : (
					<span
						className={css({
							display: 'grid',
							placeItems: 'end center',
							aspectRatio: '16 / 9',
							backgroundColor: 'bg.subtle',
							borderRadius: 'md',
							padding: '3',
						})}
					>
						<span className={css(noteSansSm, { color: 'text.muted' })}>プレビュー未登録</span>
					</span>
				)}
				<h3 className={cx(cardTitleClassName, css({ margin: '0' }))}>{project.title}</h3>
				{facts ? (
					<span className={css(eyebrowMonoXs, { color: 'text.muted' })}>{facts}</span>
				) : null}
				<p
					lang="ja"
					className={css(noteSansSm, { lineClamp: '2', overflowWrap: 'anywhere', margin: '0' })}
				>
					{project.summary}
				</p>
			</a>
		</article>
	);
}

/* -------------------------------------------------------------------------- */
/* 02 — Skills                                                                */
/* -------------------------------------------------------------------------- */

function SkillsSection({ skills }: { skills: readonly SkillEntry[] }) {
	return (
		<PageSection labelledBy="about-section-skills" tone="sunken" data-section="skills">
			<SectionHeading
				id="about-section-skills"
				eyebrow="02 — Skills"
				title="できること"
				titleEn="Skills"
				description="使った技術は、どの仕事で使ったかと一緒に置いてあります。水準の自己採点はしません。"
				variant="spread"
			>
				<SkillsList skills={skills} layout="grid" />
			</SectionHeading>
		</PageSection>
	);
}

/* -------------------------------------------------------------------------- */
/* 03 — Record                                                                */
/* -------------------------------------------------------------------------- */

/**
 * The chronology and the present, side by side on PC.
 *
 * A reader asking "what has this person done" and a reader asking "what
 * is this person doing" are the same reader two paragraphs apart, so
 * the verified timeline and the current / active / parked / planned
 * lanes share one band: two columns at `md` and above, stacked on a
 * phone. The band is the page's last, so it closes on the facts rather
 * than on another prose section.
 */
function RecordSection({
	entries,
	plans,
	current,
	active,
	parked,
}: {
	entries: readonly CareerEntry[];
	plans: readonly CareerEntry[];
	current: readonly string[];
	active: readonly string[];
	parked: readonly string[];
}) {
	return (
		<PageSection labelledBy="about-section-record" data-section="record">
			<SectionHeading
				id="about-section-record"
				eyebrow="03 — Record"
				title="記録"
				titleEn="Record"
				description="確認できた出来事だけを時系列で。いま動いていることと、意図的に止めていることを隣に置いています。"
				variant="spread"
			>
				<Grid columns={2} columnGap="10" rowGap="10">
					<Stack gap="4">
						<span className={css(eyebrowMonoSm, { color: 'text.muted' })}>これまで / History</span>
						<CareerTimeline entries={entries} />
					</Stack>
					<Stack gap="6">
						<RecordLane label="いま / Current" items={current} />
						<RecordLane label="進めている / Active" items={active} />
						<RecordLane label="保留 / Parked" items={parked} />
						{plans.length > 0 ? <PlanLane entries={plans} /> : null}
					</Stack>
				</Grid>
			</SectionHeading>
		</PageSection>
	);
}

/** One short lane of present-tense facts. */
function RecordLane({ label, items }: { label: string; items: readonly string[] }) {
	if (items.length === 0) return null;
	return (
		<Stack gap="2">
			<span className={css(eyebrowMonoSm, { color: 'text.muted' })}>{label}</span>
			<Stack as="ul" gap="2" className={cx(listResetClassName, bodyText)}>
				{items.map((item) => (
					<li key={item} className={css({ overflowWrap: 'anywhere' })}>
						{item}
					</li>
				))}
			</Stack>
		</Stack>
	);
}

/**
 * The dated-plan lane (Issue #1296). `kind: 'planned'` career entries
 * are intentions with a date — keeping them visually distinct from the
 * verified timeline is what stops a future date from reading as a fact.
 */
function PlanLane({ entries }: { entries: readonly CareerEntry[] }) {
	return (
		<Stack as="section" gap="2" aria-label="予定 / Planned">
			<span className={css(eyebrowMonoSm, { color: 'text.muted' })}>予定 / Planned</span>
			<Stack as="ul" gap="2" className={cx(listResetClassName, bodyText)}>
				{entries.map((entry) => (
					<li key={entry.id} className={css({ overflowWrap: 'anywhere' })}>
						<span className={css({ fontFamily: 'mono', fontSize: 'xs', color: 'text.muted' })}>
							{entry.dateLabel}
						</span>{' '}
						{entry.title}
					</li>
				))}
			</Stack>
		</Stack>
	);
}

/* -------------------------------------------------------------------------- */
/* Elsewhere                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * On-site reference links in the footer (Issue #390 added `/links` and
 * `/commission`; `/keyboard` predates them; Issue #381 added `/stack`).
 * Order is editorial.
 */
const SITE_REFERENCE_LINKS: ReadonlyArray<{ href: string; label: string }> = [
	{ href: '/links', label: 'リンク集 / Links' },
	{ href: '/commission', label: '制作依頼 / Commission' },
	{ href: '/keyboard', label: 'キーボード配列 / Keyboard' },
	{ href: '/stack', label: '開発スタック / Stack' },
];

function ExternalHandlesFooter({
	handles,
	extras,
}: {
	handles: AboutPageData['externalHandles'];
	extras?: ReactNode;
}) {
	return (
		/*
		 * Issue #1657 (2026-12-24 re-audit): the footer is a page region,
		 * not a band — it carries text, so it sits on the reading measure
		 * like every other paragraph on the site. Without the Container it
		 * spanned the viewport and drew its heading at x=0 (the gate reads
		 * that as "title x off key lines 32/240/128: 0").
		 */
		<footer aria-labelledby="about-footer-heading" className={css({ paddingBlock: '16' })}>
			<Container variant="default">
				<Stack gap="6">
					<Stack gap="2">
						<span className={css(eyebrowMonoSm, { color: 'text.muted' })}>Elsewhere</span>
						<h2
							id="about-footer-heading"
							className={css(bodySansMd, { fontWeight: '700', margin: '0' })}
						>
							よその場所で / Elsewhere
						</h2>
					</Stack>
					<Grid columns={2} gap="6">
						<Stack gap="2">
							<span className={css(eyebrowMonoXs, { color: 'text.muted' })}>外部 / External</span>
							<Stack as="ul" gap="2" className={cx(listResetClassName, bodyText)}>
								{handles.map((handle) => (
									<li key={handle.href}>
										<a
											href={handle.href}
											className={css({
												color: 'text.default',
												textDecoration: 'underline',
												textUnderlineOffset: '0.2em',
											})}
										>
											{handle.label}
										</a>
									</li>
								))}
							</Stack>
						</Stack>
						<Stack gap="2">
							<span className={css(eyebrowMonoXs, { color: 'text.muted' })}>
								このサイト / On site
							</span>
							<Stack as="ul" gap="2" className={cx(listResetClassName, bodyText)}>
								{SITE_REFERENCE_LINKS.map((link) => (
									<li key={link.href}>
										<ControlLink to={link.href} variant="text">
											{link.label}
										</ControlLink>
									</li>
								))}
							</Stack>
						</Stack>
					</Grid>
					{extras}
				</Stack>
			</Container>
		</footer>
	);
}

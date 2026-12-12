import { Fragment, type ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { FigStamp } from '../../editorial/field-notes';
import { PetCompanion, petSafeAreaStyle } from '../../editorial/mascot';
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
	noteMonoSm,
	noteSansSm,
	rowGap3,
	rowWrapGap3,
	sizeTitle,
	spaceSection,
} from '../../editorial/primitives/type/shared-styles.ts';
import { PortfolioMediaFigure } from '../../portfolio/components/lists/Media.tsx';
import type { PortfolioProject } from '../../portfolio/data/schema.ts';
import { type MarkdownInline, parseMarkdown } from '../../portfolio/markdown/lexer.ts';
import type { CareerEntry } from '../profile/career.ts';
import type { SkillEntry } from '../profile/skills.ts';
import type { AboutPageData } from '../profile/types.ts';
import { AboutSectionSpy } from './AboutSectionSpy';
import { CareerTimeline } from './CareerTimeline';
import { SkillsList } from './SkillsList';
import { AboutHero } from './dossier/Hero.tsx';
import { WorkTechChips, workType } from './dossier/work-facts.tsx';

/**
 * Issue #1266 v2 — the dossier reads as a filed log: every chapter
 * eyebrow carries its `FIG.n` stamp in the margin hand.
 */
function figEyebrow(fig: string, label: string) {
	return (
		<span className={css({ display: 'inline-flex', alignItems: 'center', gap: '2' })}>
			<FigStamp fig={fig} />
			{label}
		</span>
	);
}

/**
 * AboutPage — `/about` route surface (presentation only).
 *
 * Reading order (per `docs/personal/domain.md` §12):
 *   - Hero: identity (name + handle + role)
 *   - 01 — Identity      (name / handle / role cluster)
 *   - 02 — Interests     (the throughlines that connect portfolio items)
 *   - 03 — Skills        (evidence-linked toolchain register, full-width)
 *   - 04 — Experience    (the ONE works section — round-22 review,
 *                         Issue #1266: each work's cover, role and
 *                         technologies read together in a single
 *                         plate, and the chapter flows straight into
 *                         Career → Current)
 *   - 05 — Career        (verified history as a date-axis timeline, Issue #389)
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
			<AboutHero identity={identity} />
			<main id="about-main">
				<IdentitySection identity={identity} />
				<InterestsSection interests={interests} projects={experience} />
				<SkillsSection skills={skills} projects={experience} />
				<ExperienceSection projects={experience} interests={interests} />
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
				eyebrow={figEyebrow('FIG.01', '01 — Identity')}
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
			{/* Round-22 review (Issue #1266, g01): the works plates
			    used to be re-listed here AND again inside 経験, so the
			    same works read twice and the dead band after the hero
			    thumbnail grew. The ONE works section now lives in
			    `ExperienceSection` — this chapter stays the identity
			    record only. */}
		</PageSection>
	);
}

/* -------------------------------------------------------------------------- */
/* Interests section                                                          */
/* -------------------------------------------------------------------------- */

/**
 * The works an interest claims, resolved against the page's
 * experience subset (round-28 review, Issue #1266, g01). Slugs
 * that no longer resolve to a public project are skipped — the
 * throughline names direction, never a broken slot.
 */
function interestWorks(
	interest: AboutPageData['interests'][number],
	projects: readonly PortfolioProject[],
): readonly PortfolioProject[] {
	if (interest.works === undefined) return [];
	return interest.works
		.map((slug) => projects.find((project) => project.slug === slug))
		.filter((project): project is PortfolioProject => project !== undefined);
}

function InterestsSection({
	interests,
	projects,
}: {
	interests: AboutPageData['interests'];
	projects: readonly PortfolioProject[];
}) {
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
			<SectionHeading
				id="about-section-interests"
				eyebrow={figEyebrow('FIG.02', '02 — Interests')}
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
							{/* Round-28 review (Issue #1266, g01): the
							    throughline names the works that embody it —
							    the 興味 → 作品 edge is printed here AND on
							    the work itself, so the mid-page's three
							    chapters read as one connected argument
							    instead of three lists the reader must
							    re-join by hand. */}
							{interestWorks(interest, projects).length > 0 ? (
								<p
									className={css({
										margin: '0',
										marginBlockStart: '2',
										fontFamily: 'sans',
										fontSize: 'sm',
										lineHeight: '1.6',
										color: 'text.muted',
										display: 'flex',
										flexWrap: 'wrap',
										alignItems: 'baseline',
										gap: '2',
									})}
								>
									<span className={css(eyebrowMonoXs)}>この興味が現れている制作</span>
									{interestWorks(interest, projects).map((project, index) => (
										<Fragment key={project.id}>
											{index > 0 ? <span aria-hidden="true">·</span> : null}
											<TextLink href={`/portfolio/${project.slug}`}>{project.title}</TextLink>
										</Fragment>
									))}
								</p>
							) : null}
						</li>
					))}
				</Stack>
			</SectionHeading>
		</PageSection>
	);
}

/* -------------------------------------------------------------------------- */
/* Skills section                                                             */
/* -------------------------------------------------------------------------- */

function SkillsSection({
	skills,
	projects,
}: {
	skills: readonly SkillEntry[];
	projects: readonly PortfolioProject[];
}) {
	return (
		<PageSection labelledBy="about-section-skills" separator>
			{/* Round-11 review (Issue #1266): the chapter drops the
			    spread split for the `default` full-width header, so
			    the skills register below reads as a bound catalogue
			    — a different composition from the works plates in
			    Identity and the date axis in Career, distinguishable
			    before any heading is read. Round-24 review (g01):
			    the chapter is rebuilt around the works it evidences —
			    `projects` lets each context group mount the cover,
			    role and technologies of the work that demonstrates
			    its stack, and the exhaustive register drops behind a
			    disclosure at reference density. */}
			<SectionHeading
				id="about-section-skills"
				eyebrow={figEyebrow('FIG.03', '03 — Skills')}
				title="技術 / Skills"
				description="制作記録で裏付けられた技術だけを掲載。習熟度の数値化はしません。"
			/>
			<SkillsList skills={skills} projects={projects} />
		</PageSection>
	);
}

/* -------------------------------------------------------------------------- */
/* Experience section — the ONE works section                                */
/* -------------------------------------------------------------------------- */

/**
 * ExperienceSection — the page's single works chapter, rebuilt in
 * the round-23 review (Issue #1266, g01 — second round). The
 * round-22 uniform plate grid answered 「何を作ったか」 but not
 * 「この人は何を作る人か」: every work carried the same weight, so
 * the mid-page read as a catalogue and the hero's question went
 * unanswered until the reader picked a card. The chapter now opens
 * on ONE protagonist — the narrative-order lead work (`projects[0]`,
 * the same subset order `src/about/data.ts` curates) — whose cover
 * plate and whose recorded 制作上の判断 (the first authored
 * paragraph of its architecture / constraints / implementation /
 * motivation body) share one large scene, with the technologies it
 * declares beside them. The remaining works drop to a dense ruled
 * register — index, title, role/period and tech chips per row —
 * so they read as the supporting shelf, not as competitors. The
 * Skills chapter answers the same review in round 24 (g01): each
 * context group now opens on the work that evidences its stack —
 * cover, role and declared technologies adjacent — and the
 * exhaustive register drops behind a disclosure, so the tech
 * inventory stays evidence FOR the works instead of reading as a
 * second protagonist of the mid-page.
 */
function ExperienceSection({
	projects,
	interests,
}: {
	projects: readonly PortfolioProject[];
	interests: AboutPageData['interests'];
}) {
	const [lead, ...rest] = projects;
	return (
		<PageSection labelledBy="about-section-experience" separator tone="sunken">
			<SectionHeading
				id="about-section-experience"
				eyebrow={figEyebrow('FIG.04', '04 — Experience')}
				title="作品 / Selected work"
				description="公開作品の中から語り順で選んだ subset。先頭の代表作を大きく、残りを一覧で確認できます。canonical list は /portfolio 側。"
			/>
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
					<p className={css(bodySansMd)}>現在、narrative subset に該当する公開作品はありません。</p>
				</output>
			) : (
				<Stack gap="10" className={css({ marginBlockStart: '6' })}>
					{lead ? <LeadWork project={lead} interests={interests} /> : null}
					{rest.length > 0 ? (
						<Stack as="ol" gap="0" className={listResetClassName}>
							{rest.map((project, index) => (
								<RestWorkRow key={project.id} project={project} index={index + 1} />
							))}
						</Stack>
					) : null}
				</Stack>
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
		</PageSection>
	);
}

/** Flatten one inline run of authored Markdown to plain text. */
function inlinePlainText(nodes: readonly MarkdownInline[]): string {
	return nodes
		.map((node) =>
			node.kind === 'link' || node.kind === 'strong' || node.kind === 'em'
				? inlinePlainText(node.children)
				: node.value,
		)
		.join('');
}

/**
 * The first paragraph of an authored Markdown body as plain text —
 * the excerpt the lead plate quotes as the work's recorded
 * 判断. Parsed through the same `markdown.lexer` the portfolio
 * renderer uses, so the excerpt is the authored sentence itself,
 * never a fabricated summary.
 */
function firstParagraphText(markdown: string | null): string | null {
	if (markdown === null || markdown.trim() === '') return null;
	for (const block of parseMarkdown(markdown)) {
		if (block.kind !== 'paragraph') continue;
		const text = inlinePlainText(block.children).replace(/\s+/g, ' ').trim();
		// A paragraph that is only a bare URL carries no 判断 —
		// skip it and take the body's first real sentence instead.
		if (text !== '' && !/^https?:\/\//.test(text)) return text;
	}
	return null;
}

/**
 * The work's recorded design / engineering decisions, in the same
 * order and with the same field labels the case-study page uses
 * (設計 → 制約 → 実装). Up to three excerpts; falls back to the
 * one-line summary when no body is recorded.
 *
 * Round-28 review (Issue #1266, g01): `motivationMd` left this
 * list — it is no longer an excerpt among equals but the plate's
 * dedicated 「動機」 field, guaranteed a slot beside the cover so
 * 「何を確かめたかったのか」 is never truncated away by the
 * three-excerpt cap.
 */
const DECISION_FIELDS = [
	{ label: '設計 / Architecture', field: 'architectureMd' },
	{ label: '制約 / Constraints', field: 'constraintsMd' },
	{ label: '実装 / Implementation', field: 'implementationMd' },
] as const;

function decisionExcerpts(
	project: PortfolioProject,
): ReadonlyArray<{ label: string; text: string }> {
	const excerpts: { label: string; text: string }[] = [];
	for (const decision of DECISION_FIELDS) {
		const text = firstParagraphText(project[decision.field]);
		if (text !== null) {
			excerpts.push({ label: decision.label, text });
			if (excerpts.length >= 3) break;
		}
	}
	if (excerpts.length === 0 && project.summary.trim() !== '') {
		excerpts.push({ label: '概要 / Summary', text: project.summary });
	}
	return excerpts;
}

/**
 * One labelled field of the lead plate (round-28 review, Issue
 * #1266, g01): mono eyebrow over its value, ruled from the field
 * above — the same label → value grammar the decisions block
 * already used, now shared by the 動機 / 使った技術 / 体現する興味
 * fields so 「何を確かめたかったか・何で作ったか・どの興味の現れか」
 * read as one composed answer beside the cover, not as prose
 * continuing at one voice.
 */
function LeadField({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '3',
				borderBlockStartWidth: '1px',
				borderBlockStartStyle: 'solid',
				borderBlockStartColor: 'border.subtle',
				paddingBlockStart: '4',
			})}
		>
			<p className={css({ ...noteMonoSm, margin: '0' })}>{label}</p>
			{children}
		</div>
	);
}

/**
 * The protagonist work (round-23 review, Issue #1266, g01): the
 * narrative-order lead project's cover plate on the left, and on
 * the right the facts a visitor needs to answer 「この人は何を
 * 作る人か」 — what it is, the recorded role, the 制作上の判断
 * excerpts and the technologies it declares. Image left / judgment
 * right keeps the "what was made" and "how it was decided" in one
 * sightline instead of a card among equals.
 *
 * Round-28 review (Issue #1266, g01 — nineteenth round): the plate
 * now carries the mid-page's whole argument in ONE visual field.
 * Beside the cover, in order: the throughlines this work embodies
 * (興味 → 作品, the return edge of the interest chapter's own
 * 興味 → 作品 links), the 動機 excerpt — 「何を確かめたかったのか」,
 * guaranteed its own field instead of competing for one of the
 * three decision-excerpt slots — the declared stack under an
 * explicit 使った技術 label, and only then the engineering
 * decisions. 「興味 → 技術 → 作品」 stops being three chapters the
 * reader re-joins and becomes the plate's own reading order.
 */
function LeadWork({
	project,
	interests,
}: {
	project: PortfolioProject;
	interests: AboutPageData['interests'];
}) {
	const cover = project.media.find((m) => m.isCover) ?? project.media[0] ?? null;
	const decisions = decisionExcerpts(project);
	const question = firstParagraphText(project.motivationMd);
	const throughlines = interests.filter((interest) => interest.works?.includes(project.slug));
	return (
		<article
			className={css({
				display: 'grid',
				gridTemplateColumns: { base: '1fr', lg: 'repeat(12, minmax(0, 1fr))' },
				columnGap: '8',
				rowGap: '6',
				alignItems: 'start',
			})}
		>
			<div className={css({ gridColumn: { base: 'auto', lg: 'span 7' }, minWidth: '0' })}>
				{cover !== null ? (
					<PortfolioMediaFigure media={cover} loading="lazy" frameAspectRatio="16 / 9" />
				) : null}
			</div>
			<div
				className={css({
					gridColumn: { base: 'auto', lg: 'span 5' },
					display: 'flex',
					flexDirection: 'column',
					gap: '4',
					minWidth: '0',
				})}
			>
				<header className={css(rowWrapGap3)}>
					<span aria-hidden="true" className={css(eyebrowMonoXsLoose)}>
						{workType(project)}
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
				<h3 className={cardTitleClassName}>
					<a href={`/portfolio/${project.slug}`} className={cardTitleLinkClassName}>
						{project.title}
					</a>
				</h3>
				{project.role ? (
					<p lang="ja" className={css(noteSansSm)}>
						役割: {project.role}
					</p>
				) : null}
				<p lang="ja" className={css(noteSansSm)}>
					{project.summary}
				</p>
				{throughlines.length > 0 ? (
					<LeadField label="この作品が体現する興味 — THROUGHLINES">
						<Cluster as="ul" gap="2" className={listResetClassName}>
							{throughlines.map((interest) => (
								<li key={interest.title}>
									{/* The return edge of the interest
									    chapter's 興味 → 作品 links: the
									    throughline anchors back to its own
									    section so the two ends of the
									    linkage are one hop apart. */}
									<TextLink href="#about-section-interests">{interest.title}</TextLink>
								</li>
							))}
						</Cluster>
					</LeadField>
				) : null}
				{question !== null ? (
					<LeadField label="動機 / Motivation — 何を確かめたかったか">
						<p
							lang="ja"
							className={css({
								margin: '0',
								fontFamily: 'sans',
								fontSize: 'sm',
								lineHeight: '1.6',
								color: 'text.default',
								textWrap: 'pretty',
							})}
						>
							{question}
						</p>
					</LeadField>
				) : null}
				{project.technologies.length > 0 ? (
					<LeadField label="使った技術 — STACK">
						<WorkTechChips project={project} />
					</LeadField>
				) : null}
				{decisions.length > 0 ? (
					<LeadField label="制作上の判断 — DECISIONS">
						<ul
							className={css({
								margin: '0',
								padding: '0',
								listStyle: 'none',
								display: 'flex',
								flexDirection: 'column',
								gap: '3',
							})}
						>
							{decisions.map((decision) => (
								<li key={decision.label} className={css({ minWidth: '0' })}>
									<p className={css({ ...noteMonoSm, margin: '0', color: 'text.muted' })}>
										{decision.label}
									</p>
									<p
										className={css({
											margin: '0',
											marginBlockStart: '1',
											fontFamily: 'sans',
											fontSize: 'sm',
											lineHeight: '1.6',
											color: 'text.default',
											textWrap: 'pretty',
										})}
									>
										{decision.text}
									</p>
								</li>
							))}
						</ul>
					</LeadField>
				) : null}
			</div>
		</article>
	);
}

/**
 * One supporting work in the dense register (round-23 review,
 * Issue #1266, g01): index, title, type/period/role meta and the
 * declared technologies on one ruled row — readable as a shelf
 * index, one step below the protagonist plate in every dimension.
 */
function RestWorkRow({ project, index }: { project: PortfolioProject; index: number }) {
	const meta = [workType(project), project.periodLabel, project.role].filter(Boolean).join(' · ');
	return (
		<li
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '2',
				paddingBlock: '4',
				borderBlockStartWidth: '1px',
				borderBlockStartStyle: 'solid',
				borderBlockStartColor: 'border.subtle',
			})}
		>
			<div
				className={css({
					display: 'flex',
					alignItems: 'baseline',
					gap: '3',
					flexWrap: 'wrap',
					minWidth: '0',
				})}
			>
				<span aria-hidden="true" className={css(eyebrowMonoXsLoose)}>
					{String(index).padStart(2, '0')}
				</span>
				<h3 className={cardTitleClassName}>
					<a href={`/portfolio/${project.slug}`} className={cardTitleLinkClassName}>
						{project.title}
					</a>
				</h3>
				{meta !== '' ? (
					<span className={css({ ...noteMonoSm, color: 'text.muted' })}>{meta}</span>
				) : null}
			</div>
			<WorkTechChips project={project} />
		</li>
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
				eyebrow={figEyebrow('FIG.05', '05 — Career')}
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
				eyebrow={figEyebrow('FIG.06', '06 — Current')}
				title="現在 / Today"
				description="今、時間を割いていること。半年程度の freshness を想定。"
			/>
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
				eyebrow={figEyebrow('FIG.07', '07 — Future')}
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

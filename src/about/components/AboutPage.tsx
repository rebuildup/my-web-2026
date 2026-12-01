import { Fragment, type ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { PetCompanion, petSafeAreaStyle } from '../../editorial/pet';
import { Container } from '../../editorial/primitives/Container';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/Flow';
import { MaterialSymbol } from '../../editorial/primitives/MaterialSymbol';
import { PageSection } from '../../editorial/primitives/PageSection';
import { SkipLink } from '../../editorial/primitives/SkipLink';
import { TextLink } from '../../editorial/primitives/TextLink';
import { cardTitleClassName, cardTitleLinkClassName } from '../../editorial/primitives/card-title';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/material-symbol-paths';
import {
	bodySansMd,
	eyebrowMonoSm,
	eyebrowMonoXs,
	eyebrowMonoXsLoose,
	noteMonoSm,
	noteSansMd,
	noteSansSm,
	rowGap3,
	rowWrapGap3,
	sizeTitle,
	spaceSection,
} from '../../editorial/primitives/shared-styles';
import { coverGrade } from '../../editorial/spatial/cover-grade';
import type { PortfolioProject } from '../../portfolio/schema';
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
 *   - 03 — Experience    (curated narrative subset of /portfolio)
 *   - 04 — Career        (verified history timeline, Issue #389)
 *   - 05 — Skills        (evidence-linked toolchain, current vs past)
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
 * Issue #1266 round 3 — the ledger reads the work record before
 * the instrument inventory: Experience and Career precede Skills,
 * and numbering follows the new survey sequence.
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
			<AboutHero identity={identity} />
			<main id="about-main">
				<IdentitySection identity={identity} />
				<InterestsSection interests={interests} />
				<ExperienceSection projects={experience} />
				<CareerSection entries={careerHistory} />
				<SkillsSection skills={skills} />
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
/* Section frame — station rail                                               */
/* -------------------------------------------------------------------------- */

/**
 * Proposal B (field-ledger): the section frame is a survey station, not
 * the shared 4/12 + 8/12 rail. The record body takes the wide left
 * column and the spec rail — station code, title, description — is
 * letterpress-set into the narrow right margin on a hairline rule.
 * Reading order stays heading-first on mobile; on desktop the eye
 * lands on the data, with the station stamp beside it.
 */
function AboutSpread({
	id,
	eyebrow,
	title,
	description,
	children,
}: {
	id: string;
	eyebrow?: ReactNode;
	title: string;
	description?: ReactNode;
	children?: ReactNode;
}) {
	return (
		<div
			className={css({
				display: 'grid',
				gridTemplateColumns: { base: '1fr', lg: 'minmax(0, 8fr) minmax(0, 4fr)' },
				columnGap: { base: '0', lg: '10' },
				rowGap: { base: '8', lg: '0' },
			})}
		>
			<header
				className={css({
					gridColumn: { lg: '2' },
					gridRow: { lg: '1' },
					display: 'flex',
					flexDirection: 'column',
					gap: '3',
					borderInlineStartWidth: { lg: '1px' },
					borderInlineStartStyle: 'solid',
					borderInlineStartColor: 'border.default',
					paddingInlineStart: { lg: '6' },
					paddingBlockStart: { lg: '1' },
				})}
			>
				{eyebrow ? (
					<span className={css({ ...eyebrowMonoXs, letterSpacing: '0.18em' })}>{eyebrow}</span>
				) : null}
				<h2
					id={id}
					className={css({
						margin: '0',
						fontFamily: 'heading',
						fontSize: { base: 'xl', lg: '2xl' },
						fontWeight: '700',
						lineHeight: '1.25',
						letterSpacing: '-0.01em',
						color: 'text.default',
					})}
				>
					{title}
				</h2>
				{description ? (
					<p className={css({ ...noteMonoSm, margin: '0', lineHeight: '1.7' })}>{description}</p>
				) : null}
			</header>
			<div className={css({ gridColumn: { lg: '1' }, gridRow: { lg: '1' } })}>{children}</div>
		</div>
	);
}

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
			<AboutSpread
				id="about-section-identity"
				eyebrow="01 — Identity"
				title="人物像 / Identity"
				description="学校・制作・開発の surface が分かれても、一人の人物から自然に生えているように。"
			>
				{/* Proposal B (field-ledger): identity is a survey record —
				    ruled ledger rows with a mono key column, closed by a
				    heavy foot rule like a field sheet. */}
				<dl
					className={css({
						margin: '0',
						display: 'grid',
						gridTemplateColumns: '8rem 1fr',
						borderBlockStartWidth: '2px',
						borderBlockStartStyle: 'solid',
						borderBlockStartColor: 'border.strong',
						borderBlockEndWidth: '2px',
						borderBlockEndStyle: 'solid',
						borderBlockEndColor: 'border.strong',
						fontFamily: 'sans',
						fontSize: 'md',
						color: 'text.default',
					})}
				>
					{rows.map((row) => (
						<Fragment key={row.label}>
							<dt
								className={css({
									...eyebrowMonoXs,
									paddingBlock: '4',
									borderBlockEndWidth: '1px',
									borderBlockEndStyle: 'solid',
									borderBlockEndColor: 'border.subtle',
								})}
							>
								{row.label}
							</dt>
							<dd
								lang="ja"
								className={css({
									margin: '0',
									paddingBlock: '4',
									paddingInlineStart: '6',
									borderBlockEndWidth: '1px',
									borderBlockEndStyle: 'solid',
									borderBlockEndColor: 'border.subtle',
									fontFamily: 'heading',
									fontSize: 'lg',
									fontWeight: '700',
								})}
							>
								{row.value}
							</dd>
						</Fragment>
					))}
				</dl>
			</AboutSpread>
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
		   page turns with the monochrome ladder instead. */
		<PageSection labelledBy="about-section-interests" separator tone="sunken">
			<AboutSpread
				id="about-section-interests"
				eyebrow="02 — Interests"
				title="興味 / Throughlines"
				description="バラバラに見える活動が同じ人物から出てくる理由。プロジェクトを貫く throughline。"
			>
				{/* Proposal B — throughlines as field-survey entries:
				    station-coded rows on a ruled ledger, two columns on
				    wide screens so the sheet reads like an index. */}
				<ol
					className={cx(
						listResetClassName,
						css({
							display: 'grid',
							gridTemplateColumns: { base: '1fr', lg: 'repeat(2, 1fr)' },
							columnGap: '10',
							borderBlockStartWidth: '2px',
							borderBlockStartStyle: 'solid',
							borderBlockStartColor: 'border.strong',
						}),
					)}
				>
					{interests.map((interest, index) => (
						<li
							key={interest.title}
							className={css({
								display: 'flex',
								flexDirection: 'column',
								gap: '2',
								paddingBlock: '5',
								borderBlockEndWidth: '1px',
								borderBlockEndStyle: 'solid',
								borderBlockEndColor: 'border.subtle',
							})}
						>
							<header
								className={css({
									display: 'flex',
									alignItems: 'baseline',
									gap: '3',
								})}
							>
								<span
									aria-hidden="true"
									className={css({
										...eyebrowMonoXsLoose,
										fontFamily: 'mono',
									})}
								>
									TL-{String(index + 1).padStart(2, '0')}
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
				</ol>
			</AboutSpread>
		</PageSection>
	);
}

/* -------------------------------------------------------------------------- */
/* Skills section                                                             */
/* -------------------------------------------------------------------------- */

function SkillsSection({ skills }: { skills: readonly SkillEntry[] }) {
	return (
		<PageSection labelledBy="about-section-skills" separator>
			<AboutSpread
				id="about-section-skills"
				eyebrow="05 — Skills"
				title="技術 / Skills"
				description="制作記録で裏付けられた技術だけを掲載。習熟度の数値化はしません。"
			>
				<SkillsList skills={skills} />
			</AboutSpread>
		</PageSection>
	);
}

/* -------------------------------------------------------------------------- */
/* Experience section                                                         */
/* -------------------------------------------------------------------------- */

function ExperienceSection({ projects }: { projects: readonly PortfolioProject[] }) {
	return (
		<PageSection labelledBy="about-section-experience" separator tone="sunken">
			<AboutSpread
				id="about-section-experience"
				eyebrow="03 — Experience"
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
					/* Proposal B — selected work as field-log entries:
					   each project is a log card carrying its cover
					   still, ruled like a survey photograph record. */
					<div
						className={css({
							display: 'grid',
							gridTemplateColumns: { base: '1fr', sm: 'repeat(2, 1fr)' },
							gap: '5',
						})}
					>
						{projects.map((project) => (
							<ExperienceCard key={project.id} project={project} />
						))}
					</div>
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
			</AboutSpread>
		</PageSection>
	);
}

function ExperienceCard({ project }: { project: PortfolioProject }) {
	const type = project.facets[0]
		? (FACET_LABEL[project.facets[0]] ?? project.facets[0])
		: 'Project';
	const cover = project.media.find((m) => m.isCover) ?? project.media[0] ?? null;
	return (
		<article
			className={css({
				display: 'flex',
				flexDirection: 'column',
				borderWidth: '1px',
				borderStyle: 'solid',
				borderColor: 'border.subtle',
				borderBlockStartWidth: '3px',
				borderBlockStartColor: 'border.strong',
				background: 'bg.canvas',
				overflow: 'hidden',
			})}
		>
			{cover?.url ? (
				<a
					href={`/portfolio/${project.slug}`}
					className={css({ display: 'block', aspectRatio: '16 / 10', overflow: 'hidden' })}
				>
					<img
						src={cover.url}
						alt={cover.alt}
						loading="lazy"
						className={css({
							...coverGrade,
							width: 'full',
							height: 'full',
							objectFit: 'cover',
							display: 'block',
						})}
					/>
				</a>
			) : null}
			<div className={css({ display: 'flex', flexDirection: 'column', gap: '3', padding: '5' })}>
				<header className={css(rowWrapGap3)}>
					<span
						aria-hidden="true"
						className={css({
							...eyebrowMonoXsLoose,
							fontFamily: 'mono',
						})}
					>
						LOG-{type.toUpperCase()}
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
				<p lang="ja" className={css(noteSansMd)}>
					{project.summary}
				</p>
				{project.role ? (
					<p lang="ja" className={css(noteSansSm)}>
						役割: {project.role}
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
			<AboutSpread
				id="about-section-career"
				eyebrow="04 — Career"
				title="経歴 / History"
				description="旧サイトの年表を出典つきで再構成し、確認済みの項目だけを掲載しています。"
			>
				<CareerTimeline entries={entries} />
			</AboutSpread>
		</PageSection>
	);
}

/* -------------------------------------------------------------------------- */
/* Current section                                                            */
/* -------------------------------------------------------------------------- */

function CurrentSection({ items }: { items: readonly string[] }) {
	return (
		<PageSection labelledBy="about-section-current" separator tone="sunken">
			<AboutSpread
				id="about-section-current"
				eyebrow="06 — Current"
				title="現在 / Today"
				description="今、時間を割いていること。半年程度の freshness を想定。"
			>
				{/* Proposal B — "now" as a status board: items are
				    readouts on a sunken instrument panel with a
				    station-marker column. */}
				<div
					className={css({
						background: 'bg.subtle',
						borderWidth: '1px',
						borderStyle: 'solid',
						borderColor: 'border.subtle',
						padding: '6',
					})}
				>
					<Stack as="ul" gap="0" className={listResetClassName}>
						{items.map((item, index) => (
							<li
								key={item}
								className={css({
									display: 'flex',
									gap: '4',
									alignItems: 'baseline',
									paddingBlock: '3',
									borderBlockEndWidth: '1px',
									borderBlockEndStyle: 'solid',
									borderBlockEndColor: 'border.subtle',
								})}
							>
								<span
									aria-hidden="true"
									className={css({
										...eyebrowMonoXsLoose,
										fontFamily: 'mono',
										flexShrink: '0',
										minWidth: '6ch',
										color: 'text.muted',
									})}
								>
									NOW-{String(index + 1).padStart(2, '0')}
								</span>
								<span
									className={css({
										fontFamily: 'sans',
										fontSize: 'md',
										lineHeight: '1.6',
										color: 'text.default',
									})}
								>
									{item}
								</span>
							</li>
						))}
					</Stack>
				</div>
			</AboutSpread>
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
			<AboutSpread
				id="about-section-future"
				eyebrow="07 — Future"
				title="今後 / Active & parked"
				description="active = 今、方向として進めていること。parked = 意図的に保留しているもの。"
			>
				{plans.length > 0 ? <PlanLane entries={plans} /> : null}
				{/* Proposal B — future as two ledger columns: active is
				    the ink-filled register, parked the open ledger. */}
				<div
					className={css({
						display: 'grid',
						gridTemplateColumns: { base: '1fr', md: 'repeat(2, 1fr)' },
						gap: '0',
					})}
				>
					<FutureColumn tone="active" label="Active" items={active} />
					<FutureColumn tone="parked" label="Parked" items={parked} />
				</div>
			</AboutSpread>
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
	const active = tone === 'active';
	return (
		<Stack
			gap="0"
			className={css({
				padding: '6',
				background: active ? 'bg.inverse' : 'bg.canvas',
				borderWidth: '1px',
				borderStyle: 'solid',
				borderColor: 'border.subtle',
				borderInlineEndWidth: active ? '0' : undefined,
			})}
		>
			<header
				className={css({
					paddingBlockEnd: '4',
					borderBlockEndWidth: '2px',
					borderBlockEndStyle: 'solid',
					borderBlockEndColor: active ? 'border.subtle' : 'border.strong',
				})}
			>
				<span
					className={css({
						...eyebrowMonoXs,
						letterSpacing: '0.12em',
						textTransform: 'uppercase',
						fontFamily: 'mono',
						color: active ? 'text.inverse' : 'text.muted',
					})}
				>
					{label}
				</span>
			</header>
			<Stack as="ul" gap="0" className={listResetClassName}>
				{items.map((item) => (
					<li
						key={item}
						className={css({
							display: 'flex',
							gap: '3',
							alignItems: 'baseline',
							paddingBlock: '3',
							borderBlockEndWidth: '1px',
							borderBlockEndStyle: 'solid',
							borderBlockEndColor: 'border.subtle',
						})}
					>
						<span
							aria-hidden="true"
							className={css({
								...eyebrowMonoXsLoose,
								fontFamily: 'mono',
								color: active ? 'text.inverse' : 'text.muted',
							})}
						>
							{active ? '►' : '·'}
						</span>
						<span
							className={css({
								fontFamily: 'sans',
								fontSize: 'md',
								lineHeight: '1.6',
								color: active ? 'text.inverse' : 'text.default',
							})}
						>
							{item}
						</span>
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

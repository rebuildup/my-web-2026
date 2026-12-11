import { css } from '../../../styled-system/css';
import { Badge } from '../../editorial/primitives/controls/Badge.tsx';
import { Disclosure } from '../../editorial/primitives/controls/Disclosure.tsx';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { Grid } from '../../editorial/primitives/layout/Grid.tsx';
import {
	cardTitleClassName,
	cardTitleLinkClassName,
} from '../../editorial/primitives/type/card-title.ts';
import {
	bodySansMd,
	eyebrowMonoXs,
	noteMonoSm,
	noteSansSm,
	noteSansSmBody,
} from '../../editorial/primitives/type/shared-styles.ts';
import { PortfolioMediaFigure } from '../../portfolio/components/lists/Media.tsx';
import type { PortfolioProject } from '../../portfolio/data/schema.ts';
import {
	SKILL_CATEGORY_LABELS,
	SKILL_USAGE_LABELS,
	type SkillCategory,
	type SkillContext,
	type SkillEntry,
	groupSkillsByContext,
} from '../profile/skills.ts';
import { WorkTechChips, workType } from './dossier/work-facts.tsx';

/**
 * SkillsList — the evidence-linked skills view, grouped by the body
 * of work each technology primarily belongs to (Issue #391 data,
 * Issue #1296 presentation).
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
 * Why three densities (Issue #1266 design review)
 * ----------------------------------------------
 * The first pass rendered every context as the same ledger of
 * equal-height rows, so the paper's rhythm never changed when the
 * production domain did. Each domain now gets the instrument that
 * fits it:
 *
 *   - `platform` — ledger rows (round-23 review, Issue #1266,
 *     g01: the flagship body's `SpecimenSheet` plates used to make
 *     the tech inventory a second protagonist of the mid-page;
 *     with the works chapter now led by ONE protagonist work, the
 *     whole register drops to supporting density — the plates
 *     density is retired, the ledger carries every context).
 *   - `tastile` / `creative-tools` — supporting domains — stay
 *     ledger rows: name, category, evidence. Dense reference, not
 *     theatre.
 *   - `past` — finished work — drops to the archive density: a
 *     two-up grid of compact slips with the usage stamp, so the
 *     eye reads it as a closed drawer, not a live toolchain.
 *
 * Round-24 review (Issue #1266, g01 — the persistent failure):
 * uniform ledger rows still owned the mid-page, so the chapter
 * never answered 「この人は何を作る人か」. Each context group now
 * opens on ANCHOR WORKS — the portfolio projects its skills'
 * evidence hrefs name, resolved against the `projects` prop the
 * route already loads — printed as compact plates that keep the
 * cover, the recorded role and the declared technologies in one
 * sightline (the same `workType` / `WorkTechChips` facts the
 * works chapter prints). The exhaustive register then drops
 * behind a native `<details>` disclosure at reference density:
 * the catalogue stays complete and reachable, but it no longer
 * competes with the works for the mid-page's attention.
 *
 * Every skill keeps a continuous `SK.n` catalogue number across the
 * groups, so the chapter reads as one bound register.
 *
 * Composes `Badge`, the Panda style layer and the portfolio media
 * figure (the anchor plates' covers) — no route, no binding. The
 * `portfolio` import direction is the same one `AboutPage` already
 * declares (`about` resolves public project records for display;
 * it owns no portfolio data).
 */

export interface SkillsListProps {
	readonly skills: readonly SkillEntry[];
	/**
	 * The page's curated works subset (round-24, Issue #1266, g01).
	 * Optional so the standalone story keeps working without loader
	 * data; a group whose evidence names no resolvable project simply
	 * renders without an anchor strip — the disclosure still carries
	 * its register.
	 */
	readonly projects?: readonly PortfolioProject[];
}

const CATEGORY_TONES: Readonly<Record<SkillCategory, 'accent' | 'neutral'>> = {
	language: 'accent',
	framework: 'neutral',
	platform: 'neutral',
	sdk: 'neutral',
	tool: 'neutral',
	'design-tool': 'neutral',
};

/**
 * The density a context renders at. `plates` is retired (round-23
 * review, Issue #1266, g01 — the tech inventory is the works
 * chapter's evidence, not a second protagonist): `ledger` for
 * every live context, `archive` for finished work.
 */
type GroupDensity = 'ledger' | 'archive';

const GROUP_DENSITY: Readonly<Record<SkillContext, GroupDensity>> = {
	platform: 'ledger',
	tastile: 'ledger',
	'creative-tools': 'ledger',
	past: 'archive',
};

const groupLabelStyle = css({
	margin: '0',
	display: 'flex',
	alignItems: 'baseline',
	gap: '3',
	fontFamily: 'mono',
	fontSize: 'sm',
	letterSpacing: '0.04em',
	color: 'text.default',
});

const groupCountStyle = css({
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.06em',
	color: 'text.muted',
});

const groupDescriptionStyle = css(noteSansSmBody);

const serialStyle = css({
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.08em',
	color: 'text.muted',
	flexShrink: '0',
});

const itemStyle = css({
	display: 'flex',
	flexDirection: 'column',
	gap: '2',
	// Design-fix round (Issue #1266) — the list is the chapter's
	// supporting density (the works plates moved up to the Identity
	// chapter in round 11), so the rows run tighter: the evidence
	// claim stays, the air between entries does not.
	paddingBlock: '3',
	borderBlockStartWidth: '1px',
	borderBlockStartColor: 'border.subtle',
	borderBlockStartStyle: 'solid',
});

const archiveItemStyle = css({
	display: 'flex',
	flexDirection: 'column',
	gap: '2',
	minWidth: '0',
	padding: '3',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	borderRadius: 'sm',
	backgroundColor: 'bg.subtle',
});

const nameStyle = css({
	margin: '0',
	fontFamily: 'heading',
	fontSize: 'md',
	fontWeight: '700',
	lineHeight: '1.4',
	color: 'text.default',
});

const summaryStyle = css(noteSansSmBody);

const archiveSummaryStyle = css({
	...noteSansSmBody,
	fontSize: 'sm',
});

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

function catalogueNumber(serial: number): string {
	return `SK.${String(serial).padStart(2, '0')}`;
}

function EvidenceLinks({ skill }: { skill: SkillEntry }) {
	if (skill.evidence.length === 0) return null;
	return (
		<Cluster
			as="ul"
			gap="4"
			align="start"
			aria-label={`${skill.name} の根拠`}
			className={evidenceListStyle}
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
	);
}

/**
 * Ledger row — the supporting density. One skill per hairline row:
 * catalogue number, name, category badge, summary, evidence links.
 */
function SkillItem({ skill, serial }: { skill: SkillEntry; serial: number }) {
	return (
		<li className={itemStyle}>
			<Cluster as="header" align="baseline" gap="3">
				<span className={serialStyle}>{catalogueNumber(serial)}</span>
				<h4 className={nameStyle}>{skill.name}</h4>
				<Badge tone={CATEGORY_TONES[skill.category]}>{SKILL_CATEGORY_LABELS[skill.category]}</Badge>
			</Cluster>
			{skill.summary ? <p className={summaryStyle}>{skill.summary}</p> : null}
			<EvidenceLinks skill={skill} />
		</li>
	);
}

/**
 * Archive slip — the past-work density. Compact two-up cards with the
 * usage stamp, so finished work reads as a closed drawer beside the
 * live ledger above it.
 */
function ArchiveSkillItem({ skill, serial }: { skill: SkillEntry; serial: number }) {
	return (
		<li className={archiveItemStyle}>
			<Cluster as="header" align="baseline" gap="2">
				<span className={serialStyle}>{catalogueNumber(serial)}</span>
				<h4 className={nameStyle}>{skill.name}</h4>
				<Badge tone={CATEGORY_TONES[skill.category]}>{SKILL_CATEGORY_LABELS[skill.category]}</Badge>
				<Badge>{SKILL_USAGE_LABELS[skill.usage]}</Badge>
			</Cluster>
			{skill.summary ? <p className={archiveSummaryStyle}>{skill.summary}</p> : null}
			<EvidenceLinks skill={skill} />
		</li>
	);
}

const PORTFOLIO_HREF = /^\/portfolio\/([^/?#]+)/;

/**
 * The works a context group is allowed to open on (round-24 review,
 * Issue #1266, g01): resolved from the group's own evidence hrefs —
 * a skill's `/portfolio/<slug>` evidence names the work that
 * demonstrates the use, so the anchor is never a fabricated pick.
 * Dedupe keeps committed order (first evidence mention wins) and
 * the cap keeps the strip a shelf, not a second catalogue.
 */
function anchorWorks(
	bucket: ReturnType<typeof groupSkillsByContext>[number],
	projects: readonly PortfolioProject[] | undefined,
): readonly PortfolioProject[] {
	if (projects === undefined) return [];
	const seen = new Set<string>();
	const works: PortfolioProject[] = [];
	for (const skill of bucket.skills) {
		for (const evidence of skill.evidence) {
			const slug = PORTFOLIO_HREF.exec(evidence.href)?.[1];
			if (slug === undefined || seen.has(slug)) continue;
			const project = projects.find((candidate) => candidate.slug === slug);
			if (project === undefined) continue;
			seen.add(slug);
			works.push(project);
			if (works.length >= 2) return works;
		}
	}
	return works;
}

/**
 * One anchor plate (round-24 review, Issue #1266, g01): the work's
 * cover beside the facts that answer 「そこで何を担い、どの技術を
 * 使ったか」 — type/period, title, recorded role and the declared
 * technology chips, all at the works chapter's own small scale.
 */
function AnchorWork({ project }: { project: PortfolioProject }) {
	const cover = project.media.find((m) => m.isCover) ?? project.media[0] ?? null;
	return (
		<li
			className={css({
				display: 'flex',
				alignItems: 'flex-start',
				gap: '4',
				minWidth: '0',
				padding: '4',
				borderWidth: '1px',
				borderStyle: 'solid',
				borderColor: 'border.subtle',
				borderRadius: 'sm',
				backgroundColor: 'bg.subtle',
			})}
		>
			{cover !== null ? (
				<div className={css({ flexShrink: '0', width: { base: '7rem', md: '9rem' } })}>
					<PortfolioMediaFigure media={cover} loading="lazy" frameAspectRatio="4 / 3" hideCaption />
				</div>
			) : null}
			<div
				className={css({
					display: 'flex',
					flexDirection: 'column',
					gap: '2',
					minWidth: '0',
					flex: '1',
				})}
			>
				<header
					className={css({ display: 'flex', alignItems: 'baseline', gap: '2', flexWrap: 'wrap' })}
				>
					<span className={css(eyebrowMonoXs)}>{workType(project)}</span>
					{project.periodLabel ? (
						<span className={css({ ...noteMonoSm, color: 'text.muted' })}>
							{project.periodLabel}
						</span>
					) : null}
				</header>
				<h4 className={cardTitleClassName}>
					<a href={`/portfolio/${project.slug}`} className={cardTitleLinkClassName}>
						{project.title}
					</a>
				</h4>
				{project.role ? (
					<p lang="ja" className={css(noteSansSm)}>
						役割: {project.role}
					</p>
				) : null}
				<WorkTechChips project={project} />
			</div>
		</li>
	);
}

function ContextGroup({
	bucket,
	firstSerial,
	projects,
}: {
	bucket: ReturnType<typeof groupSkillsByContext>[number];
	firstSerial: number;
	projects?: readonly PortfolioProject[];
}) {
	const { context, skills } = bucket;
	const density = GROUP_DENSITY[context.id];
	const anchors = anchorWorks(bucket, projects);
	const lastSerial = firstSerial + skills.length - 1;
	return (
		<Stack as="section" gap="3" aria-label={context.label}>
			<Stack gap="1">
				<h3 className={groupLabelStyle}>
					{context.href ? (
						<TextLink
							href={context.href}
							rel={context.href.startsWith('http') ? 'noreferrer' : undefined}
						>
							{context.label}
						</TextLink>
					) : (
						context.label
					)}
					<span className={groupCountStyle}>{skills.length} skills</span>
				</h3>
				{context.description ? (
					<p className={groupDescriptionStyle}>{context.description}</p>
				) : null}
			</Stack>
			{anchors.length > 0 ? (
				<Stack gap="2">
					<p className={css({ ...noteMonoSm, margin: '0', color: 'text.muted' })}>
						この群を裏付ける作品 — WORKS BEHIND THIS STACK
					</p>
					<Grid as="ul" columns={2} gap="4" className={listResetClassName}>
						{anchors.map((project) => (
							<AnchorWork key={project.id} project={project} />
						))}
					</Grid>
				</Stack>
			) : null}
			{/* Round-24 review (Issue #1266, g01): the exhaustive
			    register is reference material — it drops behind a
			    native disclosure so the anchor plates above carry the
			    group's first read. `details`/`summary` keeps it
			    reachable with no JavaScript. */}
			<Disclosure
				summary={
					<span className={css({ fontFamily: 'mono', fontSize: 'sm', letterSpacing: '0.04em' })}>
						{catalogueNumber(firstSerial)}–{catalogueNumber(lastSerial)} · 全 {skills.length}{' '}
						件の技術目録
					</span>
				}
			>
				{density === 'archive' ? (
					<Grid as="ul" columns={2} gap="4" className={listResetClassName}>
						{skills.map((skill, index) => (
							<ArchiveSkillItem key={skill.id} skill={skill} serial={firstSerial + index} />
						))}
					</Grid>
				) : (
					<Stack as="ul" gap="0" className={listResetClassName}>
						{skills.map((skill, index) => (
							<SkillItem key={skill.id} skill={skill} serial={firstSerial + index} />
						))}
					</Stack>
				)}
			</Disclosure>
		</Stack>
	);
}

export function SkillsList({ skills, projects }: SkillsListProps) {
	const groups = groupSkillsByContext(skills);
	if (groups.length === 0) {
		return (
			<Stack as="output" gap="2" className={emptyStyle}>
				<p className={css(bodySansMd)}>根拠となる制作記録が確認できた技術はまだありません。</p>
			</Stack>
		);
	}
	let serial = 0;
	return (
		<Stack gap="6">
			{groups.map((bucket) => {
				const firstSerial = serial + 1;
				serial += bucket.skills.length;
				return (
					<ContextGroup
						key={bucket.context.id}
						bucket={bucket}
						firstSerial={firstSerial}
						projects={projects}
					/>
				);
			})}
		</Stack>
	);
}

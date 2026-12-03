import { css } from '../../../styled-system/css';
import { SpecimenSheet } from '../../editorial/field-notes';
import { Badge } from '../../editorial/primitives/Badge';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/Flow';
import { Grid } from '../../editorial/primitives/Grid';
import { TextLink } from '../../editorial/primitives/TextLink';
import { bodySansMd, gridMin, noteSansSmBody } from '../../editorial/primitives/shared-styles';
import {
	SKILL_CATEGORY_LABELS,
	SKILL_USAGE_LABELS,
	type SkillCategory,
	type SkillContext,
	type SkillEntry,
	groupSkillsByContext,
} from '../skills';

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
 *   - `platform` — the flagship body of work — mounts each skill as
 *     a `SpecimenSheet` plate (`SK.n` stamp, tape, hand tilt, the
 *     first plate carrying the measurement ruler). The claim "this
 *     technology carries the platform" reads as a mounted exhibit.
 *   - `tastile` / `creative-tools` — supporting domains — stay
 *     ledger rows: name, category, evidence. Dense reference, not
 *     theatre.
 *   - `past` — finished work — drops to the archive density: a
 *     two-up grid of compact slips with the usage stamp, so the
 *     eye reads it as a closed drawer, not a live toolchain.
 *
 * Every skill keeps a continuous `SK.n` catalogue number across the
 * groups, so the chapter reads as one bound register.
 *
 * Composes `Badge` and the Panda style layer only — no route, no
 * binding, no peer obligation — so the Storybook story stands alone.
 */

export interface SkillsListProps {
	readonly skills: readonly SkillEntry[];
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
 * The density a context renders at. `plates` for the flagship
 * domain, `ledger` for supporting current work, `archive` for
 * finished work.
 */
type GroupDensity = 'plates' | 'ledger' | 'archive';

const GROUP_DENSITY: Readonly<Record<SkillContext, GroupDensity>> = {
	platform: 'plates',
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

const plateBodyStyle = css({
	display: 'flex',
	flexDirection: 'column',
	gap: '2',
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
 * Specimen plate — the flagship density. The platform group's skills
 * mount as field-notes plates: `SK.n` stamp in the header, tape on
 * the corner, alternating hand tilt, and the measurement ruler on the
 * first plate so the register opens like a survey sheet.
 */
function SkillPlate({
	skill,
	serial,
	first,
}: {
	skill: SkillEntry;
	serial: number;
	first: boolean;
}) {
	return (
		<SpecimenSheet
			as="article"
			eyebrow={`SKILL ${String(serial).padStart(2, '0')}`}
			title={skill.name}
			titleLevel="h4"
			meta={`${SKILL_CATEGORY_LABELS[skill.category]} · ${SKILL_USAGE_LABELS[skill.usage]}`}
			fig={catalogueNumber(serial)}
			rotate={serial % 2 === 0 ? 0.35 : -0.4}
			scale={first}
		>
			<div className={plateBodyStyle}>
				{skill.summary ? <p className={summaryStyle}>{skill.summary}</p> : null}
				<EvidenceLinks skill={skill} />
			</div>
		</SpecimenSheet>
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

function ContextGroup({
	bucket,
	firstSerial,
}: {
	bucket: ReturnType<typeof groupSkillsByContext>[number];
	firstSerial: number;
}) {
	const { context, skills } = bucket;
	const density = GROUP_DENSITY[context.id];
	return (
		<Stack as="section" gap="2" aria-label={context.label}>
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
			{density === 'plates' ? (
				<Grid as="ul" columns={2} gap="6" className={listResetClassName}>
					{skills.map((skill, index) => (
						<li key={skill.id} className={css(gridMin)}>
							<SkillPlate
								skill={skill}
								serial={firstSerial + index}
								first={firstSerial + index === 1}
							/>
						</li>
					))}
				</Grid>
			) : density === 'archive' ? (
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
		</Stack>
	);
}

export function SkillsList({ skills }: SkillsListProps) {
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
				return <ContextGroup key={bucket.context.id} bucket={bucket} firstSerial={firstSerial} />;
			})}
		</Stack>
	);
}

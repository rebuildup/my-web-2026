import { css } from '../../../styled-system/css';
import { Badge } from '../../editorial/primitives/Badge';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/Flow';
import { TextLink } from '../../editorial/primitives/TextLink';
import { bodySansMd, noteMonoSm, noteSansSmBody } from '../../editorial/primitives/shared-styles';
import { DidacticLabel } from '../../editorial/venue/floor-plan';
import {
	SKILL_CATEGORY_LABELS,
	type SkillCategory,
	type SkillEntry,
	groupSkillsByContext,
} from '../skills';

/**
 * SkillsList — the evidence-linked skills view, grouped by the body
 * of work each technology primarily belongs to (Issue #391 data,
 * Issue #1296 presentation; rebuilt for Issue #1266 round 3,
 * Proposal C).
 *
 * Proposal C (the-venue): the collection is the building's STUDY
 * COLLECTION — each context a wing of the collection with a room
 * plaque, each skill an accessioned piece carrying a didactic
 * label: accession number, category plaque, and the evidence row
 * as the work's provenance record.
 *
 * Presentation only: it renders whatever `skills` it is given. The
 * data contract lives in `src/about/skills.ts` — every entry already
 * carries its evidence links, the current/past split, its primary
 * `context`, and (by construction) no proficiency claim.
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

const plaque = css({
	display: 'flex',
	alignItems: 'baseline',
	justifyContent: 'space-between',
	gap: '4',
	padding: '4',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.strong',
	background: 'bg.subtle',
});

const groupLabelStyle = css({
	margin: '0',
	fontFamily: 'heading',
	fontSize: 'lg',
	fontWeight: '700',
	lineHeight: '1.3',
	color: 'text.default',
});

const roomNoStyle = css({
	...noteMonoSm,
	letterSpacing: '0.16em',
	color: 'text.muted',
});

const groupDescriptionStyle = css({
	...noteSansSmBody,
	margin: '2 0 0',
	maxWidth: '70ch',
});

const itemStyle = css({
	display: 'grid',
	gridTemplateColumns: { base: '1fr', sm: '9rem 1fr' },
	gap: { base: '3', sm: '6' },
	paddingBlock: '6',
	borderBlockStartWidth: '1px',
	borderBlockStartColor: 'border.subtle',
	borderBlockStartStyle: 'solid',
});

const accessionStyle = css({
	...noteMonoSm,
	display: 'block',
	color: 'text.muted',
	letterSpacing: '0.14em',
});

const nameStyle = css({
	margin: '0',
	fontFamily: 'heading',
	fontSize: 'md',
	fontWeight: '700',
	lineHeight: '1.35',
	color: 'text.default',
});

const summaryStyle = css({
	...noteSansSmBody,
	margin: '2 0 0',
	maxWidth: '70ch',
});

const evidenceListStyle = css({
	listStyle: 'none',
	margin: '3 0 0',
	padding: '0',
	fontFamily: 'sans',
	fontSize: 'sm',
});

const emptyStyle = css({
	paddingBlock: '8',
	color: 'text.muted',
});

function SkillItem({
	skill,
	accession,
}: {
	skill: SkillEntry;
	accession: string;
}) {
	return (
		<li className={itemStyle}>
			<span className={accessionStyle}>{accession}</span>
			<div>
				<Cluster as="header" align="baseline" gap="3">
					<h4 className={nameStyle}>{skill.name}</h4>
					<Badge tone={CATEGORY_TONES[skill.category]}>
						{SKILL_CATEGORY_LABELS[skill.category]}
					</Badge>
				</Cluster>
				{skill.summary ? <p className={summaryStyle}>{skill.summary}</p> : null}
				<DidacticLabel
					title={skill.name}
					meta={SKILL_CATEGORY_LABELS[skill.category]}
					index={accession}
				/>
				{skill.evidence.length > 0 ? (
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
				) : null}
			</div>
		</li>
	);
}

function ContextGroup({
	bucket,
	groupIndex,
}: {
	bucket: ReturnType<typeof groupSkillsByContext>[number];
	groupIndex: number;
}) {
	const { context, skills } = bucket;
	const roomNo = `C.${String(groupIndex + 1).padStart(2, '0')}`;
	return (
		<Stack as="section" gap="0" aria-label={context.label}>
			<div className={plaque}>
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
				</h3>
				<span className={roomNoStyle}>{roomNo} / STUDY COLLECTION</span>
			</div>
			{context.description ? <p className={groupDescriptionStyle}>{context.description}</p> : null}
			<Stack as="ul" gap="0" className={listResetClassName}>
				{skills.map((skill, index) => (
					<SkillItem
						key={skill.id}
						skill={skill}
						accession={`${roomNo}-${String(index + 1).padStart(2, '0')}`}
					/>
				))}
			</Stack>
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
	return (
		<Stack gap="10">
			{groups.map((bucket, groupIndex) => (
				<ContextGroup key={bucket.context.id} bucket={bucket} groupIndex={groupIndex} />
			))}
		</Stack>
	);
}

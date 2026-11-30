import { css } from '../../../styled-system/css';
import { Badge } from '../../editorial/primitives/Badge';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/Flow';
import { TextLink } from '../../editorial/primitives/TextLink';
import { bodySansMd, noteMonoSm, noteSansSmBody } from '../../editorial/primitives/shared-styles';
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
 * Proposal B).
 *
 * Proposal B (field-ledger): the collection is an INSTRUMENT LEDGER —
 * each context a survey station header with a mono readout count,
 * each skill a spec row on the sheet grid: name in the key column,
 * category flag squared, evidence set as the row's source log.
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

const groupLabelStyle = css({
	margin: '0',
	display: 'flex',
	alignItems: 'baseline',
	gap: '3',
	fontFamily: 'heading',
	fontSize: { base: 'xl', sm: '2xl' },
	fontWeight: '800',
	lineHeight: '1.15',
	letterSpacing: '-0.02em',
	color: 'text.default',
});

const groupReadout = css({
	...noteMonoSm,
	margin: '0',
	marginInlineStart: 'auto',
	fontVariantNumeric: 'tabular-nums',
	color: 'text.muted',
});

const groupDescriptionStyle = css({
	...noteSansSmBody,
	margin: '1 0 0',
	maxWidth: '70ch',
});

const groupRule = css({
	marginBlockStart: '4',
	paddingBlockEnd: '3',
	borderBlockEndWidth: '1px',
	borderBlockEndStyle: 'solid',
	borderBlockEndColor: 'border.subtle',
});

const itemStyle = css({
	display: 'grid',
	gridTemplateColumns: { base: '1fr', sm: '11rem 1fr' },
	gap: { base: '2', sm: '6' },
	paddingBlock: '4',
	borderBlockStartWidth: '1px',
	borderBlockStartColor: 'border.subtle',
	borderBlockStartStyle: 'solid',
});

const nameStyle = css({
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'md',
	fontWeight: '700',
	lineHeight: '1.4',
	color: 'text.default',
	letterSpacing: '0.01em',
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

function SkillItem({ skill }: { skill: SkillEntry }) {
	return (
		<li className={itemStyle}>
			<h4 className={nameStyle}>{skill.name}</h4>
			<div>
				<Cluster as="header" align="baseline" gap="3">
					<Badge tone={CATEGORY_TONES[skill.category]}>
						{SKILL_CATEGORY_LABELS[skill.category]}
					</Badge>
				</Cluster>
				{skill.summary ? <p className={summaryStyle}>{skill.summary}</p> : null}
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
	return (
		<Stack as="section" gap="0" aria-label={context.label}>
			<Stack gap="1" className={groupRule}>
				<h3 className={groupLabelStyle}>
					<span className={css({ color: 'text.muted' })}>
						STN.{String(groupIndex + 1).padStart(2, '0')}
					</span>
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
					<span className={groupReadout}>{skills.length} ENTRIES</span>
				</h3>
				{context.description ? (
					<p className={groupDescriptionStyle}>{context.description}</p>
				) : null}
			</Stack>
			<Stack as="ul" gap="0" className={listResetClassName}>
				{skills.map((skill) => (
					<SkillItem key={skill.id} skill={skill} />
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

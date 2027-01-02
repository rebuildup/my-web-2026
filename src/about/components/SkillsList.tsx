import { css, cx } from '../../../styled-system/css';

import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { Grid } from '../../editorial/primitives/layout/Grid.tsx';
import { bodySansMd, noteSansSmBody } from '../../editorial/primitives/type/shared-styles.ts';
import { type SkillEntry, groupSkillsByContext } from '../profile/skills.ts';
import type { AboutSkill } from '../profile/types.ts';

/** Group technologies with the work where they were used. */
export type SkillsListProps =
	| { readonly compact: true; readonly skills: readonly AboutSkill[] }
	| {
			readonly compact?: false;
			readonly skills: readonly SkillEntry[];
			readonly layout?: 'stack' | 'grid';
	  };

// Reuse the reviewed skill marks. A missing icon must not imply another technology.
const icons: Readonly<Record<string, string>> = {
	typescript: 'typescript',
	react: 'react-light',
	'cloudflare-workers': 'cloudflare-light',
	vite: 'vite-light',
	nextjs: 'nextjs-light',
	csharp: 'csharp',
	'c-plus-plus': 'cpp',
	'after-effects-sdk': 'aftereffects',
	rust: 'rust',
	unity: 'unity-light',
};

const groupLabelStyle = css({
	margin: '0',
	display: 'flex',
	alignItems: 'baseline',
	gap: '3',
	fontFamily: 'heading',
	fontSize: 'lg',
	fontWeight: '700',
	color: 'text.default',
});

const groupDescriptionStyle = css(noteSansSmBody);

const itemStyle = css({
	display: 'flex',
	flexWrap: 'wrap',
	alignItems: 'center',
	columnGap: '3',
	rowGap: '1',
	justifyContent: 'space-between',
	paddingBlock: '3',
	borderBlockStartWidth: '1px',
	borderBlockStartColor: 'border.subtle',
	borderBlockStartStyle: 'solid',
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

function SkillIcon({ id }: { id: string }) {
	const icon = icons[id];
	return icon ? (
		<img
			alt=""
			aria-hidden="true"
			loading="lazy"
			width={24}
			height={24}
			src={`/github-profile/skills/${icon}.svg`}
		/>
	) : null;
}

function SkillItem({ skill }: { skill: SkillEntry }) {
	return (
		<li className={itemStyle}>
			<Cluster align="center" gap="2">
				<SkillIcon id={skill.id} />
				<h4 className={nameStyle}>{skill.name}</h4>
			</Cluster>
			{skill.summary ? <p className={summaryStyle}>{skill.summary}</p> : null}
			{skill.evidence.length > 0 ? (
				<Cluster
					as="ul"
					gap="2"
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
		</li>
	);
}

function ContextGroup({ bucket }: { bucket: ReturnType<typeof groupSkillsByContext>[number] }) {
	const { context, skills } = bucket;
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

export function SkillsList(props: SkillsListProps) {
	if (props.compact) {
		return (
			<ul
				className={cx(
					listResetClassName,
					css({
						display: 'grid',
						gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 9rem), 1fr))',
						gap: '3',
					}),
				)}
			>
				{props.skills.map((skill) => (
					<li key={skill.id} className={css({ minWidth: '0', overflowWrap: 'anywhere' })}>
						<span className={nameStyle}>{skill.name}</span>
					</li>
				))}
			</ul>
		);
	}
	const { skills, layout = 'stack' } = props;
	const groups = groupSkillsByContext(skills);
	if (groups.length === 0) {
		return (
			<Stack as="output" gap="2" className={emptyStyle}>
				<p className={css(bodySansMd)}>根拠となる制作記録が確認できた技術はまだありません。</p>
			</Stack>
		);
	}
	if (layout === 'grid') {
		return (
			<Grid columns={2} columnGap="6" rowGap="10">
				{groups.map((bucket) => (
					<ContextGroup key={bucket.context.id} bucket={bucket} />
				))}
			</Grid>
		);
	}
	return (
		<Stack gap="10">
			{groups.map((bucket) => (
				<ContextGroup key={bucket.context.id} bucket={bucket} />
			))}
		</Stack>
	);
}

import { css, cx } from '../../../../styled-system/css';
import { Cluster, listResetClassName } from '../../../editorial/primitives/layout/Flow.tsx';
import type { PortfolioProject } from '../../../portfolio/data/schema.ts';

/**
 * Work facts shared by the `/about` works surfaces (Issue #1266
 * round-24): the facet label, the type word and the declared
 * technology chips. `AboutPage`'s works chapter and `SkillsList`'s
 * per-context anchor plates print the SAME facts at the same small
 * scale, so 「この作品で何を担い、どの技術を使ったか」 reads
 * identically wherever a work is named.
 */

const FACET_LABEL: Readonly<Record<string, string>> = {
	develop: 'Develop',
	video: 'Video',
	design: 'Design',
	other: 'Other',
};

/** The facet label shared by the lead plate and the register rows. */
export function workType(project: PortfolioProject): string {
	return project.facets[0] ? (FACET_LABEL[project.facets[0]] ?? project.facets[0]) : 'Project';
}

/**
 * The technologies a work declares, as quiet mono chips — shared by
 * the lead plate, the register rows and the skills anchor plates so
 * 「使った技術」 always sits beside its work, at the same small
 * scale.
 */
export function WorkTechChips({ project }: { project: PortfolioProject }) {
	if (project.technologies.length === 0) return null;
	return (
		<Cluster
			as="ul"
			gap="2"
			aria-label={`${project.title} の技術`}
			className={cx(listResetClassName)}
		>
			{project.technologies.map((tech) => (
				<li
					key={tech}
					className={css({
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.04em',
						color: 'text.muted',
						borderWidth: '1px',
						borderStyle: 'solid',
						borderColor: 'border.subtle',
						borderRadius: '2px',
						paddingInline: '2',
						paddingBlock: '1',
					})}
				>
					{tech}
				</li>
			))}
		</Cluster>
	);
}

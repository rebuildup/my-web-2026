import { css, cx } from '../../../../styled-system/css';
import { Badge } from '../../../editorial/primitives/controls/Badge.tsx';
import { StateMark } from '../../../editorial/primitives/feedback/StateMark.tsx';
import { TextLink } from '../../../editorial/primitives/feedback/TextLink.tsx';
import { Cluster, Stack, listResetClassName } from '../../../editorial/primitives/layout/Flow.tsx';
import {
	cardTitleClassName,
	cardTitleLinkClassName,
} from '../../../editorial/primitives/type/card-title.ts';
import {
	eyebrowMonoXs,
	focusRingMediaFocus,
	noteSansMd,
	rowWrapGap3,
	tagMonoXsCaps,
	vStackGap2,
} from '../../../editorial/primitives/type/shared-styles.ts';
import type { PortfolioProject } from '../../data/schema.ts';
import { FACET_LABEL, LINK_LABEL } from '../../data/vocabulary.ts';
import { hasPeriodLabel, hasRecordedRole, projectCover } from '../../views.ts';
import { MediaPlaceholder } from '../MediaPlaceholder.tsx';
import { PortfolioMediaFigure } from '../lists/Media.tsx';

/**
 * DevelopView — the `?view=develop` exhibition mode (Issue #1048).
 *
 * The successor of my-web-2025's `DevelopGalleryClient`: one row per
 * project, media on one side and the editorial record on the other,
 * alternating sides down the list on `lg` and stacking media-first on
 * smaller screens.
 *
 * What changed from the predecessor, deliberately:
 *
 *   - rows link to `/portfolio/<slug>` detail pages instead of
 *     opening a modal — the 2026 detail surface already owns the
 *     full record (Markdown sections, video facade, links), so a
 *     second in-page detail would duplicate it;
 *   - technologies render as the stored strings (no invented
 *     fallback tag), facet pills and the role/period guards match
 *     `ProjectCard` exactly (`hasRecordedRole` / `hasPeriodLabel` in
 *     `views.ts` are the same rules, centralised);
 *   - a project with no cover renders `MediaPlaceholder` — an honest
 *     labelled frame — rather than a fabricated thumbnail, and a
 *     project with no links simply omits the links row.
 *
 * The frame ratio is the same `16 / 9` the `all` view's card uses, so
 * a cover reserves the same box in every mode.
 */
export interface DevelopViewProps {
	projects: readonly PortfolioProject[];
}

const ROW_FRAME_RATIO = '16 / 9';

export function DevelopView({ projects }: DevelopViewProps) {
	return (
		<Stack as="ol" gap={{ base: '10', lg: '16' }} className={listResetClassName}>
			{projects.map((project, index) => (
				<DevelopRow key={project.id} project={project} index={index} />
			))}
		</Stack>
	);
}

function DevelopRow({ project, index }: { project: PortfolioProject; index: number }) {
	const cover = projectCover(project);
	const detailHref = `/portfolio/${project.slug}`;
	const firstFacet = project.facets[0];
	const category =
		firstFacet === 'develop'
			? 'code'
			: firstFacet === 'video'
				? 'tool'
				: firstFacet === 'design'
					? 'design'
					: firstFacet === 'other'
						? 'writing'
						: null;
	// Odd rows put the media on the right at `lg`, mirroring the
	// predecessor's alternating layout. Mobile always stacks
	// media-first (base order 0 for both columns; the `lg` order is
	// the only one that flips).
	const mediaOnRight = index % 2 === 1;
	const hasRole = hasRecordedRole(project);
	const hasPeriod = hasPeriodLabel(project);
	const hasTechnologies = project.technologies.length > 0;
	const hasLinks = project.links.length > 0;

	return (
		<li>
			<article
				className={css({
					display: 'flex',
					flexDirection: 'column',
					gap: '6',
					lg: { flexDirection: 'row', alignItems: 'center', gap: '8' },
				})}
			>
				<div
					className={css({
						minWidth: '0',
						width: { lg: '50%' },
						flexShrink: 0,
						order: { lg: mediaOnRight ? 2 : 1 },
					})}
				>
					{cover ? (
						<a
							href={detailHref}
							aria-label={project.title}
							className={css({
								display: 'block',
								textDecoration: 'none',
								...focusRingMediaFocus,
							})}
						>
							<PortfolioMediaFigure
								media={cover}
								loading="lazy"
								frameAspectRatio={ROW_FRAME_RATIO}
							/>
						</a>
					) : (
						<MediaPlaceholder ratio={ROW_FRAME_RATIO} />
					)}
				</div>
				<div
					className={css({
						display: 'flex',
						flexDirection: 'column',
						gap: '4',
						minWidth: '0',
						width: { lg: '50%' },
						order: { lg: mediaOnRight ? 1 : 2 },
					})}
				>
					<header className={css(vStackGap2)}>
						<div className={css(rowWrapGap3)}>
							<span
								className={css({
									display: 'inline-flex',
									alignItems: 'center',
									gap: '1',
									fontFamily: 'mono',
									fontSize: 'xs',
									letterSpacing: '0.06em',
									textTransform: 'uppercase',
									color: 'text.muted',
								})}
							>
								{category ? <StateMark kind={category} size="sm" /> : null}
								{firstFacet ? FACET_LABEL[firstFacet] : 'Project'}
							</span>
							{project.pinned ? <Badge tone="accent">Pinned</Badge> : null}
						</div>
						<h3
							// Issue #1618 — this is the shared card-title
							// responsibility, so the row rides the shared
							// `cardTitleClassName` (Home work-name face,
							// md / 600) instead of a `sizeTitle`
							// re-declaration; `textWrap: balance` matches
							// the works-wall titles.
							className={cx(cardTitleClassName, css({ textWrap: 'balance' }))}
						>
							<a href={detailHref} className={cardTitleLinkClassName}>
								{project.title}
							</a>
						</h3>
					</header>
					<p className={css(noteSansMd)}>{project.summary}</p>
					{hasRole || hasPeriod ? (
						/* Issue #1523 — the meta rows are a wrapping flex
						    row of label→value pairs, not a bespoke
						    `gridTemplateColumns` track list (C-4:
						    label–value rows are structure without a grid;
						    layout-system.md §4.4). */
						<dl
							className={css({
								margin: '0',
								display: 'flex',
								flexWrap: 'wrap',
								alignItems: 'baseline',
								columnGap: '6',
								rowGap: '1',
								fontFamily: 'sans',
								fontSize: 'sm',
								color: 'text.muted',
							})}
						>
							{hasRole ? (
								<>
									<dt className={css(tagMonoXsCaps)}>Role</dt>
									<dd className={css({ margin: '0' })}>{project.role}</dd>
								</>
							) : null}
							{hasPeriod ? (
								<>
									<dt className={css(tagMonoXsCaps)}>Period</dt>
									<dd className={css({ margin: '0' })}>{project.periodLabel}</dd>
								</>
							) : null}
						</dl>
					) : null}
					{hasTechnologies ? (
						/* Issue #1523 — a technology chip is a Badge (the DS
						    tag vocabulary), not a hand-framed `<li>`: the
						    list semantics stay on the `<ul>`/`<li>` pair and
						    the pill surface moves into the C-6 primitive, so
						    the list row draws no box of its own (C-5). */
						<Cluster as="ul" gap="2" className={listResetClassName}>
							{project.technologies.map((technology) => (
								<li key={technology}>
									<Badge>{technology}</Badge>
								</li>
							))}
						</Cluster>
					) : null}
					{hasLinks ? (
						<Cluster as="ul" gap="4" className={listResetClassName}>
							{project.links.map((link) => (
								<li key={link.id}>
									{/* Issue #1523 — the link affordance is
									    `TextLink` (DS-2 C-6); the ink, underline,
									    hover and focus ring are the primitive's. */}
									<TextLink
										href={link.url}
										target="_blank"
										rel="noopener noreferrer"
										className={css({
											display: 'inline-flex',
											gap: '2',
											alignItems: 'baseline',
											minWidth: '0',
											overflowWrap: 'anywhere',
											fontWeight: '600',
										})}
									>
										<span className={css(eyebrowMonoXs)}>{LINK_LABEL[link.kind]}</span>
										<span>{link.label ?? link.url}</span>
									</TextLink>
								</li>
							))}
						</Cluster>
					) : null}
				</div>
			</article>
		</li>
	);
}

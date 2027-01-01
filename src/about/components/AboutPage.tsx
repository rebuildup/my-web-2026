import type { ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { SkipLink } from '../../editorial/primitives/blocks/SkipLink.tsx';
import { PageSection } from '../../editorial/primitives/blocks/scaffold/PageSection.tsx';
import { SectionHeading } from '../../editorial/primitives/blocks/scaffold/SectionHeading.tsx';
import { ControlLink } from '../../editorial/primitives/controls/ControlLink.tsx';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { Grid } from '../../editorial/primitives/layout/Grid.tsx';
import { cardTitleClassName } from '../../editorial/primitives/type/card-title.ts';
import {
	bodySansMd,
	noteSansSm,
	sizeTitle,
} from '../../editorial/primitives/type/shared-styles.ts';
import { PortfolioMediaFigure } from '../../portfolio/components/lists/Media.tsx';
import type { PortfolioMedia, PortfolioProject } from '../../portfolio/data/schema.ts';
import { ABOUT_LINKS } from '../profile/links.ts';
import type { AboutPageData } from '../profile/types.ts';
import { SkillsList } from './SkillsList.tsx';

export interface AboutPageProps {
	readonly data: AboutPageData;
	readonly portrait?: ReactNode;
}

const body = css(bodySansMd, { margin: '0', overflowWrap: 'anywhere' });
const note = css(noteSansSm, { margin: '0', overflowWrap: 'anywhere' });

export function AboutPage({ data, portrait }: AboutPageProps) {
	const { identity, experience, experienceUnavailable, skills } = data;
	const booth = ABOUT_LINKS.find((link) => link.id === 'booth');
	const leadIndex = identity.lead.indexOf('開発・配布');
	const works = experience.flatMap((project) => {
		const media =
			project.media.find((item) => item.isCover && item.url) ??
			project.media.find((item) => item.url);
		return media ? [{ project, media }] : [];
	});
	return (
		<>
			<SkipLink href="#about-main" />
			<main id="about-main" tabIndex={-1}>
				<PageSection
					id="about-section-identity"
					labelledBy="about-hero-title"
					rhythm="hero"
					data-section="profile"
				>
					<Stack gap="4">
						<div className={css({ display: 'flex', gap: '4', alignItems: 'center' })}>
							{portrait ? (
								<span
									className={css({
										display: 'flex',
										flexShrink: '0',
										'& svg': { width: { base: '14', md: '20' }, height: 'auto' },
									})}
								>
									{portrait}
								</span>
							) : null}
							<Stack gap="1">
								<h1
									id="about-hero-title"
									className={css(sizeTitle, {
										margin: '0',
										fontWeight: '700',
										lineHeight: '1.4',
										textWrap: 'balance',
										overflowWrap: 'anywhere',
									})}
								>
									{identity.name}
								</h1>
								<p className={body}>{identity.role}</p>
							</Stack>
						</div>
						<p className={body}>
							{booth && leadIndex >= 0 ? (
								<>
									{identity.lead.slice(0, leadIndex)}
									<TextLink href={booth.url} target="_blank" rel="noopener noreferrer">
										開発・配布
									</TextLink>
									{identity.lead.slice(leadIndex + '開発・配布'.length)}
								</>
							) : (
								identity.lead
							)}
						</p>
					</Stack>
				</PageSection>
				<PageSection id="about-works" labelledBy="about-section-experience" data-section="works">
					<div id="about-section-works">
						<SectionHeading id="about-section-experience" title="つくったもの" />
					</div>
					<Stack gap="3">
						{experienceUnavailable || works.length < experience.length ? (
							<output className={body}>
								{works.length
									? '一部の作品を読み込めませんでした。'
									: '作品を読み込めませんでした。'}{' '}
								{/* A same-document fragment does not retry the failed lookup.
								    Keep a native document request even before hydration. */}
								<TextLink href="/about" target="_self">
									読み直す
								</TextLink>
							</output>
						) : !works.length ? (
							<output className={body}>ここで紹介できる作品はまだありません。</output>
						) : null}
						{works.length > 0 ? (
							<Grid as="ul" columns={2} gap="3" className={listResetClassName}>
								{works.map(({ project, media }) => (
									<li key={project.id} className={css({ minWidth: '0' })}>
										<WorkCard project={project} media={media} />
									</li>
								))}
							</Grid>
						) : null}
						<ControlLink href="/portfolio" variant="text">
							すべての作品を見る
						</ControlLink>
					</Stack>
				</PageSection>
				<PageSection id="about-skills" labelledBy="about-section-skills" data-section="skills">
					<SectionHeading id="about-section-skills" title="使った技術" />
					<SkillsList skills={skills} compact />
				</PageSection>
				<PageSection id="about-footer-heading" labelledBy="about-contact">
					<nav id="about-contact" aria-label="連絡先">
						<Cluster gap="3">
							<ControlLink href="/contact" variant="text">
								お問い合わせ
							</ControlLink>
							<ControlLink href="/links" variant="text">
								リンク集
							</ControlLink>
						</Cluster>
					</nav>
				</PageSection>
			</main>
		</>
	);
}

const roles: Readonly<Record<string, string>> = {
	Development: '開発',
	'Plugin developer': 'プラグイン開発',
	'Tool developer': 'ツール開発',
	'Video production': '映像制作',
};

function WorkCard({ project, media }: { project: PortfolioProject; media: PortfolioMedia }) {
	const role = project.role ? (roles[project.role] ?? project.role) : null;
	return (
		<article>
			<ControlLink
				href={`/portfolio/${project.slug}`}
				className={css({
					display: 'flex',
					flexDirection: 'column',
					gap: '2',
					color: 'text.default',
					textDecoration: 'none',
					_focusVisible: {
						outlineWidth: '2px',
						outlineStyle: 'solid',
						outlineColor: 'border.focus',
						outlineOffset: '2px',
					},
				})}
			>
				<PortfolioMediaFigure media={media} withCaption={false} frameAspectRatio="16 / 9" />
				<h3
					className={cx(
						cardTitleClassName,
						css({
							margin: '0',
							textDecoration: 'underline',
							textUnderlineOffset: '0.2em',
							overflowWrap: 'anywhere',
						}),
					)}
				>
					{project.title}
				</h3>
				{role ? <span className={note}>{role}</span> : null}
			</ControlLink>
		</article>
	);
}

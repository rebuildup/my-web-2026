import type { ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { PetCompanion } from '../../editorial/mascot';
import { SkipLink } from '../../editorial/primitives/blocks/SkipLink.tsx';
import { PageSection } from '../../editorial/primitives/blocks/scaffold/PageSection.tsx';
import { SectionHeading } from '../../editorial/primitives/blocks/scaffold/SectionHeading.tsx';
import { ControlLink } from '../../editorial/primitives/controls/ControlLink.tsx';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Container } from '../../editorial/primitives/layout/Container.tsx';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { Grid } from '../../editorial/primitives/layout/Grid.tsx';
import { cardTitleClassName } from '../../editorial/primitives/type/card-title.ts';
import {
	bodySansMd,
	noteSansSm,
	sizeTitle,
} from '../../editorial/primitives/type/shared-styles.ts';
import { PortfolioMediaFigure } from '../../portfolio/components/lists/Media.tsx';
import { workIntroduction } from '../../portfolio/data/exhibit.ts';
import type { PortfolioProject } from '../../portfolio/data/schema.ts';
import type { CareerEntry } from '../profile/career.ts';
import type { AboutPageData } from '../profile/types.ts';
import { AboutSectionSpy } from './AboutSectionSpy.tsx';
import { CareerTimeline } from './CareerTimeline.tsx';
import { SkillsList } from './SkillsList.tsx';

export interface AboutPageProps {
	readonly data: AboutPageData;
	readonly portrait?: ReactNode;
	readonly footerExtras?: ReactNode;
}
const body = css(bodySansMd, { margin: '0', overflowWrap: 'anywhere' });
const note = css(noteSansSm, { margin: '0', overflowWrap: 'anywhere' });
const subtitle = css(bodySansMd, { margin: '0', fontWeight: '700' });

export function AboutPage({ data, portrait, footerExtras }: AboutPageProps) {
	const {
		identity,
		interests,
		experience,
		experienceUnavailable,
		career,
		current,
		future,
		skills,
		externalHandles,
	} = data;
	const history = career.filter((e) => e.kind !== 'planned');
	const plans = career.filter((e) => e.kind === 'planned');
	return (
		<>
			<SkipLink href="#about-main" />
			<AboutSectionSpy />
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
						<Stack gap="2">
							<p className={body}>{identity.lead}</p>
							{identity.secondary ? <p className={note}>{identity.secondary}</p> : null}
						</Stack>
						<Cluster gap="3">
							<ControlLink href="#about-section-experience" variant="chip">
								作品を見る
							</ControlLink>
							<ControlLink href="#about-section-career" variant="chip">
								経歴を見る
							</ControlLink>
							<ControlLink to="/contact" variant="chip">
								お問い合わせ
							</ControlLink>
						</Cluster>
					</Stack>
				</PageSection>
				<PageSection id="about-works" labelledBy="about-section-experience" data-section="works">
					<div id="about-section-works">
						<SectionHeading id="about-section-experience" title="つくったもの" />
					</div>
					<Stack gap="6">
						{experienceUnavailable ? (
							<output className={body}>
								{experience.length
									? '一部の作品を読み込めませんでした。'
									: '作品を読み込めませんでした。'}{' '}
								{/* A same-document fragment does not retry the failed lookup.
								    Keep a native document request even before hydration. */}
								<TextLink href="/about" target="_self">
									読み直す
								</TextLink>
							</output>
						) : !experience.length ? (
							<output className={body}>ここで紹介できる作品はまだありません。</output>
						) : null}
						{experience.length ? (
							<Grid as="ul" columns={2} gap="6" className={listResetClassName}>
								{experience.map((project) => (
									<li key={project.id} className={css({ minWidth: '0' })}>
										<WorkCard project={project} />
									</li>
								))}
							</Grid>
						) : null}
						<ControlLink to="/portfolio" variant="text">
							すべての作品を見る
						</ControlLink>
						{interests.length ? (
							<div>
								<h3 id="about-section-interests" tabIndex={-1} className={subtitle}>
									制作で大切にしていること
								</h3>
								<Grid columns={2} gap="4" className={css({ marginBlockStart: '2' })}>
									{interests.map((item) => (
										<Stack gap="1" key={item.title}>
											<h4 className={note}>{item.title}</h4>
											<p className={body}>{item.description}</p>
										</Stack>
									))}
								</Grid>
							</div>
						) : null}
					</Stack>
				</PageSection>
				<PageSection
					id="about-skills"
					labelledBy="about-section-skills"
					tone="sunken"
					rhythm="feature"
					data-section="skills"
				>
					<SectionHeading id="about-section-skills" title="使った技術と制作例" />
					<SkillsList skills={skills} layout="grid" />
				</PageSection>
				<PageSection
					id="about-record"
					labelledBy="about-section-career"
					data-section="record"
					rhythm="feature"
				>
					<div id="about-section-record">
						<SectionHeading id="about-section-career" title="経歴" variant="spread">
							<CareerTimeline entries={history} />
						</SectionHeading>
					</div>
				</PageSection>
				<PageSection labelledBy="about-section-current" rhythm="feature">
					<SectionHeading
						id="about-section-current"
						title="いま取り組んでいること"
						variant="spread"
					>
						<Stack gap="3">
							<RecordList items={current} />
							<TextLink href="/now">最近の活動を見る</TextLink>
						</Stack>
					</SectionHeading>
				</PageSection>
				<PageSection labelledBy="about-section-future" rhythm="feature">
					<SectionHeading id="about-section-future" title="これからの予定" variant="spread">
						<Stack gap="3">
							{plans.map((plan) => (
								<PlanLine key={plan.id} plan={plan} />
							))}
							<RecordList items={future.active} />
						</Stack>
					</SectionHeading>
				</PageSection>
			</main>
			<footer aria-labelledby="about-footer-heading" className={css({ paddingBlock: '8' })}>
				<Container>
					<Stack gap="6">
						<SectionHeading id="about-footer-heading" title="連絡先と活動先" variant="spread">
							<Stack gap="3">
								<RecordList items={future.parked} />
								<Cluster gap="4">
									<ControlLink to="/contact" variant="chip">
										お問い合わせ
									</ControlLink>
									<TextLink href="/commission">制作依頼（受付休止中）</TextLink>
								</Cluster>
							</Stack>
						</SectionHeading>
						<Grid columns={2} gap="4">
							<Stack gap="2">
								<h3 className={subtitle}>外部のプロフィール</h3>
								<Stack as="ul" gap="2" className={listResetClassName}>
									{externalHandles.map((handle) => (
										<li key={handle.href}>
											<TextLink href={handle.href} rel="noreferrer">
												{handle.label}
											</TextLink>
										</li>
									))}
								</Stack>
							</Stack>
							<Stack gap="2">
								<h3 className={subtitle}>関連ページ</h3>
								<Stack as="ul" gap="2" className={listResetClassName}>
									<li>
										<TextLink href="/links">リンク集</TextLink>
									</li>
									<li>
										<TextLink href="/stack">このサイトの技術構成</TextLink>
									</li>
									<li>
										<TextLink href="/keyboard">キーボード配列</TextLink>
									</li>
									<li>
										<TextLink href="/projects/dotfiles">開発環境の設定（dotfiles）</TextLink>
									</li>
								</Stack>
							</Stack>
						</Grid>
						{footerExtras}
					</Stack>
				</Container>
			</footer>
			<PetCompanion />
		</>
	);
}

const roles: Readonly<Record<string, string>> = {
	Development: '開発',
	'Plugin developer': 'プラグイン開発',
	'Tool developer': 'ツール開発',
	'Video production': '映像制作',
};

function WorkCard({ project }: { project: PortfolioProject }) {
	const media =
		project.media.find((item) => item.isCover && item.url) ??
		project.media.find((item) => item.url);
	const role = project.role ? (roles[project.role] ?? project.role) : null;
	const year =
		Number.isFinite(project.periodStart) && project.periodStart > 0
			? new Date(project.periodStart).getUTCFullYear()
			: null;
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
				{media ? (
					<PortfolioMediaFigure media={media} withCaption={false} frameAspectRatio="16 / 9" />
				) : null}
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
				{role || year ? (
					<span className={note}>{[role, year].filter(Boolean).join(' · ')}</span>
				) : null}
				<p className={body}>{workIntroduction(project)}</p>
			</ControlLink>
		</article>
	);
}

function RecordList({ items }: { items: readonly string[] }) {
	if (!items.length) return null;
	return (
		<Stack as="ul" gap="2" className={cx(body, listResetClassName)}>
			{items.map((item) => (
				<li key={item}>{item}</li>
			))}
		</Stack>
	);
}
function PlanLine({ plan }: { plan: CareerEntry }) {
	return (
		<p className={subtitle}>
			{plan.dateLabel}　{plan.title}
		</p>
	);
}

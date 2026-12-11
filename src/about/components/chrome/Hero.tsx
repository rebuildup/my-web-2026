import { css, cx } from '../../../../styled-system/css';
import { EditorialIndex } from '../../../editorial/primitives/blocks/EditorialIndex.tsx';
import { PageSection } from '../../../editorial/primitives/blocks/PageSection.tsx';
import { Container } from '../../../editorial/primitives/layout/Container.tsx';
import { listResetClassName } from '../../../editorial/primitives/layout/Flow.tsx';
import { Grid, GridItem } from '../../../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../../../editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../../../editorial/primitives/media/materialSymbolPaths.ts';
import {
	eyebrowMonoXs,
	focusRing,
	ledeSansLg,
	noteMonoSm,
} from '../../../editorial/primitives/type/shared-styles.ts';
import { PinnedArtifact } from '../../../editorial/workshop/artifact.tsx';
import { CANON_LEAD_WORKS } from '../../../editorial/workshop/canon.ts';
import {
	workshopPrimaryActionClassName,
	workshopSecondaryActionClassName,
} from '../../../editorial/workshop/devices.tsx';
import { WorkshopInk } from '../../../editorial/workshop/ink.tsx';
import { SiteMark } from '../../../editorial/workshop/site-mark.tsx';
import type { PortfolioProject } from '../../../portfolio/data/schema.ts';
import type { AboutPageData } from '../../profile/types.ts';

/**
 * AboutHero — Proposal L (WORKSHOP FLOOR) Maker Bench profile entry
 * (Issue #1266, goal §15).
 *
 * Visually distinct from J's dark cinema lobby and K's graph-paper
 * dossier: sits on a warm workshop bench (`#ebe5d8` day / `#1d1a16`
 * night) with a pinned maker identity card (`SiteMark` + name +
 * self-introduction + primary actions) beside three pinned maker-proof
 * work plates (`MultiSlicer`, `宇部高専祭2025`, `青春コンプレックス`)
 * and the taped Narrative section index.
 */

const NARRATIVE_ORDER = [
	'identity',
	'interests',
	'experience',
	'skills',
	'career',
	'current',
	'future',
] as const;

function NarrativeIndex() {
	return (
		<EditorialIndex
			ariaLabel="Sections"
			items={NARRATIVE_ORDER.map((step, index) => ({
				href: `#about-section-${step}`,
				number: String(index + 1).padStart(2, '0'),
				label: step,
			}))}
		/>
	);
}

const eyebrowClassName = css({
	...noteMonoSm,
	margin: '0',
	letterSpacing: '0.04em',
});

const nameJaClassName = css({
	display: 'block',
	margin: '0',
	fontFamily: 'heading',
	fontSize: 'clamp(2.25rem, 5vw, 3.75rem)',
	fontWeight: '700',
	lineHeight: '1.1',
	letterSpacing: '-0.025em',
	color: 'text.default',
	wordBreak: 'keep-all',
});

const nameEnClassName = css({
	display: 'block',
	margin: '0',
	marginBlockStart: '2',
	fontFamily: 'heading',
	fontSize: 'xl',
	fontWeight: '700',
	lineHeight: '1.25',
	letterSpacing: '-0.015em',
	color: 'text.muted',
});

const roleClassName = css({
	...ledeSansLg,
	margin: '0',
	marginBlockStart: '4',
	textWrap: 'pretty',
});

const proseClassName = css({
	margin: '0',
	marginBlockStart: '3',
	fontFamily: 'sans',
	fontSize: 'md',
	lineHeight: '1.65',
	color: 'text.default',
});

const asideLabelClassName = css({
	...eyebrowMonoXs,
	margin: '0',
	fontSize: 'sm',
	letterSpacing: '0.08em',
});

/**
 * Three compact maker-proof plates linking straight into the canonical
 * works (MultiSlicer / 宇部高専祭2025 / 青春コンプレックス).
 */
function MakerProofPlates() {
	return (
		<div>
			<p className={asideLabelClassName}>主な制作物</p>
			<ul
				className={cx(
					listResetClassName,
					css({
						display: 'grid',
						gridTemplateColumns: '1fr',
						gap: '3',
						marginBlockStart: '3',
					}),
				)}
			>
				{CANON_LEAD_WORKS.map((work, index) => (
					<li key={work.slug} className={css({ minWidth: '0' })}>
						<a
							href={`/portfolio/${work.slug}`}
							className={css({
								display: 'block',
								color: 'inherit',
								textDecoration: 'none',
								_focusVisible: focusRing,
							})}
						>
							<PinnedArtifact
								fastener="none"
								tone="paperShade"
								tilt={index === 0 ? 0.4 : index === 1 ? -0.4 : 0.3}
								className={css({
									padding: '3',
									borderInlineStartWidth: '3px',
									borderInlineStartStyle: 'solid',
									borderInlineStartColor: { base: '#1f5a47', _dark: '#5aa58b' },
								})}
							>
								<div
									className={css({
										display: 'grid',
										gridTemplateColumns: '88px minmax(0, 1fr)',
										gap: '3',
										alignItems: 'center',
									})}
								>
									<div
										className={css({
											borderRadius: '2px',
											overflow: 'hidden',
											backgroundColor: 'bg.subtle',
											aspectRatio: '16 / 10',
										})}
									>
										<img
											src={work.material.src}
											alt={work.material.alt}
											width={work.material.width}
											height={work.material.height}
											loading={index === 0 ? 'eager' : 'lazy'}
											decoding="async"
											className={css({
												display: 'block',
												width: '100%',
												height: '100%',
												objectFit: 'cover',
											})}
										/>
									</div>
									<div className={css({ minWidth: '0' })}>
										<p
											lang="ja"
											className={css({
												margin: '0',
												fontFamily: 'heading',
												fontSize: 'sm',
												fontWeight: '700',
												lineHeight: '1.3',
												color: 'text.default',
												wordBreak: 'keep-all',
											})}
										>
											{work.shortTitle}
										</p>
										<p
											className={css({
												margin: '0',
												marginBlockStart: '1',
												fontFamily: 'mono',
												fontSize: 'xs',
												color: 'text.muted',
											})}
										>
											{`${work.roleJa} / ${work.year}`}
										</p>
									</div>
								</div>
							</PinnedArtifact>
						</a>
					</li>
				))}
			</ul>
		</div>
	);
}

export function AboutHero({
	identity,
}: {
	identity: AboutPageData['identity'];
	works?: readonly PortfolioProject[];
}) {
	const { firstName, lastName, nameJa } = identity;
	const enName = firstName && lastName ? `${firstName} ${lastName}` : null;
	return (
		<PageSection
			rhythm="hero"
			hero="statement"
			labelledBy="about-hero-title"
			className={css({
				backgroundColor: { base: '#ebe5d8', _dark: '#1d1a16' },
				borderBottomWidth: '1px',
				borderBottomStyle: 'solid',
				borderBottomColor: 'border.subtle',
				paddingBlock: { base: '8', lg: '10' },
				overflowX: 'clip',
			})}
		>
			<WorkshopInk>
				<Container>
					<Grid template="12" gap="6" columnGap={{ base: '4', lg: '6' }}>
						<GridItem span={{ base: 12, lg: 7 }} className={css({ minWidth: '0' })}>
							<PinnedArtifact fastener="clip" tone="paper" tilt={-0.6}>
								<div
									className={css({
										display: 'flex',
										alignItems: 'center',
										gap: '3',
										marginBlockEnd: '4',
									})}
								>
									<SiteMark className={css({ height: '8', width: 'auto', flexShrink: '0' })} />
									<p className={eyebrowClassName}>{`/about · ${identity.handle}`}</p>
								</div>
								<h1 id="about-hero-title" className={css({ margin: '0' })}>
									<span className={nameJaClassName} lang={nameJa ? 'ja' : undefined}>
										{nameJa ?? identity.name}
									</span>
									{enName ? (
										<span className={nameEnClassName} lang="en">
											{enName}
										</span>
									) : null}
								</h1>
								<p className={roleClassName}>{identity.role}</p>
								<p lang="ja" className={proseClassName}>
									{identity.lead}
								</p>
								{identity.secondary ? (
									<p lang="ja" className={proseClassName}>
										{identity.secondary}
									</p>
								) : null}
								<div
									className={css({
										display: 'flex',
										flexWrap: 'wrap',
										gap: '3',
										marginBlockStart: '6',
									})}
								>
									<a href="/portfolio" className={workshopPrimaryActionClassName}>
										<span>作品一覧を見る</span>
										<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
									</a>
									<a href="/contact" className={workshopSecondaryActionClassName}>
										お問い合わせ
									</a>
								</div>
							</PinnedArtifact>
						</GridItem>
						<GridItem
							span={{ base: 12, lg: 5 }}
							className={css({
								display: 'flex',
								flexDirection: 'column',
								gap: '6',
								minWidth: '0',
							})}
						>
							<MakerProofPlates />
							<div>
								<p className={asideLabelClassName}>目次 / Sections</p>
								<div className={css({ marginBlockStart: '3' })}>
									<PinnedArtifact fastener="tape" edge="top-right" tilt={0.4}>
										<NarrativeIndex />
									</PinnedArtifact>
								</div>
							</div>
						</GridItem>
					</Grid>
				</Container>
			</WorkshopInk>
		</PageSection>
	);
}

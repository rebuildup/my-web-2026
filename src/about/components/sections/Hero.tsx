import { css } from '../../../../styled-system/css';
import { PageSection } from '../../../editorial/primitives/blocks/PageSection.tsx';
import { Container } from '../../../editorial/primitives/layout/Container.tsx';
import { Grid, GridItem } from '../../../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../../../editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../../../editorial/primitives/media/materialSymbolPaths.ts';
import { focusRing } from '../../../editorial/primitives/type/shared-styles.ts';
import { CANON_LEAD_WORKS } from '../../../editorial/screening/canon';
import type { AboutPageData } from '../../profile/types.ts';

/**
 * AboutHero — the `/about` Screening Room Lobby opening (Issue #1266,
 * proposal J).
 *
 * Opens on the dark `#171322` Screening Room plate with:
 *   - inline cinema aperture site mark + lobby eyebrow
 *   - display-scale identity (`木村友亮 / Yusuke Kimura`, `<h1 id="about-hero-title">`)
 *   - role and concise narrative lead
 *   - dark-lobby programme index on the right column
 *   - direct visual proof anchors to the three canonical works
 *     (`MultiSlicer`, `宇部高専祭2025`, `青春コンプレックス`) right in the first view.
 */

const NARRATIVE_ORDER = [
	'identity',
	'interests',
	'skills',
	'experience',
	'career',
	'current',
	'future',
] as const;

function LobbySiteMark() {
	return (
		<svg
			width="22"
			height="22"
			viewBox="0 0 24 24"
			fill="none"
			aria-hidden="true"
			focusable="false"
			className={css({ flexShrink: '0' })}
		>
			<rect x="2" y="3" width="20" height="18" rx="3" stroke="#dfd6ff" strokeWidth="1.75" />
			<rect x="5" y="6" width="2.5" height="2.5" rx="0.5" fill="#c5b6ff" />
			<rect x="16.5" y="6" width="2.5" height="2.5" rx="0.5" fill="#c5b6ff" />
			<rect x="5" y="15.5" width="2.5" height="2.5" rx="0.5" fill="#c5b6ff" />
			<rect x="16.5" y="15.5" width="2.5" height="2.5" rx="0.5" fill="#c5b6ff" />
			<circle cx="12" cy="12" r="2.75" fill="#f59e0b" />
		</svg>
	);
}

function NarrativeIndex() {
	return (
		<nav aria-label="Sections">
			<ol
				className={css({
					margin: '0',
					padding: '0',
					listStyle: 'none',
				})}
			>
				{NARRATIVE_ORDER.map((step, index) => (
					<li
						key={step}
						className={css({
							display: 'flex',
							alignItems: 'baseline',
							gap: '3',
							paddingBlock: '2',
							borderBottomWidth: '1px',
							borderBottomStyle: 'solid',
							borderBottomColor: 'rgba(223, 214, 255, 0.16)',
						})}
					>
						<span
							aria-hidden="true"
							className={css({
								fontFamily: 'mono',
								fontSize: 'xs',
								fontWeight: '600',
								fontVariantNumeric: 'tabular-nums',
								color: '#c5b6ff',
							})}
						>
							{String(index + 1).padStart(2, '0')}
						</span>
						<a
							href={`#about-section-${step}`}
							className={css({
								fontFamily: 'sans',
								fontSize: 'sm',
								color: '#f4f1fb',
								textDecoration: 'none',
								_hover: { color: '#ffffff', textDecoration: 'underline' },
								_focusVisible: focusRing,
							})}
						>
							{step}
						</a>
					</li>
				))}
			</ol>
		</nav>
	);
}

export function AboutHero({ identity }: { identity: AboutPageData['identity'] }) {
	const { firstName, lastName, nameJa } = identity;
	const enName = firstName && lastName ? `${firstName} ${lastName}` : null;

	return (
		<PageSection
			rhythm="hero"
			labelledBy="about-hero-title"
			className={css({
				backgroundColor: '#171322',
				color: '#ffffff',
				paddingBlockStart: { base: '8', lg: '10' },
				paddingBlockEnd: { base: '8', lg: '10' },
			})}
		>
			<Container>
				<Grid template="12" gap="6" columnGap={{ base: '4', lg: '10' }}>
					<GridItem span={{ base: 12, lg: 8 }} className={css({ minWidth: '0' })}>
						<p
							className={css({
								margin: '0',
								display: 'inline-flex',
								alignItems: 'center',
								gap: '2',
								fontFamily: 'mono',
								fontSize: 'xs',
								letterSpacing: '0.12em',
								textTransform: 'uppercase',
								color: '#c5b6ff',
							})}
						>
							<LobbySiteMark />
							<span>samuido · /about · Screening Room Lobby</span>
						</p>
						<h1 id="about-hero-title" className={css({ margin: '0', marginBlockStart: '4' })}>
							<span
								lang={nameJa ? 'ja' : undefined}
								className={css({
									display: 'block',
									fontFamily: 'heading',
									fontSize: 'clamp(2.5rem, 6vw, 4.75rem)',
									fontWeight: '700',
									lineHeight: '1.08',
									letterSpacing: '-0.025em',
									color: '#ffffff',
								})}
							>
								{nameJa ?? identity.name}
							</span>
							{enName ? (
								<span
									lang="en"
									className={css({
										display: 'block',
										marginBlockStart: '2',
										fontFamily: 'heading',
										fontSize: { base: 'lg', lg: '2xl' },
										fontWeight: '700',
										lineHeight: '1.2',
										letterSpacing: '-0.015em',
										color: '#dfd6ff',
									})}
								>
									{enName}
								</span>
							) : null}
						</h1>
						<p
							className={css({
								margin: '0',
								marginBlockStart: '4',
								fontFamily: 'mono',
								fontSize: 'sm',
								letterSpacing: '0.03em',
								color: '#e4dff0',
							})}
						>
							{identity.role}
						</p>
						<p
							lang="ja"
							className={css({
								margin: '0',
								marginBlockStart: '4',
								fontFamily: 'sans',
								fontSize: 'md',
								lineHeight: '1.7',
								color: '#d2cadf',
								maxWidth: '42rem',
							})}
						>
							{identity.lead}
						</p>
						{identity.secondary ? (
							<p
								lang="ja"
								className={css({
									margin: '0',
									marginBlockStart: '3',
									fontFamily: 'sans',
									fontSize: 'sm',
									lineHeight: '1.7',
									color: '#c4bad9',
									maxWidth: '42rem',
								})}
							>
								{identity.secondary}
							</p>
						) : null}
					</GridItem>

					<GridItem
						span={{ base: 12, lg: 4 }}
						start={{ base: 1, lg: 9 }}
						className={css({ alignSelf: 'end', minWidth: '0' })}
					>
						<p
							className={css({
								margin: '0',
								fontFamily: 'mono',
								fontSize: 'xs',
								letterSpacing: '0.14em',
								textTransform: 'uppercase',
								color: '#c5b6ff',
							})}
						>
							Narrative — programme
						</p>
						<div className={css({ marginBlockStart: '3' })}>
							<NarrativeIndex />
						</div>
					</GridItem>
				</Grid>

				{/* Visual proof anchors — direct entry into the three canonical works. */}
				<div
					className={css({
						marginBlockStart: '8',
						paddingBlockStart: '6',
						borderTopWidth: '1px',
						borderTopStyle: 'solid',
						borderTopColor: 'rgba(223, 214, 255, 0.16)',
					})}
				>
					<p
						className={css({
							margin: '0',
							marginBlockEnd: '3',
							fontFamily: 'mono',
							fontSize: 'xs',
							letterSpacing: '0.14em',
							textTransform: 'uppercase',
							color: '#c5b6ff',
						})}
					>
						Featured proofs — 代表作品から見る
					</p>
					<ul
						className={css({
							margin: '0',
							padding: '0',
							listStyle: 'none',
							display: 'grid',
							gridTemplateColumns: { base: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
							gap: '4',
						})}
					>
						{CANON_LEAD_WORKS.map((work) => (
							<li key={work.slug} className={css({ minWidth: '0' })}>
								<a
									href={`/portfolio/${work.slug}`}
									className={css({
										display: 'flex',
										alignItems: 'center',
										gap: '3',
										padding: '3',
										borderRadius: 'sm',
										borderWidth: '1px',
										borderStyle: 'solid',
										borderColor: 'rgba(223, 214, 255, 0.18)',
										backgroundColor: '#211b33',
										color: '#ffffff',
										textDecoration: 'none',
										transition: 'border-color 140ms ease, background-color 140ms ease',
										_hover: {
											borderColor: '#dfd6ff',
											backgroundColor: '#2a2342',
										},
										_focusVisible: focusRing,
									})}
								>
									<img
										src={work.material.src}
										alt={work.material.alt}
										width={work.material.width}
										height={work.material.height}
										loading="eager"
										decoding="async"
										className={css({
											width: '72px',
											height: '48px',
											objectFit: 'cover',
											borderRadius: 'xs',
											backgroundColor: '#0e0b16',
											flexShrink: '0',
										})}
									/>
									<span className={css({ minWidth: '0', flex: '1 1 auto' })}>
										<strong
											className={css({
												display: 'block',
												fontFamily: 'heading',
												fontSize: 'sm',
												fontWeight: '700',
												color: '#ffffff',
												lineHeight: '1.3',
												wordBreak: 'keep-all',
												overflowWrap: 'break-word',
											})}
										>
											{work.shortTitle}
										</strong>
										<span
											className={css({
												display: 'block',
												marginBlockStart: '0.5',
												fontFamily: 'sans',
												fontSize: 'xs',
												color: '#c4bad9',
												lineHeight: '1.4',
											})}
										>
											{`${work.roleJa} · ${work.year}`}
										</span>
									</span>
									<MaterialSymbol
										d={ARROW_FORWARD_PATH}
										size={16}
										className={css({ color: '#dfd6ff', flexShrink: '0' })}
									/>
								</a>
							</li>
						))}
					</ul>
				</div>
			</Container>
		</PageSection>
	);
}

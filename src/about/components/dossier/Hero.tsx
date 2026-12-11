import { css } from '../../../../styled-system/css';
import {
	FIELD_NOTE_ASSETS,
	FieldPaper,
	FieldSiteMark,
	FigStamp,
	StampMark,
	Tape,
} from '../../../editorial/field-notes';
import { CANON_LEAD_WORKS } from '../../../editorial/field-notes/canon.ts';
import { PageSection } from '../../../editorial/primitives/blocks/PageSection.tsx';
import { Grid, GridItem } from '../../../editorial/primitives/layout/Grid.tsx';
import {
	eyebrowMonoXs,
	focusRing,
	ledeSansLg,
	noteMonoSm,
} from '../../../editorial/primitives/type/shared-styles.ts';
import type { AboutPageData } from '../../profile/types.ts';

/**
 * AboutHero — the `/about` Field Notes Archival Dossier opening spread
 * (Issue #1266, proposal K).
 *
 * Distinct from J (cinema lobby) and L (workbench): the opening spread
 * is a graph-ruled archival dossier (`FieldPaper` with tape corners,
 * `DOSSIER` rubber stamp, `FieldSiteMark`, and identity statement on
 * the left) paired directly with a compact "実績と能力の対応"
 * cross-reference table of the canon works (`MultiSlicer` /
 * `宇部高専祭2025` / `青春コンプレックス`) on the right, so a visitor
 * can trace person → capability → published work in the first view.
 */

const NARRATIVE_ORDER = [
	{ id: 'identity', number: '01', label: '人物像' },
	{ id: 'interests', number: '02', label: '興味' },
	{ id: 'skills', number: '03', label: '技術' },
	{ id: 'experience', number: '04', label: '実績' },
	{ id: 'career', number: '05', label: '経歴' },
	{ id: 'current', number: '06', label: '現在' },
	{ id: 'future', number: '07', label: 'これから' },
] as const;

const eyebrowClassName = css({
	...noteMonoSm,
	margin: '0',
	fontSize: 'xs',
	letterSpacing: '0.08em',
	textTransform: 'uppercase',
	color: 'mono.ink.secondary',
	display: 'inline-flex',
	alignItems: 'center',
	gap: '2',
	flexWrap: 'wrap',
});

const nameJaClassName = css({
	display: 'block',
	margin: '0',
	fontFamily: 'heading',
	fontSize: 'clamp(2.25rem, 5.2vw, 3.75rem)',
	fontWeight: '700',
	lineHeight: '1.1',
	letterSpacing: '-0.025em',
	color: 'text.default',
});

const nameEnClassName = css({
	display: 'block',
	margin: '0',
	marginBlockStart: '2',
	fontFamily: 'heading',
	fontSize: 'xl',
	fontWeight: '700',
	lineHeight: '1.2',
	letterSpacing: '-0.015em',
	color: 'text.muted',
});

const roleClassName = css({
	...ledeSansLg,
	fontSize: 'md',
	fontWeight: '600',
	margin: '0',
	marginBlockStart: '4',
	textWrap: 'pretty',
});

const proseClassName = css({
	margin: '0',
	marginBlockStart: '3',
	fontFamily: 'sans',
	fontSize: 'sm',
	lineHeight: '1.7',
	color: 'mono.ink.secondary',
});

export function AboutHero({ identity }: { identity: AboutPageData['identity'] }) {
	const { firstName, lastName, nameJa } = identity;
	const enName = firstName && lastName ? `${firstName} ${lastName}` : null;
	return (
		<PageSection rhythm="hero" hero="statement" paired="both" labelledBy="about-hero-title">
			<FieldPaper
				className={css({
					padding: { base: '5', lg: '7' },
					backgroundImage: {
						base: `url(${FIELD_NOTE_ASSETS.gridLight})`,
						_dark: `url(${FIELD_NOTE_ASSETS.gridDark})`,
					},
				})}
			>
				<Tape position="top-left" rotate={-6} width="72px" />
				<Tape position="top-right" rotate={5} width="68px" />

				{/* Archival dossier top masthead: stamp + SiteMark + handle */}
				<div
					className={css({
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						gap: '4',
						flexWrap: 'wrap',
						paddingBlockEnd: '4',
						marginBlockEnd: '5',
						borderBlockEndWidth: '1px',
						borderBlockEndStyle: 'solid',
						borderBlockEndColor: 'border.subtle',
					})}
				>
					<p className={eyebrowClassName}>
						<span>FIELD LOG — CH.00 · /about · ARCHIVAL DOSSIER</span>
						<StampMark rotate={-3} flag="reference">
							DOSSIER
						</StampMark>
					</p>
					<div
						className={css({
							display: 'inline-flex',
							alignItems: 'center',
							gap: '3',
						})}
					>
						<FieldSiteMark className={css({ height: '8', width: 'auto' })} />
						<span
							className={css({
								fontFamily: 'mono',
								fontSize: 'xs',
								letterSpacing: '0.06em',
								color: 'text.muted',
							})}
						>
							{`@${identity.handle}`}
						</span>
					</div>
				</div>

				<Grid template="12" gap="6" columnGap={{ base: '4', lg: '6' }}>
					<GridItem span={{ base: 12, lg: 6 }} className={css({ minWidth: '0' })}>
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

						{/* Compact horizontal section index inside the dossier */}
						<nav
							aria-label="Sections"
							className={css({
								marginBlockStart: '5',
								paddingBlockStart: '4',
								borderBlockStartWidth: '1px',
								borderBlockStartStyle: 'solid',
								borderBlockStartColor: 'border.subtle',
							})}
						>
							<ul
								className={css({
									margin: '0',
									padding: '0',
									listStyle: 'none',
									display: 'flex',
									flexWrap: 'wrap',
									gap: '2',
								})}
							>
								{NARRATIVE_ORDER.map((step) => (
									<li key={step.id}>
										<a
											href={`#about-section-${step.id}`}
											className={css({
												display: 'inline-flex',
												alignItems: 'baseline',
												gap: '1',
												paddingBlock: '1',
												paddingInline: '2',
												borderWidth: '1px',
												borderStyle: 'solid',
												borderColor: 'border.subtle',
												borderRadius: '2px',
												backgroundColor: 'note.paper',
												fontFamily: 'mono',
												fontSize: 'xs',
												color: 'text.default',
												textDecoration: 'none',
												_hover: {
													borderColor: 'border.strong',
													textDecoration: 'underline',
												},
												_focusVisible: focusRing,
											})}
										>
											<span className={css({ color: 'text.muted' })}>{step.number}</span>
											<span lang="ja">{step.label}</span>
										</a>
									</li>
								))}
							</ul>
						</nav>
					</GridItem>

					{/* Right column: compact "実績と能力の対応" cross-reference plates */}
					<GridItem
						span={{ base: 12, lg: 6 }}
						className={css({
							minWidth: '0',
							borderInlineStartWidth: { base: '0', lg: '1px' },
							borderInlineStartStyle: { base: 'none', lg: 'solid' },
							borderInlineStartColor: { base: 'none', lg: 'border.subtle' },
							paddingInlineStart: { base: '0', lg: '6' },
						})}
					>
						<div
							className={css({
								display: 'flex',
								alignItems: 'baseline',
								justifyContent: 'space-between',
								gap: '2',
								paddingBlockEnd: '3',
								borderBlockEndWidth: '1px',
								borderBlockEndStyle: 'solid',
								borderBlockEndColor: 'border.subtle',
							})}
						>
							<div>
								<p className={css({ ...eyebrowMonoXs, margin: '0' })}>
									CROSS-REFERENCE — WORK ↔ CAPABILITY
								</p>
								<h2
									lang="ja"
									className={css({
										margin: '0',
										marginBlockStart: '1',
										fontFamily: 'heading',
										fontSize: 'lg',
										fontWeight: '700',
										color: 'text.default',
									})}
								>
									実績と能力の対応
								</h2>
							</div>
							<FigStamp fig="REF.00" />
						</div>

						<ol
							className={css({
								margin: '0',
								padding: '0',
								listStyle: 'none',
								display: 'flex',
								flexDirection: 'column',
							})}
						>
							{CANON_LEAD_WORKS.map((work, index) => (
								<li
									key={work.slug}
									className={css({
										borderBlockEndWidth: '1px',
										borderBlockEndStyle: 'solid',
										borderBlockEndColor: 'border.subtle',
										'&:last-child': { borderBlockEndWidth: '0' },
									})}
								>
									<a
										href={`/portfolio/${work.slug}`}
										className={css({
											display: 'grid',
											gridTemplateColumns: '76px minmax(0, 1fr)',
											gap: '3',
											alignItems: 'center',
											paddingBlock: '3',
											textDecoration: 'none',
											color: 'inherit',
											_hover: { backgroundColor: 'note.paper' },
											_focusVisible: focusRing,
										})}
									>
										<img
											src={work.material.src}
											alt={work.material.alt}
											width={76}
											height={48}
											loading="eager"
											decoding="async"
											className={css({
												display: 'block',
												width: '76px',
												height: '48px',
												objectFit: 'cover',
												borderWidth: '1px',
												borderStyle: 'solid',
												borderColor: 'note.grid',
												borderRadius: '2px',
												backgroundColor: 'bg.subtle',
											})}
										/>
										<div className={css({ minWidth: '0' })}>
											<div
												className={css({
													display: 'flex',
													alignItems: 'baseline',
													gap: '2',
													flexWrap: 'wrap',
												})}
											>
												<span
													className={css({
														fontFamily: 'mono',
														fontSize: 'xs',
														color: 'note.flag.reference',
													})}
												>
													{`REF.${String(index + 1).padStart(2, '0')}`}
												</span>
												<strong
													lang="ja"
													className={css({
														fontFamily: 'sans',
														fontSize: 'sm',
														fontWeight: '700',
														color: 'text.default',
														wordBreak: 'keep-all',
														overflowWrap: 'anywhere',
													})}
												>
													{work.title}
												</strong>
											</div>
											<p
												lang="ja"
												className={css({
													margin: '0',
													marginBlockStart: '1',
													fontFamily: 'mono',
													fontSize: 'xs',
													color: 'text.muted',
												})}
											>
												{`担当: ${work.roleJa} · ${work.mediumJa}`}
											</p>
										</div>
									</a>
								</li>
							))}
						</ol>
					</GridItem>
				</Grid>
			</FieldPaper>
		</PageSection>
	);
}

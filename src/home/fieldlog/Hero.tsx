import { css } from '../../../styled-system/css';
import { FieldActionLink, FigStamp, SpecimenFigure } from '../../editorial/field-notes';
import type { CanonLeadRow } from '../../editorial/field-notes/canon';
import { CANON_IDENTITY } from '../../editorial/field-notes/canon';
import { EditorialIndex } from '../../editorial/primitives/blocks/EditorialIndex.tsx';
import { PageSection } from '../../editorial/primitives/blocks/PageSection.tsx';
import { Stack } from '../../editorial/primitives/layout/Flow.tsx';
import { Grid, GridItem } from '../../editorial/primitives/layout/Grid.tsx';

/**
 * FieldLogHero — the home page's field-log entry (Issue #1266,
 * proposal K), recomposed on the goal §15 settled publication design.
 *
 * First-view fit (1440×900):
 *   - Uses `paired="both"` on `PageSection` so the spread begins near
 *     the top of the notebook rather than under 128px of empty air.
 *   - Left rail (`span={5}`): dated log stamp, identity statement,
 *     single `<h1>`, intro, secondary outlined actions (`作品一覧へ` /
 *     `About`), and `FIG.02` (`宇部高専祭ウェブサイト2025` ticket
 *     graphic + title + role + 1-line description), followed by the
 *     compact page index.
 *   - Right spread (`span={7}`): `FIG.01` (`MultiSlicer` artwork with
 *     caption cleanly inside the specimen frame footer — never
 *     colliding with the right binding spine), single clean title,
 *     description, 2-column observation record (`本人の担当` /
 *     `実物を確認`), high-contrast cobalt primary button
 *     (`MultiSlicerを詳しく見る`), and a compact non-Melty observation
 *     colophon note (leaving `PetCompanion` as the sole Melty on Home).
 *   - Mobile (`base`/`md`) DOM order: Identity → `FIG.01` MultiSlicer +
 *     primary CTA → `FIG.02` 宇部高専祭 → 目次. On `lg+`, CSS Grid
 *     places Identity + `FIG.02` + 目次 in the left 5 tracks and
 *     `FIG.01` spanning the right 7 tracks.
 *
 * Contracts kept:
 *   - exactly one `<h1>` on the page (`#hero-title`)
 *   - `aria-labelledby="hero-title"`
 *   - `data-testid`s: `home-hero`, `home-hero-lead`,
 *     `home-hero-about`, `home-hero-portfolio`, `home-hero-work`,
 *     `home-hero-work-detail`, `home-hero-supporting-work`
 */

const SECTION_INDEX = [
	{ id: 'works', number: '00', title: '選んだ作品' },
	{ id: 'current', number: '01', title: '現在地' },
	{ id: 'explore', number: '02', title: 'サイト案内' },
	{ id: 'status', number: '03', title: 'サイトの状態' },
	{ id: 'contact', number: '04', title: 'お問い合わせ' },
] as const;

export interface FieldLogHeroProps {
	/**
	 * The resolved canon lead works (goal §15.2 order: MultiSlicer →
	 * 宇部高専祭 → 青春コンプレックス). The first is today's
	 * specimen; the second is the supporting collect.
	 */
	leadWorks?: readonly CanonLeadRow[];
	/** ISO date (`YYYY-MM-DD`) of the log's "today" — the loader's observedAt. */
	logDate: string;
}

export function FieldLogHero({ leadWorks, logDate }: FieldLogHeroProps) {
	const works = leadWorks ?? [];
	const lead = works[0];
	const supporting = works[1];
	return (
		<PageSection
			labelledBy="hero-title"
			rhythm="hero"
			hero="statement"
			paired="both"
			name="hero"
			testId="home-hero"
		>
			<Grid
				template="12"
				rowGap={{ base: '6', lg: '4' }}
				columnGap={{ base: '4', lg: '6' }}
				className={css({
					alignItems: 'start',
					gridTemplateRows: { lg: supporting ? 'auto auto 1fr' : 'auto 1fr' },
				})}
			>
				{/* 1. Identity — top of mobile stack, top-left (cols 1–5, row 1) on desktop */}
				<GridItem
					span={{ base: 12, lg: 5 }}
					start={{ lg: 1 }}
					className={css({ minWidth: '0', gridRow: { lg: '1' } })}
				>
					<p
						className={css({
							margin: '0',
							marginBlockEnd: '2',
							display: 'flex',
							flexWrap: 'wrap',
							alignItems: 'baseline',
							gap: '2',
							fontFamily: 'mono',
							fontSize: 'xs',
							letterSpacing: '0.1em',
							textTransform: 'uppercase',
							color: 'text.muted',
						})}
					>
						<span>Field log — 本日の観察</span>
						<time dateTime={logDate} className={css({ color: 'text.default' })}>
							{logDate}
						</time>
						<FigStamp fig="LOG.01" />
					</p>
					<p
						lang="ja"
						className={css({
							margin: '0',
							fontFamily: 'sans',
							fontSize: 'sm',
							letterSpacing: '0.05em',
							color: 'text.muted',
						})}
					>
						{CANON_IDENTITY.name}
					</p>
					<h1
						id="hero-title"
						lang="ja"
						className={css({
							margin: '0',
							marginBlockStart: '2',
							fontFamily: 'heading',
							fontSize: { base: '1.85rem', lg: 'clamp(1.9rem, 2.8vw, 2.55rem)' },
							fontWeight: '700',
							lineHeight: '1.18',
							letterSpacing: '-0.04em',
							color: 'text.default',
							textWrap: 'balance',
						})}
					>
						<span className={css({ whiteSpace: 'nowrap' })}>{CANON_IDENTITY.headlineTop}</span>
						<br />
						<span className={css({ whiteSpace: 'nowrap' })}>{CANON_IDENTITY.headlineBottom}</span>
					</h1>
					<p
						lang="ja"
						className={css({
							margin: '0',
							marginBlockStart: '3',
							fontFamily: 'sans',
							fontSize: 'sm',
							lineHeight: '1.7',
							color: 'text.default',
						})}
						data-testid="home-hero-lead"
					>
						{CANON_IDENTITY.introTop}
						<br />
						{CANON_IDENTITY.introBottom}
					</p>
					<div
						className={css({ marginBlockStart: '4', display: 'flex', gap: '3', flexWrap: 'wrap' })}
					>
						<FieldActionLink
							href="/portfolio"
							variant="secondary"
							size="sm"
							data-testid="home-hero-portfolio"
						>
							作品一覧へ
						</FieldActionLink>
						<FieldActionLink
							href="/about"
							variant="secondary"
							size="sm"
							data-testid="home-hero-about"
						>
							About
						</FieldActionLink>
					</div>
				</GridItem>

				{/* 2. Lead specimen (FIG.01) — directly after Identity on mobile; right spread (cols 6–12) on desktop */}
				<GridItem
					span={{ base: 12, lg: 7 }}
					start={{ lg: 6 }}
					className={css({
						minWidth: '0',
						gridRow: { lg: supporting ? '1 / span 3' : '1 / span 2' },
					})}
				>
					<Stack gap="4">
						{lead ? (
							<article>
								<p
									className={css({
										margin: '0',
										marginBlockEnd: '2',
										display: 'flex',
										alignItems: 'baseline',
										gap: '2',
										fontFamily: 'mono',
										fontSize: 'xs',
										letterSpacing: '0.08em',
										textTransform: 'uppercase',
										color: 'text.muted',
									})}
								>
									<span>{`${lead.mediumJa} / ${lead.year}`}</span>
								</p>
								<SpecimenFigure
									fig="FIG.01"
									src={lead.coverUrl}
									alt={lead.coverAlt}
									width={lead.coverWidth ?? undefined}
									height={lead.coverHeight ?? undefined}
									href={`/portfolio/${lead.slug}`}
									loading="eager"
									annotation={lead.materialCaption}
									plateScale="lead"
									compact
									linkTestId="home-hero-work"
									linkData={{ slug: lead.slug }}
								/>
								<p
									lang="ja"
									className={css({
										margin: '0',
										marginBlockStart: '3',
										fontFamily: 'heading',
										fontSize: 'xl',
										fontWeight: '700',
										lineHeight: '1.25',
										color: 'text.default',
									})}
								>
									{lead.title}
								</p>
								<p
									lang="ja"
									className={css({
										margin: '0',
										marginBlockStart: '1',
										fontFamily: 'sans',
										fontSize: 'sm',
										lineHeight: '1.65',
										color: 'text.muted',
										maxWidth: '42em',
									})}
								>
									{lead.descriptionJa}
								</p>
								<dl
									className={css({
										margin: '0',
										marginBlockStart: '3',
										paddingBlockStart: '3',
										borderTopWidth: '1px',
										borderTopStyle: 'solid',
										borderTopColor: 'border.subtle',
										display: 'grid',
										gridTemplateColumns: { base: '1fr', sm: '1fr 1fr' },
										gap: '4',
										fontSize: 'sm',
									})}
								>
									<div>
										<dt
											className={css({ fontFamily: 'mono', fontSize: 'xs', color: 'text.muted' })}
										>
											本人の担当
										</dt>
										<dd
											lang="ja"
											className={css({
												margin: '0',
												marginBlockStart: '1',
												fontWeight: '600',
												color: 'text.default',
											})}
										>
											{lead.roleJa}
										</dd>
									</div>
									<div>
										<dt
											className={css({ fontFamily: 'mono', fontSize: 'xs', color: 'text.muted' })}
										>
											実物を確認
										</dt>
										<dd
											lang="ja"
											className={css({ margin: '0', marginBlockStart: '1', color: 'text.default' })}
										>
											{lead.evidenceSummaryJa}
										</dd>
									</div>
								</dl>
								<div className={css({ marginBlockStart: '4' })}>
									<FieldActionLink
										href={`/portfolio/${lead.slug}`}
										variant="primary"
										data-testid="home-hero-work-detail"
									>
										{`${lead.title}を詳しく見る`}
									</FieldActionLink>
								</div>
							</article>
						) : null}
						<aside
							aria-label="観察メモ"
							className={css({
								borderTopWidth: '1px',
								borderTopStyle: 'solid',
								borderTopColor: 'border.subtle',
								paddingBlockStart: '3',
								display: 'flex',
								flexDirection: 'column',
								gap: '1',
							})}
						>
							<p
								className={css({
									margin: '0',
									display: 'flex',
									alignItems: 'baseline',
									gap: '2',
									flexWrap: 'wrap',
									fontFamily: 'mono',
									fontSize: 'xs',
									letterSpacing: '0.08em',
									color: 'text.muted',
								})}
							>
								<FigStamp fig="NOTE.01" />
								<span>FIELD COLOPHON — 公開記録の読み方</span>
							</p>
							<p
								lang="ja"
								className={css({
									margin: '0',
									fontFamily: 'sans',
									fontSize: 'xs',
									lineHeight: '1.65',
									color: 'text.muted',
								})}
							>
								各標本には公開中の実物（デモ・配布・ソース・映像）への参照と本人の担当範囲を併記しています。下の一覧からすべての制作物を辿れます。
							</p>
						</aside>
					</Stack>
				</GridItem>

				{/* 3. Supporting specimen (FIG.02) — after FIG.01 on mobile; left column row 2 on desktop */}
				{supporting ? (
					<GridItem
						span={{ base: 12, lg: 5 }}
						start={{ lg: 1 }}
						className={css({ minWidth: '0', gridRow: { lg: '2' } })}
					>
						<SpecimenFigure
							fig="FIG.02"
							src={supporting.coverUrl}
							alt={supporting.coverAlt}
							width={supporting.coverWidth ?? undefined}
							height={supporting.coverHeight ?? undefined}
							caption={supporting.title}
							meta={`${supporting.year} / 担当 ${supporting.roleJa}`}
							href={`/portfolio/${supporting.slug}`}
							loading="eager"
							annotation={supporting.materialCaption}
							plateScale="supporting"
							compact
							linkTestId="home-hero-supporting-work"
							linkData={{ slug: supporting.slug }}
						/>
						<p
							lang="ja"
							className={css({
								margin: '0',
								marginBlockStart: '1',
								fontFamily: 'sans',
								fontSize: 'xs',
								lineHeight: '1.6',
								color: 'text.muted',
								maxWidth: '38em',
							})}
						>
							{supporting.descriptionJa}
						</p>
					</GridItem>
				) : null}

				{/* 4. Section index (目次) — bottom of mobile stack; left column row 3 on desktop */}
				<GridItem
					span={{ base: 12, lg: 5 }}
					start={{ lg: 1 }}
					className={css({ minWidth: '0', gridRow: { lg: supporting ? '3' : '2' } })}
				>
					<div
						className={css({
							borderTopWidth: '1px',
							borderTopStyle: 'solid',
							borderTopColor: 'border.subtle',
						})}
					>
						<EditorialIndex
							ariaLabel="Index — 目次"
							items={SECTION_INDEX.map((entry) => ({
								href: `#${entry.id}`,
								number: entry.number,
								label: entry.title,
							}))}
						/>
					</div>
				</GridItem>
			</Grid>
		</PageSection>
	);
}

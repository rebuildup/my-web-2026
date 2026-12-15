import { css } from '../../../styled-system/css';
import { FieldActionLink, FigStamp, SpecimenFigure } from '../../editorial/field-notes';
import type { CanonLeadRow } from '../../editorial/field-notes/canon';
import { CANON_IDENTITY } from '../../editorial/field-notes/canon';
import { EditorialIndex } from '../../editorial/primitives/blocks/EditorialIndex.tsx';
import { PageSection } from '../../editorial/primitives/blocks/PageSection.tsx';
import { Stack } from '../../editorial/primitives/layout/Flow.tsx';
import { Grid } from '../../editorial/primitives/layout/Grid.tsx';

/**
 * FieldLogHero — the home page's field-log entry (Issue #1266,
 * proposal K), recomposed on the goal §15 settled publication design.
 *
 * The content follows one reading column at every viewport: identity,
 * lead work, supporting work, then the section index. Each section keeps
 * its own authored order and full Container measure.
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
			<Grid columns={1} rowGap={{ base: '6', lg: '4' }}>
				{/* 1. Identity. */}
				<div>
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
				</div>

				{/* 2. Lead specimen (FIG.01). */}
				<div>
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
										gridTemplateColumns: '1fr',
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
				</div>

				{/* 3. Supporting specimen (FIG.02). */}
				{supporting ? (
					<div>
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
					</div>
				) : null}

				{/* 4. Section index (目次). */}
				<div>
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
				</div>
			</Grid>
		</PageSection>
	);
}

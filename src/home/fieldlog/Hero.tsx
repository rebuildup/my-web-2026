import { css } from '../../../styled-system/css';
import { FigStamp, MeltyResearcher, SpecimenFigure } from '../../editorial/field-notes';
import type { CanonLeadRow } from '../../editorial/field-notes/canon';
import { CANON_IDENTITY } from '../../editorial/field-notes/canon';
import { Button } from '../../editorial/primitives/Button';
import { EditorialIndex } from '../../editorial/primitives/EditorialIndex';
import { Stack } from '../../editorial/primitives/Flow';
import { Grid, GridItem } from '../../editorial/primitives/Grid';
import { PageSection } from '../../editorial/primitives/PageSection';

/**
 * FieldLogHero — the home page's field-log entry (Issue #1266,
 * proposal K), recomposed on the goal §15 settled publication design
 * (the reviewed composition/operation study).
 *
 * The hero is the notebook's TODAY spread: the identity statement on
 * the left, the lead work mounted as the observed specimen on the
 * right — with the observation record (本人の担当 / 実物を確認)
 * beside the plate, the second lead work as the supporting collect
 * under the statement, and Melty stationed as the field researcher.
 *
 * Content rules (goal §15.2/§15.4):
 *   - the works, their order, their roles and the copy come from the
 *     shared canon (`src/editorial/field-notes/canon.ts`); this hero
 *     invents no claim, no dummy year, no fictional label;
 *   - the lead plate's image is the work's own resolved cover (the
 *     canon's committed material as fallback) — never a site
 *     screenshot;
 *   - the observation record binds 担当 to the plate it sits beside.
 *
 * Contracts kept from `src/home/hero.tsx` (the e2e / smoke surface):
 *   - exactly one `<h1>` on the page — now the visible headline
 *     (goal §15.2 P-identity); the platform name stays in the
 *     masthead, the title tag and the footer
 *   - the section stays `aria-labelledby="hero-title"`
 *   - one visible `/about` link and one visible `/portfolio` link
 *     inside the section (the Issue #500 one-click contract)
 *   - `data-testid`s: `home-hero`, `home-hero-lead`,
 *     `home-hero-about`, `home-hero-portfolio`, `home-hero-work`
 *   - the section index anchors (`#works` `#current` `#explore`
 *     `#status` `#contact`) restate the sections the page publishes.
 */

/**
 * The page's section index — the notebook's 目次. Every entry is an
 * anchor into a section the page renders, and every label is the
 * section's own published title (the rail restates, never invents).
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
			name="hero"
			testId="home-hero"
		>
			<Grid template="12" gap="6">
				<GridItem span={5}>
					{/* The dated entry header — the log's own date is the
					    first thing a reader dates the page by. */}
					<p
						className={css({
							margin: '0',
							marginBlockEnd: '3',
							display: 'flex',
							flexWrap: 'wrap',
							alignItems: 'baseline',
							gap: '3',
							fontFamily: 'mono',
							fontSize: 'sm',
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
					{/* Exactly one h1 per page (e2e smoke). The headline is
					    the visible subject; the identity name sits directly
					    above it (goal §15.2 P-identity). */}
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
							marginBlockStart: '3',
							fontFamily: 'heading',
							fontSize: { base: '2rem', lg: 'clamp(2rem, 3.4vw, 3rem)' },
							fontWeight: '700',
							lineHeight: '1.2',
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
							marginBlockStart: '5',
							fontFamily: 'sans',
							fontSize: 'md',
							lineHeight: '1.8',
							color: 'text.default',
						})}
						data-testid="home-hero-lead"
					>
						{CANON_IDENTITY.introTop}
						<br />
						{CANON_IDENTITY.introBottom}
					</p>
					<div
						className={css({ marginBlockStart: '6', display: 'flex', gap: '4', flexWrap: 'wrap' })}
					>
						<Button as="a" href="/portfolio" variant="secondary" data-testid="home-hero-portfolio">
							作品一覧へ
						</Button>
						<Button as="a" href="/about" variant="secondary" data-testid="home-hero-about">
							About
						</Button>
					</div>
					{/* The supporting collect — the second lead work's own
					    material, mounted like the lead's. The caption binds
					    title / 担当 / year to THAT plate. */}
					{supporting ? (
						<div className={css({ marginBlockStart: '9' })}>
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
								linkTestId="home-hero-supporting-work"
								linkData={{ slug: supporting.slug }}
							/>
							<p
								lang="ja"
								className={css({
									margin: '0',
									marginBlockStart: '3',
									fontFamily: 'sans',
									fontSize: 'sm',
									lineHeight: '1.7',
									color: 'text.muted',
									maxWidth: '36em',
								})}
							>
								{supporting.descriptionJa}
							</p>
						</div>
					) : null}
					{/* The 目次 — the notebook's index of what this page
					    publishes; every entry anchors a real section. */}
					<div
						className={css({
							marginBlockStart: '9',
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
				{/* The work spread — the observed specimen itself: the
				    lead work's plate, then the observation record that
				    names the person's part in it (goal §15.3 Home:
				    本人と制作能力 → 代表作). */}
				<GridItem span={7} className={css({ minWidth: '0' })}>
					<Stack gap="4">
						{lead ? (
							<article>
								<p
									className={css({
										margin: '0',
										marginBlockEnd: '3',
										display: 'flex',
										alignItems: 'baseline',
										gap: '3',
										fontFamily: 'mono',
										fontSize: 'sm',
										letterSpacing: '0.08em',
										textTransform: 'uppercase',
										color: 'text.muted',
									})}
								>
									<span>{`${lead.mediumJa} / ${lead.year}`}</span>
									<FigStamp fig="FIG.01" />
								</p>
								<SpecimenFigure
									fig="FIG.01"
									src={lead.coverUrl}
									alt={lead.coverAlt}
									width={lead.coverWidth ?? undefined}
									height={lead.coverHeight ?? undefined}
									caption={lead.title}
									loading="eager"
									annotation={lead.materialCaption}
									linkTestId="home-hero-work"
									linkData={{ slug: lead.slug }}
								/>
								<p
									lang="ja"
									className={css({
										margin: '0',
										marginBlockStart: '4',
										fontFamily: 'sans',
										fontSize: 'lg',
										fontWeight: '700',
										color: 'text.default',
									})}
								>
									{lead.title}
								</p>
								<p
									lang="ja"
									className={css({
										margin: '0',
										marginBlockStart: '2',
										fontFamily: 'sans',
										fontSize: 'md',
										lineHeight: '1.7',
										color: 'text.muted',
										maxWidth: '40em',
									})}
								>
									{lead.descriptionJa}
								</p>
								<dl
									className={css({
										margin: '0',
										marginBlockStart: '4',
										paddingBlockStart: '4',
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
											className={css({ margin: '0', marginBlockStart: '1', color: 'text.default' })}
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
											className={css({ margin: '0', marginBlockStart: '1', color: 'text.default' })}
										>
											デモ / 配布 / ソース
										</dd>
									</div>
								</dl>
								<div className={css({ marginBlockStart: '5' })}>
									<Button
										as="a"
										href={`/portfolio/${lead.slug}`}
										variant="primary"
										data-testid="home-hero-work-detail"
									>
										{`${lead.title}を詳しく見る`}
									</Button>
								</div>
							</article>
						) : null}
						<MeltyResearcher pose="observe" gaze fig="KIT.01" caption="調査員 MELTY — FIELD KIT" />
					</Stack>
				</GridItem>
			</Grid>
		</PageSection>
	);
}

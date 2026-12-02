import { css } from '../../../styled-system/css';
import {
	FigStamp,
	MeltyResearcher,
	ObservationEntry,
	SpecimenFigure,
} from '../../editorial/field-notes';
import { Button } from '../../editorial/primitives/Button';
import { EditorialIndex } from '../../editorial/primitives/EditorialIndex';
import { Stack, listResetClassName } from '../../editorial/primitives/Flow';
import { Grid, GridItem } from '../../editorial/primitives/Grid';
import { PageSection } from '../../editorial/primitives/PageSection';
import { sizeTitle } from '../../editorial/primitives/shared-styles';
import type { HomeHeroWork } from '../hero';
import { SiteMark } from '../mark';

/**
 * FieldLogHero — the home page's field-log entry (Issue #1266,
 * proposal K).
 *
 * The hero is the notebook's TODAY page: a dated observation header
 * ("FIELD LOG — 本日の観察"), the identity statement, and the day's
 * collected specimen — the selection's lead work mounted as a
 * cut-out print with tape, a FIG stamp and a margin note — with
 * Melty stationed beside it as the field researcher.
 *
 * Contracts kept from `src/home/hero.tsx` (the e2e / smoke surface):
 *   - exactly one `<h1>` on the page, accessible name `my-web-2026`
 *   - the section stays `aria-labelledby="hero-title"`
 *   - one visible `/about` link and one visible `/portfolio` link
 *     inside the section (the Issue #500 one-click contract)
 *   - `data-testid`s: `home-hero`, `home-hero-lead`,
 *     `home-hero-about`, `home-hero-portfolio`, `home-hero-work`
 *   - the section index anchors (`#explore` `#current` `#status`
 *     `#contact`) restate the sections the page publishes.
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
	works?: readonly HomeHeroWork[];
	/** ISO date (`YYYY-MM-DD`) of the log's "today" — the loader's observedAt. */
	logDate: string;
}

export function FieldLogHero({ works, logDate }: FieldLogHeroProps) {
	const [lead, ...rest] = works ?? [];
	return (
		<PageSection
			labelledBy="hero-title"
			rhythm="hero"
			hero="statement"
			name="hero"
			testId="home-hero"
		>
			<Grid template="12" gap="6">
				<GridItem span={7}>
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
							// Vision-review fix (Issue #1266 v2): the dated
							// entry header is the page's first read; `sm`
							// keeps it legible at arm's length.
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
					<h1 id="hero-title" className={css({ margin: '0' })}>
						<SiteMark className={css({ height: '20', width: 'auto' })} />
						<span className={css({ srOnly: true })}>my-web-2026</span>
					</h1>
					<p
						lang="ja"
						className={css({
							margin: '0',
							marginBlockStart: '6',
							fontFamily: 'sans',
							fontSize: sizeTitle,
							fontWeight: '700',
							lineHeight: '1.4',
							color: 'text.default',
							textWrap: 'balance',
						})}
						data-testid="home-hero-lead"
					>
						木村友亮 / samuido です。ソフトウェアを作りながら、映像やデザインも作る developer /
						creator。
					</p>
					<p
						lang="ja"
						className={css({
							margin: '0',
							marginBlockStart: '4',
							fontFamily: 'sans',
							fontSize: 'md',
							lineHeight: '1.7',
							color: 'text.default',
							textWrap: 'pretty',
						})}
					>
						After Effects 向けのツールを BOOTH で配布し、高専祭の公式サイトを作り、MV
						などの映像制作も受けてきた。今は宇部高専 制御情報工学科の4年生として、Web
						アプリを中心に制作を続けている。
					</p>
					<div className={css({ marginBlockStart: '6', display: 'flex', gap: '4' })}>
						<Button as="a" href="/about" variant="primary" data-testid="home-hero-about">
							About me
						</Button>
						<Button as="a" href="/portfolio" variant="secondary" data-testid="home-hero-portfolio">
							Portfolio
						</Button>
					</div>
				</GridItem>
				{/* The specimen rail — today's collected print, the
				    stationed researcher, the remaining collects and the
				    目次. `alignSelf: 'end'` keeps the bottom-right
				    diagonal the statement composition relies on. */}
				<GridItem span={5} start={8} className={css({ alignSelf: 'end' })}>
					<Stack gap="6">
						{lead ? (
							<div>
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
									<span>採取物 — Collected specimen</span>
									<FigStamp fig="FIG.01" />
								</p>
								<SpecimenFigure
									fig="FIG.01"
									src={lead.coverUrl}
									alt={lead.coverAlt}
									width={lead.coverWidth ?? undefined}
									height={lead.coverHeight ?? undefined}
									caption={lead.title}
									meta={lead.meta ?? undefined}
									href={`/portfolio/${lead.slug}`}
									loading="eager"
									annotation="今日の採取対象。標本シートは詳細ページ。"
									linkTestId="home-hero-work"
									linkData={{ slug: lead.slug }}
								/>
							</div>
						) : null}
						<MeltyResearcher pose="observe" gaze fig="KIT.01" caption="調査員 MELTY — FIELD KIT" />
						{rest.length > 0 ? (
							<Stack as="ul" gap="3" className={listResetClassName}>
								{rest.map((work, i) => (
									<li key={work.slug}>
										<ObservationEntry
											index={`OBS-00${i + 2}`}
											date={logDate}
											place={work.meta ?? 'Portfolio'}
											title={work.title}
											headingLevel="h3"
											href={`/portfolio/${work.slug}`}
											ctaLabel="標本シートを見る"
										/>
									</li>
								))}
							</Stack>
						) : null}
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
					</Stack>
				</GridItem>
			</Grid>
		</PageSection>
	);
}

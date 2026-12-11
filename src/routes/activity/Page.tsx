import { css } from '../../../styled-system/css';
import type { ActivityPageModel } from '../../activity/contract';
import { PageSection } from '../../editorial/primitives/blocks/PageSection.tsx';
import { SectionHeading } from '../../editorial/primitives/blocks/SectionHeading.tsx';
import { SkipLink } from '../../editorial/primitives/blocks/SkipLink.tsx';
import { Button } from '../../editorial/primitives/controls/Button.tsx';
import { Container } from '../../editorial/primitives/layout/Container.tsx';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/media/materialSymbolPaths.ts';
import {
	ledeSansLg,
	noteMonoSm,
	pageTitleFlush,
} from '../../editorial/primitives/type/shared-styles.ts';
import { CueTag, PerforationRails } from '../../editorial/screening';
import { ActivityHighlightsView } from './Highlights';
import { ActivityTimelineView } from './Timeline';

/**
 * `/activity` page composition (Issue #352; redesigned Issue #1297;
 * edited record Issue #1319; first-view protagonist Issue #1340).
 *
 * Presentation only — the assembled `ActivityPageModel` arrives
 * through the route loader (`load.ts`), which composes the GitHub
 * public projection and the public portfolio index through the
 * `src/activity` adapters. This component renders exactly what the
 * server assembled and never re-derives a fact.
 *
 * Layout (Issue #1340; re-cut Issue #1266 round-18, g01; intro
 * re-seat round-27, g01): skip link → hero → archive (the full
 * chronology, folded) → closing band. The hero IS the edited
 * layer: a short intro block that reads AT heading width (eyebrow,
 * title, two-sentence lede, cue) above the highlight band, so the
 * page opens with what the record proves — the observation window,
 * the measured contributions, the selected works' covers and the
 * newest releases — instead of the shared PageHero text block.
 * Round 27 removes the last rail: the band now runs at the full
 * container measure, the lead work's cover is unambiguously the
 * first thing the eye lands on, and the aggregate counts read as
 * the supporting row they are. The wave-2 "01 — Highlights"
 * section heading lives with the band (its copy is unchanged); the
 * archive renumbers to 01.
 *
 * Issue #1319 changes — the page stops being a raw timeline dump:
 *   - the EDITED layer leads: the observation window, the measured
 *     contributions, the editorially selected works and the newest
 *     releases — what the record proves, before the record itself
 *     (Issue #1340 moved it into the hero, unnumbered);
 *   - section 01 is the ARCHIVE: the same honest chronology as
 *     before, now folded behind a disclosure so the full record
 *     stays one click away without dominating the scroll;
 *   - release items print their repository id in mono and carry a
 *     `relatedWork` link when the assembly proved the work join.
 *
 * The honest-state vocabulary (per-source 観測中 / 未接続 / 取得失敗,
 * the empty list, the unreadable timeline) all lives inside
 * `ActivityTimelineView` / `ActivityHighlightsView` — this page only
 * frames them.
 */
export function ActivityPage({ model }: { model: ActivityPageModel }) {
	return (
		<>
			<SkipLink />
			{/* Issue #1340 — the entry is the edited record itself
			    (`data-led` + media, hero-protagonist-vocabulary §3.4):
			    the title rail on the left, the highlight band on the
			    right. NOT PageHero — the protagonist is the data. */}
			<PageSection
				rhythm="hero"
				labelledBy="activity-hero-title"
				// Issue #1266 round-3 (g01) — the hero's bottom beat
				// shrinks so the eye travels from the edited record
				// straight into the archive's recent strip instead of
				// crossing a full body beat of empty paper.
				className={css({ paddingBlockEnd: { base: '10', lg: '16' } })}
			>
				<Container>
					{/* Issue #1266 round-27 (g01) — the intro reads AT
					    heading width, not down a thin rail beside the
					    band: one short block carries eyebrow → title →
					    lede → cue, so the first fix of the eye is the
					    page's name and then, unopposed, the highlight
					    band below — the representative work is the
					    opening's protagonist at full container measure
					    (twelve tracks, not the old nine beside a
					    three-track rail). The aggregate counts and the
					    contribution ledger receive it from below inside
					    `ActivityHighlightsView`; the selection hands
					    off to the archive through the cue order
					    (Screening log → Showtimes ledger). */}
					<div className={css({ maxWidth: '44rem', minWidth: '0' })}>
						{/* The rail eyebrow reuses the shared mono base
						    (`noteMonoSm`) plus the hero rail's margin and
						    tracking — `PageHero`'s computed style without
						    re-declaring its literal (C-7). */}
						<p
							className={css({
								...noteMonoSm,
								margin: '0',
								letterSpacing: '0.04em',
							})}
						>
							my-web-2026 · /activity
						</p>
						<h1 id="activity-hero-title" className={css(pageTitleFlush, { marginBlockStart: '4' })}>
							活動の記録 / Activity
						</h1>
						<p
							className={css(ledeSansLg, {
								marginBlockStart: '6',
								textWrap: 'pretty',
								maxWidth: '36rem',
							})}
						>
							GitHub のリリースと Portfolio
							の公開作品を編集した活動記録です。冒頭の代表作と計測値、その下のアーカイブが全記録を日付順に保管します。
						</p>
						{/* Issue #1266 design expansion — the log's cue
						    marker: tonight's programme, reel one. */}
						<CueTag
							index={1}
							label="Screening log"
							timecodeSeed={42}
							className={css({ marginBlockStart: '8' })}
						/>
					</div>
					<div className={css({ marginBlockStart: '12', minWidth: '0' })}>
						<SectionHeading
							id="activity-highlights-heading"
							eyebrow="Highlights"
							title="この活動が示すこと"
							titleEn="The edited record"
							description="生の時系列を読む前に、この記録が実際に観測・計測したことだけを編集して置きます。数値は GitHub の観測スナップショット、作品は Portfolio の editorial selection、リリースは記録済みのイベントです。"
							variant="default"
						/>
						{/* The edited record is the reel itself: the
						    highlight band runs through sprocket rails
						    like a strip of film (Issue #1266 design
						    expansion). */}
						<PerforationRails className={css({ marginBlockStart: '10' })}>
							<ActivityHighlightsView highlights={model.highlights} />
						</PerforationRails>
					</div>
				</Container>
			</PageSection>
			<main id="main">
				<PageSection
					labelledBy="activity-archive-heading"
					name="archive"
					testId="activity-page"
					// Issue #1266 round-3 (g01) — the archive opens on
					// the recent strip, so its top beat tightens: the
					// accumulation must be visible early, not one
					// closed line after a void.
					className={css({ paddingBlockStart: { base: '8', lg: '12' } })}
				>
					{/* The archive is the showtimes ledger — the booth's
					    second cue (Issue #1266 design expansion). */}
					<CueTag
						index={2}
						label="Showtimes ledger"
						timecodeSeed={43}
						className={css({ marginBlockEnd: '4' })}
					/>
					<SectionHeading
						id="activity-archive-heading"
						eyebrow="01 — Archive"
						title="時系列アーカイブ"
						description="GitHub のリリースイベントと公開・掲載中の Portfolio 作品の全記録を、日付の新しい順に保管しています。冒頭の直近の記録に続き、展開すると年 → 月 → 行の三段構成で全件を読めます。日付は各ソースが記録した値だけを使い、作品は期間ラベルをそのまま表示します。"
						variant="default"
					/>
					<div className={css({ marginBlockStart: '8' })}>
						<ActivityTimelineView timeline={model.timeline} />
					</div>
				</PageSection>
				{/* Issue #1297 — the closing band: the archive ends with a
				    next step instead of dead-ending at the last row. */}
				<PageSection
					labelledBy="activity-closing-heading"
					rhythm="closing"
					tone="inverse"
					separator
					name="contact"
				>
					<SectionHeading
						id="activity-closing-heading"
						eyebrow="02 — Next"
						title="この活動について話す"
						titleEn="Keep in touch"
						description="記録の元データは作品ページと現在地の記録にも展開しています。仕事の相談や掲載の訂正はお問い合わせページの連絡先からどうぞ。"
						variant="spread"
					>
						<Button as="a" href="/contact" variant="primary">
							<span lang="ja">Contact を見る</span>
							<MaterialSymbol d={ARROW_FORWARD_PATH} size={18} />
						</Button>
					</SectionHeading>
				</PageSection>
			</main>
		</>
	);
}

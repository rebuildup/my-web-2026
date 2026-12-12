import { css } from '../../../styled-system/css';
import type { ActivityPageModel } from '../../activity/contract';
import { FieldSection, MarginSketch, SpecimenSheet, StampMark } from '../../editorial/field-notes';
import { PageSection } from '../../editorial/primitives/blocks/PageSection.tsx';
import { SectionHeading } from '../../editorial/primitives/blocks/SectionHeading.tsx';
import { SkipLink } from '../../editorial/primitives/blocks/SkipLink.tsx';
import { Button } from '../../editorial/primitives/controls/Button.tsx';
import { Container } from '../../editorial/primitives/layout/Container.tsx';
import { Grid, GridItem } from '../../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/media/materialSymbolPaths.ts';
import {
	ledeSansLg,
	noteMonoSm,
	pageTitleFlush,
} from '../../editorial/primitives/type/shared-styles.ts';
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
 * Layout (Issue #1340): skip link → hero → archive (the full
 * chronology, folded) → closing band. The hero IS the edited
 * layer: a narrow title rail beside the highlight band, so the
 * page opens with what the record proves — the observation window,
 * the measured contributions, the selected works' covers and the
 * newest releases — instead of the shared PageHero text block.
 * The wave-2 "01 — Highlights" section heading moved into the hero
 * (its copy is unchanged); the archive renumbers to 01.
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
			<PageSection rhythm="hero" hero="statement" labelledBy="activity-hero-title">
				<Container>
					{/* Issue #1266 wave 4 — the expedition journal's first
					    view. Design-fix round (Issue #1266): the contour
					    rings used to cross the lede and the highlights
					    panel; `MarginSketch` reroutes the same surveyor's
					    traverse through the page margins only. The
					    highlight band still mounts on a taped specimen
					    sheet, and the entry stamp names the chapter. */}
					<div
						className={css({
							position: 'relative',
							// Round-5 review (Issue #1266): the traverse's
							// side runs sit at ~2–4 % and ~95–98 % of this
							// box, which at `xl` still landed ON the
							// content — the left gutter crossed the
							// heading/lede rail and the right run crossed
							// the repository figures and work thumbnails.
							// The sketch is `inset: 0` on the PADDING box,
							// so `paddingInline` shrinks only the grid:
							// the frame keeps its full measure while the
							// content steps in `16` (64 px) on each side —
							// the hand-drawn border now rides the plate's
							// margin, never the ink. Rendered only where
							// the sketch itself renders (`xl`+).
							paddingBlockEnd: { base: '0', xl: '24' },
							paddingInline: { base: '0', xl: '16' },
						})}
					>
						<MarginSketch />
						<Grid template="12" gap="6" columnGap={{ base: '4', lg: '6' }}>
							<GridItem span={{ base: 12, lg: 4 }} className={css({ minWidth: '0' })}>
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
									FIELD LOG — CH.00 · /activity · expedition journal{' '}
									<StampMark rotate={-3}>Log</StampMark>
								</p>
								<h1
									id="activity-hero-title"
									className={css(pageTitleFlush, { marginBlockStart: '4' })}
								>
									活動の記録 / Activity
								</h1>
								<p className={css(ledeSansLg, { marginBlockStart: '6', textWrap: 'pretty' })}>
									GitHub のリリースと Portfolio
									の公開作品を一つの記録に編集したページです。冒頭のハイライトが観測窓の計測値・選定作品・直近のリリースを示し、その下のアーカイブが全記録を日付順に保管します。各項目はソースが記録した日付だけを表示し、日付が分からない項目に日付を補いません。
								</p>
							</GridItem>
							<GridItem span={{ base: 12, lg: 8 }} className={css({ minWidth: '0' })}>
								<SectionHeading
									id="activity-highlights-heading"
									eyebrow="Highlights"
									title="この活動が示すこと"
									titleEn="The edited record"
									description="生の時系列を読む前に、この記録が実際に観測・計測したことだけを編集して置きます。数値は GitHub の観測スナップショット、作品は Portfolio の editorial selection、リリースは記録済みのイベントです。"
									variant="default"
								/>
								<div className={css({ marginBlockStart: '10' })}>
									<ActivityHighlightsView highlights={model.highlights} />
								</div>
							</GridItem>
						</Grid>
					</div>
				</Container>
			</PageSection>
			<main id="main">
				{/* Issue #1266 wave 4 — the archive is the journal's
				    bound volume: a `FieldSection` chapter heading over a
				    taped `SpecimenSheet` that mounts the folded
				    chronology, with the sheet's own plate stamp. */}
				<FieldSection
					labelledBy="activity-archive-heading"
					name="archive"
					testId="activity-page"
					eyebrow="CH.01 — Field log"
					title="時系列アーカイブ"
					titleEn="Timeline archive"
					description="GitHub のリリースイベントと公開・掲載中の Portfolio 作品の全記録を、日付の新しい順に畳んで保管しています。展開すると年 → 月 → 行の三段構成で全件を読めます。日付は各ソースが記録した値だけを使い、作品は期間ラベルをそのまま表示します。"
					fig="FIG.02"
				>
					<div className={css({ marginBlockStart: '10' })}>
						<SpecimenSheet eyebrow="JOURNAL — FULL RECORD" meta="日付順" fig="PLATE.02" tape="both">
							<ActivityTimelineView timeline={model.timeline} />
						</SpecimenSheet>
					</div>
				</FieldSection>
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
						description="記録の元データは作品詳細ページと現在地の記録にも展開しています。仕事の相談・掲載の訂正はお問い合わせページの連絡先からどうぞ。"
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

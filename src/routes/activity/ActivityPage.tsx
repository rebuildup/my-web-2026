import { css } from '../../../styled-system/css';
import type { ActivityPageModel } from '../../activity/contract';
import { Button } from '../../editorial/primitives/Button';
import { Container } from '../../editorial/primitives/Container';
import { Grid, GridItem } from '../../editorial/primitives/Grid';
import { MaterialSymbol } from '../../editorial/primitives/MaterialSymbol';
import { PageSection } from '../../editorial/primitives/PageSection';
import { SectionHeading } from '../../editorial/primitives/SectionHeading';
import { SkipLink } from '../../editorial/primitives/SkipLink';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/material-symbol-paths';
import {
	ledeSansLg,
	noteMonoSm,
	pageTitleFlush,
	spatialActorCross,
	spatialActorTrailHigh,
	spatialExitSprite,
	spatialOrbitNote,
} from '../../editorial/primitives/shared-styles';
import {
	GrainOverlay,
	MeltyActor,
	MeltySprite,
	OrbitLabel,
	SpatialRail,
	SpatialReveal,
	SpatialSection,
	SpatialStage,
	SpatialTicker,
} from '../../editorial/spatial';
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
	// Issue #1392 — the archive's ledger, printed as the wave-4
	// ticker: the newest recorded titles, bounded so the band stays
	// a strip. Every name here is already published by the timeline
	// below; the ticker is chrome, never a second source of truth.
	const tickerItems = model.timeline.items.map((item) => item.title).slice(0, 24);
	return (
		<>
			<SkipLink />
			{/* Issue #1340 — the entry is the edited record itself
			    (`data-led` + media, hero-protagonist-vocabulary §3.4):
			    the title rail on the left, the highlight band on the
			    right. NOT PageHero — the protagonist is the data.

			    Issue #1392 — the wave-4 spatial frame wraps the SAME
			    composition: the highlight band keeps its protagonist
			    (the edited record IS the answer) and the grammar adds
			    the A.xx spine stations, the archive ticker, the Melty
			    traverse and the inverse closing ribbon. */}
			<SpatialStage interior>
				<SpatialRail />
				<GrainOverlay />
				<SpatialSection
					station={{ code: 'A.00', label: 'RECORD', no: '/ EDITED' }}
					className={css({ position: 'relative' })}
				>
					<OrbitLabel className={css(spatialOrbitNote)}>
						{model.timeline.items.length} records · merged at request time
					</OrbitLabel>
					<SpatialReveal>
						<PageSection rhythm="hero" labelledBy="activity-hero-title">
							<Container>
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
											my-web-2026 · /activity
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
							</Container>
						</PageSection>
					</SpatialReveal>
					<MeltyActor
						schedule={[
							{ until: 0.5, strip: 'look' },
							{ until: 1, strip: 'peek' },
						]}
						width={105}
						height={114}
						className={css(spatialActorTrailHigh)}
					/>
				</SpatialSection>
				{tickerItems.length > 0 ? (
					<SpatialTicker
						items={tickerItems}
						label={`ARCHIVE — ${model.timeline.items.length} RECORDS`}
					/>
				) : null}
				<main id="main">
					<SpatialSection station={{ code: 'A.01', label: 'ARCHIVE', no: '/ FULL LOG' }}>
						<SpatialReveal>
							<PageSection
								labelledBy="activity-archive-heading"
								name="archive"
								testId="activity-page"
							>
								<SectionHeading
									id="activity-archive-heading"
									eyebrow="01 — Archive"
									title="時系列アーカイブ"
									description="GitHub のリリースイベントと公開・掲載中の Portfolio 作品の全記録を、日付の新しい順に畳んで保管しています。展開すると年 → 月 → 行の三段構成で全件を読めます。日付は各ソースが記録した値だけを使い、作品は期間ラベルをそのまま表示します。"
									variant="default"
								/>
								<div className={css({ marginBlockStart: '10' })}>
									<ActivityTimelineView timeline={model.timeline} />
								</div>
							</PageSection>
						</SpatialReveal>
						<MeltyActor
							schedule={[
								{ until: 0.5, strip: 'run-right' },
								{ until: 1, strip: 'idle' },
							]}
							width={100}
							height={109}
							className={css(spatialActorCross)}
						/>
					</SpatialSection>
					{/* Issue #1297 — the closing band: the archive ends with a
					    next step instead of dead-ending at the last row.
					    Issue #1392 restages it as the spatial exit gate. */}
					<SpatialSection
						station={{ code: 'A.02', label: 'EXIT', no: '/ GATE', tone: 'inverse' }}
						ribbon={{ tone: 'inverse', overlap: '-160px', height: '260px' }}
						className={css({ position: 'relative' })}
					>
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
								description="記録の元データは portfolio の case study と現在地の記録にも展開しています。仕事の相談・掲載の訂正は contact の verified channel からどうぞ。"
								variant="spread"
							>
								<Button as="a" href="/contact" variant="primary">
									<span lang="ja">Contact を見る</span>
									<MaterialSymbol d={ARROW_FORWARD_PATH} size={18} />
								</Button>
							</SectionHeading>
							<MeltySprite
								strip="wave"
								width={110}
								height={120}
								className={css(spatialExitSprite)}
							/>
						</PageSection>
					</SpatialSection>
				</main>
			</SpatialStage>
		</>
	);
}

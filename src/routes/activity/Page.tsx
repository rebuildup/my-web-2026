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
import { PinnedArtifact } from '../../editorial/workshop/artifact.tsx';
import { WorkshopInk } from '../../editorial/workshop/ink.tsx';
import { Corkboard } from '../../editorial/workshop/surfaces/shelf.tsx';
import { workshopTextures } from '../../editorial/workshop/surfaces/textures.ts';
import {
	ActivityLatestEntries,
	ActivityLeadRecord,
	ActivityTimelineView,
	pickActivityLeadRecord,
} from './Timeline';
import { ActivityHighlightsView } from './highlights/Band.tsx';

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
	// Issue #1266 round-5 — the record flow marks the same entries the
	// highlight band selected: release items by id, works by their
	// `portfolio:<slug>` timeline id (the id grammar `sources.ts`
	// owns). The strip only READS the set; it derives nothing.
	const markedIds = new Set<string>([
		...model.highlights.releases.map((item) => item.id),
		...model.highlights.works.map((work) => `portfolio:${work.slug}`),
	]);
	// Issue #1266 round-6 — the page opens on ONE representative
	// record (the freshest highlight-picked work with a cover); the
	// latest-entries strip below excludes it so the same record is
	// never printed twice in one view.
	const leadRecord = pickActivityLeadRecord(model.timeline, model.highlights);
	const leadExcludeIds = leadRecord ? new Set([leadRecord.id]) : undefined;
	return (
		<>
			<SkipLink />
			{/* Issue #1340 — the entry is the edited record itself
			    (`data-led` + media, hero-protagonist-vocabulary §3.4):
			    the title rail on the left, the highlight band on the
			    right. NOT PageHero — the protagonist is the data. */}
			{/* Issue #1266 (Proposal L) — the record is kept on the
			    workshop's logbook paper: graph grid under the entry. */}
			<PageSection
				rhythm="hero"
				hero="statement"
				labelledBy="activity-hero-title"
				className={css({
					backgroundColor: 'workshop.paper',
					backgroundImage: workshopTextures.graph,
					backgroundSize: '24px 24px',
				})}
			>
				<Container>
					{/* Issue #1266 round-5 review — the record flow used to
					    share the hero's right column with the title rail, so
					    the chronology read as a thin strip beside the h1.
					    The intro keeps its measure; the timeline now runs
					    the section's full width UNDER it — year → month →
					    row, milestone works large, plain rows short — and
					    the highlight band follows as the record's
					    supplement, still inside the same entry. */}
					<div className={css({ maxWidth: '44rem' })}>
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
						<p className={css(ledeSansLg, { marginBlockStart: '6', textWrap: 'pretty' })}>
							GitHub のリリースと Portfolio
							の公開作品を一つの記録に編集したページです。冒頭に代表の記録を一件大きく掲げ、続く最新記録が日付の新しい順に流れ、その下のハイライトが観測窓の計測値・選定作品・直近のリリースを補足し、アーカイブが全記録を日付順に保管します。各項目はソースが記録した日付だけを表示し、日付が分からない項目に日付を補いません。
						</p>
					</div>
					<div className={css({ marginBlockStart: '10' })}>
						{/* Issue #1266 round-6 — the record's protagonist:
						    one representative entry, large, with its cover
						    and the context the sources recorded. */}
						<ActivityLeadRecord timeline={model.timeline} highlights={model.highlights} />
					</div>
					<div className={css({ marginBlockStart: '10' })}>
						{/* Issue #1266 round-4 — the record flow leads: the
						    archive's newest entries are readable in the first
						    view (dates as the axis, top-down), and the
						    aggregate stats + selected works that used to
						    carry the whole hero now sit UNDER the record as
						    its supplements. Round-5 widened the strip to the
						    section's full measure and marks the highlight
						    band's picks inside it. */}
						<ActivityLatestEntries
							timeline={model.timeline}
							markedIds={markedIds}
							excludeIds={leadExcludeIds}
						/>
					</div>
					<div className={css({ marginBlockStart: '10' })}>
						<SectionHeading
							id="activity-highlights-heading"
							eyebrow="Highlights"
							title="この活動が示すこと"
							titleEn="The edited record"
							description="最新の記録を補足する編集レイヤーです。観測窓の計測値・選定作品・直近のリリース — この記録が実際に観測・計測したことだけを置きます。数値は GitHub の観測スナップショット、作品は Portfolio の editorial selection、リリースは記録済みのイベントです。"
							variant="default"
						/>
						{/* Issue #1266 — the highlights are the evidence
						    pinned up: what the record proves hangs on
						    the cork wall beside the title rail. */}
						<Corkboard>
							<ActivityHighlightsView highlights={model.highlights} />
						</Corkboard>
					</div>
				</Container>
			</PageSection>
			<main id="main">
				{/* Issue #1266 — the archive is the workshop's record
				    shelf: pale wood under the folded chronology, same
				    backing the portfolio archive uses. */}
				<PageSection
					labelledBy="activity-archive-heading"
					name="archive"
					testId="activity-page"
					className={css({
						backgroundColor: 'workshop.benchPale',
						backgroundImage: workshopTextures.woodPale,
						backgroundSize: '240px 120px',
					})}
				>
					<WorkshopInk>
						<SectionHeading
							id="activity-archive-heading"
							eyebrow="01 — Archive"
							title="時系列アーカイブ"
							description="GitHub のリリースイベントと公開・掲載中の Portfolio 作品の全記録を、日付の新しい順に畳んで保管しています。展開すると年 → 月 → 行の三段構成で全件を読めます。日付は各ソースが記録した値だけを使い、作品は期間ラベルをそのまま表示します。"
							variant="default"
						/>
						<div className={css({ marginBlockStart: '10' })}>
							{/* Issue #1266 (Proposal L) — the archive is the
							    bench journal: the folded chronology is one
							    bound record book clipped to the shelf,
							    work orders inside. */}
							<PinnedArtifact fastener="clip" tilt={-0.5} tone="paperShade">
								<ActivityTimelineView timeline={model.timeline} markedIds={markedIds} />
							</PinnedArtifact>
						</div>
					</WorkshopInk>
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
						description="記録の元データはポートフォリオや現在地の記録にも展開しています。制作の相談や掲載内容の訂正は、お問い合わせページからご連絡ください。"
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

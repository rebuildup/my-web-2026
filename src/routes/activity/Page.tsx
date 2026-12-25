import { css } from '../../../styled-system/css';
import type { ActivityTimeline } from '../../activity/contract.ts';
import { SkipLink } from '../../editorial/primitives/blocks/SkipLink.tsx';
import { PageHero } from '../../editorial/primitives/blocks/scaffold/PageHero.tsx';
import { PageSection } from '../../editorial/primitives/blocks/scaffold/PageSection.tsx';
import { SectionHeading } from '../../editorial/primitives/blocks/scaffold/SectionHeading.tsx';
import { Button } from '../../editorial/primitives/controls/Button.tsx';
import { Panel } from '../../editorial/primitives/feedback/Panel.tsx';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/media/materialSymbolPaths.ts';
import { bodySansMd } from '../../editorial/primitives/type/shared-styles.ts';
import {
	ActivityArchive,
	ActivityRecent,
	ActivityTimelineStateBlock,
	RECENT_COUNT,
} from './Timeline.tsx';

/**
 * `/activity` page composition (Issue #352; redesigned Issues #1297,
 * #1567).
 *
 * Presentation only — the assembled `ActivityTimeline` arrives
 * through the route loader (`load.ts`), which composes the GitHub
 * public projection and the public portfolio index through the
 * `src/activity` adapters. This component renders exactly what the
 * server assembled and never re-derives a fact.
 *
 * Issue #1567 round 4 — 近況 is the protagonist, the archive is
 * under the reader's control
 * ----------------------------------------------------------------
 * The reading purpose of this page is one question: what has this
 * person published lately, and where can I see it. The round-4 audit
 * found two defects: a colored hero plus TWO synonymous description
 * lines pushed the page's subject below the fold line, and 74
 * same-type rows on one axis (PC 7654px / SP 17191px) gave the
 * chronology no scanability and no way to control exploration. So
 * the populated page now reads in this order:
 *
 *   1. the hero states the page's honesty rule ONCE (recorded dates
 *      only, no interpolation) — the single intro, as accepted in
 *      the previous round;
 *   2. 近況 — the protagonist block: the latest `RECENT_COUNT` items
 *      on the timeline axis, feature entry first. Fixed content; no
 *      control appears before the reader's question is answered;
 *   3. これまでの活動 — the history BEFORE the 近況 window under
 *      selection: 年 / 区分 FilterChips and pagination at
 *      `ARCHIVE_PAGE_SIZE`. The archive's domain is
 *      `items.slice(RECENT_COUNT)`, so the unfiltered first page no
 *      longer repeats the five rows 近況 just showed (2026-12-25
 *      audit); every item still appears exactly once across the two
 *      blocks, and the section is omitted entirely when the whole
 *      history fits inside 近況. The panel's kind-count header stays
 *      visible while the per-source 観測状態 strip folds into a
 *      disclosure, so provenance survives every filtered view without
 *      pushing the list down;
 *   4. the page CLOSES on the next action (contact) on the Home
 *      card face.
 *
 * The honest-state vocabulary (per-source 観測中 / 未接続 / 取得失敗,
 * the empty list, the unreadable timeline) all lives inside
 * `ActivityTimelineStateBlock` — this page only frames it.
 */

const closingTitleClassName = css({
	fontFamily: 'heading',
	fontSize: 'xl',
	fontWeight: '700',
	letterSpacing: '-0.01em',
	color: 'text.default',
	margin: '0',
});

const closingBodyClassName = css({ ...bodySansMd, marginBlockStart: '2' });

const closingLayoutClassName = css({
	display: 'flex',
	flexWrap: 'wrap',
	alignItems: 'center',
	justifyContent: 'space-between',
	gap: '4',
});

const closingCopyClassName = css({
	minWidth: '0',
});

export function ActivityPage({ timeline }: { timeline: ActivityTimeline }) {
	const populated = timeline !== null && timeline.items.length > 0;
	return (
		<>
			<SkipLink />
			<PageHero
				labelledBy="activity-hero-title"
				eyebrow="my-web-2026 · /activity"
				title="活動記録"
				titleEn="Activity"
				description="GitHub のリリース、公開された記事、Portfolio の公開作品を一つの時系列にまとめた読み取り専用の一覧です。各項目はソースが記録した日付だけを表示し、日付が分からない項目に日付を補いません。"
			/>
			<main id="main">
				{populated ? (
					<>
						<PageSection
							labelledBy="activity-recent-heading"
							containerVariant="default"
							testId="activity-page"
						>
							<SectionHeading
								id="activity-recent-heading"
								title="近況"
								description={`公開日の新しい ${RECENT_COUNT} 件です。`}
							/>
							<div className={css({ marginBlockStart: '6' })}>
								<ActivityRecent timeline={timeline} />
							</div>
						</PageSection>
						{/* The archive's domain starts AFTER the 近況 window
						    (`Timeline.tsx` slices `RECENT_COUNT`), so a history
						    that fits inside 近況 has no archive to show —
						    rendering an empty panel would be noise. */}
						{timeline.items.length > RECENT_COUNT ? (
							<PageSection labelledBy="activity-archive-heading" containerVariant="default">
								<SectionHeading id="activity-archive-heading" title="これまでの活動" />
								<div className={css({ marginBlockStart: '6' })}>
									<ActivityArchive timeline={timeline} />
								</div>
							</PageSection>
						) : null}
					</>
				) : (
					<PageSection
						labelledBy="activity-timeline-heading"
						containerVariant="default"
						testId="activity-page"
					>
						<SectionHeading id="activity-timeline-heading" title="公開アクティビティ" />
						<div className={css({ marginBlockStart: '6' })}>
							{/* The unreadable / empty state block keeps the
							            subtle surface and the per-source 観測行 —
							            a failed source never reads as "no
							            activity" (Issue #1522 DS-3 §4.4). */}
							<ActivityTimelineStateBlock timeline={timeline} />
						</div>
					</PageSection>
				)}
				{/* Issue #1297 — the closing band: the archive ends with a
				    next step instead of a dead end (contact / portfolio).
				    Issue #1567 — the CTA is an operation, so it sits on the
				    Home card face (a white rounded Panel) instead of a
				    full-bleed inverse plate. */}
				<PageSection
					labelledBy="activity-closing-heading"
					containerVariant="default"
					rhythm="closing"
					name="contact"
				>
					<Panel variant="surface" padding="6">
						<div className={closingLayoutClassName}>
							<div className={closingCopyClassName}>
								{/*
								 * The card's title is copy INSIDE the padded panel, not a
								 * section title on the reading measure — an `h2` would sit
								 * `padding="6"` off the key line (layout:check measures every
								 * visible h2). The section's landmark name still resolves to
								 * this element through `aria-labelledby`.
								 */}
								<p id="activity-closing-heading" className={closingTitleClassName}>
									この活動について話す
								</p>
								<p className={closingBodyClassName}>
									仕事の相談や掲載内容の訂正は、Contact ページの連絡先からどうぞ。
								</p>
							</div>
							<Button as="a" href="/contact" variant="primary">
								<span lang="ja">Contact を見る</span>
								<MaterialSymbol d={ARROW_FORWARD_PATH} size={18} />
							</Button>
						</div>
					</Panel>
				</PageSection>
			</main>
		</>
	);
}

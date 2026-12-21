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
import { ActivityTimelineView } from './Timeline.tsx';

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
 * Issue #1567 round 4 — the activity is the protagonist
 * ----------------------------------------------------------------
 * The reading purpose of this page is one question: what has this
 * person published lately, and where can I see it. The round-4 audit
 * found the previous cut made the reader climb a colored hero band
 * plus TWO synonymous description lines before the timeline Panel
 * appeared — the page's subject was not the first thing readable.
 * So the composition now states the page's honesty rule ONCE, in
 * the hero (the same single place Home states its own page
 * purpose), and the chronology section heading carries NO
 * description line of its own: the section title hands straight to
 * the timeline Panel, whose own context header (per-source 観測状態
 * + kind counts) is the only introduction the diagram needs.
 *
 * The honest-state vocabulary (per-source 観測中 / 未接続 / 取得失敗,
 * the empty list, the unreadable timeline) all lives inside
 * `ActivityTimelineView` — this page only frames it.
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
	maxWidth: '{sizes.measure}',
	minWidth: '0',
});

export function ActivityPage({ timeline }: { timeline: ActivityTimeline }) {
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
				<PageHero
					labelledBy="activity-hero-title"
					containerVariant="default"
					eyebrow="my-web-2026 · /activity"
					title="活動タイムライン / Activity"
					description="GitHub のリリース、公開された記事、Portfolio の公開作品を一つの時系列にまとめた読み取り専用の一覧です。各項目はソースが記録した日付だけを表示し、日付が分からない項目に日付を補いません。"
				/>
				<PageSection
					labelledBy="activity-timeline-heading"
					containerVariant="default"
					testId="activity-page"
				>
					<SectionHeading id="activity-timeline-heading" title="公開アクティビティ" />
					<div className={css({ marginBlockStart: '6' })}>
						<ActivityTimelineView timeline={timeline} />
					</div>
				</PageSection>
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
								<h2 id="activity-closing-heading" className={closingTitleClassName}>
									この活動について話す
								</h2>
								<p className={closingBodyClassName}>
									仕事の相談・掲載の訂正は contact の verified channel からどうぞ。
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

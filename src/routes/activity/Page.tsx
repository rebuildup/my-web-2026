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
 * Issue #1567 — the page as one composition (round-3/4 rules)
 * ----------------------------------------------------------------
 * The reading purpose of this page is one question: what has this
 * person published lately, and where can I see it. So the page
 * answers it in that order:
 *
 *   - the HERO band keeps the Home tone (recessed sunken band, the
 *     800px reading measure) and states the page's honesty rule once
 *     (recorded dates only, no interpolation);
 *   - the chronology section hands the section heading's right side
 *     to nothing and puts the whole axis inside ONE white rounded
 *     Panel (`ActivityTimelineView`) — the timeline is a diagram on
 *     a card, with the most recent entry as its feature row, not a
 *     text pile on the page ground;
 *   - the page CLOSES on the next action: a white Panel pairing the
 *     "talk about this" invitation with the contact button — the
 *     closing CTA is an operation, so it earns the card face instead
 *     of a full-bleed inverse plate.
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
					<SectionHeading
						id="activity-timeline-heading"
						title="公開アクティビティ"
						description="GitHub のリリース、公開記事、公開作品を、各ソースが記録した日付の新しい順に並べます。"
					/>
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
									タイムラインの元データは portfolio の case study
									と現在地の記録にも展開しています。仕事の相談・掲載の訂正は contact の verified
									channel からどうぞ。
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

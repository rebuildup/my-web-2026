import { createFileRoute } from '@tanstack/react-router';
import { css } from '../../styled-system/css';
import { PublicNav } from '../editorial/menu';
import { breadcrumbsChrome } from '../editorial/menu/Breadcrumbs.styles.ts';
import { BreadcrumbJsonLd, Breadcrumbs } from '../editorial/menu/Breadcrumbs.tsx';
import { PageSection } from '../editorial/primitives/blocks/PageSection.tsx';
import { SectionHeading } from '../editorial/primitives/blocks/SectionHeading.tsx';
import { Button } from '../editorial/primitives/controls/Button.tsx';
import { TextLink } from '../editorial/primitives/feedback/TextLink.tsx';
import { MaterialSymbol } from '../editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../editorial/primitives/media/materialSymbolPaths.ts';
import {
	GrainOverlay,
	ReelProgress,
	SceneBreak,
	ScreeningAttractBand,
} from '../editorial/screening';
import { GITHUB_PROJECT_ID_PREFIX } from '../home/feed/live/state.ts';
import { CurrentProjects, currentProjectsSummary } from '../home/now/CurrentProjects.tsx';
import { formatRelativeDay } from '../home/now/data/derive.ts';
import type { CurrentProjectRecord } from '../home/now/data/types.ts';
import { NowHero } from './now/Opening.tsx';
import { getNowRouteData } from './now/load';

/**
 * `/now` — the "current activity" page (Issue #1108, ADR-0022 C-8;
 * redesigned Issue #1297; restructured Issue #1316).
 *
 * The page's job is to say what the owner is focused on NOW —
 * current work, direction, and evidence — not to dump a measurement
 * log. Issue #1316 rebuilt the composition around that job, and
 * Issue #1340 (epic #1266 wave 3) moves the answer into the FIRST
 * VIEW itself:
 *
 *   hero — `NowHero`: the page title rail beside the single
 *        protagonist scene (`NowProtagonist` — the first 主軸
 *        record's cover, summary, progress facts and detail links
 *        on a raised plate, `src/routes/now/focus.ts` +
 *        `src/routes/now/NowFocus.tsx`). Round-22 (g04) reduced the
 *        hero to this ONE scene: the round-19 roster and pulse
 *        boards repeated, at hero scale, what the enumerations
 *        below already publish.
 *   01 — 名付けたプロジェクト. The full named enumeration, grouped
 *        by weight level — the complete record, unchanged.
 *   02 — GitHub で観測されたリポジトリ. The measured `gh-*` records,
 *        ranked by window contribution, with a pointer to `/activity`
 *        for the whole timeline.
 *   03 — closing CTA band, same convention as the other entries.
 *
 * The partition key is still the `gh-` id namespace
 * (`GITHUB_PROJECT_ID_PREFIX`): every published record lands in
 * exactly one enumeration, so sections 01 + 02 still cover the full
 * published set and the hero summary count stays honest.
 *
 * Data obligations are unchanged where they matter: the records come
 * from `getCurrentProjects` (committed artefacts, no request-time
 * fetch). The focus band's covers are the ONE runtime read — the
 * portfolio public server function, resolved fail-soft in
 * `src/routes/now/load.ts` so a cover can never take the page down.
 *
 * Chrome convention matches `/links` and `/contact`: `PublicNav` /
 * `Breadcrumbs` / `BreadcrumbJsonLd` are mounted explicitly.
 * Deliberately NOT in `PUBLIC_NAV_ITEMS`; it is reached from the
 * home section's "see all" link (same class as `/links`,
 * `/keyboard`, `/projects/dotfiles`).
 */
export const Route = createFileRoute('/now')({
	loader: () => getNowRouteData(),
	head: () => {
		const title = '現在地 / Where I am now — rebuildup.dev';
		const description =
			'続けているプロジェクトと、最近動いたリポジトリ。いま注力しているものから、値の出所（手書き / git / GitHub）まで掲載しています。';
		const url = 'https://rebuildup.dev/now';
		return {
			meta: [
				{ charSet: 'utf-8' },
				{ name: 'viewport', content: 'width=device-width, initial-scale=1' },
				{ title },
				{ name: 'description', content: description },
				{ property: 'og:type', content: 'website' },
				{ property: 'og:title', content: title },
				{ property: 'og:description', content: description },
				{ property: 'og:url', content: url },
			],
			links: [{ rel: 'canonical', href: url }],
		};
	},
	component: NowRoute,
});

const summaryClassName = css({
	fontFamily: 'mono',
	fontSize: 'sm',
	fontVariantNumeric: 'tabular-nums',
	color: 'text.muted',
	margin: '0',
});

const sectionBodyClassName = css({ marginBlockStart: '10' });

const observedFooterClassName = css({ marginBlockStart: '8' });

/* Issue #1266 design-fix round 17 (g04) — the GitHub chapter's head
   strip: the observation period and the freshest activity day are
   chapter-level facts, so they are read ONCE at the chapter head
   instead of being re-scanned on every ledger row. Mono, tabular,
   muted — a caption for the register below, never a second ledger. */
const observedHeadClassName = css({
	display: 'flex',
	flexWrap: 'wrap',
	alignItems: 'baseline',
	columnGap: '6',
	rowGap: '2',
	margin: '0',
	marginBlockEnd: '8',
	fontFamily: 'mono',
	fontSize: 'sm',
	fontVariantNumeric: 'tabular-nums',
	color: 'text.muted',
});

const observedHeadLabelClassName = css({ letterSpacing: '0.04em' });

const observedHeadValueClassName = css({ color: 'text.default' });

/* Issue #1266 round-23 (g04) — the sub-register markers inside the
   observed chapter: the recently-moved shelf and the full ledger
   announce themselves in the same mono cue grammar the chapter
   head uses, so the density change reads before any row does. */
const observedSubHeadClassName = css({
	margin: '0',
	marginBlockStart: '8',
	marginBlockEnd: '4',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.14em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

/** The GitHub-observed half of the published list (`gh-*` ids). */
function isGithubObserved(record: CurrentProjectRecord): boolean {
	return record.id.startsWith(GITHUB_PROJECT_ID_PREFIX);
}

/**
 * Issue #1266 round-23 (g04) — how many observed records take the
 * chapter's "recent moves" shelf. The published order is
 * `updatedOn`-descending (`orderProjects`), so the HEAD of the
 * observed list is already the recently-moved set — the shelf
 * exists to give those rows AREA (standard record density) before
 * the dense ledger, not to re-decide which records moved.
 */
const OBSERVED_RECENT_COUNT = 3;

interface ObservedHeadFact {
	readonly label: string;
	readonly value: string;
}

/**
 * The GitHub chapter's head facts (Issue #1266 round-17, g04).
 *
 * The ledger rows below are the DETAIL lookup — one repository's own
 * record. What the chapter head owes the reader first is the frame
 * the rows sit inside: when the snapshot was measured (観測), over
 * which window the activity counts run (計測窓), and how fresh the
 * freshest observed day is (最新の活動). Every value is derived from
 * facts the records already carry — a fact nobody measured produces
 * no head entry, exactly like `metaRows` omits an absent row.
 */
function observedChapterHead(
	projects: readonly CurrentProjectRecord[],
	today: string,
): readonly ObservedHeadFact[] {
	if (projects.length === 0) return [];
	let observedOn: string | undefined;
	const windowDays = new Set<number>();
	let latestDay: string | undefined;
	for (const project of projects) {
		const activity = project.weight?.activity;
		if (activity !== undefined) {
			windowDays.add(activity.value.windowDays);
			if (observedOn === undefined || activity.observedOn > observedOn) {
				observedOn = activity.observedOn;
			}
		}
		const updated = project.updatedOn;
		if (updated !== undefined) {
			if (observedOn === undefined || updated.observedOn > observedOn) {
				observedOn = updated.observedOn;
			}
			if (latestDay === undefined || updated.value > latestDay) latestDay = updated.value;
		}
	}
	const facts: ObservedHeadFact[] = [];
	if (observedOn !== undefined) {
		facts.push({ label: '観測', value: `${observedOn} 時点` });
	}
	if (windowDays.size === 1) {
		facts.push({ label: '計測窓', value: `直近 ${[...windowDays][0]} 日` });
	} else if (windowDays.size > 1) {
		const sorted = [...windowDays].sort((a, b) => a - b);
		facts.push({
			label: '計測窓',
			value: `直近 ${sorted[0]}–${sorted[sorted.length - 1]} 日`,
		});
	}
	if (latestDay !== undefined) {
		const relative = formatRelativeDay(latestDay, today);
		facts.push({
			label: '最新の活動',
			value: relative === null ? latestDay : `${latestDay}（${relative}）`,
		});
	}
	facts.push({ label: '件数', value: `${projects.length} 件` });
	return facts;
}

function NowRoute() {
	const { projects, today, focus } = Route.useLoaderData();
	const summary = currentProjectsSummary(projects, today);
	const named = projects.filter((record) => !isGithubObserved(record));
	const observed = projects.filter(isGithubObserved);
	const observedHead = observedChapterHead(observed, today);
	/* Issue #1266 round-23 (g04) — the observed chapter now reads
	   as a recent-activity tracker, not one undifferentiated
	   register: the head of the published order (the
	   most-recently-updated records — `orderProjects` sorts by
	   最終更新 descending) leads at standard record density, and
	   the rest keep the dense date-and-volume ledger underneath
	   as the reference lookup. An absolute recency window was
	   tried first and rejected: every observed record currently
	   sits inside the 30-day window, so a date split would never
	   render — the shelf has to come from the ORDER, which is the
	   published claim anyway. The split only exists when the
	   ledger is long enough to need a head. */
	const observedSplit = observed.length > OBSERVED_RECENT_COUNT;
	const recentObserved = observedSplit ? observed.slice(0, OBSERVED_RECENT_COUNT) : observed;
	const olderObserved = observedSplit ? observed.slice(OBSERVED_RECENT_COUNT) : observed;
	/* Issue #1266 design-fix round-22 (g04) — the hero is now ONE
	   scene: the single 主軸 protagonist carries its summary,
	   progress facts and detail links beside its image, and the
	   round-19 pulse boards (進行中の案件 / 直近の更新) are gone —
	   they re-stated, at hero scale, exactly what the named
	   enumeration's weight bands and the observed ledger already
	   publish below. The protagonist is the first record whose
	   owner-written level is 主軸; when none declares it, the first
	   in-focus record still takes the scene. Every other focus
	   record stays reachable in the enumeration — the hero never
	   needed to repeat them. */
	const protagonist =
		focus.find((item) => item.record.weight?.level?.value === 'primary') ?? focus[0];
	return (
		<>
			<ReelProgress />
			<PublicNav />
			<Breadcrumbs className={breadcrumbsChrome} />
			<BreadcrumbJsonLd />
			{/* Issue #1266 (proposal J) — Screening Room inter-title. */}
			<ScreeningAttractBand legend="Now showing — Live" title="Now" timecodeSeed={21} />
			<GrainOverlay />
			{/* Issue #1185 — `/now` is an ENTRY surface and it had no `<h1>`:
			    the page's only heading was the current-projects section's
			    `<h2>`. Issue #1340 — the entry is now `NowHero`: the page
			    title keeps its left rail AND the "in focus" roster moves
			    up into the first view as the page's protagonist (the
			    wave-3 data-led + media composition), so the wave-2
			    feature band below is gone and the enumeration sections
			    renumber from 01. Every sentence still lives in this
			    file so the stale-content records keep matching. */}
			<NowHero
				title="現在地"
				titleEn="Where I am now"
				description="続けているプロジェクトと、最近動いたリポジトリ。いま注力しているものから読み始められるよう、値の出所（手書き / git / GitHub）を一つずつ添えています。"
				summary={
					summary ? (
						<p data-testid="home-current-projects-summary" className={summaryClassName}>
							{summary}
						</p>
					) : undefined
				}
				focusTitle="いまの焦点"
				focusTitleEn="In focus"
				focusDescription="いま最も力を入れている取り組みです。"
				protagonist={protagonist}
				today={today}
			/>
			<main id="main">
				{/* Issue #1266 design expansion — the page reads as a
				    programme: each enumeration is an act, broken by a
				    scene band the way a screening changes reels. */}
				<SceneBreak scene={2} label="Repertory" timecodeSeed={31} />
				<PageSection
					labelledBy="now-named-heading"
					name="now"
					testId="now-named-section"
					rhythm="feature"
				>
					<SectionHeading
						id="now-named-heading"
						eyebrow="01 — Named projects"
						title="名付けたプロジェクト"
						description="オーナーが名付けて記録している継続中のプロジェクトの全件です。開始日・最終更新・注力度は手書きまたは git の記録から読み、値ごとに出所を添えます。"
						variant="default"
					/>
					<div className={sectionBodyClassName}>
						{/* Issue #1266 design-fix round 21 (g04) — the
						    named enumeration stops flattening every
						    weight group into the same brief row
						    (`brief` is gone): the hero's いまの焦点
						    roster owns the cover set-piece, and the
						    enumeration below now continues it as a
						    WEIGHT LADDER (`weightBands`) — 主軸 sits
						    on a raised card at display scale, 並行
						    on a smaller bordered plate, 副次 / 休止
						    compress to dense ruled rows — so the
						    owner-picked activities read as different
						    weights of record by AREA and WHITESPACE
						    before any heading label is read, and the
						    chapter can no longer be mistaken for the
						    observed ledger below. */}
						<CurrentProjects
							projects={named}
							today={today}
							variant="page"
							groupHeadingLevel="h3"
							weightBands
							listTestId="now-named-projects-list"
						/>
					</div>
				</PageSection>
				<SceneBreak scene={3} label="Observed" timecodeSeed={37} />
				{/* Issue #1266 design-fix round 17 (g04) — the scene
				    break above is echoed in the body: the observed
				    chapter drops to the sunken register (a dimmer
				    room for the measured ledger), while the named
				    enumeration above stays on the open ground. */}
				<PageSection
					labelledBy="now-observed-heading"
					separator
					name="now"
					testId="now-observed-section"
					tone="sunken"
				>
					<SectionHeading
						id="now-observed-heading"
						eyebrow="02 — Observed on GitHub"
						title="GitHub で観測されたリポジトリ"
						description="GitHub の公開イベントとコミット計測から自動選定したリポジトリです。順位は直近の計測窓における貢献量（commits + PR）順で、非公開リポジトリは匿名の集計 1 行にまとめています。イベント単位の全記録は活動タイムラインにあります。"
						variant="default"
					/>
					<div className={sectionBodyClassName}>
						{/* Issue #1266 design-fix round 17 (g04) — the
						    chapter head: 観測期間と活動の新しさ are read
						    here, once, before the ledger rows (which are
						    the per-repository detail lookup). */}
						{observedHead.length > 0 ? (
							<p data-testid="now-observed-head" className={observedHeadClassName}>
								{observedHead.map((fact, factIndex) => (
									<span key={fact.label}>
										{factIndex > 0 ? <span aria-hidden="true"> · </span> : null}
										<span className={observedHeadLabelClassName}>{fact.label}</span>{' '}
										<span className={observedHeadValueClassName}>{fact.value}</span>
									</span>
								))}
							</p>
						) : null}
						{/* Issue #1266 design-fix round 15 (g04) — the
						    GitHub-observed half is a scannable LEDGER
						    (`ledger`): one register row per repository
						    whose right side is a fixed pair of measured
						    columns — 最終更新 and the 直近 window's
						    commit / PR volume — so the date-and-volume
						    scan the section description promises is a
						    column read, visually distinct from the
						    named enumeration's short status entries. */}
						{/* Issue #1266 round-23 (g04) — the chapter
						    splits by recency when both sides exist:
						    recently-moved repositories lead at
						    standard record density so they pop by
						    AREA before any date is read, and the
						    remaining rows keep the dense register
						    as the reference lookup underneath. */}
						{observedSplit ? (
							<>
								<p className={observedSubHeadClassName}>Recent moves</p>
								<CurrentProjects
									projects={recentObserved}
									today={today}
									variant="page"
									groupHeadingLevel="h3"
									listTestId="now-observed-recent-list"
								/>
								<p className={observedSubHeadClassName}>Full ledger</p>
								<CurrentProjects
									projects={olderObserved}
									today={today}
									variant="page"
									groupHeadingLevel="h3"
									ledger
									listTestId="now-observed-projects-list"
								/>
							</>
						) : (
							<CurrentProjects
								projects={observed}
								today={today}
								variant="page"
								groupHeadingLevel="h3"
								ledger
								listTestId="now-observed-projects-list"
							/>
						)}
						<div className={observedFooterClassName}>
							<TextLink href="/activity" data-testid="now-activity-link">
								<span>活動タイムラインですべての記録を読む</span>
								<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
							</TextLink>
						</div>
					</div>
				</PageSection>
				{/* Issue #1297 — the closing band: the enumeration ends with
				    a next step instead of a dead end (contact / portfolio). */}
				<SceneBreak scene={4} label="Credits" timecodeSeed={43} />
				<PageSection
					labelledBy="now-closing-heading"
					rhythm="closing"
					tone="inverse"
					separator
					name="contact"
				>
					<SectionHeading
						id="now-closing-heading"
						eyebrow="03 — Next"
						title="この活動について話す"
						titleEn="Keep in touch"
						description="現在地の記録は作品ページと活動タイムラインにも展開しています。仕事の相談や掲載の訂正はお問い合わせページの連絡先からどうぞ。"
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

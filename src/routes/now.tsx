import { createFileRoute } from '@tanstack/react-router';
import { css } from '../../styled-system/css';
import { PublicNav } from '../editorial/nav';
import { BreadcrumbJsonLd, Breadcrumbs } from '../editorial/nav/Breadcrumbs';
import { breadcrumbsChrome } from '../editorial/nav/Breadcrumbs.styles';
import { Button } from '../editorial/primitives/Button';
import { MaterialSymbol } from '../editorial/primitives/MaterialSymbol';
import { PageSection } from '../editorial/primitives/PageSection';
import { SectionHeading } from '../editorial/primitives/SectionHeading';
import { TextLink } from '../editorial/primitives/TextLink';
import { ARROW_FORWARD_PATH } from '../editorial/primitives/material-symbol-paths';
import { GrainOverlay, SceneBreak, ScreeningAttractBand } from '../editorial/screening';
import { GITHUB_PROJECT_ID_PREFIX } from '../home/activity/snapshot';
import { CurrentProjects, currentProjectsSummary } from '../home/current/CurrentProjects';
import type { CurrentProjectRecord } from '../home/current/types';
import { NowHero } from './now/NowHero';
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
 *   hero — `NowHero`: the page title rail beside the "in focus"
 *        roster (`NowFocusGrid` — the same owner-declared 主軸 /
 *        並行 records with portfolio covers where a case study is
 *        mapped, `src/routes/now/focus.ts`, arranged as a media
 *        shelf instead of reading rows). This is the "so what"
 *        the audit found missing — the page now leads with the
 *        answer instead of the enumeration.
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

/** The GitHub-observed half of the published list (`gh-*` ids). */
function isGithubObserved(record: CurrentProjectRecord): boolean {
	return record.id.startsWith(GITHUB_PROJECT_ID_PREFIX);
}

function NowRoute() {
	const { projects, today, focus } = Route.useLoaderData();
	const summary = currentProjectsSummary(projects, today);
	const named = projects.filter((record) => !isGithubObserved(record));
	const observed = projects.filter(isGithubObserved);
	return (
		<>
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
				focus={focus}
				today={today}
				focusTitle="いまの焦点"
				focusTitleEn="In focus"
				focusDescription="オーナーが重点度「主軸」「並行」と記録したプロジェクトです。case study が公開されているものは表紙を証拠として添え、ないものは文字だけで置きます。"
			/>
			<main id="main">
				{/* Issue #1266 design expansion — the page reads as a
				    programme: each enumeration is an act, broken by a
				    scene band the way a screening changes reels. */}
				<SceneBreak scene={2} label="Repertory" timecodeSeed={31} />
				<PageSection labelledBy="now-named-heading" name="now" testId="now-named-section">
					<SectionHeading
						id="now-named-heading"
						eyebrow="01 — Named projects"
						title="名付けたプロジェクト"
						description="オーナーが名付けて記録している継続中のプロジェクトの全件です。開始日・最終更新・注力度は手書きまたは git の記録から読み、値ごとに出所を添えます。"
						variant="default"
					/>
					<div className={sectionBodyClassName}>
						{/* Issue #1266 design-fix round 15 (g04) — the named
						    enumeration drops to SHORT STATUS entries
						    (`brief`): the hero's いまの焦点 roster already
						    owns the protagonist set-piece, so the named
						    records below only prove the enumeration —
						    name, level, one-line 現況 and an inline fact
						    line, grouped by weight with air between the
						    groups instead of a second full ledger. */}
						<CurrentProjects
							projects={named}
							today={today}
							variant="page"
							groupHeadingLevel="h3"
							brief
							listTestId="now-named-projects-list"
						/>
					</div>
				</PageSection>
				<SceneBreak scene={3} label="Observed" timecodeSeed={37} />
				<PageSection
					labelledBy="now-observed-heading"
					separator
					name="now"
					testId="now-observed-section"
				>
					<SectionHeading
						id="now-observed-heading"
						eyebrow="02 — Observed on GitHub"
						title="GitHub で観測されたリポジトリ"
						description="GitHub の公開イベントとコミット計測から自動選定したリポジトリです。順位は直近の計測窓における貢献量（commits + PR）順で、非公開リポジトリは匿名の集計 1 行にまとめています。イベント単位の全記録は活動タイムラインにあります。"
						variant="default"
					/>
					<div className={sectionBodyClassName}>
						{/* Issue #1266 design-fix round 15 (g04) — the
						    GitHub-observed half is a scannable LEDGER
						    (`ledger`): one register row per repository
						    whose right side is a fixed pair of measured
						    columns — 最終更新 and the 直近 window's
						    commit / PR volume — so the date-and-volume
						    scan the section description promises is a
						    column read, visually distinct from the
						    named enumeration's short status entries. */}
						<CurrentProjects
							projects={observed}
							today={today}
							variant="page"
							groupHeadingLevel="h3"
							ledger
							listTestId="now-observed-projects-list"
						/>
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
						description="現在地の記録は portfolio の case study と活動タイムラインにも展開しています。仕事の相談・掲載の訂正は contact の verified channel からどうぞ。"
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

import { createFileRoute } from '@tanstack/react-router';
import { css } from '../../styled-system/css';
import { FieldLog, FieldSection, SpecimenSheet } from '../editorial/field-notes';
import { PublicNav } from '../editorial/menu';
import { breadcrumbsChrome } from '../editorial/menu/Breadcrumbs.styles.ts';
import { BreadcrumbJsonLd, Breadcrumbs } from '../editorial/menu/Breadcrumbs.tsx';
import { PageSection } from '../editorial/primitives/blocks/PageSection.tsx';
import { SectionHeading } from '../editorial/primitives/blocks/SectionHeading.tsx';
import { Button } from '../editorial/primitives/controls/Button.tsx';
import { TextLink } from '../editorial/primitives/feedback/TextLink.tsx';
import { MaterialSymbol } from '../editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../editorial/primitives/media/materialSymbolPaths.ts';
import { GITHUB_PROJECT_ID_PREFIX } from '../home/feed/live/state.ts';
import { CurrentProjects, currentProjectsSummary } from '../home/now/CurrentProjects.tsx';
import type { CurrentProjectRecord } from '../home/now/data/types.ts';
import { NowHero } from './now/Hero.tsx';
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
		<FieldLog>
			<PublicNav />
			<Breadcrumbs className={breadcrumbsChrome} />
			<BreadcrumbJsonLd />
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
				focusDescription="いま注力している取り組みと、並行して進めている活動です。"
			/>
			<main id="main">
				{/* Issue #1266 wave 4 — the enumerations are mounted as
				    ledger sheets on the page's grid: each list sits in a
				    `SpecimenSheet` (tape + FIG stamp + measurement
				    ruler) under a `FieldSection` chapter heading, so the
				    page reads as the dated observation it claims to be. */}
				<FieldSection
					labelledBy="now-named-heading"
					name="now"
					testId="now-named-section"
					eyebrow="CH.01 — Named projects"
					title="名付けたプロジェクト"
					titleEn="Named projects"
					description="継続して取り組んでいるプロジェクトの一覧です。開始日・最終更新・注力度に出所（手書き / git）を添えています。"
					fig="FIG.01"
				>
					<div className={sectionBodyClassName}>
						<SpecimenSheet
							eyebrow="FIELD LEDGER — NAMED"
							meta={`${named.length} 件`}
							fig="PLATE.01"
							scale
						>
							<CurrentProjects
								projects={named}
								today={today}
								variant="page"
								groupHeadingLevel="h3"
								listTestId="now-named-projects-list"
							/>
						</SpecimenSheet>
					</div>
				</FieldSection>
				<FieldSection
					labelledBy="now-observed-heading"
					separator
					name="now"
					testId="now-observed-section"
					eyebrow="CH.02 — Observed on GitHub"
					title="GitHub で観測されたリポジトリ"
					titleEn="Observed on GitHub"
					description="直近30日間に GitHub で観測した公開リポジトリの活動量です。並び順と commit / PR 数は活動の計測値で、成果物や担当範囲の評価ではありません。作品と実物は Portfolio、イベント記録は活動タイムラインから確認できます。非公開リポジトリは匿名の集計1行にまとめています。"
					fig="FIG.02"
				>
					<div className={sectionBodyClassName}>
						{/* Round-16 review (Issue #1266, g04): the observed
						    enumeration is SUBORDINATE evidence, not a second
						    protagonist — it drops the mounted SpecimenSheet
						    the named roster keeps and renders at compact
						    ledger density, so 「いまの焦点」 in the hero
						    stays the page's one spread and the GitHub
						    record reads as the measurement log it is. */}
						<CurrentProjects
							projects={observed}
							today={today}
							variant="page"
							groupHeadingLevel="h3"
							listTestId="now-observed-projects-list"
							density="compact"
						/>
						<div className={observedFooterClassName}>
							<TextLink href="/activity" data-testid="now-activity-link">
								<span>活動タイムラインですべての記録を読む</span>
								<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
							</TextLink>
						</div>
					</div>
				</FieldSection>
				{/* Issue #1297 — the closing band: the enumeration ends with
				    a next step instead of a dead end (contact / portfolio). */}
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
						description="現在地の記録は作品一覧と活動タイムラインにも展開しています。仕事の相談・掲載の訂正はお問い合わせページの連絡先からどうぞ。"
						variant="spread"
					>
						<Button as="a" href="/contact" variant="primary">
							<span lang="ja">Contact を見る</span>
							<MaterialSymbol d={ARROW_FORWARD_PATH} size={18} />
						</Button>
					</SectionHeading>
				</PageSection>
			</main>
		</FieldLog>
	);
}

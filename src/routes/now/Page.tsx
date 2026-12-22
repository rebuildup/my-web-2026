import { css } from '../../../styled-system/css';
import { PageHero } from '../../editorial/primitives/blocks/scaffold/PageHero.tsx';
import { PageSection } from '../../editorial/primitives/blocks/scaffold/PageSection.tsx';
import { SectionHeading } from '../../editorial/primitives/blocks/scaffold/SectionHeading.tsx';
import { Button } from '../../editorial/primitives/controls/Button.tsx';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/media/materialSymbolPaths.ts';
import { GITHUB_PROJECT_ID_PREFIX } from '../../home\u002ffeed/live/state.ts';
import { CurrentProjects, currentProjectsSummary } from '../../home\u002fnow/CurrentProjects.tsx';
import type { CurrentProjectRecord } from '../../home\u002fnow/data/types.ts';

/**
 * `/now` page composition (Issue #1108, ADR-0022 C-8; redesigned
 * Issue #1297; DS alignment Issue #1522).
 *
 * Presentation only — the assembled project list arrives through the
 * route loader (`now.tsx`), which reads the same roster + generated
 * git snapshot the home section projects (`getCurrentProjects`).
 * HOME curates a representative slice of the current-project list;
 * this route exists so every record stays reachable without making
 * the front page a data dump. The data obligation is identical to
 * the home loader's: committed artefacts only, no runtime fetch.
 *
 * Issue #1297 — the page stopped being ONE hero-rhythm section. The
 * records split by provenance into two enumerations, each under its
 * own `PageSection` + `SectionHeading`:
 *
 *   - 名付けたプロジェクト — the roster's declared work (names,
 *     status lines, handwritten/git facts), grouped by weight level;
 *   - GitHub で観測されたリポジトリ — the measured `gh-*` records,
 *     ranked by window contribution, including the single anonymous
 *     aggregate for private repos (`activityProjectRecords`).
 *
 * The partition key is the `gh-` id namespace the loader documents
 * (`GITHUB_PROJECT_ID_PREFIX`) — every record lands in exactly one
 * section, so the two lists still enumerate the full published set.
 *
 * Issue #1522 — the whole page (hero + sections) composes on the
 * 800 px reading measure (`Container` default, DS-1 §5.0): `/now` is
 * a reading surface, not a utility index, so every section passes
 * `containerVariant="default"` and the hero, the two enumerations
 * and the closing band share one content column.
 *
 * The closing band: the enumeration ends with a next step instead of
 * a dead end (contact / portfolio) — same idiom as `/stack` and
 * `/activity`.
 */

const summaryClassName = css({
	fontFamily: 'mono',
	fontSize: 'sm',
	fontVariantNumeric: 'tabular-nums',
	color: 'text.muted',
	margin: '0',
});

/** The GitHub-observed half of the published list (`gh-*` ids). */
function isGithubObserved(record: CurrentProjectRecord): boolean {
	return record.id.startsWith(GITHUB_PROJECT_ID_PREFIX);
}

export function NowPage({
	projects,
	today,
}: {
	projects: readonly CurrentProjectRecord[];
	today: string;
}) {
	const summary = currentProjectsSummary(projects, today);
	const named = projects.filter((record) => !isGithubObserved(record));
	const observed = projects.filter(isGithubObserved);
	return (
		<>
			{/* Issue #1185 — `/now` is an ENTRY surface and it had no `<h1>`:
			    the page's only heading was the current-projects section's
			    `<h2>`. The hero carries the page's title, and the entry's
			    right column carries the same scale sentence the section
			    used to print under its heading. Issue #1297 — the hero no
			    longer WRAPS the enumeration: the records live in their own
			    sections below, so the hero rhythm ends at the entry band. */}
			<PageHero
				labelledBy="now-hero-title"
				containerVariant="default"
				eyebrow="/now"
				title="現在地"
				titleEn="Where I am now"
				description="続けているプロジェクトと、始めた日・最後に動いた日・そこに入れている量です。計測した値には出所（手書き / git / GitHub）を添えています。"
				asideLabel="Scale"
				aside={
					summary ? (
						<p data-testid="home-current-projects-summary" className={summaryClassName}>
							{summary}
						</p>
					) : undefined
				}
			/>
			<main id="main">
				<PageSection
					labelledBy="now-named-heading"
					containerVariant="default"
					name="now"
					testId="now-named-section"
				>
					<SectionHeading
						id="now-named-heading"
						eyebrow="01 — Named projects"
						title="名付けたプロジェクト"
						description="オーナーが名付けて記録している継続中のプロジェクトです。開始日・最終更新・注力度は手書きまたは git の記録から読み、値ごとに出所を添えます。"
						variant="default"
					/>
					<div className={css({ marginBlockStart: '10' })}>
						<CurrentProjects
							projects={named}
							today={today}
							variant="page"
							groupHeadingLevel="h3"
							listTestId="now-named-projects-list"
						/>
					</div>
				</PageSection>
				<PageSection
					labelledBy="now-observed-heading"
					containerVariant="default"
					name="now"
					testId="now-observed-section"
				>
					<SectionHeading
						id="now-observed-heading"
						eyebrow="02 — Observed on GitHub"
						title="GitHub で観測されたリポジトリ"
						description="GitHub の公開イベントとコミット計測から自動選定したリポジトリです。順位は直近の計測窓における貢献量（commits + PR）順で、非公開リポジトリは匿名の集計 1 行にまとめています。"
						variant="default"
					/>
					<div className={css({ marginBlockStart: '10' })}>
						<CurrentProjects
							projects={observed}
							today={today}
							variant="page"
							groupHeadingLevel="h3"
							listTestId="now-observed-projects-list"
						/>
					</div>
				</PageSection>
				{/* Issue #1297 — the closing band: the enumeration ends with
				    a next step instead of a dead end (contact / portfolio). */}
				<PageSection
					labelledBy="now-closing-heading"
					containerVariant="default"
					rhythm="closing"
					tone="inverse"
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

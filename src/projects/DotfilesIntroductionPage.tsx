import { css, cx } from '../../styled-system/css';
import { ScrollRegion } from '../editorial/blocks/table.tsx';
import { SkipLink } from '../editorial/primitives/blocks/SkipLink.tsx';
import { PageHero } from '../editorial/primitives/blocks/scaffold/PageHero.tsx';
import { PageSection } from '../editorial/primitives/blocks/scaffold/PageSection.tsx';
import { SectionHeading } from '../editorial/primitives/blocks/scaffold/SectionHeading.tsx';
import { Badge } from '../editorial/primitives/controls/Badge.tsx';
import { Button } from '../editorial/primitives/controls/Button.tsx';
import { Disclosure } from '../editorial/primitives/controls/Disclosure.tsx';
import { Panel } from '../editorial/primitives/feedback/Panel.tsx';
import { StateMark } from '../editorial/primitives/feedback/StateMark.tsx';
import { TextLink } from '../editorial/primitives/feedback/TextLink.tsx';
import { Cluster, Stack, listResetClassName } from '../editorial/primitives/layout/Flow.tsx';
import { noteSansSm } from '../editorial/primitives/type/shared-styles.ts';
import { RichText } from './RichText.tsx';
import type {
	FreshnessState,
	IntroductionSection,
	ProjectIntroductionView,
	ProjectSourceProvenance,
} from './types.ts';
import { availabilityLabel, unavailableNotice } from './unavailable-text.ts';

export interface DotfilesIntroductionPageProps {
	readonly view: ProjectIntroductionView;
}

const SECTION_META: Readonly<
	Record<string, { readonly title: string; readonly description: string }>
> = {
	principles: {
		title: '設計原則',
		description: '上流 README の Principles を、意味を変えずに抜粋しています。',
	},
	layout: {
		title: 'リポジトリ構成',
		description:
			'リポジトリ直下の構成です。各ディレクトリの詳細は README の Layout を参照してください。',
	},
	'agent-launcher': {
		title: 'エージェントランチャー',
		description:
			'公式の Claude Code ログインを保ちながら、provider の切り替えを明示的な opt-in にする薄いランチャーです。',
	},
	'agent-configuration': {
		title: 'エージェント設定の固定',
		description:
			'Claude Code / Codex / OpenCode の共通設定を sibling submodule として固定し、clone ごとの差を作りません。',
	},
	'decisions-and-research': {
		title: '設計判断と調査',
		description: 'なぜこの構成なのかは、上流リポジトリの ADR に記録されています。',
	},
};

const FRESHNESS_LABEL: Readonly<Record<FreshnessState, string>> = {
	current: 'current — 最終確認から 14 日以内',
	stale: 'stale — 最終確認から 14 日以上経過',
	unavailable: 'unavailable — 上流の現在の状態を反映していない',
	unknown: 'unknown — 鮮度を判定できない',
};

const FRESHNESS_MARK: Readonly<Record<FreshnessState, 'ok' | 'degraded' | 'unreachable'>> = {
	current: 'ok',
	stale: 'degraded',
	unavailable: 'unreachable',
	unknown: 'degraded',
};

// Issue #1526 (DS-1 §5.0): the page no longer caps its own prose at
// 720px — the reading measure is Container's business, and the page
// composes on `containerVariant="default"` (800px).
const bodyTextClassName = css({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'md',
	lineHeight: '1.8',
	color: 'text.default',
});

const sourceNoteClassName = css({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'sm',
	lineHeight: '1.6',
	color: 'text.muted',
});

const monoLabelClassName = css({
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.08em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

const layerTitleClassName = css({
	margin: '0',
	marginBlockStart: '2',
	fontFamily: 'heading',
	fontSize: 'lg',
	fontWeight: '700',
	color: 'text.default',
});

const chipClassName = css({
	display: 'inline-block',
	paddingBlock: '1',
	paddingInline: '2',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	borderRadius: 'md',
	backgroundColor: 'bg.subtle',
	fontFamily: 'mono',
	fontSize: 'sm',
	color: 'text.default',
});

function formatDate(iso: string): string {
	const parsed = Date.parse(iso);
	if (!Number.isFinite(parsed)) return '不明';
	return `${new Date(parsed).toISOString().slice(0, 10)} (UTC)`;
}

function commitUrl(source: ProjectSourceProvenance): string {
	return `${source.canonicalUrl}/commit/${source.commitSha}`;
}

/**
 * `/projects/dotfiles` — public introduction to `rebuildup/dotfiles`.
 *
 * The page is a composition of two inputs, and the split is visible in
 * the markup:
 *
 *   - authored Japanese copy explains WHY the repository exists and how
 *     it divides work with `pc-setup`;
 *   - the extracted README excerpt (`RichText` nodes) carries the
 *     upstream principles, layout, launcher summary, agent
 *     configuration summary and ADR list.
 *
 * Nothing here is fetched at request time. The snapshot is committed;
 * the sync runs offline. A missing or stale snapshot is an explicit
 * state, never a silent claim that the text is current.
 */
export function DotfilesIntroductionPage({ view }: DotfilesIntroductionPageProps) {
	const { snapshot, freshness: _freshness } = view;
	return (
		<>
			<SkipLink />
			<main id="main">
				{/* Issue #1526 — the entry composition is the shared
				    `PageHero` primitive (Issue #1163) on the 800px reading
				    measure (DS-1 §5.0, `containerVariant="default"`).
				    Issue #1571 round 4 narrows the hero to the page's ONE
				    purpose sentence plus the upstream README lead (出典 /
				    本文は保護): the impact counts (意味の弱い件数) and the
				    duplicated tagline / badge row are gone — the division
				    of labour they restated is the structure diagram's
				    job below. */}
				<PageHero
					containerVariant="default"
					labelledBy="dotfiles-hero-title"
					eyebrow="projects · dotfiles"
					title="dotfiles"
					description="開発マシンのユーザーレベル設定をまとめた公開リポジトリです。マシンとパッケージの導入は pc-setup が担い、dotfiles はその上に home 設定のリンク、エージェント共通設定の固定、実行時 secret 注入を重ねます。"
				>
					{snapshot ? (
						<blockquote
							lang="en"
							className={css({
								margin: '0',
								marginBlockStart: '6',
								paddingInlineStart: '4',
								borderInlineStartWidth: '2px',
								borderInlineStartStyle: 'solid',
								borderInlineStartColor: 'border.subtle',
							})}
						>
							<p
								className={css({
									margin: '0',
									fontFamily: 'sans',
									fontSize: 'md',
									lineHeight: '1.7',
									color: 'text.muted',
								})}
							>
								<RichText nodes={snapshot.introduction.lead} />
							</p>
							<cite
								className={css({
									display: 'block',
									marginBlockStart: '2',
									fontFamily: 'mono',
									fontSize: 'xs',
									fontStyle: 'normal',
									color: 'text.muted',
								})}
							>
								— README,{' '}
								<TextLink
									href={snapshot.source.readmeUrl}
									target="_blank"
									rel="noopener noreferrer"
								>
									{snapshot.source.owner}/{snapshot.source.repo}
								</TextLink>
							</cite>
						</blockquote>
					) : null}
					<Cluster gap="4" className={css({ marginBlockStart: '6' })}>
						<Button
							as="a"
							variant="primary"
							size="sm"
							href="https://github.com/rebuildup/dotfiles"
							target="_blank"
							rel="noopener noreferrer"
						>
							GitHub で見る
						</Button>
						{snapshot ? (
							<Button
								as="a"
								variant="secondary"
								size="sm"
								href={snapshot.source.readmeUrl}
								target="_blank"
								rel="noopener noreferrer"
							>
								この snapshot の README
							</Button>
						) : null}
					</Cluster>
				</PageHero>

				<FreshnessNotice view={view} />

				{snapshot ? <StructureSection snapshot={snapshot} /> : <MissingSnapshotSection />}

				{/* Issue #1298 — curated, not mirrored: the authored
				    structure section above carries the "so what", and the
				    upstream README excerpt is ONE collapsed disclosure.
				    The full text stays one click away (Issue #1571 round 4:
				    この展開と出典は保護). */}
				{snapshot ? (
					<PageSection containerVariant="default" labelledBy="dotfiles-readme-heading" name="prose">
						<SectionHeading
							id="dotfiles-readme-heading"
							title="上流 README の抜粋"
							description="公開 README から allowlist 抽出した全文です。通常は閉じたままにし、必要なときだけ開きます。"
						/>
						<Disclosure
							summary={`README の全 ${snapshot.introduction.sections.length} セクションを表示`}
							className={css({ marginBlockStart: '6' })}
						>
							{snapshot.introduction.sections.map((section) => (
								<ReadmeExcerpt key={section.id} section={section} />
							))}
						</Disclosure>
					</PageSection>
				) : null}

				<ProvenanceSection view={view} />
			</main>
		</>
	);
}

/**
 * Issue #1571 round 4 — ONE structure diagram, not a row of boxes.
 *
 * The audit rejected the previous side-by-side card pair (dotfiles 7
 * tracks / pc-setup 5 tracks, a detached directory card, an orphaned
 * half-width related-repository panel). The composition is now a
 * vertical 2-layer diagram in the order the machine experiences it:
 *
 *   1. pc-setup — the SUPPORTING underlay plane (`Panel subtle`):
 *      machine + package provisioning, no user configuration. The
 *      related repository (rebuildup/pc-setup) IS this layer, so the
 *      old orphaned 関連リポジトリ section is gone.
 *   2. a connector — the one sentence that makes the stacking a
 *      relationship (bootstrap → link), not adjacency.
 *   3. dotfiles — the PRIMARY plane (`Panel surface`, accent badge):
 *      its three responsibilities as definition rows, each linked to
 *      the upstream README section that records it, with the
 *      repository's own top level attached below as the layer's
 *      ground truth (allowlisted `layout.structure` only).
 *
 * The page never shows a path the snapshot did not publish, and the
 * pinned README is linked next to the listing.
 */
function StructureSection({
	snapshot,
}: {
	readonly snapshot: NonNullable<ProjectIntroductionView['snapshot']>;
}) {
	const readmeSections = new Map(snapshot.introduction.sections.map((s) => [s.id, s]));
	const otherRelated = snapshot.introduction['relatedRepositories'].filter(
		(repo) => repo.repo !== 'pc-setup',
	);
	return (
		<PageSection
			containerVariant="default"
			labelledBy="dotfiles-structure-heading"
			name="structure"
		>
			<SectionHeading
				id="dotfiles-structure-heading"
				title="構造"
				description="pc-setup が用意したマシンの上に dotfiles が重なる、2 層の構造です。図の各要素は、続く上流 README の抜粋に対応します。"
			/>

			{/* Layer 1 — the supporting underlay: pc-setup. */}
			<article className={css({ marginBlockStart: '6' })}>
				<Panel variant="subtle" padding="6" radius="lg">
					<Badge>pc-setup</Badge>
					<h3 className={layerTitleClassName}>マシンとパッケージ</h3>
					<p className={bodyTextClassName} style={{ marginBlockStart: '8px' }}>
						OS の初期化、パッケージの導入、dotfiles を clone する前の bootstrap
						を担います。ユーザー設定そのものは持ちません。
					</p>
					<p className={sourceNoteClassName} style={{ marginBlockStart: '8px' }}>
						境界は上流 README の Principles と ADR-0002 に記録されています。
					</p>
					<p style={{ margin: '0', marginBlockStart: '8px' }}>
						<TextLink
							href="https://github.com/rebuildup/pc-setup"
							target="_blank"
							rel="noopener noreferrer"
						>
							rebuildup/pc-setup
						</TextLink>
					</p>
				</Panel>
			</article>

			{otherRelated.length > 0 ? (
				<Stack as="ul" gap="2" className={cx(listResetClassName, css({ marginBlockStart: '4' }))}>
					{otherRelated.map((repo) => (
						<li key={repo.url} className={sourceNoteClassName}>
							上流 README が参照する関連リポジトリ:{' '}
							<TextLink href={repo.url} target="_blank" rel="noopener noreferrer">
								{repo.label}
							</TextLink>
						</li>
					))}
				</Stack>
			) : null}

			{/* The connector — the relationship, not adjacency. */}
			<div
				className={css({
					display: 'flex',
					alignItems: 'flex-start',
					gap: '3',
					marginBlockStart: '5',
					paddingInlineStart: '3',
					borderInlineStartWidth: '2px',
					borderInlineStartStyle: 'solid',
					borderInlineStartColor: 'border.strong',
				})}
			>
				<p className={css({ margin: '0', maxWidth: '44ch' })}>
					<span className={monoLabelClassName}>bootstrap 完了後</span>
					<span
						className={css({
							display: 'block',
							marginBlockStart: '1',
							fontFamily: 'sans',
							fontSize: 'sm',
							lineHeight: '1.6',
							color: 'text.default',
						})}
					>
						script/link が home/ を $HOME へリンクし、script/bootstrap が agents/ の submodule
						を初期化します。
					</span>
				</p>
			</div>

			{/* Layer 2 — the primary plane: dotfiles. */}
			<article id="dotfiles-layer" className={css({ marginBlockStart: '5' })}>
				<Panel variant="surface" padding="6" radius="lg">
					<Badge tone="accent">dotfiles</Badge>
					<h3 className={layerTitleClassName}>ユーザー設定</h3>
					<Stack as="dl" gap="4" className={css({ margin: '0', marginBlockStart: '5' })}>
						<div>
							<dt className={monoLabelClassName}>home 設定のリンク</dt>
							<dd className={css({ margin: '0', marginBlockStart: '1' })}>
								<p className={bodyTextClassName}>
									home/ を $HOME
									へ個別にリンクします。リンクは冪等で、未管理のファイルを上書きしません。
								</p>
								<ReadmeLink section={readmeSections.get('principles')} label="Principles" />
							</dd>
						</div>
						<div>
							<dt className={monoLabelClassName}>エージェント共通設定の固定</dt>
							<dd className={css({ margin: '0', marginBlockStart: '1' })}>
								<p className={bodyTextClassName}>
									agents/ 配下に sibling submodule として固定し、clone ごとの差を作りません。
								</p>
								<Cluster
									as="ul"
									gap="2"
									className={cx(listResetClassName, css({ marginBlockStart: '2' }))}
								>
									{['Claude Code', 'Codex', 'OpenCode'].map((agent) => (
										<li key={agent}>
											<code className={chipClassName}>{agent}</code>
										</li>
									))}
								</Cluster>
								<Cluster gap="4" className={css({ marginBlockStart: '2' })}>
									<ReadmeLink
										section={readmeSections.get('agent-configuration')}
										label="Agent configuration"
									/>
									<ReadmeLink
										section={readmeSections.get('agent-launcher')}
										label="Agent launcher — provider 切替は opt-in"
									/>
								</Cluster>
							</dd>
						</div>
						<div>
							<dt className={monoLabelClassName}>実行時 secret 注入</dt>
							<dd className={css({ margin: '0', marginBlockStart: '1' })}>
								<p className={bodyTextClassName}>
									secret の値はリポジトリに置かず、Infisical を介してプロセス単位で注入します。
								</p>
								<ReadmeLink
									section={readmeSections.get('decisions-and-research')}
									label="Decisions and research"
								/>
							</dd>
						</div>
					</Stack>
					<RepoRootFigure snapshot={snapshot} />
				</Panel>
			</article>
		</PageSection>
	);
}

/**
 * One responsibility's link into the upstream README body — the
 * diagram's continuity into the README text. The URL comes from the
 * allowlisted section's own `sourceUrl`, so the page never invents a
 * README anchor. A missing section id renders no link.
 */
function ReadmeLink({
	section,
	label,
}: {
	readonly section: IntroductionSection | undefined;
	readonly label: string;
}) {
	if (!section) return null;
	return (
		<p className={css({ margin: '0', marginBlockStart: '2' })}>
			<TextLink href={section.sourceUrl} target="_blank" rel="noopener noreferrer">
				README「{label}」
			</TextLink>
		</p>
	);
}

/**
 * The repository's top level as the dotfiles layer's ground truth
 * (Issue #1298). Entries come from the allowlisted `layout` README
 * section's `structure` field, so the page can never show a path the
 * snapshot did not publish. Rendered as text, not an invented tree:
 * the snapshot does not record which entries are directories.
 * Issue #1571 round 4 attaches it INSIDE the primary panel (below the
 * responsibilities), so the factual listing reads as that layer's
 * composition instead of a detached directory card.
 */
function RepoRootFigure({
	snapshot,
}: {
	readonly snapshot: NonNullable<ProjectIntroductionView['snapshot']>;
}) {
	const layout = snapshot.introduction.sections.find((section) => section.id === 'layout');
	const entries = layout?.structure ?? [];
	if (entries.length === 0) return null;
	return (
		<figure
			className={css({
				margin: '0',
				marginBlockStart: '6',
				paddingBlockStart: '5',
				borderTopWidth: '1px',
				borderTopStyle: 'solid',
				borderTopColor: 'border.subtle',
			})}
		>
			<figcaption className={monoLabelClassName}>dotfiles /</figcaption>
			<ScrollRegion label="dotfiles repository root listing">
				<pre
					className={css({
						margin: '0',
						marginBlockStart: '3',
						padding: '0',
						border: '0',
						fontFamily: 'mono',
						fontSize: 'sm',
						lineHeight: '1.9',
						color: 'text.default',
					})}
				>
					{entries.join('\n')}
				</pre>
			</ScrollRegion>
			<ReadmeLink section={layout} label="Layout" />
		</figure>
	);
}

/**
 * One allowlisted README section inside the collapsed excerpt
 * (Issue #1298). No `PageSection` wrapper: the five excerpts share
 * ONE disclosure, so each renders as a hairline-separated block with
 * an `h3` — the page-level `h2` ("上流 README の抜粋") already owns
 * the section landmark. Issue #1571 drops the mechanical `02.x`
 * counter line the old excerpt header carried.
 */
function ReadmeExcerpt({ section }: { readonly section: IntroductionSection }) {
	const meta = SECTION_META[section.id] ?? {
		title: section.heading,
		description: '上流 README から抜粋したセクションです。',
	};
	return (
		<div
			className={css({
				paddingBlock: '6',
				borderBlockStartWidth: '1px',
				borderBlockStartStyle: 'solid',
				borderBlockStartColor: 'border.subtle',
				'&:first-of-type': { borderBlockStartWidth: '0' },
			})}
		>
			<h3
				id={`dotfiles-excerpt-${section.id}`}
				className={css({
					margin: '0',
					fontFamily: 'heading',
					// 18px, not 24: Issue #1618 keeps a section heading on the
					// 16–18 step and reserves 24 for a page's major sections.
					// Five README excerpts at 24px each made this document a
					// column of page-title-sized headings.
					fontSize: 'lg',
					fontWeight: '700',
					color: 'text.default',
				})}
			>
				{meta.title}
			</h3>
			<p
				className={css({
					margin: '0',
					marginBlockStart: '2',
					fontFamily: 'sans',
					fontSize: 'sm',
					lineHeight: '1.6',
					color: 'text.muted',
				})}
			>
				{meta.description}
			</p>
			{section.summary ? (
				<p
					lang="en"
					className={css({
						margin: '0',
						marginBlockEnd: '4',
						fontFamily: 'sans',
						fontSize: 'md',
						lineHeight: '1.8',
						color: 'text.default',
					})}
				>
					<RichText nodes={section.summary} />
				</p>
			) : null}
			{section.structure.length > 0 ? (
				<>
					<h3
						className={css({
							margin: '0',
							marginBlockEnd: '2',
							fontFamily: 'sans',
							fontSize: 'sm',
							fontWeight: '600',
							letterSpacing: '0.04em',
							textTransform: 'uppercase',
							color: 'text.muted',
						})}
					>
						リポジトリ直下
					</h3>
					<Cluster as="ul" gap="2" className={listResetClassName}>
						{section.structure.map((entry) => (
							<li key={entry}>
								<code className={chipClassName}>{entry}</code>
							</li>
						))}
					</Cluster>
				</>
			) : null}
			{section.points.length > 0 ? (
				<Stack
					as="ul"
					lang="en"
					gap="4"
					className={css({
						margin: '0',
						marginBlockStart: section.structure.length > 0 ? '6' : '0',
						paddingInlineStart: '4',
						fontFamily: 'sans',
						fontSize: 'md',
						lineHeight: '1.8',
						color: 'text.default',
					})}
				>
					{section.points.map((point, pointIndex) => (
						<li key={`${section.id}-${pointIndex}`}>
							<RichText nodes={point} />
						</li>
					))}
				</Stack>
			) : null}
			<p className={css(flushBlockTop4)}>
				<TextLink href={section.sourceUrl} target="_blank" rel="noopener noreferrer">
					README の「{section.heading}」を読む
				</TextLink>
			</p>
		</div>
	);
}

function FreshnessNotice({ view }: { readonly view: ProjectIntroductionView }) {
	const { snapshot, freshness } = view;
	// Issue #1526 — the freshness record is a supporting band: a
	// `PageSection tone="sunken"` (the same treatment as /keyboard's
	// sync status) with an UNENCLOSED strip. The current / not-current
	// distinction is carried by the StateMark and the label, not by two
	// different fills. (Issue #1571: freshness state の表示は保護.)
	return (
		<PageSection containerVariant="default" tone="sunken" labelledBy="dotfiles-freshness-status">
			<div
				role="note"
				aria-labelledby="dotfiles-freshness-status"
				className={css({
					display: 'flex',
					flexWrap: 'wrap',
					alignItems: 'center',
					gap: '4',
				})}
			>
				<StateMark kind={FRESHNESS_MARK[freshness]} size="sm" />
				{/* A STATUS, not a section title. This word ("stale — 最終確認
				    から 14 日以上経過") is the visible state of the snapshot, so
				    it is a `<p>`: marking it `h2` put a status badge into the
				    document outline as if the page had a section about
				    staleness, and made the outline entry start at x=264
				    (after the mark) instead of the page key line
				    (Issue #1618 / #1657). The band keeps its accessible name
				    through `aria-labelledby`, which may reference a
				    non-heading element. */}
				<p
					id="dotfiles-freshness-status"
					className={css({
						margin: '0',
						fontFamily: 'mono',
						fontSize: 'xs',
						fontWeight: '600',
						color: 'text.muted',
					})}
				>
					{FRESHNESS_LABEL[freshness]}
				</p>
				{snapshot ? (
					<p className={css(noteSansSm)}>
						最終確認 {formatDate(snapshot.verifiedAt)} · snapshot applied{' '}
						{formatDate(snapshot.appliedAt)}
					</p>
				) : null}
				{snapshot && freshness !== 'current' ? (
					<p
						className={css({
							flexBasis: '100%',
							margin: '0',
							fontFamily: 'sans',
							fontSize: 'sm',
							lineHeight: '1.6',
							color: 'text.default',
						})}
					>
						{freshness === 'unavailable'
							? unavailableNotice(view.reason)
							: '最終確認から時間が経過しています。表示している内容は最新ではない可能性があります。'}
					</p>
				) : null}
			</div>
		</PageSection>
	);
}

function MissingSnapshotSection() {
	return (
		<PageSection containerVariant="default" labelledBy="dotfiles-missing-heading">
			<h2
				id="dotfiles-missing-heading"
				className={css({
					margin: '0',
					fontFamily: 'heading',
					// 24px, not 32: Issue #1618 keeps a section heading on the
					// Home basis (16–18, 24 only where the composition earns
					// it) — a section title is never a second page title.
					fontSize: 'xl',
					fontWeight: '700',
					color: 'text.default',
				})}
			>
				紹介データを表示できません
			</h2>
			<p className={bodyTextClassName} style={{ marginBlockStart: '8px' }}>
				このページが参照する snapshot
				を読み込めませんでした。再同期が完了するまで、内容は表示しません。最新の情報は上流リポジトリで確認できます。
			</p>
			<p className={css(flushBlockTop4)}>
				<TextLink
					href="https://github.com/rebuildup/dotfiles"
					target="_blank"
					rel="noopener noreferrer"
				>
					rebuildup/dotfiles
				</TextLink>
			</p>
		</PageSection>
	);
}

/**
 * Issue #1571 round 4 — provenance as AUXILIARY information.
 *
 * The audit found the provenance hash/dates carrying body-level
 * weight (a full section with a white panel and a 7-row table on SP).
 * The facts are protected — the pinned commit, the dates and the
 * availability stay rendered and linkable — but they are layered: the
 * collapsed summary line always shows the pinned README revision and
 * the last-verified date in one muted line, and the full record sits
 * inside the disclosure. No panel box: the section is a muted
 * footnote band on the ground tone.
 */
function ProvenanceSection({ view }: { readonly view: ProjectIntroductionView }) {
	const { snapshot } = view;
	return (
		<PageSection
			containerVariant="default"
			labelledBy="dotfiles-provenance-heading"
			name="provenance"
		>
			<SectionHeading
				id="dotfiles-provenance-heading"
				title="このページについて"
				description="内容は公開 README から生成した snapshot です。表示のたびに上流へ問い合わせることはありません。"
			/>
			{snapshot ? (
				<Disclosure
					summary={
						<span
							className={css({
								fontFamily: 'mono',
								fontSize: 'xs',
								fontWeight: '400',
								color: 'text.muted',
							})}
						>
							README @ {snapshot.source.commitSha.slice(0, 7)} · 最終確認{' '}
							{formatDate(snapshot.verifiedAt)}
						</span>
					}
					className={css({ marginBlockStart: '5' })}
				>
					<dl
						className={css({
							display: 'grid',
							gridTemplateColumns: { base: '1fr', lg: 'minmax(0, 3fr) minmax(0, 9fr)' },
							rowGap: '3',
							columnGap: '6',
							margin: '0',
							fontFamily: 'sans',
							fontSize: 'sm',
						})}
					>
						<dt className={css({ color: 'text.muted' })}>README commit</dt>
						<dd className={css({ margin: '0', color: 'text.default' })}>
							<TextLink
								href={commitUrl(snapshot.source)}
								target="_blank"
								rel="noopener noreferrer"
								className={css({ fontFamily: 'mono' })}
							>
								{snapshot.source.commitSha}
							</TextLink>
						</dd>
						<dt className={css({ color: 'text.muted' })}>README</dt>
						<dd className={css({ margin: '0' })}>
							<TextLink href={snapshot.source.readmeUrl} target="_blank" rel="noopener noreferrer">
								{snapshot.source.readmePath} @ {snapshot.source.commitSha.slice(0, 7)}
							</TextLink>
						</dd>
						<dt className={css({ color: 'text.muted' })}>README blob</dt>
						<dd
							className={css({
								margin: '0',
								fontFamily: 'mono',
								overflowWrap: 'anywhere',
							})}
						>
							{snapshot.source.readmeBlobSha}
						</dd>
						<dt className={css({ color: 'text.muted' })}>commit date</dt>
						<dd className={css({ margin: '0' })}>{formatDate(snapshot.source.committedAt)}</dd>
						<dt className={css({ color: 'text.muted' })}>last verified</dt>
						<dd className={css({ margin: '0' })}>{formatDate(snapshot.verifiedAt)}</dd>
						<dt className={css({ color: 'text.muted' })}>snapshot applied</dt>
						<dd className={css({ margin: '0' })}>{formatDate(snapshot.appliedAt)}</dd>
						<dt className={css({ color: 'text.muted' })}>availability</dt>
						<dd className={css({ margin: '0' })}>
							{snapshot.availability === 'public' ? 'public' : availabilityLabel(view.reason)}
						</dd>
					</dl>
				</Disclosure>
			) : (
				<p className={bodyTextClassName}>
					snapshot の来歴を表示できません。上流リポジトリの README を直接確認してください。
				</p>
			)}
			<p className={sourceNoteClassName} style={{ marginBlockStart: '4' }}>
				同期は公開 README・リポジトリ metadata・既定ブランチの commit の 3
				読み取りだけを行い、内容が変わったとき、または週次の再確認が必要なときだけ snapshot
				を更新します。
			</p>
		</PageSection>
	);
}

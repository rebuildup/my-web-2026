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
import {
	Cluster,
	Stack,
	listResetClassName,
	rowBaselineGap2,
} from '../editorial/primitives/layout/Flow.tsx';
import { Grid, GridItem } from '../editorial/primitives/layout/Grid.tsx';
import { flushBlockTop4, noteSansSm } from '../editorial/primitives/type/shared-styles.ts';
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
				    measure (DS-1 §5.0, `containerVariant="default"`). The
				    page's own facts (the snapshot impact counts) are the
				    right column, the same band structure /keyboard uses. */}
				<PageHero
					containerVariant="default"
					labelledBy="dotfiles-hero-title"
					eyebrow="projects · dotfiles"
					title="dotfiles"
					description="dotfiles は、開発マシンのユーザーレベル設定をまとめた公開リポジトリです。OS とパッケージの導入は pc-setup が担い、dotfiles はその上に、home 設定のリンク、エージェント共通設定の固定、Infisical を介した実行時 secret 注入を重ねます。"
					asideLabel="Snapshot"
					aside={snapshot ? <ImpactStats snapshot={snapshot} /> : null}
				>
					<p
						lang="ja"
						className={css({
							margin: '0',
							marginBlockStart: '4',
							fontFamily: 'sans',
							fontSize: 'md',
							color: 'text.muted',
						})}
					>
						ユーザー設定・エージェント配線・実行時 secret 注入
					</p>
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
					<Cluster gap="2" className={css({ marginBlockStart: '6' })}>
						<Badge>user-level config</Badge>
						<Badge>agent wiring</Badge>
						<Badge>runtime secrets</Badge>
					</Cluster>
					<Cluster gap="4" className={css({ marginBlockStart: '4' })}>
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

				{snapshot ? <EnvironmentSection snapshot={snapshot} /> : <MissingSnapshotSection />}

				{/* Issue #1298 — curated, not mirrored: the authored
				    environment section above carries the "so what", and the
				    upstream README excerpt is now ONE collapsed
				    disclosure instead of five full sections of mirror
				    text. The full text stays one click away. */}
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

				{snapshot && snapshot.introduction['relatedRepositories'].length > 0 ? (
					<PageSection containerVariant="default" labelledBy="dotfiles-related-heading">
						<SectionHeading
							id="dotfiles-related-heading"
							title="関連リポジトリ"
							description="上流 README が名指ししている、役割の異なるリポジトリです。"
						/>
						<Grid template="12" gap="4" className={css({ marginBlockStart: '6' })}>
							{snapshot.introduction['relatedRepositories'].map((repo) => (
								<GridItem key={repo.url} span={7} as="article">
									<Panel variant="surface" padding="6" radius="lg">
										<Badge>{repo.repo}</Badge>
										<p className={bodyTextClassName} style={{ marginBlockStart: '8px' }}>
											{repo.repo === 'pc-setup'
												? 'OS とパッケージの provisioning。dotfiles が前提とするマシン状態を作ります。'
												: '上流 README が参照する関連リポジトリです。'}
										</p>
										<p style={{ margin: '0', marginBlockStart: '8px' }}>
											<TextLink
												href={repo.url}
												target="_blank"
												rel="noopener noreferrer"
												className={css({
													fontFamily: 'mono',
													fontSize: 'sm',
													fontWeight: '600',
												})}
											>
												{repo.label}
											</TextLink>
										</p>
									</Panel>
								</GridItem>
							))}
						</Grid>
					</PageSection>
				) : null}

				<ProvenanceSection view={view} />
			</main>
		</>
	);
}

/**
 * Issue #1571 — the environment diagram (環境・構成要素・利用導線).
 *
 * The page's subject is the dotfiles repository, so the dotfiles panel
 * is the PRIMARY plane (7 of 12 tracks) and the pc-setup layer is the
 * smaller supporting card (5 tracks) beside it — 主役大 + 補助小, not
 * two equal columns. The repository's own top level hangs BELOW the
 * primary panel on the same 7 tracks, so the factual listing reads as
 * the panel's ground truth, and the excerpt provenance note fills the
 * remaining tracks. The agent names and the secret-injection sentence
 * are the snapshot's own agent-configuration facts, rendered as chips
 * so the composition carries them, not a prose mirror.
 */
function EnvironmentSection({
	snapshot,
}: {
	readonly snapshot: NonNullable<ProjectIntroductionView['snapshot']>;
}) {
	return (
		<PageSection containerVariant="default" labelledBy="dotfiles-environment-heading">
			<SectionHeading
				id="dotfiles-environment-heading"
				title="環境と構成要素"
				description="マシンを用意する層 (pc-setup) と、マシンが用意された後のユーザー設定 (dotfiles) を分けています。"
			/>
			<Grid template="12" gap="4" className={css({ marginBlockStart: '6' })}>
				{/* Issue #887: the panels separate themselves from the
				    page by FILL, not by a hairline enclosure. The two
				    boundary cards are raised planes on the ground tone. */}
				<GridItem span={7} as="article">
					<Panel variant="surface" padding="6" radius="lg" className={css({ height: '100%' })}>
						<Badge tone="accent">dotfiles</Badge>
						<h3
							className={css({
								margin: '0',
								marginBlockStart: '2',
								fontFamily: 'heading',
								fontSize: 'lg',
								fontWeight: '700',
								color: 'text.default',
							})}
						>
							ユーザー設定
						</h3>
						<p className={bodyTextClassName} style={{ marginBlockStart: '8px' }}>
							home/ を $HOME にリンクし、エージェントの共通設定を sibling submodule の commit
							で固定します。clone ごとの差を作りません。
						</p>
						<div className={css({ marginBlockStart: '5' })}>
							<p className={monoLabelClassName}>エージェント共通設定 — submodule で固定</p>
							<Cluster
								as="ul"
								gap="2"
								className={cx(listResetClassName, css({ marginBlockStart: '2' }))}
							>
								{['Claude Code', 'Codex', 'OpenCode'].map((agent) => (
									<li key={agent}>
										<code
											className={css({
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
											})}
										>
											{agent}
										</code>
									</li>
								))}
							</Cluster>
						</div>
						<div className={css({ marginBlockStart: '5' })}>
							<p className={monoLabelClassName}>実行時 secret 注入</p>
							<p className={sourceNoteClassName} style={{ marginBlockStart: '4px' }}>
								secret はリポジトリに置かず、Infisical を介してプロセス単位で注入します。
							</p>
						</div>
					</Panel>
				</GridItem>
				<GridItem span={5} as="article">
					<Panel variant="surface" padding="6" radius="lg" className={css({ height: '100%' })}>
						<Badge>pc-setup</Badge>
						<h3
							className={css({
								margin: '0',
								marginBlockStart: '2',
								fontFamily: 'heading',
								fontSize: 'lg',
								fontWeight: '700',
								color: 'text.default',
							})}
						>
							マシンとパッケージ
						</h3>
						<p className={bodyTextClassName} style={{ marginBlockStart: '8px' }}>
							OS の初期化、パッケージの導入、dotfiles を clone する前の bootstrap
							を担います。ユーザー設定そのものは持ちません。
						</p>
						<p className={sourceNoteClassName} style={{ marginBlockStart: '8px' }}>
							境界は上流 README の Principles と ADR-0002 に記録されています。
						</p>
						<TextLink
							href="https://github.com/rebuildup/pc-setup"
							target="_blank"
							rel="noopener noreferrer"
						>
							rebuildup/pc-setup
						</TextLink>
					</Panel>
				</GridItem>
				<RepoRootPanel snapshot={snapshot} />
				<GridItem span={5}>
					<div
						className={css({
							display: 'flex',
							alignItems: 'flex-end',
							height: '100%',
							paddingBlockEnd: '2',
						})}
					>
						<p className={sourceNoteClassName}>
							このページの抜粋元:{' '}
							<TextLink href={snapshot.source.readmeUrl} target="_blank" rel="noopener noreferrer">
								README.md @ {snapshot.source.commitSha.slice(0, 7)}
							</TextLink>
						</p>
					</div>
				</GridItem>
			</Grid>
		</PageSection>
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
								<code
									className={css({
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
									})}
								>
									{entry}
								</code>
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
	// sync status) with an UNENCLOSED strip. The former raw `<section>`
	// with a hand-assembled border + fill + radius box violated both
	// C-1 (raw section, bespoke block padding) and DS-3 §4.4 ("the
	// section already frames it" is the named anti-pattern). The
	// current / not-current distinction is carried by the StateMark
	// and the label, not by two different fills.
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

function ProvenanceSection({ view }: { readonly view: ProjectIntroductionView }) {
	const { snapshot } = view;
	// Issue #1571 — the provenance table sits on ONE white plane and
	// the section drops the old `tone="raised"` plate, so the page no
	// longer alternates sunken / raised bands. The pinned commit and
	// the dates are the publication boundary's facts and all stay.
	return (
		<PageSection containerVariant="default" labelledBy="dotfiles-provenance-heading">
			<SectionHeading
				id="dotfiles-provenance-heading"
				title="このページについて"
				description="内容は公開 README から生成した snapshot です。表示のたびに上流へ問い合わせることはありません。"
			/>
			<Panel variant="surface" padding="6" radius="lg" className={css({ marginBlockStart: '6' })}>
				{snapshot ? (
					<dl
						className={css({
							display: 'grid',
							gridTemplateColumns: { base: '1fr', lg: 'minmax(0, 3fr) minmax(0, 9fr)' },
							rowGap: '4',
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
				) : (
					<p className={bodyTextClassName}>
						snapshot の来歴を表示できません。上流リポジトリの README を直接確認してください。
					</p>
				)}
			</Panel>
			<p className={sourceNoteClassName} style={{ marginBlockStart: '16px' }}>
				同期は公開 README・リポジトリ metadata・既定ブランチの commit の 3
				読み取りだけを行い、内容が変わったとき、または週次の再確認が必要なときだけ snapshot
				を更新します。
			</p>
		</PageSection>
	);
}

/**
 * The impact summary (Issue #1298): counts computed from the committed
 * snapshot, so the hero states what the page contains before the reader
 * commits to the collapsed excerpt below. Nothing here is authored
 * prose — every number is read off the same data the sections render.
 */
function ImpactStats({
	snapshot,
}: {
	readonly snapshot: NonNullable<ProjectIntroductionView['snapshot']>;
}) {
	const sections = snapshot.introduction.sections;
	const principles = sections.find((section) => section.id === 'principles');
	const layout = sections.find((section) => section.id === 'layout');
	const stats = [
		{ value: sections.length, label: 'README セクション' },
		{ value: principles?.points.length ?? 0, label: '設計原則' },
		{ value: layout?.structure.length ?? 0, label: 'トップレベル構成' },
		{
			value: snapshot.introduction['relatedRepositories'].length,
			label: '関連リポジトリ',
		},
	];
	return (
		<dl
			className={css({
				display: 'flex',
				flexWrap: 'wrap',
				gap: '6',
				margin: '0',
				marginBlockStart: '6',
			})}
		>
			{stats.map((stat) => (
				<div key={stat.label} className={css(rowBaselineGap2)}>
					<dt
						className={css({ order: 2, fontFamily: 'sans', fontSize: 'sm', color: 'text.muted' })}
					>
						{stat.label}
					</dt>
					<dd
						className={css({
							order: 1,
							margin: '0',
							fontFamily: 'mono',
							fontSize: 'xl',
							fontWeight: '700',
							fontVariantNumeric: 'tabular-nums',
							color: 'text.default',
						})}
					>
						{stat.value}
					</dd>
				</div>
			))}
		</dl>
	);
}

/**
 * The repository's top level as a listing (Issue #1298) — the
 * environment section's factual anchor. Entries come from the
 * allowlisted `layout` README section's `structure` field, so the
 * panel can never show a path the snapshot did not publish. Rendered
 * as text, not an invented tree: the snapshot does not record which
 * entries are directories. Issue #1571 hangs it on the SAME 7 tracks
 * as the primary dotfiles panel above, so it reads as that panel's
 * ground truth instead of a detached block.
 */
function RepoRootPanel({
	snapshot,
}: {
	readonly snapshot: NonNullable<ProjectIntroductionView['snapshot']>;
}) {
	const layout = snapshot.introduction.sections.find((section) => section.id === 'layout');
	const entries = layout?.structure ?? [];
	if (entries.length === 0) return null;
	return (
		<GridItem span={7} as="figure">
			<Panel variant="surface" padding="6" radius="lg" className={css({ height: '100%' })}>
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
			</Panel>
		</GridItem>
	);
}

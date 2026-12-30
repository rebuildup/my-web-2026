import { css, cx } from '../../styled-system/css';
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

/**
 * The structure tree's drawn hierarchy (Issue #1571 round 4 rework):
 * ONE vertical rail with a tick per entry, so the repository's own
 * top level reads as a hierarchy the eye can follow — not a prose
 * listing and not a grid of same-type boxes.
 */
const treeClassName = css({
	margin: '0',
	marginBlockStart: '5',
	marginInlineStart: '1',
	paddingInlineStart: '4',
	listStyleType: 'none',
	borderInlineStartWidth: '1px',
	borderInlineStartStyle: 'solid',
	borderInlineStartColor: 'border.strong',
});

const treeItemClassName = css({
	position: 'relative',
	paddingBlock: '2',
	paddingInlineStart: '0',
	'&::before': {
		content: '""',
		position: 'absolute',
		top: '1.05em',
		insetInlineStart: '-4',
		width: '4',
		borderTopWidth: '1px',
		borderTopStyle: 'solid',
		borderTopColor: 'border.strong',
	},
});

/**
 * The connection from the primary dotfiles plane down to the
 * pc-setup node: the rail continues below the panel, so the two
 * layers are JOINED in one hierarchy (what manages what, what uses
 * what) instead of sitting beside each other as text boxes.
 */
const relationRailClassName = css({
	marginBlockStart: '4',
	marginInlineStart: '3',
	paddingInlineStart: '5',
	paddingBlockEnd: '1',
	borderInlineStartWidth: '1px',
	borderInlineStartStyle: 'solid',
	borderInlineStartColor: 'border.strong',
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
	const { snapshot } = view;
	return (
		<>
			<SkipLink />
			<main id="main">
				{/* Issue #1526 — the entry composition is the shared
				    `PageHero` primitive (Issue #1163) on the 800px reading
				    measure (DS-1 §5.0, `containerVariant="default"`).
				    Issue #1571 re-audit: the hero's right column carries the
				    page's own SNAPSHOT FACTS (freshness state + pinned
				    README revision + dates — 保護対象), so the intro keeps
				    one JA purpose sentence and no longer restates the
				    pc-setup division in both JA and EN; the aside is where
				    the old sunken freshness band's facts now live (one
				    status surface instead of two). */}
				{/* Issue #1601 re-audit (2026-12-25): the hero is the
				    page's PURPOSE + the door into the structure diagram —
				    the English README lead quote, the pinned revision and
				    the verification dates all moved into the provenance
				    disclosure below, so acquisition facts live in exactly
				    one place instead of being restated at top and bottom. */}
				<PageHero
					containerVariant="default"
					labelledBy="dotfiles-hero-title"
					title="dotfiles"
					description="開発環境の設定をどう管理し、別のマシンでも使えるようにしているかを紹介します。"
					asideLabel="Snapshot"
					aside={<SnapshotStatus view={view} />}
				>
					<Cluster gap="4" className={css({ marginBlockStart: '6' })}>
						<Button
							as="a"
							variant="primary"
							size="sm"
							href="https://github.com/rebuildup/dotfiles"
							target="_blank"
							rel="noopener noreferrer"
						>
							GitHub で最新版を見る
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
								掲載時の README
							</Button>
						) : null}
					</Cluster>
				</PageHero>

				{snapshot ? <StructureSection snapshot={snapshot} /> : <MissingSnapshotSection />}

				{/* Issue #1298 — curated, not mirrored: the authored
				    structure section above carries the "so what", and the
				    upstream README excerpt is ONE collapsed disclosure.
				    The full text stays one click away (展開と出典は保護). */}
				{snapshot ? (
					<PageSection containerVariant="default" labelledBy="dotfiles-readme-heading" name="prose">
						<SectionHeading
							id="dotfiles-readme-heading"
							title="上流 README の抜粋"
							description="掲載時の README から、設定の仕組みや設計の理由を抜粋しました。"
						/>
						<Disclosure
							summary={`README の抜粋を読む（${snapshot.introduction.sections.length} 節）`}
							className={css({ marginBlockStart: '6' })}
						>
							{snapshot.introduction.sections.map((section) => (
								<ReadmeExcerpt key={section.id} section={section} />
							))}
						</Disclosure>
					</PageSection>
				) : null}

				<ProvenanceSection view={view} />
				<PageSection rhythm="closing">
					<Cluster as="nav" aria-label="関連ページ" gap="4">
						<TextLink href="/keyboard">キーボード配列を見る</TextLink>
						<TextLink href="/about">自己紹介に戻る</TextLink>
					</Cluster>
				</PageSection>
			</main>
		</>
	);
}

/**
 * The hero's right column: the snapshot's freshness STATE only —
 * StateMark + label (保護対象) plus the stale/unavailable notice.
 * Issue #1601 re-audit (2026-12-25): the verification dates and the
 * pinned README revision moved into the provenance disclosure, so
 * acquisition facts are stated once, at the source record — the
 * aside keeps only the state a reader needs before scrolling.
 */
function SnapshotStatus({ view }: { readonly view: ProjectIntroductionView }) {
	const { snapshot, freshness } = view;
	return (
		<div
			role="note"
			aria-label="snapshot の状態"
			className={css({
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'flex-start',
				gap: '2',
			})}
		>
			<Cluster gap="2">
				<StateMark kind={FRESHNESS_MARK[freshness]} size="sm" />
				<p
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
			</Cluster>
			{snapshot && freshness !== 'current' ? (
				<p className={css({ margin: '0', ...noteSansSm })}>
					{freshness === 'unavailable'
						? unavailableNotice(view.reason)
						: '最終確認から時間が経過しています。表示している内容は最新ではない可能性があります。'}
				</p>
			) : null}
		</div>
	);
}

/**
 * Issue #1571 — ONE structure diagram, ordered 主役 → 操作 → 詳細.
 *
 * The re-audit rejected (a) the blank right of the intro and (b)
 * relation boxes that only LIST relations in text. The composition
 * now is a single connected hierarchy:
 *
 *   1. 主役 — the dotfiles plane (`Panel surface`, accent badge)
 *      holding the repository's own top level as a DRAWN TREE (one
 *      rail, one tick per allowlisted `layout.structure` entry — the
 *      old separate directory box is gone).
 *   2. 操作 — three entries of the tree carry what they MANAGE and
 *      what they USE (home/ → $HOME link, agent-config/ → sibling
 *      submodule pins of Claude Code / Codex / OpenCode, script/ →
 *      the launcher and the Infisical runtime injection), each
 *      annotated with its upstream README section.
 *   3. 関係 — the rail continues BELOW the panel into the pc-setup
 *      node (subtle plane), so pc-setup ↔ dotfiles is an actual
 *      connection (pc-setup manages the machine; dotfiles is laid on
 *      top after bootstrap), not a prose sentence.
 *   4. 詳細 — the README excerpt section follows (protected).
 */
function StructureSection({
	snapshot,
}: {
	readonly snapshot: NonNullable<ProjectIntroductionView['snapshot']>;
}) {
	const layout = snapshot.introduction.sections.find((section) => section.id === 'layout');
	const entries = layout?.structure ?? [];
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
				description="ユーザーごとの設定は dotfiles、OS やアプリのセットアップは pc-setup で管理します。"
			/>

			{/* Layer — 主役: dotfiles, with its operations on the tree. */}
			<article id="dotfiles-layer" className={css({ marginBlockStart: '6' })}>
				<Panel variant="surface" padding="6" radius="lg">
					<Badge tone="accent">dotfiles</Badge>
					<h3 className={layerTitleClassName}>ユーザー設定</h3>
					{entries.length > 0 ? (
						<ul className={cx(listResetClassName, treeClassName)}>
							{entries.map((entry) => (
								<li key={entry} className={treeItemClassName}>
									<code className={chipClassName}>{entry}</code>
									<TreeNote entry={entry} readmeSections={readmeSections} />
								</li>
							))}
						</ul>
					) : null}
					<ReadmeLink section={readmeSections.get('layout')} label="Layout" />
				</Panel>
			</article>

			{/* Layer — 関係: the rail continues down to pc-setup. */}
			<div className={relationRailClassName}>
				<p className={css({ margin: '0', maxWidth: '48ch' })}>
					<span className={monoLabelClassName}>この層の下</span>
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
						マシンとパッケージは pc-setup が管理します。bootstrap が済んだマシンの上に、script/link
						と script/bootstrap がこの層を重ねます。
					</span>
				</p>
				<article className={css({ marginBlockStart: '3' })}>
					<Panel variant="subtle" padding="4" radius="lg">
						<Badge>pc-setup</Badge>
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
			</div>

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
		</PageSection>
	);
}

/**
 * One tree entry's operation — what that path manages/uses. Only the
 * three paths the snapshot's own README text names are annotated
 * (home/ mirrors $HOME; agent-config/ pins the sibling submodules;
 * script/agent.ts is the launcher and script/with-secrets the
 * Infisical wrapper); the remaining allowlisted entries render as
 * plain rows. Each annotation links into the upstream README section
 * that records it — the diagram's continuity into the README body.
 * The URL comes from the allowlisted section's `sourceUrl`, so the
 * page never invents a README anchor.
 */
function TreeNote({
	entry,
	readmeSections,
}: {
	readonly entry: string;
	readonly readmeSections: Map<string, IntroductionSection>;
}) {
	if (entry === 'home') {
		return (
			<div className={css({ marginBlockStart: '2' })}>
				<p className={bodyTextClassName}>
					→ $HOME へ個別にリンク。冪等で、未管理のファイルを上書きしません。
				</p>
				<ReadmeLink section={readmeSections.get('principles')} label="Principles" />
			</div>
		);
	}
	if (entry === 'agent-config') {
		return (
			<div className={css({ marginBlockStart: '2' })}>
				<p className={bodyTextClassName}>
					→ 共通設定を sibling submodule として commit で固定し、clone ごとの差を作りません。
				</p>
				<Cluster as="ul" gap="2" className={cx(listResetClassName, css({ marginBlockStart: '2' }))}>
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
					<ReadmeLink section={readmeSections.get('agent-launcher')} label="Agent launcher" />
				</Cluster>
			</div>
		);
	}
	if (entry === 'script') {
		return (
			<div className={css({ marginBlockStart: '2' })}>
				<p className={bodyTextClassName}>
					→ ランチャー (agent.ts) と Infisical ラッパー (with-secrets) の入口。secret
					の値はリポジトリに置かず、プロセス単位で注入します。
				</p>
				<Cluster gap="4" className={css({ marginBlockStart: '2' })}>
					<ReadmeLink section={readmeSections.get('agent-launcher')} label="Agent launcher" />
					<ReadmeLink
						section={readmeSections.get('decisions-and-research')}
						label="Decisions and research"
					/>
				</Cluster>
			</div>
		);
	}
	return null;
}

/**
 * One responsibility's link into the upstream README body. A missing
 * section id renders no link.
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
					// Issue #1618 — these are the article's own sub-headings
					// (the page's `h2` owns the section landmark), so they
					// ride the section-heading norm (lg / 18px) instead of
					// the pre-#1618 repeated `xl` (24px) / 700 face, which
					// out-sized the shared section heading above them.
					fontSize: 'lg',
					fontWeight: '700',
					lineHeight: '1.4',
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

function MissingSnapshotSection() {
	return (
		<PageSection containerVariant="default" labelledBy="dotfiles-missing-heading">
			<h2
				id="dotfiles-missing-heading"
				className={css({
					margin: '0',
					fontFamily: 'heading',
					// Issue #1618 — a section heading sits at the norm
					// (lg / 18px, 700); the pre-#1618 `2xl` (32px) face was
					// a pseudo-hero for an error state.
					fontSize: 'lg',
					fontWeight: '700',
					lineHeight: '1.4',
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
 * Issue #1571 — provenance as AUXILIARY information.
 *
 * The facts are protected — the pinned commit, the dates and the
 * availability stay rendered and linkable — but they are layered: the
 * collapsed summary line always shows the pinned README revision and
 * the last-verified date in one muted line, and the full record sits
 * inside the disclosure. No panel box: the section is a muted
 * footnote band on the ground tone. (The freshness STATE itself now
 * lives in the hero's snapshot aside; this section is the record.)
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
					{/* Issue #1601 re-audit (2026-12-25): the source record
					    is ONE collapsible — the upstream README lead quote,
					    the pinned revision, the dates and the sync
					    conditions all live here, so the hero no longer
					    restates acquisition facts. */}
					<blockquote
						lang="en"
						className={css({
							margin: '0',
							marginBlockEnd: '4',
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
							<TextLink href={snapshot.source.readmeUrl} target="_blank" rel="noopener noreferrer">
								{snapshot.source.owner}/{snapshot.source.repo}
							</TextLink>
						</cite>
					</blockquote>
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
					<p className={sourceNoteClassName} style={{ marginBlockStart: '16px' }}>
						同期は公開 README・リポジトリ metadata・既定ブランチの commit の 3
						読み取りだけを行い、内容が変わったとき、または週次の再確認が必要なときだけ snapshot
						を更新します。
					</p>
				</Disclosure>
			) : (
				<p className={bodyTextClassName}>
					snapshot の来歴を表示できません。上流リポジトリの README を直接確認してください。
				</p>
			)}
		</PageSection>
	);
}

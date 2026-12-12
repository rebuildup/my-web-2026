import { css } from '../../styled-system/css';
import { ScrollRegion } from '../editorial/blocks/table.tsx';
import { FigStamp, MarginSketch, SpecimenSheet, StampMark, Tape } from '../editorial/field-notes';
import { PageSection } from '../editorial/primitives/blocks/PageSection.tsx';
import { SectionHeading } from '../editorial/primitives/blocks/SectionHeading.tsx';
import { SkipLink } from '../editorial/primitives/blocks/SkipLink.tsx';
import { Badge } from '../editorial/primitives/controls/Badge.tsx';
import { Button } from '../editorial/primitives/controls/Button.tsx';
import { Disclosure } from '../editorial/primitives/controls/Disclosure.tsx';
import { Panel } from '../editorial/primitives/feedback/Panel.tsx';
import { StateMark } from '../editorial/primitives/feedback/StateMark.tsx';
import { TextLink } from '../editorial/primitives/feedback/TextLink.tsx';
import { Container } from '../editorial/primitives/layout/Container.tsx';
import { Cluster, Stack, listResetClassName } from '../editorial/primitives/layout/Flow.tsx';
import { Grid, GridItem } from '../editorial/primitives/layout/Grid.tsx';
import {
	leadingDisplay,
	noteMonoSm,
	noteSansSm,
	sizeDisplay,
} from '../editorial/primitives/type/shared-styles.ts';
import { RichText } from './RichText';
import type {
	FreshnessState,
	IntroductionSection,
	ProjectIntroductionView,
	ProjectSourceProvenance,
} from './types';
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

/**
 * File-level annotations for the boundary specimen sheet (Issue
 * #1266 design review). The two boundary panels say WHICH layer owns
 * what; this table says which top-level entries carry that ownership.
 * Every note restates something the committed snapshot already says —
 * the principles points (`home/` mirrors `$HOME`, secrets stay out of
 * Git), the launcher / agent-configuration summaries (`config`,
 * `agents`, `script`) and the ADR list (`docs`) — so the annotation
 * can never drift ahead of the source it cites. An entry the map does
 * not know still renders, with the neutral fallback note.
 */
const LAYOUT_ENTRY_NOTES: Readonly<
	Record<
		string,
		{
			readonly note: string;
			readonly stamp?: string;
			readonly flag?: 'important' | 'reference' | 'done';
		}
	>
> = {
	'.infisical.json': {
		note: 'Infisical への接続設定。secret 値は Git に置かず、プロセス単位で注入する。',
		stamp: 'secrets',
		flag: 'important',
	},
	config: {
		note: 'エージェントランチャーの宣言的設定 (config/agents.toml)。',
		stamp: 'launcher',
	},
	agents: {
		note: 'Claude Code / Codex / OpenCode の共通設定を sibling submodule として固定する。',
		stamp: 'pinned',
		flag: 'reference',
	},
	home: {
		note: '$HOME のミラー。管理対象ファイルを個別にリンクする。',
		stamp: 'mirror',
	},
	script: {
		note: 'link / bootstrap / with-secrets などの実行スクリプト群。',
		stamp: 'tooling',
	},
	docs: {
		note: '設計判断を記録した ADR。',
		stamp: 'records',
	},
	'AGENTS.md': {
		note: 'このリポジトリで働くエージェント向けの指示。',
		stamp: 'agent',
	},
};

const bodyTextClassName = css({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'md',
	lineHeight: '1.8',
	color: 'text.default',
	maxWidth: '720px',
});

const sourceNoteClassName = css({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'sm',
	lineHeight: '1.6',
	color: 'text.muted',
	maxWidth: '720px',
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
/**
 * Issue #1266 wave 4 — the archived specimen's section grammar:
 * every chapter heading carries its plate number in the margin
 * hand, same `FIG.n` stamp the field log uses.
 */
function figEyebrow(fig: string, label: string) {
	return (
		<span className={css({ display: 'inline-flex', alignItems: 'center', gap: '2' })}>
			<FigStamp fig={fig} />
			{label}
		</span>
	);
}

export function DotfilesIntroductionPage({ view }: DotfilesIntroductionPageProps) {
	const { snapshot } = view;
	return (
		<>
			<SkipLink />
			<main id="main">
				<PageSection rhythm="hero" hero="statement" labelledBy="dotfiles-hero-title">
					{/* Issue #1266 wave 4 — the archived specimen's entry:
					    tape pins the corner, and the ARCHIVED stamp marks
					    the catalogued artifact the page documents.
					    Round-17 review (Issue #1266): `ContourField`
					    drew its rings across the WHOLE sheet, crossing
					    the English body column and the directory card's
					    numeric column — `MarginSketch` reroutes the same
					    surveyor's traverse through the outer gutters
					    only (xl and up, where the margins can hold it),
					    the same fix `/activity` already carries. */}
					<div
						className={css({
							position: 'relative',
							// Round-20 review (Issue #1266, g02): the traverse
							// still crossed the intro — its left run landed
							// ON the body column and its foot ran under the
							// 「この snapshot の README」 button. Same fix
							// `/activity` already carries: `paddingInline`
							// steps the content `16` (64 px) in on each
							// side and `paddingBlockEnd` gives the foot
							// traverse a clear band, so the hand-drawn
							// border rides the plate's margin and connects
							// the file tree to the intro without crossing
							// a glyph. Rendered only where the sketch
							// itself renders (`xl`+).
							paddingBlockEnd: { base: '0', xl: '24' },
							paddingInline: { base: '0', xl: '16' },
						})}
					>
						<MarginSketch />
						<Tape position="top-right" rotate={5} width="72px" />
						<span className={css(noteMonoSm)}>
							FIELD LOG — CH.00 · /projects/dotfiles · archived specimen{' '}
							<StampMark rotate={-3}>Archived</StampMark>
						</span>
						{/* Issue #1341 — evidence-split hero: the page's
					    protagonist is the repository itself, so the committed
					    top-level listing (the same allowlisted `layout`
					    structure the README excerpt carries) sits in the
					    entry's right column instead of inside the Boundary
					    section. When the snapshot has no layout entries the
					    column is simply absent and the copy column keeps the
					    full measure. */}
						<Grid
							template="12"
							gap="10"
							// 11 column gaps × 40px = 440px — wider than a phone's
							// measure, which collapses every `minmax(0, 1fr)`
							// track to 0 and lets a span-12 item overflow the
							// page (mobile geometry audit). The wide beat is a
							// desktop composition; phones get the compact gap.
							columnGap={{ base: '4', lg: '10' }}
							className={css({ marginBlockStart: '2', alignItems: 'start' })}
						>
							<GridItem span={{ base: 12, lg: 7 }}>
								<div>
									<div
										className={css({
											display: 'flex',
											flexDirection: { base: 'column', lg: 'row' },
											alignItems: { base: 'flex-start', lg: 'flex-end' },
											justifyContent: 'space-between',
											gap: '6',
											marginBlockStart: '2',
										})}
									>
										<div>
											<h1
												id="dotfiles-hero-title"
												className={css({
													margin: '0',
													fontFamily: 'heading',
													fontSize: sizeDisplay,
													fontWeight: '700',
													lineHeight: leadingDisplay,
													letterSpacing: '-0.03em',
													color: 'text.default',
												})}
											>
												dotfiles
											</h1>
											<p
												lang="ja"
												className={css({
													margin: '0',
													marginBlockStart: '2',
													fontFamily: 'sans',
													fontSize: 'md',
													color: 'text.muted',
												})}
											>
												ユーザー設定・エージェント配線・実行時 secret 注入
											</p>
										</div>
										<Cluster gap="2">
											<Badge>user-level config</Badge>
											<Badge>agent wiring</Badge>
											<Badge>runtime secrets</Badge>
										</Cluster>
									</div>
									<p
										lang="ja"
										className={css({
											margin: '0',
											marginBlockStart: '6',
											fontFamily: 'sans',
											fontSize: 'lg',
											lineHeight: '1.8',
											color: 'text.default',
											maxWidth: '720px',
										})}
									>
										dotfiles は、開発マシンのユーザーレベル設定をまとめた公開リポジトリです。OS
										とパッケージの導入は pc-setup が担い、dotfiles はその上に、home
										設定のリンク、エージェント共通設定の固定、Infisical を介した実行時 secret
										注入を重ねます。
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
												maxWidth: '720px',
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
									{/* Issue #1298 — the impact summary the README mirror
					    lacked: what the excerpt actually contains, as
					    counts a scanner can read before deciding to
					    open the full text below. */}
									{snapshot ? <ImpactStats snapshot={snapshot} /> : null}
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
								</div>
							</GridItem>
							{snapshot ? (
								<GridItem span={{ base: 12, lg: 4 }} start={{ base: 1, lg: 9 }}>
									<RepoRootPanel snapshot={snapshot} />
								</GridItem>
							) : null}
						</Grid>
					</div>
				</PageSection>

				<FreshnessNotice view={view} />

				{snapshot ? <BoundarySection snapshot={snapshot} /> : <MissingSnapshotSection />}

				{/* Issue #1298 — curated, not mirrored: the authored
				    boundary section above carries the "so what", and the
				    upstream README excerpt is now ONE collapsed
				    disclosure instead of five full sections of mirror
				    text. The full text stays one click away. */}
				{snapshot ? (
					<PageSection separator labelledBy="dotfiles-readme-heading" name="prose">
						<SectionHeading
							id="dotfiles-readme-heading"
							eyebrow={figEyebrow('FIG.02', '02 — README')}
							title="上流 README の抜粋"
							description="公開 README から allowlist 抽出した全文です。通常は閉じたままにし、必要なときだけ開きます。"
						/>
						<Disclosure
							summary={`README の全 ${snapshot.introduction.sections.length} セクションを表示`}
							className={css({ marginBlockStart: '6' })}
						>
							{snapshot.introduction.sections.map((section, index) => (
								<ReadmeExcerpt key={section.id} section={section} index={index} />
							))}
						</Disclosure>
					</PageSection>
				) : null}

				{snapshot && snapshot.introduction['relatedRepositories'].length > 0 ? (
					<PageSection labelledBy="dotfiles-related-heading">
						<SectionHeading
							id="dotfiles-related-heading"
							eyebrow={figEyebrow('FIG.03', '03 — Related')}
							title="関連リポジトリ"
							description="上流 README が名指ししている、役割の異なるリポジトリです。"
						/>
						<Stack as="ul" gap="4" className={listResetClassName}>
							{snapshot.introduction['relatedRepositories'].map((repo) => (
								<li
									key={repo.url}
									className={css({
										paddingBlock: '4',
										borderBlockStartWidth: '1px',
										borderBlockStartStyle: 'solid',
										borderBlockStartColor: 'border.subtle',
									})}
								>
									<TextLink
										href={repo.url}
										target="_blank"
										rel="noopener noreferrer"
										className={css({
											fontFamily: 'mono',
											fontSize: 'md',
											fontWeight: '600',
										})}
									>
										{repo.label}
									</TextLink>
									<p className={sourceNoteClassName} style={{ marginBlockStart: '4px' }}>
										{repo.repo === 'pc-setup'
											? 'OS とパッケージの provisioning。dotfiles が前提とするマシン状態を作ります。'
											: '上流 README が参照する関連リポジトリです。'}
									</p>
								</li>
							))}
						</Stack>
					</PageSection>
				) : null}

				<ProvenanceSection view={view} />
			</main>
		</>
	);
}

function BoundarySection({
	snapshot,
}: {
	readonly snapshot: NonNullable<ProjectIntroductionView['snapshot']>;
}) {
	return (
		<PageSection labelledBy="dotfiles-boundary-heading">
			<SectionHeading
				id="dotfiles-boundary-heading"
				eyebrow={figEyebrow('FIG.01', '01 — Boundary')}
				title="dotfiles と pc-setup の境界"
				description="マシンを用意する層と、マシンが用意された後のユーザー設定を分けています。"
			/>
			<Grid columns={2} gap="4">
				{/* Issue #887: the panel separates itself from the page
				    by FILL, not by a hairline enclosure. `border.subtle`
				    is the system's decorative separator; the two
				    boundary panels are raised planes instead. */}
				<Panel as="article" variant="surface" padding="6" radius="lg">
					<div
						className={css({
							display: 'flex',
							alignItems: 'center',
							gap: '3',
							flexWrap: 'wrap',
						})}
					>
						<Badge tone="accent">dotfiles</Badge>
						{/* Issue #1266 design review — the two boundary
						    specimens carry plate labels so the file-level
						    ledger below can cite WHICH specimen each
						    entry belongs to. */}
						<span
							className={css({
								fontFamily: 'mono',
								fontSize: 'xs',
								letterSpacing: '0.1em',
								textTransform: 'uppercase',
								color: 'text.muted',
							})}
						>
							Specimen A
						</span>
					</div>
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
						home/ を $HOME にリンクし、Claude Code / Codex / OpenCode の共通設定を submodule の
						commit で固定します。secret はリポジトリに置かず、プロセス単位で注入します。
					</p>
					<p className={sourceNoteClassName} style={{ marginBlockStart: '8px' }}>
						上流 README の Principles と Layout が、この層の契約です。
					</p>
				</Panel>
				<Panel as="article" variant="surface" padding="6" radius="lg">
					<div
						className={css({
							display: 'flex',
							alignItems: 'center',
							gap: '3',
							flexWrap: 'wrap',
						})}
					>
						<Badge>pc-setup</Badge>
						<span
							className={css({
								fontFamily: 'mono',
								fontSize: 'xs',
								letterSpacing: '0.1em',
								textTransform: 'uppercase',
								color: 'text.muted',
							})}
						>
							Specimen B
						</span>
					</div>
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
			</Grid>
			<BoundaryLedger snapshot={snapshot} />
			<p className={sourceNoteClassName} style={{ marginBlockStart: '16px' }}>
				このページの抜粋元:{' '}
				<TextLink href={snapshot.source.readmeUrl} target="_blank" rel="noopener noreferrer">
					README.md @ {snapshot.source.commitSha.slice(0, 7)}
				</TextLink>
			</p>
		</PageSection>
	);
}

/**
 * BoundaryLedger — the file-level half of the boundary comparison
 * (Issue #1266 design review). The two panels above say WHICH layer
 * owns what; this specimen sheet says which top-level entries carry
 * that ownership, so the reader can walk from the diagram (Specimen
 * A / B) down to the actual files. Entries come from the same
 * allowlisted `layout` structure the hero panel lists — nothing here
 * invents a path the snapshot did not publish.
 */
function BoundaryLedger({
	snapshot,
}: {
	readonly snapshot: NonNullable<ProjectIntroductionView['snapshot']>;
}) {
	const layout = snapshot.introduction.sections.find((section) => section.id === 'layout');
	const entries = layout?.structure ?? [];
	if (entries.length === 0) return null;
	return (
		<SpecimenSheet
			as="figure"
			eyebrow="FIELD SHEET — dotfiles /"
			title="標本 A のトップレベル項目"
			titleLevel="h3"
			meta={`${entries.length} entries`}
			fig="FIG.01b"
			scale
			className={css({ marginBlockStart: '6' })}
		>
			<ul
				className={css({
					listStyle: 'none',
					margin: '0',
					padding: '0',
					display: 'flex',
					flexDirection: 'column',
				})}
			>
				{entries.map((entry) => {
					const note = LAYOUT_ENTRY_NOTES[entry];
					return (
						<li
							key={entry}
							className={css({
								display: 'flex',
								flexWrap: 'wrap',
								alignItems: 'baseline',
								gap: '2',
								paddingBlock: '3',
								borderBlockStartWidth: '1px',
								borderBlockStartStyle: 'solid',
								borderBlockStartColor: 'border.subtle',
								'&:first-of-type': { borderBlockStartWidth: '0' },
							})}
						>
							<code
								className={css({
									fontFamily: 'mono',
									fontSize: 'sm',
									fontWeight: '600',
									color: 'text.default',
									flexShrink: '0',
								})}
							>
								{entry}
							</code>
							<span
								className={css({
									flex: '1 1 16rem',
									minWidth: '0',
									fontFamily: 'sans',
									fontSize: 'sm',
									lineHeight: '1.6',
									color: 'text.default',
								})}
							>
								{note?.note ?? '上流 README の Layout が挙げるトップレベル項目。'}
							</span>
							{note?.stamp ? (
								<StampMark flag={note.flag} rotate={-2}>
									{note.stamp}
								</StampMark>
							) : null}
						</li>
					);
				})}
			</ul>
			<p className={sourceNoteClassName} style={{ marginBlockStart: '4' }}>
				標本 A（dotfiles）が実際に持つトップレベル項目です。標本 B（pc-setup）は OS
				とパッケージの層を持ち、この snapshot には対応するファイル一覧を含みません。
			</p>
		</SpecimenSheet>
	);
}

/**
 * One allowlisted README section inside the collapsed excerpt
 * (Issue #1298). No `PageSection` wrapper: the five excerpts share
 * ONE disclosure, so each renders as a hairline-separated block with
 * an `h3` — the page-level `h2` ("上流 README の抜粋") already owns
 * the section landmark.
 */
function ReadmeExcerpt({
	section,
	index,
}: {
	readonly section: IntroductionSection;
	readonly index: number;
}) {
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
			<p
				className={css({
					margin: '0',
					fontFamily: 'mono',
					fontSize: 'xs',
					letterSpacing: '0.08em',
					textTransform: 'uppercase',
					color: 'text.muted',
				})}
			>
				{`02.${index + 1} — README`}
			</p>
			<h3
				id={`dotfiles-excerpt-${section.id}`}
				className={css({
					margin: '0',
					marginBlockStart: '2',
					fontFamily: 'heading',
					fontSize: 'xl',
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
						maxWidth: '720px',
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
						maxWidth: '720px',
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
			<p className={css({ margin: '0', marginBlockStart: '4' })}>
				<TextLink href={section.sourceUrl} target="_blank" rel="noopener noreferrer">
					README の「{section.heading}」を読む
				</TextLink>
			</p>
		</div>
	);
}

function FreshnessNotice({ view }: { readonly view: ProjectIntroductionView }) {
	const { snapshot, freshness } = view;
	const isCurrent = freshness === 'current';
	return (
		<section
			aria-labelledby="dotfiles-freshness-heading"
			className={css({ paddingBlock: { base: '2', lg: '4' } })}
		>
			<Container>
				<div
					role="note"
					aria-labelledby="dotfiles-freshness-heading"
					className={css({
						display: 'flex',
						flexWrap: 'wrap',
						alignItems: 'center',
						gap: '4',
						paddingBlock: '2',
						paddingInline: '4',
						borderWidth: '1px',
						borderStyle: 'solid',
						borderColor: 'border.subtle',
						borderRadius: 'md',
						backgroundColor: isCurrent ? 'bg.canvas' : 'bg.subtle',
					})}
				>
					<StateMark kind={FRESHNESS_MARK[freshness]} size="sm" />
					<h2
						id="dotfiles-freshness-heading"
						className={css({
							margin: '0',
							fontFamily: 'mono',
							fontSize: 'xs',
							fontWeight: '600',
							color: 'text.muted',
						})}
					>
						{FRESHNESS_LABEL[freshness]}
					</h2>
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
			</Container>
		</section>
	);
}

function MissingSnapshotSection() {
	return (
		<PageSection labelledBy="dotfiles-missing-heading">
			<h2
				id="dotfiles-missing-heading"
				className={css({
					margin: '0',
					fontFamily: 'heading',
					fontSize: '2xl',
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
			<p className={css({ margin: '0', marginBlockStart: '4' })}>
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
	return (
		<PageSection separator labelledBy="dotfiles-provenance-heading" tone="raised">
			<SectionHeading
				id="dotfiles-provenance-heading"
				eyebrow={figEyebrow('FIG.04', '04 — Provenance')}
				title="このページについて"
				description="内容は公開 README から生成した snapshot です。表示のたびに上流へ問い合わせることはありません。"
			/>
			{snapshot ? (
				/* Issue #1266 wave 4 — the catalogue record: the
				   provenance fields mount on a specimen sheet so the
				   artifact's custodial data reads as a catalogued
				   entry, not a loose definition list. */
				<SpecimenSheet eyebrow="CATALOGUE RECORD" meta="provenance" fig="PLATE.04">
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
				</SpecimenSheet>
			) : (
				<p className={bodyTextClassName}>
					snapshot の来歴を表示できません。上流リポジトリの README を直接確認してください。
				</p>
			)}
			<p className={sourceNoteClassName} style={{ marginBlockStart: '24px' }}>
				同期は公開 README・リポジトリ metadata・既定ブランチの commit の 3
				読み取りだけを行い、内容が変わったとき、または週次の再確認が必要なときだけ snapshot
				を更新します。
			</p>
		</PageSection>
	);
}

/**
 * The impact summary (Issue #1298): counts computed from the committed
 * snapshot, so the hero states what the page contains before the
 * reader commits to the collapsed excerpt below. Nothing here is
 * authored prose — every number is read off the same data the sections
 * render.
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
				<div
					key={stat.label}
					className={css({ display: 'flex', alignItems: 'baseline', gap: '2' })}
				>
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
 * The repository's top level as a listing (Issue #1298) — the page's
 * visual anchor. Entries come from the allowlisted `layout` README
 * section's `structure` field, so the panel can never show a path the
 * snapshot did not publish. Rendered as text, not an invented tree:
 * the snapshot does not record which entries are directories.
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
		/* Issue #1266 wave 4 — the repo-root listing is the archived
		   specimen's sample: tape pins the panel's corner so the
		   `dotfiles /` figure reads as a filed exhibit. */
		<div className={css({ position: 'relative' })}>
			<Tape position="top-left" rotate={-6} width="56px" />
			<Panel
				as="figure"
				variant="surface"
				padding="6"
				radius="lg"
				className={css({ margin: '0', width: '100%' })}
			>
				<figcaption
					className={css({
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.08em',
						textTransform: 'uppercase',
						color: 'text.muted',
					})}
				>
					dotfiles /
				</figcaption>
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
		</div>
	);
}

import { css, cx } from '../../styled-system/css';
import { Badge } from '../editorial/primitives/Badge';
import { Button } from '../editorial/primitives/Button';
import { Container } from '../editorial/primitives/Container';
import { Disclosure } from '../editorial/primitives/Disclosure';
import { Cluster, Stack, listResetClassName } from '../editorial/primitives/Flow';
import { Grid, GridItem } from '../editorial/primitives/Grid';
import { PageSection } from '../editorial/primitives/PageSection';
import { Panel } from '../editorial/primitives/Panel';
import { SectionHeading } from '../editorial/primitives/SectionHeading';
import { SkipLink } from '../editorial/primitives/SkipLink';
import { StateMark } from '../editorial/primitives/StateMark';
import { TextLink } from '../editorial/primitives/TextLink';
import {
	leadingDisplay,
	noteMonoSm,
	noteSansSm,
	sizeDisplay,
} from '../editorial/primitives/shared-styles';
import { ArchivalStamp, CueTag, FilmFramePlate } from '../editorial/screening';
import { ScrollRegion } from '../editorial/table-code';
import { RichText } from './RichText';
import type {
	FreshnessState,
	IntroductionSection,
	ProjectIntroductionView,
	ProjectSourceProvenance,
} from './types';
import { availabilityLabel, unavailableNotice } from './unavailable-copy';

export interface DotfilesIntroductionPageProps {
	readonly view: ProjectIntroductionView;
}

/**
 * BoundaryMap — the page's lead figure (Issue #1266 round-7, g02).
 *
 * The review read the dotfiles/pc-setup split as "two same-shaped
 * explanation cards the reader must parse as prose". The boundary is
 * a RELATION, so the hero now draws it as one diagram: the machine
 * layer on top, the user-config layer below it, and the order arrow
 * between them — どちらが何を担うかが配置で読める. Every label
 * restates a fact the boundary section's prose and the upstream
 * README already own; nothing here invents a responsibility.
 */
function BoundaryMap() {
	return (
		<figure
			aria-label="dotfiles と pc-setup の境界図"
			className={css({ margin: '0', minWidth: '0' })}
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
				Boundary map — 先にマシン、次にユーザー設定
			</figcaption>
			<Stack gap="3" className={css({ marginBlockStart: '4' })}>
				<BoundaryLayer
					name="pc-setup"
					caption="マシンとパッケージ"
					items={['OS の初期化', 'パッケージの導入', 'dotfiles clone 前の bootstrap']}
				/>
				<div
					aria-hidden="true"
					className={css({
						display: 'flex',
						alignItems: 'center',
						gap: '3',
						paddingInlineStart: '4',
						color: 'text.muted',
					})}
				>
					<span className={css({ fontFamily: 'mono', fontSize: 'lg' })}>↓</span>
					<span className={css({ fontFamily: 'mono', fontSize: 'xs', letterSpacing: '0.06em' })}>
						dotfiles はその上に乗る
					</span>
				</div>
				<BoundaryLayer
					name="dotfiles"
					caption="ユーザー設定"
					emphasis
					items={[
						'home/ を $HOME にリンク',
						'agent 共通設定を submodule commit で固定',
						'Infisical 経由の実行時 secret 注入',
					]}
				/>
			</Stack>
		</figure>
	);
}

function BoundaryLayer({
	name,
	caption,
	items,
	emphasis = false,
}: {
	readonly name: string;
	readonly caption: string;
	readonly items: readonly string[];
	readonly emphasis?: boolean;
}) {
	return (
		<div
			className={css({
				padding: '5',
				backgroundColor: emphasis ? 'bg.surface' : 'bg.subtle',
				borderWidth: '1px',
				borderStyle: 'solid',
				borderColor: emphasis ? 'border.strong' : 'border.subtle',
				borderRadius: 'md',
				minWidth: '0',
			})}
		>
			<Cluster gap="3" align="baseline">
				<span
					className={css({
						fontFamily: 'mono',
						fontSize: 'md',
						fontWeight: '700',
						color: 'text.default',
					})}
				>
					{name}
				</span>
				<span className={css({ fontFamily: 'sans', fontSize: 'sm', color: 'text.muted' })}>
					{caption}
				</span>
				{emphasis ? <ArchivalStamp>This repository</ArchivalStamp> : null}
			</Cluster>
			<ul
				className={cx(
					listResetClassName,
					css({
						margin: '0',
						marginBlockStart: '3',
						display: 'flex',
						flexDirection: 'column',
						gap: '2',
					}),
				)}
			>
				{items.map((item) => (
					<li
						key={item}
						className={css({
							fontFamily: 'mono',
							fontSize: 'xs',
							lineHeight: '1.7',
							color: 'text.muted',
						})}
					>
						{item}
					</li>
				))}
			</ul>
		</div>
	);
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

/* The apply-order chips on the body boundary map (Issue #1266
   round-10, g02): mono labels that name which repository runs
   first, so the sequence reads before the layers below it. */
const boundaryOrderStyle = css({
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.08em',
	textTransform: 'uppercase',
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
	const { snapshot, freshness } = view;
	return (
		<>
			<SkipLink />
			<main id="main">
				<PageSection rhythm="hero" hero="statement" labelledBy="dotfiles-hero-title">
					<span className={css(noteMonoSm)}>projects · dotfiles</span>
					<CueTag
						index={0}
						label="Print"
						timecodeSeed={89}
						className={css({ marginBlockStart: '4' })}
					/>
					{/* Issue #1341 — evidence-split hero: the page's
					    protagonist sits in the entry's right column.
					    Issue #1266 round-7 (g02) replaced the repo
					    listing with the BoundaryMap — the
					    dotfiles/pc-setup split is the page's subject,
					    so the boundary diagram is the figure the
					    first view leads with. When the snapshot has
					    no layout entries nothing is lost: the map is
					    authored copy, not snapshot data. */}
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
						{/* Issue #1266 round-7 (g02) — the boundary IS the
						    lead figure now: one diagram places pc-setup
						    above dotfiles with each layer's duties as
						    positioned items, so the split reads before
						    any prose. The committed repo listing moved
						    into the Boundary section as reference
						    material under the diagram. */}
						<GridItem span={{ base: 12, lg: 5 }} start={{ base: 1, lg: 8 }}>
							<BoundaryMap />
						</GridItem>
					</Grid>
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
						<CueTag
							index={1}
							label="Excerpt"
							timecodeSeed={90}
							className={css({ marginBlockEnd: '4' })}
						/>
						<SectionHeading
							id="dotfiles-readme-heading"
							eyebrow="02 — README"
							title="上流 README の抜粋"
							description="公開 README から allowlist 抽出した全文です。通常は閉じたままにし、必要なときだけ開きます。"
						/>
						<FilmFramePlate
							timecodeSeed={91}
							className={css({ marginBlockStart: '6', padding: '6' })}
						>
							<Disclosure
								summary={`README の全 ${snapshot.introduction.sections.length} セクションを表示`}
							>
								{snapshot.introduction.sections.map((section, index) => (
									<ReadmeExcerpt key={section.id} section={section} index={index} />
								))}
							</Disclosure>
						</FilmFramePlate>
					</PageSection>
				) : null}

				{snapshot && snapshot.introduction.relatedRepositories.length > 0 ? (
					<PageSection labelledBy="dotfiles-related-heading">
						<CueTag
							index={2}
							label="Related"
							timecodeSeed={92}
							className={css({ marginBlockEnd: '4' })}
						/>
						<SectionHeading
							id="dotfiles-related-heading"
							eyebrow="03 — Related"
							title="関連リポジトリ"
							description="上流 README が名指ししている、役割の異なるリポジトリです。"
						/>
						<Stack as="ul" gap="4" className={listResetClassName}>
							{snapshot.introduction.relatedRepositories.map((repo) => (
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
	const layout = snapshot.introduction.sections.find((section) => section.id === 'layout');
	const hasRootListing = (layout?.structure.length ?? 0) > 0;
	return (
		<PageSection labelledBy="dotfiles-boundary-heading">
			<CueTag
				index={3}
				label="Boundary"
				timecodeSeed={93}
				className={css({ marginBlockEnd: '4' })}
			/>
			<SectionHeading
				id="dotfiles-boundary-heading"
				eyebrow="01 — Boundary"
				title="dotfiles と pc-setup の境界"
				description="マシンを用意する層と、マシンが用意された後のユーザー設定を分けています。"
			/>
			{/* Issue #1266 round-10 (g02) — the hero's boundary diagram
			    now STRUCTURES the body, not just introduces it: the
			    plate places the machine-side setup beside this
			    repository's own structure example, so which repo owns
			    what reads from position alone. Below the plate a
			    "where to verify" row names the exact README section
			    or repository that records each claim — and the README
			    excerpt section continues directly underneath. The
			    twin prose cards are gone: the layers carry the same
			    duties the hero map does, in the same grammar. */}
			<FilmFramePlate timecodeSeed={93} className={css({ marginBlockStart: '8', padding: '6' })}>
				<p className={css({ ...noteMonoSm, margin: '0' })}>
					Boundary map — 配置がそのまま説明: 先にマシン、次にユーザー設定
				</p>
				<Cluster gap="3" className={css({ marginBlockStart: '4' })}>
					<span className={boundaryOrderStyle}>01 — pc-setup</span>
					<span aria-hidden="true" className={css({ color: 'text.muted', fontFamily: 'mono' })}>
						→
					</span>
					<span className={boundaryOrderStyle}>02 — dotfiles · this repository</span>
				</Cluster>
				<div
					className={css({
						display: 'grid',
						gridTemplateColumns: {
							base: '1fr',
							lg: hasRootListing ? 'minmax(0, 5fr) minmax(0, 7fr)' : '1fr',
						},
						gap: '8',
						marginBlockStart: '6',
						alignItems: 'start',
					})}
				>
					<Stack gap="4" className={css({ minWidth: '0' })}>
						<BoundaryLayer
							name="pc-setup"
							caption="マシンとパッケージ — dotfiles が前提とする状態"
							items={['OS の初期化', 'パッケージの導入', 'dotfiles clone 前の bootstrap']}
						/>
						<p className={sourceNoteClassName}>
							ユーザー設定そのものは持ちません。境界は上流 README の Principles と ADR-0002
							に記録されています。
						</p>
						<TextLink
							href="https://github.com/rebuildup/pc-setup"
							target="_blank"
							rel="noopener noreferrer"
						>
							rebuildup/pc-setup
						</TextLink>
					</Stack>
					<Stack gap="4" className={css({ minWidth: '0' })}>
						<BoundaryLayer
							name="dotfiles"
							caption="ユーザー設定 — このリポジトリ"
							emphasis
							items={[
								'home/ を $HOME にリンク',
								'agent 共通設定を submodule commit で固定',
								'Infisical 経由の実行時 secret 注入',
							]}
						/>
						{/* The CENTER of the map: this repository's own
						    structure example, committed from the README
						    layout section — the thing pc-setup prepares
						    the machine FOR. */}
						{hasRootListing ? <RepoRootPanel snapshot={snapshot} /> : null}
					</Stack>
				</div>
				<div className={css({ marginBlockStart: '8' })}>
					<p className={css({ ...noteMonoSm, margin: '0', marginBlockEnd: '3' })}>
						Where to verify — 説明の確かめ先
					</p>
					<Cluster as="ul" gap="4" className={listResetClassName}>
						{snapshot.introduction.sections
							.filter((section) => section.id === 'principles' || section.id === 'layout')
							.map((section) => (
								<li key={section.id}>
									<TextLink href={section.sourceUrl} target="_blank" rel="noopener noreferrer">
										README — {section.heading}
									</TextLink>
								</li>
							))}
						<li>
							<TextLink href="#dotfiles-readme-heading">このページの README 抜粋</TextLink>
						</li>
						<li>
							<TextLink
								href="https://github.com/rebuildup/pc-setup"
								target="_blank"
								rel="noopener noreferrer"
							>
								pc-setup repository
							</TextLink>
						</li>
					</Cluster>
				</div>
			</FilmFramePlate>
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
			<CueTag
				index={3}
				label="Boundary"
				timecodeSeed={93}
				className={css({ marginBlockEnd: '4' })}
			/>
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
			<CueTag
				index={4}
				label="Provenance"
				timecodeSeed={94}
				className={css({ marginBlockEnd: '4' })}
			/>
			<SectionHeading
				id="dotfiles-provenance-heading"
				eyebrow="04 — Provenance"
				title="このページについて"
				description="内容は公開 README から生成した snapshot です。表示のたびに上流へ問い合わせることはありません。"
			/>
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
			value: snapshot.introduction.relatedRepositories.length,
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
	);
}

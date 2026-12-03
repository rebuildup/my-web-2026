import { css, cx } from '../../../styled-system/css';
import { SectionSpy } from '../../editorial/nav';
import { Badge } from '../../editorial/primitives/Badge';
import { Button } from '../../editorial/primitives/Button';
import { Container } from '../../editorial/primitives/Container';
import { Disclosure } from '../../editorial/primitives/Disclosure';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/Flow';
import { Split } from '../../editorial/primitives/Grid';
import { MaterialSymbol } from '../../editorial/primitives/MaterialSymbol';
import { PageSection } from '../../editorial/primitives/PageSection';
import { SectionHeading } from '../../editorial/primitives/SectionHeading';
import { SkipLink } from '../../editorial/primitives/SkipLink';
import { TextLink } from '../../editorial/primitives/TextLink';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/material-symbol-paths';
import {
	bodySansSmLoose,
	eyebrowMonoXs,
	ledeSansLg,
	noteMonoSm,
	noteSansXsBody,
	pageTitleFlush,
	vStackGap1,
} from '../../editorial/primitives/shared-styles';
import { CueTag, FilmFramePlate } from '../../editorial/screening';
import { CodeBlock, DataTable, type TableRow } from '../../editorial/table-code';
import { BIOME_SETTINGS_COLUMNS } from './biome-settings-table';
import type { StackItemView, StackPageData, StackSectionView } from './resolve';
import type { StackCheckStatus, StackFactRow } from './stack';

/**
 * `/stack` page composition (Issue #381).
 *
 * Presentation only — the article data lives in `stack.ts` and the
 * resolved versions arrive through the route loader (`load.ts`), so
 * this component renders exactly what the server resolved and never
 * re-derives a fact.
 *
 * Layout mirrors `/links`: skip link → hero → one section per
 * `STACK_SECTIONS` entry → item rows. Sections are mapped from the
 * data array, so a later Issue appending a section needs no change
 * here.
 *
 * Undetermined contract: an item whose version could not be resolved
 * renders the 「未確定」 badge instead of a guessed value — the same
 * fail-closed posture the data module documents.
 */
/**
 * StackAtlas — the `/stack` first-view protagonist (Issue #1340,
 * epic #1266 wave 3, `docs/visual/hero-protagonist-vocabulary.md`
 * §3.4 `data-led`).
 *
 * The page's subject is the ENGINEERING WHOLE — every adopted
 * technology, its section, its count — so the entry shows the whole
 * map before any prose: one row per section, the section's own title
 * as the link into its detail block, and every item name set as a
 * dense mono index. It is the wave-2 `StackIndex` promoted from a
 * 4-track aside to the hero's main column, with the items themselves
 * (not just counts) now visible.
 *
 * Data-honest by construction: rows and tags are derived from
 * `data.sections` — nothing is hand-listed, so a section appended
 * later appears here without a second edit.
 */
function StackAtlas({ sections }: { readonly sections: readonly StackSectionView[] }) {
	return (
		<ol
			data-testid="stack-atlas"
			className={css({
				margin: '0',
				padding: '0',
				listStyle: 'none',
				borderBlockStartWidth: '1px',
				borderBlockStartStyle: 'solid',
				borderBlockStartColor: 'border.subtle',
			})}
		>
			{sections.map((section, index) => (
				<li
					key={section.id}
					data-testid={`stack-atlas-${section.id}`}
					className={css({
						paddingBlock: '4',
						borderBlockEndWidth: '1px',
						borderBlockEndStyle: 'solid',
						borderBlockEndColor: 'border.subtle',
					})}
				>
					{/* The head row is the shared `Cluster` at baseline —
					    number · title · EN label · count — not a hand-rolled
					    flex literal (C-7). */}
					<Cluster gap="3" align="baseline">
						<span
							aria-hidden="true"
							className={css({
								fontFamily: 'mono',
								fontSize: 'xs',
								fontVariantNumeric: 'tabular-nums',
								color: 'text.muted',
								minWidth: '3ch',
							})}
						>
							{String(index + 1).padStart(2, '0')}
						</span>
						<TextLink href={`#stack-section-${section.id}`} className={css({ fontWeight: '600' })}>
							<span>{section.title}</span>
						</TextLink>
						<span
							className={css({
								fontFamily: 'mono',
								fontSize: 'xs',
								letterSpacing: '0.04em',
								color: 'text.muted',
							})}
						>
							{section.titleEn}
						</span>
						<span
							className={css({
								marginInlineStart: 'auto',
								fontFamily: 'mono',
								fontSize: 'xs',
								fontVariantNumeric: 'tabular-nums',
								color: 'text.muted',
							})}
						>
							{section.items.length} 件
						</span>
					</Cluster>
					<p
						className={css({
							margin: '0',
							marginBlockStart: '2',
							marginInlineStart: '5ch',
							fontFamily: 'mono',
							fontSize: 'xs',
							lineHeight: '1.9',
							color: 'text.muted',
						})}
					>
						{section.items.map((item, itemIndex) => (
							<span key={item.id}>
								{itemIndex > 0 ? <span aria-hidden="true"> · </span> : null}
								{item.name}
							</span>
						))}
					</p>
				</li>
			))}
		</ol>
	);
}

export function StackPage({ data }: { data: StackPageData }) {
	return (
		<>
			<SkipLink />
			{/* Issue #1320 — the sticky section index: once the hero has
			    scrolled away, a quiet mono strip pinned to the top names
			    the current section and links every one. Same mechanism
			    as `/about` (Issue #1296), shared through
			    `editorial/nav/SectionSpy`. */}
			<SectionSpy
				items={data.sections}
				idKey="id"
				labelKey="titleEn"
				idPrefix="stack-section-"
				ariaLabel="Section index"
			/>
			{/* Issue #1340 — the entry is the stack's own MAP, not the
			    shared PageHero text block: `StackAtlas`, the whole
			    section/item inventory rendered data-led, is the
			    protagonist. Issue #1266 round-3 (g05) — the title
			    cluster now owns a full-width programme header above
			    the atlas: the round-3 review caught the h1 clipped
			    by the atlas plate in the old side-by-side rail, and
			    a map reads better at full measure anyway. The wave-2
			    right-column `StackIndex` stays gone — the atlas IS
			    the index, promoted to the protagonist. */}
			<PageSection rhythm="hero" labelledBy="stack-hero-title">
				<Container>
					{/* Issue #1266 round-3 (g05) — the hero is now a
					    programme header over a full-width screen: the
					    title cluster owns the whole measure (the h1 can
					    never be clipped by a neighbouring plate — the
					    round-3 defect), and the atlas, the page's
					    protagonist, gets the full width a map needs. */}
					<div className={css({ maxWidth: '720px' })}>
						{/* The rail eyebrow reuses the shared mono base
						    (`noteMonoSm`) plus the hero rail's margin and
						    tracking — `PageHero`'s computed style without
						    re-declaring its literal (C-7). */}
						<p
							className={css({
								...noteMonoSm,
								margin: '0',
								letterSpacing: '0.04em',
							})}
						>
							my-web-2026 · /stack
						</p>
						{/* Issue #1266 design-expansion round 2 (g05
						    review) — the bilingual string used to break
						    「スタック」 mid-word inside the 4-track
						    rail. The Japanese half is now unbreakable
						    and the EN half may drop to its own line;
						    the h1's text content is unchanged. */}
						<h1 id="stack-hero-title" className={css(pageTitleFlush, { marginBlockStart: '4' })}>
							<span className={css({ whiteSpace: 'nowrap' })}>開発スタック</span> / Stack
						</h1>
						<p className={css(ledeSansLg, { marginBlockStart: '6', textWrap: 'pretty' })}>
							このサイトの技術選定を、採用理由と根拠ファイルへのリンク付きで記録した一覧です。version
							は package.json と profile.yaml
							から読み取り、判断の背景は各項目の「採用理由」が語ります。検討して見送った案は末尾の
							Exploration 節に分けています。
						</p>
						<p
							className={css({
								margin: '0',
								marginBlockStart: '6',
								fontFamily: 'mono',
								fontSize: 'sm',
								fontVariantNumeric: 'tabular-nums',
								color: 'text.muted',
							})}
							data-testid="stack-hero-counts"
						>
							{data.sections.length} sections ·{' '}
							{data.sections.reduce((count, section) => count + section.items.length, 0)} items
						</p>
						{/* Issue #1266 design expansion — the spec sheet's
						    cue marker: the booth calls this reel CUE 00. */}
						<CueTag
							index={0}
							label="Projection booth"
							timecodeSeed={34}
							className={css({ marginBlockStart: '8' })}
						/>
					</div>
					{/* Issue #1266 design-fix round 5 (g05) — the page's
					    MASTER plate comes first: one request enters the
					    Worker and splits into pages / API / data. The
					    atlas below is demoted to the section index it
					    always was — the flow is what the first view is
					    about. */}
					<MasterFlowDiagram />
					<p
						className={css({
							...noteMonoSm,
							margin: '0',
							marginBlockStart: '8',
							marginBlockEnd: '4',
						})}
					>
						Section index — 章一覧 / reference
					</p>
					{/* The atlas is the equipment schedule projected
					    through the gate: a film-frame plate with its
					    own timecode (Issue #1266 design expansion). */}
					<FilmFramePlate timecodeSeed={35} className={css({ padding: '6' })}>
						<StackAtlas sections={data.sections} />
					</FilmFramePlate>
				</Container>
			</PageSection>
			<main id="main">
				{data.sections.map((section, index) => (
					<StackSectionBlock key={section.id} section={section} index={index + 1} />
				))}
				{/* Issue #1297 — the closing band: the reference list ends
				    with a next step (contact / the repository itself)
				    instead of dead-ending at the last item. */}
				<PageSection
					labelledBy="stack-closing-heading"
					rhythm="closing"
					tone="inverse"
					separator
					name="contact"
				>
					<SectionHeading
						id="stack-closing-heading"
						eyebrow="Next"
						title="スタックの判断について話す"
						titleEn="Keep in touch"
						description="この一覧は公開リポジトリの設定ファイルと検証記録から生成しています。技術選定の背景・記事執筆の相談・掲載の訂正は contact の verified channel から、実装の一次情報は GitHub repository からどうぞ。"
						variant="spread"
					>
						<Cluster gap="3">
							<Button as="a" href="/contact" variant="primary">
								<span lang="ja">Contact を見る</span>
								<MaterialSymbol d={ARROW_FORWARD_PATH} size={18} />
							</Button>
							{/* Issue #1323 — `Button variant="secondary"` is not
							    inverse-safe: on an inverse tone `bg.surface`
							    steps to `mono.surface.control` while
							    `text.default` steps to `mono.ink.inverse`,
							    which axe measures below AA in both
							    appearances. The tone contract only promises
							    Button/TextLink correctness for the primary
							    operation fill, so the reference link takes
							    the chip affordance instead. */}
							<TextLink
								href="https://github.com/rebuildup/my-web-2026"
								target="_blank"
								rel="noopener noreferrer"
								variant="chip"
							>
								<span>GitHub repository</span>
								<MaterialSymbol d={ARROW_FORWARD_PATH} size={18} />
							</TextLink>
						</Cluster>
					</SectionHeading>
				</PageSection>
			</main>
		</>
	);
}

function StackSectionBlock({
	section,
	index,
}: {
	section: StackSectionView;
	index: number;
}) {
	// Issue #1266 round-4 (g05) — the chapter diagram annotates its
	// positions with the item rows' 採用理由 and 根拠 links, so the
	// diagram components resolve item ids against this map.
	const itemIndex = new Map(section.items.map((item) => [item.id, item]));
	return (
		<PageSection
			labelledBy={`stack-section-${section.id}`}
			separator
			testId={`stack-section-${section.id}`}
			// Issue #1320 — the page's sections get the same monochrome
			// ladder `/about` uses (Issue #1166): alternating `sunken`
			// bands break the uniform two-column wall into positional
			// groups without adding hue. The closing band stays
			// `inverse`, outside this rhythm.
			tone={index % 2 === 0 ? 'sunken' : 'ground'}
		>
			{/* Issue #1266 design expansion — each spec section is a
			    cue on the changeover: the projectionist calls it by
			    number before the next reel loads. */}
			<CueTag
				index={index}
				label={section.titleEn}
				timecodeSeed={50 + index}
				className={css({ marginBlockEnd: '4' })}
			/>
			<SectionHeading
				id={`stack-section-${section.id}`}
				eyebrow={`${String(index).padStart(2, '0')} — ${section.titleEn}`}
				title={section.title}
				description={section.description}
				variant="default"
			/>
			{/* Issue #1266 design-fix — the runtime chapter opens with
			    the delivery map the item rows then itemize: request →
			    Worker → the four surfaces it dispatches to, with the
			    D1 / R2 bindings named where they attach. Every label
			    restates a fact the section's own items carry. */}
			{section.id === 'runtime' ? <RequestFlowDiagram byId={itemIndex} /> : null}
			{/* Issue #1266 design-expansion round 2 (g05 review) — the
			    delivery and component-integration chapters each carry
			    ONE ordered relation, so each opens with its pipeline
			    drawn as a stage chain instead of repeating the item
			    rows' left-name / right-description rhythm. */}
			{section.id === 'delivery' ? (
				<ChapterFlowDiagram
					stages={DELIVERY_STAGES}
					notes={DELIVERY_NOTES}
					timecodeSeed={61}
					byId={itemIndex}
				/>
			) : null}
			{section.id === 'component-integration' ? (
				<ChapterFlowDiagram
					stages={INTEGRATION_STAGES}
					notes={INTEGRATION_NOTES}
					timecodeSeed={62}
					byId={itemIndex}
				/>
			) : null}
			{/* Issue #1266 round-3 (g05) — EVERY chapter now leads with
			    its own diagram, not only the three that already had
			    one: the data chapter draws the binding→store
			    connections, the styling chapter the token ladder,
			    the quality chapter the tool bench, and the biome
			    chapter the config → check pipeline. Round-5 (g05)
			    tunes each protagonist to its subject — runtime
			    branches, storage connects, quality gates run in
			    time. The item rows stay the reference ledger below
			    each diagram. */}
			{/* Issue #1266 round-5 (g05) — the data chapter's
			    protagonist is the CONNECTION map, not a pipeline:
			    every stored byte reaches its store through a named
			    binding, so the chapter draws binding → store pairs
			    instead of an ordered chain. */}
			{section.id === 'data' ? (
				<ChapterConnectionDiagram
					connections={DATA_CONNECTIONS}
					notes={DATA_NOTES}
					timecodeSeed={63}
					byId={itemIndex}
				/>
			) : null}
			{section.id === 'styling' ? (
				<ChapterFlowDiagram
					stages={STYLE_STAGES}
					notes={STYLE_NOTES}
					timecodeSeed={64}
					byId={itemIndex}
				/>
			) : null}
			{section.id === 'quality' ? (
				<ChapterNodeField nodes={QUALITY_NODES} timecodeSeed={65} byId={itemIndex} />
			) : null}
			{section.id === 'biome' ? (
				<ChapterFlowDiagram
					stages={BIOME_STAGES}
					notes={BIOME_NOTES}
					timecodeSeed={66}
					byId={itemIndex}
				/>
			) : null}
			{section.id === 'exploration' ? (
				<ChapterNodeField nodes={EXPLORATION_NODES} timecodeSeed={67} byId={itemIndex} />
			) : null}
			{/* Issue #1266 round-4 (g05) — the item ledger is the
			    SECONDARY reading now: the chapter diagram above
			    carries each position's 採用理由 and 根拠 links, so
			    this list is demoted to a quiet spec sheet — smaller
			    name, tighter rhythm — the reference record, not the
			    composition. */}
			<p
				className={css({
					...noteMonoSm,
					margin: '0',
					marginBlockStart: '8',
					marginBlockEnd: '4',
				})}
			>
				Spec ledger — 項目一覧 / reference
			</p>
			<Stack
				as="ul"
				gap="0"
				data-testid={`stack-items-${section.id}`}
				className={cx(listResetClassName, css({ marginBlockStart: '4' }))}
			>
				{section.items.map((item, itemIndex) => (
					<StackItemRow key={item.id} item={item} spec={itemIndex + 1} />
				))}
			</Stack>
		</PageSection>
	);
}

function StackItemRow({ item, spec }: { item: StackItemView; spec: number }) {
	return (
		<Split as="li" rowGap="4" separated data-testid={`stack-item-${item.id}`}>
			<div
				className={css({
					display: 'flex',
					flexDirection: 'column',
					gap: '2',
					alignItems: 'flex-start',
					minWidth: '0',
				})}
			>
				{/* Issue #1266 design expansion — the spec sheet's line
				    number: every adopted technology is a numbered entry
				    on the booth's equipment list. */}
				<span
					className={css({
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.12em',
						color: 'text.muted',
					})}
				>
					SPEC {String(spec).padStart(2, '0')}
				</span>
				<h3
					className={css({
						margin: '0',
						fontFamily: 'sans',
						fontSize: 'md',
						fontWeight: '700',
						color: 'text.default',
					})}
				>
					{item.name}
				</h3>
				<VersionBadge version={item.version} />
			</div>
			<Stack gap="3" className={css({ minWidth: '0' })}>
				<p
					className={css({
						margin: '0',
						fontFamily: 'sans',
						fontSize: 'sm',
						lineHeight: '1.7',
						color: 'text.muted',
					})}
				>
					{item.responsibility}
				</p>
				{/* Issue #1320 — the 採用理由 is the page's decision
				    content, not a footnote: it gets a mono eyebrow label
				    and default-ink body copy instead of the muted note
				    style, so the reason reads before the evidence
				    links rather than after them. */}
				<div className={css(vStackGap1)} data-testid={`stack-reason-${item.id}`}>
					<span className={css(eyebrowMonoXs)}>採用理由</span>
					<p className={css(bodySansSmLoose)}>{item.reason}</p>
				</div>
				{item.settings !== undefined && item.settings.length > 0 ? (
					// Issue #1297 — the biome.json dump is reference data,
					// not narrative: it collapses behind a Disclosure so
					// the decision (採用理由 / before-after) reads first.
					<div data-testid={`stack-settings-${item.id}`}>
						<Disclosure summary="biome.json の設定値（リクエスト時にファイルから読み取り）">
							<DataTable
								caption="biome.json の設定値"
								columns={BIOME_SETTINGS_COLUMNS}
								rows={biomeSettingsRows(item.settings)}
								compact
							/>
						</Disclosure>
					</div>
				) : null}
				{item.checks !== undefined && item.checks.length > 0 ? (
					<StackChecks checks={item.checks} itemId={item.id} />
				) : null}
				{item.caseStudy !== undefined ? (
					// Issue #1297 — a stack item that a published project
					// documents links INTO that case study, so the
					// reference list connects to the narrative surface.
					<p className={css({ margin: '0' })}>
						<TextLink href={item.caseStudy.href}>
							<span>{item.caseStudy.label}</span>
							<span aria-hidden="true"> →</span>
						</TextLink>
					</p>
				) : null}
				{item.evidence.length > 0 ? (
					<Cluster as="ul" aria-label="根拠 source" className={listResetClassName}>
						{item.evidence.map((link) => (
							<li key={link.href}>
								<TextLink
									href={link.href}
									target="_blank"
									rel="noopener noreferrer"
									className={css({
										fontFamily: 'mono',
										fontSize: 'xs',
										fontWeight: '600',
										display: 'inline-flex',
										alignItems: 'center',
										minHeight: '6',
									})}
								>
									<span>{link.label}</span>
									<span aria-hidden="true">↗</span>
								</TextLink>
							</li>
						))}
					</Cluster>
				) : null}
			</Stack>
			{item.samples !== undefined && item.samples.length > 0 ? (
				/* Issue #1266 design-fix — code comparisons are the
				   chapter's protagonist, so the samples break out of
				   the 8-track reason column and take the row's full
				   measure (`gridColumn: 1 / -1` spans both Split
				   tracks; on the single-column mobile grid it is
				   simply the next row), and each block passes
				   `wide` so the 640px measure cap lifts with it.
				   The before/after pair and the compression
				   comparison were clipped at the column's right
	   				   edge inside the narrow scroll box; at the
				   section's full width each `data-code-scroll`
				   region gains ~290 px of readable line before it
				   must scroll — and it still scrolls inside its
				   own box, never the page. */
				<Stack
					data-testid={`stack-samples-${item.id}`}
					gap="4"
					className={css({ gridColumn: '1 / -1', minWidth: '0' })}
				>
					{item.samples.map((sample) => (
						<Stack key={sample.label} gap="2" className={css({ minWidth: '0' })}>
							{/* Issue #1266 design-expansion round 2 (g05
							    review) — these comparison blocks are the
							    chapter's protagonist, so they render at
							    `compact` density (more of each long line
							    fits the frame) and carry a visible scroll
							    cue: the `data-code-scroll` region already
							    scrolls by keyboard, but a static capture
							    could not tell. The hint names the gesture,
							    never invents content. */}
							<CodeBlock
								label={sample.label}
								code={sample.code}
								language={sample.language}
								wide
								compact
							/>
							<p className={css(noteMonoSm)}>⟶ scroll inside the frame for the full line</p>
							{sample.note !== undefined ? (
								<p className={css(noteSansXsBody)}>{sample.note}</p>
							) : null}
						</Stack>
					))}
				</Stack>
			) : null}
		</Split>
	);
}

/**
 * MasterFlowDiagram — the `/stack` master plate (Issue #1266
 * design-fix round 5, g05): the page opens with ONE overview —
 * a request enters the Worker and splits into the three
 * destinations the whole stack exists to serve: pages, the API
 * boundary and data. Every label restates a fact the runtime and
 * data chapters' item rows own (`src/server.ts` path dispatch,
 * the Hono prefixes, the D1 / R2 / Static Assets bindings);
 * nothing here invents a route. Pure HTML — real text a screen
 * reader reads as the same facts.
 */
function MasterFlowDiagram() {
	return (
		<FilmFramePlate timecodeSeed={36} className={css({ padding: '6' })}>
			<div>
				<p className={css({ ...noteMonoSm, margin: '0', marginBlockEnd: '6' })}>
					System map — リクエストが Worker に入り、3 つの行き先へ分かれる
				</p>
				<Stack gap="6">
					<div
						className={css({
							display: 'flex',
							alignItems: 'center',
							flexWrap: 'wrap',
							gap: '3',
						})}
					>
						<FlowNode title="Request" sub="browser · webhook · api client" />
						<span aria-hidden="true" className={css(flowArrowClass)}>
							→
						</span>
						<FlowNode title="Cloudflare Worker" sub="src/server.ts — path dispatch" emphasis />
					</div>
					<div
						className={css({
							display: 'flex',
							alignItems: 'flex-start',
							flexWrap: 'wrap',
							gap: '3',
							paddingInlineStart: '4',
						})}
					>
						<FlowNode
							title="Pages — TanStack Start"
							sub="file-based routes · SSR · server functions"
						/>
						<FlowNode
							title="API boundary — Hono"
							sub="/api/v1/* · /webhooks/* · /oauth/* · /integrations/*"
						/>
						<FlowNode title="Data — bindings" sub="D1 · R2 · Workers Static Assets" />
					</div>
				</Stack>
			</div>
		</FilmFramePlate>
	);
}

/**
 * The request-flow schematic (Issue #1266 design-fix): the runtime
 * chapter's first block shows HOW a request travels before the
 * item rows enumerate WHAT carries it. Pure HTML — every node is
 * real text, so the diagram reads to a screen reader as the same
 * facts the rows below state. The labels restate the section's own
 * data (`server.ts` dispatch, the Hono boundary prefixes, the
 * Static Assets / R2 / D1 bindings); nothing here invents a route.
 */
function RequestFlowDiagram({
	byId,
}: {
	byId: ReadonlyMap<string, StackItemView>;
}) {
	return (
		<FilmFramePlate timecodeSeed={41} className={css({ marginBlock: '8', padding: '6' })}>
			<div>
				<Stack gap="6">
					<div
						className={css({
							display: 'flex',
							alignItems: 'center',
							flexWrap: 'wrap',
							gap: '3',
						})}
					>
						<FlowNode title="Request" sub="browser · webhook · api client" />
						<span aria-hidden="true" className={css(flowArrowClass)}>
							→
						</span>
						<FlowNode title="Cloudflare Worker" sub="src/server.ts — path dispatch" emphasis />
					</div>
					<AnnotatedBranchList branches={FLOW_BRANCHES} byId={byId} />
				</Stack>
			</div>
		</FilmFramePlate>
	);
}

/**
 * The annotation list every chapter flow diagram shares: each row
 * names a supporting fact (a verification-only surface, a secret
 * store, an ownership boundary) as `title — qualifier`, the same
 * restated-facts posture `RequestFlowDiagram` documents.
 */
function FlowNoteList({
	branches,
}: {
	branches: readonly { title: string; sub: string }[];
}) {
	return (
		<ul
			className={cx(
				listResetClassName,
				css({
					display: 'flex',
					flexDirection: 'column',
					gap: '2',
					paddingInlineStart: '4',
				}),
			)}
		>
			{branches.map((branch) => (
				<li
					key={branch.title}
					className={css({
						display: 'flex',
						alignItems: 'baseline',
						flexWrap: 'wrap',
						gap: '3',
					})}
				>
					<span aria-hidden="true" className={css({ color: 'text.muted' })}>
						→
					</span>
					<span
						className={css({
							fontFamily: 'sans',
							fontSize: 'md',
							fontWeight: '600',
							color: 'text.default',
							minWidth: '40',
						})}
					>
						{branch.title}
					</span>
					<span
						className={css({
							fontFamily: 'sans',
							fontSize: 'sm',
							lineHeight: '1.6',
							color: 'text.muted',
						})}
					>
						{branch.sub}
					</span>
				</li>
			))}
		</ul>
	);
}

/**
 * Position annotations (Issue #1266 round-4, g05): the items a
 * diagram position stands for, each carrying its 採用理由 and 根拠
 * links — the diagram is the primary reading, the spec ledger below
 * the secondary record. Resolved by id against the section's own
 * item rows; an id that resolves to nothing renders nothing.
 */
function PositionItems({
	itemIds,
	byId,
}: {
	itemIds: readonly string[] | undefined;
	byId: ReadonlyMap<string, StackItemView>;
}) {
	if (!itemIds || itemIds.length === 0) return null;
	const items = itemIds
		.map((id) => byId.get(id))
		.filter((item): item is StackItemView => item !== undefined);
	if (items.length === 0) return null;
	return (
		<ul
			className={cx(
				listResetClassName,
				css({
					display: 'flex',
					flexDirection: 'column',
					gap: '3',
					margin: '0',
					padding: '0',
					minWidth: '0',
				}),
			)}
		>
			{items.map((item) => (
				<li key={item.id} className={css({ minWidth: '0' })}>
					<div
						className={css({
							fontFamily: 'sans',
							fontSize: 'sm',
							fontWeight: '600',
							color: 'text.default',
						})}
					>
						{item.name}
					</div>
					<p
						className={css({
							margin: '0',
							marginBlockStart: '1',
							fontFamily: 'sans',
							fontSize: 'xs',
							lineHeight: '1.6',
							color: 'text.muted',
						})}
					>
						{item.reason}
					</p>
					{item.evidence.length > 0 ? (
						<Cluster as="ul" aria-label="根拠 source" className={listResetClassName}>
							{item.evidence.map((link) => (
								<li key={link.href}>
									<TextLink
										href={link.href}
										target="_blank"
										rel="noopener noreferrer"
										className={css({
											fontFamily: 'mono',
											fontSize: 'xs',
											fontWeight: '600',
											display: 'inline-flex',
											alignItems: 'center',
											minHeight: '5',
										})}
									>
										<span>{link.label}</span>
										<span aria-hidden="true">↗</span>
									</TextLink>
								</li>
							))}
						</Cluster>
					) : null}
				</li>
			))}
		</ul>
	);
}

/**
 * The runtime chapter's dispatch branches as annotated positions:
 * each branch row keeps its `title — qualifier` line and gains the
 * item rows it stands for beneath it (Issue #1266 round-4, g05).
 */
function AnnotatedBranchList({
	branches,
	byId,
}: {
	branches: readonly { title: string; sub: string; refs?: readonly string[] }[];
	byId: ReadonlyMap<string, StackItemView>;
}) {
	return (
		<ul
			className={cx(
				listResetClassName,
				css({
					display: 'flex',
					flexDirection: 'column',
					gap: '4',
					paddingInlineStart: '4',
				}),
			)}
		>
			{branches.map((branch) => (
				<li
					key={branch.title}
					className={css({
						display: 'flex',
						flexDirection: 'column',
						gap: '2',
					})}
				>
					<span
						className={css({
							display: 'flex',
							alignItems: 'baseline',
							flexWrap: 'wrap',
							gap: '3',
						})}
					>
						<span aria-hidden="true" className={css({ color: 'text.muted' })}>
							→
						</span>
						<span
							className={css({
								fontFamily: 'sans',
								fontSize: 'md',
								fontWeight: '600',
								color: 'text.default',
								minWidth: '40',
							})}
						>
							{branch.title}
						</span>
						<span
							className={css({
								fontFamily: 'sans',
								fontSize: 'sm',
								lineHeight: '1.6',
								color: 'text.muted',
							})}
						>
							{branch.sub}
						</span>
					</span>
					<PositionItems itemIds={branch.refs} byId={byId} />
				</li>
			))}
		</ul>
	);
}

/**
 * A linear chapter pipeline (Issue #1266 design-expansion round 2,
 * g05 review): the delivery and component-integration chapters each
 * describe ONE ordered relation — 検証 → ビルド → 配信 and
 * データ契約 → 表示 → プレビュー → ルート — so each opens with its
 * stages as a `FlowNode` chain inside the same film-frame plate the
 * runtime chapter uses, followed by the supporting facts as
 * `FlowNoteList` rows. Every label restates a fact the section's
 * own items carry; nothing here invents a step.
 */
function ChapterFlowDiagram({
	stages,
	notes,
	timecodeSeed,
	byId,
}: {
	stages: readonly {
		title: string;
		sub: string;
		emphasis?: boolean;
		refs?: readonly string[];
	}[];
	notes: readonly { title: string; sub: string }[];
	timecodeSeed: number;
	byId: ReadonlyMap<string, StackItemView>;
}) {
	return (
		<FilmFramePlate timecodeSeed={timecodeSeed} className={css({ marginBlock: '8', padding: '6' })}>
			<div>
				<Stack gap="6">
					{/* Issue #1266 round-4 (g05) — each stage is now a
					    POSITION, not just a node: the FlowNode stays on
					    top and the item rows it stands for (採用理由 +
					    根拠 links) hang beneath it, so the reason and
					    the evidence are read AT the diagram position
					    they justify. */}
					<div
						className={css({
							display: 'flex',
							alignItems: 'flex-start',
							flexWrap: 'wrap',
							gap: '3',
						})}
					>
						{stages.map((stage, stageIndex) => (
							<span
								key={stage.title}
								className={css({
									display: 'inline-flex',
									alignItems: 'flex-start',
									gap: '3',
								})}
							>
								{stageIndex > 0 ? (
									<span aria-hidden="true" className={css(flowArrowClass)}>
										→
									</span>
								) : null}
								<span
									className={css({
										display: 'inline-flex',
										flexDirection: 'column',
										gap: '2',
										minWidth: '14rem',
										maxWidth: '22rem',
									})}
								>
									<FlowNode
										title={stage.title}
										sub={stage.sub}
										emphasis={stage.emphasis === true}
									/>
									<PositionItems itemIds={stage.refs} byId={byId} />
								</span>
							</span>
						))}
					</div>
					<FlowNoteList branches={notes} />
				</Stack>
			</div>
		</FilmFramePlate>
	);
}

/**
 * The data chapter's connection map (Issue #1266 round-5, g05):
 * storage is a RELATION, not a sequence — each row pairs the
 * binding (or build output) on the left with the store it reaches
 * on the right, and the item rows that justify the pair hang
 * beneath it via `PositionItems`. The notes keep the ownership
 * facts the item rows argue at length.
 */
function ChapterConnectionDiagram({
	connections,
	notes,
	timecodeSeed,
	byId,
}: {
	connections: readonly {
		source: string;
		sourceSub: string;
		target: string;
		targetSub: string;
		emphasis?: boolean;
		refs?: readonly string[];
	}[];
	notes: readonly { title: string; sub: string }[];
	timecodeSeed: number;
	byId: ReadonlyMap<string, StackItemView>;
}) {
	return (
		<FilmFramePlate timecodeSeed={timecodeSeed} className={css({ marginBlock: '8', padding: '6' })}>
			<div>
				<Stack gap="6">
					<ul
						className={cx(
							listResetClassName,
							css({
								display: 'flex',
								flexDirection: 'column',
								gap: '4',
								margin: '0',
								padding: '0',
							}),
						)}
					>
						{connections.map((connection) => (
							<li
								key={`${connection.source}-${connection.target}`}
								className={css({
									display: 'flex',
									flexDirection: 'column',
									gap: '2',
									minWidth: '0',
								})}
							>
								<span
									className={css({
										display: 'flex',
										alignItems: 'center',
										flexWrap: 'wrap',
										gap: '3',
									})}
								>
									<FlowNode title={connection.source} sub={connection.sourceSub} />
									<span aria-hidden="true" className={css(flowArrowClass)}>
										→
									</span>
									<FlowNode
										title={connection.target}
										sub={connection.targetSub}
										emphasis={connection.emphasis === true}
									/>
								</span>
								<PositionItems itemIds={connection.refs} byId={byId} />
							</li>
						))}
					</ul>
					<FlowNoteList branches={notes} />
				</Stack>
			</div>
		</FilmFramePlate>
	);
}

/**
 * The chapter's tool bench (Issue #1266 round-3, g05): a chapter
 * whose subject is a SET — not an ordered relation — leads with
 * its members as an unconnected field of `FlowNode`s inside the
 * same film-frame plate, so the roster reads as one composition
 * instead of the item rows' repeated rhythm. No arrows: the tools
 * do not form a pipeline, and drawing one would invent an order
 * the data does not state.
 */
function ChapterNodeField({
	nodes,
	timecodeSeed,
	byId,
}: {
	nodes: readonly { title: string; sub: string; emphasis?: boolean; refs?: readonly string[] }[];
	timecodeSeed: number;
	byId: ReadonlyMap<string, StackItemView>;
}) {
	return (
		<FilmFramePlate timecodeSeed={timecodeSeed} className={css({ marginBlock: '8', padding: '6' })}>
			<div
				className={css({
					display: 'flex',
					alignItems: 'flex-start',
					flexWrap: 'wrap',
					gap: '3',
				})}
			>
				{nodes.map((node) => (
					<span
						key={node.title}
						className={css({
							display: 'inline-flex',
							flexDirection: 'column',
							gap: '2',
							minWidth: '13rem',
							maxWidth: '20rem',
						})}
					>
						<FlowNode title={node.title} sub={node.sub} emphasis={node.emphasis === true} />
						<PositionItems itemIds={node.refs} byId={byId} />
					</span>
				))}
			</div>
		</FilmFramePlate>
	);
}

/**
 * The diagram's node vocabulary — a bordered chip carrying a title
 * and its qualifier. `emphasis` marks the Worker itself (the one
 * node every request must pass through).
 */
function FlowNode({
	title,
	sub,
	emphasis = false,
}: {
	title: string;
	sub: string;
	emphasis?: boolean;
}) {
	return (
		<span
			className={css({
				display: 'inline-flex',
				flexDirection: 'column',
				gap: '1',
				paddingBlock: '2',
				paddingInline: '3',
				borderWidth: '1px',
				borderStyle: 'solid',
				borderColor: emphasis ? 'border.strong' : 'border.subtle',
				borderRadius: 'sm',
				backgroundColor: 'bg.canvas',
				minWidth: '0',
			})}
		>
			<span
				className={css({
					fontFamily: 'sans',
					fontSize: 'md',
					fontWeight: '700',
					color: 'text.default',
					whiteSpace: 'nowrap',
				})}
			>
				{title}
			</span>
			<span
				className={css({
					fontFamily: 'mono',
					fontSize: 'xs',
					color: 'text.muted',
				})}
			>
				{sub}
			</span>
		</span>
	);
}

const flowArrowClass = {
	fontFamily: 'mono',
	fontSize: 'md',
	color: 'text.muted',
} as const;

/**
 * The dispatch branches, in the order `server.ts` / the boundary
 * docs describe them. Titles name the surface; `sub` carries the
 * concrete prefixes or bindings — all facts the item rows below
 * own, restated so the diagram stands alone.
 */
const FLOW_BRANCHES: readonly { title: string; sub: string; refs?: readonly string[] }[] = [
	{
		title: 'Pages — TanStack Start',
		sub: 'file-based routes · SSR · server functions',
		refs: ['tanstack-start', 'react', 'typescript'],
	},
	{
		title: 'API boundary — Hono',
		sub: '/api/v1/* · /webhooks/* · /oauth/* · /integrations/*',
		refs: ['hono'],
	},
	{
		title: 'Media — /media/*',
		sub: 'published-asset gate → R2 objects',
	},
	{
		title: 'Static assets',
		sub: 'Workers Static Assets — Vite output · public/**',
		refs: ['vite'],
	},
	{
		title: 'Data bindings',
		sub: 'D1 — portfolio · reactions',
		refs: ['cloudflare-workers'],
	},
];

/**
 * The delivery chapter's pipeline (Issue #1266 round 2, g05;
 * numerals added round 5): the section's own description states
 * the order — 変更が検証を通り、build artifact になり、Workers
 * Builds が ship する — so the diagram draws exactly those three
 * stages AS A TIMELINE: the `01 / 02 / 03` ordinals make the
 * sequence explicit at a glance, which is the protagonist the
 * round-5 review asked the quality-gates chapter to lead with.
 * Sub-lines name the commands and the deploy authority the item
 * rows own.
 */
const DELIVERY_STAGES: readonly {
	title: string;
	sub: string;
	emphasis?: boolean;
	refs?: readonly string[];
}[] = [
	{
		title: '01 — 検証 Verify',
		sub: 'validate:fast → :integration → :release',
		refs: ['gate-fast', 'gate-integration', 'gate-release', 'github-actions-delivery'],
	},
	{
		title: '02 — ビルド Build',
		sub: 'pnpm run build → .cloudflare/output Build Output',
	},
	{
		title: '03 — 配信 Ship',
		sub: 'Workers Builds · deploy:production:prepared',
		emphasis: true,
		refs: ['workers-builds', 'infisical'],
	},
];

const DELIVERY_NOTES: readonly { title: string; sub: string }[] = [
	{
		title: 'GitHub Actions',
		sub: '検証専用 — deploy workflow は意図的に存在しない',
	},
	{
		title: 'owner approval',
		sub: 'release PR の merge・tag・Release 公開に必須',
	},
	{
		title: 'Infisical',
		sub: 'runtime secret の SoT — 値は log・argv・commit に出ない',
	},
];

/**
 * The component-integration chapter's pipeline (Issue #1266 round
 * 2, g05): the section description itself names the order —
 * データ契約 → 表示 component → Storybook preview → 薄い route
 * adapter — over the one real example (`CurrentProjects`). The
 * notes carry the two facts the rows spend the most prose on:
 * preview と route が同じ契約・同じ実装を読むこと、合成が server
 * 側に閉じていること.
 */
const INTEGRATION_STAGES: readonly {
	title: string;
	sub: string;
	emphasis?: boolean;
	refs?: readonly string[];
}[] = [
	{
		title: 'データ契約',
		sub: 'home/current/types.ts — CurrentProjectRecord / ProjectFact',
		refs: ['current-projects-contract'],
	},
	{
		title: '表示 component',
		sub: 'CurrentProjects.tsx — 描画判断はここに閉じる',
		refs: ['current-projects-component'],
	},
	{
		title: 'Storybook preview',
		sub: 'CurrentProjects.stories.tsx — Shipped story',
		refs: ['current-projects-preview'],
	},
	{
		title: '薄い route',
		sub: 'routes/index.tsx — getCurrentProjects を呼ぶだけ',
		emphasis: true,
		refs: ['current-projects-route'],
	},
];

const INTEGRATION_NOTES: readonly { title: string; sub: string }[] = [
	{
		title: '同一の契約と実装',
		sub: 'preview と route は同じ component に同じ record 型を渡す — 写しは存在しない',
	},
	{
		title: '合成は server 側',
		sub: 'currentProjectsLoader が committed artefact を解決 — client bundle に載らない',
	},
];

/**
 * The data chapter's connections (Issue #1266 round-5, g05):
 * what reaches what. `source` is the binding or build output the
 * application side holds; `target` is the store that owns the
 * bytes. Every qualifier restates a fact the section's own items
 * carry — nothing here invents a binding.
 */
const DATA_CONNECTIONS: readonly {
	source: string;
	sourceSub: string;
	target: string;
	targetSub: string;
	emphasis?: boolean;
	refs?: readonly string[];
}[] = [
	{
		source: 'env.DB',
		sourceSub: 'D1 binding — declared in wrangler.jsonc',
		target: 'D1',
		targetSub: 'portfolio · reactions — migrations/ が schema を所有',
		refs: ['cloudflare-d1'],
	},
	{
		source: 'env.MEDIA',
		sourceSub: 'R2 binding — declared in wrangler.jsonc',
		target: 'R2',
		targetSub: '公開メディア blob — /media/<key> が公開判定を経て配信',
		refs: ['cloudflare-r2'],
	},
	{
		source: 'Vite output · public/**',
		sourceSub: 'build artifact + committed assets',
		target: 'Workers Static Assets',
		targetSub: 'Worker の前段で配信 — HTML は TanStack Start が担う',
		emphasis: true,
		refs: ['static-assets'],
	},
];

const DATA_NOTES: readonly { title: string; sub: string }[] = [
	{
		title: 'D1 schema',
		sub: 'migrations/ の逐次履歴が所有 — portfolio · reactions の構造化データ',
	},
	{
		title: 'R2 objects',
		sub: '公開画像・メディア blob — /media/<key> が公開判定を経て配信',
	},
	{
		title: 'Static Assets',
		sub: 'Vite 出力と public/** を Worker の前段で配信 — HTML は TanStack Start が担う',
	},
];

/**
 * The styling chapter's ladder (Issue #1266 round-3, g05): the
 * section description names the two layers — styling 基盤
 * (Panda CSS) と そこに載る editorial token / primitive — so the
 * diagram draws the dependency order the code actually has:
 * palette tokens compile into semantic roles, the editorial
 * obligation turns roles into primitives, and pages consume the
 * primitives. The notes restate the two facts the rows argue at
 * length (zero-runtime build, Tailwind CSS は採用していません).
 */
const STYLE_STAGES: readonly {
	title: string;
	sub: string;
	emphasis?: boolean;
	refs?: readonly string[];
}[] = [
	{
		title: 'Palette tokens',
		sub: 'editorial/tokens.ts — the raw colour steps',
		refs: ['editorial'],
	},
	{
		title: 'Semantic roles',
		sub: 'editorial/semantic-tokens.ts — bg · text · border per tone',
	},
	{
		title: 'Primitives',
		sub: 'editorial/primitives — Container · SectionHeading · Badge',
		emphasis: true,
	},
	{
		title: 'Page surfaces',
		sub: 'routes compose primitives — never raw colours',
		refs: ['panda-css'],
	},
];

const STYLE_NOTES: readonly { title: string; sub: string }[] = [
	{
		title: 'Panda CSS',
		sub: 'zero-runtime の CSS-in-TS — token と style を型付きに build 時生成',
	},
	{
		title: 'Tailwind CSS',
		sub: '採用していません (AGENTS.md §2) — visual language は editorial obligation が所有',
	},
];

/**
 * The quality chapter's tool bench (Issue #1266 round-3, g05):
 * the section is a roster of independent tools — Biome, Vitest,
 * the workerd pool, Playwright, pnpm, knip and the CI runner — so
 * the diagram is a field of nodes, deliberately WITHOUT arrows:
 * none of these tools feeds the next, and the gate ORDER lives in
 * the delivery chapter's pipeline. Each sub restates the item's
 * own responsibility in one clause.
 */
const QUALITY_NODES: readonly {
	title: string;
	sub: string;
	emphasis?: boolean;
	refs?: readonly string[];
}[] = [
	{ title: 'Biome', sub: 'format + lint — validate:fast の先頭工程', refs: ['biome'] },
	{ title: 'Vitest', sub: 'unit / integration runner', refs: ['vitest'] },
	{
		title: '@cloudflare/vitest-plugin',
		sub: 'workerd pool — D1 / R2 binding を含む contract',
		refs: ['cloudflare-vitest-plugin'],
	},
	{ title: 'Playwright', sub: 'browser e2e · axe scan · screenshot', refs: ['playwright'] },
	{ title: 'pnpm', sub: 'packageManager field で version 固定', refs: ['pnpm'] },
	{ title: 'knip', sub: 'unused code / 依存の静的解析', refs: ['knip'] },
	{
		title: 'GitHub Actions',
		sub: 'CI 実行環境 — gate 構成は profile.yaml が宣言元',
		emphasis: true,
		refs: ['github-actions'],
	},
];

/**
 * The exploration chapter's single deferred judgement (Issue #1266
 * round-4, g05): even the「採用しなかった案」section leads with its
 * own node so EVERY chapter on the page opens with a diagram, not
 * only the adopted-stack chapters.
 */
const EXPLORATION_NODES: readonly {
	title: string;
	sub: string;
	emphasis?: boolean;
	refs?: readonly string[];
}[] = [
	{
		title: '1行圧縮案',
		sub: '未採用 — lineWidth: 100 が再展開するため保留',
		refs: ['biome-compression-decision'],
	},
];

/**
 * The biome chapter's pipeline (Issue #1266 round-3, g05): the
 * chapter's own items describe one path — `biome.json` is the
 * single config source, the formatter/linter/assist actions read
 * it, and `validate:fast` runs the check first in CI. The notes
 * carry the read-at-request-time provenance the config table
 * argues and the Prettier / ESLint consolidation the Biome item
 * owns.
 */
const BIOME_STAGES: readonly {
	title: string;
	sub: string;
	emphasis?: boolean;
	refs?: readonly string[];
}[] = [
	{
		title: 'biome.json',
		sub: 'repo 管理の単一設定ソース — request 時に読み取り',
		refs: ['biome-config'],
	},
	{
		title: 'format · lint · organizeImports',
		sub: '1 binary が formatter / linter / import 整理を担う',
		refs: ['biome-format-sample'],
	},
	{
		title: 'validate:fast',
		sub: 'CI の先頭工程 — 差分のある変更を即座に検査',
		emphasis: true,
	},
];

const BIOME_NOTES: readonly { title: string; sub: string }[] = [
	{
		title: '設定値の出所',
		sub: '表の値はリクエスト時に biome.json から読み取り — 記載が実設定からずれない',
	},
	{
		title: 'Prettier / ESLint',
		sub: '2 系統を 1 設定・1 実行に統合するため Biome を採用',
	},
];

/**
 * Verification verdicts for the component-integration example
 * (Issue #510). Each check renders its status as a literal token —
 * `pass` / `fail` / `not run` / `not applicable` — so the four states
 * stay distinguishable without relying on colour (the editorial
 * semantic layer carries no status hue, Issue #887). `pass` uses the
 * accent badge tone; every other state stays neutral, because a
 * `not-applicable` verdict is a boundary statement, not a warning.
 */
const CHECK_STATUS_LABEL: Readonly<Record<StackCheckStatus, string>> = {
	pass: 'pass',
	fail: 'fail',
	'not-run': 'not run',
	'not-applicable': 'not applicable',
};

function StackChecks({
	checks,
	itemId,
}: {
	checks: NonNullable<StackItemView['checks']>;
	itemId: string;
}) {
	return (
		<Stack
			as="ul"
			gap="2"
			aria-label="検証状況"
			data-testid={`stack-checks-${itemId}`}
			className={listResetClassName}
		>
			{checks.map((check) => (
				<li
					key={check.id}
					data-testid={`stack-check-${check.id}`}
					data-status={check.status}
					className={css(vStackGap1)}
				>
					<span
						className={css({
							display: 'inline-flex',
							alignItems: 'center',
							gap: '2',
							flexWrap: 'wrap',
						})}
					>
						<Badge tone={check.status === 'pass' ? 'accent' : 'neutral'}>
							<span className={css({ fontFamily: 'mono' })}>
								{CHECK_STATUS_LABEL[check.status]}
							</span>
						</Badge>
						<span
							className={css({
								fontFamily: 'sans',
								fontSize: 'sm',
								fontWeight: '600',
								color: 'text.default',
							})}
						>
							{check.label}
						</span>
					</span>
					{check.note !== undefined ? (
						<span
							className={css({
								fontFamily: 'sans',
								fontSize: 'xs',
								lineHeight: '1.7',
								color: 'text.muted',
							})}
						>
							{check.note}
						</span>
					) : null}
				</li>
			))}
		</Stack>
	);
}

/**
 * Version badge. `resolved` shows the label the loader read from the
 * live source; `undetermined` shows 「未確定」 — never a guess;
 * `none` renders nothing (the item has no meaningful version).
 */
function VersionBadge({ version }: { version: StackItemView['version'] }) {
	if (version.state === 'none') return null;
	if (version.state === 'undetermined') {
		return (
			<Badge tone="neutral">
				<span lang="ja">未確定</span>
			</Badge>
		);
	}
	return (
		<Badge tone="accent">
			<span className={css({ fontFamily: 'mono' })}>{version.label}</span>
		</Badge>
	);
}

function biomeSettingsRows(settings: readonly StackFactRow[]): TableRow[] {
	return settings.map((row) => ({
		key: row.label,
		label: row.label,
		cells: { value: row.value },
	}));
}

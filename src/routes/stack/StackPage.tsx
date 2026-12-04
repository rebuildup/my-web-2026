import { Fragment, type ReactNode } from 'react';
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
import { CueTag, FilmFramePlate, TimecodeChip } from '../../editorial/screening';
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
	/* Issue #1266 round-16 (g05) — the hero's two routes order the
	   whole page: serve-path chapters, then ship-path chapters,
	   then the off-route record. The atlas, the section index and
	   the chapter numbers all read THIS order, so the map, the
	   spy strip and the page can never disagree. */
	const sections = orderStackSections(data.sections);
	/* Each act's chapter-number span, for the divider bands. */
	const actRanges = new Map<'serve' | 'ship' | 'record', string>();
	for (const act of ['serve', 'ship', 'record'] as const) {
		const indexes = sections
			.map((section, index) => (sectionLane(section.id) === act ? index : -1))
			.filter((index) => index >= 0);
		if (indexes.length > 0) {
			actRanges.set(
				act,
				`${String(indexes[0] + 1).padStart(2, '0')}–${String(indexes[indexes.length - 1] + 1).padStart(2, '0')}`,
			);
		}
	}
	return (
		<>
			<SkipLink />
			{/* Issue #1320 — the sticky section index: once the hero has
			    scrolled away, a quiet mono strip pinned to the top names
			    the current section and links every one. Same mechanism
			    as `/about` (Issue #1296), shared through
			    `editorial/nav/SectionSpy`. */}
			<SectionSpy
				items={sections}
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
						<StackAtlas sections={sections} />
					</FilmFramePlate>
				</Container>
			</PageSection>
			<main id="main">
				{sections.map((section, index) => {
					/* Issue #1266 round-16 (g05) — an inverse act band
					   opens each route: the page literally performs the
					   two-path structure the hero drew. */
					const lane = sectionLane(section.id);
					const prevLane = index > 0 ? sectionLane(sections[index - 1].id) : null;
					const startsAct = lane !== prevLane;
					return (
						<Fragment key={section.id}>
							{startsAct ? (
								<RouteActBand
									act={lane}
									chapterRange={actRanges.get(lane) ?? ''}
									timecodeSeed={70 + ['serve', 'ship', 'record'].indexOf(lane)}
									figure={
										lane === 'serve' ? (
											<ServeActFigure />
										) : lane === 'ship' ? (
											<ShipActFigure />
										) : undefined
									}
								/>
							) : null}
							<StackSectionBlock section={section} index={index + 1} />
						</Fragment>
					);
				})}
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
	// Round-13 (g05) — spec rows grouped under the diagram node they
	// detail; `null` keeps the flat ledger for chapters with no
	// node mapping (biome's showcase, or a section added later).
	const specGroups = chapterSpecGroups(section);
	// SPEC numbers follow the DISPLAY order — grouping reorders rows
	// to sit under their figure node, so the ledger's line numbers
	// are assigned after grouping, never from the data order.
	const specNumbers = new Map<string, number>();
	if (specGroups !== null) {
		let spec = 0;
		for (const group of specGroups) {
			for (const item of group.items) {
				spec += 1;
				specNumbers.set(item.id, spec);
			}
		}
	}
	return (
		<PageSection
			labelledBy={`stack-section-${section.id}`}
			separator
			testId={`stack-section-${section.id}`}
			// Issue #1266 round-17 (g05) — the ACT is the room: every
			// chapter on one of the hero's two routes shares that
			// route's surface, so crossing an act band also changes
			// the room the chapter's plate and ledger sit in (serve
			// reads recessed, ship reads lifted, the off-route record
			// returns to the open ground) instead of the round-16
			// index-parity alternation that ignored the route map.
			// The closing band stays `inverse`, outside this rhythm.
			tone={STACK_ACT_TONE[sectionLane(section.id)]}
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
			{/* Issue #1266 round-10/20 (g05) — every chapter declares
			    WHERE on the master route map its decision sits: the
			    hero's two flows drawn as compact lane strips with
			    this chapter's node marked, so 「どの経路上の判断を
			    詳しく見る場面か」 is visible before the chapter's
			    own diagram loads — and the position stays readable
			    from the figure alone (round-20 pass line). */}
			<ChapterRouteMap sectionId={section.id} />
			{/* Issue #1266 design-fix — the runtime chapter opens with
			    the delivery map the item rows then itemize: request →
			    Worker → the four surfaces it dispatches to, with the
			    D1 / R2 bindings named where they attach. Every label
			    restates a fact the section's own items carry. */}
			{section.id === 'runtime' ? <RuntimeBranchDiagram /> : null}
			{/* Issue #1266 round-7/12 (g05) — each chapter's diagram is
			    drawn in the grammar its relation actually has, not in
			    one shared chip chain: delivery is a station timeline
			    (検証 → 配信の順序), component-integration is a
			    contract stack you read top-down, data is a flow river
			    (保存 → 読み出し → 配信の流れ), styling is a narrowing
			    token ladder, quality is a gate FLOW (工程の流れ).
			    Round-12 (g05) gives the code-quality chapter the
			    strongest grammar of all — the format BEFORE/AFTER
			    code itself, promoted from the ledger into the
			    diagram slot (`ChapterSamplesShowcase`). Exploration
			    keeps the node field — a deferred judgement is a
			    point, not a relation. */}
			{section.id === 'delivery' ? (
				<TimelineDiagram
					stages={DELIVERY_STAGES}
					notes={DELIVERY_NOTES}
					timecodeSeed={61}
					caption="Ship sequence — 検証 → ビルド → 本番配信までの進行"
				/>
			) : null}
			{section.id === 'component-integration' ? (
				<SharedDataFlowDiagram
					stages={INTEGRATION_STAGES}
					notes={INTEGRATION_NOTES}
					timecodeSeed={62}
					caption="One record, two mounts — 同じデータが実装・preview・route に渡る"
				/>
			) : null}
			{section.id === 'data' ? (
				<FlowRiverDiagram
					stages={DATA_STAGES}
					notes={DATA_NOTES}
					timecodeSeed={63}
					caption="Store → wire — 保存・読出し・配信の流れ"
				/>
			) : null}
			{section.id === 'styling' ? (
				<TokenScreenDiagram
					stages={STYLE_STAGES}
					notes={STYLE_NOTES}
					timecodeSeed={64}
					caption="Token → screen — palette tokens から semantic role を経て、実際の画面の面を塗るまでの対応"
				/>
			) : null}
			{/* Issue #1266 round-9 (g05) — the quality chapter's
			    protagonist is the GATE FLOW now, not a tool roster:
			    a change enters as format/lint, is proven by unit and
			    browser tests, and only then reaches the static
			    analysis sweep — the same 工程の流れ grammar the
			    delivery chapter's timeline draws. */}
			{section.id === 'quality' ? (
				<GateRunwayDiagram
					stages={QUALITY_STAGES}
					notes={QUALITY_NOTES}
					timecodeSeed={65}
					caption="Gate runway — 変更が verify の関門を抜けて ship path へ進む順序"
				/>
			) : null}
			{/* Issue #1266 round-9/12 (g05) — the code-quality
			    chapter's protagonist is the FORMAT BEFORE/AFTER the
			    section exists to argue: the chapter leads with the
			    committed samples themselves (変換前 → Biome 適用後),
			    promoted out of the spec ledger into the diagram
			    slot, and the ledger rows below keep only the
			    reference record (config values, 採用理由, 根拠). */}
			{section.id === 'biome' ? <ChapterSamplesShowcase section={section} /> : null}
			{section.id === 'exploration' ? (
				<ChapterNodeField
					nodes={EXPLORATION_NODES}
					timecodeSeed={67}
					caption="Deferred judgement — 採用しなかった案の記録"
				/>
			) : null}
			{/* Issue #1266 round-6 (g05) — the item ledger is now the
			    ONLY place a version, a 採用理由 or a 根拠 link appears:
			    the diagrams above stay pure structure (the review's
			    dedupe ask), so this spec sheet is the reference
			    record the whole page resolves to. */}
			{/* Issue #1266 round-17 (g05) — the spec ledger steps into
			    the figure's margin: indented on wide measures so the
			    chapter reads diagram-first, register-second. The rows
			    keep every testid and every fact — only the measure
			    and the type step down. */}
			{/* Issue #1266 round-17/19 (g05) — the spec ledger is the
			    chapter's REFERENCE field, not a second figure: it now
			    sits inside a recessed well (sunken surface, hairline
			    frame, inset measure) so while scrolling the eye lands
			    on the protagonist diagram first and reads the rows
			    as the appendix they are — 仕様一覧と出典は参照欄. The
			    rows keep every testid and every fact; only the
			    material changes. */}
			<div
				className={css({
					marginInlineStart: { base: '0', lg: '8' },
					minWidth: '0',
					padding: { base: '5', lg: '6' },
					backgroundColor: 'bg.subtle',
					borderWidth: '1px',
					borderStyle: 'solid',
					borderColor: 'border.subtle',
					borderRadius: 'md',
				})}
			>
				<p
					className={css({
						...noteMonoSm,
						margin: '0',
						marginBlockStart: '2',
						marginBlockEnd: '4',
					})}
				>
					Spec ledger — 項目一覧 / reference
				</p>
				{/* Issue #1266 round-13 (g05) — the ledger now reads FROM
				    the figure: each spec row sits under the diagram node
				    it details (Worker の分岐, 保存→読出し→配信, 検証→
				    ビルド→配信 …), so the chapter's composition is figure
				    first and the rows are the reference record grouped
				    beside their counterpart, not an undifferentiated wall.
				    Chapters without a node mapping keep the flat ledger. */}
				<Stack
					as="ul"
					gap="0"
					data-testid={`stack-items-${section.id}`}
					className={cx(listResetClassName, css({ marginBlockStart: '4' }))}
				>
					{specGroups === null
						? section.items.map((item, itemIndex) => (
								<StackItemRow
									key={item.id}
									item={item}
									spec={itemIndex + 1}
									// Round-12 (g05) — the biome chapter's samples
									// already lead the chapter as its protagonist;
									// the ledger keeps the reference record only,
									// so the same code never prints twice.
									showSamples={section.id !== 'biome'}
								/>
							))
						: specGroups.map((group) => (
								<Fragment key={group.key}>
									<li
										className={css({
											display: 'flex',
											alignItems: 'baseline',
											gap: '3',
											paddingBlock: '3',
											paddingInlineStart: '3',
											borderInlineStartWidth: '3px',
											borderInlineStartStyle: 'solid',
											borderInlineStartColor: 'border.subtle',
											fontFamily: 'mono',
											fontSize: 'xs',
											letterSpacing: '0.08em',
											color: 'text.muted',
										})}
									>
										{group.label}
									</li>
									{group.items.map((item) => (
										<StackItemRow
											key={item.id}
											item={item}
											spec={specNumbers.get(item.id) ?? 0}
											showSamples={section.id !== 'biome'}
										/>
									))}
								</Fragment>
							))}
				</Stack>
			</div>
		</PageSection>
	);
}

function StackItemRow({
	item,
	spec,
	showSamples = true,
}: {
	item: StackItemView;
	spec: number;
	/** Round-12 (g05) — `false` when the chapter already shows the
	 *  samples as its protagonist, so the ledger does not repeat. */
	showSamples?: boolean;
}) {
	// Round-24 (g05) — true when the row carries resolved record
	// detail (settings table / verification checks) that folds into
	// the per-item disclosure; the visible row stays key point +
	// reference links.
	const hasRecordDetail =
		(item.settings !== undefined && item.settings.length > 0) ||
		(item.checks !== undefined && item.checks.length > 0);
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
						// Issue #1266 round-17 (g05) — the ledger is the
						// chapter's REFERENCE record, not its protagonist:
						// the item name drops one step so the figure
						// above keeps the eye.
						fontSize: 'sm',
						fontWeight: '600',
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
				{/* Issue #1266 round-24 (g05) — the spec ledger is the
				    REFERENCE record, so each row shows only its key
				    point (責務 + 採用理由) and its reference links
				    (case study / evidence). The resolved settings
				    table and the verification checks fold into ONE
				    per-item disclosure — every testid and fact
				    survives inside it, the row just stops repeating
				    the whole record at ledger scale. */}
				{hasRecordDetail ? (
					// Issue #1297 — the biome.json dump is reference data,
					// not narrative; Issue #1266 round-24 (g05) — the
					// whole resolved record (settings table + verification
					// checks) now sits behind ONE per-item disclosure so
					// the ledger row stays key point + reference links.
					// Every `stack-settings-*` / `stack-check-*` testid
					// survives inside — the e2e contract reads the DOM,
					// not the folded state.
					<Disclosure
						summary="設定値・検証の記録 / settings & checks"
						data-testid={
							item.settings !== undefined && item.settings.length > 0
								? `stack-settings-${item.id}`
								: undefined
						}
					>
						<Stack gap="3" className={css({ paddingBlockStart: '3' })}>
							{item.settings !== undefined && item.settings.length > 0 ? (
								<div>
									<DataTable
										caption="biome.json の設定値"
										columns={BIOME_SETTINGS_COLUMNS}
										rows={biomeSettingsRows(item.settings)}
										compact
									/>
								</div>
							) : null}
							{item.checks !== undefined && item.checks.length > 0 ? (
								<StackChecks checks={item.checks} itemId={item.id} />
							) : null}
						</Stack>
					</Disclosure>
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
			{showSamples && item.samples !== undefined && item.samples.length > 0 ? (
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
 * ChapterRouteMap — the per-chapter "you are here" on the master
 * route map (Issue #1266 round-10, g05; visual two-lane strip since
 * round-20, g05).
 *
 * The round-20 review's pass line: following the heading and the
 * figure alone, each chapter's position inside the hero's TWO
 * opening flows must be readable. The old single text line named
 * the lane in words; this strip draws BOTH lanes as compact node
 * chains — the active lane's chain runs at full ink with THIS
 * chapter's node bolded, the other lane stays quiet — so the eye
 * reads "serve path, at the Pages·API·Data node" (or "ship path, at
 * Verify") from the figure's own header, not from a sentence. The
 * node names are the same `SERVE_ROUTE_NODES` / `SHIP_ROUTE_NODES`
 * the hero's master plate and `SECTION_ROUTE` share, so the three
 * can never disagree about what sits on a path.
 */
function ChapterRouteMap({ sectionId }: { sectionId: string }) {
	const route = SECTION_ROUTE[sectionId];
	if (route === undefined) return null;
	const lanes = [
		{
			tag: 'Serve',
			label: 'リクエストの配信',
			nodes: SERVE_ROUTE_NODES,
			active: route.lane === 'serve',
		},
		{
			tag: 'Ship',
			label: '変更の検証と配信',
			nodes: SHIP_ROUTE_NODES,
			active: route.lane === 'ship',
		},
	] as const;
	return (
		<div
			className={css({
				margin: '0',
				marginBlock: '4',
				padding: '4',
				backgroundColor: 'bg.subtle',
				borderWidth: '1px',
				borderStyle: 'solid',
				borderColor: 'border.subtle',
				borderRadius: 'sm',
				display: 'flex',
				flexDirection: 'column',
				gap: '2',
				minWidth: '0',
			})}
		>
			{lanes.map((lane) => (
				<div
					key={lane.tag}
					className={css({
						display: 'flex',
						alignItems: 'baseline',
						flexWrap: 'wrap',
						gap: '2',
						minWidth: '0',
					})}
				>
					<span
						className={css({
							fontFamily: 'mono',
							fontSize: 'xs',
							fontWeight: '700',
							letterSpacing: '0.14em',
							textTransform: 'uppercase',
							color: lane.active ? 'text.default' : 'text.muted',
							borderWidth: '1px',
							borderStyle: 'solid',
							borderColor: lane.active ? 'border.strong' : 'border.subtle',
							borderRadius: 'sm',
							paddingBlock: '0',
							paddingInline: '2',
						})}
					>
						{lane.tag}
					</span>
					<span
						className={css({
							fontFamily: 'sans',
							fontSize: 'xs',
							color: lane.active ? 'text.default' : 'text.muted',
						})}
					>
						{lane.label}
					</span>
					<span
						aria-hidden="true"
						className={css({ fontFamily: 'mono', fontSize: 'xs', color: 'text.muted' })}
					>
						→
					</span>
					<span
						className={css({
							display: 'inline-flex',
							flexWrap: 'wrap',
							alignItems: 'baseline',
							gap: '1',
							minWidth: '0',
						})}
					>
						{lane.nodes.map((node, nodeIndex) => {
							const isCurrent = lane.active && nodeIndex === route.node;
							return (
								<span
									key={node.title}
									className={css({
										fontFamily: 'mono',
										fontSize: 'xs',
										fontWeight: isCurrent ? '700' : '400',
										color: isCurrent || lane.active ? 'text.default' : 'text.muted',
									})}
								>
									{nodeIndex > 0 ? <span aria-hidden="true"> → </span> : null}
									{stripStageOrdinal(node.title)}
								</span>
							);
						})}
					</span>
					{lane.active ? (
						<span className={css({ ...noteMonoSm, margin: '0' })}>— この章が詳しく見る</span>
					) : null}
				</div>
			))}
			<p className={css({ ...noteMonoSm, margin: '0' })}>
				{route.lane === 'record' ? 'Off-route record' : 'This chapter'} — {route.note}
			</p>
		</div>
	);
}

/** `01 — 検証 Verify` → `検証 Verify` — the strip prints labels, not ordinals. */
function stripStageOrdinal(title: string): string {
	return title.replace(/^\d+\s*—\s*/, '');
}

/**
 * MasterFlowDiagram — the `/stack` master plate (Issue #1266
 * design-fix round 5, g05; TWO paths since round-10, g05).
 *
 * The round-10 review asked the opening diagram to become the
 * page's protagonist: not just "a request enters the Worker" but
 * BOTH journeys the stack exists for, drawn so the eye can trace
 * each one —
 *
 *   - SERVE: a request enters the Worker and splits into the
 *     destinations it serves (pages, the API boundary, data);
 *   - SHIP: a change is verified, built and reaches production —
 *     the delivery chapter's own 検証 → ビルド → 配信 order.
 *
 * Each lane names the chapters that take that path closer look, so
 * the map and the section list below are one structure: the reader
 * always knows which decision on which journey a chapter details.
 * Every label restates a fact the item rows own (`src/server.ts`
 * path dispatch, the Hono prefixes, the D1 / R2 / Static Assets
 * bindings, the validate/build/deploy commands); nothing here
 * invents a route. Pure HTML — real text a screen reader reads as
 * the same facts.
 */
function MasterFlowDiagram() {
	return (
		<FilmFramePlate timecodeSeed={36} className={css({ padding: '6' })}>
			<div>
				<p className={css({ ...noteMonoSm, margin: '0' })}>
					Route map — 2 本の経路: リクエストの配信と、変更の検証・本番配信
				</p>
				<Stack gap="10" className={css({ marginBlockStart: '6' })}>
					<RouteLane
						tag="Serve"
						label="リクエストが配信される経路"
						chapterRefs={[
							{ href: '#stack-section-runtime', label: '01 Runtime' },
							{ href: '#stack-section-data', label: '02 Data' },
							{ href: '#stack-section-styling', label: '03 Styling' },
							// Issue #1266 round-16 (g05) — the contract→screen
							// example is a SERVE chapter, so it joins Act 01
							// as 04 instead of trailing the ship chapters.
							{ href: '#stack-section-component-integration', label: '04 Component integration' },
						]}
					>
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
								marginBlockStart: '4',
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
					</RouteLane>
					<RouteLane
						tag="Ship"
						label="変更が検証され本番に届く経路"
						chapterRefs={[
							{ href: '#stack-section-quality', label: '05 Quality' },
							{ href: '#stack-section-biome', label: '06 Biome' },
							{ href: '#stack-section-delivery', label: '07 Delivery' },
						]}
					>
						<div
							className={css({
								display: 'flex',
								alignItems: 'flex-start',
								flexWrap: 'wrap',
								gap: '3',
							})}
						>
							<FlowNode title="Change" sub="commit · pull request" />
							<span aria-hidden="true" className={css(flowArrowClass)}>
								→
							</span>
							{DELIVERY_STAGES.map((stage, stageIndex) => (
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
									<FlowNode
										title={stage.title}
										sub={stage.sub}
										emphasis={stage.emphasis === true}
									/>
								</span>
							))}
						</div>
					</RouteLane>
				</Stack>
			</div>
		</FilmFramePlate>
	);
}

/**
 * One lane of the master route map: a mono path tag, the lane's
 * name in sans, the node chain the caller draws, and the closing
 * legend naming which chapters take this path closer look.
 *
 * Issue #1266 round-11 (g05) — the legend is the page-wide GUIDE
 * now: each chapter name is a real anchor into its section, so
 * the two routes at the top navigate the whole page instead of
 * only describing it.
 */
function RouteLane({
	tag,
	label,
	chapterRefs,
	children,
}: {
	tag: string;
	label: string;
	chapterRefs: readonly { href: string; label: string }[];
	children: ReactNode;
}) {
	return (
		<div className={css({ minWidth: '0' })}>
			<Cluster gap="3" align="baseline">
				<span
					className={css({
						fontFamily: 'mono',
						fontSize: 'xs',
						fontWeight: '700',
						letterSpacing: '0.14em',
						textTransform: 'uppercase',
						color: 'text.default',
						borderWidth: '1px',
						borderStyle: 'solid',
						borderColor: 'border.strong',
						borderRadius: 'sm',
						paddingBlock: '1',
						paddingInline: '2',
					})}
				>
					{tag}
				</span>
				<span
					className={css({
						fontFamily: 'sans',
						fontSize: 'md',
						fontWeight: '700',
						color: 'text.default',
					})}
				>
					{label}
				</span>
			</Cluster>
			<div className={css({ marginBlockStart: '4' })}>{children}</div>
			<p
				className={css({
					...noteMonoSm,
					margin: '0',
					marginBlockStart: '3',
					display: 'flex',
					flexWrap: 'wrap',
					gap: '3',
				})}
			>
				<span>この経路を詳しく見る章 —</span>
				{chapterRefs.map((ref) => (
					<TextLink key={ref.href} href={ref.href} className={css({ fontFamily: 'mono' })}>
						{ref.label}
					</TextLink>
				))}
			</p>
		</div>
	);
}

/**
 * The runtime chapter's BRANCH diagram (Issue #1266 round-7, g05):
 * the relation this chapter exists to teach is a fork — one request
 * enters the Worker and splits into surfaces — so the diagram is
 * drawn as a tree: the trunk Request → Worker, then each dispatch
 * target as an arm hanging off it (`├─` / `└─` markers), not as a
 * row of interchangeable chips. Pure HTML — every label restates a
 * fact the section's own item rows own.
 */
function RuntimeBranchDiagram() {
	return (
		<FilmFramePlate timecodeSeed={41} className={css({ marginBlock: '8', padding: '10' })}>
			<div className={chapterFigureClassName}>
				<p className={css({ ...noteMonoSm, margin: '0', marginBlockEnd: '6' })}>
					Request flow — 1 本のリクエストが Worker で分岐する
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
					<ul
						className={cx(
							listResetClassName,
							css({
								display: 'flex',
								flexDirection: 'column',
								gap: '2',
								padding: '0',
								paddingInlineStart: '5',
								borderInlineStartWidth: '1px',
								borderInlineStartStyle: 'solid',
								borderInlineStartColor: 'border.subtle',
							}),
						)}
					>
						{FLOW_BRANCHES.map((branch, branchIndex) => {
							const last = branchIndex === FLOW_BRANCHES.length - 1;
							return (
								<li
									key={branch.title}
									className={css({
										display: 'flex',
										alignItems: 'baseline',
										flexWrap: 'wrap',
										gap: '3',
										position: 'relative',
									})}
								>
									<span
										aria-hidden="true"
										className={css({
											position: 'absolute',
											insetInlineStart: '-5',
											fontFamily: 'mono',
											fontSize: 'sm',
											color: 'text.muted',
										})}
									>
										{last ? '└─' : '├─'}
									</span>
									<span
										data-fig-title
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
										data-fig-sub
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
							);
						})}
					</ul>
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
						data-fig-title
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
						data-fig-sub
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
 * The quality chapter's GATE-RUNWAY grammar (Issue #1266 round-19,
 * g05): the round-19 review asked this chapter to show 変更が検証から
 * 配信へ進む順序 at PAGE WIDTH — a change enters as `Change`, runs
 * the four gates as numbered stations inside one enclosed channel,
 * and the track ends on an inverse terminus that hands off to the
 * ship path (the delivery chapter owns what happens next). The
 * station grid is deliberately the widest figure on the page —
 * six cells across the full measure — so the verify→ship
 * progression reads as a runway, not another wrapped chip chain.
 */
function GateRunwayDiagram({
	stages,
	notes,
	timecodeSeed,
	caption,
}: {
	stages: readonly { title: string; sub: string; emphasis?: boolean }[];
	notes: readonly { title: string; sub: string }[];
	timecodeSeed: number;
	/** Round-13 (g05) — the figure names its own subject so the
	 *  chapter can be read FROM the diagram, not up to it. */
	caption?: string;
}) {
	const stations: readonly { title: string; sub: string; terminal?: boolean }[] = [
		{ title: '00 — Change', sub: 'commit · pull request' },
		...stages,
		{
			title: 'Ship path へ続く',
			sub: 'Build → Workers Builds — delivery 章が経路を詳しく見る',
			terminal: true,
		},
	];
	return (
		<FilmFramePlate
			timecodeSeed={timecodeSeed}
			className={css({ marginBlock: '8', padding: '10' })}
		>
			<div className={chapterFigureClassName}>
				{caption !== undefined ? (
					<p className={css({ ...noteMonoSm, margin: '0', marginBlockEnd: '6' })}>{caption}</p>
				) : null}
				<div
					className={css({
						marginBlockStart: '6',
						padding: '4',
						backgroundColor: 'bg.subtle',
						borderWidth: '1px',
						borderStyle: 'solid',
						borderColor: 'border.subtle',
						borderRadius: 'md',
					})}
				>
					<ol
						className={css({
							margin: '0',
							padding: '0',
							listStyle: 'none',
							display: 'grid',
							gridTemplateColumns: {
								base: '1fr',
								sm: 'repeat(2, minmax(0, 1fr))',
								lg: `repeat(${stations.length}, minmax(0, 1fr))`,
							},
							gap: '4',
						})}
					>
						{stations.map((station, stationIndex) => {
							const terminal = station.terminal === true;
							// `NN — label` titles keep their ordinal on the
							// tick; the station text prints the label only.
							const numbered = /^(\d+)\s*—\s*(.+)$/.exec(station.title);
							const ordinal = terminal
								? 'END'
								: (numbered?.[1] ?? String(stationIndex).padStart(2, '0'));
							const label = terminal ? station.title : (numbered?.[2] ?? station.title);
							return (
								<li
									key={station.title}
									className={css({
										minWidth: '0',
										padding: terminal ? '3' : '0',
										paddingBlockStart: '3',
										backgroundColor: terminal ? 'bg.inverse' : undefined,
										borderRadius: terminal ? 'sm' : undefined,
										borderBlockStartWidth: terminal ? '0' : '2px',
										borderBlockStartStyle: 'solid',
										borderBlockStartColor: 'border.subtle',
									})}
								>
									<span
										className={css({
											display: 'block',
											fontFamily: 'mono',
											fontSize: 'xs',
											letterSpacing: '0.1em',
											color: terminal ? 'text.inverse' : 'text.muted',
										})}
									>
										{ordinal}
									</span>
									<span
										data-fig-title
										className={css({
											display: 'block',
											marginBlockStart: '1',
											fontFamily: 'sans',
											fontSize: 'md',
											fontWeight: '700',
											color: terminal ? 'text.inverse' : 'text.default',
										})}
									>
										{label}
									</span>
									<span
										data-fig-sub
										className={css({
											display: 'block',
											marginBlockStart: '1',
											fontFamily: 'mono',
											fontSize: 'xs',
											lineHeight: '1.7',
											color: terminal ? 'text.inverse' : 'text.muted',
										})}
									>
										{station.sub}
									</span>
								</li>
							);
						})}
					</ol>
				</div>
				<FlowNoteList branches={notes} />
			</div>
		</FilmFramePlate>
	);
}

/**
 * The chapter's tool bench: a chapter whose subject is a SET — not
 * an ordered relation — leads with its members as an unconnected
 * field of `FlowNode`s inside the same film-frame plate. No arrows:
 * the tools do not form a pipeline, and drawing one would invent an
 * order the data does not state.
 */
function ChapterNodeField({
	nodes,
	timecodeSeed,
	caption,
}: {
	nodes: readonly { title: string; sub: string; emphasis?: boolean }[];
	timecodeSeed: number;
	caption?: string;
}) {
	return (
		<FilmFramePlate
			timecodeSeed={timecodeSeed}
			className={css({ marginBlock: '8', padding: '10' })}
		>
			<div className={chapterFigureClassName}>
				{caption !== undefined ? (
					<p className={css({ ...noteMonoSm, margin: '0', marginBlockEnd: '6' })}>{caption}</p>
				) : null}
				<div
					className={css({
						display: 'flex',
						alignItems: 'flex-start',
						flexWrap: 'wrap',
						gap: '3',
					})}
				>
					{nodes.map((node) => (
						<FlowNode
							key={node.title}
							title={node.title}
							sub={node.sub}
							emphasis={node.emphasis === true}
						/>
					))}
				</div>
			</div>
		</FilmFramePlate>
	);
}

/**
 * The delivery chapter's TIMELINE grammar (Issue #1266 round-7,
 * g05): 検証から配信までの順序 is a sequence, so the stages sit as
 * numbered stations on a horizontal rule — a track timeline, not a
 * chain of chips. Each station carries its ordinal as a tick above
 * the rule; the notes stay below as the shared annotation list.
 */
function TimelineDiagram({
	stages,
	notes,
	timecodeSeed,
	caption,
}: {
	stages: readonly { title: string; sub: string; emphasis?: boolean }[];
	notes: readonly { title: string; sub: string }[];
	timecodeSeed: number;
	caption?: string;
}) {
	return (
		<FilmFramePlate
			timecodeSeed={timecodeSeed}
			className={css({ marginBlock: '8', padding: '10' })}
		>
			<div className={chapterFigureClassName}>
				{caption !== undefined ? (
					<p className={css({ ...noteMonoSm, margin: '0', marginBlockEnd: '6' })}>{caption}</p>
				) : null}
				<Stack gap="6">
					<ol
						className={cx(
							listResetClassName,
							css({
								display: 'grid',
								gridTemplateColumns: {
									base: '1fr',
									lg: `repeat(${stages.length}, minmax(0, 1fr))`,
								},
								gap: '4',
								padding: '0',
								borderBlockStartWidth: '1px',
								borderBlockStartStyle: 'solid',
								borderBlockStartColor: 'border.subtle',
							}),
						)}
					>
						{stages.map((stage, stageIndex) => {
							const emphasis = stage.emphasis === true;
							// `NN — label` titles keep their ordinal on the
							// tick; the station text prints the label only.
							const numbered = /^(\d+)\s*—\s*(.+)$/.exec(stage.title);
							const ordinal = numbered?.[1] ?? String(stageIndex + 1).padStart(2, '0');
							const label = numbered?.[2] ?? stage.title;
							return (
								<li
									key={stage.title}
									className={css({
										paddingBlockStart: '3',
										borderBlockStartWidth: '2px',
										borderBlockStartStyle: 'solid',
										borderBlockStartColor: emphasis ? 'border.strong' : 'border.subtle',
										marginBlockStart: '-1px',
										minWidth: '0',
									})}
								>
									<span
										className={css({
											display: 'block',
											fontFamily: 'mono',
											fontSize: 'xs',
											letterSpacing: '0.1em',
											color: emphasis ? 'text.default' : 'text.muted',
										})}
									>
										{ordinal}
									</span>
									<span
										data-fig-title
										className={css({
											display: 'block',
											marginBlockStart: '1',
											fontFamily: 'sans',
											fontSize: 'md',
											fontWeight: '700',
											color: 'text.default',
										})}
									>
										{label}
									</span>
									<span
										data-fig-sub
										className={css({
											display: 'block',
											marginBlockStart: '1',
											fontFamily: 'mono',
											fontSize: 'xs',
											lineHeight: '1.7',
											color: 'text.muted',
										})}
									>
										{stage.sub}
									</span>
								</li>
							);
						})}
					</ol>
					<FlowNoteList branches={notes} />
				</Stack>
			</div>
		</FilmFramePlate>
	);
}

/**
 * The data chapter's FLOW-RIVER grammar (Issue #1266 round-7, g05):
 * 保存から配信までの流れ is a current, so the stages ride inside a
 * channel — a sunken band the nodes flow through left to right,
 * joined by wide arrows, the delivery end emphasized. Reads as a
 * river, deliberately unlike the delivery chapter's station ticks.
 */
function FlowRiverDiagram({
	stages,
	notes,
	timecodeSeed,
	caption,
}: {
	stages: readonly { title: string; sub: string; emphasis?: boolean }[];
	notes: readonly { title: string; sub: string }[];
	timecodeSeed: number;
	caption?: string;
}) {
	return (
		<FilmFramePlate
			timecodeSeed={timecodeSeed}
			className={css({ marginBlock: '8', padding: '10' })}
		>
			<div className={chapterFigureClassName}>
				{caption !== undefined ? (
					<p className={css({ ...noteMonoSm, margin: '0', marginBlockEnd: '6' })}>{caption}</p>
				) : null}
				<Stack gap="6">
					<div
						className={css({
							display: 'flex',
							alignItems: 'center',
							flexWrap: 'wrap',
							gap: '3',
							padding: '4',
							backgroundColor: 'bg.subtle',
							borderWidth: '1px',
							borderStyle: 'solid',
							borderColor: 'border.subtle',
							borderRadius: 'md',
						})}
					>
						{stages.map((stage, stageIndex) => (
							<span
								key={stage.title}
								className={css({
									display: 'inline-flex',
									alignItems: 'center',
									gap: '3',
								})}
							>
								{stageIndex > 0 ? (
									<span aria-hidden="true" className={css({ ...flowArrowClass, fontSize: 'lg' })}>
										⟶
									</span>
								) : null}
								<FlowNode title={stage.title} sub={stage.sub} emphasis={stage.emphasis === true} />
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
 * The component-integration chapter's SHARED-DATA grammar
 * (Issue #1266 round-19, g05): the relation this chapter exists to
 * teach is that ONE record set flows through ONE implementation
 * into TWO mounts — the contract feeds the component, and the
 * component drops the SAME data into the Storybook preview and the
 * thin route unchanged. Round-19 (g05) redraws it as a fork at
 * page width: contract → component on the top row, then the
 * component's ↓ feeding a row of consumer plates below — a fan,
 * not the contract stack's vertical plug chain and not another
 * horizontal chip run.
 */
function SharedDataFlowDiagram({
	stages,
	notes,
	timecodeSeed,
	caption,
}: {
	stages: readonly { title: string; sub: string; emphasis?: boolean }[];
	notes: readonly { title: string; sub: string }[];
	timecodeSeed: number;
	caption?: string;
}) {
	const [contract, component, ...mounts] = stages;
	return (
		<FilmFramePlate
			timecodeSeed={timecodeSeed}
			className={css({ marginBlock: '8', padding: '10' })}
		>
			<div className={chapterFigureClassName}>
				{caption !== undefined ? (
					<p className={css({ ...noteMonoSm, margin: '0', marginBlockEnd: '6' })}>{caption}</p>
				) : null}
				<Stack gap="6" className={css({ marginBlockStart: '6' })}>
					{/* The feed: one contract, one implementation. */}
					<div
						className={css({
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							flexWrap: 'wrap',
							gap: '3',
						})}
					>
						{contract !== undefined ? <FlowNode title={contract.title} sub={contract.sub} /> : null}
						{contract !== undefined && component !== undefined ? (
							<span aria-hidden="true" className={css(flowArrowClass)}>
								→
							</span>
						) : null}
						{component !== undefined ? (
							<FlowNode title={component.title} sub={component.sub} emphasis />
						) : null}
					</div>
					{/* The fan: the SAME component drops into every mount. */}
					{mounts.length > 0 ? (
						<div
							className={css({
								display: 'flex',
								flexDirection: 'column',
								alignItems: 'center',
								gap: '3',
							})}
						>
							<span aria-hidden="true" className={css(flowArrowClass)}>
								↓
							</span>
							<div
								className={css({
									display: 'grid',
									gridTemplateColumns: {
										base: '1fr',
										lg: `repeat(${mounts.length}, minmax(0, 1fr))`,
									},
									gap: '4',
									width: '100%',
								})}
							>
								{mounts.map((mount) => (
									<div
										key={mount.title}
										className={css({
											minWidth: '0',
											padding: '3',
											borderWidth: '1px',
											borderStyle: 'solid',
											borderColor: 'border.subtle',
											borderRadius: 'sm',
											backgroundColor: 'bg.canvas',
										})}
									>
										<span
											data-fig-title
											className={css({
												display: 'block',
												fontFamily: 'sans',
												fontSize: 'md',
												fontWeight: '700',
												color: 'text.default',
											})}
										>
											{mount.title}
										</span>
										<span
											data-fig-sub
											className={css({
												display: 'block',
												marginBlockStart: '1',
												fontFamily: 'mono',
												fontSize: 'xs',
												color: 'text.muted',
											})}
										>
											{mount.sub}
										</span>
									</div>
								))}
							</div>
						</div>
					) : null}
					<FlowNoteList branches={notes} />
				</Stack>
			</div>
		</FilmFramePlate>
	);
}

/**
 * The styling chapter's TOKEN→SCREEN grammar (Issue #1266 round-19,
 * g05): the relation this chapter exists to teach is a
 * CORRESPONDENCE — palette tokens compile into semantic roles, the
 * editorial primitives spend those roles, and the result is a
 * rendered screen. Round-19 (g05) draws the two registers side by
 * side at page width: the compile rail on the left (the same four
 * stages the ladder used to indent), and on the right a specimen
 * "screen" painted WITH the semantic roles it names — `bg.canvas`
 * ground, `bg.surface` card, `bg.accent`/`text.inverse` operation
 * fill, `text.default`/`text.muted` ink, `border.subtle` rules,
 * `border.focus` ring — so the mapping is demonstrated on the
 * figure itself, not only described in the ledger below.
 */
function TokenScreenDiagram({
	stages,
	notes,
	timecodeSeed,
	caption,
}: {
	stages: readonly { title: string; sub: string; emphasis?: boolean }[];
	notes: readonly { title: string; sub: string }[];
	timecodeSeed: number;
	caption?: string;
}) {
	return (
		<FilmFramePlate
			timecodeSeed={timecodeSeed}
			className={css({ marginBlock: '8', padding: '10' })}
		>
			<div className={chapterFigureClassName}>
				{caption !== undefined ? (
					<p className={css({ ...noteMonoSm, margin: '0', marginBlockEnd: '6' })}>{caption}</p>
				) : null}
				<div
					className={css({
						display: 'flex',
						flexDirection: { base: 'column', lg: 'row' },
						alignItems: 'stretch',
						gap: '6',
						marginBlockStart: '6',
					})}
				>
					{/* The compile rail: token file → role → primitive → surface. */}
					<div
						className={css({
							flex: '0 0 auto',
							width: { base: '100%', lg: '16rem' },
							minWidth: '0',
						})}
					>
						<p className={css({ ...noteMonoSm, margin: '0' })}>
							compile — build 時に role へ解決される
						</p>
						<Stack gap="3" className={css({ marginBlockStart: '4' })}>
							{stages.map((stage, stageIndex) => (
								<Fragment key={stage.title}>
									{stageIndex > 0 ? (
										<div
											aria-hidden="true"
											className={css({
												display: 'flex',
												justifyContent: 'center',
												color: 'text.muted',
												fontFamily: 'mono',
											})}
										>
											↓
										</div>
									) : null}
									<div
										className={css({
											padding: '3',
											paddingInlineStart: '4',
											borderWidth: '1px',
											borderStyle: 'solid',
											borderColor: stage.emphasis === true ? 'border.strong' : 'border.subtle',
											borderRadius: 'sm',
											backgroundColor: 'bg.canvas',
										})}
									>
										<span
											data-fig-title
											className={css({
												display: 'block',
												fontFamily: 'sans',
												fontSize: 'md',
												fontWeight: '700',
												color: 'text.default',
											})}
										>
											{stage.title}
										</span>
										<span
											data-fig-sub
											className={css({
												display: 'block',
												marginBlockStart: '1',
												fontFamily: 'mono',
												fontSize: 'xs',
												color: 'text.muted',
											})}
										>
											{stage.sub}
										</span>
									</div>
								</Fragment>
							))}
						</Stack>
					</div>
					<div
						aria-hidden="true"
						className={css({
							alignSelf: 'center',
							fontFamily: 'mono',
							fontSize: 'xl',
							color: 'text.muted',
							display: { base: 'none', lg: 'block' },
						})}
					>
						→
					</div>
					{/* The specimen: a mini screen painted with the roles. */}
					<div className={css({ flex: '1 1 auto', minWidth: '0' })}>
						<p className={css({ ...noteMonoSm, margin: '0' })}>
							rendered screen — role が面とインクを塗る
						</p>
						<TokenScreenSpecimen />
					</div>
				</div>
				<div className={css({ marginBlockStart: '8' })}>
					<FlowNoteList branches={notes} />
				</div>
			</div>
		</FilmFramePlate>
	);
}

/**
 * The styling specimen — a schematic screen whose every region is
 * painted with the semantic role it names, so the token→screen
 * correspondence is literal: the `bg.accent` chip really is the
 * operation fill, the `border.focus` cell really is the ring a
 * keyboard user finds. Every caption is the token name itself —
 * the figure cannot drift from `semantic-tokens.ts` without the
 * paint and the label disagreeing on screen.
 */
function TokenScreenSpecimen() {
	return (
		<div
			className={css({
				marginBlockStart: '4',
				display: 'flex',
				flexDirection: 'column',
				gap: '4',
				padding: '5',
				backgroundColor: 'bg.canvas',
				borderWidth: '1px',
				borderStyle: 'solid',
				borderColor: 'border.subtle',
				borderRadius: 'md',
			})}
		>
			{/* Chrome strip: the page ground, a surface plate and the
			    operation fill side by side. */}
			<div
				className={css({
					display: 'flex',
					flexWrap: 'wrap',
					alignItems: 'center',
					justifyContent: 'space-between',
					gap: '3',
					paddingBlockEnd: '3',
					borderBlockEndWidth: '1px',
					borderBlockEndStyle: 'solid',
					borderBlockEndColor: 'border.subtle',
				})}
			>
				<span className={css({ fontFamily: 'mono', fontSize: 'xs', color: 'text.muted' })}>
					bg.canvas — page ground
				</span>
				<span
					className={css({
						fontFamily: 'mono',
						fontSize: 'xs',
						paddingBlock: '1',
						paddingInline: '2',
						backgroundColor: 'bg.surface',
						borderWidth: '1px',
						borderStyle: 'solid',
						borderColor: 'border.subtle',
						borderRadius: 'sm',
						color: 'text.default',
					})}
				>
					bg.surface · border.subtle — Container
				</span>
				<span
					className={css({
						fontFamily: 'mono',
						fontSize: 'xs',
						paddingBlock: '1',
						paddingInline: '2',
						backgroundColor: 'bg.accent',
						color: 'text.inverse',
						borderRadius: 'sm',
					})}
				>
					bg.accent · text.inverse — Button
				</span>
			</div>
			{/* The ink pair: default and muted, as real type. */}
			<div>
				<p
					data-fig-title
					className={css({
						margin: '0',
						fontFamily: 'heading',
						fontSize: 'xl',
						fontWeight: '700',
						color: 'text.default',
					})}
				>
					text.default — 見出しと既定インク
				</p>
				<p
					data-fig-sub
					className={css({
						margin: '0',
						marginBlockStart: '1',
						fontFamily: 'sans',
						fontSize: 'sm',
						color: 'text.muted',
					})}
				>
					text.muted — 補足行・出所タグ・quiet meta
				</p>
			</div>
			{/* Raised card and the focus ring, side by side. */}
			<div
				className={css({
					display: 'grid',
					gridTemplateColumns: { base: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
					gap: '3',
				})}
			>
				<div
					className={css({
						padding: '3',
						backgroundColor: 'bg.surface',
						borderWidth: '1px',
						borderStyle: 'solid',
						borderColor: 'border.subtle',
						borderRadius: 'sm',
					})}
				>
					<span className={css({ fontFamily: 'mono', fontSize: 'xs', color: 'text.muted' })}>
						bg.surface + border.subtle — raised card
					</span>
					<div
						aria-hidden="true"
						className={css({
							marginBlockStart: '2',
							height: '2',
							width: '70%',
							backgroundColor: 'border.subtle',
							borderRadius: 'full',
						})}
					/>
				</div>
				<div
					className={css({
						padding: '3',
						borderWidth: '2px',
						borderStyle: 'solid',
						borderColor: 'border.focus',
						borderRadius: 'sm',
					})}
				>
					<span className={css({ fontFamily: 'mono', fontSize: 'xs', color: 'text.default' })}>
						border.focus — keyboard focus ring
					</span>
				</div>
			</div>
		</div>
	);
}

/**
 * ChapterSamplesShowcase — the code-quality chapter's protagonist
 * (Issue #1266 round-12, g05): the review asked 品質 to lead with
 * 整形前後の比較 — the format before/after itself, not a diagram
 * ABOUT the comparison. The chapter's committed `samples` are
 * promoted from the spec ledger into the film-frame slot: each
 * item's sample set renders side-by-side at full measure (the
 * 変換前 → Biome 適用後 pair IS the argument), and the ledger
 * rows below keep only the reference record. The `stack-samples-*`
 * testids stay on these blocks — they are the same artefact the
 * e2e spec reads, moved up one beat, not duplicated.
 */
function ChapterSamplesShowcase({ section }: { section: StackSectionView }) {
	const groups = section.items.flatMap((item) =>
		item.samples !== undefined && item.samples.length > 0 ? [{ item, samples: item.samples }] : [],
	);
	if (groups.length === 0) return null;
	return (
		<FilmFramePlate timecodeSeed={66} className={css({ marginBlock: '8', padding: '10' })}>
			<div className={chapterFigureClassName}>
				<p className={css({ ...noteMonoSm, margin: '0', marginBlockEnd: '6' })}>
					Before / after — 整形前後の実出力（biome format の実際の出力）
				</p>
				<Stack gap="10">
					{groups.map(({ item, samples }) => (
						<div
							key={item.id}
							data-testid={`stack-samples-${item.id}`}
							className={css({ minWidth: '0' })}
						>
							<p className={css({ ...eyebrowMonoXs, margin: '0', marginBlockEnd: '3' })}>
								{item.name}
							</p>
							<div
								className={css({
									display: 'grid',
									gridTemplateColumns: {
										base: '1fr',
										lg: `repeat(${Math.min(samples.length, 2)}, minmax(0, 1fr))`,
									},
									gap: '4',
								})}
							>
								{samples.map((sample) => (
									<Stack key={sample.label} gap="2" className={css({ minWidth: '0' })}>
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
							</div>
						</div>
					))}
				</Stack>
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
			data-flow-node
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
				data-fig-title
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
				data-fig-sub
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
 * Chapter-figure scale (Issue #1266 round-17, g05).
 *
 * The round-17 review read every chapter as "the same white plate
 * plus the same two-column spec list" — the diagram existed but at
 * the same visual weight as the ledger. The figure is the chapter's
 * PROTAGONIST, so inside the chapter plates every figure-internal
 * title/sub pair carries a `data-fig-*` hook and this class lifts
 * them one step (titles md → lg, subs xs → sm, nodes gain padding).
 * It is applied to the chapter diagrams' inner wrapper only — the
 * hero's master plate and the atlas keep their own scale, and the
 * spec ledger below stays at register density.
 */
const chapterFigureClassName = css({
	'& [data-fig-title]': { fontSize: 'lg' },
	'& [data-fig-sub]': { fontSize: 'sm' },
	'& [data-flow-node]': { paddingBlock: '3', paddingInline: '4' },
});

/**
 * The dispatch branches, in the order `server.ts` / the boundary
 * docs describe them. Titles name the surface; `sub` carries the
 * concrete prefixes or bindings — all facts the item rows below
 * own, restated so the diagram stands alone.
 */
const FLOW_BRANCHES: readonly { title: string; sub: string }[] = [
	{
		title: 'Pages — TanStack Start',
		sub: 'file-based routes · SSR · server functions',
	},
	{
		title: 'API boundary — Hono',
		sub: '/api/v1/* · /webhooks/* · /oauth/* · /integrations/*',
	},
	{
		title: 'Media — /media/*',
		sub: 'published-asset gate → R2 objects',
	},
	{
		title: 'Static assets',
		sub: 'Workers Static Assets — Vite output · public/**',
	},
	{
		title: 'Data bindings',
		sub: 'D1 — portfolio · reactions',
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
}[] = [
	{
		title: '01 — 検証 Verify',
		sub: 'validate:fast → :integration → :release',
	},
	{
		title: '02 — ビルド Build',
		sub: 'pnpm run build → .cloudflare/output Build Output',
	},
	{
		title: '03 — 配信 Ship',
		sub: 'Workers Builds · deploy:production:prepared',
		emphasis: true,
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
 * The two lanes every `ChapterRouteMap` row can draw (Issue #1266
 * round-10, g05) — the same node names the hero's route map uses,
 * so a chapter's strip and the master plate can never disagree
 * about what sits on a path.
 */
const SERVE_ROUTE_NODES: readonly { title: string; sub: string }[] = [
	{ title: 'Request', sub: 'browser · webhook · api client' },
	{ title: 'Worker', sub: 'src/server.ts — path dispatch' },
	{ title: 'Pages · API · Data', sub: 'TanStack Start · Hono · D1/R2/Assets' },
];

const SHIP_ROUTE_NODES: readonly { title: string; sub: string }[] = [
	{ title: 'Change', sub: 'commit · pull request' },
	...DELIVERY_STAGES.map((stage) => ({ title: stage.title, sub: stage.sub })),
];

/**
 * Which node of which lane each section details. `node` is the
 * index into the lane's chain above; `record` lanes carry no chain
 * — the exploration chapter documents a judgement that never rode
 * either path. Chapter NUMBERS in the hero legend match the
 * section order (`index + 1` in `StackSectionBlock`).
 */
const SECTION_ROUTE: Readonly<
	Record<string, { lane: 'serve' | 'ship' | 'record'; node: number; note: string }>
> = {
	runtime: {
		lane: 'serve',
		node: 1,
		note: 'Worker の path dispatch — リクエストをどの surface に振るか',
	},
	data: {
		lane: 'serve',
		node: 2,
		note: 'Data bindings — D1 / R2 / Static Assets の保存と配信',
	},
	styling: {
		lane: 'serve',
		node: 2,
		note: 'Pages — token が semantic role を経て primitive に届く側',
	},
	quality: {
		lane: 'ship',
		node: 1,
		note: 'Verify — 変更が本番へ届く前の gate 群',
	},
	biome: {
		lane: 'ship',
		node: 1,
		note: 'Verify — validate:fast 先頭の format / lint 判断',
	},
	delivery: {
		lane: 'ship',
		node: 3,
		note: 'Ship — 検証を通った変更が本番に届く経路',
	},
	'component-integration': {
		lane: 'serve',
		node: 2,
		note: 'Pages — データ契約から route adapter までの一本の流れ',
	},
	exploration: {
		lane: 'record',
		node: 0,
		note: '採用しなかった判断 — どちらの経路にも乗らない記録',
	},
};

/**
 * The page's chapter order (Issue #1266 round-16, g05).
 *
 * The round-16 review asked the hero's TWO routes to structure the
 * WHOLE page, not only the opening plate: the serve-path chapters
 * (request branching → storage handoff → the contract-to-screen
 * example) now run as Act 01, the ship-path chapters (the quality
 * gates → delivery) as Act 02, and the off-route record last.
 * `stack.ts` keeps its committed data order untouched — this is a
 * presentation projection, and any section id not listed here is
 * appended in data order so a later addition can never vanish.
 */
const SECTION_DISPLAY_ORDER: readonly string[] = [
	'runtime',
	'data',
	'styling',
	'component-integration',
	'quality',
	'biome',
	'delivery',
	'exploration',
];

function orderStackSections(sections: readonly StackSectionView[]): readonly StackSectionView[] {
	const byId = new Map(sections.map((section) => [section.id, section]));
	const ordered: StackSectionView[] = [];
	const seen = new Set<string>();
	for (const id of SECTION_DISPLAY_ORDER) {
		const section = byId.get(id);
		if (section !== undefined) {
			ordered.push(section);
			seen.add(id);
		}
	}
	for (const section of sections) {
		if (!seen.has(section.id)) ordered.push(section);
	}
	return ordered;
}

/** The lane a chapter belongs to — `record` when it has no route entry. */
function sectionLane(sectionId: string): 'serve' | 'ship' | 'record' {
	return SECTION_ROUTE[sectionId]?.lane ?? 'record';
}

/**
 * Act → section surface (Issue #1266 round-17, g05). See the
 * `tone` comment in `StackSectionBlock`: the two routes the hero
 * drew are now literally different rooms — the serve path sits
 * recessed, the ship path sits lifted, and the off-route record
 * returns to the page ground.
 */
const STACK_ACT_TONE: Readonly<
	Record<'serve' | 'ship' | 'record', 'sunken' | 'raised' | 'ground'>
> = {
	serve: 'sunken',
	ship: 'raised',
	record: 'ground',
};

/**
 * The act-divider bands between the page's two routes (Issue #1266
 * round-16, g05). Each band is an inverse strip naming which of the
 * hero's two paths the following chapters detail — the page now
 * reads as the route map it opened with: Act 01 serve, Act 02 ship,
 * Act 03 the off-route record.
 */
const ROUTE_ACT_COPY: Readonly<
	Record<'serve' | 'ship' | 'record', { eyebrow: string; title: string; note: string }>
> = {
	serve: {
		eyebrow: 'ACT 01 — SERVE PATH',
		title: 'リクエストの配信経路',
		note: 'Request → Worker → Pages · API · Data — この経路上の判断を各章が詳しく見る',
	},
	ship: {
		eyebrow: 'ACT 02 — SHIP PATH',
		title: '変更の検証と本番配信',
		note: 'Change → Verify → Build → Ship — 工程の進行を各章が詳しく見る',
	},
	record: {
		eyebrow: 'ACT 03 — OFF-ROUTE RECORD',
		title: '採用しなかった判断',
		note: 'どちらの経路にも乗らない記録 — 探索して見送った案',
	},
};

function RouteActBand({
	act,
	chapterRange,
	timecodeSeed,
	figure,
}: {
	act: 'serve' | 'ship' | 'record';
	/** `"01–04"` — the display-number span the act covers. */
	chapterRange: string;
	timecodeSeed: number;
	/** Issue #1266 round-24 (g05) — the act's own 工程図, drawn at
	 *  protagonist scale inside the band so the two routes read as
	 *  two PIPELINES, not two title cards. */
	figure?: ReactNode;
}) {
	const copy = ROUTE_ACT_COPY[act];
	return (
		<PageSection tone="inverse" rhythm="compact" label={`${copy.eyebrow} — ${copy.title}`}>
			<Stack gap="3">
				<p
					className={css({
						...noteMonoSm,
						margin: '0',
						display: 'flex',
						alignItems: 'baseline',
						flexWrap: 'wrap',
						gap: '3',
					})}
				>
					<span>{copy.eyebrow}</span>
					<span aria-hidden="true">·</span>
					<span>chapters {chapterRange}</span>
					<TimecodeChip seed={timecodeSeed} />
				</p>
				<p
					className={css({
						margin: '0',
						fontFamily: 'heading',
						fontSize: { base: 'xl', lg: '2xl' },
						fontWeight: '700',
						letterSpacing: '-0.01em',
						color: 'text.default',
					})}
				>
					{copy.title}
				</p>
				<p className={css({ ...noteMonoSm, margin: '0' })}>{copy.note}</p>
				{figure !== undefined ? (
					<div
						className={css({
							marginBlockStart: '6',
							padding: '5',
							/* Issue #1266 round-24 axe fix — the band is
							   `tone="inverse"`, where `bg.subtle` steps to
							   `mono.surface.sunken` (the ground's recessed
							   step, opposite polarity to the inverse
							   ground) while `text.*` steps to
							   `mono.ink.inverse` — axe measured 23
							   colour-contrast failures at 1.22:1 in both
							   appearances. `bg.canvas` steps to
							   `mono.surface.inverse`, the band's own
							   colour, so the plate stays inverse-safe
							   and the hairline border still delineates
							   the figure well (same discipline as the
							   Button note above). */
							backgroundColor: 'bg.canvas',
							borderWidth: '1px',
							borderStyle: 'solid',
							borderColor: 'border.subtle',
							borderRadius: 'md',
							minWidth: '0',
						})}
					>
						{figure}
					</div>
				) : null}
			</Stack>
		</PageSection>
	);
}

/**
 * The serve act's branch destinations — the same three surfaces the
 * hero's master plate fans a request out to (Pages / API boundary /
 * Data bindings). Labels restate facts the chapter rows own.
 */
const SERVE_ACT_BRANCHES: readonly { title: string; sub: string }[] = [
	{
		title: 'Pages — TanStack Start',
		sub: 'file-based routes · SSR · server functions',
	},
	{
		title: 'API boundary — Hono',
		sub: '/api/v1/* · /webhooks/* · /oauth/* · /integrations/*',
	},
	{
		title: 'Data — bindings',
		sub: 'D1 · R2 · Workers Static Assets',
	},
];

/**
 * Act-01 protagonist figure (Issue #1266 round-24, g05): the serve
 * route IS a request branching — one request enters the Worker and
 * splits into the surfaces it serves — so the act band draws that
 * fork at page-skim scale: trunk Request → Worker, then the three
 * destinations as an indented branch list, and a footer naming the
 * chapters that take each branch closer look. The eye can trace
 * 配信 → 分岐 → 章 without reading a word of ledger.
 */
function ServeActFigure() {
	return (
		<div className={chapterFigureClassName}>
			<p className={css({ ...noteMonoSm, margin: '0' })}>
				工程図 — リクエストの分岐 / request branching
			</p>
			<Stack gap="6" className={css({ marginBlockStart: '6' })}>
				<div
					className={css({
						display: 'flex',
						alignItems: 'center',
						flexWrap: 'wrap',
						gap: '3',
						justifyContent: 'center',
					})}
				>
					<FlowNode title="Request" sub="browser · webhook · api client" />
					<span aria-hidden="true" className={css(flowArrowClass)}>
						→
					</span>
					<FlowNode title="Cloudflare Worker" sub="src/server.ts — path dispatch" emphasis />
				</div>
				<ul
					className={cx(
						listResetClassName,
						css({
							margin: '0',
							padding: '0',
							paddingInlineStart: '6',
							borderInlineStartWidth: '1px',
							borderInlineStartStyle: 'solid',
							borderInlineStartColor: 'border.subtle',
							display: 'flex',
							flexDirection: 'column',
							gap: '3',
							listStyle: 'none',
							minWidth: '0',
						}),
					)}
				>
					{SERVE_ACT_BRANCHES.map((branch, branchIndex) => {
						const last = branchIndex === SERVE_ACT_BRANCHES.length - 1;
						return (
							<li
								key={branch.title}
								className={css({
									display: 'flex',
									alignItems: 'center',
									flexWrap: 'wrap',
									gap: '3',
									position: 'relative',
									minWidth: '0',
								})}
							>
								<span
									aria-hidden="true"
									className={css({
										position: 'absolute',
										insetInlineStart: '-6',
										fontFamily: 'mono',
										fontSize: 'sm',
										color: 'text.muted',
									})}
								>
									{last ? '└─' : '├─'}
								</span>
								<FlowNode title={branch.title} sub={branch.sub} />
							</li>
						);
					})}
				</ul>
			</Stack>
			<p
				className={css({
					...noteMonoSm,
					margin: '0',
					marginBlockStart: '5',
					display: 'flex',
					flexWrap: 'wrap',
					gap: '3',
				})}
			>
				<span>この経路を詳しく見る章 —</span>
				<TextLink href="#stack-section-runtime" className={css({ fontFamily: 'mono' })}>
					01 Runtime
				</TextLink>
				<TextLink href="#stack-section-data" className={css({ fontFamily: 'mono' })}>
					02 Data
				</TextLink>
				<TextLink href="#stack-section-styling" className={css({ fontFamily: 'mono' })}>
					03 Styling
				</TextLink>
				<TextLink
					href="#stack-section-component-integration"
					className={css({ fontFamily: 'mono' })}
				>
					04 Component integration
				</TextLink>
			</p>
		</div>
	);
}

/**
 * The ship act's station order — Change enters, the verify gates
 * run, the build artifact is produced, and the change reaches
 * production. Same facts `DELIVERY_STAGES` and the quality chapter
 * own, restated as the act-level progression the band draws.
 */
const SHIP_ACT_STAGES: readonly {
	title: string;
	sub: string;
	emphasis?: boolean;
}[] = [
	{ title: '00 — Change', sub: 'commit · pull request' },
	{
		title: '01 — 検証 Verify',
		sub: 'validate:fast → :integration → :release',
	},
	{
		title: '02 — ビルド Build',
		sub: 'pnpm run build → .cloudflare/output',
	},
	{
		title: '03 — 配信 Ship',
		sub: 'Workers Builds · deploy:production:prepared',
		emphasis: true,
	},
];

/**
 * Act-02 protagonist figure (Issue #1266 round-24, g05): the ship
 * route IS a progression — a change passes Verify → Build → Ship
 * in order — so the act band draws that order as numbered stations
 * on one rule at skim scale, the Ship terminus emphasized. The
 * footer names the chapters that detail each gate, so the eye
 * travels band figure → chapter figure → next band figure.
 */
function ShipActFigure() {
	return (
		<div className={chapterFigureClassName}>
			<p className={css({ ...noteMonoSm, margin: '0' })}>
				工程図 — 変更が通る順序 / change progression
			</p>
			<ol
				className={css({
					margin: '0',
					marginBlockStart: '6',
					padding: '0',
					listStyle: 'none',
					display: 'grid',
					gridTemplateColumns: {
						base: '1fr',
						sm: 'repeat(2, minmax(0, 1fr))',
						lg: 'repeat(4, minmax(0, 1fr))',
					},
					gap: '4',
					borderBlockStartWidth: '1px',
					borderBlockStartStyle: 'solid',
					borderBlockStartColor: 'border.subtle',
				})}
			>
				{SHIP_ACT_STAGES.map((stage) => {
					const emphasis = stage.emphasis === true;
					const numbered = /^(\d+)\s*—\s*(.+)$/.exec(stage.title);
					const ordinal = numbered?.[1] ?? '';
					const label = numbered?.[2] ?? stage.title;
					return (
						<li
							key={stage.title}
							className={css({
								paddingBlockStart: '3',
								borderBlockStartWidth: '2px',
								borderBlockStartStyle: 'solid',
								borderBlockStartColor: emphasis ? 'border.strong' : 'border.subtle',
								marginBlockStart: '-1px',
								minWidth: '0',
							})}
						>
							<span
								className={css({
									display: 'block',
									fontFamily: 'mono',
									fontSize: 'xs',
									letterSpacing: '0.1em',
									color: emphasis ? 'text.default' : 'text.muted',
								})}
							>
								{ordinal}
							</span>
							<span
								data-fig-title
								className={css({
									display: 'block',
									marginBlockStart: '1',
									fontFamily: 'sans',
									fontSize: 'md',
									fontWeight: '700',
									color: 'text.default',
								})}
							>
								{label}
							</span>
							<span
								data-fig-sub
								className={css({
									display: 'block',
									marginBlockStart: '1',
									fontFamily: 'mono',
									fontSize: 'xs',
									lineHeight: '1.7',
									color: 'text.muted',
								})}
							>
								{stage.sub}
							</span>
						</li>
					);
				})}
			</ol>
			<p
				className={css({
					...noteMonoSm,
					margin: '0',
					marginBlockStart: '5',
					display: 'flex',
					flexWrap: 'wrap',
					gap: '3',
				})}
			>
				<span>この経路を詳しく見る章 —</span>
				<TextLink href="#stack-section-quality" className={css({ fontFamily: 'mono' })}>
					05 Quality
				</TextLink>
				<TextLink href="#stack-section-biome" className={css({ fontFamily: 'mono' })}>
					06 Biome
				</TextLink>
				<TextLink href="#stack-section-delivery" className={css({ fontFamily: 'mono' })}>
					07 Delivery
				</TextLink>
			</p>
		</div>
	);
}

/**
 * Chapter spec groups (Issue #1266 round-13, g05).
 *
 * The round-13 review asked each chapter to be readable FROM its
 * figure: the spec rows are the reference record, and a reference
 * record is easiest to check when each row sits under the diagram
 * node it details. `CHAPTER_SPEC_GROUPS` maps a section id to the
 * figure's own node labels (the same wording the diagram draws —
 * FLOW_BRANCHES titles, DELIVERY_STAGES ordinals, the contract
 * stack's stage names) and the item ids that belong under each.
 * Presentation-only: `stack.ts` item data is untouched, and any
 * item id not listed falls into a trailing group so a later data
 * addition can never silently drop a row.
 */
interface ChapterSpecGroupDef {
	readonly key: string;
	readonly label: string;
	readonly itemIds: readonly string[];
}

const CHAPTER_SPEC_GROUPS: Readonly<Record<string, readonly ChapterSpecGroupDef[]>> = {
	runtime: [
		{
			key: 'worker',
			label: 'Cloudflare Worker — src/server.ts · path dispatch',
			itemIds: ['cloudflare-workers'],
		},
		{
			key: 'pages',
			label: 'Pages — TanStack Start',
			itemIds: ['tanstack-start', 'react', 'typescript'],
		},
		{
			key: 'api',
			label: 'API boundary — Hono',
			itemIds: ['hono'],
		},
		{
			key: 'assets',
			label: 'Static assets — Workers Static Assets',
			itemIds: ['vite'],
		},
	],
	data: [
		{
			key: 'save',
			label: '01 — 保存 Save',
			itemIds: ['cloudflare-d1', 'cloudflare-r2'],
		},
		{
			key: 'deliver',
			label: '03 — 配信 Deliver',
			itemIds: ['static-assets'],
		},
	],
	styling: [
		{
			key: 'tokens',
			label: 'Palette tokens — Panda CSS',
			itemIds: ['panda-css'],
		},
		{
			key: 'primitives',
			label: 'Primitives — editorial',
			itemIds: ['editorial'],
		},
	],
	quality: [
		{ key: 'biome', label: '01 — Biome', itemIds: ['biome'] },
		{
			key: 'vitest',
			label: '02 — Vitest',
			itemIds: ['vitest', 'cloudflare-vitest-plugin'],
		},
		{ key: 'playwright', label: '03 — Playwright', itemIds: ['playwright'] },
		{ key: 'knip', label: '04 — knip', itemIds: ['knip'] },
		{
			key: 'notes',
			label: 'Notes — 図版の補助行（前提の仕組み）',
			itemIds: ['pnpm', 'github-actions'],
		},
	],
	delivery: [
		{
			key: 'verify',
			label: '01 — 検証 Verify',
			itemIds: ['gate-fast', 'gate-integration', 'gate-release', 'github-actions-delivery'],
		},
		{
			key: 'ship',
			label: '03 — 配信 Ship',
			itemIds: ['workers-builds', 'infisical'],
		},
	],
	'component-integration': [
		{ key: 'contract', label: 'データ契約', itemIds: ['current-projects-contract'] },
		{ key: 'component', label: '表示 component', itemIds: ['current-projects-component'] },
		{ key: 'preview', label: 'Storybook preview', itemIds: ['current-projects-preview'] },
		{ key: 'route', label: '薄い route', itemIds: ['current-projects-route'] },
	],
	exploration: [
		{
			key: 'deferred',
			label: '1行圧縮案 — 未採用の判断',
			itemIds: ['biome-compression-decision'],
		},
	],
};

/**
 * Resolve a section's spec groups against its live items. Returns
 * `null` when the section has no node mapping (the ledger then
 * renders flat, exactly as before). Groups with no surviving items
 * are dropped; unmapped items collect into a trailing group so the
 * ledger can never lose a row.
 */
function chapterSpecGroups(
	section: StackSectionView,
): readonly { key: string; label: string; items: readonly StackItemView[] }[] | null {
	const defs = CHAPTER_SPEC_GROUPS[section.id];
	if (defs === undefined) return null;
	const byId = new Map(section.items.map((item) => [item.id, item]));
	const used = new Set<string>();
	const groups: { key: string; label: string; items: StackItemView[] }[] = [];
	for (const def of defs) {
		const items = def.itemIds
			.map((id) => byId.get(id))
			.filter((item): item is StackItemView => item !== undefined);
		for (const item of items) used.add(item.id);
		if (items.length > 0) groups.push({ key: def.key, label: def.label, items });
	}
	const remaining = section.items.filter((item) => !used.has(item.id));
	if (remaining.length > 0) {
		groups.push({ key: 'unmapped', label: 'Spec — その他の項目', items: remaining });
	}
	return groups.length > 0 ? groups : null;
}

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
}[] = [
	{
		title: 'データ契約',
		sub: 'home/current/types.ts — CurrentProjectRecord / ProjectFact',
	},
	{
		title: '表示 component',
		sub: 'CurrentProjects.tsx — 描画判断はここに閉じる',
	},
	{
		title: 'Storybook preview',
		sub: 'CurrentProjects.stories.tsx — Shipped story',
	},
	{
		title: '薄い route',
		sub: 'routes/index.tsx — getCurrentProjects を呼ぶだけ',
		emphasis: true,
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
 * The data chapter's delivery flow (Issue #1266 round-6, g05):
 * the review asked the chapter to show the STORE-TO-WIRE direction
 * — 保存から配信への流れ — not a binding list. Three stages:
 * what owns the bytes at rest (D1 migrations, R2 objects), how
 * they are read back (the env bindings through server functions /
 * SSR and the /media/<key> publish gate), and what leaves the
 * Worker (HTML via TanStack Start, media bytes, Static Assets).
 * Every qualifier restates a fact the section's own items carry.
 */
const DATA_STAGES: readonly {
	title: string;
	sub: string;
	emphasis?: boolean;
}[] = [
	{
		title: '01 — 保存 Save',
		sub: 'D1 — migrations/ が schema を所有 · R2 — 公開メディア objects',
	},
	{
		title: '02 — 読み出し Read',
		sub: 'env.DB / env.MEDIA bindings → server functions · SSR · /media/<key> 公開判定',
	},
	{
		title: '03 — 配信 Deliver',
		sub: 'HTML — TanStack Start · media bytes · Workers Static Assets',
		emphasis: true,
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
}[] = [
	{
		title: 'Palette tokens',
		sub: 'editorial/tokens.ts — the raw colour steps',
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
 * The quality chapter's GATE FLOW (Issue #1266 round-9, g05): the
 * review asked this chapter to read as 工程の流れ — the order a
 * change passes through the toolchain — so the roster bench sheet
 * is replaced by a stage chain: format/lint first (the fast gate),
 * then unit tests in the workerd pool, then the browser suite,
 * then the static sweep. Each qualifier restates a fact the
 * section's own item rows own; the remaining tools ride below as
 * notes, exactly like every other chapter flow.
 */
const QUALITY_STAGES: readonly {
	title: string;
	sub: string;
	emphasis?: boolean;
}[] = [
	{
		title: '01 — Biome',
		sub: 'format + lint — validate:fast の先頭工程',
	},
	{
		title: '02 — Vitest',
		sub: 'unit / integration — @cloudflare/vitest-plugin の workerd pool',
		emphasis: true,
	},
	{
		title: '03 — Playwright',
		sub: 'browser e2e · axe scan · screenshot capture',
	},
	{
		title: '04 — knip',
		sub: 'unused code / 依存の静的解析',
	},
];

const QUALITY_NOTES: readonly { title: string; sub: string }[] = [
	{
		title: 'pnpm',
		sub: 'packageManager field で version 固定 — 全員と CI が同一の解決結果',
	},
	{
		title: 'GitHub Actions',
		sub: 'CI 実行環境 — gate 構成は profile.yaml が宣言元',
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
}[] = [
	{
		title: '1行圧縮案',
		sub: '未採用 — lineWidth: 100 が再展開するため保留',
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

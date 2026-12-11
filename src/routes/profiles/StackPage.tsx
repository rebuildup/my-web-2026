import type { ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { CodeBlock, DataTable, type TableRow } from '../../editorial/blocks/table.tsx';
import { SectionSpy } from '../../editorial/menu/index.ts';
import { PageSection } from '../../editorial/primitives/blocks/PageSection.tsx';
import { SectionHeading } from '../../editorial/primitives/blocks/SectionHeading.tsx';
import { SkipLink } from '../../editorial/primitives/blocks/SkipLink.tsx';
import { Badge } from '../../editorial/primitives/controls/Badge.tsx';
import { Button } from '../../editorial/primitives/controls/Button.tsx';
import { Disclosure } from '../../editorial/primitives/controls/Disclosure.tsx';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Container } from '../../editorial/primitives/layout/Container.tsx';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { Split } from '../../editorial/primitives/layout/Grid.tsx';
import { Grid, GridItem } from '../../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/media/materialSymbolPaths.ts';
import {
	bodySansSmLoose,
	eyebrowMonoXs,
	ledeSansLg,
	noteMonoSm,
	noteSansXsBody,
	pageTitleFlush,
	vStackGap1,
} from '../../editorial/primitives/type/shared-styles.ts';
import { PinnedArtifact } from '../../editorial/workshop/artifact.tsx';
import { StencilTag } from '../../editorial/workshop/devices.tsx';
import { WorkshopInk } from '../../editorial/workshop/ink.tsx';
import { PegboardPanel } from '../../editorial/workshop/surfaces/shelf.tsx';
import { workshopTextures } from '../../editorial/workshop/surfaces/textures.ts';
import { BIOME_SETTINGS_COLUMNS } from './biomeSettingsTable.ts';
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
			    shared PageHero text block: a narrow title rail beside
			    `StackAtlas`, the whole section/item inventory rendered
			    data-led. The wave-2 right-column `StackIndex` is gone —
			    the atlas IS the index, promoted to the protagonist. */}
			{/* Issue #1266 (Proposal L) — the atlas is the pegboard:
			    every part of the stack hangs labelled on the wall the
			    tools use. */}
			<PageSection
				rhythm="hero"
				hero="statement"
				labelledBy="stack-hero-title"
				className={css({
					backgroundColor: 'workshop.benchPale',
					backgroundImage: workshopTextures.pegboard,
					backgroundSize: '96px 96px',
				})}
			>
				<WorkshopInk>
					<Container>
						<Grid template="12" gap="6" columnGap={{ base: '4', lg: '6' }}>
							<GridItem span={{ base: 12, lg: 5 }} className={css({ minWidth: '0' })}>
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
								<h1
									id="stack-hero-title"
									className={css(pageTitleFlush, { marginBlockStart: '4' })}
								>
									{/* Issue #1266 round-6 — the JA word must read
									    as ONE unit: CJK breaks anywhere, so the
									    captured 「スタ｜ック」 mid-word split is
									    stopped here, not by widening the rail. */}
									<span className={css({ whiteSpace: 'nowrap' })}>開発スタック</span>
									{' / Stack'}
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
							</GridItem>
							<GridItem span={{ base: 12, lg: 7 }} className={css({ minWidth: '0' })}>
								{/* Issue #1266 — the atlas hangs on the tool
								    wall: a stamped tag names the board before
								    the labelled inventory begins. */}
								<StencilTag className={css({ marginBlockEnd: '3', display: 'inline-flex' })}>
									tool wall — every part hangs labelled
								</StencilTag>
								<StackAtlas sections={data.sections} />
								{/* Issue #1266 round-6 — the page's reading layers
								    named once, here: the atlas is the TOC, each
								    chapter opens on its own lead (a diagram or a
								    summary card — the stamped tag below says
								    which), and the item rows are the detail.
								    Naming the rhythm once keeps the per-chapter
								    explanations from repeating. */}
								<p
									className={css({
										margin: '0',
										marginBlockStart: '4',
										fontFamily: 'mono',
										fontSize: 'xs',
										letterSpacing: '0.04em',
										color: 'text.muted',
									})}
								>
									読み方 — atlas（全体）→ 各章の lead stamp → detail rows
								</p>
							</GridItem>
						</Grid>
					</Container>
				</WorkshopInk>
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
						description="この一覧は公開リポジトリの設定ファイルと検証記録から生成しています。技術選定の背景・記事執筆の相談・掲載の訂正はお問い合わせページから、実装の一次情報は GitHub リポジトリからどうぞ。"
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

/* ------------------------------------------------------------------ */
/* Relation maps — the section diagrams (Issue #1266 design-fix,      */
/* round-2 review). Each map is an SVG drawn on `lg` and up; below    */
/* that the item rows below carry the same facts without a shrunken  */
/* map. Node names mirror the section's own item names; edges are     */
/* the items' `responsibility` claims drawn as wiring.                */
/* ------------------------------------------------------------------ */

const STACK_MAP_FRAME_CLASS = css({
	display: { base: 'none', lg: 'block' },
	marginBlock: '8',
	padding: '6',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	borderRadius: 'sm',
	backgroundColor: 'workshop.paper',
	backgroundImage: workshopTextures.graph,
	backgroundSize: '120px 120px',
});

const STACK_MAP_INK = 'var(--colors-text-default, #2b2620)';
const STACK_MAP_MUTED = 'var(--colors-text-muted, #6f675c)';
const STACK_MAP_PAPER = 'var(--colors-workshop-paper, #f4edda)';
const STACK_MAP_EDGE = 'var(--colors-border-subtle, #d9cfb8)';

function StackRelationMapFrame({
	testId,
	ariaLabel,
	viewBox,
	markerId,
	footer,
	children,
}: {
	testId: string;
	ariaLabel: string;
	viewBox: string;
	markerId: string;
	/** Optional reading rail drawn inside the same board frame. */
	footer?: ReactNode;
	children: ReactNode;
}) {
	return (
		<div data-testid={testId} className={STACK_MAP_FRAME_CLASS}>
			<svg
				viewBox={viewBox}
				role="img"
				aria-label={ariaLabel}
				className={css({ display: 'block', width: '100%', height: 'auto' })}
			>
				<defs>
					<marker id={markerId} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
						<path d="M0,0 L8,4 L0,8 z" fill={STACK_MAP_MUTED} />
					</marker>
				</defs>
				{children}
			</svg>
			{footer}
		</div>
	);
}

/**
 * Estimated rendered width of a map label — CJK glyphs are ~1em,
 * latin/digits ~0.55em at the map's sizes. Used ONLY to decide
 * whether `textLength` compression is needed: forcing it on a
 * short label would stretch it across the whole node.
 */
function stackMapTextWidth(text: string, fontSize: number): number {
	let width = 0;
	for (const ch of text) {
		width += (ch.codePointAt(0) ?? 0) > 0x2e7f ? fontSize : fontSize * 0.55;
	}
	return width;
}

function stackMapFit(text: string, available: number, fontSize: number) {
	return stackMapTextWidth(text, fontSize) > available
		? { textLength: available, lengthAdjust: 'spacingAndGlyphs' as const }
		: {};
}

function stackMapNode(x: number, y: number, w: number, title: string, sub: string) {
	return (
		<g key={title}>
			<rect
				x={x}
				y={y}
				width={w}
				height={56}
				rx={4}
				fill={STACK_MAP_PAPER}
				stroke={STACK_MAP_EDGE}
				strokeWidth={1.5}
			/>
			{/* `textLength` compresses an over-long label into the
			    node's measure instead of spilling across the wire —
			    `validate:integration` is wider than the 140px node.
			    Short labels keep their natural spacing. */}
			<text
				x={x + 12}
				y={y + 24}
				fontSize={13}
				fontWeight={700}
				fill={STACK_MAP_INK}
				{...stackMapFit(title, w - 24, 13)}
			>
				{title}
			</text>
			<text
				x={x + 12}
				y={y + 42}
				fontSize={10.5}
				fill={STACK_MAP_MUTED}
				{...stackMapFit(sub, w - 24, 10.5)}
			>
				{sub}
			</text>
		</g>
	);
}

function stackMapWire(d: string, label: string, lx: number, ly: number, markerId: string) {
	return (
		<g key={d}>
			<path
				d={d}
				fill="none"
				stroke={STACK_MAP_MUTED}
				strokeWidth={1.25}
				markerEnd={`url(#${markerId})`}
			/>
			{label !== '' ? (
				<text x={lx} y={ly} fontSize={10} fill={STACK_MAP_MUTED} textAnchor="middle">
					{label}
				</text>
			) : null}
		</g>
	);
}

/**
 * The first sentence of an item's 採用理由 — the clause that states
 * the decision before its supporting detail. `null` when the reason
 * is empty (never happens for committed data; the fallback keeps the
 * map honest if it does).
 */
function stackReasonLead(reason: string): string | null {
	const lead = reason.split('。')[0]?.trim();
	return lead === undefined || lead === '' ? null : lead;
}

/**
 * MapEvidenceRail — the reason + evidence ledger a chapter's diagram
 * carries in its footer (Issue #1266 round-4 review). The relation
 * maps show HOW the pieces connect; this ledger maps each tech name
 * to its 採用理由 lead AND its 根拠 links, so "which technology, why
 * it was chosen, and where that is recorded" sits directly under the
 * drawing it annotates instead of repeating inside every item row.
 * Item rows below still carry the full reason and the same links —
 * the rail is the diagram's caption, not a second copy of the list.
 */
function MapEvidenceRail({
	items,
	eyebrow,
}: {
	items: readonly StackItemView[];
	/**
	 * Issue #1266 round-5 — the rail is the chapter's SUMMARY layer
	 * (name → 採用理由 lead → 根拠), and the item rows below are the
	 * DETAIL layer. The stamped eyebrow names which layer the reader
	 * is looking at so the two rhythms never blur into one list.
	 */
	eyebrow?: string;
}) {
	return (
		<Stack gap="3" className={css({ marginBlockStart: '6' })}>
			{eyebrow !== undefined ? <StencilTag>{eyebrow}</StencilTag> : null}
			<Stack as="ol" gap="3" className={listResetClassName}>
				{items.map((item) => {
					const lead = stackReasonLead(item.reason);
					return (
						<li
							key={item.id}
							className={css({
								display: 'grid',
								gridTemplateColumns: {
									base: '1fr',
									sm: 'minmax(0, 10rem) minmax(0, 1fr) auto',
								},
								columnGap: '4',
								alignItems: 'baseline',
							})}
						>
							<span
								className={css({
									fontFamily: 'mono',
									fontSize: 'sm',
									fontWeight: '700',
									color: 'text.default',
								})}
							>
								{item.name}
							</span>
							<span
								className={css({
									fontFamily: 'sans',
									fontSize: 'sm',
									lineHeight: '1.6',
									color: 'text.muted',
									minWidth: '0',
								})}
							>
								{lead ?? item.reason}
							</span>
							{item.evidence.length > 0 ? (
								<Cluster gap="2" className={css({ justifySelf: { sm: 'end' } })}>
									{item.evidence.map((link) => (
										<TextLink
											key={link.href}
											href={link.href}
											target="_blank"
											rel="noopener noreferrer"
											className={css({
												fontFamily: 'mono',
												fontSize: 'xs',
												fontWeight: '600',
												whiteSpace: 'nowrap',
											})}
										>
											<span>{link.label}</span>
											<span aria-hidden="true"> ↗</span>
										</TextLink>
									))}
								</Cluster>
							) : null}
						</li>
					);
				})}
			</Stack>
		</Stack>
	);
}

/**
 * RuntimeRelationMap — the runtime section's one-glance system map
 * (Issue #1266 design-fix). The hero atlas lists every item; this
 * diagram shows how the runtime section's pieces RELATE: one Worker
 * hosts the framework chain and the Hono boundary, TypeScript types
 * it, Vite builds it. Rendered as SVG on `lg` and up — below that
 * the item rows below carry the same facts without a shrunken map.
 * Node names mirror `STACK_SECTIONS[runtime]` item names; edges are
 * the section's own `responsibility` claims drawn as wiring. Round-4
 * review: this is the runtime chapter's SECOND read — the request
 * flow (`RequestFlowMap`) leads, and its footer carries the
 * reason/evidence rail.
 */
function RuntimeRelationMap() {
	return (
		<StackRelationMapFrame
			testId="stack-runtime-map"
			ariaLabel="Runtime system map: one Cloudflare Worker hosts TanStack Start and the Hono boundary; React renders the UI; TypeScript types the source; Vite builds the bundles. D1, R2 and Static Assets are Worker bindings."
			viewBox="0 0 760 330"
			markerId="stack-map-arrow"
		>
			{/* top row — the serving chain */}
			{stackMapNode(30, 30, 190, 'Cloudflare Workers', 'single Worker runtime')}
			{stackMapNode(310, 30, 200, 'TanStack Start', 'routing · SSR · server fns')}
			{stackMapNode(610, 30, 140, 'React', 'UI runtime')}
			{/* bottom row — boundary, language, build */}
			{stackMapNode(30, 200, 190, 'Hono', '/api · webhooks boundary')}
			{stackMapNode(310, 200, 200, 'TypeScript', 'src/** · scripts/**')}
			{stackMapNode(610, 200, 140, 'Vite', 'client · SSR · Worker bundles')}
			{/* edges */}
			{stackMapWire('M220,58 L310,58', 'hosts', 265, 50, 'stack-map-arrow')}
			{stackMapWire('M510,58 L610,58', 'renders', 560, 50, 'stack-map-arrow')}
			{stackMapWire('M125,86 L125,200', 'path dispatch', 135, 150, 'stack-map-arrow')}
			{stackMapWire('M410,200 L410,86', 'types', 420, 150, 'stack-map-arrow')}
			{stackMapWire('M680,256 L680,300 L100,300 L100,86', 'builds', 390, 316, 'stack-map-arrow')}
			{/* bindings caption under the Worker */}
			<text x={30} y={292} fontSize={10} fill={STACK_MAP_MUTED}>
				bindings: D1 · R2 · Static Assets
			</text>
		</StackRelationMapFrame>
	);
}

/**
 * RequestFlowMap — the runtime chapter's request journey (Issue
 * #1266 round-4 review). Where the relation map draws the machine,
 * this draws what TRAVELS it: a client request enters the single
 * Worker, which dispatches to the SSR / Hono / static lanes, and the
 * lanes read the same bindings. Rendered as SVG on `lg` and up —
 * below that the item rows carry the same facts.
 */
function RequestFlowMap({ items }: { items: readonly StackItemView[] }) {
	return (
		<StackRelationMapFrame
			testId="stack-request-flow-map"
			ariaLabel="Request flow: a client request enters the single Cloudflare Worker, which dispatches to TanStack Start SSR, the Hono API boundary, or Static Assets; the lanes read the D1 and R2 bindings. The response travels the same path back."
			viewBox="0 0 940 340"
			markerId="stack-request-arrow"
			footer={<MapEvidenceRail items={items} eyebrow="summary — name → reason → evidence" />}
		>
			{stackMapNode(30, 40, 140, 'Client', 'browser request')}
			{stackMapNode(260, 40, 220, 'Cloudflare Worker', 'one deploy · all traffic')}
			{stackMapNode(560, 15, 190, 'TanStack Start', 'SSR · server fns · React')}
			{stackMapNode(560, 120, 190, 'Hono', '/api · /webhooks · /oauth')}
			{stackMapNode(560, 225, 190, 'Static Assets', 'bundles · public files')}
			{stackMapNode(60, 220, 170, 'D1', 'projects · reactions · keys')}
			{stackMapNode(60, 284, 170, 'R2', 'media bytes · covers')}
			{stackMapWire('M170,68 L260,68', 'HTTPS', 215, 60, 'stack-request-arrow')}
			{stackMapWire('M480,55 C520,48 520,45 560,45', 'SSR + fns', 520, 38, 'stack-request-arrow')}
			{stackMapWire('M480,62 C525,95 525,135 560,140', 'dispatch', 528, 105, 'stack-request-arrow')}
			{stackMapWire('M480,72 C540,150 545,215 560,250', 'serve', 545, 180, 'stack-request-arrow')}
			{stackMapWire('M340,96 C340,150 145,150 145,220', 'env.DB', 210, 145, 'stack-request-arrow')}
			{stackMapWire(
				'M370,96 C370,200 145,200 145,284',
				'env.MEDIA',
				235,
				205,
				'stack-request-arrow',
			)}
			<text x={470} y={322} fontSize={10.5} fill={STACK_MAP_MUTED} textAnchor="middle">
				レスポンスは同じ経路を逆流する — HTML / JSON / asset bytes
			</text>
		</StackRelationMapFrame>
	);
}

/**
 * DataFlowMap — the storage chapter's data journey (Issue #1266
 * round-4 review): the three stores on top, the Worker's bindings in
 * the middle, and the surfaces they feed below. Rendered as SVG on
 * `lg` and up; the item rows carry the same facts below that.
 */
function DataFlowMap({ items }: { items: readonly StackItemView[] }) {
	return (
		<StackRelationMapFrame
			testId="stack-data-flow-map"
			ariaLabel="Data flow: D1 structured data, R2 media bytes and Static Assets bundles enter the Worker through env bindings and leave as SSR HTML, API JSON and media bytes."
			viewBox="0 0 940 340"
			markerId="stack-data-arrow"
			footer={<MapEvidenceRail items={items} eyebrow="summary — name → reason → evidence" />}
		>
			{stackMapNode(60, 30, 190, 'D1', 'structured data')}
			{stackMapNode(375, 30, 190, 'R2', 'media bytes')}
			{stackMapNode(690, 30, 190, 'Static Assets', 'bundles · public files')}
			{stackMapNode(310, 160, 320, 'Worker bindings', 'env.DB · env.MEDIA · ASSETS')}
			{stackMapNode(60, 270, 190, 'SSR HTML', 'pages · portfolio')}
			{stackMapNode(375, 270, 190, 'API JSON', '/api/v1 responses')}
			{stackMapNode(690, 270, 190, 'Media bytes', '/media/<key>')}
			{stackMapWire('M155,86 L155,140 L400,140 L400,160', 'read', 250, 132, 'stack-data-arrow')}
			{stackMapWire('M470,86 L470,140 L470,160', 'read', 478, 132, 'stack-data-arrow')}
			{stackMapWire('M785,86 L785,140 L540,140 L540,160', 'read', 660, 132, 'stack-data-arrow')}
			{stackMapWire('M380,216 L155,216 L155,270', 'serve', 250, 244, 'stack-data-arrow')}
			{stackMapWire('M470,216 L470,270', 'serve', 478, 244, 'stack-data-arrow')}
			{stackMapWire('M560,216 L785,216 L785,270', 'serve', 660, 244, 'stack-data-arrow')}
		</StackRelationMapFrame>
	);
}

/**
 * DeliveryFlowMap — the delivery section's process diagram
 * (Issue #1266 round-2 review): a change travels 変更 → 検証 →
 * 本番 as an ordered flow, so the gates read as a PIPELINE the
 * change passes through, not six more rows of the same list.
 * Node names mirror `STACK_SECTIONS[delivery]` item names; the
 * trailing caption carries the two facts the linear flow cannot
 * draw — Actions is verification-only and Infisical owns the
 * secret SoT.
 */
function DeliveryFlowMap() {
	return (
		<StackRelationMapFrame
			testId="stack-delivery-map"
			ariaLabel="Delivery flow: a change passes validate:fast on every change, then validate:integration and validate:release on the release path, owner approval for merge tag and release, and Cloudflare Workers Builds deploys to production on push to main. GitHub Actions is verification-only; Infisical is the secret source of truth."
			viewBox="0 0 940 210"
			markerId="stack-delivery-arrow"
		>
			{stackMapNode(25, 50, 140, '変更', 'ticket PR · push')}
			{stackMapNode(175, 50, 140, 'validate:fast', '全変更 · offline gate')}
			{stackMapNode(325, 50, 140, 'validate:integration', 'release candidate')}
			{stackMapNode(475, 50, 140, 'validate:release', 'merge 前最終 + typegen')}
			{stackMapNode(625, 50, 140, 'owner 承認', 'merge · tag · Release')}
			{stackMapNode(775, 50, 140, 'Workers Builds', 'main push → deploy')}
			{stackMapWire('M165,78 L175,78', '', 170, 70, 'stack-delivery-arrow')}
			{stackMapWire('M315,78 L325,78', '', 320, 70, 'stack-delivery-arrow')}
			{stackMapWire('M465,78 L475,78', '', 470, 70, 'stack-delivery-arrow')}
			{stackMapWire('M615,78 L625,78', '', 620, 70, 'stack-delivery-arrow')}
			{stackMapWire('M765,78 L775,78', '', 770, 70, 'stack-delivery-arrow')}
			<text x={470} y={160} fontSize={10.5} fill={STACK_MAP_MUTED} textAnchor="middle">
				本番 deploy は Workers Builds のみ — GitHub Actions は検証専用 / secrets の SoT は Infisical
			</text>
		</StackRelationMapFrame>
	);
}

/**
 * DeliveryLedger — the delivery chapter's first-read element (Issue
 * #1266 round-3 review). Where the runtime chapter opens on a
 * relation diagram, delivery opens on the PROCESS ORDER itself: a
 * numbered reading of each gate in the order a change meets it,
 * carrying the step's 判断 (採用理由 lead, from the committed item
 * data) and its 担当 (the owner the section description already
 * names — CI for the gates, the owner for approval, Workers Builds
 * for the deploy, Infisical for secrets). The flow diagram below
 * stays as the second read; this ledger is the one that answers
 * "what happens, in what order, and who decides" without decoding
 * wires.
 */
const DELIVERY_LEDGER_OWNERS: Readonly<Record<string, string>> = {
	'gate-fast': 'CI — 全変更',
	'gate-integration': 'CI — release candidate',
	'gate-release': 'CI — merge 前',
	'workers-builds': 'Cloudflare — main push',
	'github-actions-delivery': 'CI — 検証専用',
	infisical: 'Infisical — secret SoT',
};

function DeliveryLedger({ items }: { items: readonly StackItemView[] }) {
	return (
		<ol
			data-testid="stack-delivery-ledger"
			className={css({
				margin: '0',
				marginBlockStart: '8',
				padding: '0',
				listStyle: 'none',
				borderBlockStartWidth: '1px',
				borderBlockStartStyle: 'solid',
				borderBlockStartColor: 'border.subtle',
			})}
		>
			{items.map((item, index) => {
				const lead = stackReasonLead(item.reason);
				return (
					<li
						key={item.id}
						className={css({
							display: 'grid',
							gridTemplateColumns: {
								base: '1fr',
								lg: '3rem minmax(0, 10rem) minmax(0, 1fr) minmax(0, 11rem)',
							},
							columnGap: { base: '2', lg: '6' },
							rowGap: '1',
							alignItems: 'baseline',
							paddingBlock: '3',
							borderBlockEndWidth: '1px',
							borderBlockEndStyle: 'solid',
							borderBlockEndColor: 'border.subtle',
							minWidth: '0',
						})}
					>
						<span
							className={css({
								fontFamily: 'mono',
								fontSize: 'xs',
								fontVariantNumeric: 'tabular-nums',
								color: 'text.muted',
							})}
						>
							{String(index + 1).padStart(2, '0')}
						</span>
						<span
							className={css({
								fontFamily: 'mono',
								fontSize: 'sm',
								fontWeight: '700',
								color: 'text.default',
								minWidth: '0',
							})}
						>
							{item.name}
						</span>
						<span
							className={css({
								fontFamily: 'sans',
								fontSize: 'sm',
								lineHeight: '1.6',
								color: 'text.muted',
								minWidth: '0',
							})}
						>
							{lead ?? item.reason}
						</span>
						<div
							className={css({
								display: 'flex',
								flexDirection: 'column',
								gap: '1',
								alignItems: { lg: 'flex-end' },
								minWidth: '0',
							})}
						>
							<span
								className={css({
									fontFamily: 'mono',
									fontSize: 'xs',
									letterSpacing: '0.04em',
									color: 'text.muted',
								})}
							>
								{DELIVERY_LEDGER_OWNERS[item.id] ?? '—'}
							</span>
							{/* Issue #1266 round-4 review — the 根拠 links sit
							    in the same ledger row as the gate's 判断 and
							    担当, so "why" and "where recorded" are read
							    together next to the process diagram. */}
							{item.evidence.length > 0 ? (
								<Cluster
									gap="2"
									className={css({ flexWrap: 'wrap', justifyContent: { lg: 'flex-end' } })}
								>
									{item.evidence.map((link) => (
										<TextLink
											key={link.href}
											href={link.href}
											target="_blank"
											rel="noopener noreferrer"
											className={css({
												fontFamily: 'mono',
												fontSize: 'xs',
												fontWeight: '600',
												whiteSpace: 'nowrap',
											})}
										>
											<span>{link.label}</span>
											<span aria-hidden="true"> ↗</span>
										</TextLink>
									))}
								</Cluster>
							) : null}
						</div>
					</li>
				);
			})}
		</ol>
	);
}

/**
 * ComponentRelationMap — the component-integration section's
 * one-sheet relation map (Issue #1266 round-2 review): the four
 * stages of the CurrentProjects example — データ契約 → 表示 →
 * プレビュー / ルート — drawn as one wiring diagram instead of
 * four more rows. The two bottom nodes BOTH mount the same
 * component, which is the section's actual claim. Round-4 review:
 * the footer rail maps each stage name to its 採用理由 lead and
 * 根拠 links, so the judgment sits next to the wiring it explains.
 */
function ComponentRelationMap({ items }: { items: readonly StackItemView[] }) {
	return (
		<StackRelationMapFrame
			testId="stack-component-map"
			ariaLabel="Component integration map: the data contract in home/current/types.ts feeds the CurrentProjects display component, which the Storybook preview and the thin route adapter both mount — one implementation, no duplicated preview."
			viewBox="0 0 760 300"
			markerId="stack-component-arrow"
			footer={<MapEvidenceRail items={items} eyebrow="summary — name → reason → evidence" />}
		>
			{stackMapNode(60, 40, 200, 'types.ts', 'CurrentProjectRecord')}
			{stackMapNode(360, 40, 220, 'CurrentProjects.tsx', '表示 component')}
			{stackMapNode(60, 190, 240, 'CurrentProjects.stories', 'Storybook preview')}
			{stackMapNode(380, 190, 240, 'routes/index.tsx', 'thin route adapter')}
			{stackMapWire('M260,68 L360,68', '同一 contract', 310, 60, 'stack-component-arrow')}
			{stackMapWire('M470,96 C470,150 180,150 180,190', 'mount', 325, 150, 'stack-component-arrow')}
			{stackMapWire('M560,96 C560,150 500,150 500,190', 'mount', 545, 150, 'stack-component-arrow')}
			<text x={380} y={278} fontSize={10.5} fill={STACK_MAP_MUTED} textAnchor="middle">
				preview と route は同じ component を mount する — 表示実装の複製は存在しない
			</text>
		</StackRelationMapFrame>
	);
}

/**
 * Issue #1266 round-6 — each chapter's protagonist named once, as a
 * stamped tag right under the heading. 「何を見ればよいか」 used to
 * be re-derived by comparing the TOC atlas, the per-chapter summary
 * and the detail rows on every scroll; the tag states the lead
 * element up front (request flow / data flow / before-after /
 * process map / relation map / specimen rail), and the reason +
 * evidence for each item sits beside that lead — the delivery
 * ledger carries it inline under the process map, the relation
 * maps carry it in their `MapEvidenceRail` footer, the comparison
 * chapters carry it beside the hoisted pair, and the set chapters
 * read it once in the detail rows instead of a repeated summary
 * card (round-7 review).
 */
const STACK_CHAPTER_LEAD: Readonly<Record<string, string>> = {
	runtime: 'lead — request flow',
	data: 'lead — data flow',
	styling: 'lead — specimen rail',
	quality: 'lead — specimen rail',
	biome: 'lead — before / after',
	delivery: 'lead — process map',
	'component-integration': 'lead — relation map',
	exploration: 'lead — before / after',
};

/**
 * Issue #1266 round-7 review — the chapters whose items are a SET
 * (not a flow, not a comparison) no longer open on a summary card
 * that re-reads every item's name → reason → evidence before the
 * detail rows say it again. They open on `ChapterSpecimenRail`: one
 * stamped tag per item, an INDEX of what hangs on the wall. The
 * 採用理由 and 根拠 links are read ONCE, in the rows below.
 */
const SPECIMEN_RAIL_SECTIONS: ReadonlySet<string> = new Set(['styling', 'quality']);

/**
 * Issue #1266 round-7 review — the chapters whose protagonist is a
 * before/after COMPARISON hoist that pair out of the item row and
 * onto its own paper sheet (`SamplePairLead`), so the comparison is
 * the chapter's first read instead of the first row of a ledger.
 * The row keeps the item's name / responsibility / 採用理由 as the
 * record beside it; its evidence links move up next to the pair.
 */
const COMPARISON_LEAD_SECTIONS: ReadonlySet<string> = new Set(['biome', 'exploration']);

function StackSectionBlock({
	section,
	index,
}: {
	section: StackSectionView;
	index: number;
}) {
	// Issue #1266 round-4 review — the Biome chapter's protagonist is
	// the before/after comparison, so the item that CARRIES the pair
	// renders first; the committed settings table follows it. This is
	// a presentation order only — `stack.ts` data order is untouched.
	const orderedItems =
		section.id === 'biome'
			? [...section.items].sort(
					(a, b) => Number(b.samples?.length === 2) - Number(a.samples?.length === 2),
				)
			: section.items;
	const hoistComparison = COMPARISON_LEAD_SECTIONS.has(section.id);
	const comparisonItem = hoistComparison
		? orderedItems.find((item) => item.samples?.length === 2)
		: undefined;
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
			<SectionHeading
				id={`stack-section-${section.id}`}
				eyebrow={`${String(index).padStart(2, '0')} — ${section.titleEn}`}
				title={section.title}
				description={section.description}
				variant="default"
			/>
			{STACK_CHAPTER_LEAD[section.id] !== undefined ? (
				<div className={css({ margin: '0', marginBlock: '4' })}>
					<StencilTag>{STACK_CHAPTER_LEAD[section.id]}</StencilTag>
				</div>
			) : null}
			{/* Issue #1266 round-7 review — each chapter now OPENS on
			    the ONE thing its reader must understand first, not on
			    the uniform item list:
			    - runtime leads with the REQUEST FLOW (what travels the
			      machine) and keeps the system map as the second read;
			    - data leads with the DATA FLOW (store → binding →
			      surface);
			    - delivery leads with the PROCESS MAP (the 工程図 the
			      change travels) and keeps the order/reason/owner
			      ledger directly beneath it as the diagram's reading
			      rail;
			    - biome and exploration hoist their before/after pair
			      onto `SamplePairLead` — the comparison IS the
			      chapter's first read, with its 根拠 links beside it;
			    - component-integration keeps its wiring map, with
			      the reason/evidence rail in its footer;
			    - the chapters whose items are a SET rather than a
			      flow (styling, quality tooling) open on
			      `ChapterSpecimenRail` — stamped name tags indexing
			      what hangs on the wall — so name → 採用理由 → 根拠
			      is read ONCE in the detail rows below instead of
			      being re-derived from a summary card and then every
			      row (the round-7 repetition finding). */}
			{section.id === 'runtime' ? (
				<>
					<RequestFlowMap items={section.items} />
					<RuntimeRelationMap />
				</>
			) : null}
			{section.id === 'data' ? <DataFlowMap items={section.items} /> : null}
			{SPECIMEN_RAIL_SECTIONS.has(section.id) ? (
				<ChapterSpecimenRail items={section.items} />
			) : null}
			{comparisonItem !== undefined ? <SamplePairLead item={comparisonItem} /> : null}
			{section.id === 'delivery' ? <DeliveryFlowMap /> : null}
			{section.id === 'delivery' ? <DeliveryLedger items={section.items} /> : null}
			{section.id === 'component-integration' ? (
				<ComponentRelationMap items={section.items} />
			) : null}
			{/* Issue #1266 (Proposal L) — each section's items rack on
			    the pegboard: the tool wall the atlas points at, one
			    panel per section so the alternating page tones keep
			    their rhythm while the wall stays continuous. */}
			<PegboardPanel className={css({ marginBlockStart: '10' })}>
				<Stack
					as="ul"
					gap="0"
					data-testid={`stack-items-${section.id}`}
					className={listResetClassName}
				>
					{orderedItems.map((item, itemIndex) => {
						const isComparison = item.samples?.length === 2;
						const hoisted = isComparison === true && hoistComparison;
						return (
							<StackItemRow
								key={item.id}
								item={item}
								number={itemIndex + 1}
								pairFirst={isComparison === true && !hoistComparison}
								suppressPair={hoisted}
								hideEvidence={hoisted}
							/>
						);
					})}
				</Stack>
			</PegboardPanel>
		</PageSection>
	);
}

/**
 * ChapterSpecimenRail — the set-chapters' first read (Issue #1266
 * round-7 review). Where a flow chapter leads on a diagram and a
 * comparison chapter leads on its pair, a chapter whose items are a
 * SET leads on the specimen tags: one stamped tag per item name
 * (plus the resolved version when there is one), an index of what
 * hangs on the wall. It deliberately carries NO 採用理由 and NO
 * 根拠 links — those are read once, in the detail rows below, so
 * the summary layer can never become a second copy of the list.
 */
function ChapterSpecimenRail({ items }: { items: readonly StackItemView[] }) {
	return (
		<Cluster
			as="ul"
			gap="2"
			className={css({
				margin: '0',
				marginBlock: '6',
				padding: '0',
				listStyle: 'none',
			})}
		>
			{items.map((item) => (
				<li key={item.id}>
					<StencilTag>
						{item.name}
						{item.version.state === 'resolved' && item.version.label !== null
							? ` · ${item.version.label}`
							: ''}
					</StencilTag>
				</li>
			))}
		</Cluster>
	);
}

/**
 * SamplePairBlocks — the before/after comparison itself: the
 * 「before ⇄ after」 caption plus the two labelled code blocks.
 * Shared by `StackItemRow` (inline position) and `SamplePairLead`
 * (chapter-lead position) so the hoisted pair is byte-identical to
 * the row pair it replaces — same `stack-samples-<id>` testid.
 */
function SamplePairBlocks({ item, className }: { item: StackItemView; className?: string }) {
	const samples = item.samples;
	if (samples === undefined || samples.length !== 2) return null;
	return (
		<Stack
			gap="2"
			data-testid={`stack-samples-${item.id}`}
			className={cx(css({ minWidth: '0' }), className)}
		>
			<p
				className={css({
					margin: '0',
					fontFamily: 'mono',
					fontSize: 'xs',
					letterSpacing: '0.06em',
					textTransform: 'uppercase',
					color: 'text.muted',
				})}
			>
				before ⇄ after — 同じ入力を並べて比較
			</p>
			<Grid
				template="12"
				gap="4"
				columnGap={{ base: '4', lg: '6' }}
				className={css({ minWidth: '0' })}
			>
				{samples.map((sample) => (
					<GridItem
						key={sample.label}
						span={{ base: 12, lg: 6 }}
						className={css({ minWidth: '0' })}
					>
						<Stack gap="2" className={css({ minWidth: '0' })}>
							<CodeBlock label={sample.label} code={sample.code} language={sample.language} wrap />
							{sample.note !== undefined ? (
								<p className={css(noteSansXsBody)}>{sample.note}</p>
							) : null}
						</Stack>
					</GridItem>
				))}
			</Grid>
		</Stack>
	);
}

/**
 * SamplePairLead — the comparison chapter's protagonist (Issue #1266
 * round-7 review): the before/after pair clipped to its own paper
 * sheet ABOVE the item wall, named by the item's own title, with the
 * item's 根拠 links beside the comparison they evidence. The detail
 * row below keeps the record (name / responsibility / 採用理由)
 * without re-drawing the pair.
 */
function SamplePairLead({ item }: { item: StackItemView }) {
	return (
		<div className={css({ marginBlock: '8' })}>
			<PinnedArtifact fastener="clip" tone="paper" tilt={-0.8}>
				<Stack gap="4" className={css({ minWidth: '0' })}>
					<span
						className={css({
							fontFamily: 'sans',
							fontSize: 'lg',
							fontWeight: '700',
							color: 'text.default',
						})}
					>
						{item.name}
					</span>
					<SamplePairBlocks item={item} />
					{item.evidence.length > 0 ? <ItemEvidenceLinks item={item} /> : null}
				</Stack>
			</PinnedArtifact>
		</div>
	);
}

/**
 * ItemEvidenceLinks — the item's 根拠 source links, shared by the
 * detail row and the hoisted comparison lead so both placements
 * render the identical affordance.
 */
function ItemEvidenceLinks({ item }: { item: StackItemView }) {
	return (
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
	);
}

function StackItemRow({
	item,
	number,
	pairFirst = false,
	suppressPair = false,
	hideEvidence = false,
}: {
	item: StackItemView;
	/**
	 * Issue #1266 round-5 — the DETAIL layer's ledger number. The
	 * specimen rail / summary layer above is an unnumbered index;
	 * the item rows are the record, so each one carries its
	 * position in the chapter.
	 */
	number: number;
	/**
	 * Issue #1266 round-4 review — a two-sample item is a
	 * before/after comparison, and the comparison is the chapter's
	 * protagonist, so `pairFirst` promotes the pair to the row's
	 * FIRST grid child: it spans both columns on top and the name /
	 * reason / evidence columns read underneath it.
	 */
	pairFirst?: boolean;
	/**
	 * Issue #1266 round-7 — when the chapter hoists the pair onto
	 * `SamplePairLead`, the row must not draw it a second time
	 * (`suppressPair`) and its 根拠 links already sit beside the
	 * comparison (`hideEvidence`).
	 */
	suppressPair?: boolean;
	hideEvidence?: boolean;
}) {
	// Issue #1266 round-4 review — a two-sample item is a before/after
	// comparison, and the comparison is the chapter's protagonist, so
	// `pairFirst` promotes the pair to the row's FIRST grid child: it
	// spans both columns on top and the name / reason / evidence
	// columns read underneath it. The same `stack-samples-<id>`
	// testid and markup are used in either position. Round-7: a
	// hoisted pair renders on `SamplePairLead` instead.
	const samplePair =
		!suppressPair && item.samples !== undefined && item.samples.length === 2 ? (
			<SamplePairBlocks
				item={item}
				className={css({
					gridColumn: '1 / -1',
					marginBlockStart: pairFirst ? '0' : '6',
				})}
			/>
		) : null;
	return (
		<Split as="li" rowGap="4" separated data-testid={`stack-item-${item.id}`}>
			{pairFirst ? samplePair : null}
			<div
				className={css({
					display: 'flex',
					flexDirection: 'column',
					gap: '2',
					alignItems: 'flex-start',
					minWidth: '0',
				})}
			>
				<span
					aria-hidden="true"
					className={css({
						fontFamily: 'mono',
						fontSize: 'xs',
						fontVariantNumeric: 'tabular-nums',
						letterSpacing: '0.04em',
						color: 'text.muted',
					})}
				>
					{String(number).padStart(2, '0')}
				</span>
				<h3
					className={css({
						margin: '0',
						fontFamily: 'sans',
						fontSize: 'lg',
						fontWeight: '700',
						color: 'text.default',
					})}
				>
					{item.name}
				</h3>
				<Cluster gap="2" align="center">
					<VersionBadge version={item.version} />
					{item.versionNote !== undefined ? (
						// Issue #1266 design-fix — a resolved label that is a
						// bare date (the Workers compatibility date) gets its
						// meaning printed beside the badge instead of
						// reading as an unexplained version.
						<span
							className={css({
								fontFamily: 'mono',
								fontSize: 'xs',
								letterSpacing: '0.04em',
								color: 'text.muted',
							})}
							data-testid={`stack-version-note-${item.id}`}
						>
							{item.versionNote}
						</span>
					) : null}
				</Cluster>
			</div>
			<Stack gap="3" className={css({ minWidth: '0' })}>
				<p
					className={css({
						margin: '0',
						fontFamily: 'sans',
						fontSize: 'md',
						lineHeight: '1.7',
						color: 'text.default',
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
				{item.samples !== undefined && item.samples.length > 0 && item.samples.length !== 2 ? (
					<Stack
						data-testid={`stack-samples-${item.id}`}
						gap="4"
						className={css({ minWidth: '0' })}
					>
						{item.samples.map((sample) => (
							<Stack key={sample.label} gap="2" className={css({ minWidth: '0' })}>
								<CodeBlock
									label={sample.label}
									code={sample.code}
									language={sample.language}
									wrap
								/>
								{sample.note !== undefined ? (
									<p className={css(noteSansXsBody)}>{sample.note}</p>
								) : null}
							</Stack>
						))}
					</Stack>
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
				{!hideEvidence && item.evidence.length > 0 ? <ItemEvidenceLinks item={item} /> : null}
			</Stack>
			{/* Issue #1266 round-3 review — a two-sample item is a
			    before/after pair (the Biome format sample, the deferred
			    compression proposal). It used to live inside the detail
			    column, where each half got ~a third of the page — too
			    narrow to compare code. As a grid child spanning BOTH
			    columns (`1 / -1`) it gets the full measure while the
			    name / reason / evidence columns keep their split.
			    Round-4 review: `pairFirst` rows render the same pair
			    ABOVE those columns instead, so the comparison leads. */}
			{pairFirst ? null : samplePair}
		</Split>
	);
}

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

import { css, cx } from '../../../styled-system/css';
import { CodeBlock, DataTable, type TableRow } from '../../editorial/blocks/table.tsx';
import { FieldSection, SpecimenSheet, Tape } from '../../editorial/field-notes';
import { SectionSpy } from '../../editorial/menu';
import { PageSection } from '../../editorial/primitives/blocks/PageSection.tsx';
import { SectionHeading } from '../../editorial/primitives/blocks/SectionHeading.tsx';
import { SkipLink } from '../../editorial/primitives/blocks/SkipLink.tsx';
import { Badge } from '../../editorial/primitives/controls/Badge.tsx';
import { Button } from '../../editorial/primitives/controls/Button.tsx';
import { Disclosure } from '../../editorial/primitives/controls/Disclosure.tsx';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Container } from '../../editorial/primitives/layout/Container.tsx';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { Grid, GridItem, Split } from '../../editorial/primitives/layout/Grid.tsx';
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
			{/* Issue #1266 round-6 — the chapter nav labels are the
			    SHORT forms: the full `titleEn` strings ("Quality gates &
			    delivery", "Component integration example") overflowed
			    the strip's measure and the last entry clipped mid-word
			    at the right edge. The anchors and section ids are
			    unchanged — only the printed row label shortens. */}
			<SectionSpy
				items={data.sections.map((section) => ({
					...section,
					spyLabel: SPY_LABELS[section.id] ?? section.titleEn,
				}))}
				idKey="id"
				labelKey="spyLabel"
				idPrefix="stack-section-"
				ariaLabel="Section index"
			/>
			{/* Issue #1340 — the entry is the stack's own MAP, not the
			    shared PageHero text block: a narrow title rail beside
			    `StackAtlas`, the whole section/item inventory rendered
			    data-led. The wave-2 right-column `StackIndex` is gone —
			    the atlas IS the index, promoted to the protagonist. */}
			<PageSection rhythm="hero" hero="statement" labelledBy="stack-hero-title">
				<Container>
					{/* Issue #1266 wave 4 — the kit manifest is a mounted
					    sheet on the notebook: tape on the corner, the atlas
					    itself inside a `SpecimenSheet` with its own
					    FIG.00 plate stamp and measurement ruler. */}
					<div className={css({ position: 'relative' })}>
						<Tape position="top-right" rotate={5} width="72px" />
						<Grid template="12" gap="6" columnGap={{ base: '4', lg: '6' }}>
							<GridItem span={{ base: 12, lg: 4 }} className={css({ minWidth: '0' })}>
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
									FIELD LOG — CH.00 · /stack · kit list
								</p>
								<h1
									id="stack-hero-title"
									className={css(pageTitleFlush, {
										marginBlockStart: '4',
										// Round-3 follow-up (Issue #1266): `keep-all`
										// alone did NOT stop 「開発スタ／ック」 — it
										// makes the CJK run unbreakable, and at
										// `4xl` (64px) that run measures ~374px,
										// wider than the 4-track rail (~304px), so
										// the inherited `overflow-wrap:
										// break-word` force-split it anyway. The
										// real fix is the measure: `3xl` (40px)
										// puts the run at ~240px inside the rail,
										// and the nowrap span (same pattern as
										// proposal J) keeps the JA half atomic so
										// the EN half drops to its own line.
										fontSize: '3xl',
										wordBreak: 'keep-all',
									})}
								>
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
							</GridItem>
							<GridItem span={{ base: 12, lg: 8 }} className={css({ minWidth: '0' })}>
								<SpecimenSheet
									eyebrow="FIELD KIT — MANIFEST"
									meta={`${data.sections.length} sections · ${data.sections.reduce((count, section) => count + section.items.length, 0)} items`}
									fig="FIG.00"
									scale
								>
									<StackAtlas sections={data.sections} />
								</SpecimenSheet>
							</GridItem>
						</Grid>
					</div>
				</Container>
			</PageSection>
			<main id="main">
				{/* Round-6 review (Issue #1266): the index is followed by
				    the page's actual protagonist — the WHOLE system drawn
				    once: the request enters the Worker, splits between
				    Hono and TanStack Start, and lands on the bindings.
				    The per-chapter dispatch/binding diagrams it replaces
				    used to make every chapter open with the same small
				    figure; the map now owns that relation once, at the
				    top, and the chapters keep only the instruments their
				    own content is (timeline / before-after / chain). */}
				<PageSection labelledBy="stack-map-heading" separator name="map">
					<SectionHeading
						id="stack-map-heading"
						eyebrow="SYS.00 — Whole system"
						title="全体図"
						titleEn="System map"
						description="リクエストが Worker に入り、Hono と TanStack Start に分岐し、各ストレージにつながるまでの全体です。章ごとの項目はこの図の各部を詳しく記録しています。"
					/>
					<SpecimenSheet
						eyebrow="FIELD PLATE — SYSTEM MAP"
						meta="request → worker → storage"
						fig="FIG.01"
						scale
					>
						<SystemMap />
					</SpecimenSheet>
				</PageSection>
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
						description="この一覧は公開リポジトリの設定ファイルと検証記録から生成しています。技術選定の背景・記事執筆の相談・掲載の訂正はお問い合わせページの連絡先から、実装の一次情報は GitHub リポジトリからどうぞ。"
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

/**
 * Chapter-specific row compositions (design-fix round, Issue #1266).
 * The uniform label-left/description-right `Split` repeated identically
 * across all eight chapters; each chapter now gets the composition its
 * content actually is:
 *
 *   - `data`        — the Worker→D1/R2/Static-Assets binding map leads
 *                     the chapter (the relation IS the content), then
 *                     the item rows keep the split layout;
 *   - `runtime`,
 *     `styling`,
 *     `quality`,
 *     `exploration` — ledger rows on alternating items: the name,
 *                     kit number and version badge share one line and
 *                     the prose runs full-width below, so the eye
 *                     does not meet the same two-column wall eight
 *                     times (DOM order stays name-first — the
 *                     variation is layout, not reading order);
 *   - `biome`       — split rows whose code samples break out to the
 *                     full measure (the before/after comparison needs
 *                     the width, not the half column);
 *   - `delivery`,
 *     `component-integration` — sequential pipelines (gate order /
 *                     contract→component→preview→route), rendered as
 *                     a numbered rail with a connecting survey line.
 */
/**
 * The sticky nav's row labels (round-6 review, Issue #1266). The
 * strip prints ONE short word per chapter — the full `titleEn`
 * ("Quality gates & delivery") is what pushed `06 Quality ga…`
 * past the strip's right edge in the round-6 capture. Keys are the
 * committed section ids; an unmapped section falls back to its
 * `titleEn`.
 */
const SPY_LABELS: Readonly<Record<string, string>> = {
	runtime: 'Runtime',
	data: 'Data',
	styling: 'Styling',
	quality: 'Quality',
	biome: 'Biome',
	delivery: 'Delivery',
	'component-integration': 'Integration',
	exploration: 'Exploration',
};

const PIPELINE_SECTIONS: ReadonlySet<string> = new Set(['delivery', 'component-integration']);
const MIRROR_SECTIONS: ReadonlySet<string> = new Set([
	'runtime',
	'styling',
	'quality',
	'exploration',
]);

/**
 * ChapterRelation — the ONE key relation each LINEAR chapter leads
 * with (round-3 review, Issue #1266; narrowed round-5). The `data`
 * chapter mounts the Worker binding map; runtime / quality / biome
 * mount their own protagonists (dispatch diagram / gate timeline /
 * before-after plate); the chapters left here get a chain of the
 * nodes whose relationship the items only make sense inside of —
 * the token cascade, the delivery path, the integration order, the
 * rejected proposal.
 *
 * The steps are committed editorial copy keyed by section id: they
 * name the same sources the item evidence links point at, so the
 * diagram cannot drift into a claim the data does not carry.
 */
interface RelationStep {
	/** The node's name — a file, a command or a boundary. */
	readonly label: string;
	/** Optional mono note under the label. */
	readonly note?: string;
}

// Round-6 review (Issue #1266): runtime / data / quality / biome
// no longer appear here — the whole-system dispatch and the
// bindings are drawn once as the page protagonist (`SystemMap`),
// while quality keeps its gate timeline and biome its before/after
// plate, because a chain of boxed nodes was the wrong instrument
// for a dispatch, a sequence and a comparison respectively.
// Round-12 review (Issue #1266) added delivery to that set: the
// chapter's 工程図 is a two-lane gate→deploy process
// (`DeliveryFlow`), not another boxed-node chain. What remains is
// the set whose relation genuinely IS a linear chain.
const CHAPTER_RELATIONS: Readonly<
	Record<string, { readonly eyebrow: string; readonly steps: readonly RelationStep[] }>
> = {
	styling: {
		eyebrow: 'TOKEN CASCADE — PANDA BUILD',
		steps: [
			{ label: 'tokens.ts', note: 'editorial が所有する値' },
			{ label: 'semantic-tokens.ts', note: '意味づけの層' },
			{ label: 'editorial primitives', note: 'Container / Badge 等' },
			{ label: 'routes/**', note: '公開 surface が消費' },
		],
	},
	// delivery moved out round-12 — its process diagram is
	// `DeliveryFlow`, mounted in `StackSectionBlock`.
	'component-integration': {
		eyebrow: 'INTEGRATION ORDER — CURRENT PROJECTS',
		steps: [
			{ label: 'types.ts', note: 'データ契約' },
			{ label: 'CurrentProjects.tsx', note: '表示 component' },
			{ label: 'stories', note: 'Storybook preview' },
			{ label: 'routes/index.tsx', note: 'thin adapter' },
		],
	},
	exploration: {
		eyebrow: 'DECISION RECORD — REJECTED PROPOSAL',
		steps: [
			{ label: '1行圧縮案', note: '未採用の proposal' },
			{ label: 'biome format --write', note: '幅超過で再展開' },
			{ label: '保留 — 別 Issue', note: 'format policy は不変' },
		],
	},
};

function StackSectionBlock({
	section,
	index,
}: {
	section: StackSectionView;
	index: number;
}) {
	const kit = `KIT.${String(index).padStart(2, '0')}`;
	const pipeline = PIPELINE_SECTIONS.has(section.id);
	// Round-6 review (Issue #1266) moved the dispatch and the
	// bindings OUT of the runtime / data chapters into the
	// page-level `SystemMap` plate; round-12 review (Issue #1266)
	// brought chapter-zoomed versions BACK — the map shows the
	// whole once, and each chapter now opens with the slice of the
	// relation its own items explain (dispatch split / Worker↔
	// bindings / gate timeline / before-after / gate→deploy
	// process). The chapters that keep `ChapterRelation` are the
	// ones whose relation genuinely is a linear chain (token
	// cascade / integration / decision record).
	const biomeSampleItem =
		section.id === 'biome'
			? section.items.find((item) => item.samples !== undefined && item.samples.length > 0)
			: undefined;
	// Round-13 review (Issue #1266): the biome.json settings table
	// leaves its own ledger row and mounts inside the chapter's
	// protagonist plate as the diff's annotation — the config values
	// read AS the explanation of the before/after, not as a separate
	// exhibit three rows down.
	const biomeConfigItem =
		section.id === 'biome' ? section.items.find((item) => item.id === 'biome-config') : undefined;
	const relation = CHAPTER_RELATIONS[section.id];
	// Round-12 review (Issue #1266): the runtime and data chapters
	// mount their own chapter-zoomed plates again (`DispatchPlate`
	// / `BindingMapPlate`) — the page-level `SystemMap` owns the
	// WHOLE once, and each chapter's plate owns the slice its items
	// explain, so the relation is graspable before the ledger.
	const showRelation = relation !== undefined;
	return (
		<FieldSection
			labelledBy={`stack-section-${section.id}`}
			separator
			testId={`stack-section-${section.id}`}
			// Issue #1320 — the page's sections get the same monochrome
			// ladder `/about` uses (Issue #1166): alternating `sunken`
			// bands break the uniform two-column wall into positional
			// groups without adding hue. The closing band stays
			// `inverse`, outside this rhythm.
			tone={index % 2 === 0 ? 'sunken' : 'ground'}
			eyebrow={`CH.${String(index).padStart(2, '0')} — ${section.titleEn}`}
			title={section.title}
			description={section.description}
			fig={kit}
		>
			{/* Round-12 review (Issue #1266): every chapter now opens
			    with the instrument its own relation IS — runtime gets
			    the dispatch split, data gets the Worker↔bindings map,
			    quality the gate timeline, biome the before/after
			    plate, delivery the gate→deploy process — so arriving
			    from the hero map, each chapter's distinct relation is
			    graspable BEFORE the body text. */}
			{section.id === 'runtime' ? <DispatchPlate /> : null}
			{section.id === 'data' ? <BindingMapPlate /> : null}
			{section.id === 'quality' ? <GateTimeline /> : null}
			{biomeSampleItem ? (
				<BiomeComparisonPlate item={biomeSampleItem} configItem={biomeConfigItem} />
			) : null}
			{section.id === 'delivery' ? <DeliveryFlow items={section.items} /> : null}
			{showRelation ? <ChapterRelation eyebrow={relation.eyebrow} steps={relation.steps} /> : null}
			{/* Issue #1266 wave 4 — each category is a kit envelope:
			    the items mount on a `SpecimenSheet` with the category's
			    own plate stamp, so the manifest reads as equipment
			    inventory rather than a plain list. */}
			<SpecimenSheet
				eyebrow={`EQUIPMENT — ${section.titleEn.toUpperCase()}`}
				meta={`${section.items.length} 点`}
				fig={`${kit}.A`}
				className={css({ marginBlockStart: '10' })}
			>
				<Stack
					as="ul"
					gap="0"
					data-testid={`stack-items-${section.id}`}
					className={cx(listResetClassName)}
				>
					{section.items.map((item, itemIndex) => (
						<StackItemRow
							key={item.id}
							item={item}
							kitIndex={`${kit}.${String(itemIndex + 1).padStart(2, '0')}`}
							pipeline={pipeline}
							ledger={!pipeline && MIRROR_SECTIONS.has(section.id) && itemIndex % 2 === 1}
							chapterPlate={biomeSampleItem?.id === item.id}
							suppressSettings={biomeConfigItem?.id === item.id}
							last={itemIndex === section.items.length - 1}
						/>
					))}
				</Stack>
			</SpecimenSheet>
		</FieldSection>
	);
}

/**
 * SystemMap — the page's protagonist plate (round-6 review,
 * Issue #1266). The round-5 layout drew the dispatch in the
 * runtime chapter and the bindings in the data chapter, so the
 * reader met the same "small figure → long ledger" rhythm twice
 * and never saw the WHOLE once. The map now draws the entire path
 * top to bottom: the request enters the single Worker entry,
 * splits between the Hono boundary and the TanStack Start
 * handler, and every branch lands on the bindings `wrangler.jsonc`
 * declares. The per-chapter item rows keep the per-node detail;
 * this plate owns only the relation.
 */
function SystemMap() {
	return (
		<div
			data-testid="stack-system-map"
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '6',
				minWidth: '0',
			})}
		>
			<div
				className={css({
					display: 'grid',
					gridTemplateColumns: { base: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) auto minmax(0, 2fr)' },
					alignItems: 'stretch',
					columnGap: '3',
					rowGap: '3',
				})}
			>
				<PathNode label="request" note="あらゆる traffic の入口" />
				<div
					aria-hidden="true"
					className={css({
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						fontFamily: 'mono',
						fontSize: 'lg',
						color: 'text.muted',
					})}
				>
					→
				</div>
				<PathNode
					label="src/server.ts"
					note="Worker の唯一の entry — path prefix で振り分け"
					strong
				/>
			</div>
			<div
				className={css({
					display: 'grid',
					gridTemplateColumns: { base: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) minmax(0, 1fr)' },
					gap: '3',
					marginInlineStart: { base: '0', lg: '9ch' },
				})}
			>
				<PathNode label="Hono" note="/api/v1/* · /webhooks/* · /oauth/* · /integrations/*" />
				<PathNode label="TanStack Start" note="page と server function — 残りの全 route" />
			</div>
			<div
				data-testid="stack-binding-map"
				className={css({
					display: 'flex',
					flexDirection: 'column',
					gap: '2',
					paddingBlockStart: '4',
					borderBlockStartWidth: '1px',
					borderBlockStartStyle: 'solid',
					borderBlockStartColor: 'border.subtle',
				})}
			>
				<p
					className={css({
						margin: '0',
						marginBlockEnd: '2',
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.1em',
						textTransform: 'uppercase',
						color: 'text.muted',
					})}
				>
					BINDINGS — WRANGLER.JSONC
				</p>
				{BINDING_SPOKES.map((spoke) => (
					<BindingSpokeRow key={spoke.binding} spoke={spoke} />
				))}
			</div>
		</div>
	);
}

/**
 * The three bindings `wrangler.jsonc` declares — the committed
 * facts both the whole-system map and the data chapter's binding
 * plate draw, so the two surfaces can never drift apart
 * (round-12 review, Issue #1266).
 */
const BINDING_SPOKES = [
	{
		binding: 'DB',
		name: 'Cloudflare D1',
		role: '構造化データ — portfolio / reactions の SQLite',
	},
	{
		binding: 'MEDIA',
		name: 'Cloudflare R2',
		role: 'メディア blob — 公開画像の object storage',
	},
	{
		binding: 'ASSETS',
		name: 'Static Assets',
		role: '静的配信 — Vite output と public/** を前段で配信',
	},
] as const;

type BindingSpoke = (typeof BINDING_SPOKES)[number];

/**
 * One binding spoke — `→ [BINDING] name — role` — shared by the
 * system map's bindings block and the data chapter's protagonist
 * plate.
 */
function BindingSpokeRow({ spoke }: { spoke: BindingSpoke }) {
	return (
		<div
			className={css({
				display: 'flex',
				alignItems: 'baseline',
				gap: '3',
				flexWrap: 'wrap',
				paddingBlock: '2',
			})}
		>
			<span
				aria-hidden="true"
				className={css({
					fontFamily: 'mono',
					fontSize: 'sm',
					color: 'text.muted',
				})}
			>
				→
			</span>
			<span
				className={css({
					fontFamily: 'mono',
					fontSize: 'xs',
					letterSpacing: '0.08em',
					color: 'text.muted',
					borderWidth: '1px',
					borderStyle: 'solid',
					borderColor: 'border.subtle',
					borderRadius: '2px',
					paddingInline: '1',
				})}
			>
				{spoke.binding}
			</span>
			<span
				className={css({
					fontFamily: 'sans',
					fontSize: 'md',
					fontWeight: '600',
					color: 'text.default',
				})}
			>
				{spoke.name}
			</span>
			<span className={css({ ...noteMonoSm, flex: '1', minWidth: '12rem' })}>{spoke.role}</span>
		</div>
	);
}

/**
 * ChapterRelation — renders the `CHAPTER_RELATIONS` chain as an
 * instrument panel in the same `note.stock` idiom the page's other
 * plates use: a mono eyebrow and a row
 * of boxed nodes joined by survey arrows. Nodes wrap on narrow
 * measures; each keeps its own box so the chain reads as a path,
 * not a paragraph.
 */
function ChapterRelation({
	eyebrow,
	steps,
}: {
	eyebrow: string;
	steps: readonly RelationStep[];
}) {
	return (
		<div
			className={css({
				marginBlockStart: '8',
				padding: { base: '5', md: '6' },
				backgroundColor: 'note.stock',
				borderWidth: '1px',
				borderStyle: 'solid',
				borderColor: 'border.subtle',
				borderRadius: 'sm',
			})}
		>
			<p
				className={css({
					margin: '0',
					marginBlockEnd: '4',
					fontFamily: 'mono',
					fontSize: 'xs',
					letterSpacing: '0.1em',
					textTransform: 'uppercase',
					color: 'text.muted',
				})}
			>
				{eyebrow}
			</p>
			<ol
				className={css({
					margin: '0',
					padding: '0',
					listStyle: 'none',
					display: 'flex',
					flexWrap: 'wrap',
					alignItems: 'center',
					columnGap: '3',
					rowGap: '3',
				})}
			>
				{steps.map((step, stepIndex) => (
					<li
						key={step.label}
						className={css({
							display: 'flex',
							alignItems: 'center',
							gap: '3',
							minWidth: '0',
						})}
					>
						{stepIndex > 0 ? (
							<span
								aria-hidden="true"
								className={css({
									fontFamily: 'mono',
									fontSize: 'sm',
									color: 'text.muted',
								})}
							>
								→
							</span>
						) : null}
						<div
							className={css({
								display: 'flex',
								flexDirection: 'column',
								gap: '1',
								minWidth: '0',
								padding: '3',
								borderWidth: '1px',
								borderStyle: 'solid',
								borderColor: 'border.subtle',
								borderRadius: 'sm',
								backgroundColor: 'bg.surface',
							})}
						>
							<span
								className={css({
									fontFamily: 'mono',
									fontSize: 'sm',
									fontWeight: '600',
									color: 'text.default',
								})}
							>
								{step.label}
							</span>
							{step.note !== undefined ? (
								<span className={css(noteMonoSm)}>{step.note}</span>
							) : null}
						</div>
					</li>
				))}
			</ol>
		</div>
	);
}

/**
 * ItemSamples — an item's committed code samples rendered at the
 * section's full measure (the Biome lines run past 200 columns).
 * Each pair gets a transform arrow between the stages so the
 * comparison reads as an operation. Shared by the in-row mount and
 * the biome chapter's protagonist plate so both surfaces render the
 * identical instrument.
 */
function ItemSamples({ item }: { item: StackItemView }) {
	if (item.samples === undefined || item.samples.length === 0) return null;
	// Round-14 review (Issue #1266): a two-sample item IS a comparison
	// — mount the pair side by side so before and after share one
	// viewport, and let `CodeBlock wrap` break long lines at the
	// frame edge. The round-13 scroll box clipped the compressed
	// proposal's ~270-column lines at the right edge, so the line
	// ends the reviewer needed were unreachable without a horizontal
	// scroll the capture could not perform.
	const pair = item.samples.length === 2 ? item.samples : null;
	return (
		<div
			data-testid={`stack-samples-${item.id}`}
			className={css({
				marginBlockStart: '4',
				display: 'flex',
				flexDirection: 'column',
				gap: '3',
				minWidth: '0',
			})}
		>
			{pair ? (
				<div
					className={css({
						display: 'grid',
						gridTemplateColumns: { base: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) minmax(0, 1fr)' },
						alignItems: 'start',
						gap: '4',
					})}
				>
					{pair.map((sample) => (
						<Stack key={sample.label} gap="2" className={css({ minWidth: '0' })}>
							<CodeBlock
								label={sample.label}
								code={sample.code}
								language={sample.language}
								compact
								wide
								wrap
							/>
							{sample.note !== undefined ? (
								<p className={css(noteSansXsBody)}>{sample.note}</p>
							) : null}
						</Stack>
					))}
				</div>
			) : (
				item.samples.map((sample, sampleIndex) => (
					<div key={sample.label} className={css({ minWidth: '0' })}>
						{sampleIndex > 0 ? (
							<p
								aria-hidden="true"
								className={css({
									margin: '0',
									fontFamily: 'mono',
									fontSize: 'xs',
									letterSpacing: '0.08em',
									color: 'text.muted',
								})}
							>
								↓ transform
							</p>
						) : null}
						<Stack gap="2" className={css({ minWidth: '0' })}>
							<CodeBlock label={sample.label} code={sample.code} language={sample.language} wide />
							{sample.note !== undefined ? (
								<p className={css(noteSansXsBody)}>{sample.note}</p>
							) : null}
						</Stack>
					</div>
				))
			)}
			{/* Round-14 review (Issue #1266): the pair wraps instead of
			    scrolling, so the affordance note now states the wrap
			    rule — every line end, on BOTH sides, is readable in
			    place. */}
			<p className={css({ ...noteMonoSm, margin: '0' })}>
				長い行は枠の右端で折り返して表示 — 左右どちらの行末もその場で読めます
			</p>
		</div>
	);
}

function PathNode({
	label,
	note,
	strong = false,
}: {
	label: string;
	note: string;
	strong?: boolean;
}) {
	return (
		<div
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '1',
				minWidth: '0',
				padding: '3',
				borderWidth: '1px',
				borderStyle: 'solid',
				borderColor: strong ? 'border.strong' : 'border.subtle',
				borderRadius: 'sm',
				backgroundColor: 'bg.surface',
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
				{label}
			</span>
			<span className={css(noteMonoSm)}>{note}</span>
		</div>
	);
}

/**
 * GateTimeline — the quality chapter's protagonist (round-5
 * review, Issue #1266): the gate sequence as a TIME AXIS — the
 * declaration source first, then each gate in the order a change
 * actually meets it. Dots on a survey baseline instead of another
 * boxed-node chain; the same committed facts `profile.yaml`
 * declares, drawn as a sequence.
 */
function GateTimeline() {
	const stages = [
		{
			label: 'quality/profile.yaml',
			note: 'gate 構成の唯一の宣言元',
		},
		{
			label: 'validate:fast',
			note: 'すべての変更で先に — offline / read-only',
		},
		{
			label: 'validate:integration',
			note: 'release candidate で 1 回',
		},
		{
			label: 'validate:release',
			note: 'main merge 前の最終検証',
		},
	];
	return (
		<div
			className={css({
				marginBlockStart: '8',
				padding: { base: '5', md: '6' },
				backgroundColor: 'note.stock',
				borderWidth: '1px',
				borderStyle: 'solid',
				borderColor: 'border.subtle',
				borderRadius: 'sm',
			})}
		>
			<p
				className={css({
					margin: '0',
					marginBlockEnd: '5',
					fontFamily: 'mono',
					fontSize: 'xs',
					letterSpacing: '0.1em',
					textTransform: 'uppercase',
					color: 'text.muted',
				})}
			>
				GATE TIMELINE — PROFILE.YAML ORDER
			</p>
			<ol
				className={css({
					margin: '0',
					padding: '0',
					listStyle: 'none',
					display: 'flex',
					flexWrap: 'wrap',
					columnGap: '6',
					rowGap: '4',
				})}
			>
				{stages.map((stage, stageIndex) => (
					<li
						key={stage.label}
						className={css({
							display: 'flex',
							flexDirection: 'column',
							gap: '2',
							minWidth: '10rem',
							flex: '1 1 10rem',
						})}
					>
						<span
							aria-hidden="true"
							className={css({
								display: 'flex',
								alignItems: 'center',
								gap: '2',
							})}
						>
							<span
								className={css({
									flexShrink: '0',
									width: '2',
									height: '2',
									borderRadius: 'full',
									backgroundColor: 'text.default',
								})}
							/>
							<span
								className={css({
									flex: '1',
									borderBlockStartWidth: '1px',
									borderBlockStartStyle: 'solid',
									borderBlockStartColor: 'border.subtle',
								})}
							/>
						</span>
						<span
							className={css({
								fontFamily: 'mono',
								fontSize: 'xs',
								fontWeight: '600',
								letterSpacing: '0.04em',
								color: 'text.muted',
							})}
						>
							{String(stageIndex + 1).padStart(2, '0')} — {stage.label}
						</span>
						<span className={css(noteMonoSm)}>{stage.note}</span>
					</li>
				))}
			</ol>
		</div>
	);
}

/**
 * BiomeComparisonPlate — the biome chapter's protagonist
 * (round-5 review, Issue #1266): the same-input before/after
 * comparison mounted at chapter level, so the chapter opens with
 * the instrument its name promises instead of a ledger that only
 * reaches the samples three rows down. The item row keeps its
 * 採用理由 and evidence links directly beneath — the reason and
 * the reference sit next to the comparison they explain.
 */
function BiomeComparisonPlate({
	item,
	configItem,
}: {
	item: StackItemView;
	configItem: StackItemView | undefined;
}) {
	return (
		<div className={chapterPlateClassName}>
			<p className={chapterPlateEyebrowClassName}>EXHIBIT — SAME INPUT, BEFORE / AFTER</p>
			<ItemSamples item={item} />
			{/* Round-13 review (Issue #1266): the biome.json settings
			    are the diff's ANNOTATION, not a separate exhibit — the
			    config values that produced this output mount directly
			    under the comparison they explain, one hairline down.
			    The ledger row suppresses its own copy (`suppressSettings`)
			    so the table renders exactly once. */}
			{configItem !== undefined && configItem.settings !== undefined ? (
				<div
					className={css({
						marginBlockStart: '6',
						paddingBlockStart: '4',
						borderBlockStartWidth: '1px',
						borderBlockStartStyle: 'solid',
						borderBlockStartColor: 'border.subtle',
						display: 'grid',
						gap: '3',
						minWidth: '0',
					})}
				>
					<p className={chapterPlateEyebrowClassName}>
						ANNOTATION — 差分を規定する設定値 / biome.json
					</p>
					<ItemSettings item={configItem} />
				</div>
			) : null}
		</div>
	);
}

/**
 * The `note.stock` instrument-panel idiom every chapter plate
 * shares (round-12 review, Issue #1266): mono eyebrow, bordered
 * stock ground, room for the diagram to be the chapter's first
 * read. Extracted so the three new protagonists cannot drift in
 * padding or border from their siblings.
 */
const chapterPlateClassName = css({
	marginBlockStart: '8',
	padding: { base: '5', md: '6' },
	backgroundColor: 'note.stock',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	borderRadius: 'sm',
});

const chapterPlateEyebrowClassName = css({
	margin: '0',
	marginBlockEnd: '4',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.1em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

/**
 * DispatchPlate — the runtime chapter's protagonist (round-12
 * review, Issue #1266). The chapter-zoomed slice of the hero
 * `SystemMap`: the request enters the single Worker entry and
 * splits between the Hono boundary and the TanStack Start handler.
 * The map owns the whole once; this plate owns the dispatch the
 * runtime items (Workers / Start / React / Hono / Vite) explain.
 */
function DispatchPlate() {
	return (
		<div className={chapterPlateClassName}>
			<p className={chapterPlateEyebrowClassName}>EXHIBIT — REQUEST DISPATCH</p>
			<div
				className={css({
					display: 'grid',
					gridTemplateColumns: { base: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) auto minmax(0, 1fr)' },
					alignItems: 'stretch',
					columnGap: '3',
					rowGap: '3',
				})}
			>
				<PathNode label="request" note="あらゆる traffic の入口" />
				<div
					aria-hidden="true"
					className={css({
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						fontFamily: 'mono',
						fontSize: 'lg',
						color: 'text.muted',
					})}
				>
					→
				</div>
				<PathNode
					label="src/server.ts"
					note="Worker の唯一の entry — path prefix で振り分け"
					strong
				/>
			</div>
			<div
				className={css({
					display: 'grid',
					gridTemplateColumns: { base: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) minmax(0, 1fr)' },
					gap: '3',
					marginBlockStart: '3',
					marginInlineStart: { base: '0', lg: '9ch' },
				})}
			>
				<PathNode label="Hono" note="/api/v1/* · /webhooks/* · /oauth/* · /integrations/*" />
				<PathNode label="TanStack Start" note="page と server function — 残りの全 route" />
			</div>
		</div>
	);
}

/**
 * BindingMapPlate — the data chapter's protagonist (round-12
 * review, Issue #1266): the Worker↔bindings relation drawn as the
 * chapter's own figure — `src/server.ts` on the left, the three
 * `wrangler.jsonc` bindings as spokes on the right. The hero map
 * shows this relation once inside the whole; here it is the
 * chapter's main exhibit, with the explanation line and the item
 * ledger (whose evidence links are the sources) directly beneath.
 */
function BindingMapPlate() {
	return (
		<div className={chapterPlateClassName}>
			<p className={chapterPlateEyebrowClassName}>EXHIBIT — WORKER ↔ BINDINGS</p>
			<p className={css({ ...noteMonoSm, margin: '0', marginBlockEnd: '4' })}>
				Worker が env 経由で触れる binding はこの3系統だけ —
				各項目の行がそれぞれの中身と採用理由を記録しています
			</p>
			<div
				className={css({
					display: 'grid',
					gridTemplateColumns: { base: 'minmax(0, 1fr)', md: 'minmax(0, 4fr) minmax(0, 8fr)' },
					alignItems: 'start',
					columnGap: '6',
					rowGap: '4',
				})}
			>
				<PathNode
					label="src/server.ts"
					note="env.DB / env.MEDIA / env.ASSETS を参照する唯一の entry"
					strong
				/>
				<div className={css({ minWidth: '0' })}>
					{BINDING_SPOKES.map((spoke) => (
						<BindingSpokeRow key={spoke.binding} spoke={spoke} />
					))}
				</div>
			</div>
		</div>
	);
}

/**
 * DeliveryFlow — the delivery chapter's protagonist (round-12
 * review, Issue #1266; annotated round-13). The 工程図 the chapter
 * name promises, now the chapter's MAIN surface: two labelled lanes
 * (gates → delivery) drawn as a numbered survey rail, and every
 * step that a committed item explains carries that item's 採用理由
 * and 根拠リンク directly beneath its node — the technical decision
 * is readable at the step it belongs to, not three ledger rows
 * later. `itemIds` names the section items each step annotates;
 * the ledger below remains the full record (responsibility text,
 * versions, every evidence link).
 */
interface DeliveryStep {
	readonly label: string;
	readonly note: string;
	/** Section item ids whose 採用理由 / 根拠リンク annotate this step. */
	readonly itemIds: readonly string[];
}

interface DeliveryLane {
	readonly label: string;
	readonly steps: readonly DeliveryStep[];
}

const DELIVERY_LANES: readonly DeliveryLane[] = [
	{
		label: 'GATES — QUALITY/PROFILE.YAML',
		steps: [
			{
				label: 'quality/profile.yaml',
				note: 'gate 構成の唯一の宣言元',
				itemIds: [],
			},
			{
				label: 'validate:fast',
				note: 'すべての変更 — offline / read-only',
				itemIds: ['gate-fast'],
			},
			{
				label: 'validate:integration',
				note: 'release candidate で 1 回',
				itemIds: ['gate-integration'],
			},
			{
				label: 'validate:release',
				note: 'main merge 前の最終検証',
				itemIds: ['gate-release'],
			},
		],
	},
	{
		label: 'DELIVERY — PR TO PRODUCTION',
		steps: [
			{
				label: 'ticket PR',
				note: '変更単位の検証 — ci.yml の validate job',
				itemIds: ['github-actions-delivery'],
			},
			{ label: 'release PR', note: '統合検証', itemIds: [] },
			{ label: 'owner 承認 → merge', note: 'main へ', itemIds: [] },
			{
				label: 'Cloudflare Workers Builds',
				note: '唯一の deploy 主体 → production',
				// The deploy step consumes the secret SoT on the way
				// out, so Infisical annotates the same stage.
				itemIds: ['workers-builds', 'infisical'],
			},
		],
	},
];

function DeliveryFlow({ items }: { items: readonly StackItemView[] }) {
	const itemsById = new Map(items.map((item) => [item.id, item]));
	const laneOffsets = DELIVERY_LANES.map((_, laneIndex) =>
		DELIVERY_LANES.slice(0, laneIndex).reduce((count, lane) => count + lane.steps.length, 0),
	);
	return (
		<div className={chapterPlateClassName}>
			<p className={chapterPlateEyebrowClassName}>PROCESS — GATE TO PRODUCTION</p>
			{/* Round-14 review (Issue #1266): the chapter's claim in one
			    sentence before the diagram — a change enters as a ticket
			    PR, must pass the declared gates, and only then reaches
			    production through the single deploy authority. The step
			    annotations below are the evidence for this sentence. */}
			<p className={css({ ...noteMonoSm, margin: '0', marginBlockEnd: '5' })}>
				ticket PR → validate:fast → release PR → validate:integration / validate:release → owner
				承認 → Cloudflare Workers Builds が唯一の deploy 主体として本番へ
			</p>
			<div className={css({ display: 'flex', flexDirection: 'column', gap: '6' })}>
				{DELIVERY_LANES.map((lane, laneIndex) => (
					<div key={lane.label} className={css({ minWidth: '0' })}>
						<p
							className={css({
								margin: '0',
								marginBlockEnd: '3',
								fontFamily: 'mono',
								fontSize: 'xs',
								letterSpacing: '0.1em',
								textTransform: 'uppercase',
								color: 'text.muted',
							})}
						>
							{lane.label}
						</p>
						<ol
							className={css({
								margin: '0',
								padding: '0',
								listStyle: 'none',
								display: 'flex',
								flexDirection: 'column',
							})}
						>
							{lane.steps.map((step, stepIndex) => {
								const stage = laneOffsets[laneIndex] + stepIndex + 1;
								const last = stepIndex === lane.steps.length - 1;
								const stepItems = step.itemIds
									.map((id) => itemsById.get(id))
									.filter((item): item is StackItemView => item !== undefined);
								return (
									<li
										key={step.label}
										className={css({
											display: 'grid',
											gridTemplateColumns: 'auto minmax(0, 1fr)',
											columnGap: '4',
											alignItems: 'start',
										})}
									>
										<div
											className={css({
												display: 'flex',
												flexDirection: 'column',
												alignItems: 'center',
											})}
										>
											<span
												aria-hidden="true"
												className={css({
													flexShrink: '0',
													width: '9',
													height: '9',
													display: 'inline-flex',
													alignItems: 'center',
													justifyContent: 'center',
													fontFamily: 'mono',
													fontSize: 'xs',
													fontWeight: '700',
													color: 'text.default',
													backgroundColor: 'note.stock',
													borderWidth: '1px',
													borderStyle: 'solid',
													borderColor: 'border.subtle',
													borderRadius: 'full',
												})}
											>
												{String(stage).padStart(2, '0')}
											</span>
											{last ? null : (
												<span
													aria-hidden="true"
													className={css({
														flex: '1',
														width: '0',
														borderInlineStartWidth: '1px',
														borderInlineStartStyle: 'dashed',
														borderInlineStartColor: 'border.subtle',
														marginBlock: '1',
													})}
												/>
											)}
										</div>
										<div
											className={css({
												minWidth: '0',
												display: 'flex',
												flexDirection: 'column',
												gap: '2',
												paddingBlock: '2',
											})}
										>
											<div
												className={css({
													display: 'flex',
													alignItems: 'baseline',
													gap: '2',
													flexWrap: 'wrap',
												})}
											>
												<span
													className={css({
														fontFamily: 'mono',
														fontSize: 'sm',
														fontWeight: '600',
														color: 'text.default',
													})}
												>
													{step.label}
												</span>
												<span className={css(noteMonoSm)}>{step.note}</span>
											</div>
											{stepItems.map((item) => (
												<div
													key={item.id}
													data-testid={`stack-flow-note-${item.id}`}
													className={css({
														display: 'flex',
														flexDirection: 'column',
														gap: '2',
														paddingBlockStart: '2',
														borderBlockStartWidth: '1px',
														borderBlockStartStyle: 'dashed',
														borderBlockStartColor: 'border.subtle',
														minWidth: '0',
													})}
												>
													<p
														className={css({
															margin: '0',
															fontFamily: 'sans',
															fontSize: 'sm',
															lineHeight: '1.7',
															color: 'text.default',
															textWrap: 'pretty',
														})}
													>
														{item.reason}
													</p>
													<Cluster
														as="ul"
														aria-label={`根拠 source — ${item.name}`}
														className={listResetClassName}
													>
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
												</div>
											))}
										</div>
									</li>
								);
							})}
						</ol>
						{laneIndex === 0 ? (
							<p
								aria-hidden="true"
								className={css({
									margin: '0',
									marginBlockStart: '3',
									fontFamily: 'mono',
									fontSize: 'xs',
									letterSpacing: '0.08em',
									color: 'text.muted',
								})}
							>
								↓ gate 通過 → deploy
							</p>
						) : null}
					</div>
				))}
			</div>
		</div>
	);
}

/**
 * ItemSettings — the biome.json settings table (Issue #1297).
 * Extracted so the biome chapter's protagonist plate can mount the
 * SAME block as the diff's annotation (round-13 review, Issue
 * #1266) while the ledger row suppresses its own copy — the table
 * still renders exactly once, under the same `stack-settings-*`
 * testid contract.
 */
function ItemSettings({ item }: { item: StackItemView }) {
	if (item.settings === undefined || item.settings.length === 0) return null;
	return (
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
	);
}

function StackItemRow({
	item,
	kitIndex,
	pipeline = false,
	ledger = false,
	chapterPlate = false,
	suppressSettings = false,
	last = false,
}: {
	item: StackItemView;
	kitIndex: string;
	pipeline?: boolean;
	ledger?: boolean;
	/** The chapter mounts this item's samples as its protagonist plate. */
	chapterPlate?: boolean;
	/** The chapter plate mounts this item's settings as its annotation. */
	suppressSettings?: boolean;
	last?: boolean;
}) {
	const labelColumn = (
		<div
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '2',
				alignItems: 'flex-start',
				minWidth: '0',
			})}
		>
			{/* Issue #1266 wave 4 — the kit number: every component
			    is a numbered piece of the manifest, stamped in the
			    margin hand beside its name. */}
			<span
				className={css({
					fontFamily: 'mono',
					fontSize: 'xs',
					letterSpacing: '0.1em',
					color: 'text.muted',
				})}
			>
				{kitIndex}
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
			<VersionBadge version={item.version} />
			{item.versionNote !== undefined ? (
				<span className={css({ ...noteMonoSm, maxWidth: '20rem' })}>{item.versionNote}</span>
			) : null}
		</div>
	);

	const bodyColumn = (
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
			{/* Round-15 review (Issue #1266, g05): the ledger row's
			    visible half is now the SPEC line — kit number, name,
			    version, responsibility — and nothing else. The 採用理由,
			    settings, checks, case-study link and 根拠 sources fold
			    into the item's own 明細 (detail) entry, a native
			    Disclosure bound to the row: the chapter's diagram stays
			    the protagonist and the "reasons + sources" the review
			    flagged as the scroll's monotone bulk become expandable
			    reference, not repeated prose. Every `stack-*` testid
			    contract is unchanged — the detail content stays in the
			    server-rendered DOM. */}
			<Disclosure
				summary={
					<span
						className={css({
							...noteMonoSm,
							letterSpacing: '0.08em',
							textTransform: 'uppercase',
						})}
					>
						明細 — DETAIL / 採用理由・根拠・検証
					</span>
				}
			>
				<Stack gap="3" className={css({ paddingBlockStart: '3' })}>
					{/* Issue #1320 — the 採用理由 is the page's decision
					    content, not a footnote: it gets a mono eyebrow label
					    and default-ink body copy instead of the muted note
					    style, so the reason reads before the evidence
					    links rather than after them. */}
					<div className={css(vStackGap1)} data-testid={`stack-reason-${item.id}`}>
						<span className={css(eyebrowMonoXs)}>採用理由</span>
						<p className={css(bodySansSmLoose)}>{item.reason}</p>
					</div>
					{suppressSettings ? null : <ItemSettings item={item} />}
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
			</Disclosure>
		</Stack>
	);

	// Design-fix round (Issue #1266): code samples leave the half
	// column. They render BELOW the split at the section's full
	// measure — the Biome before/after lines run past 200 columns
	// and were unreadable inside the 8/12 content column. Each pair
	// gets a transform arrow between the stages so the comparison
	// reads as an operation, not two unrelated blocks.
	// Round-5 review: the biome chapter mounts the SAME samples as
	// its chapter-level protagonist plate, so the row suppresses
	// its own copy (`chapterPlate`) — one comparison, one owner.
	const samplesBlock =
		chapterPlate || item.samples === undefined || item.samples.length === 0 ? null : (
			<ItemSamples item={item} />
		);

	if (pipeline) {
		// The sequential chapters read as a route: a numbered
		// medallion on a dashed survey line, the same grammar the
		// /commission flow uses.
		return (
			<li
				data-testid={`stack-item-${item.id}`}
				className={css({
					display: 'grid',
					gridTemplateColumns: 'auto minmax(0, 1fr)',
					columnGap: '4',
					paddingBlock: last ? '3' : '4',
					borderBlockEndWidth: last ? '0' : '1px',
					borderBlockEndStyle: 'solid',
					borderBlockEndColor: 'border.subtle',
				})}
			>
				<div className={css({ display: 'flex', flexDirection: 'column', alignItems: 'center' })}>
					<span
						aria-hidden="true"
						className={css({
							flexShrink: '0',
							width: '9',
							height: '9',
							display: 'inline-flex',
							alignItems: 'center',
							justifyContent: 'center',
							fontFamily: 'mono',
							fontSize: 'xs',
							fontWeight: '700',
							color: 'text.default',
							backgroundColor: 'note.stock',
							borderWidth: '1px',
							borderStyle: 'solid',
							borderColor: 'border.subtle',
							borderRadius: 'full',
						})}
					>
						{kitIndex.split('.').pop()}
					</span>
					{last ? null : (
						<span
							aria-hidden="true"
							className={css({
								flex: '1',
								width: '0',
								borderInlineStartWidth: '1px',
								borderInlineStartStyle: 'dashed',
								borderInlineStartColor: 'border.subtle',
								marginBlock: '1',
							})}
						/>
					)}
				</div>
				<div className={css({ minWidth: '0', display: 'flex', flexDirection: 'column', gap: '3' })}>
					{labelColumn}
					{bodyColumn}
					{samplesBlock}
				</div>
			</li>
		);
	}

	if (ledger) {
		// The ledger row: kit number · name · version badge on one
		// baseline, then the prose columns full-width beneath. A
		// different silhouette from the Split rows without changing
		// the reading order.
		return (
			<li
				data-testid={`stack-item-${item.id}`}
				className={css({
					paddingBlock: '5',
					borderBlockStartWidth: '1px',
					borderBlockStartStyle: 'solid',
					borderBlockStartColor: 'border.subtle',
					display: 'flex',
					flexDirection: 'column',
					gap: '3',
				})}
			>
				<div
					className={css({
						display: 'flex',
						alignItems: 'baseline',
						gap: '3',
						flexWrap: 'wrap',
					})}
				>
					<span
						className={css({
							fontFamily: 'mono',
							fontSize: 'xs',
							letterSpacing: '0.1em',
							color: 'text.muted',
						})}
					>
						{kitIndex}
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
					<VersionBadge version={item.version} />
					{item.versionNote !== undefined ? (
						<span className={css({ ...noteMonoSm, maxWidth: '24rem' })}>{item.versionNote}</span>
					) : null}
				</div>
				{bodyColumn}
				{samplesBlock}
			</li>
		);
	}

	return (
		<li
			data-testid={`stack-item-${item.id}`}
			className={css({
				paddingBlock: '6',
				borderBlockStartWidth: '1px',
				borderBlockStartStyle: 'solid',
				borderBlockStartColor: 'border.subtle',
			})}
		>
			<Split rowGap="4">
				{labelColumn}
				{bodyColumn}
			</Split>
			{samplesBlock}
		</li>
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

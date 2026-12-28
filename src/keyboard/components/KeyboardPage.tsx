import { useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { css, cx } from '../../../styled-system/css';
import { ScrollRegion } from '../../editorial/blocks/table.tsx';
import { PageHero } from '../../editorial/primitives/blocks/scaffold/PageHero.tsx';
import { PageSection } from '../../editorial/primitives/blocks/scaffold/PageSection.tsx';
import { SectionHeading } from '../../editorial/primitives/blocks/scaffold/SectionHeading.tsx';
import { Badge } from '../../editorial/primitives/controls/Badge.tsx';
import { Disclosure } from '../../editorial/primitives/controls/Disclosure.tsx';
import { Panel } from '../../editorial/primitives/feedback/Panel.tsx';
import { StateMark } from '../../editorial/primitives/feedback/StateMark.tsx';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Stack, listResetClassName, rowWrapGap2 } from '../../editorial/primitives/layout/Flow.tsx';
import { Grid } from '../../editorial/primitives/layout/Grid.tsx';
import {
	controlMotionClass,
	focusRing,
	readingColumn,
	titleHeadingLg,
} from '../../editorial/primitives/type/shared-styles.ts';
import { formatDate, layerLabel, shortRef } from '../format.ts';
import { KEYBOARD_DEFAULT_LAYER } from '../types.ts';
import type {
	KeyboardLayer,
	KeyboardLayerGroup,
	KeyboardPageData,
	KeyboardPlatform,
	KeyboardPlatformId,
} from '../types.ts';
import { KeyDetail, KeyboardDiagram, layerCaption, syncedLine } from './KeyboardDiagram.tsx';

/**
 * `/keyboard` presentation shell.
 *
 * The page renders only the safe intermediate model produced by
 * `buildKeyboardCatalog` / `loadKeyboardPage`; it never parses a
 * source, never fetches a repository, and never invents a key that the
 * committed snapshot does not contain. All three failure states stay
 * visible:
 *
 *   - stale snapshot → the diagram still renders, with its age and a
 *     warning that it may no longer match the current configuration;
 *   - one platform unparseable → that platform's tab shows its fixed
 *     public reason, while the other platform remains usable;
 *   - invalid provenance → the whole page renders the safe state and
 *     no catalog.
 *
 * Interaction: two tablists (platform, layer). Both use roving
 * tabindex, Arrow keys, Home and End, and touch-sized buttons. The
 * diagram is a focusable horizontal scroll region that engages only
 * below the drawing's ~572px natural width, so a phone keeps the key
 * caps legible instead of shrinking six rows into 320px — and at PC
 * 1280 the WHOLE figure is visible next to the key detail rail. There
 * is no motion at all.
 *
 * Round 4 composition (Issue #1561): the whole page — hero AND every
 * section — composes on the 1024px page canvas (`wide`, the utility
 * opt-in of Issue #1562), so the h1 and the 主役 diagram share one
 * baseline axis. The layer selector is a single wrapping cluster of
 * inline-labelled groups (2–3 rows at phone width, not one row per
 * group), and the freshness record captions the explorer panel from
 * below, keeping the title → figure path short.
 */

const PAGE_TITLE = 'キーボード配列';

const GROUP_ORDER: readonly KeyboardLayerGroup[] = [
	'base',
	'hub',
	'symbols',
	'automation',
	'mouse',
	'extra',
];

const GROUP_LABEL: Readonly<Record<KeyboardLayerGroup, string>> = {
	base: 'ベース',
	hub: 'HUB',
	symbols: '記号',
	automation: '自動化',
	mouse: 'マウス',
	extra: '追加',
};

const factRowStyle = css(rowWrapGap2);

const bodyStyle = css({
	marginBlockStart: '6',
	display: 'flex',
	flexDirection: 'column',
	gap: '5',
});

// Round-3 refresh (Issue #1561): the freshness record is a compact
// meta row. Round 4: it moves BELOW the explorer panel — it captions
// the 主役 block instead of standing between the heading and the
// figure, so the title → diagram path carries no intermediate band.
const statusStripStyle = css({
	...readingColumn,
	display: 'flex',
	flexDirection: { base: 'column', md: 'row' },
	alignItems: { base: 'flex-start', md: 'center' },
	gap: '2',
});

const statusTextStyle = css({
	margin: '0',
	flex: '1',
	fontSize: 'sm',
	lineHeight: '1.6',
	color: 'text.default',
});

const metaTextStyle = css({
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'xs',
	color: 'text.muted',
});

// Round-3 refresh (Issue #1561): the two platform flows read as a
// figure — each flow is a white rounded Panel whose steps ride a
// vertical node rail (タイムライン縦軸＋ノード), replacing the mono
// `01 — 02 —` index list. The rail is feature-level composition of
// existing tokens; no new primitive.
const flowCardStyle = css({
	display: 'flex',
	flexDirection: 'column',
	gap: '4',
});

const flowTitleStyle = css({
	margin: '0',
	display: 'flex',
	alignItems: 'center',
	gap: '2',
	fontFamily: 'heading',
	fontSize: 'lg',
	fontWeight: '700',
	color: 'text.default',
});

const flowRailStyle = css({
	'& li': {
		position: 'relative',
		borderInlineStartWidth: '1px',
		borderInlineStartStyle: 'solid',
		borderInlineStartColor: 'border.subtle',
		paddingInlineStart: '4',
		paddingBlockEnd: '4',
		fontSize: 'sm',
		lineHeight: '1.6',
		color: 'text.default',
	},
	'& li:last-child': {
		borderInlineStartColor: 'transparent',
		paddingBlockEnd: '0',
	},
	// The node dot sits on the rail. The fill matches the panel face so
	// the rail line reads as interrupted by a node, not crossed.
	'& li::before': {
		content: '""',
		position: 'absolute',
		insetInlineStart: 'calc(-0.375rem - 0.5px)',
		insetBlockStart: '0.1875rem',
		width: '0.75rem',
		height: '0.75rem',
		borderRadius: 'full',
		backgroundColor: 'bg.surface',
		borderWidth: '1px',
		borderStyle: 'solid',
		borderColor: 'border.strong',
	},
});

const noteListStyle = css({
	margin: '0',
	paddingInlineStart: '4',
	fontSize: 'xs',
	lineHeight: '1.6',
	color: 'text.muted',
});

const tabListStyle = css(rowWrapGap2);

const platformTabStyle = css({
	appearance: 'none',
	display: 'inline-flex',
	alignItems: 'center',
	gap: '2',
	minHeight: '11',
	paddingInline: '4',
	paddingBlock: '2',
	borderRadius: 'full',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	backgroundColor: 'bg.canvas',
	color: 'text.default',
	fontFamily: 'sans',
	fontSize: 'sm',
	fontWeight: '600',
	cursor: 'pointer',
	_hover: { borderColor: 'border.strong' },
	_focusVisible: focusRing,
	'&[aria-selected="true"]': {
		borderColor: 'border.strong',
		backgroundColor: 'accent.surface',
	},
});

// Issue #1526 (DS-2): the tab controls stay semantic `role="tab"`
// buttons (the DS-2 closed set has no tab primitive, C-6's named
// intentional non-control), but their state change now rides the
// shared control interaction contract — `controlMotionClass` (the
// `durations.control` 150ms step) — instead of restating a transition
// per tab style. Both tab styles compose it at the call site.

// Round 4 (Issue #1561): the layer selector is ONE wrapping cluster,
// not six label-column rows. Each group is an inline unit — its mono
// micro-label rides inline before the group's chips — so the whole
// tablist wraps to 2–3 rows on a phone instead of stacking one row per
// group between the title and the diagram. Platform (pill tabs) stays
// the first-level choice; the smaller chips read as the second level.
const layerTablistStyle = css({
	display: 'flex',
	flexWrap: 'wrap',
	alignItems: 'center',
	columnGap: '5',
	rowGap: '2',
});

const layerGroupStyle = css({
	display: 'inline-flex',
	flexWrap: 'wrap',
	alignItems: 'center',
	gap: '2',
});

const layerGroupLabelStyle = css({
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'xs',
	color: 'text.muted',
});

const layerTabStyle = css({
	appearance: 'none',
	minHeight: '10',
	paddingInline: { base: '2.5', md: '3' },
	paddingBlock: '2',
	borderRadius: 'sm',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	backgroundColor: 'bg.canvas',
	color: 'text.default',
	fontFamily: 'sans',
	fontSize: { base: 'xs', md: 'sm' },
	cursor: 'pointer',
	_hover: { borderColor: 'border.strong' },
	_focusVisible: focusRing,
	'&[aria-selected="true"]': {
		borderColor: 'border.strong',
		backgroundColor: 'accent.surface',
	},
});

const diagramGridStyle = css({
	display: 'grid',
	// `minmax(0, 1fr)`, not `1fr`: a bare `1fr` track is sized by its
	// items' min-content width, so the diagram's intrinsic width would
	// widen the DOCUMENT at phone width instead of scrolling inside the
	// diagram's own region. `tests/browser/pages/keyboard.spec.ts` asserts that the
	// document does not scroll horizontally at 390px.
	gridTemplateColumns: { base: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 21rem' },
	gap: '5',
	alignItems: 'start',
});

const captionStyle = css({
	// The page canvas is the 1024px utility measure (Round 4); reading
	// matter still ends at the 800px reading measure — `readingColumn`
	// owns that statement (ADR-0022 C-4).
	...readingColumn,
	margin: '0',
	fontSize: 'sm',
	lineHeight: '1.6',
	color: 'text.muted',
});

// Issue #1526 (DS-3 §4.4): the safe state is an explicit state block
// (decision criterion 2), so it renders as a `Panel` — never as a
// hand-assembled border + fill + radius combo.
const safePanelLayoutStyle = css({
	display: 'flex',
	alignItems: 'flex-start',
	gap: '3',
});

// Issue #1526 (DS-3): a table does not get a box — the header rule
// and the caption carry the structure (the same rule the shared
// `DataTable` records). The `ScrollRegion` owns the overflow contract,
// so the reference tables render straight inside it.

const tableStyle = css({
	width: '100%',
	minWidth: '40rem',
	borderCollapse: 'collapse',
	fontSize: 'sm',
	'& caption': {
		padding: '3',
		textAlign: 'left',
		fontSize: 'xs',
		color: 'text.muted',
	},
	'& th': {
		padding: '2.5',
		textAlign: 'left',
		fontFamily: 'mono',
		fontSize: 'xs',
		fontWeight: '600',
		color: 'text.muted',
		borderBlockEndWidth: '1px',
		borderBlockEndStyle: 'solid',
		borderBlockEndColor: 'border.subtle',
		backgroundColor: 'bg.subtle',
		whiteSpace: 'nowrap',
	},
	'& td': {
		padding: '2.5',
		color: 'text.default',
		borderBlockEndWidth: '1px',
		borderBlockEndStyle: 'solid',
		borderBlockEndColor: 'border.subtle',
		verticalAlign: 'top',
	},
	'& td code': {
		fontFamily: 'mono',
		fontSize: 'xs',
		overflowWrap: 'anywhere',
	},
});

// Issue #1526 (DS-3 §4.4): the adoption / sync notes are reading
// matter — one-off emphasis is typography, not a box. No fill, no
// hairline enclosure.
const calloutStyle = css({
	...readingColumn,
	margin: '0',
	overflowWrap: 'anywhere',
	minWidth: '0',
	fontSize: 'sm',
	lineHeight: '1.7',
	color: 'text.default',
});

const warningListStyle = css({
	margin: '0',
	paddingInlineStart: '4',
	fontSize: 'sm',
	lineHeight: '1.6',
	color: 'text.default',
});

function nextTabIndex(
	event: KeyboardEvent<HTMLButtonElement>,
	current: number,
	count: number,
): number | null {
	if (count < 2) return null;
	if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
		return (current + 1) % count;
	}
	if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
		return (current - 1 + count) % count;
	}
	if (event.key === 'Home') return 0;
	if (event.key === 'End') return count - 1;
	return null;
}

export interface KeyboardPageProps {
	readonly data: KeyboardPageData;
}

export function KeyboardPage({ data }: KeyboardPageProps) {
	const baseId = useId().replaceAll(':', '');

	return (
		// Issue #398: the page owns exactly ONE `main` landmark. The three
		// render branches below (ready / unavailable / no platform) each
		// used to open their own `<main>`, so the source carried three
		// `main` landmarks where a reader meets one. The landmark now
		// belongs to the page, and the branches are ordinary sections.
		<main>
			{/* Issue #1163 — the entry's right column carries the page's
			    own three facts (the layout it draws, and the two
			    toolchains it separates). They were a row of badges
			    under the lead; here they state what the page is about
			    while the title is read. */}
			<PageHero
				labelledBy="keyboard-title"
				title={PAGE_TITLE}
				description="大西配列を土台にしたキーボード設定です。macOS は US ANSI の物理キー位置、Windows は ChgKey で変換した後の入力順で表示します。"
				asideLabel="Scope"
				// Round 4 (Issue #1561): the page is a utility surface
				// (Issue #1562's `wide` opt-in class), so the hero AND
				// every section compose on the 1024px page canvas — one
				// shared baseline axis from the title to the 主役 figure.
				// On the 800px reading measure the 64px h1 had 456px of
				// column and broke 「キーボード配列」 after six glyphs;
				// the 7/12 column of the wide canvas fits the whole
				// title on one line.
				containerVariant="wide"
				aside={
					<div className={factRowStyle}>
						<Badge tone="neutral">大西配列 + QWERTY</Badge>
						<Badge tone="neutral">macOS: hidutil + Kanata</Badge>
						<Badge tone="neutral">Windows: Kanata</Badge>
					</div>
				}
			/>
			{data.status === 'ready' ? (
				<KeyboardPageReady data={data} baseId={baseId} />
			) : (
				<KeyboardPageUnavailable data={data} />
			)}
		</main>
	);
}

function KeyboardPageReady({
	data,
	baseId,
}: {
	data: Extract<KeyboardPageData, { status: 'ready' }>;
	baseId: string;
}) {
	const [platformId, setPlatformId] = useState<KeyboardPlatformId>('macos');
	const [layerId, setLayerId] = useState<string | null>(null);
	const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
	const platformTabs = useRef<Array<HTMLButtonElement | null>>([]);
	const layerTabs = useRef(new Map<string, HTMLButtonElement>());

	const platform =
		data.catalog.platforms.find((candidate) => candidate.id === platformId) ??
		data.catalog.platforms[0];

	if (platform === undefined) {
		return (
			<PageSection>
				<SafePanel
					title="表示できるプラットフォームがありません"
					message="同期マニフェストに有効なプラットフォームが含まれていません。"
				/>
			</PageSection>
		);
	}

	const layers = platform.layers;
	const defaultLayer = layers.find((layer) => layer.id === KEYBOARD_DEFAULT_LAYER) ?? layers[0];
	const activeLayer =
		(layerId ? layers.find((layer) => layer.id === layerId) : undefined) ?? defaultLayer;

	function selectPlatform(nextPlatform: KeyboardPlatform) {
		setPlatformId(nextPlatform.id);
		setLayerId(null);
		setSelectedIndex(null);
	}

	function selectLayer(nextLayer: KeyboardLayer) {
		setLayerId(nextLayer.id);
		setSelectedIndex(null);
	}

	function onPlatformKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
		const next = nextTabIndex(event, index, data.catalog.platforms.length);
		if (next === null) return;
		event.preventDefault();
		const target = data.catalog.platforms[next];
		if (target === undefined) return;
		selectPlatform(target);
		platformTabs.current[next]?.focus();
	}

	const groupedLayers = GROUP_ORDER.map((group) => ({
		group,
		layers: layers.filter((layer) => layer.group === group),
	})).filter((entry) => entry.layers.length > 0);
	const flatLayers = groupedLayers.flatMap((entry) => entry.layers);

	function onLayerKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
		const next = nextTabIndex(event, index, flatLayers.length);
		if (next === null) return;
		event.preventDefault();
		const target = flatLayers[next];
		if (target === undefined) return;
		selectLayer(target);
		layerTabs.current.get(target.id)?.focus();
	}

	return (
		<div>
			{/* Issue #1166 — the diagram is the page's best visual asset
			    and leads the reading order (Issue #1298). Round 3
			    (Issue #1561): the freshness record is a compact meta row
			    above the explorer panel, and the explorer itself —
			    tabs, diagram, key detail — sits in one white rounded
			    panel (the Home card face) as the page's 主役 block.
			    The numbered `01 —` eyebrows are gone. Round 4
			    (Issue #1561): the freshness record captions the panel
			    from BELOW, so between the title and the figure stand
			    only the section heading and the two compact selector
			    rows. */}
			<PageSection
				labelledBy={`${baseId}-layers`}
				id="keyboard-layers"
				rhythm="feature"
				// The key-position drawing is the page's hero figure. Its
				// natural width is ~572px (measured, both platforms), and
				// the wide canvas's diagram column (~584px inside the
				// panel) shows the WHOLE figure at PC 1280 with the key
				// detail rail coexisting — no display-frame clipping (the
				// round-4 audit finding). The internal scroll region
				// stays the phone contract.
				containerVariant="wide"
			>
				<SectionHeading
					id={`${baseId}-layers`}
					title="配列とレイヤー"
					description="プラットフォームを選び、次にレイヤーを選びます。キーを選ぶと、tap / hold の分岐と元の構文を表示します。"
				/>
				<div className={bodyStyle}>
					<Panel padding="4" radius="md">
						<div role="tablist" aria-label="プラットフォーム" className={tabListStyle}>
							{data.catalog.platforms.map((entry, index) => {
								const selected = entry.id === platform.id;
								return (
									<button
										key={entry.id}
										ref={(node) => {
											platformTabs.current[index] = node;
										}}
										type="button"
										role="tab"
										id={`${baseId}-platform-${entry.id}`}
										aria-selected={selected}
										aria-controls={`${baseId}-panel-${entry.id}`}
										tabIndex={selected ? 0 : -1}
										className={cx(platformTabStyle, controlMotionClass)}
										onClick={() => selectPlatform(entry)}
										onKeyDown={(event) => onPlatformKeyDown(event, index)}
									>
										{entry.status === 'ready' ? (
											<StateMark kind="ok" size="sm" />
										) : (
											<StateMark kind="unreachable" size="sm" />
										)}
										{entry.label}
										<span className={metaTextStyle}>
											{entry.status === 'ready' ? `${entry.layers.length} layers` : '取得失敗'}
										</span>
									</button>
								);
							})}
						</div>

						<div
							role="tabpanel"
							id={`${baseId}-panel-${platform.id}`}
							aria-labelledby={`${baseId}-platform-${platform.id}`}
							className={css({ marginBlockStart: '4' })}
						>
							{platform.status === 'unavailable' || activeLayer === undefined ? (
								<SafePanel
									title={`${platform.label} の配列を表示できません`}
									message={platform.reason ?? 'このプラットフォームの設定を解析できませんでした。'}
								/>
							) : (
								<div>
									<div
										role="tablist"
										aria-label={`${platform.label} のレイヤー`}
										className={layerTablistStyle}
									>
										{groupedLayers.map((entry) => (
											<div key={entry.group} role="presentation" className={layerGroupStyle}>
												<p aria-hidden="true" className={layerGroupLabelStyle}>
													{GROUP_LABEL[entry.group]}
												</p>
												{entry.layers.map((layer) => {
													const index = flatLayers.indexOf(layer);
													const selected = layer.id === activeLayer.id;
													return (
														<button
															key={layer.id}
															ref={(node) => {
																if (node) layerTabs.current.set(layer.id, node);
																else layerTabs.current.delete(layer.id);
															}}
															type="button"
															role="tab"
															id={`${baseId}-layer-${platform.id}-${layer.id}`}
															aria-selected={selected}
															aria-controls={`${baseId}-layer-panel-${platform.id}`}
															tabIndex={selected ? 0 : -1}
															aria-label={`${layerLabel(layer.id)}（${GROUP_LABEL[layer.group]}）`}
															className={cx(layerTabStyle, controlMotionClass)}
															onClick={() => selectLayer(layer)}
															onKeyDown={(event) => onLayerKeyDown(event, index)}
														>
															{layerLabel(layer.id)}
														</button>
													);
												})}
											</div>
										))}
									</div>

									<div
										role="tabpanel"
										id={`${baseId}-layer-panel-${platform.id}`}
										aria-labelledby={`${baseId}-layer-${platform.id}-${activeLayer.id}`}
										className={css({ marginBlockStart: '4' })}
									>
										<div className={diagramGridStyle}>
											<div>
												<p className={captionStyle}>{layerCaption(platform, activeLayer)}</p>
												<div className={css({ marginBlockStart: '3' })}>
													<KeyboardDiagram
														platform={platform}
														layer={activeLayer}
														selectedIndex={selectedIndex}
														onSelect={setSelectedIndex}
													/>
												</div>
											</div>
											<KeyDetail
												platform={platform}
												layer={activeLayer}
												selectedIndex={selectedIndex}
											/>
										</div>
									</div>
								</div>
							)}
						</div>
					</Panel>

					{/* Freshness record: the 主役 panel's caption, below it
					    (protected fact — visible in every state). */}
					<div className={statusStripStyle}>
						<StateMark kind={data.freshness === 'fresh' ? 'ok' : 'degraded'} size="sm" />
						<p className={statusTextStyle}>
							{data.freshness === 'fresh'
								? '公開リポジトリから取得した時点の内容を表示しています。ページはリクエスト時に外部へアクセスしません。'
								: `最終同期から ${data.ageDays} 日経過しています。表示は取得時点の内容で、現在の設定と異なる可能性があります。`}
						</p>
						<p className={metaTextStyle}>
							{formatDate(data.syncedAt)} 同期 / {data.manifest.sources.length} sources
						</p>
					</div>

					{data.catalog.warnings.length > 0 ? (
						<div>
							<p className={metaTextStyle}>解析メモ</p>
							<Stack as="ul" gap="1" className={warningListStyle}>
								{data.catalog.warnings.map((warning) => (
									<li key={warning}>{warning}</li>
								))}
							</Stack>
						</div>
					) : null}
				</div>
			</PageSection>

			<PageSection labelledBy={`${baseId}-how`} containerVariant="wide">
				<SectionHeading
					id={`${baseId}-how`}
					title="二段階で決まる"
					description="macOS は OS 側のキー差し替えと Kanata のレイヤーが直列に重なります。Windows は Kanata の入力順そのものを表示します。"
				/>
				<div className={bodyStyle}>
					<Grid columns={2} gap="4">
						{data.catalog.platforms.map((entry) => (
							<PlatformFlow key={entry.id} platform={entry} />
						))}
					</Grid>
				</div>
			</PageSection>

			{platform.status === 'ready' && platform.hidutil ? (
				<PageSection labelledBy={`${baseId}-hidutil`} containerVariant="wide">
					<SectionHeading
						id={`${baseId}-hidutil`}
						title="macOS のベース差し替え"
						description="hidutil は物理キーの出力を先に変えます。Kanata はその後の入力をレイヤーで解釈します。"
					/>
					<div className={bodyStyle}>
						<p className={captionStyle}>{platform.hidutil.note}</p>
						{/* Issue #1298 — the raw mapping table is reference
						    detail, not the page's story: it folds behind a
						    disclosure so the diagram-led reading order is
						    not interrupted by 100+ spec rows. */}
						<Disclosure
							summary={`hidutil UserKeyMapping の全対応（${platform.hidutil.mappings.length} 件）`}
						>
							<ScrollRegion label="hidutil UserKeyMapping の対応表。横にスクロールできます。">
								<table className={tableStyle}>
									<caption>
										hidutil UserKeyMapping（{platform.hidutil.mappings.length} 件、元の JSON の順）
									</caption>
									<thead>
										<tr>
											<th scope="col">物理キー</th>
											<th scope="col">置き換え後</th>
											<th scope="col">src usage</th>
											<th scope="col">dst usage</th>
										</tr>
									</thead>
									<tbody>
										{platform.hidutil.mappings.map((mapping) => (
											<tr key={`${mapping.fromUsage}-${mapping.toUsage}`}>
												<td>{mapping.fromKey}</td>
												<td>{mapping.toKey}</td>
												<td>
													<code>0x{mapping.fromUsage.toString(16)}</code>
												</td>
												<td>
													<code>0x{mapping.toUsage.toString(16)}</code>
												</td>
											</tr>
										))}
									</tbody>
								</table>
							</ScrollRegion>
						</Disclosure>
					</div>
				</PageSection>
			) : null}

			<PageSection labelledBy={`${baseId}-sources`} containerVariant="wide">
				<SectionHeading
					id={`${baseId}-sources`}
					title="出典と同期"
					description="取得時点の pc-setup の版と、そのインストーラーが指定する Kanata 設定の版を分けて表示します。"
				/>
				<div className={bodyStyle}>
					<Panel padding="4">
						<AdoptionCallout manifest={data.manifest} />
					</Panel>
					{/* Issue #1298 — the per-source table is provenance
					    detail: it folds behind a disclosure. The adoption
					    callout above already states the decision a reader
					    needs (which ref is adopted, by whom). */}
					<Disclosure summary={`出典と最終同期の一覧（${data.manifest.sources.length} sources）`}>
						<ScrollRegion label="出典と最終同期の一覧。横にスクロールできます。">
							<table className={tableStyle}>
								<caption>
									{syncedLine(data.syncedAt)} / stale 判定 {data.staleAfterDays} 日
								</caption>
								<thead>
									<tr>
										<th scope="col">用途</th>
										<th scope="col">repository</th>
										<th scope="col">ref</th>
										<th scope="col">path</th>
										<th scope="col">取得日</th>
									</tr>
								</thead>
								<tbody>
									{data.manifest.sources.map((source) => (
										<tr key={source.id}>
											<td>
												{source.platform === 'macos'
													? 'macOS'
													: source.platform === 'windows'
														? 'Windows'
														: '採用 ref'}
												<br />
												<span className={metaTextStyle}>
													{source.role === 'repository-latest'
														? '取得時点の pc-setup'
														: 'pc-setup が指定した版'}
												</span>
											</td>
											<td>
												{/* Issue #887: this anchor used to be recognised by
												    the browser's link colour. The platform ink is
												    achromatic now, so the underline is what says
												    "this cell links to the source file". */}
												<TextLink
													href={`https://github.com/${source['repository']}/blob/${source.ref}/${source.path}`}
													rel="noreferrer"
												>
													{source['repository']}
												</TextLink>
											</td>
											<td>
												<code title={source.ref}>{shortRef(source.ref)}</code>
											</td>
											<td>
												<code>{source.path}</code>
											</td>
											<td>{formatDate(source.fetchedAt)}</td>
										</tr>
									))}
								</tbody>
							</table>
						</ScrollRegion>
					</Disclosure>
					<p className={calloutStyle}>
						同期はローカルのスケジューラまたは release 手順で実行します。ページの表示時に GitHub
						へ問い合わせることはありません。壊れた
						source、未対応の構文、キー数の不一致は、そのプラットフォームだけを安全な状態に落とします。
					</p>
				</div>
			</PageSection>
		</div>
	);
}

function SafePanel({ title, message }: { title: string; message: string }) {
	return (
		// `role="status"` announces the state change textually. `<output>`
		// is phrasing content, and this panel contains block paragraphs.
		// The block itself is a Panel (DS-3 §4.4 state block, Issue #1526);
		// `variant="subtle"` separates it from the page by FILL.
		// biome-ignore lint/a11y/useSemanticElements: the panel contains block content, so a div with role=status is the right element.
		<Panel variant="subtle" padding="4" role="status" className={safePanelLayoutStyle}>
			<StateMark kind="unreachable" size="sm" />
			<div>
				<p className={css(titleHeadingLg)}>{title}</p>
				<p className={captionStyle}>{message}</p>
			</div>
		</Panel>
	);
}

function KeyboardPageUnavailable({
	data,
}: {
	data: Extract<KeyboardPageData, { status: 'unavailable' }>;
}) {
	return (
		<PageSection>
			<div className={bodyStyle}>
				<SafePanel title="現在、配列を表示できません" message={data.message} />
				<p className={captionStyle}>
					同期マニフェストの検証に失敗したため、古い、または不完全なデータを現在の設定として表示しません。診断コードのみ記録しています。
				</p>
				<Stack as="ul" gap="1" className={noteListStyle}>
					{data.detailCodes.map((code) => (
						<li key={code}>
							<code>{code}</code>
						</li>
					))}
				</Stack>
			</div>
		</PageSection>
	);
}

function PlatformFlow({ platform }: { platform: KeyboardPlatform }) {
	const isMac = platform.id === 'macos';
	const ready = platform.status === 'ready';
	// Counts come from the parsed platform, not from prose. A source
	// change that adds or removes a layer must not leave a stale
	// number here, and an unparseable platform must not present the
	// diagram it failed to parse as a normal step list.
	const steps = !ready
		? []
		: isMac
			? [
					'物理キー（US ANSI）',
					`hidutil — ${platform.hidutil?.mappings.length ?? 0} 個のキー出力を大西配列の土台へ差し替え`,
					`Kanata — ${platform.layers.length} レイヤーを tap / hold で切り替え`,
					'Space 長押し → HUB / Shift 長押し → 記号',
				]
			: [
					`ChgKey 後の入力（${platform.defsrc.length} キー）`,
					'Kanata — defsrc の入力順をそのまま表示',
					'入力名 caps で大西 / QWERTY を切り替え',
					`Kanata — ${platform.layers.length} レイヤー（入力名 f1 を押している間は extra、Space 長押しで HUB）`,
				];

	return (
		<Panel variant="surface" padding="4" radius="md" className={flowCardStyle}>
			<p className={flowTitleStyle}>
				<StateMark kind={ready ? 'ok' : 'unreachable'} size="sm" />
				{platform.label}
				<Badge tone="neutral">{platform.layout}</Badge>
			</p>
			{ready ? (
				<Stack as="ol" gap="0" className={cx(listResetClassName, flowRailStyle)}>
					{steps.map((step) => (
						<li key={step}>{step}</li>
					))}
				</Stack>
			) : (
				<p className={captionStyle}>
					{platform.reason ??
						'このプラットフォームの設定を解析できなかったため、手順を表示できません。'}
				</p>
			)}
			{platform.notes.length > 0 ? (
				<Stack as="ul" gap="1" className={noteListStyle}>
					{platform.notes.map((note) => (
						<li key={note}>{note}</li>
					))}
				</Stack>
			) : null}
		</Panel>
	);
}

function AdoptionCallout({
	manifest,
}: {
	manifest: Extract<KeyboardPageData, { status: 'ready' }>['manifest'];
}) {
	return (
		<Stack as="ul" gap="3" className={listResetClassName}>
			{manifest.adoptions.map((adoption) => {
				const config = manifest.sources.find((source) => source.id === adoption.sourceId);
				const installer = manifest.sources.find(
					(source) => source.id === adoption.declaredBySourceId,
				);
				if (!config || !installer) return null;
				return (
					<li key={adoption.sourceId} className={calloutStyle}>
						<strong>{config.platform === 'macos' ? 'macOS' : 'Windows'}</strong> {adoption.note}
						<br />
						設定: <code>{config.path}</code> <code title={config.ref}>{shortRef(config.ref)}</code>
						<br />
						指定元: <code>{installer.path}</code>{' '}
						<code title={installer.ref}>{shortRef(installer.ref)}</code>
					</li>
				);
			})}
		</Stack>
	);
}

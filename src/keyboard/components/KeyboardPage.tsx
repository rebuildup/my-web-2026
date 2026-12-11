import { useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { css } from '../../../styled-system/css';
import { ScrollRegion } from '../../editorial/blocks/table.tsx';
import { PageHero } from '../../editorial/primitives/blocks/PageHero.tsx';
import { PageSection } from '../../editorial/primitives/blocks/PageSection.tsx';
import { SectionHeading } from '../../editorial/primitives/blocks/SectionHeading.tsx';
import { Badge } from '../../editorial/primitives/controls/Badge.tsx';
import { Disclosure } from '../../editorial/primitives/controls/Disclosure.tsx';
import { StateMark } from '../../editorial/primitives/feedback/StateMark.tsx';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Stack, listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { Grid } from '../../editorial/primitives/layout/Grid.tsx';
import { focusRing, vStackGap2 } from '../../editorial/primitives/type/shared-styles.ts';
import {
	CueTag,
	FilmFramePlate,
	PerforationRails,
	ScreeningLegend,
} from '../../editorial/screening';
import { formatDate, layerLabel, shortRef } from '../format';
import { KEYBOARD_DEFAULT_LAYER } from '../types';
import type {
	KeyboardLayer,
	KeyboardLayerGroup,
	KeyboardPageData,
	KeyboardPlatform,
	KeyboardPlatformId,
} from '../types';
import { KeyDetail, KeyboardDiagram, layerCaption, syncedLine } from './KeyboardDiagram';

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
 * diagram is a focusable horizontal scroll region below 710px, so a
 * phone keeps the key caps legible instead of shrinking six rows into
 * 320px. There is no motion at all.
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

const heroInnerStyle = css({
	display: 'flex',
	flexDirection: 'column',
	alignItems: 'flex-start',
	gap: '5',
	maxWidth: '52rem',
});

const eyebrowStyle = css({
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.08em',
	textTransform: 'uppercase',
	// Issue #887: `text.accent` is the LINK ink now, and this eyebrow is
	// not a link. It keeps plain ink and no underline — an underline
	// here would advertise an anchor that does not exist.
	color: 'text.default',
});

const titleStyle = css({
	margin: '0',
	fontFamily: 'heading',
	fontSize: { base: '3xl', md: '5xl' },
	fontWeight: '700',
	lineHeight: '1.15',
	letterSpacing: '-0.02em',
	color: 'text.default',
});

const leadStyle = css({
	margin: '0',
	fontSize: { base: 'md', md: 'lg' },
	lineHeight: '1.75',
	color: 'text.muted',
	textWrap: 'pretty',
});

const factRowStyle = css({
	display: 'flex',
	flexWrap: 'wrap',
	gap: '2',
});

const bodyStyle = css({
	marginBlockStart: '6',
	display: 'flex',
	flexDirection: 'column',
	gap: '5',
});

const statusStripStyle = css({
	display: 'flex',
	flexDirection: { base: 'column', md: 'row' },
	alignItems: { base: 'flex-start', md: 'center' },
	gap: '3',
	padding: '4',
	borderRadius: 'md',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	backgroundColor: 'bg.surface',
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

const flowCardStyle = css({
	display: 'flex',
	flexDirection: 'column',
	gap: '3',
	padding: '5',
	borderRadius: 'md',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	backgroundColor: 'bg.surface',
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

const reelTagStyle = css({
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'xs',
	fontWeight: '500',
	letterSpacing: '0.14em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

const flowStepStyle = css({
	display: 'flex',
	gap: '2',
	alignItems: 'baseline',
	fontSize: 'sm',
	lineHeight: '1.6',
	color: 'text.default',
});

const flowIndexStyle = css({
	fontFamily: 'mono',
	fontSize: 'xs',
	// Issue #887: a step index, not a link — same rule as the hero
	// eyebrow above: `text.accent` is reserved for real anchors.
	color: 'text.default',
	minWidth: '1.5rem',
});

const noteListStyle = css({
	margin: '0',
	paddingInlineStart: '4',
	fontSize: 'xs',
	lineHeight: '1.6',
	color: 'text.muted',
});

const tabListStyle = css({
	display: 'flex',
	flexWrap: 'wrap',
	gap: '2',
});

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

const layerTablistStyle = css(vStackGap2);

const layerGroupStyle = css({
	display: 'flex',
	flexWrap: 'wrap',
	alignItems: 'center',
	gap: '2',
});

const layerGroupLabelStyle = css({
	margin: '0',
	minWidth: '4.5rem',
	fontFamily: 'mono',
	fontSize: 'xs',
	color: 'text.muted',
});

const layerTabStyle = css({
	appearance: 'none',
	minHeight: '10',
	paddingInline: '3',
	paddingBlock: '2',
	borderRadius: 'sm',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	backgroundColor: 'bg.canvas',
	color: 'text.default',
	fontFamily: 'sans',
	fontSize: 'sm',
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
	// diagram's own region. `e2e/keyboard.spec.ts` asserts that the
	// document does not scroll horizontally at 390px.
	gridTemplateColumns: { base: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 21rem' },
	gap: '5',
	alignItems: 'start',
});

const captionStyle = css({
	margin: '0',
	fontSize: 'sm',
	lineHeight: '1.6',
	color: 'text.muted',
});

const safePanelStyle = css({
	display: 'flex',
	alignItems: 'flex-start',
	gap: '3',
	padding: '5',
	borderRadius: 'md',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.strong',
	backgroundColor: 'bg.surface',
});

const tableWrapStyle = css({
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	borderRadius: 'md',
});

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

const calloutStyle = css({
	margin: '0',
	padding: '4',
	borderRadius: 'md',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	backgroundColor: 'bg.subtle',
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
			{/* Issue #1341 — the keyboard diagram IS the protagonist, so
			    the ready state opens on a poster of the default
			    platform/layer instead of the text-only PageHero. The
			    poster's keys are spans, not buttons: selection stays in
			    the 「配列とレイヤー」 section below. States without a
			    drawable catalog keep the statement hero — there is no
			    diagram to protagonist. */}
			{data.status === 'ready' ? (
				<KeyboardHero data={data} baseId={baseId} />
			) : (
				<StatementHero baseId={baseId} />
			)}
			{data.status === 'ready' ? (
				<KeyboardPageReady data={data} baseId={baseId} />
			) : (
				<KeyboardPageUnavailable data={data} />
			)}
		</main>
	);
}

/**
 * The hero's poster target: the same default the interactive section
 * opens on (macOS when it parsed, else the first ready platform; the
 * base layer when present, else the first layer). `null` when no
 * platform can draw a diagram — the caller then keeps the statement
 * hero.
 */
function heroTarget(data: Extract<KeyboardPageData, { status: 'ready' }>) {
	const ready = data.catalog.platforms.filter((platform) => platform.status === 'ready');
	const platform = ready.find((candidate) => candidate.id === 'macos') ?? ready[0];
	if (platform === undefined) return null;
	const layer =
		platform.layers.find((candidate) => candidate.id === KEYBOARD_DEFAULT_LAYER) ??
		platform.layers[0];
	if (layer === undefined) return null;
	return { platform, layer };
}

/**
 * The statement hero — kept for the states that have no drawable
 * catalog (unavailable / no platform / a ready catalog with no layer
 * to poster). The copy is the pre-#1341 hero verbatim.
 */
function StatementHero({ baseId }: { baseId: string }) {
	return (
		<PageHero
			labelledBy={`${baseId}-title`}
			eyebrow="/keyboard · input"
			title={PAGE_TITLE}
			description="大西配列を土台にした macOS / Windows のキーボード設定を、実際のキー位置に沿って表示します。macOS の hidutil によるベース差し替えと、Kanata のレイヤーを分けて扱い、Space 長押しや Shift 長押しで変わる操作も確認できます。"
			asideLabel="Scope"
			aside={
				<div className={factRowStyle}>
					<Badge tone="neutral">大西配列 + QWERTY</Badge>
					<Badge tone="neutral">macOS: hidutil + Kanata</Badge>
					<Badge tone="neutral">Windows: Kanata</Badge>
				</div>
			}
		/>
	);
}

function KeyboardHero({
	data,
	baseId,
}: {
	data: Extract<KeyboardPageData, { status: 'ready' }>;
	baseId: string;
}) {
	const target = heroTarget(data);
	if (target === null) {
		return <StatementHero baseId={baseId} />;
	}
	const { platform, layer } = target;
	return (
		<PageSection rhythm="hero" labelledBy={`${baseId}-title`}>
			<div className={heroInnerStyle}>
				<p className={eyebrowStyle}>/keyboard · input</p>
				<h1 id={`${baseId}-title`} className={titleStyle}>
					{PAGE_TITLE}
				</h1>
				<p className={leadStyle}>
					大西配列を土台にした macOS / Windows
					のキーボード設定を、実際のキー位置に沿って表示します。macOS の hidutil
					によるベース差し替えと、Kanata のレイヤーを分けて扱い、Space 長押しや Shift
					長押しで変わる操作も確認できます。
				</p>
				<div className={factRowStyle}>
					<Badge tone="neutral">大西配列 + QWERTY</Badge>
					<Badge tone="neutral">macOS: hidutil + Kanata</Badge>
					<Badge tone="neutral">Windows: Kanata</Badge>
				</div>
			</div>
			{/* The poster: the default platform + base layer drawn at full
			    measure. `poster` keys are spans — the hero teaches what the
			    page IS; the section below stays the instrument. */}
			<div className={css({ marginBlockStart: '8' })}>
				{/* Issue #1266 design expansion — the booth's cue marker
				    over the poster: this is the control panel's title
				    card, not a generic diagram. */}
				<CueTag
					index={0}
					label="Booth poster"
					timecodeSeed={55}
					className={css({ marginBlockEnd: '3' })}
				/>
				<p className={captionStyle}>
					{layerCaption(platform, layer)}
					レイヤーの切り替えとキーごとの詳細は「配列とレイヤー」セクションで確認できます。
				</p>
				{/* The poster is the booth monitor: the key map sits
				    inside a film-frame plate with its own timecode
				    (Issue #1266 design expansion). */}
				<FilmFramePlate timecodeSeed={56} className={css({ marginBlockStart: '3', padding: '4' })}>
					<KeyboardDiagram
						platform={platform}
						layer={layer}
						selectedIndex={null}
						onSelect={() => {}}
						poster
					/>
				</FilmFramePlate>
			</div>
		</PageSection>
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
			{/* Issue #1166 — the sync status is a supporting band (the
			    page's freshness record), and the source list at the end is
			    the last statement. Issue #1298 promoted the diagram
			    section directly under this band: the keyboard drawing is
			    the page's best visual asset and was buried under the
			    spec tables, so it now leads the reading order. */}
			<PageSection separator label="同期状態" tone="sunken">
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
			</PageSection>

			<PageSection separator labelledBy={`${baseId}-layers`} id="keyboard-layers">
				{/* Issue #1266 design expansion — the instrument section
				    is the booth's main cue. */}
				<CueTag
					index={1}
					label="Booth"
					timecodeSeed={57}
					className={css({ marginBlockEnd: '4' })}
				/>
				<SectionHeading
					id={`${baseId}-layers`}
					eyebrow="01 — layers"
					title="配列とレイヤー"
					description="プラットフォームを選び、次にレイヤーを選びます。キーを選ぶと、tap / hold の分岐と元の構文を表示します。"
				/>
				<div className={bodyStyle}>
					<div>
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
										className={platformTabStyle}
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
							className={css({ marginBlockStart: '5' })}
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
															className={layerTabStyle}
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
										className={css({ marginBlockStart: '5' })}
									>
										{/* The live diagram + key detail are the
										    booth console: framed like the poster
										    above (Issue #1266 design expansion). */}
										<FilmFramePlate timecodeSeed={58} className={css({ padding: '4' })}>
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
												<div className={css({ minWidth: '0' })}>
													{/* Issue #1266 design-expansion round 2 —
															    the detail panel is the "close-up
															    shot": the legend names the framing
															    the way a programme notes which
															    take of the key is on screen. */}
													<p className={css({ margin: '0', marginBlockEnd: '2' })}>
														<ScreeningLegend>Close-up — key detail</ScreeningLegend>
													</p>
													<KeyDetail
														platform={platform}
														layer={activeLayer}
														selectedIndex={selectedIndex}
													/>
												</div>
											</div>
										</FilmFramePlate>
									</div>
								</div>
							)}
						</div>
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

			<PageSection separator labelledBy={`${baseId}-how`} tone="sunken">
				{/* Issue #1266 design-expansion round 2 (g03 review) —
				    the mechanism section is the programme's two-reel
				    comparison: each platform's signal path runs as its
				    own reel between sprocket rails. */}
				<CueTag
					index={2}
					label="Two reels"
					timecodeSeed={59}
					className={css({ marginBlockEnd: '4' })}
				/>
				<SectionHeading
					id={`${baseId}-how`}
					eyebrow="02 — mechanism"
					title="二段階で決まる"
					description="macOS は OS 側のキー差し替えと Kanata のレイヤーが直列に重なります。Windows は Kanata の入力順そのものを表示します。"
				/>
				<div className={bodyStyle}>
					<PerforationRails>
						<Grid columns={2} gap="4">
							{data.catalog.platforms.map((entry, index) => (
								<PlatformFlow
									key={entry.id}
									platform={entry}
									reel={index === 0 ? 'REEL A' : 'REEL B'}
								/>
							))}
						</Grid>
					</PerforationRails>
				</div>
			</PageSection>

			{platform.status === 'ready' && platform.hidutil ? (
				<PageSection separator labelledBy={`${baseId}-hidutil`}>
					{/* Issue #1266 design-expansion round 2 — the
					    reference tables are the archive reels: each
					    opens with the booth's cue. */}
					<CueTag
						index={3}
						label="Hidutil"
						timecodeSeed={60}
						className={css({ marginBlockEnd: '4' })}
					/>
					<SectionHeading
						id={`${baseId}-hidutil`}
						eyebrow="03 — hidutil"
						title="macOS のベース差し替え"
						description="hidutil は物理キーの出力を先に変えます。Kanata はその後の入力をレイヤーで解釈します。"
					/>
					<div className={bodyStyle}>
						<p className={captionStyle}>{platform.hidutil.note}</p>
						{/* Issue #1298 — the raw mapping table is reference
						    detail, not the page's story: it folds behind a
						    disclosure so the diagram-led reading order is
						    not interrupted by 100+ spec rows. Issue #1266
						    round 2 — the folded record sits on a film
						    frame plate like the console above. */}
						<FilmFramePlate timecodeSeed={61} className={css({ padding: '4' })}>
							<Disclosure
								summary={`hidutil UserKeyMapping の全対応（${platform.hidutil.mappings.length} 件）`}
							>
								<ScrollRegion
									label="hidutil UserKeyMapping の対応表。横にスクロールできます。"
									className={tableWrapStyle}
								>
									<table className={tableStyle}>
										<caption>
											hidutil UserKeyMapping（{platform.hidutil.mappings.length} 件、元の JSON
											の順）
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
						</FilmFramePlate>
					</div>
				</PageSection>
			) : null}

			<PageSection separator labelledBy={`${baseId}-sources`} tone="raised">
				{/* Issue #1266 design-expansion round 2 — the provenance
				    record is the programme's closing credits reel. */}
				<CueTag
					index={4}
					label="Credits"
					timecodeSeed={62}
					className={css({ marginBlockEnd: '4' })}
				/>
				<SectionHeading
					id={`${baseId}-sources`}
					eyebrow="04 — provenance"
					title="出典と同期"
					description="表示しているのは公開リポジトリの特定 commit から取得したバイト列です。採用元と最新 head を分けて記録します。"
				/>
				<div className={bodyStyle}>
					<AdoptionCallout manifest={data.manifest} />
					{/* Issue #1298 — the per-source table is provenance
					    detail: it folds behind a disclosure. The adoption
					    callout above already states the decision a reader
					    needs (which ref is adopted, by whom). */}
					<Disclosure summary={`出典と最終同期の一覧（${data.manifest.sources.length} sources）`}>
						<ScrollRegion
							label="出典と最終同期の一覧。横にスクロールできます。"
							className={tableWrapStyle}
						>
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
														? 'repository latest'
														: 'pc-setup adopted'}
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
		// biome-ignore lint/a11y/useSemanticElements: the panel contains block content, so a div with role=status is the right element.
		<div className={safePanelStyle} role="status">
			<StateMark kind="unreachable" size="sm" />
			<div>
				<p
					className={css({
						margin: '0',
						fontFamily: 'heading',
						fontSize: 'lg',
						fontWeight: '700',
						color: 'text.default',
					})}
				>
					{title}
				</p>
				<p className={captionStyle}>{message}</p>
			</div>
		</div>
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

function PlatformFlow({
	platform,
	reel,
}: {
	platform: KeyboardPlatform;
	/** The reel marker the mechanism section assigns this platform's signal path. */
	reel: string;
}) {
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
					'大西 / QWERTY を caps で切り替え',
					`Kanata — ${platform.layers.length} レイヤー（F1 長押し → extra）`,
				];

	return (
		<div className={flowCardStyle}>
			{/* Issue #1266 design-expansion round 2 — the reel marker
			    names which "print" of the signal path this card is,
			    so the two platforms read as a comparison, not a list. */}
			<p className={reelTagStyle}>{reel}</p>
			<p className={flowTitleStyle}>
				<StateMark kind={ready ? 'ok' : 'unreachable'} size="sm" />
				{platform.label}
				<Badge tone="neutral">{platform.layout}</Badge>
			</p>
			{ready ? (
				<Stack as="ol" gap="2" className={listResetClassName}>
					{steps.map((step, index) => (
						<li key={step} className={flowStepStyle}>
							<span className={flowIndexStyle} aria-hidden="true">
								{String(index + 1).padStart(2, '0')}
							</span>
							<span>{step}</span>
						</li>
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
		</div>
	);
}

function AdoptionCallout({
	manifest,
}: {
	manifest: Extract<KeyboardPageData, { status: 'ready' }>['manifest'];
}) {
	const adopted = manifest.sources.find((source) => source.id === manifest.adoption.sourceId);
	const installed = manifest.sources.find(
		(source) => source.id === manifest.adoption.declaredBySourceId,
	);
	return (
		<p className={calloutStyle}>
			<strong>採用 status:</strong>{' '}
			{adopted ? `${adopted['repository']}/${adopted.path}` : manifest.adoption.sourceId} は{' '}
			<code>{shortRef(manifest.adoption.declaredRef)}</code> を採用しています
			{installed ? `（${installed.id} が宣言）` : ''}。 {manifest.adoption.note}
		</p>
	);
}

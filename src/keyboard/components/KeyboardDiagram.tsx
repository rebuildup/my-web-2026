import { css, cx } from '../../../styled-system/css';
import { ScrollRegion } from '../../editorial/blocks/table.tsx';
import { Panel } from '../../editorial/primitives/feedback/Panel.tsx';
import { StateMark } from '../../editorial/primitives/feedback/StateMark.tsx';
import {
	eyebrowMonoXsReset,
	focusRing,
	inlineIconRow,
} from '../../editorial/primitives/type/shared-styles.ts';
import { actionDescription, actionLabel, actionRaw, formatDate, layerLabel } from '../format.ts';
import { resolveGeometry } from '../geometry.ts';
import type { KeyboardAction, KeyboardLayer, KeyboardPlatform } from '../types.ts';

/**
 * Key-position diagram for one platform + layer.
 *
 * The diagram is a real position grid: rows keep the source's key
 * order, each key is a button, and the selected key is the one whose
 * full action is shown below. The drawing's natural width is ~572px
 * (measured, both platforms): on the wide canvas's ~584px diagram
 * column the WHOLE figure is visible at PC 1280 next to the key
 * detail rail, and the horizontal scroll region only engages below
 * that — a phone keeps the key caps legible at their full size by
 * scrolling the diagram's own region instead of shrinking the rows
 * into 320px. There is no page-level horizontal overflow at any
 * width.
 *
 * No motion is used. The only state change is colour.
 */

export interface KeyboardDiagramProps {
	readonly platform: KeyboardPlatform;
	readonly layer: KeyboardLayer;
	readonly selectedIndex: number | null;
	readonly onSelect: (index: number) => void;
}

const scrollChromeStyle = css({
	paddingBlockEnd: '2',
	// The primitive owns the scroll declaration; this only adds the
	// focus ring the keyboard user sees when the region is reached.
	_focusVisible: focusRing,
});

const canvasStyle = css({
	// `max-content` + the `--kb-unit` custom property. The drawing's
	// natural width follows the key unit (42px at phone width → ~682px
	// macOS / ~699px Windows; 33px from `lg` → ~552px / ~564px). The
	// unit steps down where the 2-column grid engages, so the WHOLE
	// figure is visible at PC 1280 next to the key detail rail with no
	// display-frame clipping (round-4 audit finding); below that the
	// labelled `ScrollRegion` owns the overflow — the phone contract,
	// asserted by `browser/pages/keyboard.spec.ts` (document overflow
	// ≤ 1, diagram region overflow > 0 at 390px). `max-content` keeps
	// the canvas the scroll unit — rows never overflow their own box,
	// so every key stays reachable when the region scrolls.
	'--kb-unit': { base: '42px', lg: '33px' },
	minWidth: 'max-content',
	display: 'flex',
	flexDirection: 'column',
	gap: '1.5',
	paddingBlock: '1',
});

const rowStyle = css({
	display: 'flex',
	justifyContent: 'center',
	gap: '1',
});

const keyStyle = css({
	appearance: 'none',
	display: 'flex',
	flexDirection: 'column',
	alignItems: 'flex-start',
	justifyContent: 'space-between',
	minHeight: '13',
	padding: '1.5',
	borderRadius: 'sm',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	backgroundColor: 'bg.canvas',
	color: 'text.default',
	cursor: 'pointer',
	textAlign: 'left',
	fontFamily: 'sans',
	_hover: {
		borderColor: 'border.strong',
		backgroundColor: 'bg.surface',
	},
	_focusVisible: focusRing,
	'&[aria-pressed="true"]': {
		borderColor: 'border.strong',
		backgroundColor: 'accent.surface',
	},
});

const capStyle = css({
	fontSize: 'xs',
	fontWeight: '600',
	lineHeight: '1.2',
	color: 'text.muted',
	whiteSpace: 'nowrap',
});

const actionStyle = css({
	fontSize: 'xs',
	lineHeight: '1.25',
	color: 'text.default',
	overflowWrap: 'anywhere',
});

const mutedActionStyle = css({
	color: 'text.muted',
});

// Issue #887: a failure reads as ink, so a hue can no longer say
// "this key emits nothing". The state is carried by the ✕
// GLYPH the cap renders and by the sentence the key-detail panel shows
// (`format.ts#actionDescription` → 「この位置では入力を出力しません」),
// which now also carries a StateMark. The label itself stays in full
// ink, one weight heavier than a normal action, so the block reads as
// deliberate rather than as a faded key.
const blockedActionStyle = css({
	color: 'text.default',
	fontWeight: '700',
});

function actionTone(action: KeyboardAction): string | undefined {
	if (action.kind === 'transparent') return mutedActionStyle;
	if (action.kind === 'blocked') return blockedActionStyle;
	return undefined;
}

export function KeyboardDiagram({
	platform,
	layer,
	selectedIndex,
	onSelect,
}: KeyboardDiagramProps) {
	const geometry = resolveGeometry(platform.id, platform.defsrc);
	if (geometry === null) {
		return (
			<p className={css({ color: 'text.muted', fontSize: 'sm' })}>
				キー数が表示モデルと一致しないため、配列図を表示できません。
			</p>
		);
	}

	let index = 0;
	return (
		<div>
			<ScrollRegion
				label={`${platform.label} ${layer.label} のキー配置。横にスクロールできます。`}
				className={scrollChromeStyle}
			>
				<div className={canvasStyle}>
					{geometry.rows.map((row, rowIndex) => {
						const keys = layer.keys.slice(index, index + row.caps.length);
						const start = index;
						index += row.caps.length;
						return (
							<div
								// biome-ignore lint/suspicious/noArrayIndexKey: rows are positional by construction.
								key={`row-${rowIndex}`}
								className={rowStyle}
							>
								{row.caps.map((cap, columnIndex) => {
									const keyIndex = start + columnIndex;
									const action = keys[columnIndex];
									if (action === undefined) return null;
									const selected = selectedIndex === keyIndex;
									return (
										<button
											key={`key-${keyIndex}`}
											type="button"
											aria-pressed={selected}
											data-keyboard-key={cap}
											onClick={() => onSelect(keyIndex)}
											className={keyStyle}
											// The key unit is a CSS custom property, not a
											// literal: `42px` at phone width (touch caps),
											// `33px` from `lg` so the WHOLE figure fits the
											// ~584px diagram column at PC 1280 next to the
											// key detail rail (round-4 audit finding — the
											// old fixed 42px unit + 710px floor clipped the
											// right-hand keys behind the display frame).
											style={{ width: `calc(var(--kb-unit) * ${row.widths[columnIndex]})` }}
										>
											<span className={capStyle}>{cap}</span>
											<span className={cx(actionStyle, actionTone(action))}>
												{actionLabel(action, platform.id)}
											</span>
										</button>
									);
								})}
							</div>
						);
					})}
				</div>
			</ScrollRegion>
			<p
				className={css({
					display: { base: 'block', md: 'none' },
					margin: '0',
					marginBlockStart: '2',
					fontSize: 'xs',
					color: 'text.muted',
				})}
			>
				横にスクロールできます。キーをタップすると詳細を表示します。
			</p>
		</div>
	);
}

export interface KeyDetailProps {
	readonly platform: KeyboardPlatform;
	readonly layer: KeyboardLayer;
	readonly selectedIndex: number | null;
}

// Issue #1526 (DS-3 §4.4): the detail rail hosts the live selection
// state of the interactive diagram — a state block, so it renders as
// a `Panel` (`variant="surface"` + `frame`), never a hand-assembled
// border + fill + radius combo. `aria-live` and `data-keyboard-detail`
// stay on a plain wrapper (the Panel passes through only `role` /
// `aria-busy` / `data-*`).
const detailShellStyle = css({
	display: 'flex',
	flexDirection: 'column',
	gap: '3',
	minHeight: '40',
});

const detailLabelStyle = css(eyebrowMonoXsReset);

const detailValueStyle = css({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'sm',
	lineHeight: '1.6',
	color: 'text.default',
	overflowWrap: 'anywhere',
});

const codeStyle = css({
	fontFamily: 'mono',
	fontSize: 'xs',
	backgroundColor: 'bg.subtle',
	paddingInline: '1.5',
	paddingBlock: '0.5',
	borderRadius: 'sm',
	color: 'text.default',
	overflowWrap: 'anywhere',
});

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
	return (
		<div>
			<p className={detailLabelStyle}>{label}</p>
			<div className={detailValueStyle}>{children}</div>
		</div>
	);
}

function branchSummary(action: KeyboardAction, platform: KeyboardPlatform): string {
	return actionDescription(action, platform.id);
}

export function KeyDetail({ platform, layer, selectedIndex }: KeyDetailProps) {
	const geometry = resolveGeometry(platform.id, platform.defsrc);
	if (selectedIndex === null || geometry === null) {
		return (
			<Panel variant="subtle" padding="4" className={detailShellStyle}>
				<p className={detailLabelStyle}>key detail</p>
				<p className={detailValueStyle}>
					キーを選択すると、その位置のアクション、tap / hold の分岐、alias と元の構文を表示します。
				</p>
			</Panel>
		);
	}

	const action = layer.keys[selectedIndex];
	if (action === undefined) {
		return (
			<Panel variant="subtle" padding="4" className={detailShellStyle}>
				<p className={detailValueStyle}>この位置にはアクションがありません。</p>
			</Panel>
		);
	}

	let rowIndex = 0;
	let columnIndex = 0;
	let offset = 0;
	for (let index = 0; index < geometry.rows.length; index += 1) {
		const row = geometry.rows[index];
		if (row === undefined) break;
		if (selectedIndex < offset + row.caps.length) {
			rowIndex = index;
			columnIndex = selectedIndex - offset;
			break;
		}
		offset += row.caps.length;
	}
	const cap = geometry.caps[selectedIndex] ?? `#${selectedIndex}`;

	return (
		<div aria-live="polite" data-keyboard-detail>
			<Panel variant="subtle" padding="4" className={detailShellStyle}>
				<div>
					<p className={detailLabelStyle}>key detail · {layer.label}</p>
					<p
						className={css({
							margin: '0',
							fontFamily: 'heading',
							fontSize: 'xl',
							fontWeight: '700',
							color: 'text.default',
						})}
					>
						{cap}
					</p>
				</div>

				<DetailRow label="位置">
					第 {rowIndex + 1} 行 / {columnIndex + 1} 列（{platform.layout}・
					{platform.capSource === 'physical' ? '物理キー位置' : 'Kanata 入力順'}）
				</DetailRow>

				<DetailRow label="アクション">
					{action.kind === 'blocked' ? (
						<span className={css(inlineIconRow)}>
							<StateMark kind="unreachable" size="sm" />
							{actionDescription(action, platform.id)}
						</span>
					) : (
						actionDescription(action, platform.id)
					)}
				</DetailRow>

				{action.reference !== undefined ? (
					<DetailRow label="alias">
						<code className={codeStyle}>{action.reference}</code> を展開した結果
					</DetailRow>
				) : null}

				{action.kind === 'tap-hold' ? (
					<>
						<DetailRow label="tap">
							{action.tap ? branchSummary(action.tap, platform) : '未定義'}
						</DetailRow>
						<DetailRow label="hold">
							{action.hold ? branchSummary(action.hold, platform) : '未定義'}
						</DetailRow>
						<DetailRow label="timing">
							tap {action.timing?.tapMs ?? '?'}ms / hold {action.timing?.holdMs ?? '?'}ms
						</DetailRow>
					</>
				) : null}

				{action.kind === 'one-shot' ? (
					<DetailRow label="one-shot">
						{action.timeoutMs ?? '?'}ms 以内の次の入力を{' '}
						{action.action ? actionDescription(action.action, platform.id) : '未定義'}
					</DetailRow>
				) : null}

				<DetailRow label="元の構文">
					<code className={codeStyle}>{actionRaw(action)}</code>
				</DetailRow>

				{action.note !== undefined ? (
					<p className={css({ margin: '0', fontSize: 'xs', color: 'text.muted' })}>
						<StateMark kind="degraded" size="sm" /> 表示のみの構文です（
						{action.note}）。
					</p>
				) : null}
			</Panel>
		</div>
	);
}

/** Layer caption used above the diagram. */
export function layerCaption(platform: KeyboardPlatform, layer: KeyboardLayer): string {
	const base = `${platform.label} の ${layerLabel(layer.id)} レイヤー`;
	if (layer.group === 'base') return `${base}。起動時のベースレイヤー。`;
	if (layer.group === 'hub') return `${base}。Space を長押ししている間だけ有効。`;
	if (layer.group === 'symbols') return `${base}。HUB 内で Shift を長押ししている間だけ有効。`;
	if (layer.group === 'automation') return `${base}。Shift のワンショットで開く操作レイヤー。`;
	if (layer.group === 'mouse') return `${base}。Space / Esc で戻るまで持続するマウスモード。`;
	return `${base}。`;
}

/** Provenance date line used by the status strip. */
export function syncedLine(syncedAt: string): string {
	return `最終同期 ${formatDate(syncedAt)}`;
}

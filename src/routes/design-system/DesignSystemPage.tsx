import type { ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { Cluster, listResetClassName } from '../../editorial/primitives/Flow';
import { PageSection } from '../../editorial/primitives/PageSection';
import { SectionHeading } from '../../editorial/primitives/SectionHeading';
import {
	eyebrowMonoSm,
	focusRing,
	noteMonoSm,
	pageTitle,
} from '../../editorial/primitives/shared-styles';
import { CjkLineBreak } from './sections/CjkLineBreak';
import { ColorSwatches } from './sections/ColorSwatches';
import { Composition } from './sections/Composition';
import { ImageCls } from './sections/ImageCls';
import { InteractiveStates } from './sections/InteractiveStates';
import { ReactionPicker } from './sections/ReactionPicker';
import { SpacingRuler } from './sections/SpacingRuler';
import { StatusAccents } from './sections/StatusAccents';
import { SurfaceTreatments } from './sections/SurfaceTreatments';
import { TableCode } from './sections/TableCode';
import { ToneMatrix } from './sections/ToneMatrix';
import { Typography } from './sections/Typography';
import type { DesignSystemTokenData } from './tokens';

/**
 * DesignSystemPage — `/design-system` route surface (presentation only).
 *
 * Cross-references `src/editorial/colors.md` so the showcase reads
 * as a verifiable companion to the editorial color guide. Both the
 * guide and this page consume the same semantic token layer; the
 * guide documents the contract, this page demonstrates it.
 *
 * Reading order:
 *   - Hero          (page title + intro)
 *   - 01 Color surfaces   three content-classification colour fields
 *                          (design / code / writing), the status row
 *                          that BORROWS a classification colour, the
 *                          ink-only operation row, and the token
 *                          ledger. Colour is the subject here; the
 *                          word, the shape (StateMark) and the
 *                          position carry the meaning.
 *   - 02 Typography        size scale + heading / body / mono families.
 *   - 03 Spacing ruler      page-level beat scale.
 *   - 04 Surface treatments three card-style tiles using primitives.
 *   - — Tone matrix         Issue #1110: the full 8-tone × 7-variant
 *                            `PageSection`/`Panel` surface contract as
 *                            real bands, measured by
 *                            `e2e/design-system-tones.spec.ts`.
 *   - 05 Interactive states default / hover / focus / pressed on `<a>` + `<button>`.
 *                            It also carries the Issue #394 keyboard
 *                            fixture: the shipped reaction picker
 *                            dialog, so its focus trap and its Escape
 *                            hand-back can be measured in a deployment
 *                            without a home consumer API key.
 *   - 06 Status / category  status as shape + word with NO hue (Issue
 *                            #887) and the four content-category marks,
 *                            the only colour this section carries.
 *   - 07 Image / CLS         Issue #486 measurement fixture: the real
 *                            `PortfolioMediaFigure` rendered with
 *                            fixture rows (eager / lazy / placeholder /
 *                            unknown size) so the reserved-box contract
 *                            is measured in a browser instead of
 *                            asserted in prose. See
 *                            `docs/verification/perf/README.md`.
 *   - 08 CJK line-break      ja / zh-Hans / zh-Hant / ko headings and body
 *                            in three opt-in levels, so 禁則処理 and 折り返し
 *                            can be read at narrow widths (Issue #431).
 *   - 09 Table / code        the Issue #407 readability fixture: caption,
 *                            scoped header cells, a keyboard-reachable
 *                            scroll box, in the normal / empty / failure /
 *                            compact states.
 *
 * Section 07 is the only one that composes an obligation other than
 * editorial: it imports the portfolio media component, which is the
 * production element the CLS regression lives in. The import is
 * deliberate and allowed — `routes -> portfolio` is a registered
 * dependency direction (AGENTS.md §3).
 *
 * The interactive section does the same for the home obligation: it
 * imports the shipped reaction picker dialog, the production element
 * the keyboard regression lives in. `routes -> home` is a registered
 * dependency direction (AGENTS.md §3) as well.
 *
 * Each section uses `SectionHeading` with the same editorial spread
 * (4/12 heading cluster + 8/12 body) the home / about / portfolio
 * surfaces share, so the page sits on the same coordinate system as
 * the rest of the public site.
 *
 * The page never references raw palette tokens or hard-codes
 * accent hex values — every color is sourced through the semantic
 * layer so the showcase stays accurate when the palette evolves.
 */
export function DesignSystemPage({ tokenData }: { tokenData: DesignSystemTokenData }) {
	return (
		<>
			<Hero tokenData={tokenData} />
			<main id="design-system-main">
				<ImageSection />
				<StatusSection />
				<InteractiveSection />
				<TableCodeSection />
				<CjkSection />
				<ColorSection tokenData={tokenData} />
				<RegisterGate
					gate="B-2"
					title="Foundations register"
					note="token values and measures — audited after the behaviour specimens"
				/>
				<TypographySection />
				<SpacingSection />
				<SurfaceSection />
				<ToneMatrix />
				<CompositionSection />
			</main>
		</>
	);
}

function Hero({ tokenData }: { tokenData: DesignSystemTokenData }) {
	return (
		<PageSection rhythm="hero" hero="statement" labelledBy="design-system-hero-title">
			{/* Proposal B (field-ledger): the entry is the STANDARDS
			    REGISTER header — a spec sheet with a mono instrument
			    tag, heavy foot rule, and the field-tone evidence logged
			    as instrument readouts. The section index below is the
			    register's table of contents. */}
			<div
				className={css({
					borderWidth: '1px',
					borderStyle: 'solid',
					borderColor: 'border.strong',
					background: 'bg.surface',
				})}
			>
				<div
					className={css({
						display: 'flex',
						flexWrap: 'wrap',
						justifyContent: 'space-between',
						alignItems: 'baseline',
						gap: '3',
						padding: { base: '5', lg: '6' },
						borderBlockEndWidth: '2px',
						borderBlockEndStyle: 'solid',
						borderBlockEndColor: 'border.strong',
					})}
				>
					<span className={css(eyebrowMonoSm)}>/design-system · STANDARDS REGISTER</span>
					<span
						className={css({
							...noteMonoSm,
							fontVariantNumeric: 'tabular-nums',
							letterSpacing: '0.12em',
							color: 'text.muted',
						})}
					>
						SHT.DS / REV {tokenData.families.length} FAMILIES
					</span>
				</div>
				<div className={css({ padding: { base: '8', lg: '10' } })}>
					<h1 id="design-system-hero-title" className={css({ ...pageTitle, margin: '0' })}>
						Design System
					</h1>
					<dl
						className={css({
							margin: '8 0 0',
							display: 'grid',
							gridTemplateColumns: { base: '1fr', sm: '8rem 1fr' },
							gap: { base: '2', sm: '6' },
						})}
					>
						<div
							className={css({
								display: 'contents',
							})}
						>
							<dt className={css({ ...noteMonoSm, color: 'text.muted' })}>SCOPE</dt>
							<dd
								className={css({
									margin: '0',
									fontFamily: 'sans',
									fontSize: 'lg',
									lineHeight: '1.6',
									color: 'text.default',
									maxWidth: '62ch',
								})}
							>
								src/editorial/ の semantic token / primitive を type 層から読み直せる showcase。
							</dd>
						</div>
						<div className={css({ display: 'contents' })}>
							<dt className={css({ ...noteMonoSm, color: 'text.muted' })}>CONTRACT</dt>
							<dd
								className={css({
									margin: '0',
									fontFamily: 'sans',
									fontSize: 'md',
									lineHeight: '1.6',
									color: 'text.muted',
									maxWidth: '70ch',
								})}
							>
								すべての color / typography / spacing は editorial visual language の contract
								を通ってレンダリングされます。
								<a
									href="https://github.com/rebuildup/my-web-2026/blob/main/src/editorial/colors.md"
									className={css({
										color: 'text.accent',
										textDecoration: 'underline',
										textUnderlineOffset: '0.18em',
										textDecorationThickness: '1px',
										marginInlineStart: '1',
										_hover: { textDecorationThickness: '2px' },
										_focusVisible: focusRing,
									})}
								>
									colors.md
								</a>{' '}
								が正本、 このページは視覚的な検証用 mirror。
							</dd>
						</div>
					</dl>
				</div>
			</div>
			{/* The readout band leaves the sheet: the field tones are
			    logged as instruments across the full measure, not
			    exhibited inside the register's cover. */}
			<div className={css({ marginBlockStart: '10' })}>
				<p className={css({ ...noteMonoSm, margin: '0 0 4' })}>FIELD REGISTER — accent.field.*</p>
				<FieldRegister tokenData={tokenData} />
			</div>
			<SectionIndex />
		</PageSection>
	);
}

/**
 * Issue #1266 round 3 (field-ledger) — the hero's field evidence is
 * a REGISTER, not a swatch card: one ruled row per classification
 * family logging the token path, the resolved field value as a
 * measured chip, and both appearance values. Values come from the
 * server-resolved `tokenData`, so the register cannot drift from
 * the tokens it claims to record.
 */
function FieldRegister({ tokenData }: { tokenData: DesignSystemTokenData }) {
	const headCellProps = {
		fontFamily: 'mono',
		fontSize: '2xs',
		letterSpacing: '0.12em',
		textTransform: 'uppercase',
		color: 'text.muted',
		paddingBlock: '2',
	} as const;
	const cellProps = {
		fontFamily: 'mono',
		fontSize: 'xs',
		paddingBlock: '3',
		overflowWrap: 'anywhere',
	} as const;
	const headCell = css(headCellProps);
	const cell = css(cellProps);
	return (
		<div
			className={css({
				borderTopWidth: '1px',
				borderTopStyle: 'solid',
				borderTopColor: 'border.strong',
			})}
		>
			<div
				className={css({
					display: 'grid',
					gridTemplateColumns: { base: '1fr', md: '1.4fr 2.4fr 1.4fr 1fr 1fr' },
					gap: { base: '1', md: '4' },
					paddingBlock: '2',
					borderBottomWidth: '1px',
					borderBottomStyle: 'solid',
					borderBottomColor: 'border.subtle',
				})}
			>
				<span className={headCell}>family</span>
				<span className={headCell}>field token</span>
				<span className={headCell}>field value</span>
				<span className={headCell}>light</span>
				<span className={headCell}>dark</span>
			</div>
			{tokenData.families.map((family) => (
				<div
					key={family.id}
					className={css({
						display: 'grid',
						gridTemplateColumns: { base: '1fr', md: '1.4fr 2.4fr 1.4fr 1fr 1fr' },
						gap: { base: '1', md: '4' },
						alignItems: 'center',
						paddingBlock: '3',
						borderBottomWidth: '1px',
						borderBottomStyle: 'solid',
						borderBottomColor: 'border.subtle',
					})}
				>
					<span
						className={css({
							...cellProps,
							fontFamily: 'heading',
							fontWeight: '700',
							color: 'text.default',
						})}
					>
						{family.id}
					</span>
					<code className={cell}>{family.fieldToken}</code>
					<span className={css({ ...cellProps, display: 'flex', alignItems: 'center', gap: '2' })}>
						<span
							aria-hidden="true"
							className={css({
								display: 'inline-block',
								width: '4',
								height: '4',
								borderWidth: '1px',
								borderStyle: 'solid',
								borderColor: 'border.subtle',
								flexShrink: '0',
							})}
							style={{ backgroundColor: family.fieldHex }}
						/>
						{family.fieldHex}
					</span>
					<code className={cell}>{family.lightHex}</code>
					<code className={cell}>{family.darkHex}</code>
				</div>
			))}
		</div>
	);
}

/**
 * The page's own section index — one anchor per rendered section,
 * including the unnumbered tone matrix (which anchors to its first
 * band). Numbers match the eyebrow numbering where one exists.
 */
const SECTION_INDEX: readonly { readonly href: string; readonly label: string }[] = [
	{ href: '#design-system-image', label: '01 Image / CLS' },
	{ href: '#design-system-status', label: '02 Status' },
	{ href: '#design-system-states', label: '03 Interactive' },
	{ href: '#design-system-table-code', label: '04 Table & code' },
	{ href: '#design-system-cjk', label: '05 CJK' },
	{ href: '#design-system-color', label: '06 Color' },
	{ href: '#design-system-typography', label: '07 Typography' },
	{ href: '#design-system-spacing', label: '08 Spacing' },
	{ href: '#design-system-surface', label: '09 Surface' },
	{ href: '#tone-matrix-ground', label: '10 Tone matrix' },
	{ href: '#design-system-composition', label: '11 Composition' },
];

function SectionIndex() {
	return (
		<nav aria-label="セクション index" className={css({ marginBlockStart: '8' })}>
			<p
				className={css({
					...noteMonoSm,
					margin: '0',
					fontVariantNumeric: 'tabular-nums',
					letterSpacing: '0.1em',
					color: 'text.muted',
				})}
			>
				INDEX — {SECTION_INDEX.length} ENTRIES
			</p>
			<ol
				className={cx(
					listResetClassName,
					css({
						margin: '4 0 0',
						padding: '0',
						display: 'grid',
						gridTemplateColumns: { base: '1fr' },
						columnGap: '8',
						rowGap: '0',
						borderWidth: '1px',
						borderStyle: 'solid',
						borderColor: 'border.strong',
						backgroundColor: 'bg.surface',
					}),
				)}
			>
				{SECTION_INDEX.map((item, index) => (
					<li
						key={item.href}
						className={css({
							display: 'flex',
							alignItems: 'baseline',
							gap: '3',
							paddingBlock: '3',
							paddingInline: '5',
							borderBlockEndWidth: '1px',
							borderBlockEndStyle: 'solid',
							borderBlockEndColor: 'border.subtle',
							_last: { borderBlockEndWidth: '0' },
						})}
					>
						<span
							className={css({
								...noteMonoSm,
								fontVariantNumeric: 'tabular-nums',
								color: 'text.muted',
								minWidth: '3ch',
							})}
						>
							{String(index + 1).padStart(2, '0')}
						</span>
						<a
							href={item.href}
							className={css({
								fontFamily: 'mono',
								fontSize: 'sm',
								letterSpacing: '0.04em',
								color: 'text.muted',
								textDecoration: 'none',
								_hover: { color: 'text.default' },
								_focusVisible: focusRing,
							})}
						>
							{item.label}
						</a>
					</li>
				))}
			</ol>
		</nav>
	);
}

/**
 * Issue #1266 round 3 (field-ledger) — every section's register is
 * mounted on a survey sheet: hairline rules above and below the
 * entry, content set on the ledger ground with open side margins.
 */
/**
 * Issue #1266 round 3 (field-ledger) — the audit is gated in two
 * registers. The gate is a survey control: hairline rules, a mono
 * gate number, and the register's scope stated as a field note.
 */
function RegisterGate({ gate, title, note }: { gate: string; title: string; note: string }) {
	return (
		<PageSection>
			<div
				className={css({
					display: 'flex',
					alignItems: 'baseline',
					justifyContent: 'space-between',
					gap: '6',
					flexWrap: 'wrap',
					borderTopWidth: '1px',
					borderTopStyle: 'solid',
					borderTopColor: 'border.strong',
					borderBottomWidth: '1px',
					borderBottomStyle: 'solid',
					borderBottomColor: 'border.subtle',
					paddingBlock: '5',
				})}
			>
				<span
					className={css({
						fontFamily: 'mono',
						fontSize: 'sm',
						letterSpacing: '0.14em',
						textTransform: 'uppercase',
						color: 'text.default',
					})}
				>
					{gate} / {title}
				</span>
				<span
					className={css({
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.08em',
						color: 'text.muted',
					})}
				>
					{note}
				</span>
			</div>
		</PageSection>
	);
}

function Mount({ children }: { children: ReactNode }) {
	return (
		<div
			className={css({
				borderTopWidth: '1px',
				borderTopStyle: 'solid',
				borderTopColor: 'border.subtle',
				borderBottomWidth: '1px',
				borderBottomStyle: 'solid',
				borderBottomColor: 'border.subtle',
				paddingBlock: '8',
			})}
		>
			{children}
		</div>
	);
}

function ColorSection({ tokenData }: { tokenData: DesignSystemTokenData }) {
	return (
		<PageSection labelledBy="design-system-color" separator>
			<Mount>
				<SectionHeading
					id="design-system-color"
					eyebrow="06 — Color"
					title="色 / Colour as surface"
					description="色はモノクロの地の上にだけ載ります。分類は語・形・位置が担い、色面の文字は色ではなく地の墨（mono.ink）です。状態は分類色を借り、操作は墨です。"
					variant="spread"
				>
					<ColorSwatches tokenData={tokenData} />
				</SectionHeading>
			</Mount>
		</PageSection>
	);
}

function TypographySection() {
	return (
		<PageSection labelledBy="design-system-typography" separator>
			<Mount>
				<SectionHeading
					id="design-system-typography"
					eyebrow="07 — Typography"
					title="組版 / Type scale"
					description="heading (Zen Kaku Gothic New) / body (Noto Sans JP) / mono (JetBrains Mono) を text.xs〜text.2xl の scale で並べます。"
					variant="spread"
				>
					<Typography />
				</SectionHeading>
			</Mount>
		</PageSection>
	);
}

function SpacingSection() {
	return (
		<PageSection labelledBy="design-system-spacing" separator>
			<Mount>
				<SectionHeading
					id="design-system-spacing"
					eyebrow="08 — Spacing"
					title="余白 / Whitespace scale"
					description="editorial の余白は ≈1.618x で段階を刻みます。 左端は固定のラベル列で揃え、バーは塗りの幅だけで示します。"
					variant="spread"
				>
					<SpacingRuler />
				</SectionHeading>
			</Mount>
		</PageSection>
	);
}

function SurfaceSection() {
	return (
		<PageSection labelledBy="design-system-surface" separator>
			<Mount>
				<SectionHeading
					id="design-system-surface"
					eyebrow="09 — Surface"
					title="面 / Surface treatments"
					description="bg.canvas / bg.surface / accent.surface の三段を、border ではなく塗りの差だけで区別して示します。"
					variant="spread"
				>
					<SurfaceTreatments />
				</SectionHeading>
			</Mount>
		</PageSection>
	);
}

function InteractiveSection() {
	return (
		<PageSection labelledBy="design-system-states" separator>
			<Mount>
				<SectionHeading
					id="design-system-states"
					eyebrow="03 — Interactive"
					title="状態 / Default · Hover · Focus · Pressed"
					description="primary / secondary / link / button の四系統で、 default / hover / pressed / focus の状態差を semantic token だけで読みます。secondary は border を持たず、塗りと反転で示します。"
					variant="spread"
				>
					<InteractiveStates />
					<ReactionPicker />
				</SectionHeading>
			</Mount>
		</PageSection>
	);
}

function StatusSection() {
	return (
		<PageSection labelledBy="design-system-status" separator>
			<Mount>
				<SectionHeading
					id="design-system-status"
					eyebrow="02 — Status"
					title="識別子 / Status & category marks"
					description="状態は形（StateMark）と語で示し、色では示しません。状態を示す色トークンはなく、印は見出しの墨（text.default）を継承します（Issue #887）。分類は design / code / writing / tool の 4 形と語で示し、色は 8px の印だけに載せます。"
					variant="spread"
				>
					<StatusAccents />
				</SectionHeading>
			</Mount>
		</PageSection>
	);
}

function ImageSection() {
	return (
		<PageSection labelledBy="design-system-image" separator>
			<Mount>
				<SectionHeading
					id="design-system-image"
					eyebrow="01 — Image"
					title="画像 / CLS fixture"
					description="Issue #486 の計測面。実運用の PortfolioMediaFigure を固定データで描画し、width/height・loading=lazy・placeholder の枠予約を E2E で実測する（e2e/image-cls.spec.ts、証跡は docs/verification/perf/images-cls-fixture.webp）。"
					variant="spread"
				>
					<ImageCls />
				</SectionHeading>
			</Mount>
		</PageSection>
	);
}

/**
 * 08 — CJK line-break (Issue #431).
 *
 * The only section whose content is a *fixture* rather than a token
 * demonstration, and it says so in its description: the text is
 * verification copy, rendered with the shipped `SectionHeading`
 * recipes so the browser's 禁則処理 can be read on the same page a
 * designer already uses for typography.
 */
function CjkSection() {
	return (
		<PageSection labelledBy="design-system-cjk" separator>
			<Mount>
				<SectionHeading
					id="design-system-cjk"
					eyebrow="05 — CJK line-break"
					title="禁則処理 / Line breaking"
					description="ja / zh-Hans / zh-Hant / ko の見出しと本文を 3 段階の opt-in（出荷状態 → lang のみ → lang + CJK タイポグラフィ）で並べます。表示用の検証文言であり、公開コピーの推敲ではありません。幅を狭くして禁則と折り返しの実挙動を確認してください。"
					variant="spread"
				>
					<CjkLineBreak />
				</SectionHeading>
			</Mount>
		</PageSection>
	);
}

function TableCodeSection() {
	return (
		<PageSection labelledBy="design-system-table-code" separator>
			<Mount>
				<SectionHeading
					id="design-system-table-code"
					eyebrow="04 — table & code"
					title="表とコードブロックの読みやすさ"
					description="Issue #407 の fixture です。caption と scope 付きヘッダーセルで表構造を伝え、横スクロールはコンポーネント内部に閉じ込め、スクロール領域はキーボードから到達できます。正常 / 空 / 失敗 / 縮小表示の 4 状態をそのまま再現します。"
					variant="spread"
				>
					<TableCode />
				</SectionHeading>
			</Mount>
		</PageSection>
	);
}

/**
 * 10 — Composition primitives (ADR-0023, Issue #1130).
 *
 * The vocabulary that keeps "intentional composition" inside the
 * contract: 12-track asymmetric grid, declared measure breakout and
 * figure/ground overlap. `rhythm="feature"` demonstrates the
 * deliberate larger beat.
 */
function CompositionSection() {
	return (
		<PageSection labelledBy="design-system-composition" separator rhythm="feature">
			<Mount>
				<SectionHeading
					id="design-system-composition"
					eyebrow="10 — Composition"
					title="構図 / Composition primitives"
					description="ADR-0023 の構成原語です。Grid template=&quot;12&quot; + GridItem の非対称配置、Breakout による measure 逸脱、Overlap による figure/ground の重なりを、契約内で宣言的に組みます。"
				>
					{/* Issue #1161 — the showcase sits BELOW the heading, not
				    in the `spread` heading's 8/12 content column: a
				    Breakout measures its escape against its own parent,
				    so inside that column the wide block would be centred
				    on the column and reach past the viewport at `lg`. On
				    the canonical Container it breaks out of the measure
				    and stays centred on the page. */}
				</SectionHeading>
			</Mount>
			<Composition />
		</PageSection>
	);
}

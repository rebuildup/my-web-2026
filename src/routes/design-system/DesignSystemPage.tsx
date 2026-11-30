import type { ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { Cluster, listResetClassName } from '../../editorial/primitives/Flow';
import { Grid } from '../../editorial/primitives/Grid';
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
				<TypographySection />
				<CjkSection />
				<SpacingSection />
				<ColorSection tokenData={tokenData} />
				<WingPlaque wing="WING B" title="Colour & surface" rooms="G.04 — G.06" />
				<SurfaceSection />
				<ToneMatrix />
				<InteractiveSection />
				<WingPlaque wing="WING C" title="Behaviour & evidence" rooms="G.07 — G.11" />
				<StatusSection />
				<ImageSection />
				<TableCodeSection />
				<CompositionSection />
			</main>
		</>
	);
}

function Hero({ tokenData }: { tokenData: DesignSystemTokenData }) {
	return (
		<PageSection rhythm="hero" hero="statement" labelledBy="design-system-hero-title">
			{/* Proposal C (the-venue): the entry is the building's
			    DIRECTORY WALL — the system's name hung at display scale
			    under the picture rail, its didactic label carrying the
			    scope, and the floor directory below mapping every wing
			    of the system. */}
			<div
				className={css({
					borderTopWidth: '10px',
					borderTopStyle: 'solid',
					borderTopColor: 'border.strong',
					paddingBlockStart: '8',
				})}
			>
				<div
					className={css({
						display: 'flex',
						flexWrap: 'wrap',
						justifyContent: 'space-between',
						alignItems: 'baseline',
						gap: '3',
					})}
				>
					<span className={css(eyebrowMonoSm)}>/design-system · THE SYSTEM WING</span>
					<span
						className={css({
							...noteMonoSm,
							letterSpacing: '0.18em',
							color: 'text.muted',
						})}
					>
						G.00 / ENTRANCE
					</span>
				</div>
				<h1 id="design-system-hero-title" className={css({ ...pageTitle, marginBlockStart: '6' })}>
					Design System
				</h1>
				<div
					className={css({
						display: 'grid',
						gridTemplateColumns: { base: '1fr', lg: 'minmax(0, 7fr) minmax(0, 5fr)' },
						gap: { base: '6', lg: '10' },
						alignItems: 'start',
						marginBlockStart: '8',
					})}
				>
					<div>
						<p
							className={css({
								margin: '0',
								fontFamily: 'sans',
								fontSize: 'lg',
								lineHeight: '1.6',
								color: 'text.default',
								maxWidth: '58ch',
							})}
						>
							src/editorial/ の semantic token / primitive を type 層から読み直せる showcase。
						</p>
						<p
							className={css({
								margin: '0',
								marginBlockStart: '4',
								fontFamily: 'sans',
								fontSize: 'md',
								lineHeight: '1.6',
								color: 'text.muted',
								maxWidth: '66ch',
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
						</p>
					</div>
					<div
						className={css({
							display: 'flex',
							flexDirection: 'column',
							gap: '1',
							padding: '3',
							backgroundColor: 'bg.surface',
							borderLeftWidth: '2px',
							borderLeftStyle: 'solid',
							borderLeftColor: 'border.strong',
						})}
					>
						<span
							className={css({
								fontFamily: 'mono',
								fontSize: '2xs',
								letterSpacing: '0.14em',
								color: 'text.muted',
							})}
						>
							DIDACTIC LABEL — THE SYSTEM
						</span>
						<span
							className={css({
								marginBlockStart: '1',
								fontFamily: 'sans',
								fontSize: 'sm',
								lineHeight: '1.6',
								color: 'text.default',
							})}
						>
							Eleven wings demonstrating the semantic token layer — colour fields, type scale,
							spacing, surface, states, status marks, media, CJK breaking, tables and composition
							primitives.
						</span>
						<span
							className={css({
								marginBlockStart: '1',
								fontFamily: 'mono',
								fontSize: '2xs',
								letterSpacing: '0.1em',
								color: 'text.muted',
							})}
						>
							MEDIA: NONE — LIVE SPECIMENS
						</span>
					</div>
				</div>
				<FieldCorridor tokenData={tokenData} />
			</div>
			<SectionIndex />
		</PageSection>
	);
}

/**
 * The page's own section index — one anchor per rendered section,
 * including the unnumbered tone matrix (which anchors to its first
 * band). Numbers match the eyebrow numbering where one exists.
 */
const SECTION_INDEX: readonly { href: string; label: string; room: string }[] = [
	{ href: '#design-system-typography', label: '01 Typography', room: 'G.01' },
	{ href: '#design-system-cjk', label: '02 CJK', room: 'G.02' },
	{ href: '#design-system-spacing', label: '03 Spacing', room: 'G.03' },
	{ href: '#design-system-color', label: '04 Color', room: 'G.04' },
	{ href: '#design-system-surface', label: '05 Surface', room: 'G.05' },
	{ href: '#tone-matrix-ground', label: '06 Tone matrix', room: 'G.06' },
	{ href: '#design-system-states', label: '07 Interactive', room: 'G.07' },
	{ href: '#design-system-status', label: '08 Status', room: 'G.08' },
	{ href: '#design-system-image', label: '09 Image / CLS', room: 'G.09' },
	{ href: '#design-system-table-code', label: '10 Table & code', room: 'G.10' },
	{ href: '#design-system-composition', label: '11 Composition', room: 'G.11' },
];

function SectionIndex() {
	return (
		<nav aria-label="セクション index" className={css({ marginBlockStart: '8' })}>
			<p
				className={css({
					...noteMonoSm,
					margin: '0',
					letterSpacing: '0.18em',
					color: 'text.muted',
				})}
			>
				Floor directory · Wing G
			</p>
			<ol
				className={cx(
					listResetClassName,
					css({
						margin: '4 0 0',
						padding: '0',
						display: 'grid',
						gridTemplateColumns: { base: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' },
						columnGap: '8',
						rowGap: '0',
					}),
				)}
			>
				{SECTION_INDEX.map((item) => (
					<li
						key={item.href}
						className={css({
							display: 'flex',
							alignItems: 'baseline',
							gap: '3',
							paddingBlock: '3',
							borderBlockEndWidth: '1px',
							borderBlockEndStyle: 'solid',
							borderBlockEndColor: 'border.subtle',
						})}
					>
						<span
							className={css({
								...noteMonoSm,
								letterSpacing: '0.1em',
								color: 'text.muted',
								minWidth: '4ch',
							})}
						>
							{item.room}
						</span>
						<a
							href={item.href}
							className={css({
								fontFamily: 'sans',
								fontSize: 'sm',
								fontWeight: '600',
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
 * Issue #1266 round 3 (the-venue) — every section hangs as a vitrine
 * piece: a soft-cornered case on the gallery ground with a quiet
 * shadow, the didactic label carried by the section heading above.
 */
/**
 * Issue #1266 round 3 (the-venue) — the gallery is walked wing by
 * wing. The plaque is the door between wings: a vitrine card naming
 * the wing and the room numbers it contains.
 */
/**
 * Issue #1266 round 3 (the-venue) — the hero's colour study is a
 * CORRIDOR of full-width field walls, not the shared three-cell
 * plate: each classification field runs the room's whole measure as
 * a didactic band with its specimen label hung at the wall edge.
 * Same approved token pairing as `FieldPlate` — the values still
 * come from `tokenData`, so the corridor cannot drift from the
 * tokens it claims to show.
 */
function FieldCorridor({ tokenData }: { tokenData: DesignSystemTokenData }) {
	return (
		<div className={css({ marginBlockStart: '10' })}>
			{tokenData.families.map((family) => (
				<div
					key={family.id}
					className={css({
						display: 'flex',
						alignItems: 'baseline',
						justifyContent: 'space-between',
						gap: '6',
						flexWrap: 'wrap',
						minHeight: '16',
						paddingBlock: '5',
						paddingInline: { base: '5', md: '8' },
						borderTopWidth: '1px',
						borderTopStyle: 'solid',
						borderTopColor: 'border.subtle',
					})}
					style={{ backgroundColor: family.fieldHex, color: tokenData.onColourHex }}
				>
					<span
						className={css({
							fontFamily: 'mono',
							fontSize: 'xs',
							letterSpacing: '0.1em',
							textTransform: 'uppercase',
						})}
					>
						{family.id} — content classification
					</span>
					<span
						className={css({
							fontFamily: 'mono',
							fontSize: '2xs',
							letterSpacing: '0.1em',
							opacity: 0.75,
						})}
					>
						{family.fieldToken}
					</span>
				</div>
			))}
		</div>
	);
}

function WingPlaque({ wing, title, rooms }: { wing: string; title: string; rooms: string }) {
	return (
		<PageSection>
			<div
				className={css({
					display: 'flex',
					alignItems: 'baseline',
					justifyContent: 'space-between',
					gap: '6',
					flexWrap: 'wrap',
					borderWidth: '1px',
					borderStyle: 'solid',
					borderColor: 'border.subtle',
					borderRadius: 'lg',
					backgroundColor: 'bg.surface',
					boxShadow: 'sm',
					padding: '5',
					paddingInline: { base: '5', lg: '8' },
				})}
			>
				<span
					className={css({
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.14em',
						textTransform: 'uppercase',
						color: 'text.muted',
					})}
				>
					{wing}
				</span>
				<span
					className={css({
						fontFamily: 'heading',
						fontSize: 'xl',
						fontWeight: '700',
						color: 'text.default',
					})}
				>
					{title}
				</span>
				<span
					className={css({
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.1em',
						color: 'text.muted',
					})}
				>
					{rooms}
				</span>
			</div>
		</PageSection>
	);
}

function Mount({ children }: { children: ReactNode }) {
	return (
		<div
			className={css({
				borderWidth: '1px',
				borderStyle: 'solid',
				borderColor: 'border.subtle',
				borderRadius: 'lg',
				backgroundColor: 'bg.surface',
				boxShadow: 'sm',
				padding: { base: '6', lg: '8' },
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
					eyebrow="04 — Color"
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
					eyebrow="01 — Typography"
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
					eyebrow="03 — Spacing"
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
					eyebrow="05 — Surface"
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
					eyebrow="06 — Interactive"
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
					eyebrow="07 — Status"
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
					eyebrow="08 — Image"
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
					eyebrow="02 — CJK line-break"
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
					eyebrow="09 — table & code"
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

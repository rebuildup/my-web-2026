import type { ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { PageSection } from '../../editorial/primitives/blocks/PageSection.tsx';
import { SectionHeading } from '../../editorial/primitives/blocks/SectionHeading.tsx';
import { Button } from '../../editorial/primitives/controls/Button.tsx';
import { StateMark } from '../../editorial/primitives/feedback/StateMark.tsx';
import { Cluster, listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { Grid, GridItem, Split } from '../../editorial/primitives/layout/Grid.tsx';
import {
	eyebrowMonoSm,
	focusRing,
	noteMonoSm,
	pageTitle,
} from '../../editorial/primitives/type/shared-styles.ts';
import { spacingTokens } from '../../editorial/type/tokens.ts';
import { MaterialSwatchRow } from '../../editorial/workshop/devices.tsx';
import { WorkshopInk } from '../../editorial/workshop/ink.tsx';
import { workshopTextures } from '../../editorial/workshop/surfaces/textures.ts';
import { StatusAccents } from './sections/color/Accents.tsx';
import { ToneMatrix } from './sections/color/Matrix.tsx';
import { ColorSwatches } from './sections/color/Swatches.tsx';
import { Composition } from './sections/layout/Composition.tsx';
import { SpacingRuler } from './sections/layout/SpacingRuler.tsx';
import { SurfaceTreatments } from './sections/layout/SurfaceTreatments.tsx';
import { CjkLineBreak } from './sections/type/CjkLineBreak.tsx';
import { Typography } from './sections/type/Typography.tsx';
import { ImageCls } from './sections/widgets/ImageCls.tsx';
import { InteractiveStates } from './sections/widgets/InteractiveStates.tsx';
import { ReactionPicker } from './sections/widgets/ReactionPicker.tsx';
import { TableCode } from './sections/widgets/TableCode.tsx';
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
				<ColorSection tokenData={tokenData} />
				<TypographySection />
				<SpacingSection />
				<SurfaceSection />
				<ToneMatrix />
				<InteractiveSection />
				<StatusSection />
				<ImageSection />
				<CjkSection />
				<TableCodeSection />
				<CompositionSection />
			</main>
		</>
	);
}

function Hero({ tokenData }: { tokenData: DesignSystemTokenData }) {
	// Issue #1266 (Proposal L) — the token sheet is pinned to the
	// cork: the material samples board the workshop keeps its
	// palette on.
	return (
		<PageSection
			rhythm="hero"
			hero="statement"
			labelledBy="design-system-hero-title"
			className={css({
				backgroundColor: 'workshop.cork',
				backgroundImage: workshopTextures.cork,
				backgroundSize: '140px 140px',
			})}
		>
			<WorkshopInk>
				<Split rowGap="10" className={css({ alignItems: 'start' })}>
					<aside
						aria-hidden="true"
						className={css({
							display: { base: 'none', lg: 'flex' },
							flexDirection: 'column',
							gap: '1',
							fontFamily: 'mono',
							// Issue #1266 vision review — the rail names the
							// page's own contents; at `sm` it read as dust
							// on the cork. `md` is the readable floor.
							fontSize: 'md',
							color: 'text.muted',
							lineHeight: '1.6',
						})}
					>
						<span lang="en">design system</span>
						<span lang="en">samuido · editorial</span>
						<span lang="en">color → typography → spacing → surface → states → status</span>
					</aside>
					<div
						className={css({
							display: 'flex',
							flexDirection: 'column',
							minWidth: '0',
						})}
					>
						<span className={css(eyebrowMonoSm)}>/design-system · editorial showcase</span>
						<h1 id="design-system-hero-title" className={css(pageTitle)}>
							Design System
						</h1>
						<p
							className={css({
								margin: '0',
								marginBlockStart: '4',
								fontFamily: 'sans',
								fontSize: 'lg',
								lineHeight: '1.6',
								color: 'text.default',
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
								// Issue #1266 vision review — this is the
								// contract sentence, not a caption; muted
								// sank it into the cork in both appearances.
								color: 'text.default',
							})}
						>
							すべての color / typography / spacing は editorial visual language の contract
							を通ってレンダリングされます。
							<a
								href="https://github.com/rebuildup/my-web-2026/blob/main/src/editorial/colors.md"
								className={css({
									// Issue #887: `text.accent` is ink now, so the
									// permanent underline is what marks this as a
									// link; hover only fattens it.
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
				</Split>
				{/* Issue #1341 — field-tone hero band: the page's protagonist
			    is the token layer itself, so the entry carries the three
			    approved classification fields (the same `accent.field.*`
			    values + `mono.ink.onColour` ink the Colour section
			    specimens use) as a compact plate before the section
			    index. The plate is decorative evidence — the measured
			    specimens stay in section 01. */}
				<FieldPlate tokenData={tokenData} />
				{/* Issue #1266 (Proposal L) — the shop's spec binder:
				    the workshop's own material stock, swatched beside the
				    token plate so "what is this page made of" is on the
				    entry, not implied. */}
				<div className={css({ marginBlockStart: '10' })}>
					<p className={css(noteMonoSm)}>material stock — the workshop floor</p>
					<MaterialSwatchRow />
				</div>
				{/* Issue #1298 — wayfinding for a 24k px specimen: the audit
			    flagged the page as too large to scan, so the entry now
			    carries a compact index of every section. Compression or
			    removal of sections remains an owner decision (Epic
			    #1266 §8.3); this is the navigation half only. */}
				<SectionIndex />
			</WorkshopInk>
		</PageSection>
	);
}

/**
 * The hero's field-tone plate (Issue #1341): the three classification
 * colour fields as one band. Values come from the server-resolved
 * `tokenData` — `accent.field.<id>` for the ground and
 * `mono.ink.onColour` for the ink, the same approved pairing the
 * Colour section measures — so the plate can never drift from the
 * tokens it claims to show. English mono labels only: the specimen
 * names are token paths, not prose.
 */
function FieldPlate({ tokenData }: { tokenData: DesignSystemTokenData }) {
	return (
		<Grid columns={3} gap="2" className={css({ marginBlockStart: '10' })}>
			{tokenData.families.map((family) => (
				<div
					key={family.id}
					className={css({
						display: 'flex',
						flexDirection: 'column',
						justifyContent: 'space-between',
						gap: '4',
						minHeight: '28',
						paddingBlock: '6',
						paddingInline: '6',
						borderRadius: 'md',
					})}
					style={{ backgroundColor: family.fieldHex, color: tokenData.onColourHex }}
				>
					<span
						className={css({
							fontFamily: 'mono',
							// Issue #1266 vision review — the field labels are
							// the plate's captions; xs vanished on the vivid
							// grounds in both appearances.
							fontSize: 'sm',
							letterSpacing: '0.08em',
							textTransform: 'uppercase',
						})}
					>
						content classification
					</span>
					<span
						className={css({
							fontFamily: 'heading',
							fontSize: { base: '3xl', md: '4xl' },
							fontWeight: '700',
							lineHeight: '1.05',
							letterSpacing: '-0.02em',
						})}
					>
						{family.id}
					</span>
					<code
						className={css({
							fontFamily: 'mono',
							fontSize: 'sm',
							overflowWrap: 'anywhere',
						})}
					>
						{family.fieldToken}
					</code>
				</div>
			))}
		</Grid>
	);
}

/**
 * The page's own section index — one anchor per rendered section,
 * including the unnumbered tone matrix (which anchors to its first
 * band). Numbers match the eyebrow numbering where one exists.
 */
const SECTION_INDEX: readonly { readonly href: string; readonly label: string }[] = [
	{ href: '#design-system-color', label: '01 Color' },
	{ href: '#design-system-typography', label: '02 Typography' },
	{ href: '#design-system-spacing', label: '03 Spacing' },
	{ href: '#design-system-surface', label: '04 Surface' },
	{ href: '#tone-matrix-ground', label: '05 Tone matrix' },
	{ href: '#design-system-states', label: '06 Interactive' },
	{ href: '#design-system-status', label: '07 Status' },
	{ href: '#design-system-image', label: '08 Image / CLS' },
	{ href: '#design-system-cjk', label: '09 CJK' },
	{ href: '#design-system-table-code', label: '10 Table & code' },
	{ href: '#design-system-composition', label: '11 Composition' },
];

function SectionIndex() {
	return (
		<nav aria-label="セクション index" className={css({ marginBlockStart: '10' })}>
			<p className={css(noteMonoSm)}>Sections</p>
			<Cluster as="ul" gap="2" className={cx(listResetClassName, css({ marginBlockStart: '3' }))}>
				{SECTION_INDEX.map((item) => (
					<li key={item.href}>
						<Button
							as="a"
							href={item.href}
							variant="secondary"
							size="sm"
							className={css({
								minHeight: '8',
								borderRadius: 'full',
								fontFamily: 'mono',
								// Issue #1266 vision review — the index is the
								// page's wayfinding; xs/muted labels could not
								// be told apart on the cork.
								fontSize: 'sm',
								fontWeight: '500',
								letterSpacing: '0.04em',
								color: 'text.default',
								_hover: { borderColor: 'border.strong', color: 'text.default' },
							})}
						>
							{item.label}
						</Button>
					</li>
				))}
			</Cluster>
		</nav>
	);
}

/**
 * ChapterSpecimen — Issue #1266 round-5 design review: every chapter
 * now OPENS on a representative sample of what it compares, so the
 * reader sees the thing being measured before the full specimen
 * wall below. One strip per chapter, drawn from the same semantic
 * tokens the chapter documents — a preview, never a second source
 * of truth. The tone matrix needs none: it IS the specimen wall.
 */
function Specimen({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div
			className={css({
				marginBlockEnd: '6',
				paddingBlockEnd: '5',
				borderBottomWidth: '1px',
				borderBottomStyle: 'solid',
				borderBottomColor: 'border.subtle',
			})}
		>
			<p
				className={css({
					margin: '0',
					marginBlockEnd: '3',
					fontFamily: 'mono',
					fontSize: 'xs',
					letterSpacing: '0.08em',
					textTransform: 'uppercase',
					color: 'text.muted',
				})}
			>
				specimen — {label}
			</p>
			{children}
		</div>
	);
}

function ColorSection({ tokenData }: { tokenData: DesignSystemTokenData }) {
	return (
		<PageSection labelledBy="design-system-color" separator>
			<SectionHeading
				id="design-system-color"
				eyebrow="01 — Color"
				title="色 / Colour as surface"
				description="色はモノクロの地の上にだけ載ります。分類は語・形・位置が担い、色面の文字は色ではなく地の墨（mono.ink）です。状態は分類色を借り、操作は墨です。"
				variant="spread"
			>
				<Specimen label="the three classification fields">
					<Cluster gap="2">
						{tokenData.families.map((family) => (
							<span
								key={family.id}
								className={css({
									paddingBlock: '2',
									paddingInline: '3',
									borderRadius: 'sm',
									fontFamily: 'mono',
									fontSize: 'sm',
									fontWeight: '600',
									letterSpacing: '0.04em',
								})}
								style={{
									backgroundColor: family.fieldHex,
									color: tokenData.onColourHex,
								}}
							>
								{family.id}
							</span>
						))}
					</Cluster>
				</Specimen>
				<ColorSwatches tokenData={tokenData} />
			</SectionHeading>
		</PageSection>
	);
}

function TypographySection() {
	return (
		// Issue #1266 (Proposal L) — the type specimens are set on
		// the shop's notebook paper: graph stock under the scale.
		<PageSection
			labelledBy="design-system-typography"
			separator
			className={css({
				backgroundColor: 'workshop.paper',
				backgroundImage: workshopTextures.graph,
				backgroundSize: '24px 24px',
			})}
		>
			<WorkshopInk>
				<SectionHeading
					id="design-system-typography"
					eyebrow="02 — Typography"
					title="組版 / Type scale"
					description="heading (Zen Kaku Gothic New) / body (Noto Sans JP) / mono (JetBrains Mono) を text.xs〜text.2xl の scale で並べます。"
					variant="spread"
				>
					<Specimen label="the three voices">
						<div className={css({ display: 'flex', flexDirection: 'column', gap: '2' })}>
							<p
								className={css({
									margin: '0',
									fontFamily: 'heading',
									fontSize: '2xl',
									fontWeight: '700',
									lineHeight: '1.2',
									color: 'text.default',
								})}
							>
								組版 Aa 0123
							</p>
							<p
								className={css({
									margin: '0',
									fontFamily: 'sans',
									fontSize: 'md',
									lineHeight: '1.6',
									color: 'text.default',
								})}
							>
								本文のサンプル — the quick brown fox jumps over the lazy dog.
							</p>
							<code
								className={css({
									fontFamily: 'mono',
									fontSize: 'sm',
									color: 'text.muted',
								})}
							>
								0x1F600 · 0123456789 · tabular-nums
							</code>
						</div>
					</Specimen>
					<Typography />
				</SectionHeading>
			</WorkshopInk>
		</PageSection>
	);
}

function SpacingSection() {
	return (
		<PageSection labelledBy="design-system-spacing" separator>
			<SectionHeading
				id="design-system-spacing"
				eyebrow="03 — Spacing"
				title="余白 / Whitespace scale"
				description="editorial の余白は ≈1.618x で段階を刻みます。 左端は固定のラベル列で揃え、バーは塗りの幅だけで示します。"
				variant="spread"
			>
				<Specimen label="the beat scale">
					<div className={css({ display: 'flex', flexDirection: 'column', gap: '2' })}>
						{([4, 16, 32] as const).map((token) => {
							const px = spacingTokens[token]?.value ?? '0px';
							return (
								<div
									key={token}
									className={css({
										display: 'flex',
										alignItems: 'center',
										gap: '3',
									})}
								>
									<code
										className={css({
											fontFamily: 'mono',
											fontSize: 'xs',
											color: 'text.muted',
											minWidth: '4.5rem',
										})}
									>
										{`space.${token}`}
									</code>
									<div
										aria-hidden="true"
										className={css({
											height: '6px',
											borderRadius: 'full',
											backgroundColor: 'border.strong',
										})}
										style={{ width: px }}
									/>
								</div>
							);
						})}
					</div>
				</Specimen>
				<SpacingRuler />
			</SectionHeading>
		</PageSection>
	);
}

function SurfaceSection() {
	return (
		<PageSection labelledBy="design-system-surface" separator>
			<SectionHeading
				id="design-system-surface"
				eyebrow="04 — Surface"
				title="面 / Surface treatments"
				description="bg.canvas / bg.surface / accent.surface の三段を、border ではなく塗りの差だけで区別して示します。"
				variant="spread"
			>
				<Specimen label="the three surface fills">
					{/* The fill IS the specimen — each band paints the token
					    it names on the same `bg.subtle` substrate the
					    section's own bands use, so the preview can never
					    drift from the contract it previews. */}
					<div
						className={css({
							display: 'flex',
							flexDirection: 'column',
							gap: '2',
							padding: '3',
							borderRadius: 'sm',
							backgroundColor: 'bg.subtle',
						})}
					>
						{(['bg.canvas', 'bg.surface', 'accent.surface'] as const).map((token) => (
							<div
								key={token}
								className={css({
									display: 'flex',
									alignItems: 'center',
									gap: '3',
									paddingBlock: '3',
									paddingInline: '4',
									borderRadius: 'sm',
									backgroundColor: token,
								})}
							>
								<code
									className={css({
										fontFamily: 'mono',
										fontSize: 'xs',
										letterSpacing: '0.04em',
										color: 'text.muted',
									})}
								>
									{token}
								</code>
							</div>
						))}
					</div>
				</Specimen>
				<SurfaceTreatments />
			</SectionHeading>
		</PageSection>
	);
}

function InteractiveSection() {
	return (
		// Issue #1266 (Proposal L) — the state specimens hang on the
		// tool wall: controls pegged to pegboard, states read against
		// the holes they are mounted on.
		<PageSection
			labelledBy="design-system-states"
			separator
			className={css({
				backgroundColor: 'workshop.benchPale',
				backgroundImage: workshopTextures.pegboard,
				backgroundSize: '96px 96px',
			})}
		>
			<WorkshopInk>
				<SectionHeading
					id="design-system-states"
					eyebrow="05 — Interactive"
					title="状態 / Default · Hover · Focus · Pressed"
					description="primary / secondary / link / button の四系統で、 default / hover / pressed / focus の状態差を semantic token だけで読みます。secondary は border を持たず、塗りと反転で示します。"
					variant="spread"
				>
					<Specimen label="the operation row">
						<Cluster gap="3">
							<Button type="button" variant="primary" size="sm">
								primary
							</Button>
							<Button type="button" variant="secondary" size="sm">
								secondary
							</Button>
							<Button type="button" variant="link" size="sm">
								link
							</Button>
						</Cluster>
					</Specimen>
					<InteractiveStates />
					<ReactionPicker />
				</SectionHeading>
			</WorkshopInk>
		</PageSection>
	);
}

function StatusSection() {
	return (
		// Issue #1266 (Proposal L) — the status marks pin to the cork:
		// identifiers are the things the shop tacks up, not floats.
		<PageSection
			labelledBy="design-system-status"
			separator
			className={css({
				backgroundColor: 'workshop.cork',
				backgroundImage: workshopTextures.cork,
				backgroundSize: '140px 140px',
			})}
		>
			<WorkshopInk>
				<SectionHeading
					id="design-system-status"
					eyebrow="06 — Status"
					title="識別子 / Status & category marks"
					description="状態は形（StateMark）と語で示し、色では示しません。状態を示す色トークンはなく、印は見出しの墨（text.default）を継承します（Issue #887）。分類は design / code / writing / tool の 4 形と語で示し、色は 8px の印だけに載せます。"
					variant="spread"
				>
					<Specimen label="shape + word, never hue">
						<Cluster gap="4">
							{(['ok', 'degraded', 'unreachable', 'unobserved'] as const).map((kind) => (
								<span
									key={kind}
									className={css({
										display: 'inline-flex',
										alignItems: 'center',
										gap: '2',
										fontFamily: 'mono',
										fontSize: 'sm',
										color: 'text.default',
									})}
								>
									<StateMark kind={kind} size="sm" />
									{kind}
								</span>
							))}
						</Cluster>
					</Specimen>
					<StatusAccents />
				</SectionHeading>
			</WorkshopInk>
		</PageSection>
	);
}

function ImageSection() {
	return (
		<PageSection labelledBy="design-system-image" separator>
			<SectionHeading
				id="design-system-image"
				eyebrow="07 — Image"
				title="画像 / CLS fixture"
				description="Issue #486 の計測面。実運用の PortfolioMediaFigure を固定データで描画し、width/height・loading=lazy・placeholder の枠予約を E2E で実測する（e2e/image-cls.spec.ts、証跡は docs/verification/perf/images-cls-fixture.webp）。"
				variant="spread"
			>
				<Specimen label="the reserved box">
					<div
						aria-hidden="true"
						className={css({
							position: 'relative',
							aspectRatio: '16 / 9',
							maxWidth: '24rem',
							borderWidth: '1px',
							borderStyle: 'dashed',
							borderColor: 'border.subtle',
							borderRadius: 'sm',
							backgroundColor: 'bg.subtle',
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
						})}
					>
						<span
							className={css({
								fontFamily: 'mono',
								fontSize: 'xs',
								letterSpacing: '0.08em',
								color: 'text.muted',
							})}
						>
							width × height — reserved before the bytes arrive
						</span>
					</div>
				</Specimen>
				<ImageCls />
			</SectionHeading>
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
			<SectionHeading
				id="design-system-cjk"
				eyebrow="08 — CJK line-break"
				title="禁則処理 / Line breaking"
				description="ja / zh-Hans / zh-Hant / ko の見出しと本文を 3 段階の opt-in（出荷状態 → lang のみ → lang + CJK タイポグラフィ）で並べます。表示用の検証文言であり、公開コピーの推敲ではありません。幅を狭くして禁則と折り返しの実挙動を確認してください。"
				variant="spread"
			>
				<Specimen label="禁則 — the shipped default">
					<p
						className={css({
							margin: '0',
							fontFamily: 'heading',
							fontSize: 'xl',
							fontWeight: '700',
							lineHeight: '1.4',
							color: 'text.default',
							maxWidth: '20rem',
						})}
					>
						「」、。」— 禁則処理の標本
					</p>
				</Specimen>
				<CjkLineBreak />
			</SectionHeading>
		</PageSection>
	);
}

function TableCodeSection() {
	return (
		<PageSection labelledBy="design-system-table-code" separator>
			<SectionHeading
				id="design-system-table-code"
				eyebrow="09 — table & code"
				title="表とコードブロックの読みやすさ"
				description="Issue #407 の fixture です。caption と scope 付きヘッダーセルで表構造を伝え、横スクロールはコンポーネント内部に閉じ込め、スクロール領域はキーボードから到達できます。正常 / 空 / 失敗 / 縮小表示の 4 状態をそのまま再現します。"
				variant="spread"
			>
				<Specimen label="caption + scoped header + bounded scroll">
					<code
						className={css({
							display: 'inline-block',
							paddingBlock: '2',
							paddingInline: '3',
							borderRadius: 'sm',
							backgroundColor: 'bg.subtle',
							fontFamily: 'mono',
							fontSize: 'sm',
							color: 'text.default',
						})}
					>
						const specimen = 'table & code';
					</code>
				</Specimen>
				<TableCode />
			</SectionHeading>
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
				<Specimen label="the 12-track asymmetry">
					<Grid template="12" gap="2">
						<GridItem span={{ base: 12, md: 7 }}>
							<div
								aria-hidden="true"
								className={css({
									height: '4rem',
									borderRadius: 'sm',
									backgroundColor: 'bg.surface',
									display: 'flex',
									alignItems: 'center',
									paddingInline: '4',
								})}
							>
								<span
									className={css({
										fontFamily: 'mono',
										fontSize: 'xs',
										color: 'text.muted',
									})}
								>
									span 7 — the figure
								</span>
							</div>
						</GridItem>
						<GridItem span={{ base: 12, md: 5 }}>
							<div
								aria-hidden="true"
								className={css({
									height: '4rem',
									borderRadius: 'sm',
									backgroundColor: 'bg.subtle',
									display: 'flex',
									alignItems: 'center',
									paddingInline: '4',
								})}
							>
								<span
									className={css({
										fontFamily: 'mono',
										fontSize: 'xs',
										color: 'text.muted',
									})}
								>
									span 5 — the ground
								</span>
							</div>
						</GridItem>
					</Grid>
				</Specimen>
			</SectionHeading>
			<Composition />
		</PageSection>
	);
}

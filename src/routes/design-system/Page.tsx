import { css, cx } from '../../../styled-system/css';
import { PageSection } from '../../editorial/primitives/blocks/scaffold/PageSection.tsx';
import { SectionHeading } from '../../editorial/primitives/blocks/scaffold/SectionHeading.tsx';
import { Button } from '../../editorial/primitives/controls/Button.tsx';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Cluster, listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { Split } from '../../editorial/primitives/layout/Grid.tsx';
import { eyebrowMonoSm, pageTitle } from '../../editorial/primitives/type/shared-styles.ts';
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
import type { DesignSystemTokenData } from './tokens.ts';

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
 *                            `tests/browser/a11y/system-tones.spec.ts`.
 *   - 05 Interactive states live links and a local picker sample.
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
		<main id="design-system-main">
			<Hero />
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
	);
}

function Hero() {
	return (
		<PageSection rhythm="hero" labelledBy="design-system-hero-title">
			<Split rowGap="10" className={css({ alignItems: 'start' })}>
				<aside
					aria-hidden="true"
					className={css({
						display: { base: 'none', lg: 'flex' },
						flexDirection: 'column',
						gap: '1',
						fontFamily: 'mono',
						fontSize: 'sm',
						color: 'text.muted',
						lineHeight: '1.6',
					})}
				>
					<span>表示と操作の見本</span>
					<span>色・文字・余白・操作</span>
				</aside>
				<div
					className={css({
						display: 'flex',
						flexDirection: 'column',
						minWidth: '0',
					})}
				>
					<span className={css(eyebrowMonoSm)}>rebuildup.dev</span>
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
						このサイトで使う色や文字、余白の見本です。ボタンの操作や、画面の幅による折り返しの違いも試せます。
					</p>
					<p
						className={css({
							margin: '0',
							marginBlockStart: '4',
							fontFamily: 'sans',
							fontSize: 'md',
							lineHeight: '1.6',
							color: 'text.muted',
						})}
					>
						<TextLink href="https://github.com/rebuildup/my-web-2026/blob/main/src/editorial/colors.md">
							配色の設計資料（GitHub）
						</TextLink>
					</p>
				</div>
			</Split>
			{/* Issue #1298 — wayfinding for a 24k px specimen: the audit
			    flagged the page as too large to scan, so the entry now
			    carries a compact index of every section. Compression or
			    removal of sections remains an owner decision (Epic
			    #1266 §8.3); this is the navigation half only. */}
			<SectionIndex />
		</PageSection>
	);
}

/**
 * The page's own section index — one anchor per rendered section,
 * including the unnumbered tone matrix (which anchors to its first
 * band). Numbers match the eyebrow numbering where one exists.
 */
const SECTION_INDEX: readonly {
	readonly href: string;
	readonly label: string;
	readonly children?: readonly { readonly href: string; readonly label: string }[];
}[] = [
	{ href: '#design-system-color', label: '01 色' },
	{ href: '#design-system-typography', label: '02 文字' },
	{ href: '#design-system-spacing', label: '03 余白' },
	{
		href: '#design-system-surface',
		label: '04 面',
		children: [{ href: '#tone-matrix-ground', label: '面の背景とパネル' }],
	},
	{ href: '#design-system-states', label: '05 操作' },
	{ href: '#design-system-status', label: '06 状態と分類' },
	{ href: '#design-system-image', label: '07 画像' },
	{ href: '#design-system-cjk', label: '08 禁則処理' },
	{ href: '#design-system-table-code', label: '09 表とコード' },
	{ href: '#design-system-composition', label: '10 構図' },
];

function SectionIndex() {
	return (
		<nav aria-label="このページの目次" className={css({ marginBlockStart: '10' })}>
			<Cluster as="ul" gap="2" className={cx(listResetClassName, css({ marginBlockStart: '3' }))}>
				{SECTION_INDEX.map((item) => (
					<li key={item.href}>
						<IndexLink item={item} />
						{item.children?.length ? (
							<Cluster
								as="ul"
								gap="2"
								className={cx(
									listResetClassName,
									css({ marginBlockStart: '2', paddingInlineStart: '4' }),
								)}
							>
								{item.children.map((child) => (
									<li key={child.href}>
										<IndexLink item={child} />
									</li>
								))}
							</Cluster>
						) : null}
					</li>
				))}
			</Cluster>
		</nav>
	);
}

function IndexLink({ item }: { item: { readonly href: string; readonly label: string } }) {
	return (
		<Button
			as="a"
			href={item.href}
			variant="secondary"
			size="sm"
			className={css({
				minHeight: '8',
				borderRadius: 'full',
				fontFamily: 'mono',
				fontSize: 'xs',
				fontWeight: '400',
				letterSpacing: '0.04em',
				color: 'text.muted',
				_hover: { borderColor: 'border.strong', color: 'text.default' },
			})}
		>
			{item.label}
		</Button>
	);
}

function ColorSection({ tokenData }: { tokenData: DesignSystemTokenData }) {
	return (
		<PageSection labelledBy="design-system-color">
			<SectionHeading
				id="design-system-color"
				eyebrow="01 — 色"
				title="色の見本"
				description="分類は印の形と名前で見分けられます。背景色ごとに文字とのコントラストも示します。"
				variant="spread"
			>
				<ColorSwatches tokenData={tokenData} />
			</SectionHeading>
		</PageSection>
	);
}

function TypographySection() {
	return (
		<PageSection labelledBy="design-system-typography">
			<SectionHeading
				id="design-system-typography"
				eyebrow="02 — 文字"
				title="書体と文字の大きさ"
				description="見出し、本文、等幅の文字を、大きさを変えて並べます。"
				variant="spread"
			>
				<Typography />
			</SectionHeading>
		</PageSection>
	);
}

function SpacingSection() {
	return (
		<PageSection labelledBy="design-system-spacing">
			<SectionHeading
				id="design-system-spacing"
				eyebrow="03 — 余白"
				title="余白の大きさ"
				description="左に余白の値、右にその幅を示します。"
				variant="spread"
			>
				<SpacingRuler />
			</SectionHeading>
		</PageSection>
	);
}

function SurfaceSection() {
	return (
		<PageSection labelledBy="design-system-surface">
			<SectionHeading
				id="design-system-surface"
				eyebrow="04 — 面"
				title="塗りで区切る面"
				description="ページの地、パネル、強調した面を、塗りの違いで見分けられます。"
				variant="spread"
			>
				<SurfaceTreatments />
			</SectionHeading>
		</PageSection>
	);
}

function InteractiveSection() {
	return (
		<PageSection labelledBy="design-system-states">
			<SectionHeading
				id="design-system-states"
				eyebrow="05 — 操作"
				title="リンクとボタンの操作"
				description="マウスを重ねたときや、Tab キーで選んだときの変化を確認できます。"
				variant="spread"
			>
				<InteractiveStates />
				<ReactionPicker />
			</SectionHeading>
		</PageSection>
	);
}

function StatusSection() {
	return (
		<PageSection labelledBy="design-system-status">
			<SectionHeading
				id="design-system-status"
				eyebrow="06 — 状態と分類"
				title="状態と分類を表す印"
				description="状態は印の形と名前で伝えます。作品の分類にも形と名前があり、印に色を添えています。"
				variant="spread"
			>
				<StatusAccents />
			</SectionHeading>
		</PageSection>
	);
}

function ImageSection() {
	return (
		<PageSection labelledBy="design-system-image">
			<SectionHeading
				id="design-system-image"
				eyebrow="07 — 画像"
				title="画像を読み込む前の枠"
				description="画像が表示されて周囲の文章がずれないよう、読み込み前に枠を取ります。読み込む時期や、画像の大きさがわからない場合の見本もあります。"
				variant="spread"
			>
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
		<PageSection labelledBy="design-system-cjk">
			<SectionHeading
				id="design-system-cjk"
				eyebrow="08 — 禁則処理"
				title="句読点と行の折り返し"
				description="日本語、中国語の簡体字と繁体字、韓国語で、言語や組版の設定による違いを比べます。画面の幅を狭くすると、句読点の位置や折り返し方がわかります。"
				variant="spread"
			>
				<CjkLineBreak />
			</SectionHeading>
		</PageSection>
	);
}

function TableCodeSection() {
	return (
		<PageSection labelledBy="design-system-table-code">
			<SectionHeading
				id="design-system-table-code"
				eyebrow="09 — 表とコード"
				title="表とコードブロックの読みやすさ"
				description="表には見出しと題名を付けています。幅の広い表やコードは、キーボードでも枠の中だけを横にスクロールできます。データがない場合や、幅を狭くした場合も比べられます。"
				variant="spread"
			>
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
		<PageSection labelledBy="design-system-composition" rhythm="feature">
			<SectionHeading
				id="design-system-composition"
				eyebrow="10 — 構図"
				title="文章と図の配置"
				description="左右の幅を変える、図を本文より広く取る、図を背景に重ねる。三つの配置を見比べられます。"
			>
				{/* Issue #1161 — the showcase sits BELOW the heading, not
				    in the `spread` heading's 8/12 content column: a
				    Breakout measures its escape against its own parent,
				    so inside that column the wide block would be centred
				    on the column and reach past the viewport at `lg`. On
				    the canonical Container it breaks out of the measure
				    and stays centred on the page. */}
			</SectionHeading>
			<Composition />
		</PageSection>
	);
}

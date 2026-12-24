import { css } from '../../../styled-system/css';
import { SkipLink } from '../../editorial/primitives/blocks/SkipLink.tsx';
import { PageSection } from '../../editorial/primitives/blocks/scaffold/PageSection.tsx';
import { SectionHeading } from '../../editorial/primitives/blocks/scaffold/SectionHeading.tsx';
import { Badge } from '../../editorial/primitives/controls/Badge.tsx';
import { Button } from '../../editorial/primitives/controls/Button.tsx';
import { Panel } from '../../editorial/primitives/feedback/Panel.tsx';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Cluster, Stack } from '../../editorial/primitives/layout/Flow.tsx';
import {
	bodySansMd,
	bodySansMdPretty,
	eyebrowMonoSm,
	noteSansSm,
	pageTitleHero,
} from '../../editorial/primitives/type/shared-styles.ts';
import { ToneMatrix } from './sections/color/Matrix.tsx';
import { ColorSwatches } from './sections/color/Swatches.tsx';
import { SpacingRuler } from './sections/layout/SpacingRuler.tsx';
import { SurfaceTreatments } from './sections/layout/SurfaceTreatments.tsx';
import { CjkLineBreak } from './sections/type/CjkLineBreak.tsx';
import { Typography } from './sections/type/Typography.tsx';
import { ImageCls } from './sections/widgets/ImageCls.tsx';
import { ReactionPicker } from './sections/widgets/ReactionPicker.tsx';
import { TableCode } from './sections/widgets/TableCode.tsx';
import type { DesignSystemTokenData } from './tokens.ts';

/**
 * DesignSystemPage — `/design-system` route surface (presentation only).
 *
 * Issue #1321 (owner re-review of the shipped production build): 「現在の
 * デザインシステムは意味を成していない」 — the page had grown to ~22,600 px
 * (desktop) / ~30,800 px (phone) and ~50 `<section>` elements, most of them
 * specimens of primitives and variants no shipped page uses, each with a
 * paragraph explaining the internal rule behind it. The owner's instruction
 * for this ticket: keep the public URL, but show ONLY the vocabulary the
 * live site actually builds with, and show it as EXAMPLES.
 *
 * What this page is now
 * ---------------------
 * The Home implementation is the visual source of truth (#1551 owner
 * review), not an ADR clause list. So the page demonstrates, in this
 * order, the five things a reader can actually see on the site:
 *
 *   01 色      the semantic surfaces / ink roles and the four field
 *              colours the cards borrow (ColorSwatches).
 *   02 文字    the shipped type scale and the three families.
 *   03 幅と余白 the two content measures and the spacing steps.
 *   04 面      the three surface levels a card can sit on.
 *   05 部品と状態 the real Button / TextLink / Panel / Badge, and the
 *              shipped reaction dialog, one of each — not a matrix of
 *              every state of every control.
 *
 * Removed from the public composition (they were specimen matrices or
 * evidence dumps, not vocabulary): the status/category matrix, the
 * four-system interactive-state matrix, the raw palette ramp, the
 * contrast ledger, and the eleven-anchor section index that existed only
 * because the page was too large to scan.
 *
 * Still here, and why
 * -------------------
 * Three blocks stay because a measurement harness reads their DOM in a
 * real browser, and this repository's Storybook build cannot host that
 * measurement (`scripts/cjk-line/break-measure.mjs` says so in its own
 * header — the build emits no preview `iframe.html`):
 *
 *   - the tone × variant matrix (`src/routes/design-system/sections/color/Matrix.tsx`)
 *     measured by `tests/browser/a11y/system-tones.spec.ts`;
 *   - the image / CLS fixture (`sections/widgets/ImageCls.tsx`) measured by
 *     `tests/browser/image-cls.spec.ts`;
 *   - the table / code and CJK fixtures (`sections/widgets/TableCode.tsx`,
 *     `sections/type/CjkLineBreak.tsx`) measured by
 *     `scripts/capture-a11y/code/snippet.mjs` and
 *     `scripts/cjk-line/break-measure.mjs`.
 *
 * Moving those to a non-public measurement route is the follow-up half of
 * Issue #1321 (it touches the SEO status matrix, the OGP contract, the
 * publication inventory and three capture scripts, so it is its own unit).
 * Until then they are labelled as fixtures in the copy instead of being
 * presented as design vocabulary.
 */
export function DesignSystemPage({ tokenData }: { tokenData: DesignSystemTokenData }) {
	return (
		<>
			<SkipLink />
			{/* Issue #1321 — the `h1` sits INSIDE the main landmark now: it
			    used to render above `<main>`, so the page's only heading was
			    outside the region it named. */}
			<main id="design-system-main" data-testid="design-system-main">
				<Hero />
				<ColorSection tokenData={tokenData} />
				<TypographySection />
				<SpacingSection />
				<SurfaceSection />
				<ToneSection />
				<PartsSection />
				<ImageSection />
				<TableCodeSection />
				<CjkSection />
			</main>
		</>
	);
}

/** The real pages, so the vocabulary has somewhere to be checked against. */
const EXAMPLE_LINKS: readonly { readonly href: string; readonly label: string }[] = [
	{ href: '/', label: 'ホーム' },
	{ href: '/about', label: '自己紹介' },
	{ href: '/portfolio', label: '制作物' },
	{ href: '/tools', label: 'ツール' },
	{ href: '/contact', label: '連絡' },
];

function Hero() {
	return (
		<PageSection
			labelledBy="design-system-hero-title"
			containerVariant="wide"
			rhythm="hero"
			data-section="design-system"
		>
			<Stack gap="3" className={css({ maxWidth: 'measure' })}>
				<span className={css(eyebrowMonoSm, { color: 'text.muted' })}>
					Design System · 実装から
				</span>
				<h1 id="design-system-hero-title" className={css(pageTitleHero)}>
					Design System
				</h1>
				<p lang="ja" className={css(bodySansMdPretty)}>
					このサイトが実際に使っている色・文字・幅・面・部品だけを載せています。規範はコードと各ページの実装が持ちます。
				</p>
			</Stack>
			<nav aria-label="実例のページ" className={css({ marginBlockStart: '6' })}>
				<p className={css(noteSansSm, { margin: '0' })}>
					<Cluster as="span" gap="3">
						{EXAMPLE_LINKS.map((item) => (
							<span key={item.href}>
								<TextLink href={item.href}>{item.label}</TextLink>
							</span>
						))}
					</Cluster>
				</p>
			</nav>
		</PageSection>
	);
}

function ColorSection({ tokenData }: { tokenData: DesignSystemTokenData }) {
	return (
		<PageSection labelledBy="design-system-color" containerVariant="wide">
			<SectionHeading
				id="design-system-color"
				eyebrow="01 — Color"
				title="色"
				description="色はモノクロの地の上にだけ載ります。分類は語・形・位置が担い、状態は分類色を借り、操作は墨です。"
				variant="spread"
			>
				<ColorSwatches tokenData={tokenData} />
			</SectionHeading>
		</PageSection>
	);
}

function TypographySection() {
	return (
		<PageSection labelledBy="design-system-typography" containerVariant="wide">
			<SectionHeading
				id="design-system-typography"
				eyebrow="02 — Typography"
				title="文字"
				description="heading (Zen Kaku Gothic New) / body (Noto Sans JP) / mono (JetBrains Mono) を、実際に使う scale で並べます。"
				variant="spread"
			>
				<Typography />
			</SectionHeading>
		</PageSection>
	);
}

function SpacingSection() {
	return (
		<PageSection labelledBy="design-system-spacing" containerVariant="wide">
			<SectionHeading
				id="design-system-spacing"
				eyebrow="03 — Spacing"
				title="幅と余白"
				description="読み物は 800px の段、索引は 1024px の段（#1657）。余白はその段の上で ≈1.618x に刻みます。左端は固定のラベル列で揃え、バーは塗りの幅だけで示します。"
				variant="spread"
			>
				<SpacingRuler />
			</SectionHeading>
		</PageSection>
	);
}

function SurfaceSection() {
	return (
		<PageSection labelledBy="design-system-surface" containerVariant="wide">
			<SectionHeading
				id="design-system-surface"
				eyebrow="04 — Surface"
				title="面"
				description="bg.canvas / bg.surface / accent.surface の三段を、border ではなく塗りの差だけで区別して示します。"
				variant="spread"
			>
				<SurfaceTreatments />
			</SectionHeading>
		</PageSection>
	);
}

/**
 * The section grounds (`tone`), as real bands rather than a swatch table:
 * this is the matrix the tone × variant contrast gate measures.
 */
function ToneSection() {
	return (
		<PageSection labelledBy="design-system-tone" containerVariant="wide">
			<SectionHeading
				id="design-system-tone"
				eyebrow="— Section ground"
				title="面の地"
				description="セクションの地は 8 種類。地ごとに墨を差し替え、地の上に置けるカードの variant が決まります。墨と地の対比は実画面で実測しています。"
				variant="spread"
			/>
			<ToneMatrix />
		</PageSection>
	);
}

function PartsSection() {
	return (
		<PageSection labelledBy="design-system-parts" containerVariant="wide">
			<SectionHeading
				id="design-system-parts"
				eyebrow="05 — Parts"
				title="部品と状態"
				description="実際に使っているボタン・リンク・カード・バッジを 1 つずつ。状態は hover / focus で、その場で確認できます。"
				variant="spread"
			>
				<Stack gap="6">
					<Cluster gap="3">
						<Button variant="primary">Primary</Button>
						<Button variant="secondary">Secondary</Button>
						<TextLink href="/about">インラインリンク</TextLink>
					</Cluster>
					<Panel variant="surface" frame radius="lg" padding="4">
						<Stack gap="2">
							<Cluster gap="2">
								<Badge>BADGE</Badge>
								<span lang="ja" className={css(noteSansSm, { margin: '0' })}>
									カード / 見出し + 一行の説明
								</span>
							</Cluster>
							<span lang="ja" className={css(bodySansMd, { margin: '0' })}>
								Panel は面・境界・radius を持ち、中のリンクや文字は呼び出し側が持ちます。
							</span>
						</Stack>
					</Panel>
					{/* The shipped dialog, measured by
					    tests/browser/a11y/keyboard-navigation.spec.ts. */}
					<ReactionPicker />
				</Stack>
			</SectionHeading>
		</PageSection>
	);
}

function ImageSection() {
	return (
		<PageSection labelledBy="design-system-image" containerVariant="wide">
			<SectionHeading
				id="design-system-image"
				eyebrow="— Image"
				title="画像の枠"
				description="計測用の固定データです。実運用の PortfolioMediaFigure をそのまま描画し、width/height・loading=lazy・placeholder の枠予約をブラウザで実測します。"
				variant="spread"
			>
				<ImageCls />
			</SectionHeading>
		</PageSection>
	);
}

function TableCodeSection() {
	return (
		<PageSection labelledBy="design-system-table-code" containerVariant="wide">
			<SectionHeading
				id="design-system-table-code"
				eyebrow="— Table & code"
				title="表とコード"
				description="計測用の固定データです。caption と scope 付きヘッダー、内部に閉じた横スクロール、キーボードで到達できるスクロール領域を、正常 / 空 / 失敗 / 縮小の 4 状態で示します。"
				variant="spread"
			>
				<TableCode />
			</SectionHeading>
		</PageSection>
	);
}

function CjkSection() {
	return (
		<PageSection labelledBy="design-system-cjk" containerVariant="wide">
			<SectionHeading
				id="design-system-cjk"
				eyebrow="— CJK line-break"
				title="禁則処理"
				description="計測用の固定データです。ja / zh-Hans / zh-Hant / ko を 3 段階の opt-in で並べ、狭い幅での折り返しと禁則を実測します。"
				variant="spread"
			>
				<CjkLineBreak />
			</SectionHeading>
		</PageSection>
	);
}

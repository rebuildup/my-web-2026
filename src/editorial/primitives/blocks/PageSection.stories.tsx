import type { Meta, StoryObj } from '@storybook/react';
import { css } from '../../../../styled-system/css';
import { PageSection } from './PageSection.tsx';
import { SectionHeading } from './SectionHeading.tsx';

/**
 * PageSection owns the section-level surface decisions (ADR-0022
 * C-1/C-3). Since Issue #1562 its defaults are the Home standard
 * (`src/routes/index.tsx`): the 800px reading measure as the default
 * content width, the whitespace beat of Home's `rowGap 6 / 8`, and
 * the full-bleed tone plate with an opt-in `border.subtle` hairline.
 * Each story exercises a different rhythm / tone / separator face.
 */
const meta = {
	title: 'editorial/PageSection',
	component: PageSection,
	parameters: { layout: 'padded' },
	tags: ['autodocs'],
} satisfies Meta<typeof PageSection>;

export default meta;
type Story = StoryObj<typeof meta>;

const demoText = css({
	fontFamily: 'sans',
	fontSize: 'md',
	lineHeight: '1.6',
	color: 'text.default',
});

/** The default face: `rhythm="body"` + the 800px reading measure. */
export const Body: Story = {
	args: {
		labelledBy: 'body-heading',
		name: 'body',
		children: (
			<>
				<SectionHeading
					id="body-heading"
					eyebrow="Body"
					title="既定の body リズム"
					description="Issue #1562 で既定となった Home 標準の面: 本文幅は 800px 読書計測、余白は Home の rowGap 拍。"
				/>
				<p className={demoText}>
					セクションの中身。PageSection がリズムの拍を所有し、呼び出し側は余白を手で置かない。
				</p>
			</>
		),
	},
};

/** The page entry — one per page, Home hero の paddingBlock（6 / 10）。 */
export const Hero: Story = {
	args: {
		rhythm: 'hero',
		labelledBy: 'hero-heading',
		name: 'hero',
		children: (
			<>
				<SectionHeading
					id="hero-heading"
					eyebrow="Hero"
					title="ページの入口"
					description="hero リズム。Home のヒーロー帯と同じ paddingBlock（base 6 / md 10）。"
				/>
				<p className={demoText}>1 ページに 1 つだけ置けるエントリーセクション。</p>
			</>
		),
	},
};

/**
 * The opt-in full-width hairline — Home のフッター帯と同じ
 * `border.subtle` の 1px（`src/routes/index.tsx:735-738`）。
 */
export const SeparatorHairline: Story = {
	args: {
		labelledBy: 'separator-heading',
		separator: true,
		children: (
			<>
				<SectionHeading
					id="separator-heading"
					eyebrow="Separator"
					title="罫線区切り"
					description="separator を指定したときだけ、セクション上端に Home のフッター髪線と同一の border.subtle 1px が引かれる。"
				/>
				<p className={demoText}>Home はセクション間を余白だけで区切る。罫線はオプトイン。</p>
			</>
		),
	},
};

/**
 * The full-bleed tone band: the plate spans the viewport, the content
 * stays on the reading measure — Home の帯（`#works`）と同じ構造。
 */
export const ToneBandSunken: Story = {
	args: {
		tone: 'sunken',
		labelledBy: 'tone-heading',
		name: 'sunken',
		children: (
			<>
				<SectionHeading
					id="tone-heading"
					eyebrow="Tone"
					title="フルブリードのトーン帯"
					description="トーン帯はビューポート端まで広がり、本文だけが計測幅に収まる。"
				/>
				<p className={demoText}>トーンの ink リバインドは内容側にだけ掛かる（Issue #1110）。</p>
			</>
		),
	},
};

/** The deliberate rhythm change — a section whose role earns a larger beat. */
export const Feature: Story = {
	args: {
		rhythm: 'feature',
		labelledBy: 'feature-heading',
		children: (
			<>
				<SectionHeading
					id="feature-heading"
					eyebrow="Feature"
					title="意図的な変拍"
					description="feature リズム。Home の拍（6 / 8）を全面に取る、役割が得た大きめの呼吸。"
				/>
				<p className={demoText}>
					連続する feature セクションはレビュー findings（layout-system.md §3）。
				</p>
			</>
		),
	},
};

/** The 1024px page canvas — utility / index surfaces opt in explicitly. */
export const WideOptIn: Story = {
	args: {
		containerVariant: 'wide',
		labelledBy: 'wide-heading',
		children: (
			<>
				<SectionHeading
					id="wide-heading"
					eyebrow="Wide"
					title="1024px キャンバス（オプトイン）"
					description={
						'utility / index 面だけが containerVariant="wide" を明示する。既定は 800px 読書計測。'
					}
				/>
				<p className={demoText}>
					Issue #1562 で既定が default（800px）になったため、wide は意味の選択。
				</p>
			</>
		),
	},
};

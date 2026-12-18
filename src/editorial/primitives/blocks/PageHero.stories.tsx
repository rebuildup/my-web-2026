import type { Meta, StoryObj } from '@storybook/react';
import { PageHero } from './PageHero.tsx';

/**
 * PageHero — the entry band every public page opens with (Issue
 * #1163, refreshed onto the Home full-bleed band basis in #1553).
 *
 * Every story uses ONLY props that exist on the component's public
 * contract (labelledBy / eyebrow / title / titleEn / description /
 * asideLabel / aside / children / containerVariant) — the same file
 * renders against the pre-refresh snapshot for Before/After capture,
 * so no story may depend on a prop the base component does not have.
 */
const meta = {
	title: 'editorial/PageHero',
	component: PageHero,
	parameters: { layout: 'padded' },
	tags: ['autodocs'],
} satisfies Meta<typeof PageHero>;

export default meta;
type Story = StoryObj<typeof meta>;

const sampleAside = (
	<ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: '8px' }}>
		<li>はじめに — このページの立ち位置</li>
		<li>経歴 — 制作と学びの年表</li>
		<li>スキル — 採用している技術の根拠</li>
	</ul>
);

/** The full composition: title block + bottom-aligned aside column. */
export const Default: Story = {
	args: {
		labelledBy: 'pagehero-default-title',
		eyebrow: '/example · profile',
		title: 'ページの見出し',
		titleEn: 'Page heading',
		description:
			'ページの導入文。ヒーロー帯は画面の端から端まで広がり、本文は 800px の読書 measure に乗ります。',
		asideLabel: 'Sections',
		aside: sampleAside,
		children: (
			<p style={{ margin: '16px 0 0', color: '#475569' }}>
				タイトルブロックに続く補助コンテンツ（チップやステータス行）はここに入ります。
			</p>
		),
	},
};

/**
 * The aside is optional: a page with nothing for the right column
 * keeps the title-led hero — a deliberate title page, not a hole.
 */
export const TitlePage: Story = {
	args: {
		labelledBy: 'pagehero-title-page-title',
		eyebrow: '/example · notice',
		title: '右カラムのないヒーロー',
		titleEn: 'A hero without an aside',
		description: '余白は意図的なタイトルページとして読まれます。',
	},
};

/** The bilingual title renders as two blocks inside one `<h1>`. */
export const Bilingual: Story = {
	args: {
		labelledBy: 'pagehero-bilingual-title',
		eyebrow: '/example · bilingual',
		title: 'データと保持期間',
		titleEn: 'Data and retention',
		description: '日本語の見出しと英語の見出しは、それぞれ独立した行に組み上がります。',
	},
};

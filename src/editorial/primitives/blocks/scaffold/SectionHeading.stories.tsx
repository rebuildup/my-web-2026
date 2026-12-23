import type { Meta, StoryObj } from '@storybook/react';
import { SectionHeading } from './SectionHeading.tsx';

/**
 * SectionHeading establishes the section rhythm used across the
 * Marketing layout family. Each story exercises a different eyebrow /
 * description / children combination. Issue #1563: the cluster's
 * faces follow the Home standard; Issue #1618 sizes the title to the
 * Home-basis section face (`lg` / 18px, 700 — below the page `h1`'s
 * 24px), the eyebrow is the Home muted note
 * (`noteSansSm`), the description is the Home sub-line
 * (`bodySansMd`).
 */
const meta = {
	title: 'editorial/SectionHeading',
	component: SectionHeading,
	parameters: { layout: 'padded' },
	tags: ['autodocs'],
} satisfies Meta<typeof SectionHeading>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
	args: {
		eyebrow: 'Capabilities',
		title: 'できごと / What’s here',
		description:
			'個人 Platform の機能領域。公開状態は各 capability の badge を正として、順に組み立てていく。',
	},
};

export const TitleOnly: Story = {
	args: {
		title: 'タイトルだけのパターン',
	},
};

/**
 * Issue #792 — a bilingual title is two blocks. The JA half and its EN
 * rendering never share a line, at any width.
 */
export const Bilingual: Story = {
	args: {
		eyebrow: 'Capabilities',
		title: 'できごと',
		titleEn: "What's here",
		description:
			'個人 Platform の機能領域。公開状態は各 capability の badge を正として、順に組み立てていく。',
	},
};

/**
 * Issue #1563 — the `spread` variant had no story. The heading
 * cluster fills the 4/12 left column; the right column carries the
 * section body via `children`.
 */
export const Spread: Story = {
	args: {
		id: 'spread-demo',
		eyebrow: '02 — Next',
		title: 'この活動について話す',
		titleEn: 'Keep in touch',
		description: '仕事の相談・掲載の訂正は contact の verified channel からどうぞ。',
		variant: 'spread',
		children: (
			<div
				style={{
					padding: '24px',
					border: '1px dashed #cbd5e1',
					borderRadius: '8px',
					color: '#475569',
				}}
			>
				Section の中身 (cards / list / table) は children 経由でここへ。
			</div>
		),
	},
};

export const WithIdForAria: Story = {
	args: {
		id: 'demo-section',
		eyebrow: 'aria-labelledby',
		title: 'id 付きは aria-labelledby で参照できる',
		description: 'Section が aria-labelledby でこの heading を指せる。',
	},
};

export const WithChildren: Story = {
	args: {
		id: 'children-demo',
		eyebrow: 'With children',
		title: 'children スロット',
		description: 'Section の中身 (cards / list / table) は children 経由でここへ。',
		children: (
			<div
				style={{
					padding: '24px',
					border: '1px dashed #cbd5e1',
					borderRadius: '8px',
					color: '#475569',
				}}
			>
				Section の中身 (cards / list / table) は children 経由でここへ。
			</div>
		),
	},
};

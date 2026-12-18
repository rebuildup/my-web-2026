import type { Meta, StoryObj } from '@storybook/react';
import { css } from '../../../../styled-system/css';
import { MaterialSymbol } from '../media/Symbol.tsx';
import { Button } from './Button.tsx';

/**
 * Button — variant face reference (Issue #1565).
 *
 * `Editorial/Controls` (gallery.stories.tsx) already shows the whole
 * controls family; this story owns the Button primitive alone and
 * documents the Home-basis faces: the resting `secondary` hairline
 * frame, the tonal `ghost` hover, and the `sm` density the Home hero
 * confirms (`src/routes/index.tsx:602-654`).
 */

const meta: Meta<typeof Button> = {
	title: 'Editorial/Controls/Button',
	component: Button,
	argTypes: {
		variant: { control: { type: 'select' }, options: ['primary', 'secondary', 'ghost', 'link'] },
		size: { control: { type: 'select' }, options: ['sm', 'md'] },
		shape: { control: { type: 'select' }, options: ['default', 'pill'] },
		frame: { control: { type: 'select' }, options: ['subtle', 'strong'] },
	},
};
export default meta;

type Story = StoryObj<typeof Button>;

export const AllVariants: Story = {
	render: () => (
		<div className={css({ display: 'flex', flexWrap: 'wrap', gap: '4', alignItems: 'center' })}>
			<Button variant="primary">Primary</Button>
			<Button variant="secondary">Secondary</Button>
			<Button variant="secondary" frame="strong">
				Secondary (strong frame)
			</Button>
			<Button variant="ghost">Ghost</Button>
			<Button variant="link">Link button</Button>
		</div>
	),
};

export const Sizes: Story = {
	render: () => (
		<div className={css({ display: 'flex', flexWrap: 'wrap', gap: '4', alignItems: 'center' })}>
			<Button variant="secondary" size="sm">
				Small secondary
			</Button>
			<Button variant="secondary" size="md">
				Medium secondary
			</Button>
			<Button variant="ghost" size="sm">
				Small ghost
			</Button>
			<Button variant="ghost" size="md">
				Medium ghost
			</Button>
		</div>
	),
};

/**
 * The Home hero control row restated with the primitive's defaults:
 * ghost social controls, then the subtle-framed secondary work links
 * — after Issue #1565 this row needs no per-call-site `frame` prop.
 */
export const HomeBasisRow: Story = {
	render: () => (
		<nav aria-label="Home basis" className={css({ display: 'flex', flexWrap: 'wrap', gap: '2' })}>
			<Button variant="ghost" size="sm">
				リンク集
			</Button>
			<Button variant="ghost" size="sm">
				お問い合わせ
			</Button>
			<Button variant="secondary" size="sm">
				作品を見る
			</Button>
			<Button variant="secondary" size="sm">
				Webツールを使う
			</Button>
		</nav>
	),
};

export const WithIcon: Story = {
	render: () => (
		<div className={css({ display: 'flex', flexWrap: 'wrap', gap: '4', alignItems: 'center' })}>
			<Button variant="secondary" size="sm" icon={<MaterialSymbol d="M2 8h12M10 4l4 4-4 4" />}>
				作品を見る
			</Button>
			<Button variant="ghost" size="sm" icon={<MaterialSymbol d="M2 8h12M10 4l4 4-4 4" />}>
				リンク集
			</Button>
			<Button variant="primary" size="sm" icon={<MaterialSymbol d="M2 8h12M10 4l4 4-4 4" />}>
				Primary with icon
			</Button>
		</div>
	),
};

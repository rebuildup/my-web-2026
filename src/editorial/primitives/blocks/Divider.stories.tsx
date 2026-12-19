import type { Meta, StoryObj } from '@storybook/react';
import { Container } from '../layout/Container.tsx';
import { Divider } from './Divider.tsx';

/**
 * Divider stories (Issue #1582). Each story places the rule inside a
 * `Container` so the content-width contract is visible: the hairline
 * stops at the content column edge, never at the viewport edge.
 */
const meta = {
	title: 'editorial/Divider',
	component: Divider,
	parameters: { layout: 'padded' },
	tags: ['autodocs'],
	decorators: [
		(Story) => (
			<Container variant="default">
				<Story />
			</Container>
		),
	],
} satisfies Meta<typeof Divider>;

export default meta;
type Story = StoryObj<typeof meta>;

const Block = ({ children }: { children: string }) => (
	<p style={{ margin: 0, padding: '16px 0', color: '#475569' }}>{children}</p>
);

/** Semantic `<hr>` between two content blocks (the default). */
export const Semantic: Story = {
	render: (args) => (
		<div>
			<Block>上のコンテンツブロック</Block>
			<Divider {...args} />
			<Block>下のコンテンツブロック</Block>
		</div>
	),
};

/** Purely visual rule: `<div aria-hidden="true">`, out of the a11y tree. */
export const Decorative: Story = {
	...Semantic,
	args: { decorative: true },
};

/** The same hairline on the wide (1024px) page canvas. */
export const WideCanvas: Story = {
	...Semantic,
	decorators: [
		(Story) => (
			<Container variant="wide">
				<Story />
			</Container>
		),
	],
};

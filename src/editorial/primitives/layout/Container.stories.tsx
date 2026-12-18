import type { Meta, StoryObj } from '@storybook/react';
import { css } from '../../../../styled-system/css';
import { Container } from './Container.tsx';

/**
 * Container is the canonical page-width wrapper. Its width variants
 * (Issue #1517, DS-1) are semantic: `default` is the 800px reading
 * measure (`sizes.measure`), `wide` the 1024px page canvas
 * (`sizes.page`), `fullBleed` removes the cap. The gutter ramp
 * (16 / 24 / 32 px) is shared by every variant — resize the preview
 * frame to inspect the responsive margins.
 */
const meta = {
	title: 'editorial/Container',
	component: Container,
	parameters: { layout: 'fullscreen' },
	tags: ['autodocs'],
} satisfies Meta<typeof Container>;

export default meta;
type Story = StoryObj<typeof meta>;

function Frame({ label }: { label: string }) {
	return (
		<div
			className={css({
				paddingBlock: '8',
				borderRadius: 'md',
				backgroundColor: 'bg.subtle',
				textAlign: 'center',
				fontFamily: 'sans',
				color: 'text.muted',
			})}
		>
			{label}
		</div>
	);
}

export const Default: Story = {
	render: () => (
		<Container>
			<Frame
				label={
					'Container variant=\u201cdefault\u201d \u2014 the 800px reading measure (sizes.measure).'
				}
			/>
		</Container>
	),
};

export const Wide: Story = {
	render: () => (
		<Container variant="wide">
			<Frame
				label={
					'Container variant=\u201cwide\u201d \u2014 the 1024px page canvas (sizes.page). PageSection renders this.'
				}
			/>
		</Container>
	),
};

export const FullBleed: Story = {
	render: () => (
		<Container variant="fullBleed">
			<Frame
				label={
					'Container variant=\u201cfullBleed\u201d \u2014 no width cap (galleries, media bands); gutters still apply.'
				}
			/>
		</Container>
	),
};

export const AsSection: Story = {
	render: () => (
		<Container as="section">
			<h2
				className={css({
					margin: '0',
					fontFamily: 'sans',
					fontSize: 'lg',
					fontWeight: '700',
				})}
			>
				Container with `as="section"` for landmark wrappers
			</h2>
		</Container>
	),
};

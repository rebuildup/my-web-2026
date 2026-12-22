import type { Meta, StoryObj } from '@storybook/react';
import type { ComponentProps } from 'react';
import { css } from '../../../../styled-system/css';
import { PageSection } from '../blocks/scaffold/PageSection.tsx';
import { Panel } from './Panel.tsx';

/**
 * Panel stories — the Home-basis card reference (Issue #1554).
 *
 * The default story IS the Home flat card: `bg.surface`, `radius md`,
 * Home-rhythm padding, no hairline, no shadow — what
 * `src/routes/index.tsx` hand-rolls for its WorkLink / WorkThumbnail
 * frames. The remaining stories show the closed variant vocabulary
 * and the opt-in `frame` / `float` escape hatches, so a screenshot of
 * this file is the Before / After / Home comparison surface for the
 * refresh.
 */

const meta: Meta = { title: 'Editorial/Panel' };
export default meta;

type Story = StoryObj;

function Card({
	label,
	body,
	...props
}: ComponentProps<typeof Panel> & { label: string; body: string }) {
	return (
		<Panel {...props}>
			<div className={css({ fontSize: 'xs', color: 'text.muted' })}>{label}</div>
			<div className={css({ fontSize: 'lg', fontWeight: 'bold', color: 'text.default' })}>
				{body}
			</div>
		</Panel>
	);
}

/** The default face = the Home card basis (flat, no hairline, no shadow). */
export const HomeBasisDefault: Story = {
	render: () => (
		<div
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '4',
				maxWidth: '420px',
			})}
		>
			<Card label="Panel default (Issue #1554)" body="Home flat card — bg.surface / md" />
			<Card label="Small card scale" body="radius sm — WorkThumbnail basis" radius="sm" />
			<Card label="Pre-refresh default" body="frame hairline + float shadow" frame float />
		</div>
	),
};

/** The closed surface vocabulary on the page ground. */
export const VariantSet: Story = {
	render: () => (
		<div
			className={css({
				display: 'grid',
				gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
				gap: '4',
				maxWidth: '720px',
			})}
		>
			<Card label="surface" body="bg.surface — Home card" />
			<Card label="subtle" body="bg.subtle — recessed well" />
			<Card label="plain" body="transparent — grouping only" />
			<Card label="inverse" body="bg.inverse — exit plate" />
		</div>
	),
};

/** The field.* classification surfaces with their ink rebind. */
export const FieldVariants: Story = {
	render: () => (
		<div
			className={css({
				display: 'grid',
				gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
				gap: '2',
				maxWidth: '720px',
			})}
		>
			<Card label="field.design" body="Design" variant="field.design" padding="4" />
			<Card label="field.code" body="Code" variant="field.code" padding="4" />
			<Card label="field.writing" body="Writing" variant="field.writing" padding="4" />
		</div>
	),
};

/** `frame` / `float` stay opt-in: Home cards carry neither by default. */
export const FrameAndFloatOptIn: Story = {
	render: () => (
		<div
			className={css({
				display: 'grid',
				gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
				gap: '4',
				maxWidth: '720px',
			})}
		>
			<Card label="default" body="flat (Home basis)" />
			<Card label="frame" body="border.subtle hairline" frame />
			<Card label="float" body="cardFloat resting shadow" float />
		</div>
	),
};

/** The pairing contract still enforced inside section tones. */
export const TonePairing: Story = {
	render: () => (
		<div
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '6',
				maxWidth: '720px',
			})}
		>
			<PageSection tone="ground" label="tone=ground">
				<Card label="surface on ground" body="allowed — page ladder" variant="surface" />
			</PageSection>
			<PageSection tone="field.code" label="tone=field.code">
				<Card
					label="field.code on field.code"
					body="allowed — classification"
					variant="field.code"
				/>
			</PageSection>
		</div>
	),
};

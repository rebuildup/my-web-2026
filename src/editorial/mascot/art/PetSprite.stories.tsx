import type { Meta, StoryObj } from '@storybook/react';
import { PetSprite } from './PetSprite.tsx';

/**
 * The companion character (Issue #274).
 *
 * The component is a page-level floating overlay, so every story is the
 * same picture in a different corner: drag it, scroll the story iframe,
 * or move the pointer near it to see the reactions. Motion is
 * unconditional (Issue #1534): the same greeting, gaze and travel
 * strip play whatever `prefers-reduced-motion` reports.
 *
 * Storybook is a demo surface, so this file stays outside the public
 * copy gate for the same reason every other `*.stories.tsx` does.
 */
const meta: Meta<typeof PetSprite> = {
	title: 'Editorial/PetSprite',
	component: PetSprite,
	parameters: {
		docs: {
			description: {
				component:
					'Melty, the site companion. A page-level fixed overlay that can be dragged, greets once on arrival, looks the way the reader scrolls, looks at a nearby pointer, and shows the travel strip only while it is actually being moved. No buttons. Every reaction plays unconditionally — `prefers-reduced-motion: reduce` does not stop it (Issue #1534).',
			},
		},
	},
};
export default meta;

type Story = StoryObj<typeof PetSprite>;

export const Interactive: Story = { args: {} };

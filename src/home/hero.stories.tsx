import type { Meta, StoryObj } from '@storybook/react';
import { Hero } from './hero.tsx';

/**
 * Hero stories (Issue #925 second pass).
 *
 * The hero is the page's editorial entry — the 現在地 statement in
 * normal flow content. The advertising surfaces are a separate axis
 * and live in `src/home/ads/` (see `home/Ads` stories), placed around
 * the content sections by the composer. See
 * `docs/verification/home/925-ad-reproduction/README.md` for the
 * observed source ads and verification evidence.
 *
 * Accessibility contract kept from Issue #287: exactly one `h1`
 * whose accessible name is `my-web-2026`, inside
 * `section[aria-labelledby="hero-title"]`.
 */
const meta = {
	title: 'home/Hero',
	component: Hero,
	parameters: { layout: 'fullscreen' },
	tags: ['autodocs'],
} satisfies Meta<typeof Hero>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/**
 * Issue #1339 — the evidence rail: the selection's lead cover at
 * plate scale with the next works as hairline-separated rows, above
 * the section index. `coverUrl` points at a committed public asset
 * so the story renders real imagery offline.
 */
export const WithWorks: Story = {
	args: {
		works: [
			{
				slug: 'kosen-fes-2025',
				title: 'kosen-fes-2025',
				meta: '2025 — Web development',
				coverUrl: '/tool-previews/mic-level.webp',
				coverAlt: 'kosen-fes-2025 のカバー画像',
				coverWidth: 1200,
				coverHeight: 669,
			},
			{
				slug: 'multislicer',
				title: 'MultiSlicer',
				meta: '2025 — Development',
				coverUrl: '/tool-previews/pomodoro.webp',
				coverAlt: 'MultiSlicer のカバー画像',
				coverWidth: 1200,
				coverHeight: 669,
			},
			{
				slug: 'my-web-2026',
				title: 'my-web-2026',
				meta: '2026 — Development',
				coverUrl: '/tool-previews/prototype.webp',
				coverAlt: 'my-web-2026 のカバー画像',
				coverWidth: 1200,
				coverHeight: 669,
			},
		],
	},
};

export const StackAtMd: Story = {
	parameters: {
		viewport: {
			defaultViewport: 'tablet',
		},
	},
};

export const Narrow: Story = {
	parameters: {
		viewport: {
			defaultViewport: 'mobile1',
		},
	},
};

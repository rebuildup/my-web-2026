import type { Meta, StoryObj } from '@storybook/react';
import {
	activityTimelineFixture,
	emptyActivityTimelineFixture,
	failedActivityTimelineFixture,
} from '../../activity/fixtures.ts';
import { sortActivityTimelineItems } from '../../activity/merge.ts';
import { ActivityArchive, ActivityRecent, ActivityTimelineStateBlock } from './Timeline.tsx';

/**
 * /activity surface stories (Issue #352 verification; round-4 split).
 *
 * All stories render the committed `fixtures.ts` — synthetic review
 * data that exercises every kind (`release` / `article` / `work`),
 * the authored `dateLabel` path and each honest state:
 *
 *   - `Recent` — the 近況 protagonist block: latest items, feature
 *     entry first.
 *   - `Archive` — the selectable archive: 年 / 区分 chips + pager.
 *   - `Empty` — sources healthy, zero items: the honest
 *     「掲載できる活動はまだありません。」 state.
 *   - `SourcesFailed` — github + portfolio `failed`, articles
 *     `unconfigured`: the body keeps per-source health and says
 *     「活動ソースを取得できませんでした。」 — never an
 *     "empty = no activity" lie.
 *   - `Unavailable` — `timeline: null`, the assembly-failure state.
 */
const meta = {
	title: 'activity/ActivityTimeline',
	parameters: { layout: 'padded' },
	tags: ['autodocs'],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const sortedFixture = {
	...activityTimelineFixture,
	items: sortActivityTimelineItems(activityTimelineFixture.items),
};

export const Recent: Story = {
	render: () => <ActivityRecent timeline={sortedFixture} />,
};

export const Archive: Story = {
	render: () => <ActivityArchive timeline={sortedFixture} />,
};

export const Empty: Story = {
	render: () => <ActivityTimelineStateBlock timeline={emptyActivityTimelineFixture} />,
};

export const SourcesFailed: Story = {
	render: () => <ActivityTimelineStateBlock timeline={failedActivityTimelineFixture} />,
};

export const Unavailable: Story = {
	render: () => <ActivityTimelineStateBlock timeline={null} />,
};

import { z } from 'zod';

// A purpose can only be published against its corresponding profile.
// No addresses or handles are accepted in this second, narrower inventory.
const ChannelSchema = z.discriminatedUnion('id', [
	z.strictObject({ id: z.literal('x-tech'), purpose: z.literal('technical'), active: z.boolean() }),
	z.strictObject({
		id: z.literal('x-design'),
		purpose: z.literal('design'),
		active: z.boolean(),
	}),
]);

export const ChannelsFileSchema = z.object({
	channels: z
		.array(ChannelSchema)
		.refine(
			(channels) => new Set(channels.map((channel) => channel.id)).size === channels.length,
			'Each public profile must have one publication decision',
		),
});

type Channel = z.infer<typeof ChannelSchema>;

export function selectPublishedChannels(channels: readonly Channel[]) {
	return channels.filter((channel) => channel.active).map(({ id, purpose }) => ({ id, purpose }));
}

export type ContactChoice = ReturnType<typeof selectPublishedChannels>[number];

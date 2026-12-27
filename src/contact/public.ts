import channelsJson from './channels.json' with { type: 'json' };
import { ChannelsFileSchema, selectPublishedChannels } from './schema.ts';

// Keep the publication decision on the server. Malformed configuration
// fails the committed-data test and cannot publish an unreviewed route.
export function getPublishedChannels() {
	const parsed = ChannelsFileSchema.safeParse(channelsJson);
	return parsed.success ? selectPublishedChannels(parsed.data.channels) : [];
}

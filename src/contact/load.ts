import { createServerFn } from '@tanstack/react-start';
import type { PublicContactChannel } from './public.ts';

/** What the `/contact` loader returns (Issue #1009, Issue #1558). */
export interface ContactChannelsPayload {
	readonly channels: readonly PublicContactChannel[];
}

/**
 * The `/contact` channel list, resolved server-side (Issue #1009).
 *
 * `src/contact/public.ts` imports `channels.json` at module scope.
 * A route file is isomorphic — anything it imports at the top level
 * is evaluated for the client bundle too — so calling
 * `getPublishedPublicChannels` directly from the route loader shipped
 * the entire channel file (including `$note` provenance and retired
 * entries) to every visitor's browser. This server function is the
 * boundary: the client receives only the projected records the page
 * renders, and `public.ts` stays out of the client graph because the
 * import below is type-only and the value import is deferred into
 * the handler.
 *
 * Issue #1558 dropped the `unverifiableCount` field from this payload:
 * the page no longer reports how many records failed a check. That was
 * internal state, and the publication gate has no failing state to
 * report — a channel is either published or it is not in the file.
 */
export const getContactChannels = createServerFn({ method: 'GET' }).handler(
	async (): Promise<ContactChannelsPayload> => {
		const { getPublishedPublicChannels } = await import('./public.ts');
		return { channels: getPublishedPublicChannels() };
	},
);

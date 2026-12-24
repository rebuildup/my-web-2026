import channelsJson from './channels.json' with { type: 'json' };
import {
	type Channel,
	ChannelsFileSchema,
	type Purpose,
	type Service,
	selectPublishedChannels,
} from './schema.ts';

/**
 * The channel shape the public page receives (Issue #1009, re-cut by
 * Issue #1558).
 *
 * A raw record is repo data: it carries `active` (the publication
 * switch) and a `$note` (why the owner published or retired it). The
 * route loader serialises whatever it returns into the `$_TSR`
 * hydration payload, so handing the page the raw record would publish
 * deployment bookkeeping to every visitor. The projection below keeps
 * exactly what `ContactPage` renders: which service, which handle, what
 * it is for, and where it goes.
 *
 * Issue #1558 removed `verifiedDaysAgo` and `audit` from this type. They
 * were the page's freshness clock, and the owner retired that model:
 * the page answers "which route reaches this person", and a date is not
 * part of the answer.
 */
export interface PublicContactChannel {
	readonly id: string;
	readonly label: string;
	readonly service: Service;
	readonly handle: string;
	readonly purpose: Purpose;
	readonly url: string;
}

/**
 * `/contact` public surface (Issue #103).
 *
 * Channel data lives in `src/contact/channels.json` (repo-controlled).
 * The file is imported and validated at build time through the same Zod
 * schema the tests use, and the publication gate
 * (`selectPublishedChannels`) runs at render time — it depends on the
 * file only, so the page cannot differ between two requests for the
 * same deploy.
 *
 * Why this module exists:
 *   - The route file is the framework contract (`createFileRoute`)
 *     and SHOULD stay thin.
 *   - The page composition (`ContactPage`) is the presentational
 *     concern; it reads the result of this module through the
 *     loader, not the raw JSON.
 *   - Tests can import this module directly to assert the schema
 *     + gate behaviour without dragging the Router into Vitest.
 */

const parsed = ChannelsFileSchema.safeParse(channelsJson);
if (!parsed.success) {
	// Fail at module-evaluation time (SSR Worker boot) if the file
	// is malformed — better than a silently shorter list.
	throw new Error(`[contact] channels.json failed schema validation:\n${parsed.error.message}`);
}

export const RAW_CHANNELS: readonly Channel[] = parsed.data.channels;

/**
 * The channels the page lists: the ones the owner published.
 *
 * Fail-closed by construction — `channels.json` is parsed by
 * `ChannelsFileSchema` before this module exports anything, so a record
 * with an unparseable URL or a malformed id throws at Worker boot and
 * never reaches here half-valid. What is left is the owner's own
 * switch, applied by {@link selectPublishedChannels}.
 */
export function getPublishedChannels(): Channel[] {
	return selectPublishedChannels(RAW_CHANNELS);
}

/** The public projection of {@link getPublishedChannels}. */
export function getPublishedPublicChannels(): PublicContactChannel[] {
	return getPublishedChannels().map((channel) => ({
		id: channel.id,
		label: channel.label,
		service: channel.service,
		handle: channel.handle,
		purpose: channel.purpose,
		url: channel.url,
	}));
}

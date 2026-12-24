import { z } from 'zod';

/**
 * `/contact` channel schema (Issue #103, re-cut by Issue #1558).
 *
 * Channels are repo-controlled (NOT DB-backed) because public contact
 * routes are a deploy-time artefact: they change when the owner
 * publishes or retires one, not in response to a visitor.
 *
 * What Issue #1558 removed, and why
 * ---------------------------------
 * The surface used to be a VERIFICATION LEDGER: every channel carried
 * `verified_at`, the page computed `verifiedDaysAgo`, a 30-day audit
 * clock decided whether a row read 「verified」 or 「要再検証」, and the
 * public DTO, the route meta and the rendered text all carried that
 * internal bookkeeping. The owner's 2026-12-24 decision:
 *
 *   > 問い合わせの目的は訪問者が本人へ連絡できる経路を選ぶこと。
 *   > 公開基準は本人が公開を選択した現行の利用可能な連絡先。
 *   > 日付 / verified ラベル / 期限 / 監査件数 / 内部状態に依存させない。
 *
 * So the gate is now PUBLICATION, not elapsed time: a channel is listed
 * when the owner published it (`active: true`), its record is valid
 * (a parseable http(s) URL, a kebab-case id), and it states what it is
 * for (`purpose`). A date cannot make a live route dead, and a fresh
 * date cannot make a dead route live — the record cannot claim either,
 * which is why there is no date field left to claim it with.
 *
 * What the gate still refuses (the boundary the owner kept)
 * --------------------------------------------------------
 *   - `active: false` — the owner has not published it (or retired it).
 *   - a non-http(s) URL, an empty label, a malformed id — a record that
 *     cannot name a route a browser can open.
 *   - a missing `purpose` — a route with no stated reason is a bare
 *     address, and the page exists to answer "which way do I reach this
 *     person".
 *
 * The check is fail-closed: anything the schema cannot parse is thrown
 * at module evaluation (SSR Worker boot), never silently half-listed.
 */

export const PurposeSchema = z.enum([
	/** 採用 / hiring inquiries. */
	'recruitment',
	/** 技術的な議論 / engineering collaboration. */
	'technical',
	/** 作品・plugin 等の配布 / distribution feedback. */
	'distribution',
	/** 制作依頼 / commissioned work (NOT commission pricing — just intake). */
	'commission-intake',
	/** その他 / other (use sparingly). */
	'other',
]);
export type Purpose = z.infer<typeof PurposeSchema>;

/**
 * The service a route lives on — the thing a visitor recognises before
 * they read anything (`iconography`: a service mark, not a logo wall).
 * Closed vocabulary: adding a service is a decision, not a data edit.
 */
export const ServiceSchema = z.enum(['x', 'linkedin', 'github', 'booth', 'youtube']);
export type Service = z.infer<typeof ServiceSchema>;

const ChannelBaseSchema = z.object({
	/** Stable identifier — kebab-case, route-stable. */
	id: z
		.string()
		.min(1)
		.regex(/^[a-z0-9-]+$/, 'channel id must be kebab-case (lowercase, digits, dashes only)'),
	/** Display label — the service and the account, as a visitor names it. */
	label: z.string().min(1),
	/** Which service the route lives on. Drives the mark and the name. */
	service: ServiceSchema,
	/**
	 * The account handle as the service displays it (`@samuido`), or a
	 * display name when the service has no handle (`LinkedIn`). This is
	 * the line a visitor copies or recognises; it is never an address
	 * the record invented.
	 */
	handle: z.string().min(1),
	/** What this channel is for. Drives the 用途 line and the ordering. */
	purpose: PurposeSchema,
	/** Public URL. NOT a contact form endpoint. */
	url: z
		.string()
		.url()
		.refine((value) => value.startsWith('https://'), 'a published route must be https'),
	/** Whether the owner has published this route. */
	active: z.boolean(),
});

/** A raw channel record as it lives in `channels.json`. */
export type Channel = z.infer<typeof ChannelBaseSchema>;

/** Full file schema for `channels.json` — a list of channels. */
export const ChannelsFileSchema = z.object({
	channels: z.array(ChannelBaseSchema).readonly(),
});

/**
 * The order the page lists purposes in.
 *
 * A visitor arrives with a reason, not a preference for a service: the
 * page answers 「採用なら LinkedIn、技術なら X (技術)」 in the order the
 * reasons usually occur, and a route with no purpose sits last. This is
 * presentation order over the closed purpose vocabulary — it never
 * drops a published channel.
 */
export const PURPOSE_ORDER: readonly Purpose[] = [
	'recruitment',
	'commission-intake',
	'technical',
	'distribution',
	'other',
];

/**
 * Select the channels the public page may list.
 *
 * Publication is the only gate (see the module docstring): `active`
 * plus a record the schema accepted. There is no date to fall out of
 * fashion, so a published route stays published until the owner sets
 * `active: false` — which is exactly the switch the owner asked for.
 *
 * The result is ordered by {@link PURPOSE_ORDER}, then by label, so two
 * builds of the same file render the same page.
 */
export function selectPublishedChannels(input: readonly Channel[]): Channel[] {
	const rank = (purpose: Purpose) => {
		const index = PURPOSE_ORDER.indexOf(purpose);
		return index === -1 ? PURPOSE_ORDER.length : index;
	};
	return input
		.filter((channel) => channel.active)
		.slice()
		.sort((a, b) => {
			const byPurpose = rank(a.purpose) - rank(b.purpose);
			if (byPurpose !== 0) return byPurpose;
			return a.label.localeCompare(b.label, 'ja');
		});
}

/**
 * Active channels a misconfigured record would have published.
 *
 * Kept as a boundary report, NOT as page copy: the page never counts
 * unpublished rows (that is internal state, Issue #1558). It exists so
 * the loader's own test can assert the fail-closed behaviour — an
 * invalid record is dropped, not rendered.
 */
export function countUnpublishedChannels(input: readonly Channel[]): number {
	return input.filter((channel) => !channel.active).length;
}

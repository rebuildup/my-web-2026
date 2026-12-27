/**
 * The compact pointer rendered on every public page that mounts the
 * reactions widget but is NOT the home footer (Issue #370).
 *
 * The Home footer links to the full notice on `/privacy`.
 * Every other reaction surface (`/about`,
 * `/contact`, `/portfolio`, `/projects/dotfiles`, `/tools`) issues the
 * same `mw_actor_id` cookie and writes the same `reactions` rows, so
 * each of them renders this one-line pointer instead of duplicating
 * the registry. The wording lives here — not in the component — for
 * the same reason every other published sentence does: the privacy
 * obligation owns what the public surface may claim, and the contract
 * test can fail when the claim and the code diverge.
 *
 * What the sentence may and may not say
 * ------------------------------------
 *   - The first explicit add sets an HttpOnly cookie before the
 *     reaction write. A read or removal never issues it, and a failed
 *     write can leave the cookie without a corresponding reaction.
 *   - The analytics clause is consent-gated (`AnalyticsGate`,
 *     Issue #495). A reaction is independent of analytics consent.
 *   - It names no retention number and no deletion channel — those
 *     are the registry entries' job, and restating them here would
 *     create a second source that can drift.
 */
export const PUBLIC_COMPACT_DATA_NOTICE = {
	statement: {
		ja: '初めてリアクションを追加するとき、記録前に識別用の Cookie（mw_actor_id）を発行します。識別子は反応と一緒に保存します。閲覧解析は同意するまで行われません。',
		en: 'Before recording your first reaction, we set the mw_actor_id cookie. Its identifier is stored with your reaction. Analytics does not run until consent.',
	},
	/**
	 * The label of the link into the dedicated privacy notice. It restates
	 * the `<summary>` wording of `PrivacyNotice`
	 * (`src/home/privacy/notice.tsx`) — kept as data here so the
	 * pointer and its target cannot drift into naming two different
	 * notices.
	 */
	linkLabel: {
		ja: 'データと保持期間',
		en: 'Data and retention',
	},
} as const;

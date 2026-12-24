/**
 * How a legacy 2025 row id becomes a slug, at the migration boundary
 * (Issue #1621).
 *
 * Three scripts that read the 2025 portfolio rows — the summary check, the
 * production publish driver and the media uploader — each carried this
 * normalization under two names (`deriveSlug` twice, `normalizeSlug` once).
 * The bodies were identical: lowercase, `_` to `-`, drop everything that is
 * not `[a-z0-9-]`, collapse runs of `-`, trim the ends.
 *
 * Why it is one function and not three
 * ------------------------------------
 * The same legacy id has to produce the same slug in all three, or the check
 * reports a slug the publisher does not write. That agreement is the whole
 * point of the function, so it lives in one place.
 *
 * What it is NOT
 * --------------
 * This is not the portfolio slug grammar. `src/portfolio/data/schema.ts`
 * publishes `PORTFOLIO_SLUG_GRAMMAR`, the rule for a slug that is **authored**
 * for a published work (ADR-0017 / AGENTS.md §3: a URL slug is authored, never
 * derived, so normalization can never merge two distinct words onto one URL).
 * This function exists only for the migration side, where the input is a legacy
 * row id that has no authored slug yet; the result is a candidate that a human
 * can then edit. Read it as "how the old ids are spelled", not as "how a URL is
 * decided".
 */

/**
 * Candidate slug for a legacy 2025 row id.
 *
 * @param {string} legacyId the legacy id (for example `procon_pv_2025`)
 * @returns {string} lowercase, dash-separated, trimmed
 */
export function legacySlug(legacyId) {
	return legacyId
		.toLowerCase()
		.replace(/_/g, '-')
		.replace(/[^a-z0-9-]/g, '')
		.replace(/-+/g, '-')
		.replace(/^-|-$/g, '');
}

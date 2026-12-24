/**
 * The TanStack route-id contract (Issue #1621).
 *
 * A route file under `src/routes/**` declares its identity as
 * `createFileRoute('<id>')`, and that id is *almost* the URL a visitor
 * types. Three gates — the HTML standards gate, the route-coverage
 * ledger and the social-card gate — each had to answer the same two
 * questions about it:
 *
 *   - which published path does this id expose?
 *   - is this concrete sample an instance of this id?
 *
 * Both are one rule each, and both had been copied: `publishedPathForId`
 * and `isSampleUnderRoute` existed twice, `createFileRoute` was parsed
 * with two slightly different regular expressions, and a third copy of
 * the sample matcher sat in a browser spec. A gate that normalised an id
 * differently from its sibling would report a mismatch that does not
 * exist in the router, so the rule lives here and every gate imports it.
 *
 * Why normalisation is not "strip the punctuation"
 * ------------------------------------------------
 * The id carries two conventions that are directory mechanics, not URL
 * text:
 *
 *   - a trailing `_` opts a segment out of nesting, so the id
 *     `/admin/invitations_/accept` is the URL `/admin/invitations/accept`;
 *   - an index route keeps a trailing slash, so `/portfolio/` is
 *     `/portfolio`.
 *
 * Both are applied by the router's own generator, which is why comparing
 * two raw ids would report a mismatch for every nested route and every
 * index route — the two most common layouts in this repository.
 *
 * A dynamic segment (`$slug`) is a placeholder, never a URL: it matches
 * exactly one concrete segment, so `/portfolio/my-web-2026` is an
 * instance of `/portfolio/$slug` while `/portfolio` and `/portfolio/a/b`
 * are not. That precision is what lets a coverage claim name the page it
 * was actually measured at.
 *
 * This module is a leaf: it imports the regular-expression escaper and
 * nothing else, so a gate can read the contract without importing the
 * gate that happens to share the rule.
 */

import { escapeRegExp } from './text/escape.mjs';

/**
 * `createFileRoute('/admin/invitations_/accept')` — the route id.
 *
 * Both quoting styles are accepted because the generator and the
 * hand-written route files do not agree on one: a single-quoted id is
 * what `createFileRoute` receives today, but a formatter that prefers
 * double quotes must not silently turn a published route into an
 * undiscovered file.
 */
export const ROUTE_ID_PATTERN = /createFileRoute\(\s*(['"])([^'"]+)\1/;

/**
 * Route id → the path a visitor types.
 *
 * Applies the router's own normalisation (see the module comment):
 * nesting opt-out markers are dropped and the index route's trailing
 * slash is not part of the URL.
 *
 * @param {string} id route id, either quoted form already stripped
 * @returns {string} the absolute published path, always leading `/`
 */
export function publishedPathForId(id) {
	const segments = id
		.split('/')
		.filter((segment) => segment.length > 0)
		.map((segment) => segment.replace(/_$/, ''));
	return `/${segments.join('/')}`;
}

/**
 * A route is dynamic when any segment is a `$param`.
 *
 * @param {string} id route id
 * @returns {boolean} true when the route publishes a placeholder segment
 */
export function isDynamicId(id) {
	return id.split('/').some((segment) => segment.startsWith('$'));
}

/**
 * Is `sample` a concrete instance of the route published as `id`?
 *
 * A dynamic segment (`$slug`) is a placeholder, so it matches exactly
 * one concrete segment: `/portfolio/my-web-2026` is an instance of
 * `/portfolio/$slug`, while `/portfolio` and `/portfolio/a/b` are not.
 * The id's own conventions (the nesting opt-out `_` and the index
 * trailing slash) are normalised away first, so the comparison is
 * between two URLs rather than between two ids.
 *
 * @param {string} id route id
 * @param {string} sample concrete path that was measured
 * @returns {boolean} true when `sample` is an instance of `id`
 */
export function isSampleUnderRoute(id, sample) {
	const pattern = id
		.split('/')
		.filter((segment) => segment.length > 0)
		.map((segment) => (segment.startsWith('$') ? '[^/]+' : escapeRegExp(segment.replace(/_$/, ''))))
		.join('/');
	return new RegExp(`^/${pattern}$`).test(sample);
}

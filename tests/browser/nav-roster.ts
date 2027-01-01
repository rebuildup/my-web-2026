/**
 * Canonical nav roster shared by the Playwright gates.
 *
 * Mirrors `PUBLIC_NAV_ITEMS` in `src/editorial/menu/PublicNav.tsx` — order
 * is editorial, not alphabetical, and the list is already filtered to the
 * release selection (`isPublishedPage`, Issue #1781). Kept as a plain
 * string list so a node-side spec can assert the count without importing
 * the React component (and its Panda CSS runtime).
 */
export const NAV_ROSTER: ReadonlyArray<string> = [
	'/portfolio',
	'/tools',
	'/about',
	'/links',
	'/contact',
];

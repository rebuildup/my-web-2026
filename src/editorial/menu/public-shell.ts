/**
 * Which public paths share the persistent chrome (Issue #1616).
 *
 * Why a module
 * ------------
 * Before #1616 the shared header was a component each page imported and
 * rendered itself (Issue #199's per-page opt-in). Fifteen routes did so,
 * which means the header's DOM was destroyed and rebuilt on every
 * internal navigation — the owner's production review asked for a
 * persistent public shell instead. A shell mounted once in the root
 * route needs to know WHICH paths it belongs to, and that set is a
 * design decision, not a rendering detail, so it lives here and is
 * testable without a router.
 *
 * The allowlist is explicit and fails CLOSED: an unknown path (a 404, a
 * new route nobody classified) gets no shell rather than a surprise
 * header. Three surfaces are deliberately OUT:
 *
 *   - `/` — Home owns its own hero and renders no shared header
 *     (`src/routes/index.tsx`); the root must not force one onto it.
 *   - `/admin/**` — the admin surface has its own chrome and is not a
 *     public reading surface.
 *   - `/tools/<slug>` — the Tool page decides at RENDER time whether it
 *     shows chrome (an embeddable Tool renders none, Issue #911), so it
 *     keeps its own `<PublicNav />` call. `/tools` (the index) is in the
 *     shell; its descendants are not.
 *
 * This is a class of PUBLIC READING surfaces, not "everything that is
 * not admin" — hence the allowlist.
 */

/**
 * Public path prefixes that share the persistent shell. Order is the
 * reading order of the site, not alphabetical.
 *
 * Adding a route here is the ONE edit needed to put a new public page
 * inside the shell; leaving it out is a deliberate exclusion.
 */
export const PUBLIC_SHELL_ROUTES: readonly string[] = [
	'/about',
	'/activity',
	'/commission',
	'/contact',
	'/design-system',
	'/keyboard',
	'/links',
	'/now',
	'/portfolio',
	'/privacy',
	'/projects',
	'/stack',
	'/tools',
];

/**
 * Prefixes that match EXACTLY — no descendants. `/tools/<slug>` owns its
 * own chrome decision (Issue #911), so a descendant must not inherit the
 * shell from `/tools`.
 */
const EXACT_ONLY: ReadonlySet<string> = new Set(['/tools']);

/** Strip a trailing slash so `/about/` and `/about` classify alike. */
function normalise(pathname: string): string {
	if (pathname.length > 1 && pathname.endsWith('/')) return pathname.slice(0, -1);
	return pathname;
}

/**
 * Pure predicate — exported so the shell's membership rule can be
 * tested (and reasoned about) without mounting the router.
 *
 * @param pathname - `location.pathname`, e.g. `/about` or `/portfolio/aurorae`
 */
export function isPublicShellPath(pathname: string): boolean {
	const path = normalise(pathname);
	if (path === '/') return false;
	for (const route of PUBLIC_SHELL_ROUTES) {
		if (path === route) return true;
		if (EXACT_ONLY.has(route)) continue;
		// Require the `/` separator: `/aboutx` must not match `/about`.
		if (path.startsWith(`${route}/`)) return true;
	}
	return false;
}

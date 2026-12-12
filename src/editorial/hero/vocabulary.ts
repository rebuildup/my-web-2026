/**
 * Hero protagonist vocabulary (Issue #1338, ADR-0028,
 * `docs/visual/hero-protagonist-vocabulary.md`).
 *
 * Why a vocabulary, not one primitive
 * -----------------------------------
 * `PageHero` (the `statement` variant below) fixed every public
 * page's first view into a single syntax — eyebrow → h1 → lede →
 * aside, text only — so the site's entry screens homogenized even
 * though the pages' information characters differ. The vocabulary
 * names WHAT the page's protagonist is; each variant is a
 * composition the 12-track grid / rhythm / token substrate supports,
 * not a template every page must wear.
 *
 * The declaration is lintable: every variant renders its
 * `PageSection` with `hero={variant}`, which emits `data-hero` on the
 * `<section>`. The composition collector records it as
 * `section.heroVariant` and CL-14 (`quality/composition-contract.json`)
 * compares it against the route's declared `heroVariant`.
 *
 * Selection rule (canon doc §3.2): pick the variant from the page's
 * information character — `statement` is the EXCEPTION, valid only
 * when the copy itself is the protagonist. A page choosing
 * `statement` while it owns media, data or a classification field
 * is a review finding, not a style preference.
 */
export const HERO_VARIANTS = [
	'statement',
	'evidence-split',
	'media-band',
	'data-led',
	'poster',
	'field-tone',
] as const;

export type HeroVariant = (typeof HERO_VARIANTS)[number];

/**
 * Per-variant protagonist contract — the one-line answer to "what is
 * this page's first-view protagonist?" that the variant name encodes.
 * Kept as data so stories, tests and the ADR can enumerate it without
 * re-deriving it from component source.
 */
export const HERO_PROTAGONISTS: Record<HeroVariant, string> = {
	// The copy IS the protagonist — valid only for pages whose entry
	// is a statement (contact, links, parked notices).
	statement: 'copy',
	// Large media/evidence beside minimal copy (portfolio index,
	// media-bearing project).
	'evidence-split': 'media',
	// A viewport-wide media band under the title block (home, tools).
	'media-band': 'media',
	// The page's index/data ledger is the protagonist; copy is a slim
	// header above it (/stack, /now, /activity).
	'data-led': 'data',
	// Display typography itself is the image (bilingual poster).
	poster: 'typography',
	// A classification/surface tone band carries the first impression.
	'field-tone': 'surface',
};

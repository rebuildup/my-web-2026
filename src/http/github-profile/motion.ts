/**
 * Entrance-motion contract for the GitHub profile SVG surfaces
 * (Issue #1359, visual doc §27 — the binding motion design
 * contract).
 *
 * Carrier decision (§27.3): embedded `<style>` + `@keyframes`.
 * CSS animations DO run inside an `<img>`-embedded SVG on GitHub
 * (verified by the §27.2 probe), `prefers-reduced-motion` is
 * reachable through the SVG's own `@media` rule, and Camo proxies
 * the bytes untouched. SMIL cannot express reduced-motion, so it
 * stays reserved for the stack marquee — an infinite loop, not an
 * entrance, and explicitly out of this contract's scope.
 *
 * Fallback rules (§27.4) this module enforces structurally:
 *
 *   1. base = final state — animated elements keep their normal
 *      presentation attributes; the `from` state lives ONLY in the
 *      keyframes, so a CSS-less renderer draws the finished card.
 *   2. `backwards forwards` fill — the delay window shows the
 *      from-state, the end state persists after the run. The fill
 *      mode is emitted as the `animation-fill-mode` LONGHAND because
 *      Blink's SVG-as-image CSS parser drops a shorthand carrying two
 *      fill-mode keywords (`... backwards forwards`); the longhand
 *      form parses and computes identically (verified by probe).
 *   3. `@media (prefers-reduced-motion: reduce)` kills every
 *      entrance class — the base final state shows instantly.
 *   4. once only — no `infinite`; last element ends ≤1.8s.
 *
 * The vocabulary is the §27.5 role set: `rise` (opacity+translateY),
 * `fade` (opacity), `drawx`/`drawy` (scaleX/scaleY grow — the two
 * orientations `draw` needs for bars and columns), `pop`
 * (scale+opacity landing), `settle` (opacity+small translateX for
 * auxiliary modules). Durations are the §27.6 tokens
 * (0.25 / 0.45 / 0.7s); `linear` is restricted to the draw roles,
 * everything else uses the standard ease-out.
 *
 * Geometry is never animated: roles touch opacity / transform
 * only, so viewBox, positions and text content are identical with
 * or without motion.
 */

export type MotionRole =
	| 'rise'
	| 'fade'
	| 'drawx'
	| 'drawy'
	| 'pop'
	| 'settle'
	/** Stroke draw-on for ring/arc marks (visual doc §29, proposal H):
	 * animates `stroke-dashoffset` between the element's own
	 * `--gp-arc-from` / `--gp-arc-to` custom properties, so the same
	 * role serves any sweep fraction. The from-state is an EMPTY arc
	 * — a valid intermediate frame, never a broken mark. */
	| 'drawarc';

export interface MotionAnim {
	readonly role: MotionRole;
	/** Seconds. Stagger steps: 0.06s row elements, 0.12s modules
	 * (§27.6); callers sequence masthead → auxiliary → band
	 * modules in information-hierarchy order. */
	readonly delay: number;
}

const EASE = 'cubic-bezier(.22,1,.36,1)';

/**
 * The shared `<style>` block every animated surface embeds once,
 * directly under the root `<svg>` tag. Class names are `gp-*`
 * (github-profile) and are document-scoped — each surface is a
 * standalone SVG, so no cross-document collision is possible.
 */
export const ENTRANCE_STYLE = `<style>
.gp-rise{animation:gp-rise .45s ${EASE};animation-fill-mode:both}
.gp-fade{animation:gp-fade .45s ${EASE};animation-fill-mode:both}
.gp-pop{transform-box:fill-box;transform-origin:50% 50%;animation:gp-pop .45s ${EASE};animation-fill-mode:both}
.gp-settle{animation:gp-settle .45s ${EASE};animation-fill-mode:both}
.gp-drawx{transform-box:fill-box;transform-origin:0 50%;animation:gp-drawx .7s linear;animation-fill-mode:both}
.gp-drawy{transform-box:fill-box;transform-origin:50% 100%;animation:gp-drawy .7s linear;animation-fill-mode:both}
.gp-drawarc{animation:gp-drawarc .9s ${EASE};animation-fill-mode:both}
@keyframes gp-rise{from{opacity:0;transform:translateY(6px)}}
@keyframes gp-fade{from{opacity:0}}
@keyframes gp-pop{from{opacity:0;transform:scale(.6)}}
@keyframes gp-settle{from{opacity:0;transform:translateX(-6px)}}
@keyframes gp-drawx{from{transform:scaleX(0)}}
@keyframes gp-drawy{from{transform:scaleY(0)}}
@keyframes gp-drawarc{from{stroke-dashoffset:var(--gp-arc-from,100)}to{stroke-dashoffset:var(--gp-arc-to,0)}}
@media (prefers-reduced-motion:reduce){.gp-rise,.gp-fade,.gp-pop,.gp-settle,.gp-drawx,.gp-drawy,.gp-drawarc{animation:none!important}}
</style>`;

/**
 * Attribute fragment for one animated element: the role class plus
 * an inline `animation-delay` (the only per-element timing the
 * cascade cannot express). Returns a leading-space fragment so it
 * can be concatenated inside any tag: `<text ...${motionAttrs(a)}>`.
 */
export function motionAttrs(anim: MotionAnim, vars?: string): string {
	const d = Math.round(anim.delay * 100) / 100;
	const extra = vars ? `;${vars}` : '';
	return ` class="gp-${anim.role}" style="animation-delay:${d}s${extra}"`;
}

/** Wrap a fragment in a `<g>` carrying one entrance animation —
 * used for composite rows/modules whose children share a beat. */
export function motionGroup(anim: MotionAnim, inner: string): string {
	return `<g${motionAttrs(anim)}>${inner}</g>`;
}

/**
 * Entrance-motion contract for the GitHub profile SVG surfaces
 * (Issue #1359, visual doc §27 — the binding motion design
 * contract).
 *
 * Carrier decision (§27.3): embedded `<style>` + `@keyframes`.
 * CSS animations DO run inside an `<img>`-embedded SVG on GitHub
 * (verified by the §27.2 probe), and Camo proxies the bytes
 * untouched. SMIL cannot express per-element delays, so it stays
 * reserved for the stack marquee — an infinite loop, not an
 * entrance, and explicitly out of this contract's scope.
 *
 * Issue #1534 reversed the platform's reduced-motion policy: every
 * animation plays unconditionally, including under
 * `prefers-reduced-motion: reduce`, so this contract emits no
 * `@media (prefers-reduced-motion)` kill-switch either — the same
 * entrance and ambient classes run in every context.
 *
 * Fallback rules (§27.4) this module enforces structurally:
 *
 *   1. base = final state — animated elements keep their normal
 *      presentation attributes; the `from` state lives ONLY in the
 *      keyframes, so a CSS-less renderer draws the finished card.
 *   2. `animation-fill-mode: both` — emitted as a LONGHAND so the
 *      delay window shows the from-state and the end state persists
 *      after the run (`both` is the single valid CSS keyword; the
 *      earlier `backwards forwards` pair was invalid and dropped by
 *      browsers, Issue #1370).
 *   3. No `prefers-reduced-motion` opt-out (Issue #1534): entrance
 *      and ambient classes run in every context; the base final
 *      state remains the fallback for a CSS-less renderer because
 *      the `from` state lives only in the keyframes.
 *   4. Two-layer contract (§29.20): entrance roles (`rise`..`drawarc`)
 *      run ONCE ONLY (no `infinite`, last element ends ≤1.8s);
 *      restrained meaning-bound local ambient roles (`halo`, `breath`,
 *      `sheen`, `arcgleam`) start after settle (`delay ≥ 1.6s`) while
 *      keeping 100% of text, numerals, tracks, and measured fills solid.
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

export type AmbientRole =
	/** Concentric radar/presence halo for live Discord dot & 72h peak dot. */
	| 'halo'
	/** Calm opacity breath for active streak flame & live activity waveform. */
	| 'breath'
	/** Restrained specular sweep clipped strictly inside a filled meter bar. */
	| 'sheen'
	/** Crisp luminous highlight gliding strictly along the achieved Rank arc. */
	| 'arcgleam';

export interface MotionAnim {
	readonly role: MotionRole;
	/** Seconds. Stagger steps: 0.06s row elements, 0.12s modules
	 * (§27.6); callers sequence masthead → auxiliary → band
	 * modules in information-hierarchy order. */
	readonly delay: number;
}

const EASE = 'cubic-bezier(.22,1,.36,1)';
const AMBIENT_EASE = 'cubic-bezier(.4,0,.2,1)';

/** Shared horizontal highlight gradient referenced by `.gp-sheen` overlays. */
export const SHEEN_GRADIENT_DEF =
	'<defs><linearGradient id="gp-sheen-grad" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#ffffff" stop-opacity="0"/><stop offset="50%" stop-color="#ffffff" stop-opacity="1"/><stop offset="100%" stop-color="#ffffff" stop-opacity="0"/></linearGradient></defs>';

/**
 * The shared `<style>` block every animated surface embeds once,
 * directly under the root `<svg>` tag. Class names are `gp-*`
 * (github-profile) and are document-scoped — each surface is a
 * standalone SVG, so no cross-document collision is possible.
 *
 * §29.20 separates two strictly bounded motion layers:
 *   1. One-shot entrance roles (`gp-rise`..`gp-drawarc`, `iteration-count: 1`,
 *      `animation-fill-mode: both`, ≤1.8s) for direct/fast-scroll viewing.
 *   2. Restrained meaning-bound local ambient roles (`gp-halo`, `gp-breath`,
 *      `gp-sheen`, `gp-arcgleam`) that keep 100% of text, numerals, tracks,
 *      and measured fills permanently solid while remaining visibly alive
 *      during normal GitHub README scroll viewing.
 * No class is disabled by `prefers-reduced-motion` (Issue #1534).
 */
export const ENTRANCE_STYLE = `<style>
.gp-rise{animation:gp-rise .45s ${EASE};animation-fill-mode:both}
.gp-fade{animation:gp-fade .45s ${EASE};animation-fill-mode:both}
.gp-pop{transform-box:fill-box;transform-origin:50% 50%;animation:gp-pop .45s ${EASE};animation-fill-mode:both}
.gp-settle{animation:gp-settle .45s ${EASE};animation-fill-mode:both}
.gp-drawx{transform-box:fill-box;transform-origin:0 50%;animation:gp-drawx .7s linear;animation-fill-mode:both}
.gp-drawy{transform-box:fill-box;transform-origin:50% 100%;animation:gp-drawy .7s linear;animation-fill-mode:both}
.gp-drawarc{animation:gp-drawarc .9s ${EASE};animation-fill-mode:both}
.gp-halo{transform-box:fill-box;transform-origin:50% 50%;animation:gp-halo 3.6s ${EASE} infinite;animation-fill-mode:backwards}
.gp-breath{animation:gp-breath 3.4s ease-in-out infinite}
.gp-sheen{animation:gp-sheen 5.2s ${AMBIENT_EASE} infinite;animation-fill-mode:backwards}
.gp-arcgleam{animation:gp-arcgleam 5.2s ${AMBIENT_EASE} infinite;animation-fill-mode:backwards}
@keyframes gp-rise{from{opacity:0;transform:translateY(6px)}}
@keyframes gp-fade{from{opacity:0}}
@keyframes gp-pop{from{opacity:0;transform:scale(.6)}}
@keyframes gp-settle{from{opacity:0;transform:translateX(-6px)}}
@keyframes gp-drawx{from{transform:scaleX(0)}}
@keyframes gp-drawy{from{transform:scaleY(0)}}
@keyframes gp-drawarc{from{stroke-dashoffset:var(--gp-arc-from,100)}to{stroke-dashoffset:var(--gp-arc-to,0)}}
@keyframes gp-halo{0%{opacity:0;transform:scale(1)}4%{opacity:.58;transform:scale(1)}48%{opacity:0;transform:scale(2.25)}100%{opacity:0;transform:scale(2.25)}}
@keyframes gp-breath{0%,100%{opacity:1}50%{opacity:.58}}
@keyframes gp-sheen{0%{opacity:0;transform:translateX(-68px)}8%{opacity:var(--gp-sheen-op,.3)}24%{opacity:var(--gp-sheen-op,.26)}32%{opacity:0;transform:translateX(var(--gp-sheen-to,240px))}100%{opacity:0;transform:translateX(var(--gp-sheen-to,240px))}}
@keyframes gp-arcgleam{0%{opacity:0;stroke-dashoffset:var(--gp-gleam-from,22)}6%{opacity:.68}26%{opacity:.58}34%{opacity:0;stroke-dashoffset:var(--gp-gleam-to,-180)}100%{opacity:0;stroke-dashoffset:var(--gp-gleam-to,-180)}}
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

/** Attribute fragment for a local ambient overlay/mark (§29.20). */
export function ambientAttrs(role: AmbientRole, delaySec: number, vars?: string): string {
	const d = Math.round(delaySec * 100) / 100;
	const extra = vars ? `;${vars}` : '';
	return ` class="gp-${role}" style="animation-delay:${d}s${extra}"`;
}

/** Wrap a fragment in a `<g>` carrying one entrance animation —
 * used for composite rows/modules whose children share a beat. */
export function motionGroup(anim: MotionAnim, inner: string): string {
	return `<g${motionAttrs(anim)}>${inner}</g>`;
}

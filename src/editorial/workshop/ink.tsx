import type { CSSProperties, ReactNode } from 'react';

/**
 * workshop/ink — the ink contract for text sitting ON the materials.
 *
 * `text.muted` is tuned for the neutral mono grounds and measures
 * under WCAG AA (4.5:1) on the mid-tone workshop surfaces — cork
 * 3.36, mat 3.48, wood 2.48 in the day appearance; the dark bench
 * steps fail the same way at night. Every workshop surface therefore
 * REBINDS `--colors-text-muted` to `workshop.inkMuted`, the warm
 * quiet-ink role added for exactly this pairing (day `#2e1f12` =
 * 5.33:1 on the worst light material, `wood`; night `#f6efdf` =
 * 4.85:1 on the worst dark material, the dark `benchPale` step).
 *
 * The mechanism is the same one `PageSection` tones use
 * (`primitives/tone-styles.ts`): Panda's `css()` drops `--*` keys,
 * so the rebinding travels as an inline `style` custom-property map
 * and inherits to every descendant — dates, captions, meta lines and
 * muted links inside a `Corkboard` / `PinnedArtifact` / textured
 * section all resolve the workshop ink without knowing they are on
 * wood. `text.default` needs no rebind: it already clears 4.5:1 on
 * every material step in both appearances.
 */
export const WORKSHOP_INK_REBINDS = {
	'--colors-text-muted': 'var(--colors-workshop-ink-muted)',
} as CSSProperties;

/**
 * `WorkshopInk` scopes the rebinding to a subtree that has no element
 * of its own to carry the style — a `PageSection`'s children, for
 * example. `display: contents` emits no box, so the wrapped children
 * keep exactly the layout their parent gave them while the custom
 * properties still inherit through the DOM.
 */
export function WorkshopInk({ children }: { children?: ReactNode }) {
	return <div style={{ ...WORKSHOP_INK_REBINDS, display: 'contents' }}>{children}</div>;
}

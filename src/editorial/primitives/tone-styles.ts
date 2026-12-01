import { type CSSProperties, createContext } from 'react';

/**
 * Section / panel tone machinery (ADR-0022 §4.2, layout-system.md §4.2).
 *
 * A tone names a surface AND the ink that belongs on it. `PageSection`
 * and `Panel` re-bind the `--colors-*` custom properties Panda emits
 * for the semantic tokens inside their subtree, so every existing
 * component renders correct ink and surfaces on the tone without
 * knowing the tone exists. The rebinding is applied as an inline
 * `style` custom-property map: Panda's `css()` drops `--*` keys, so
 * spreading these into a style object emits nothing (Issue #1110 —
 * inverse panels rendered ink-on-ink until the vars moved to `style`).
 *
 * Only semantic-token vars are rebound — never raw palette vars — so
 * the rebinding stays valid when the palette is re-tuned. The
 * appearance flip is carried by the semantic tokens themselves
 * (`_dark` already resolved at the `:root` level); tones that need a
 * different *role* per appearance (inverse) pick roles that read
 * correctly on both plates.
 */

export type SectionTone =
	| 'ground'
	| 'sunken'
	| 'raised'
	| 'inverse'
	| 'field.design'
	| 'field.code'
	| 'field.writing'
	| 'field.tool';

export type FieldTone = Extract<SectionTone, `field.${string}`>;

/** CSS custom-property map — the only keys a tone rebind may set. */
export type ToneRebinds = { [K in `--${string}`]: string };

/**
 * Variable rebinding per tone. `ground` rebinds nothing — the page
 * defaults already are the ground ladder.
 */
const TONE_REBINDS: Record<Exclude<SectionTone, 'ground'>, ToneRebinds> = {
	// Recessed band. Panels keep `raised`; `subtle` wells step down to
	// `control` so they stay distinct from the band itself.
	sunken: {
		'--colors-bg-canvas': 'var(--colors-mono-surface-sunken)',
		'--colors-bg-subtle': 'var(--colors-mono-surface-control)',
		'--colors-mono-surface-ground': 'var(--colors-mono-surface-sunken)',
		'--colors-mono-surface-sunken': 'var(--colors-mono-surface-control)',
	},
	// Lifted band. `surface` panels step down to `control` so they
	// stay visible against the raised ground.
	raised: {
		'--colors-bg-canvas': 'var(--colors-mono-surface-raised)',
		'--colors-bg-surface': 'var(--colors-mono-surface-control)',
		'--colors-bg-subtle': 'var(--colors-mono-surface-sunken)',
		'--colors-mono-surface-ground': 'var(--colors-mono-surface-raised)',
		'--colors-mono-surface-raised': 'var(--colors-mono-surface-control)',
	},
	// Ink plate. Inverse ground carries `mono.ink.inverse` in both
	// appearances; surfaces step to `control` / `sunken`, the operation
	// fill swaps to the plate-contrasting ink, and its label swaps to
	// the plate colour so Button/TextLink stay correct inside.
	// `mono.ink.onColour*` is deliberately NOT retargeted: colour-field
	// panels carry their own measured ink, and rebinding the role here
	// left `field.*` panels on the plate at 3.3:1 (Issue #1110).
	inverse: {
		'--colors-bg-canvas': 'var(--colors-mono-surface-inverse)',
		'--colors-bg-surface': 'var(--colors-mono-surface-control)',
		'--colors-bg-subtle': 'var(--colors-mono-surface-sunken)',
		'--colors-bg-accent': 'var(--colors-mono-ink-inverse)',
		'--colors-bg-inverse': 'var(--colors-mono-ink-inverse)',
		'--colors-mono-surface-ground': 'var(--colors-mono-surface-inverse)',
		'--colors-mono-surface-raised': 'var(--colors-mono-surface-control)',
		'--colors-text-default': 'var(--colors-mono-ink-inverse)',
		'--colors-text-muted': 'var(--colors-mono-ink-inverse)',
		'--colors-text-accent': 'var(--colors-mono-ink-inverse)',
		'--colors-text-inverse': 'var(--colors-mono-surface-inverse)',
		'--colors-mono-ink-text': 'var(--colors-mono-ink-inverse)',
		'--colors-mono-ink-secondary': 'var(--colors-mono-ink-inverse)',
		'--colors-mono-ink-muted': 'var(--colors-mono-ink-inverse)',
		'--colors-border-strong': 'var(--colors-mono-ink-inverse)',
		'--colors-border-focus': 'var(--colors-mono-ink-inverse)',
	},
	// Vivid classification field. `mono.ink.onColour` is the only ink
	// measured for a 500-step field; muted collapses to it because no
	// secondary-on-colour role exists (hierarchy via size/weight).
	// Surfaces, borders and the ink operation fill are untouched — a
	// primary Button stays an ink plate on the field.
	'field.design': {
		// Plates inside a colour field must stay light in BOTH
		// appearances: the field ink (`mono.ink.onColour`) is always
		// dark, so a dark-mode `bg.surface` plate rendered
		// near-black-on-near-black (VL dark sweep, Issue #1266).
		// Pinning the surface ladder to the light values keeps the
		// light appearance pixel-identical and gives dark mode the
		// same printed-label plates.
		'--colors-bg-canvas': 'var(--colors-mono-light-ground)',
		'--colors-bg-surface': 'var(--colors-mono-light-raised)',
		'--colors-bg-subtle': 'var(--colors-mono-light-sunken)',
		'--colors-text-default': 'var(--colors-mono-ink-on-colour)',
		'--colors-text-muted': 'var(--colors-mono-ink-on-colour)',
		'--colors-text-accent': 'var(--colors-mono-ink-on-colour)',
		'--colors-mono-ink-text': 'var(--colors-mono-ink-on-colour)',
		'--colors-mono-ink-secondary': 'var(--colors-mono-ink-on-colour)',
		'--colors-mono-ink-muted': 'var(--colors-mono-ink-on-colour)',
		'--colors-mono-ink-on-colour-inverse': 'var(--colors-mono-ink-on-colour)',
	},
	'field.code': {
		// Plates inside a colour field must stay light in BOTH
		// appearances: the field ink (`mono.ink.onColour`) is always
		// dark, so a dark-mode `bg.surface` plate rendered
		// near-black-on-near-black (VL dark sweep, Issue #1266).
		// Pinning the surface ladder to the light values keeps the
		// light appearance pixel-identical and gives dark mode the
		// same printed-label plates.
		'--colors-bg-canvas': 'var(--colors-mono-light-ground)',
		'--colors-bg-surface': 'var(--colors-mono-light-raised)',
		'--colors-bg-subtle': 'var(--colors-mono-light-sunken)',
		'--colors-text-default': 'var(--colors-mono-ink-on-colour)',
		'--colors-text-muted': 'var(--colors-mono-ink-on-colour)',
		'--colors-text-accent': 'var(--colors-mono-ink-on-colour)',
		'--colors-mono-ink-text': 'var(--colors-mono-ink-on-colour)',
		'--colors-mono-ink-secondary': 'var(--colors-mono-ink-on-colour)',
		'--colors-mono-ink-muted': 'var(--colors-mono-ink-on-colour)',
		'--colors-mono-ink-on-colour-inverse': 'var(--colors-mono-ink-on-colour)',
	},
	'field.writing': {
		// Plates inside a colour field must stay light in BOTH
		// appearances: the field ink (`mono.ink.onColour`) is always
		// dark, so a dark-mode `bg.surface` plate rendered
		// near-black-on-near-black (VL dark sweep, Issue #1266).
		// Pinning the surface ladder to the light values keeps the
		// light appearance pixel-identical and gives dark mode the
		// same printed-label plates.
		'--colors-bg-canvas': 'var(--colors-mono-light-ground)',
		'--colors-bg-surface': 'var(--colors-mono-light-raised)',
		'--colors-bg-subtle': 'var(--colors-mono-light-sunken)',
		'--colors-text-default': 'var(--colors-mono-ink-on-colour)',
		'--colors-text-muted': 'var(--colors-mono-ink-on-colour)',
		'--colors-text-accent': 'var(--colors-mono-ink-on-colour)',
		'--colors-mono-ink-text': 'var(--colors-mono-ink-on-colour)',
		'--colors-mono-ink-secondary': 'var(--colors-mono-ink-on-colour)',
		'--colors-mono-ink-muted': 'var(--colors-mono-ink-on-colour)',
		'--colors-mono-ink-on-colour-inverse': 'var(--colors-mono-ink-on-colour)',
	},
	// Tool has no approved field step (colors.md); the tone is the
	// sunken band plus normal ink — identical rebinding to `sunken`.
	'field.tool': {
		'--colors-bg-canvas': 'var(--colors-mono-surface-sunken)',
		'--colors-bg-subtle': 'var(--colors-mono-surface-control)',
		'--colors-mono-surface-ground': 'var(--colors-mono-surface-sunken)',
		'--colors-mono-surface-sunken': 'var(--colors-mono-surface-control)',
	},
};

/**
 * The inline-style fragment that applies a tone's variable rebinding.
 * Pass it to the element that OWNS the tone surface — React writes
 * `--*` keys from `style` straight onto the element, which is the
 * only channel that survives Panda's property filtering.
 */
export function toneRebinds(tone: SectionTone): CSSProperties {
	if (tone === 'ground') return {};
	return TONE_REBINDS[tone] as CSSProperties;
}

/**
 * The tone of the `PageSection` a subtree renders inside. `Panel`
 * reads it to enforce the pairing contract (layout-system.md §4.3):
 * a panel variant that cannot carry its ink on the section's tone is
 * a programming error, not a styling choice, so `Panel` throws.
 * Defaults to `ground` — a panel outside any section sits on the
 * page ladder and every variant is valid there.
 */
export const SectionToneContext = createContext<SectionTone>('ground');

/** Panel variant names — mirrors `PanelVariant` in `Panel.tsx`. */
export type PanelSurfaceVariant =
	| 'surface'
	| 'subtle'
	| 'plain'
	| 'inverse'
	| 'field.design'
	| 'field.code'
	| 'field.writing';

/**
 * Whether `variant` may render inside a section of `tone`
 * (layout-system.md §4.3 "Panel × tone pairing"):
 *
 * - `plain` and `field.*` are valid on every tone;
 * - `inverse` is invalid on `inverse` (plate-on-plate);
 * - `surface` / `subtle` need the page ladder + normal ink, so they
 *   are invalid on `inverse` and on the vivid `field.*` tones
 *   (`field.tool` shares the sunken map and stays valid).
 */
export function panelVariantAllowedOnTone(
	tone: SectionTone,
	variant: PanelSurfaceVariant,
): boolean {
	if (variant === 'plain' || variant.startsWith('field.')) return true;
	if (variant === 'inverse') return tone !== 'inverse';
	// surface / subtle
	return tone === 'ground' || tone === 'sunken' || tone === 'raised' || tone === 'field.tool';
}

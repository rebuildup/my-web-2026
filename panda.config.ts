import { defineConfig } from '@pandacss/dev';
import { semanticTokens } from './src/editorial/type/semantic-tokens.ts';
import { rawTokens } from './src/editorial/type/tokens.ts';

/**
 * Panda CSS configuration for the currently shipped editorial visual language.
 *
 * Additional visual languages are introduced only when a surface has an
 * independently observed design obligation; they are not pre-created here.
 */
export default defineConfig({
	preflight: true,
	include: ['./src/**/*.{ts,tsx}'],
	exclude: [],
	jsxFramework: 'react',
	outdir: 'styled-system',

	/**
	 * Dark condition (Issue #290).
	 *
	 * Panda's built-in `dark` condition is `.dark &` — a class-scoped
	 * switch that requires an app-managed toggle. my-web-2026 follows
	 * the OS preference instead (a theme toggle is explicitly out of
	 * scope for Issue #290), so `dark` is redefined here as the
	 * `prefers-color-scheme` media query. Every `_dark` variant in
	 * `theme.semanticTokens` then activates when the visitor's system
	 * is in dark mode, with no runtime class management.
	 *
	 * The overriding is deliberate and local: `conditions` merges the
	 * user entry over the preset entry of the same name, so all other
	 * built-in conditions (hover, focus, motion, …) keep their preset
	 * definitions.
	 */
	conditions: {
		dark: '@media (prefers-color-scheme: dark)',
	},

	/**
	 * Global custom properties (Issue #1657).
	 *
	 * `--gutter` is the page gutter ramp — 16 / 24 / 32px — and it must
	 * live on the ROOT, not on a Container element: the fluid measure
	 * tokens (`sizes.measure-fluid` / `sizes.page-fluid`) interpolate
	 * `var(--gutter)`, and a custom property that references an
	 * undefined variable is invalid at computed-value time. Measured in
	 * Chrome: declared only on the consuming element, the token computed
	 * to the empty string and every capped container silently fell back
	 * to `max-width: none` (Issue #1657). One declaration on the root is
	 * what makes the single coordinate reachable from every surface.
	 */
	globalCss: {
		':root': {
			'--gutter': { base: '16px', md: '24px', lg: '32px' },
		},
		// Issue #1616 — the sticky public bar's clearance is NOT declared
		// here. `src/styles.css` owns the `:root` longhand
		// (`scroll-padding-block-start: var(--public-nav-offset, 5rem)`)
		// because the chain has two halves that must stay together: the
		// bar measures itself and publishes `--public-nav-offset`, and
		// the document consumes it. `scripts/check-a11y/visible.mjs`
		// reads the shipped stylesheet under `src/**`, so a rule that
		// lives only in this config is an open chain that reserves
		// nothing (SC 2.4.11 `focus-obscured-no-compensation`).
	},

	theme: {
		extend: {
			breakpoints: rawTokens.breakpoints,
			tokens: {
				colors: rawTokens.colors,
				fonts: rawTokens.fonts,
				fontSizes: rawTokens.fontSizes,
				radii: rawTokens.radii,
				shadows: rawTokens.shadows,
				// Content measures (Issue #1517, DS-1). The Home reading
				// column (800px) and the page canvas (1024px) become raw
				// tokens so Container's width variants resolve from the
				// token file, not literals.
				sizes: rawTokens.sizes,
				// Motion vocabulary harvested from the shipped Home
				// (Issue #1484) — appearance-independent, so these stay
				// raw tokens consumed directly by editorial primitives.
				durations: rawTokens.durations,
				easings: rawTokens.easings,
				spacing: rawTokens.spacing,
			},
			semanticTokens,
			// SVG counter construction and ink-sweep keyframes. The
			// component emits these unconditionally (Issue #1534: no
			// prefers-reduced-motion opt-out anywhere on the site).
			keyframes: {
				// Home bottom-up rebuild (Issue #1474): the hero's
				// settle/letter/detail beats, the cover waterfall drift,
				// and the work frame's colour sweep. All are one-shot or
				// transform/opacity-only decoration; the resting document
				// carries the same information.
				heroSettle: {
					'0%': { opacity: '0', scale: '0.86', rotate: '-6deg' },
					'58%': { opacity: '1', scale: '1.035 0.98', rotate: '1deg' },
					'100%': { scale: '1', rotate: '0deg' },
				},
				heroLetter: {
					'0%': { opacity: '0', translate: '0 0.72em' },
					'72%': { opacity: '1', translate: '0 -0.035em' },
					'100%': { translate: '0 0' },
				},
				workColorSweep: {
					'0%': { translate: '-50% -50%', opacity: '0' },
					'30%, 70%': { opacity: '1' },
					'100%': { translate: '50% 50%', opacity: '0' },
				},
				heroDetail: {
					'0%': { opacity: '0', translate: '0 6px' },
					'100%': { opacity: '1', translate: '0 0' },
				},
				heroFlow: {
					'0%': { translate: '0 -50%' },
					'100%': { translate: '0 0' },
				},
				// The home rebuild's hover pop. It animates the individual
				// `scale` property, NOT `transform`, so it composes with a
				// `:active` press translate instead of overriding it.
				// Opt-out at the stylesheet layer through the `button-pop`
				// data-motion hook.
				buttonPop: {
					'0%': { scale: '1' },
					'25%': { scale: '0.99' },
					'60%': { scale: '1.01' },
					'100%': { scale: '1' },
				},
				counterDraw: {
					'0%': { strokeDashoffset: 'var(--dash)', opacity: 'var(--ink)' },
					'100%': { strokeDashoffset: '0', opacity: 'var(--ink)' },
				},
				counterClear: {
					'0%': { opacity: 'var(--ink)' },
					'100%': { opacity: '0' },
				},
				counterVertex: {
					'0%': { strokeWidth: '0', opacity: '1' },
					'65%': { strokeWidth: '6', opacity: '1' },
					'100%': { strokeWidth: '4', opacity: '1' },
				},
				counterFill: {
					'0%': { strokeDashoffset: '1' },
					'100%': { strokeDashoffset: '0' },
				},
				counterFinish: {
					'0%': { opacity: '0' },
					'100%': { opacity: '1' },
				},
				counterPulse: {
					'0%, 100%': { opacity: '1', transform: 'scale(1)' },
					'50%': { opacity: '0.35', transform: 'scale(0.7)' },
				},
				// Issue #316: the current-projects change marker. One
				// run, opacity + a 4px lift only — no layout property,
				// so the row's height cannot move while it plays.
				currentLocationChange: {
					'0%': { transform: 'translateY(4px)', opacity: '0' },
					'100%': { transform: 'translateY(0)', opacity: '1' },
				},
				// The companion character's greeting (`src/editorial/mascot/
				// PetSprite.tsx`, Issue #274). The strip holds four
				// 96 px-wide frames, so translating it by three frame
				// widths (-75 % of a 384 px strip) and stepping with
				// `steps(4, jump-none)` lands exactly on frames 1, 2, 3
				// and 4 — no blank cell, and the final step holds the
				// last pose instead of sliding past it.
				petReaction: {
					from: { transform: 'translateX(0)' },
					to: { transform: 'translateX(-75%)' },
				},
				// Travel strip for the drag (`running-left.webp` /
				// `running-right.webp`, Issue #274). Eight 96 px frames in
				// a 768 px strip: -87.5 % is seven frame widths, so
				// `steps(8, jump-none)` shows each frame once and holds
				// the last one. One keyframe serves both directions
				// because only the image differs.
				petRun: {
					from: { transform: 'translateX(0)' },
					to: { transform: 'translateX(-87.5%)' },
				},
				// Issue #1044 — the resting idle loop
				// (`idle.webp`, `src/editorial/mascot/art/PetSprite.tsx`). Six
				// 96 px frames in a 576 px strip: -83.3333 % is five
				// frame widths, so `steps(6, jump-none)` lands on each
				// frame once and the infinite loop returns to the
				// breathing frame.
				petIdle: {
					from: { transform: 'translateX(0)' },
					to: { transform: 'translateX(-83.3333%)' },
				},
				// Issue #925 — the home ad units. The entrance variants
				// animate transform / clip-path only, never opacity: an
				// opacity fade leaves every descendant blended toward
				// the page background while it plays, which the axe
				// color-contrast scan reads as a real violation
				// (composer.stories.tsx#AllReachable / #Degraded).
				// `adPulse` is the slow attention breath on in-creative
				// chrome (play button, TRY IT badge) — scale only, for
				// the same reason. All of them play unconditionally
				// (Issue #1534: no reduced-motion opt-out).
				adReveal: {
					'0%': { transform: 'translateY(14px)' },
					'100%': { transform: 'translateY(0)' },
				},
				adPulse: {
					'0%, 100%': { transform: 'scale(1)' },
					'50%': { transform: 'scale(1.06)' },
				},
				// Issue #925 — per-format entrance variants. Real ad
				// surfaces do not animate every unit identically: a
				// masthead banner drops in from above, a feed card
				// rises, a carousel slides, a display rectangle wipes,
				// a store card pops. No variant animates opacity — a
				// translucent entrance blends every descendant toward the
				// page background and the axe color-contrast scan reads
				// it as a violation. The variant changes HOW the unit
				// arrives, never WHAT it says.
				adDrop: {
					'0%': { transform: 'translateY(-18px)' },
					'100%': { transform: 'translateY(0)' },
				},
				adSlideLeft: {
					'0%': { transform: 'translateX(-22px)' },
					'100%': { transform: 'translateX(0)' },
				},
				adSlideRight: {
					'0%': { transform: 'translateX(22px)' },
					'100%': { transform: 'translateX(0)' },
				},
				adScaleIn: {
					'0%': { transform: 'scale(0.96)' },
					'100%': { transform: 'scale(1)' },
				},
				adPop: {
					'0%': { transform: 'scale(0.9)' },
					'70%': { transform: 'scale(1.02)' },
					'100%': { transform: 'scale(1)' },
				},
				adWipeLeft: {
					'0%': { clipPath: 'inset(0 100% 0 0)' },
					'100%': { clipPath: 'inset(0 0 0 0)' },
				},
				// Issue #522 — the melting-face motif's drip bob
				// (`src/personal/melting-face/Page.tsx`). A slow
				// two-pixel sink on the drip shapes only: the head,
				// eyes and mouth never move, so the resting frame
				// carries the whole meaning. Plays unconditionally
				// (Issue #1534).
				meltingFaceDrip: {
					'0%, 100%': { transform: 'translateY(0)' },
					'50%': { transform: 'translateY(2.5px)' },
				},
				// Issue #517 — the engagement preview's deck step
				// (`src/personal/engagement/Page.tsx`). A short
				// transform-only arrival for the swapped-in work panel:
				// no opacity (the axe contrast scan reads a translucent
				// entrance as a violation) and no layout property, so
				// the step can never move the deck's height. Plays
				// unconditionally (Issue #1534).
				engagementStep: {
					'0%': { transform: 'translateY(8px)' },
					'100%': { transform: 'translateY(0)' },
				},
			},
		},
	},
});

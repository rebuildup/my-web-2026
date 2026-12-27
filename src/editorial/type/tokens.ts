/**
 * Raw design tokens for my-web-2026.
 *
 * `panda.config.ts` uses the site palette and extends the other token scales.
 * Components should not reference raw tokens directly; consume the
 * semantic layer in `src/editorial/type/semantic-tokens.ts` instead.
 * The exception is the appearance-independent motion vocabulary
 * (`durations.*` / `easings.*`, Issue #1484): those values carry no
 * light/dark split, so a semantic indirection would add an alias
 * without adding a role — editorial primitives consume them directly
 * (`{durations.control}` …) and they are the single source of the
 * shared interaction contract (`controlMotionClass`).
 *
 * Issue #31 — golden-ratio scale revision. The type and spacing
 * scales are designed to make a 1:1.618 jump between adjacent
 * tiers the dominant rhythm. Small clusters live at `4`/`8`;
 * page-level beats sit at `64`/`96`. The contrast between the
 * smallest and largest values is dramatic — that contrast is the
 * editorial voice.
 */
export const rawTokens = {
	breakpoints: {
		sm: '640px',
		md: '768px',
		lg: '1024px',
		xl: '1280px',
	},
	colors: {
		// High-chroma sky/cyan brand ramp (Issue #201).
		// 500 is the visual signature; accessible text / CTA roles use
		// the darker 700–800 steps through the semantic layer.
		//
		// 950 (Issue #290) is the dark counterpart of the 50 tint: a
		// near-black step carrying only a sky whisper, so
		// `accent.surface` reads as "a barely blue featured region" in
		// both appearances. It is deliberately NOT Tailwind's
		// sky-950 (`#082f49`) — that value is a saturated navy block,
		// which on a neutral dark page reads as exactly the heavy
		// colored surface the dark rework removed.
		brand: {
			50: { value: '#f0f9ff' },
			100: { value: '#e0f2fe' },
			300: { value: '#7dd3fc' },
			500: { value: '#0ea5e9' },
			600: { value: '#0284c7' },
			700: { value: '#0369a1' },
			800: { value: '#075985' },
			900: { value: '#0c4a6e' },
			950: { value: '#151b26' },
		},
		// Cooler slate neutrals keep the canvas crisp instead of grey-purple.
		// This is the light appearance only: the slate ramp is
		// blue-dominant at its dark end (`neutral.900` has B−R = 39),
		// so painting dark surfaces with it produced a monotone navy
		// page. The dark appearance uses `charcoal` instead.
		neutral: {
			0: { value: '#ffffff' },
			// 25 (Issue #812) — the light canvas step. Pure white (`0`)
			// is retired as a SURFACE value: the page ground uses this
			// near-white instead of pure white. `0` remains the true-white
			// foreground (`text.inverse`) and dark-plate knockout value.
			25: { value: '#fcfcfd' },
			50: { value: '#f8fafc' },
			100: { value: '#f1f5f9' },
			500: { value: '#64748b' },
			// 600 (Issue #399) — the step the muted text needed in the
			// light appearance. `neutral.500` measured 4.34:1 on
			// `neutral.100` and 4.46:1 on `brand.50`, both under the
			// 4.5:1 SC 1.4.3 minimum, and no lighter or darker step of
			// this ramp could fix it: `neutral.900` is the body colour
			// and everything above 500 is lighter. 600 keeps the same
			// slate hue and the same saturation ladder — only the
			// lightness moves — so the "quiet secondary text"
			// character survives the repair.
			600: { value: '#475569' },
			900: { value: '#0f172a' },
		},
		// Near-neutral dark ladder (Issue #290 rework, Linear-referenced).
		//
		// Sampled from linear.app under `colorScheme: dark`: canvas
		// `#08090a`, surfaces `#0f1011` / `#161718` / `#191a1b`,
		// hairlines `#18191a` → `#202122` → `#37393a`, secondary text
		// `#8a8f98`. Every one of those is close to achromatic — their
		// hierarchy comes from near-black layers plus hairlines, with
		// brand color reserved for accents.
		//
		// These steps keep a cool whisper (B−R ≈ 3–4, versus slate
		// 900's 39) so the dark appearance still belongs to the same
		// cool-slate product, but rests on neutral near-black layers.
		// Step spacing mirrors the light ladder: 950 → 900 → 800 is the
		// same "one notch per tier" relationship as 0 → 50 → 100, read
		// upward (depth = a brighter layer) instead of downward.
		charcoal: {
			950: { value: '#0a0b0e' }, // canvas — page background
			900: { value: '#111317' }, // raised surface
			800: { value: '#191b21' }, // tinted separator + hairline divider
			600: { value: '#6f747d' }, // emphasis rule (4.19 : 1 on canvas)
			400: { value: '#8b9099' }, // secondary text (6.14 : 1 on canvas)
		},
		// Monochrome role scale (Issue #764, direction B).
		//
		// The owner chose direction B (MONOCHROME / SIGNAL) on 2026-11-02
		// and recorded the 11 roles the design system must be able to
		// answer with (`docs/verification/design/direction-comparison-0-8-1.md`
		// §3). The values below are the scale the owner judged on that
		// harness; the harness itself was not carried over.
		//
		// Light and dark are designed independently from each
		// appearance's own ground — they are NOT inversions of one
		// another. That is why the two appearances are two objects
		// rather than one ramp with a `_dark` tail.
		//
		// This is the layer the accent colour is placed ON. A coloured
		// field never invents its own text colour: it names a
		// `mono.ink.*` role (`onColour` for a vivid field, the
		// `onColourInverse` for a deep one), and every page surface /
		// rule / text role resolves from here. `accent.*` and
		// `accent.field.*` only ever sit on top of it.
		//
		// `rule` dark is the one value adjusted from the harness: its
		// `#5c5c66` measured 2.99 : 1 against the dark ground, just
		// under the 3 : 1 non-text minimum the contrast gate enforces,
		// so it moved to the nearest step that clears it (`#62626c`,
		// 3.28 : 1). The hue and the role are unchanged.
		mono: {
			light: {
				// Surfaces
				ground: { value: '#edede8' },
				sunken: { value: '#e0e0da' },
				raised: { value: '#ffffff' },
				control: { value: '#dfdfd8' },
				inverseGround: { value: '#101012' },
				disabledSurface: { value: '#e9e9e4' },
				// Lines
				hairline: { value: '#c9c9c2' },
				rule: { value: '#74747d' },
				// Ink
				text: { value: '#101012' },
				secondary: { value: '#404047' },
				// #54555e (Issue #1110 v12 review) — was #5f5f68, which
				// measured 4.77:1 on `sunken`, inside the AA band the
				// reviewers flagged as borderline. The darker step keeps
				// the quiet-secondary character and lifts the worst
				// surface pairing to 5.58:1.
				muted: { value: '#54555e' },
				disabledText: { value: '#a7a7ad' },
				inverseText: { value: '#f6f6f2' },
				// The monochrome ink PLACED ON a colour field.
				onColour: { value: '#101012' },
				onColourInverse: { value: '#f6f6f2' },
			},
			dark: {
				// Surfaces
				ground: { value: '#0a0a0c' },
				sunken: { value: '#050506' },
				raised: { value: '#1a1a1e' },
				control: { value: '#26262c' },
				inverseGround: { value: '#f2f2ef' },
				disabledSurface: { value: '#17171b' },
				// Lines
				hairline: { value: '#33333a' },
				rule: { value: '#62626c' },
				// Ink
				text: { value: '#f2f2ef' },
				secondary: { value: '#b9b9c0' },
				muted: { value: '#8d8d96' },
				disabledText: { value: '#5c5c64' },
				inverseText: { value: '#0a0a0c' },
				// The monochrome ink PLACED ON a colour field. A colour
				// field keeps the same step in both appearances, so the
				// ink does too: a vivid field is always read with a dark
				// ink.
				onColour: { value: '#0a0a0c' },
				onColourInverse: { value: '#f2f2ef' },
			},
		},
		// Status colors (Issue #172).
		// 50 = light-tinted surface fill, 300 = dark-mode foreground,
		// 600/700 = light-mode foreground. WCAG AA verified against
		// neutral.0 / neutral.900 — see src/editorial/colors.md.
		positive: {
			50: { value: '#ecfdf5' },
			300: { value: '#6ee7b7' },
			500: { value: '#10b981' },
			600: { value: '#059669' },
			700: { value: '#047857' },
		},
		negative: {
			50: { value: '#fff1f2' },
			300: { value: '#fda4af' },
			500: { value: '#f43f5e' },
			600: { value: '#e11d48' },
			700: { value: '#be123c' },
		},
		warning: {
			50: { value: '#fffbeb' },
			300: { value: '#fcd34d' },
			500: { value: '#f59e0b' },
			600: { value: '#d97706' },
			700: { value: '#b45309' },
		},
		// Category identifiers (Issue #172).
		// Used as left-border / pill-color cues on portfolio facets and
		// tool surfaces. Each family is a distinct hue at comparable
		// saturation so the four are visually separable at a glance.
		design: {
			50: { value: '#fdf2f8' },
			300: { value: '#f9a8d4' },
			500: { value: '#ec4899' },
			600: { value: '#db2777' },
			700: { value: '#be185d' },
		},
		code: {
			50: { value: '#ecfeff' },
			300: { value: '#67e8f9' },
			500: { value: '#06b6d4' },
			600: { value: '#0891b2' },
			700: { value: '#0e7490' },
		},
		writing: {
			50: { value: '#fefce8' },
			300: { value: '#fde047' },
			500: { value: '#eab308' },
			600: { value: '#ca8a04' },
			700: { value: '#a16207' },
		},
		tool: {
			50: { value: '#eef2ff' },
			300: { value: '#a5b4fc' },
			500: { value: '#6366f1' },
			600: { value: '#4f46e5' },
			700: { value: '#4338ca' },
		},
	},
	fonts: {
		// Body / UI default. Noto Sans JP is self-hosted: the
		// `@fontsource/*` woff2 subsets are vendored in `public/fonts/`
		// and declared by `@font-face` in `public/fonts/faces.css`
		// (Issue #876);
		// the platform Japanese fallback
		// chain keeps first paint legible if the webfont request stalls.
		//
		// The `… Fallback` entry is the metric-compatible face defined
		// at the top of `src/styles.css` (Issue #485): the SAME local
		// font the chain already names, scaled so the pre-swap fallback
		// occupies the same space as the webfont. Without it the swap
		// re-wrapped rows that sit within ~1% of their wrap threshold
		// (desktop nav, hero CTAs) and moved everything below them.
		sans: {
			value:
				'"Noto Sans JP", "Noto Sans JP Fallback", "Hiragino Kaku Gothic ProN", system-ui, sans-serif',
		},
		// Heading / display tier. Reserved for h1/h2/h3 and any
		// non-heading element that renders at font-size xl (24px) or
		// above — applied via :where(h1,h2,h3) in src/styles.css and
		// explicit `fontFamily: 'heading'` overrides where needed.
		heading: {
			value:
				'"Zen Kaku Gothic New", "Zen Kaku Gothic New Fallback", "Hiragino Kaku Gothic ProN", system-ui, sans-serif',
		},
		mono: { value: '"JetBrains Mono", ui-monospace, monospace' },
	},
	fontSizes: {
		// 8-step scale. Major tiers jump at ≈1.618x.
		// body (md 16) → subhead (xl 24, ×1.5) → heading (3xl 40, ×1.67) → display (4xl 64, ×1.6).
		//
		// Issue #1618 — the public page role→size contract rides xs–2xl
		// only: page h1 = xl (24px), section heading = lg (18px), card /
		// work title = md (16px) / 600, body = md, support = sm, meta =
		// xs/sm. `3xl` / `4xl` have NO normal-public-page consumer (see
		// each step's comment); the VALUES are untouched — the
		// contraction happened in the shared styles, not here.
		xs: { value: '0.75rem' }, // 12 — mono caption, label
		sm: { value: '0.875rem' }, // 14 — body support
		md: { value: '1rem' }, // 16 — body, card / work title (600)
		lg: { value: '1.125rem' }, // 18 — section heading, lead body
		xl: { value: '1.5rem' }, // 24 — page h1 (normal pages), major subhead
		'2xl': { value: '2rem' }, // 32 — Home hero h1 (PC), footer identity
		// No normal-public-page consumer since Issue #1618. Remaining
		// consumers are documentation / preview duties: the
		// /design-system section samples and Storybook preview stories
		// (personal/**, editorial, http api-directory). Kept for those
		// duties only — do not reintroduce it into public page UI.
		'3xl': { value: '2.5rem' }, // 40 — docs / preview duty only
		// Display tier. Kept for Home's own display duties (a separate
		// responsibility from the normal-page contract): the Footer `04`
		// decoration and the access-counter disabled fallback in
		// `src/home/**`. The Hero h1 renders the identity mark since
		// Issue #287. See docs/visual/home-design-brief.md (Issue #31, historical
		// record per Issue #843) for the rationale.
		'4xl': { value: '4rem' }, // 64 — home display duty (Footer `04`)
	},
	radii: {
		sm: { value: '4px' },
		md: { value: '8px' },
		lg: { value: '16px' },
		full: { value: '9999px' },
	},
	shadows: {
		sm: { value: '0 1px 2px rgba(11, 16, 32, 0.06)' },
		md: { value: '0 4px 12px rgba(11, 16, 32, 0.08)' },
	},
	sizes: {
		// Content measures (Issue #1517, DS-1 — promoted from the Home
		// composition's width decisions, Issue #1484 harvest).
		//
		// `measure` is the reading column: 800px, the width every
		// long-form / editorial surface centers its body text on.
		// Container's default variant resolves to it.
		//
		// `page` is the page canvas: 1024px, the wider measure the
		// utility / index surfaces (lists, admin, dashboards) compose
		// on. Container's `wide` variant resolves to it. It matches the
		// `lg` breakpoint value by measurement, not by identity — a
		// breakpoint and a content measure are different decisions that
		// happen to share a number today.
		measure: { value: '800px' },
		page: { value: '1024px' },
		// Fluid twins (Issue #1657). The same two measures, expressed as
		// the shipped formula: the measure, capped by the viewport minus
		// one gutter per side. Stated as TOKENS because a style VALUE
		// must be statically readable — a page that imports a TypeScript
		// constant gets a class name in the DOM and no rule in the
		// stylesheet, which is how the coordinate drift survived review.
		// `--gutter` stays a variable so the percentage resolves against
		// the element that uses it, not the root.
		'measure-fluid': {
			value: 'min({sizes.measure}, calc(100% - var(--gutter) * 2))',
		},
		'page-fluid': {
			value: 'min({sizes.page}, calc(100% - var(--gutter) * 2))',
		},
	},
	durations: {
		// Motion durations harvested from the shipped Home
		// (Issue #1484). Named by the role they play in the motion
		// vocabulary, not by magnitude — a value appears here when
		// more than one decision shares its reason to change.
		control: { value: '150ms' }, // shared control transition step (controlMotionClass)
		pop: { value: '200ms' }, // buttonPop one-shot on pointer enter
		spring: { value: '260ms' }, // work-frame hover lift (pairs with easings.spring)
		mask: { value: '320ms' }, // outer clip reveal, completing before the colour layer
		sweep: { value: '520ms' }, // colour-layer reveal inside the work frame
	},
	easings: {
		// Curves harvested from the shipped Home (Issue #1484).
		// `easings.hero` (the heroLetter glyph entrance overshoot,
		// `cubic-bezier(0.22, 0.7, 0.32, 1)`) is deliberately NOT a
		// token: it lives only inside the hero intro's one-shot
		// `animation` shorthand, where Panda cannot resolve a token
		// reference, and the entrance sequence is page-specific
		// art direction — promoting it would add an unused alias.
		spring: { value: 'cubic-bezier(0.22, 1.45, 0.36, 1)' }, // frame hover lift settle
		sweep: { value: 'cubic-bezier(0.55, 0, 0.45, 1)' }, // clip-path colour reveal
	},
	spacing: {
		// Whitespace scale — values step at ≈1.618x so the contrast
		// between small clusters and page-level beats is dramatic.
		// (4 → 8 → 16 → 24 → 40 → 64 → 96 → 128)
		0: { value: '0' },
		1: { value: '4px' }, // decoration on title, ordinal gap
		2: { value: '8px' }, // tight cluster, sibling gap
		4: { value: '16px' }, // cluster close, body block end
		6: { value: '24px' }, // cluster separator, column gap
		// 8 (Issue #1517, DS-1) — the wide step of the page gutter ramp.
		// Container's `paddingInline` resolves to `4 / 6 / 8`
		// (16 / 24 / 32 px); `8` was previously resolved from the Panda
		// default preset (2rem), which made one step of the shipped
		// gutter ladder live outside the project token file. Same
		// computed value, now owned here.
		8: { value: '32px' },
		10: { value: '40px' }, // section block end, list gap
		16: { value: '64px' }, // section padding
		24: { value: '96px' }, // page-level beat
		32: { value: '128px' }, // hero entry breath
	},
} as const;

/**
 * The spacing ramp on its own (Issue #812).
 *
 * `rawTokens` is one object literal, so a consumer that imports it
 * keeps the WHOLE palette — every colour ramp — in the client bundle:
 * a bundler cannot split an exported object literal across its
 * consumers. The `/design-system` spacing ruler needs the spacing
 * steps and nothing else, so the ramp is published as its own export;
 * a consumer that imports ONLY this keeps the colour ramps out of the
 * browser bundle (the palette now reaches the browser nowhere — the
 * colour section resolves its hex pairs on the server).
 *
 * The values are the same objects; this is a projection, not a copy.
 */
export const spacingTokens = rawTokens.spacing;

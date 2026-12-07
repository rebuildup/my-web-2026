# Editorial Color System

> Visual language for `src/editorial/`. Components consume the
> **semantic** layer (`bg.canvas`, `text.default`, …). Raw
> palette lives in `tokens.ts` and is reachable only through the
> semantic layer. A browsable mirror of every token described here
> lives at [`/design-system`](../../routes/design-system.tsx)
> (Issue #181).

## Layer model

```text
tokens.ts (raw)
  brand.* / neutral.* / positive.* / negative.* / warning.*
  design.* / code.* / writing.* / tool.*
  charcoal.*   — near-neutral dark ladder (dark appearance only)
  mono.light.* / mono.dark.*  — the monochrome role scale

semantic-tokens.ts (semantic) — every token is `{ value: { base, _dark } }`
  bg.{canvas,surface,subtle,accent,inverse}
  text.{default,muted,inverse,accent}
  border.{subtle,strong,focus}
  mono.surface.{ground,sunken,raised,control,inverse,disabled}
  mono.line.{hairline,rule}
  mono.ink.{text,secondary,muted,disabled,inverse,onColour,onColourInverse}
  accent.{surface,interactive}
  accent.category.{design,code,writing,tool}   — the MARK step
  accent.field.{design,code,writing}           — the FIELD step

components (consumers)
  bg="accent.surface"   color="text.default"   ...
```

Components **never** reference raw tokens directly. The semantic
layer is the contract; the raw layer is implementation.

## `accent.*` token roles

| Token | Role | Typical usage |
| --- | --- | --- |
| `accent.surface` | Hero / feature card background | Subtle tinted container that says "this is the featured region" without competing with the primary CTA. |
| `accent.interactive` | CTA hover / pressed / focus fill | The "this button is being acted on" color. Distinct from `bg.accent` (idle CTA) so the interaction reads. |
| `accent.category.design` | Design content identifier | Pink. Non-text identifier hue paired with the `design` `StateMark` silhouette. |
| `accent.category.code` | Code content identifier | Cyan. Same role for `develop`. |
| `accent.category.writing` | Writing / long-form content identifier | Yellow-brown. Same role for `other`. |
| `accent.category.tool` | Tool / utility content identifier | Indigo. Same role for `video` (and the tool surfaces' category tag). |

There is **no status token** (Issue #887). A status is a silhouette,
a word and the ink the surrounding text already uses: its label
paints in `text.default` (or `text.muted` where the mark is meant to
sit quietly) and `StateMark` paints in `currentColor`, so the mark
inherits that contrast instead of adding an obligation of its own.

The four category hues are deliberately separable at a glance —
they sit at comparable saturation and distinct hue angles
(pink ≈ 330°, cyan ≈ 190°, yellow ≈ 50°, indigo ≈ 240°).

**Not painted on the portfolio card (Issue #794).** These four roles
used to be the left-border of a portfolio card. The owner's decision
(2026-11-01) removed that rule and forbids a left border as its
replacement: the card is separated from the page by its own fill
(`bg.surface`) and the category is carried by the `StateMark`
silhouette plus the upper-case category word. The hues remain a
non-text identifier role for surfaces that pair them with a mark (the
`/design-system` colour plate does), never a background for text — a
700/300-step solid cannot carry a text-bearing face at 4.5:1.

**Mark step vs field step.** Those two roles use different steps of
the same family, and the difference is area, not taste. A small mark
on the light canvas must clear the 3:1 non-text minimum, so
`accent.category.*` binds the **700** step (`design` 5.89 : 1,
`code` 5.23 : 1, `writing` 4.80 : 1 on `#fcfcfd`); the 500 step of
the cyan and yellow families measures 2.37 : 1 and 1.88 : 1 there and
cannot serve that role. A field large enough to be its own surface
has the opposite constraint: the 700 step is dark and reads as mud
across a wide area (`writing` 700 is `#a16207`, an ochre that turns
to brown).

A field is therefore painted at the family's **500** step, and that
step is now its own semantic token — `accent.field.{design,code,writing}`
(Issue #764, approved by the owner on 2026-11-04). Both appearances
bind the same step: a colour field does not change value with the
reader's appearance. What changes is the ink placed on it, which is
also a token rather than a per-render measurement:
`mono.ink.onColour` for a vivid field (`#101012` light / `#0a0a0c`
dark) and `mono.ink.onColourInverse` for a deep one. The contrast gate
measures the pairing (`scripts/check/a11y/contrast.mjs`) at
5.38 / 7.82 / 9.91 : 1 for `design` / `code` / `writing` in light and
5.60 / 8.14 / 10.31 : 1 in dark; the `/design-system` plate prints the
same ratio on the DOM (`data-contrast`) as verification, not as the
decision. The plate shows both steps side by side so the rule is
stated rather than implied.

**Fields as information surfaces (Issue #968, owner directive
2026-11-19).** The HOME site guide
(`src/home/guide/GuideSection.tsx`) is the first surface that spends
the field step as AREAS rather than as an exception: each station's
content cell is a flat `accent.field.<class>` panel whose ink is
`mono.ink.onColour`, so the colour field itself carries the
classification / grouping / off-site relationship instead of a small
mark alone. The rule this does NOT change: a field is still only for
the three approved families — `tool` has no field step (its 500 step
cannot carry the 4.5:1 text ratio), so a `tool` station keeps its
mark-only treatment on `mono.surface.sunken`, and the off-site spur
uses `mono.surface.inverse` because "leaves the site" is a structural
statement, not a classification hue. Colour still never carries
meaning alone: every panel also shows its title and summary text,
and the node mark + legend keep their shape/colour pairing.

**Section tones (Issue #1105, ADR-0022).** The field step is now also
a **section-band** role, not only a panel role: `PageSection`'s
`tone` prop names a surface + its ink as one vocabulary
(`ground` / `sunken` / `raised` / `inverse` / `field.design` /
`field.code` / `field.writing` / `field.tool` — see
`src/editorial/layout-system.md` §4.2). A `field.*` tone matches the
section's content classification; a decorative field is a defect.
Two rules changed with it: the direction-comparison harness's
"≈5% chromatic area" operational cap is **retired as a numeric
limit** (colour area is now constrained by meaning — the tone
vocabulary and the classification-match rule — and measured as an
observation, not gated by a percentage), and colour is no longer
confined to "the classification layer" — it may span a section's
area when the section IS that classification. What did not change:
body text, links and operations stay ink; status stays
silhouette + word + ink; every tone × ink pairing is measured by
`scripts/check/a11y/contrast.mjs`.

## Monochrome layer — the ground the colour sits on (Issue #764)

The owner's decision (2026-11-02) is the direction the name carries:
the design system is a **monochrome ground with a colour layer placed
on it**. The monochrome layer answers every structural question —
page ground, sunken / raised / control surface, decorative hairline,
identifying rule, body / secondary / auxiliary / disabled ink, inverse
ground — so a colour never has to carry a surface's meaning on its
own.

Light and dark are **designed independently**, not inverted: each is
read from its own ground outward, which is why `tokens.ts` carries
`mono.light.*` and `mono.dark.*` as two objects rather than one ramp
with a `_dark` tail.

| Role | Light | Dark |
| --- | --- | --- |
| `mono.surface.ground` | `#edede8` | `#0a0a0c` |
| `mono.surface.sunken` | `#e0e0da` | `#050506` |
| `mono.surface.raised` | `#ffffff` | `#1a1a1e` |
| `mono.surface.control` | `#dfdfd8` | `#26262c` |
| `mono.surface.inverse` | `#101012` | `#f2f2ef` |
| `mono.surface.disabled` | `#e9e9e4` | `#17171b` |
| `mono.line.hairline` | `#c9c9c2` | `#33333a` |
| `mono.line.rule` | `#74747d` | `#62626c` |
| `mono.ink.text` | `#101012` | `#f2f2ef` |
| `mono.ink.secondary` | `#404047` | `#b9b9c0` |
| `mono.ink.muted` | `#54555e` | `#8d8d96` |
| `mono.ink.disabled` | `#a7a7ad` | `#5c5c64` |
| `mono.ink.inverse` | `#f6f6f2` | `#0a0a0c` |
| `mono.ink.onColour` | `#101012` | `#0a0a0c` |
| `mono.ink.onColourInverse` | `#f6f6f2` | `#f2f2ef` |

Two values depart from the harness the owner judged on, and both are
stated rather than hidden:

- `mono.line.rule` dark moved from `#5c5c66` to `#62626c`: the
  harness value measured 2.99 : 1 against `#0a0a0c`, just under the
  3 : 1 non-text minimum, so it moved to the nearest step that clears
  it (3.28 : 1). The hue and the role are unchanged.
- `mono.line.hairline` is **excluded** from the non-text matrix for
  the same reason `border.subtle` is: it is a decorative separator that
  carries no information of its own. The strong rule is the boundary
  that identifies a component, and it is measured.

`mono.*` and `accent.field.*` are declared, resolved on the server, and
measured. **The site-wide `bg.*` / `text.*` / `border.*` tokens are
projections of this layer** (Issue #887, `13f60653`): `bg.canvas` is
`mono.surface.ground`, `bg.surface` is `mono.surface.raised`,
`bg.subtle` is `mono.surface.sunken`, `text.default` is
`mono.ink.text`, `text.muted` is `mono.ink.muted`, `border.subtle` is
`mono.line.hairline`, `border.strong` is `mono.line.rule`. A component
that consumes the semantic layer therefore sits on the monochrome
ground without naming it.

Two consequences are rules, not defaults:

- **The operation is ink.** `bg.accent` and `bg.inverse` both resolve to
  the inverse ground, and their label is `text.inverse`. There is no
  coloured call to action.
- **`text.accent` is ink.** A link earns its affordance from an
  underline at rest (`textDecoration: 'underline'`, offset `0.18em`,
  1px), not from a hue. Painting body or link text in a family colour is
  the one thing direction B forbids outright.

### These hues are reinforcement, never the message (Issue #411)

WCAG 2.2 SC 1.4.1 Use of Color (Level A) forbids conveying information
by colour alone, and that is now a rule of this layer rather than a
property of individual components: **no consumer may ship a status or
a category whose only cue is a hue.** A status / category surface
composes [`StateMark`](primitives/StateMark.tsx) — a silhouette unique
per state — next to a text label. The mark paints in `currentColor`, so
it inherits the label's contrast instead of adding an obligation of its
own (SC 1.4.11).

Direction B goes one step further than 1.4.1 requires: **a status does
not get a hue of its own.** Green / red / amber are not part of the
system. A status that belongs to classified content borrows that
classification's colour (`accent.category.*`) for its mark; a status
with nothing to borrow (a field error, a failed write) is carried by
shape, word and the monochrome hierarchy alone. Issue #887 deleted
the last status alias, so there is no status token to look up: the
label paints in `text.default` (or `text.muted` where the mark is
meant to sit quietly) and the silhouette paints in `currentColor`.

The proof (greyscale captures in both appearances, the machine checks
and the human review that are explicitly separated) lives in
[`docs/verification/a11y/status-monochrome.md`](../../../docs/verification/a11y/status-monochrome.md).

**Scope of the rule, and the one surface that does not satisfy it yet.**
The rule binds any consumer that paints a hue as a state cue — status
included, since Issue #887 deleted the last status alias. Issue #411
wired two of them:
the home status badges and the portfolio card category rules; Issue
#794 then removed the rule from the portfolio card entirely (the
category is shape + word there, with no hue at all). One
consumer is **not** wired: the external-read card badges
(`src/external-api/ExternalReadCard.tsx` — fresh / stale / failed /
blocked / loading) still render `Badge tone={accent | neutral}` with no
`StateMark`. That surface is **not** a violation today — every badge
carries a text label, so 1.4.1 is met by text and no hue is its only
cue — but it does not yet follow the shape vocabulary. Whether it
should is an owner decision (open); the rule is stated here so the gap
is visible rather than implied.

## Dark appearance

Every semantic token is declared as `{ value: { base, _dark } }`.
`panda.config.ts` redefines Panda's `dark` condition as
`@media (prefers-color-scheme: dark)`, so the `_dark` binding
switches with the visitor's OS preference — no toggle, no runtime
class, no consumer change. `src/styles.css` declares `color-scheme`
on the same media query so scrollbars, form controls and the UA
canvas switch together.

The `value: { … }` wrapper is **required**. A bare `{ base, _dark }`
object is parsed as an extra layer of *token path* rather than as
conditions: Panda still emits the per-condition custom properties, but
the utility resolves to the literal token path
(`color: accent.category.design`), which the browser discards as invalid CSS.
That is the shape Issue #172 shipped, and it is why status badges,
category borders and the CTA hover fill never rendered their colour.

### Where the dark palette comes from

The first draft of Issue #290 painted the dark appearance with the
slate ramp's dark tail — `neutral.950` (`#020617`) canvas,
`neutral.900` surface, `neutral.800` separator. Slate is blue-dominant
at that end (`neutral.900` has B−R = 39), so every layer carried the
same navy cast. The owner's review was 「ダークテーマがダサい」, and
the audit confirmed the mechanism: blue surfaces, blue-gray hairlines,
blue-tinted secondary text and a solid saturated feature panel, with no
neutral rest for the eye.

The rework re-anchors the dark appearance on `charcoal`, a
near-neutral ladder derived from `linear.app` sampled under
`prefers-color-scheme: dark`. Values are derived, not copied — every
`charcoal` step keeps a cool whisper (B−R ≈ 3–4) so the dark
appearance still belongs to the same cool-slate product.

| Reference role | linear.app (sampled) | ours (dark) |
| --- | --- | --- |
| page canvas | `#08090a` | `charcoal.950` `#0a0b0e` |
| raised surface | `#0f1011` / `#161718` | `charcoal.900` `#111317` |
| tinted separator / hairline | `#191a1b` / `#18191a` | `charcoal.800` `#191b21` |
| emphasis line | `#37393a` (below our 3 : 1 rule) | `charcoal.600` `#6f747d` |
| secondary text | `#8a8f98` | `charcoal.400` `#8b9099` |
| page text | `#f7f8f8` | `text.default` dark `#f8fafc` |
| accent | `#5e6ad2` / `#7170ff`, chroma 116 | `brand.700` `#0369a1`, unchanged |
| label / status colors | `#f79ce0` `#83dcdc` `#8fa6ff` | `*.300` category and status steps |

Restraint in the reference comes from **how rarely** brand color
appears, not from desaturating it — their own accent is saturated. So
the rework neutralizes the surroundings and leaves one accent standing,
rather than gray-washing the accent itself.

### What changes and what does not

| Group | Tokens | Rule |
| --- | --- | --- |
| Surface ladder | `bg.canvas` / `bg.surface` / `bg.subtle` | light steps *down* (`25 → 50 → 100`, Issue #812), dark steps *up* through `charcoal` `950 → 900 → 800`, one notch per tier, so depth still reads as successive layers |
| Text ladder | `text.default` / `text.muted` / `text.accent` | near-white instead of white, near-neutral gray instead of slate, and the link **brightens** to `brand.500` on dark where it darkens to `brand.700` on light |
| Borders | `border.subtle` / `border.strong` / `border.focus` | hairline `charcoal.800` (1.14 : 1), emphasis `charcoal.600` (4.19 : 1), focus `brand.300` (11.80 : 1) |
| Tinted feature surface | `accent.surface` | `brand.50` in light, `brand.950` `#151b26` in dark — a sky whisper 1.14 : 1 above the canvas, the same "barely a tint" relationship as light's 1.07 : 1 |
| Category | `accent.category.*` | unchanged from Issue #172 — the 300 steps match the reference's light label colors and clear AA on the near-black canvas |
| **Static by decision** | `bg.accent`, `bg.inverse`, `text.inverse`, `accent.interactive` | `base` and `_dark` are deliberately identical |

The static group is a decision, not an omission:

- **`text.inverse` + `bg.accent` / `accent.interactive`** — every
  `text.inverse` in the codebase sits on the CTA fill. It is also the
  `Badge tone="accent"` fill that carries the live / active / enabled
  signal, so graying it out for dark would erase a status distinction
  rather than merely restyle it. The fill has to hold white text at
  ≥ 4.5 : 1 *and* sit ≥ 3 : 1 from the page, which confines it to
  L ∈ [0.11, 0.18] — essentially one usable step of our ramp
  (`brand.700` = 5.93 : 1 with white, 3.32 : 1 from the canvas).
  Issue #172 bound `accent.interactive`'s `_dark` to `brand.300`,
  which would have put white text on light cyan at 1.5 : 1.
- **`bg.inverse` + `text.inverse`** — a self-contained
  surface/foreground pair: the panel and the white label that belongs
  on it. Inverting one without the other produces a light panel
  carrying white text. `bg.inverse` has no production consumer
  outside the showcase.

## When to use which

| Decision | Pick |
| --- | --- |
| Primary CTA fill, idle | `bg.accent` (brand.700) |
| Primary CTA fill, hover / pressed / focus | `accent.interactive` |
| Subtle tinted card surface | `accent.surface` |
| "live" / "unreachable" / "degraded" status | no token — `StateMark` silhouette + word in `text.default` |
| Content category indicator (portfolio / tools) | `accent.category.<design\|code\|writing\|tool>` |
| Page background | `bg.canvas` |
| Card surface (default) | `bg.surface` |
| Body text | `text.default` |
| Secondary / muted text | `text.muted` |
| Inline link / link CTA | `text.accent` |

## WCAG AA contrast — verified values

The current palette uses a saturated sky/cyan brand ramp while keeping
text and interactive roles on darker semantic steps. The bright
`brand.500` (`#0ea5e9`) is a visual signature, not a white-text CTA
fill. `bg.accent` / `text.accent` resolve to `brand.700` in light and
`brand.500` in dark, hover / pressed resolves to `brand.800`, and the
focus ring resolves to `brand.600` in light and `brand.300` in dark.

Foreground tokens are checked against `bg.canvas` — `neutral.25`
(`#fcfcfd`) in light, `charcoal.950` (`#0a0b0e`) in dark. Normal text
uses 4.5 : 1; non-text indicators and fills use 3 : 1.

Since Issue #812 `neutral.0` (`#ffffff`) is no longer a surface: it is
reserved for `text.inverse` — the true-white foreground on a dark
plate — and for the icon knockout in `src/home/chrome/mark.tsx`. The light
canvas is `neutral.25` (`#fcfcfd`) instead.

### Dark — all 24 pairs pass (Issue #290)

| Token / pair | Dark value | Background | Contrast |
| --- | --- | --- | --- |
| `text.default` | `#f8fafc` (neutral.50) | `#0a0b0e` canvas | 18.81 : 1 |
| `text.muted` | `#8b9099` (charcoal.400) | `#0a0b0e` canvas | 6.14 : 1 |
| `text.accent` | `#0ea5e9` (brand.500) | `#0a0b0e` canvas | 7.10 : 1 |
| `text.default` | `#f8fafc` | `#111317` surface | 17.77 : 1 |
| `text.muted` | `#8b9099` | `#111317` surface | 5.80 : 1 |
| `text.muted` (Badge) | `#8b9099` | `#191b21` subtle | 5.37 : 1 |
| `text.default` on `accent.surface` | `#f8fafc` | `#151b26` (brand.950) | 16.50 : 1 |
| `text.muted` on `accent.surface` | `#8b9099` | `#151b26` (brand.950) | 5.38 : 1 |
| `text.inverse` / CTA label | `#ffffff` | `#0369a1` (brand.700) | 5.93 : 1 |
| `text.inverse` / pressed label | `#ffffff` | `#075985` (brand.800) | 7.56 : 1 |
| `text.inverse` on `bg.inverse` | `#ffffff` | `#0f172a` | 17.85 : 1 |
| `accent.category.design` | `#f9a8d4` | `#0a0b0e` canvas | 10.85 : 1 |
| `accent.category.code` | `#67e8f9` | `#0a0b0e` canvas | 13.58 : 1 |
| `accent.category.writing` | `#fde047` | `#0a0b0e` canvas | 14.93 : 1 |
| `accent.category.tool` | `#a5b4fc` | `#0a0b0e` canvas | 9.87 : 1 |
| `bg.accent` fill (non-text, 3 : 1) | `#0369a1` | `#0a0b0e` canvas | 3.32 : 1 |
| `border.focus` (non-text, 3 : 1) | `#7dd3fc` | `#0a0b0e` canvas | 11.80 : 1 |
| `border.strong` (non-text, 3 : 1) | `#6f747d` | `#0a0b0e` canvas | 4.19 : 1 |

Layering reference (no WCAG minimum, recorded so the depth
relationship is visible): `accent.surface` sits 1.14 : 1 above the dark
canvas and `border.subtle` 1.14 : 1 — light mode's equivalent numbers
are 1.07 : 1 and 1.10 : 1, so the "barely a tint" character of those
two tokens survives the appearance change.

### Light

The light canvas is `neutral.25` (`#fcfcfd`) since Issue #812 — the
rows below are the measured pairs on that canvas.

| Token / pair | Light value | Background | Contrast |
| --- | --- | --- | --- |
| `text.default` | `#0f172a` (neutral.900) | `#fcfcfd` canvas (Issue #812) | 17.41 : 1 |
| `text.muted` | `#475569` (neutral.600) | `#fcfcfd` canvas (Issue #812) | 7.39 : 1 |
| `text.muted` | `#475569` | `#f8fafc` surface | 7.24 : 1 |
| `text.accent` | `#0369a1` (brand.700) | `#fcfcfd` canvas (Issue #812) | 5.79 : 1 |
| `text.inverse` / CTA label | `#ffffff` | `#0369a1` (brand.700) | 5.93 : 1 |
| `text.inverse` / pressed label | `#ffffff` | `#075985` (brand.800) | 7.56 : 1 |
| `accent.category.design` | `#be185d` | `#fcfcfd` canvas (Issue #812) | 5.89 : 1 |
| `accent.category.code` | `#0e7490` | `#fcfcfd` canvas (Issue #812) | 5.23 : 1 |
| `accent.category.writing` | `#a16207` | `#fcfcfd` canvas (Issue #812) | 4.80 : 1 |
| `accent.category.tool` | `#4338ca` | `#fcfcfd` canvas (Issue #812) | 7.71 : 1 |
| `bg.accent` fill (non-text, 3 : 1) | `#0369a1` | `#fcfcfd` canvas (Issue #812) | 5.79 : 1 |
| `border.focus` (non-text, 3 : 1) | `#0284c7` | `#fcfcfd` canvas (Issue #812) | 4.01 : 1 |
| `border.strong` (non-text, 3 : 1) | `#64748b` | `#fcfcfd` canvas (Issue #812) | 4.64 : 1 |
| `text.muted` on `bg.subtle` | `#475569` | `#f1f5f9` | 6.91 : 1 |
| `text.muted` on `accent.surface` | `#475569` | `#f0f9ff` | 7.10 : 1 |

**The two light gaps are closed (Issue #399).** The rows above used to
read `4.34 : 1` and `4.46 : 1` — **both below the 4.5 : 1 minimum** —
and were recorded here as known gaps. Issue #399 measured them with
`scripts/check/a11y/contrast.mjs` and moved `text.muted`'s light step
from `neutral.500` (`#64748b`) to a new raw step `neutral.600`
(`#475569`).

*Why a new raw step and not another step of the existing ramp.* The
`neutral` ramp had 0 / 50 / 100 / 500 / 900. The only darker step than
500 is `neutral.900`, which is `text.default` — the body colour — so no
existing step could hold "secondary text at 4.5 : 1". A new step was
added instead, and the English reason is recorded in `tokens.ts` next
to the value.

*What did not change.* The hue and the saturation ladder of the muted
grey are the same; only the lightness moves, so the "quiet secondary
text" character survives. The dark step stays `charcoal.400`
(`#8b9099`, 5.37 : 1 on `bg.subtle`, 5.38 : 1 on `accent.surface`) —
the dark ramp was designed in Issue #290 and is untouched here.

*What the earlier note recorded, and why it still matters.* The two
pairs were pre-existing at the pair level: no light `base` value
changed in Issue #290, and the `accent.surface` case was hidden until
the `{ value: { base, _dark } }` fix made the tint render for real. The
historical record stays because it explains why the repair was a
site-wide light-appearance decision (darkening secondary text on every
light page) rather than a one-line token edit.

### How the contrast was computed

Relative luminance per WCAG 2.1 §1.4.3:

```text
L_channel = c / 12.92                              if c ≤ 0.03928
L_channel = ((c + 0.055) / 1.055) ^ 2.4           otherwise
L = 0.2126 * R_lin + 0.7152 * G_lin + 0.0722 * B_lin
Contrast = (L_lighter + 0.05) / (L_darker + 0.05)
```

The values above are derived from the raw `#RRGGBB` literals in
`tokens.ts` by reading `semantic-tokens.ts` and dereferencing each
`{ base, _dark }` binding, so the table cannot drift from the
implementation.

Two independent checks accompany the table:

1. **Token level** — the manual audit of Issue #290 covered all 21
   semantic tokens × 24 pairs × 2 appearances: **dark 24/24 PASS**,
   light 2 pair failures (the known gaps closed above). Since Issue
   #399 this level is **enforced by a gate** rather than by prose:
   `scripts/check/a11y/contrast.mjs` imports `tokens.ts` and
   `semantic-tokens.ts`, resolves the `{colors.…}` references itself
   and measures the declared pair matrix (20 pairs × 2 appearances =
   40 rows) against WCAG 2.2 SC 1.4.3. The matrix, the thresholds and
   the tokens excluded from it (with the reason) are declared in the
   gate, and the verification record is
   [`docs/verification/a11y/contrast.md`](../../../docs/verification/a11y/contrast.md).
2. **DOM level** — walks visible text on `/`, `/design-system`,
   `/tools` and `/portfolio` in both appearances, composites each
   element's colour against its backdrop *including ancestor opacity*
   (a container at `opacity: 0.85` dims its own text), and reports
   anything below its threshold. Results, element-level:

   | appearance | failing elements | note |
   | --- | --- | --- |
   | dark | **0** on all four routes | — |
   | light | **35** (6 distinct value signatures) | 9 on the two token pairs above; 26 on `/tools` disabled cards |

   The 26 `/tools` elements are "Coming soon" cards drawn at
   `opacity: 0.85`, so `text.muted` lands at 3.56 : 1 — **byte-identical
   on `release-0-6-1` and out of scope here**, but recorded. They are
   arguably exempt as inactive UI components; they are listed anyway
   rather than argued away.

## Measured contrast — the gate is the contract (Issue #399)

Until Issue #399 this file was the only place the contrast numbers
lived, so a publisher who changed a token step could leave the prose
behind. The ratios are now **measured** by
`scripts/check/a11y/contrast.mjs` (`pnpm run a11y:contrast:check`, part
of `validate:fast`), which reads the two shipped token modules and
resolves the references itself:

| rule | meaning |
| --- | --- |
| `contrast-below-normal` | a normal-text pair below 4.5 : 1 |
| `contrast-below-large` | a large-text pair below 3 : 1 |
| `contrast-below-non-text` | a non-text UI component pair below 3 : 1 |
| `unresolved-token-reference` | a semantic token points at a raw token that does not resolve |

`border.subtle` is **not** in the matrix, and the gate prints that
exclusion with its reason rather than dropping it silently: it is a
decorative separator, and SC 1.4.3 asks for 3 : 1 only of a boundary
that identifies a component.

The measurement table (both appearances, every pair) is in
[`docs/verification/a11y/contrast.md`](../../../docs/verification/a11y/contrast.md),
together with the split between what the machine decides (the ratio)
and what a person decides (whether a colour is semantically adequate).

## Don't

- Do **not** use raw palette tokens in components. Always go
  through the semantic layer so a future palette swap does not
  ripple through feature code.
- Do **not** introduce a new accent token without registering it
  in this file. The contrast table is the contract; introducing a
  token without a verified pair is a contract violation.
- Do **not** stack two accent backgrounds on the same element —
  the layer model assumes one surface per region.
- Do **not** use `accent.category.*` for status feedback, and do not
  reintroduce a status hue: state is a silhouette, a word and ink. The
  four category tokens carry a content classification, and crossing
  them into a state reads as noise.
- Do **not** read `_dark` values directly. Panda binds the
  condition; consumers should ask for the unconditional token
  name and trust Panda to pick the right variant.

## Change history

- **2026-11-21** (Issue #1105, ADR-0022) — Section tones: the field
  step becomes a `PageSection` band role (`tone` prop, closed
  vocabulary of 8 values), implemented by re-binding the `--colors-*`
  custom properties inside the section subtree so existing components
  inherit correct ink without per-component changes. The ≈5%
  chromatic-area operational cap is retired as a numeric limit;
  colour area is constrained by meaning (classification match,
  no adjacent tone repetition, `inverse` ≤ 1–2 per page) and measured
  as observation. Body/link/operation ink rules and the no-status-hue
  rule are unchanged.

- **2026-11-04** (Issue #887) — Deleted the three transitional status
  aliases that had bound a status to `mono.ink.text`. They were already
  ink in both appearances, so the deletion changed no rendered value:
  a status label still paints in `text.default`, the silhouette still
  paints in `currentColor`, and the token column on `/design-system`,
  the three status pairs in the contrast matrix and this document's
  status rows were removed with them. Colour now survives only as a
  content classification.

- **2026-10-23** (Issue #399) — The token layer became a **measured**
  contract. `scripts/check/a11y/contrast.mjs` imports `tokens.ts` and
  `semantic-tokens.ts`, resolves the `{colors.…}` references itself and
  measures the declared pair matrix in both appearances against WCAG 2.2
  SC 1.4.3 (4.5 : 1 normal text, 3 : 1 large text and non-text). An
  unresolvable reference is a violation, never a guess. The gate runs in
  `validate:fast`; the browser artefact is
  `docs/verification/a11y/contrast.webp`. One repair shipped with it:
  the light `text.muted` step moved `neutral.500` → the new raw step
  `neutral.600` (`#475569`), which closes the two known light gaps
  (`text.muted` on `bg.subtle` 4.34 : 1 → 6.91 : 1, on
  `accent.surface` 4.46 : 1 → 7.10 : 1). Hue and saturation are
  unchanged; only the lightness moves. The dark step
  (`charcoal.400`) is untouched.

- **2026-10-19** (Issue #411) — Added the rule that `accent.*` status
  and `accent.category.*` hues may never be the ONLY cue: surfaces now
  compose `StateMark` (a silhouette unique per state) beside the text
  label, and the hue is reinforcement. `StateMark` paints in
  `currentColor`, so it inherits the label's contrast instead of
  adding a non-text contrast obligation of its own. Home status badges
  and portfolio category rules are the two surfaces this ticket wired;
  `accent.{positive,negative,warning}` token values are unchanged. The
  `src/external-api` badge states are a named exception, documented in
  the rule section above: they carry a text label but do not compose
  `StateMark` yet, and that assignment is an open owner decision.
- **2026-10-09** (Issue #290, rework round) — Dark palette re-anchored
  on the new near-neutral `charcoal` ladder (`950/900/800/600/400`)
  after the owner's 「ダークテーマがダサい」 review; slate's blue
  dark tail (`neutral.950` `#020617` etc.) was removed from the dark
  bindings and from the raw palette. `accent.surface` dark toned from
  a saturated `#082f49` block to the `brand.950` sky whisper
  `#151b26`; `text.accent` dark moved `brand.300 → brand.500`;
  `border.strong` dark moved from static `neutral.500` to
  `charcoal.600`. Static-by-decision group is now 4 tokens.
  `ColorSwatches` gained the missing `bg.inverse` catalog entry
  (20/21 → 21/21). DOM-level audit made opacity-aware: dark **0**
  failing elements across all four routes, light 35 (9 on the two
  known pairs, 26 pre-existing `/tools` disabled cards at 3.56 : 1).
- **2026-10-08** (Issue #290) — Dark theme enabled. `panda.config.ts`
  redefines the `dark` condition as `@media (prefers-color-scheme:
  dark)`; all 21 semantic tokens moved to the `{ value: { base, _dark } }`
  shape (the previous bare `{ base, _dark }` was read as token path and
  left every `accent.*` utility emitting invalid CSS, so status
  badges / category borders / CTA hover never rendered their colour).
  12 `_dark` bindings added, 1 repaired (`accent.interactive`
  brand.300→800, white text would otherwise land at 1.5 : 1).
  `color-scheme` and the `body` canvas wired in `src/styles.css`;
  counter digit bitmaps inverted under dark; `/design-system` shows the
  real `base` / `_dark` pair instead of an `bg.inverse` simulation.
- **2026-10-03** (Issue #201) — Replaced the muted blue/grey palette with a high-chroma sky/cyan brand ramp, cooler slate neutrals, and more vivid positive/negative status ramps. CTA/link/focus roles were remapped to accessible darker steps; `/design-system` now derives its swatch references from the semantic-token source instead of maintaining a second raw-token map.
- **2026-09-29** (Issue #172) — Introduced the `accent.*`
  semantic layer (surface / interactive / positive / negative /
  warning / category.{design,code,writing,tool}) with light +
  dark variants. WCAG AA verified.
- **2026-09-29** (Issue #181) — Added the `/design-system`
  showcase page that mirrors every token described here as a
  visible, browsable surface. Read the guide for the contract;
  visit the page to see the rendered pair.

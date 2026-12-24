# Layout System — Composition Contract

> Layout rules for `src/editorial/` and every public surface built on it.
> Style is produced by Panda CSS (`@pandacss/dev`); the **token contract**
> lives in `src/editorial/type/tokens.ts` (raw) and
> `src/editorial/type/semantic-tokens.ts` (semantic). Components never reach
> past the semantic layer.
>
> **This file is the operative specification of ADR-0022**
> (`docs/adr/ADR-0022-editorial-composition-contract.md`). The ADR records
> the decision; this file is what reviewers, the `ui:contract:check` gate
> (`scripts/check-ui/contract.mjs`, data in `quality/ui/contract.json`)
> and page authors enforce. Where they disagree, the ADR wins and this
> file is corrected.
>
> The design system is a **constraint system**, not a component catalogue:
> its job is to make low-quality screens hard to assemble. Every rule
> below names what a layer owns and what a call site may not decide.

## 1. Layer model and ownership

```text
L0 tokens        tokens.ts / semantic-tokens.ts — color, type, spacing,
                 radii. Change reason: a visual-language decision only.
L1 layout        PageSection / Container / Grid / Stack / Cluster / Split
                 (src/editorial/primitives/). Owns section rhythm,
                 surface tone, page grid, flow gaps.
L2 components    Button / TextLink / Panel / Badge / StateMark /
                 RecordList / Disclosure / MediaFrame / SectionHeading.
                 Owns the look of one interactive or display element
                 through variant × size props.
L3 pages         obligation dirs (src/home/**, src/portfolio/**, …) and
                 src/routes/**. Compose L1/L2 only. May choose WHICH
                 content appears, its order, its wording and its data
                 projection — never section-level padding, page
                 background, grid tracks or component chrome.
```

The dependency direction is unchanged: obligations import `editorial`
primitives; `editorial` imports no obligation. See AGENTS.md §3.

## 2. The clauses (C-1 … C-7)

Each clause is enforced by `scripts/check-ui/contract.mjs` against
`quality/ui/contract.json`. Violation codes are `C-1` … `C-7`.

C-8 was **retired** on 2026-12-24 (owner re-audit, #1105/#1107): it is
kept below as history because the reason it failed is the reason no
replacement was written. `quality/ui/contract.json#contract.notes`
carries the same record for the machine-readable half.

### C-1 — Section surface is owned by `PageSection`

`<section>` level decisions — vertical rhythm (`paddingBlock`), page
background, section separator (`borderTop`) — belong to `PageSection`
alone. Feature code must not set block-direction padding on a section or
page-level container, and must not paint a section background or draw a
section-separating rule by hand.

What the gate measures is the **surface decision**, not the element. A
raw `<section>` is a violation when its own CSS sets block rhythm
(`paddingBlock*`, `marginBlock*`), paints a page background
(`background`, `backgroundColor`, `backgroundImage`) or draws a section
separator (`borderTop`, `borderBottom`). A `<section>` that carries
layout only (`display`, `gap`, `minWidth`, tracks) is the approved page
composition — the reference Home (`src/routes/index.tsx`) is a page
grid whose children are plain `<section>` elements and it composes no
`PageSection` at all, so forcing that primitive on other pages would be
forcing an abstraction the approved design does not use (Issue #1632).

Allowed exceptions, all inside L2 primitives or the primitives'
allowlist: inline cluster padding inside a control (`Button`, `Panel`,
`Badge`), and the page chrome owned by `editorial` itself (masthead,
footer, skip link).

### C-2 — Color is owned by the semantic layer

Every color-valued property (`backgroundColor`, `background`,
`color`, `borderColor`, `outlineColor`, `fill`, `stroke`,
`textDecorationColor`, `caretColor`, `accentColor`) resolves to a
semantic token (`bg.*`, `text.*`, `border.*`, `accent.*`, `mono.*`).
Raw palette references (`{colors.brand.*}`, `{colors.neutral.*}`,
`{colors.design.*}`, …), hex / `rgb()` / `hsl()` / `oklch()` literals
and named CSS colors are forbidden outside `src/editorial/**` and the
explicit allowlist in `quality/ui/contract.json` (brand marks, icon
assets, ad creatives — each entry states its reason).

### C-3 — A section band is a `PageSection` tone

A colored or shaded **section band** — a surface that spans the
viewport and carries block rhythm — is expressed only through
`PageSection`'s `tone` prop (§4.2). That is what the gate measures:
the same style object painting a surface, spanning the viewport
(`width: '100%'`, `minWidth: '100vw'`, `gridColumn: '1 / -1'`) and
setting block padding.

**A component surface is not this clause's subject.** Whether a box
should be shaded at all is the §4.4 card decision, and *which* shade is
C-2's semantic token. The pre-2026-12-24 wording ("feature code may not
create a section-scale surface with an arbitrary backgroundColor") could
not tell a card from a band, so every legitimate panel became an
allowlist entry; the re-audit measured that cost and narrowed the rule.

Decorative color — a field that carries no classification or emphasis
meaning — remains a review failure even when the gate cannot see intent.

### C-4 — The content coordinate has one owner

The reading measure — `sizes.measure` (800 px), `measure-fluid`, the
gutter `--gutter` — is stated **once**: in `src/editorial/**`, which
publishes `Container` / `PageSection` / the tokens, and in the
reference Home (`src/routes/index.tsx`), which is where the shipped
formula is proven. Any other file that restates the formula in
`maxWidth` / `width` / `minWidth` / `gridTemplateColumns` / inline
padding is a violation.

That is the regression Issue #1657 measured: Portfolio subtracted the
gutter a second time from a measure it had already been given, because
two files each held a copy of `min({sizes.measure}, 100% - var(--gutter)
* 2)`. Composing `Container` / `PageSection` keeps every page on the
same 800 px column.

There is deliberately **no allowlist** for this clause, and **no rule
about grids**. A bespoke `gridTemplateColumns` (e.g. `1fr 1fr`, or a
column count no preset expresses) is a page-composition decision, not a
competing coordinate system. The pre-2026-12-24 "grids are presets"
rule could not tell those apart and accumulated 23 waivers.

### C-5 — Lists and rows use the list primitives

Repeated content uses `RecordList`/`RecordRow` (label/value),
`Grid`+`Panel` (card-like repetition) or `Stack`+reset list (plain
lists). A `<li>` must not carry its own border / background /
borderRadius — that draws a box the section already frames. This is
the list half of the DS-3 rule (§4.4): simple lists are structured by
proximity and hairline separators, never per-item boxes; when an item
block genuinely qualifies as a card under §4.4's criteria, it is one
`Panel` (Grid+Panel repetition), not a styled `<li>`. A
`.map()`-rendered list on a public page is a §9 density decision —
judged on the rendered page, not by a static rule (C-8 retired).

### C-6 — Controls are primitives

Button-like and link-like affordances use `Button` / `TextLink` /
`ControlLink`. `Button` owns the boxed control, `TextLink` the
inline-link affordance (ink + underline), and `ControlLink` the anchor
whose content is not text but media — the hero identity lockup, social
glyphs, cover-frame and caption links promoted from the shipped Home
(Issue #1484); it binds the shared control interaction contract
(`controlMotionClass`: the `durations.control` 150ms transition step
and the 1px activation press) instead of restating it per call site.
Hand-styling a raw `<a>` or `<button>` with padding, radius,
background or border to look like a control is forbidden. Intentional
non-controls (semantic rows, tabs, resize handles, swatches, editor
surfaces) are allowlisted per file with a reason — the same exemption
philosophy as T3 Code's `no-restyle` contracts.

### C-7 — No duplicated styling

The same normalized `css({...})` object literal appearing in three or
more files is a missing primitive: extract it into `editorial` (L2) or
a page-owned shared module, not a third copy. The gate reports the
literal's hash and the file list.

### C-8 — Retired (2026-12-24): public pages curate, index routes enumerate

**Withdrawn from the gate.** The clause is kept here as history, not as
a rule to satisfy.

It asked every `.map()`-rendered collection on a public page to carry a
`slice` / `limit` / `Disclosure` / index-route link nearby, and its 28
allowlist entries were the pages that could not be written that way. The
owner's re-audit of the shipped production build measured what that
produced: content removed or truncated to satisfy a text scan, a
`href` token accepted as proof of curation, and pages whose density was
decided by the checker instead of by what the page is for. A rule that
can be satisfied by hiding data is not protecting the reader.

How much a page shows is a page-design decision, made on the rendered
page at 1280 / 1440 / 390 with real data (#1657 / #1556 / #1560 /
#1321), and recorded in that page's design note. §9 keeps the guidance —
representative content, disclosure by `Disclosure` or a dedicated route,
a link to the index when a full set exists — as prose advice for the
designer, with no mechanical threshold.

What survives as a *machine* rule is what has an unambiguous subject:
C-5 (no per-item boxes) and the §4.4 card rule keep lists composed;
C-1 keeps section surfaces owned. Nothing replaces C-8 because "the
right amount of content" is not a property of the source text.

## 3. Section anatomy

```text
PageSection (tone, rhythm)
  └─ Container variant="default" (min(800px, 100% - 2 × gutter))
       ├─ SectionHeading (default | spread)
       └─ content — Grid / Stack / Cluster / Split / Panel / lists
```

`PageSection` owns: `<section>` element, `aria-labelledby` wiring
(`labelledBy` prop pairs with the heading's `id`), the rhythm
`paddingBlock`, the `tone` surface, and the optional full-width
`borderTop` hairline. It renders `Container` internally on the
`wide` variant (§5.1); the section canvas is therefore always the
canonical 1024 px page measure unless a variant is chosen through the
contract, not per page.

Rhythm roles (the beat comes from the section's role, never its
density):

| Role | `paddingBlock` (base / lg) | Use |
| --- | --- | --- |
| `hero` | `16 / 32` | page entry only — one per page |
| `body` | `16 / 24` | every content section |
| `feature` | `24 / 32` | deliberate rhythm change — a section whose role earns a larger beat (ADR-0023 §3). Consecutive `feature` sections are a review finding, not a defect per se |
| `closing` | `16 / 24` | footer-adjacent / final CTA band |

## 4. Surface and tone

### 4.1 The monochrome ground stays

`mono.*` remains the structural layer: page ground, sunken / raised /
control surfaces, hairline / rule, ink ladder, inverse ground. The
operation fill stays ink (`bg.accent` / `bg.inverse` = inverse ground,
label `text.inverse`). Links stay ink + underline. Status stays
silhouette + word + ink — no status hue (Issue #887 rule unchanged).

### 4.2 Section tones

`PageSection tone` names a surface **and** the ink that belongs on it.
The vocabulary is closed — seven values:

| tone | surface | ink | meaning |
| --- | --- | --- | --- |
| `ground` | `mono.surface.ground` | normal ink | default page (implicit) |
| `sunken` | `mono.surface.sunken` | normal ink | recessed band — supporting material |
| `raised` | `mono.surface.raised` | normal ink | lifted band — emphasis without hue |
| `inverse` | `mono.surface.inverse` | `mono.ink.inverse` | ink plate — a turning point (CTA, colophon) |
| `field.design` | `accent.field.design` | `mono.ink.onColour` | design-classified content |
| `field.code` | `accent.field.code` | `mono.ink.onColour` | code-classified content |
| `field.writing` | `accent.field.writing` | `mono.ink.onColour` | writing-classified content |
| `field.tool` | `mono.surface.sunken` + tool mark treatment | normal ink | tool-classified content (no approved field step — see colors.md) |

Tone assignment rules (ADR-0022 §3.4):

- A `field.*` tone matches the section's content classification. A
  decorative field is a defect.
- The same tone never repeats on two adjacent sections — the contrast
  between bands is what makes tone mean something.
- `inverse` appears at most one or two times per page, where the page
  genuinely turns (contact CTA, closing band).
- `sunken` / `raised` may repeat but not adjacently.

**Mechanism**: `PageSection` binds the tone by re-binding the
`--colors-*` custom properties Panda emits for semantic tokens inside
the section's subtree. Every existing component then renders correct
ink and surfaces on the tone without knowing it exists. The contrast
gate (`scripts/check/a11y/contrast.mjs`) measures every tone × ink
pairing; a tone that cannot carry its ink at the required ratio does
not ship.

### 4.3 What is NOT a tone

- A card, panel or tile inside a section is `Panel`, not a tone.
- A status, category mark or badge is `accent.category.*` /
  `StateMark`, not a tone.
- An ad unit's own palette is the ad contract's business (Issue #925);
  it sits inside a named ad slot and does not set the section tone.

#### Panel × tone pairing

Not every `Panel` variant is meaningful on every `PageSection` tone
(see §4.4 for when a block earns a Panel at all).
The tone rebind replaces the page surface/ink ladder for its whole
subtree, so a panel is only valid where its own ink rule still
resolves at 4.5:1 in BOTH appearances:

- `plain` is valid everywhere — it paints no surface and inherits the
  section's ink by definition.
- `field.*` is valid everywhere — the variant carries its own measured
  `mono.ink.onColour` rebind, independent of the section tone.
- `inverse` is valid on every tone **except `inverse`** — inside an
  inverse band `bg.inverse` is retargeted to the operation fill, so
  the panel would paint plate-on-plate.
- `surface` / `subtle` are valid only on `ground`, `sunken`,
  `raised` and `field.tool` — the tones that keep the page surface
  ladder and normal ink. On `inverse` the ladder is retired and the
  only ink (`mono.ink.inverse`) reaches 4.5:1 on no surviving
  surface step; on `field.*` the section ink is `mono.ink.onColour`,
  which is dark in both appearances and fails against the dark-mode
  card steps. There is no token for "one step off the plate/field",
  and ADR-0022 §3.3 forbids adding one — the pairings are invalid by
  contract, not by accident.
  `tests/browser/a11y/system-tones.spec.ts` measures exactly this matrix.

### 4.4 When to enclose — the card decision rule (DS-3, Issue #1519)

The founding rule of this file (#184) was **borderless**: public
surfaces use grid + whitespace, never a bordered box around ordinary
content. That rule was a correction against *mechanical per-item
boxing*, not a ban on containment. The Home composition (Issue #1484
harvest) reintroduced legitimate containment — `ReactionsWidget` and
its control family read as `bg.surface` + a `border.subtle` hairline
+ the `controlFloat` shadow — and this section reconciles the two:
**enclose when the box carries meaning; never enclose for rhythm.**

**Enclose (a card, always through `Panel`):**

| Block earns a card when it is… | Expression | Examples |
| --- | --- | --- |
| an **interactive widget** — a self-contained cluster the reader operates | `Panel variant="surface" frame float` | reactions widget, share / presence control cluster |
| an **independent operation block** — one purpose, one set of controls inside a reading flow | `Panel variant="surface" frame` (no float unless it visually lifts) | contact action cluster, settings block |
| an **explicit state block** — empty / error / loading / skeleton that must read apart from the page | `Panel variant="subtle"` (or `Disclosure`) | "nothing published yet", mutation error band |

`frame` is the `border.subtle` hairline (1px, `sm`–`lg` radius);
`float` is the shared `controlFloat` elevation shadow from
`shared-styles.ts`. Both are Panel variants — a page never
hand-assembles `backgroundColor + border + borderRadius` to fake one
(same no-restyle logic as C-6).

**Never enclose (structure without a box):**

| Block | Structure instead | Anchor |
| --- | --- | --- |
| reading matter — prose, articles, long-form | whitespace + type hierarchy | §7 |
| section breaks / rhythm | `PageSection` tone + `borderTop` hairline | §3, C-1 |
| simple lists / enumerations / label–value rows | `Stack`, `RecordList`, hairline `borderBlockStart` separators | C-5 |

**Anti-cardification criteria.** A card is justified only when at
least one of these holds — otherwise enclosing is a defect, however
it looks:

1. **Interaction** — the block hosts controls or live state that must
   read as one operable unit (a widget the reader acts on).
2. **State** — the block communicates a runtime state (pending /
   error / empty) distinct from the page around it.
3. **Classification** — the content carries a field classification
   (`Panel variant="field.*"`).
4. **Elevation** — the block genuinely floats above the page
   (picker, dialog, tooltip, overlay).

None of these justify a card: "it needs padding" (that is `Stack`
gap or `Panel padding`), "it would look nicer boxed", "peer items in
a list" (hairline separators, C-5), "one-off emphasis" (typography,
§7), "the section already frames it" (redundant box, the original
#184 anti-pattern). **Mechanical test:** if replacing the card with
whitespace plus one hairline separator loses no meaning, it must not
be a card. Identical cards repeated across a reading page are a
review finding; uniform card grids on editorial pages re-create the
box anti-pattern at section scale.

**One nesting level.** A card never contains another same-level
card — surface stacking inside surface stacking reads as boxes-in-
boxes. Compact controls (chips, icon buttons) inside a card are
controls, not cards, and are the allowed exception.

## 5. Grid and flow

### 5.0 Content widths and gutters (Issue #1517, DS-1)

The page coordinate system has exactly TWO width decisions and ONE
gutter ramp, all owned by tokens (`src/editorial/type/tokens.ts`).

Issue #1657 replaced the static measures with **fluid** twins. A bare
`max-width: 800px` plus a `padding-inline` gutter subtracts the gutter
from the content as well, and compounds when a surface nests two
wrappers — the owner measured `/portfolio` at 736px / x=272 against
Home's 800px / x=240. The shipped rule is one expression, applied as a
width:

```css
max-width: min(<measure>, calc(100% - var(--gutter) * 2));
```

| Token | Value | Role | Consumed by |
| --- | --- | --- | --- |
| `sizes.measure-fluid` | `min(800px, calc(100% - var(--gutter) * 2))` | the reading column — body copy, notices, long-form surfaces, the header, the breadcrumb chain, the page's closing band | `Container variant="default"`, `PageClosing` |
| `sizes.page-fluid` | `min(1024px, calc(100% - var(--gutter) * 2))` | the page canvas — utility / index / multi-column surfaces | `Container variant="wide"` |
| `--gutter` (root) | 16 / 24 / 32px at base / md (768) / lg (1024) | the page gutter ramp | interpolated by both fluid tokens |

Resolved edges: 1280 → measure 800 @ x=240, canvas 1024 @ x=128;
1440 → 800 @ x=320, 1024 @ x=208; 390 → 358 @ x=16 (both).

Two traps, both measured, both silent without a browser:

1. `--gutter` must be declared on the ROOT (`panda.config.ts#globalCss`).
   A custom property that references an undefined variable is invalid
   at computed-value time, so declaring the ramp on the consuming
   element made `--sizes-measure-fluid` compute to `''` and every
   capped container fell back to `max-width: none`.
2. A style VALUE must be statically readable. `maxWidth: MEASURE_WIDTH`
   (an imported TypeScript constant) renders the class name into the
   DOM and emits no rule; the variant writes the token name instead.

`spacing.8` (32px) was promoted into `tokens.ts` (Issue #1517): the
gutter ramp previously resolved its wide step from the Panda default
preset (2rem), so one third of the shipped ladder lived outside the
project token file. Same computed value, now owned here.

Rules:

- A page NEVER carries its own width decision. It picks a `Container`
  variant by meaning (reading content → `default`, utility/index →
  `wide`, galleries/media bands → `fullBleed`).
- A new width value requires a new `sizes.*` token and a variant
  behind it — never an ad-hoc `maxWidth` literal in a page or feature
  component.
- `fullBleed` removes only the width cap; the gutter ramp still
  applies so full-bleed content keeps its edges aligned with the page
  grid.

### 5.1 `Container`

Centered (`margin-inline: auto`), with the width variants of §5.0.
Only `fullBleed` adds `padding-inline`; the two capped variants put
the gutter inside the width, so a nested wrapper can never subtract it
twice.

| Variant | Max width | Use |
| --- | --- | --- |
| `default` | `sizes.measure-fluid` (800px, never wider than viewport − 2 × gutter) | reading column, notices, editorial body |
| `wide` | `sizes.page-fluid` (1024px, same gutter rule) | utility / index surfaces; what `PageSection` renders by default |
| `fullBleed` | none (gutter as `padding-inline`) | galleries, media-led bands |

Every page section's content sits inside it (via `PageSection`, which
renders `wide` unless the page opts into a variant through its
`containerVariant` prop — Issue #1522). A reading-focused page whose
sections are prose-shaped (e.g. `/about`, Issue #1521; `/now` ·
`/activity`, Issue #1522) passes `containerVariant="default"` to its
`PageSection`s / `PageHero` and composes the whole page on the 800 px
reading column; index- and utility-shaped pages keep the default
`wide` canvas.

### 5.2 `Grid` presets

The presets below are the vocabulary the shipped pages use; a page may
also declare its own track list when no preset expresses the shape it
needs (C-4, 2026-12-24 re-audit). What a page may not do is restate the
content coordinate.

| preset | base | md | lg | use |
| --- | --- | --- | --- | --- |
| `columns=1` | 1fr | 1fr | 1fr | single flow |
| `columns=2` | 1fr | repeat(2, minmax(0,1fr)) | same | pairs, 2-up lists |
| `columns=3` | 1fr | repeat(2, …) | repeat(3, …) | card triads |
| `columns=4` | 1fr | repeat(2, …) | repeat(4, …) | dense indexes |
| `split` | 1fr | 1fr | `minmax(0,4fr) minmax(0,8fr)` | heading/content editorial split |

`gap` accepts spacing tokens only (`1 2 4 6 10 16 24 32`), named by
the rhythm table below. `minmax(0, …)` is mandatory so content can
shrink.

### 5.3 `Stack` / `Cluster`

- `Stack`: vertical flow, `gap` from the same token set. Replaces
  ad-hoc `flexDirection: 'column'` + `gap` compositions.
- `Cluster`: inline flow with wrap, `gap` from the same set, plus
  `align`/`justify` presets. Replaces ad-hoc `flex` + `gap` + `wrap`.

### 5.4 `Split`

The 4/12 + 8/12 editorial split for content that is not a
`SectionHeading`. Same track rule as the `split` Grid preset; use it
when the left column carries a label cluster and the right carries
content (contact channel rows, detail pages).

### 5.4a Editorial composition primitives (ADR-0023 §3)

The preset grids above cover uniform and split compositions. When a
section's meaning calls for asymmetry, intentional grid departure,
media-led structure or layered figure/ground, use the composition
primitives — prefer them over a hand-written `gridTemplateColumns`
(which C-4 permits as long as it composes the content coordinate) and
never an arbitrary negative margin.

- **`Grid template="12"`** — a 12-track coordinate grid
  (`repeat(12, minmax(0, 1fr))`). Children are `GridItem`s carrying
  `span` / `start` / `end` (1–12, responsive `{base, md, lg}`
  objects allowed). `span` defaults to full width on `base`, so a
  composition designed for desktop recomposes to a single column on
  mobile by contract, not by accident. Asymmetric spans, deliberate
  empty tracks and offset placements are the point; uniform
  `span=4`-style repetition is what CL-5 warns about.
- **`Breakout`** — lets ONE block inside a `PageSection` exceed the
  canonical 1024 px page canvas (full viewport width or a declared
  wider measure). Intended for media, figures and large display type
  only. It is a declaration, not a margin hack: the escape is owned by
  the primitive and the block still sits inside the section's tone.
- **`Overlap`** — places children into the same grid cell
  (`grid-area` sharing) with declarative `align`/`justify` per layer.
  For figure/ground inversion (text over image, caption over media).
  Arbitrary `z-index`/`position` is not exposed.
- **`PageSection` observability** — every `PageSection` emits
  `data-tone` / `data-rhythm` / `data-section` so the composition
  lint collector can classify sections without guessing from styles.

"When to use" rules: reach for `template="12"` when the content has a
real asymmetric relationship (lead story + supporting index, media +
caption rail); `Breakout` when the media IS the section's subject;
`Overlap` when figure and ground are meant to fuse. If none of these
apply, the preset grids are the right answer — the primitives exist
to make intentional composition possible, not to make every section
different.

### 5.5 SectionHeading

`default` (single column) and `spread` (4/8 split via the same rule)
are unchanged in behavior. `spread` is how a `body` section pairs its
heading cluster with its content column; `default` is for sections
with no content column. New sections should prefer `spread` when they
have body content — the shared left axis is what makes a page read as
one grid.

## 6. Spacing rhythm

Unchanged token scale (golden-ratio steps): `1=4 2=8 4=16 6=24
10=40 16=64 24=96 32=128`.

| Relationship | token | px | role |
| --- | --- | --- | --- |
| decoration on title | `1` | 4 | ordinal gap |
| tight cluster | `2` | 8 | sibling inside one thought |
| cluster close | `4` | 16 | intra-cluster separation |
| cluster separator | `6` | 24 | between related clusters |
| list / card gap | `10` | 40 | between peer items |
| section padding | `16`/`24` | 64/96 | page-level beat (see §3) |
| hero entry breath | `32` | 128 | top of page only |

The beat between sections is **always** the `PageSection` rhythm —
never a hand-set margin. Within a section, proximity encodes
relationship: caption↔title tight, title↔body close, peer items at
`10`.

## 7. Typography inside the grid

Unchanged from the measured contract (was §3.4):

| Role | Size | line-height / tracking | Note |
| --- | --- | --- | --- |
| Page `h1` | `3xl` / mark | — | one display voice per page |
| Section `h2` | `2xl` (32) | `1.15`, `-0.025em` | fits the 306.67 px title span |
| Card / row title | `xl` (24) | — | one tier under section title |
| Description | `md` (16), `1.6` | — | measure-capped |

Japanese line breaking (`word-break: auto-phrase` + `text-wrap:
balance/pretty`) is unchanged.

## 8. Interaction states

Unchanged in principle, now owned by primitives:

- `Button`: `primary` fill swaps to `accent.interactive`-equivalent
  ink step on hover; `secondary`/`ghost` swap surface step;
  focus-visible gets the `border.focus` outline.
- `TextLink` / inline links: underline at rest; `text.muted →
  text.default` or weight step on hover; focus outline.
- `Panel`/`Disclosure`: state changes use `bg.*` step swaps and
  `aria-*`/`data-*` hooks, never a hover shadow or a color that
  isn't a semantic token.

Do not communicate state by toggling a background that looks like a
card; communicate it through the control's own surface. Whether a
block is a card at all is decided by §4.4, not by a state hover.

## 9. Information density and disclosure

- A public page shows representative content; when a full set exists,
  it lives on the index route, and "see everything" is a
  `Button variant="link"` or `TextLink` to that route. How many items
  a section carries is a design decision measured on the rendered page
  (C-8 was retired for being a text-scan proxy for it).
- Progressive disclosure uses `Disclosure` (native `<details>`) or a
  dedicated route — never an unbounded in-page expansion.
- Density is a section-role decision recorded in the page's design
  note, not a per-component accident: a `body` section's content
  column is 613 px at 1280; filling it is expected, leaving it
  half-empty is a composition defect unless the section is `hero`.

## 10. Ads

Ad units keep their independent creative contract (Issue #925):
their palette, formats and behavior are not governed by this file.
What IS governed: placement. Ads occupy named slots declared by the
page composer (`AdSlot` positions: masthead leaderboard, in-feed
unit, sponsored rail), never injected between a section's heading
and its content, and never set a `PageSection` tone. An ad must not
break the reading column's alignment or the section rhythm.

## 11. Audit checklist for new code

Before a public surface PR merges:

1. `pnpm run ui:contract:check` is clean for the changed files (C-1…C-7).
2. No section-level `paddingBlock` / page background / separator
   outside `PageSection` (C-1).
3. No raw color values or palette references outside the allowlist
   (C-2); every full-bleed colored band uses a `tone` prop (C-3). A
   component surface is a §4.4 decision, not a C-3 one.
4. No file outside `editorial` / the reference Home restates the content
   coordinate (`--gutter`, `sizes.measure` inside a width or track)
   (C-4). A bespoke grid that composes the coordinate is fine.
5. Lists/rows use the list primitives; no `<li>` boxes (C-5).
6. Controls use `Button`/`TextLink`; no hand-styled button/link
   lookalikes (C-6).
7. No third copy of a styling literal (C-7).
8. The section's amount of content is a design decision taken on the
   rendered page (no C-8 to satisfy): representative items, a route or
   `Disclosure` for the rest, and no item dropped to make a check pass.
9. Every card passes the §4.4 decision rule: it earns enclosure by
   interaction / state / classification / elevation — not decoration
   — and is rendered as a `Panel` variant (`frame` / `float`
   included), never a hand-assembled border+radius+background combo.
   Reading matter, section breaks and simple lists stay unenclosed.
10. The rendered page passes the visual review in
   `docs/runbook/review/ui-visual.md` — whitespace, alignment,
   proximity, contrast, repetition, eye flow, density and color-field
   composition judged on desktop/mobile × light/dark captures, not
   on code or axe output alone.
11. `pnpm run composition:lint` (ADR-0023, Issue #1133) reports no
    Blocking Error for the changed routes, and every Warning it
    raises is either resolved or carried into the visual review as
    a required input (`docs/visual/composition-principles.md`).

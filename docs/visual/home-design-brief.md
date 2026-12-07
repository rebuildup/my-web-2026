# Design Brief — Personal Web Platform (home page)

> Source of design direction for `src/home/`. Owned by
> Issue #21. Update this file when a deliberate direction decision
> changes; downstream Skills (color / typography / layout / motion /
> a11y) read it as project evidence, not as binding prescription.

## Product context

- **Category**: Personal Web Platform. Cloudflare Workers + TanStack
  Start + Hono + Panda CSS modular monolith.
- **Primary user**: Visitors landing on the canonical top page (`GET /`).
  Most are not yet familiar with `my-web-2026`; some are the owner
  (`@rebuildup`) checking live system health.
- **Usage context**: a single entry route that must communicate
  *what this site is*, *what's currently live*, and *what's coming*.
  Not an application workspace — no nested routes are reachable from
  the top other than the canonical external boundary.
- **Defining screen / interaction**: the home page itself. Reading the
  hero copy is the dominant interaction. No primary form, no modal,
  no live edit.

## Design intent

- **Emotional register**: calm, technical, restrained. Reads as a
  personal engineering site — not a marketing deck.
- **Density**: low. The page is currently short (one capability per
  section). Whitespace carries hierarchy; type scale carries emphasis.
- **Visual character**: Swiss-Editorial adjacent. Strong baseline
  rhythm, restrained radius vocabulary, repeated alignment axes,
  minimal decoration. No shadows on hero / capability cards. The
  existing `bg.surface` / `bg.canvas` / `text.muted` layer is enough;
  no additional accent colors are introduced.

## References (translated, not cloned)

- **GitHub personal landing (`github.com/<user>`)**: the "this is who
  I am and here are my pinned projects" reading order. We borrow the
  prose-only hero and the project-card grid. We do **not** copy the
  pinned-repository UI patterns or the avatar placement.
- **Cloudflare product surfaces (`cloudflare.com`)**: the calm
  technical register, restrained accent usage, and section rhythm.
  We do not borrow the visual brand, illustration style, or color
  palette.

## Avoid

- Marketing-deck patterns (oversized CTAs, fake testimonials, hero
  illustration). The page is a personal platform, not a product
  launch.
- Per-section accent colors. The page uses one accent (`bg.accent`)
  globally; section differentiation comes from spacing and type, not
  hue.
- Motion on hero copy. Marketing motion is reserved for capability
  card hover; the hero and footer stay static.
- Dark-mode forcing in this design. Dark mode follows
  `prefers-color-scheme` (Issue #290); there is no manual override and
  no theme toggle on this page.

## Color direction

- **Default mode**: follows the OS preference (Issue #290). The
  semantic layer (`bg.canvas`, `bg.surface`, `text.default`,
  `text.muted`) is appearance-aware — `base` binds light, `_dark`
  binds dark, and consumers keep asking for the unconditional key.
- **Temperature / saturation**: neutral cool. The brand blue stays a
  single accent for links and one CTA per section; never a section
  background.
- **Accent strategy**: one accent (`brand.500`) used only for the
  primary CTA, capability card hover border, and the status pill
  when a service is reachable.
- **Semantic constraints**: do not add per-section background colors.
  Capability cards share `bg.surface`; the hero stays on `bg.canvas`.

## Typography direction

- **Role split**: sans for everything. No serif display face.
- **Density / scale**: a single type scale (`xs` / `sm` / `md` / `lg`
  / `xl` / `2xl`). Hero title uses `2xl`; section titles use `xl`;
  body uses `md`; metadata uses `sm` / `xs`.
- **Numeric / metadata requirements**: monospace (`fonts.mono`) for
  paths, version strings, and binding names. Otherwise sans.

## Component character

- **Radius**: `md` (8px) for capability cards and the status pill.
  No fully-rounded shapes except the existing Badge primitive.
- **Elevation**: capability cards and status tiles use
  `Card.elevation="flat"` (no shadow). Hover on capability cards
  transitions to a 1px `border.strong` border instead of a shadow.
- **Border strategy**: 1px `border.subtle` on cards; 1px `border.focus`
  on keyboard focus only.
- **Control density**: buttons keep the existing `md` / `sm` recipe.
  No new size is introduced.

## Motion

- **Level**: minimal. The page is content-led; motion is reserved for
  capability card hover (border / background swap, 120ms).
- **Where motion is useful**: capability card hover, button hover
  (already in the editorial primitive).
- **Where motion should be absent**: hero copy, section titles,
  footer, system status section. No entry transitions, no parallax,
  no scroll-linked effects.

## Decisions made

- **Marketing layout family** (not Dashboard, not Application):
  shared coordinate system + asymmetric hero + section rhythm.
- **4 sections** (hero / capabilities / system status / footer):
  the home page is short enough that adding a section per future
  capability would create visual noise before any capability exists.
- **Container primitive**: a max-width Page wrapper with the
  responsive page-margin token. Used twice or more in the page.
- **SectionHeading primitive**: an `<h2>` + optional eyebrow + optional
  description. Used 3 times. Keeps section rhythm consistent.
- **`src/home/` is the canonical home**: the route file
  (`src/routes/index.tsx`) stays thin (loader + route definition) and
  imports the page component from the module.

## Explicitly unresolved

- i18n is deferred. Hero copy is bilingual (Japanese / English) inline
  in this release; full i18n lands when a second capability does.
- Header global navigation is deferred. The home page does not
  expose a top nav; navigation is the responsibility of a
  separate ticket.

## Typography & grid amendment (Issue #31)

> Adds editorial weight to the hero and a numbered section rhythm
> without breaking the constraints above. Owned by Issue #31. **This
> amendment extends the existing brief; the `Avoid`, `Color
> direction`, `Motion`, and `Avoid` sections above remain in force
> and any future change that contradicts them must come back here.**

### What changed

- **Hero h1 step**: `2xl` → `3xl` at `lg` and wider. One additional
  step only — `4xl` / `5xl` were tried then dropped (see the third
  pass below). Raw layer keeps a single `3xl` entry (`2.5rem`); the
  semantic layer is unchanged. (Issue #287: the h1 now renders the
  identity mark instead of display text — this type-step record is
  historical; the mark's sizing lives in the Issue #287 amendment.)
- **Hero composition**: the inner `Container` (1024px max) splits
  into an asymmetric 2-column grid at `lg` — `minmax(0, 7fr) minmax(0, 3fr)`
  — with a 12-unit gutter. The lead column caps at 640px to keep the
  measure inside the 60–70 character window; the right rail carries
  raw mono metadata (`edition / my-web-2026 · 2026 Preview /
  the package-derived release version · MIT`) — no border, no background, no padding box. Below
  `lg` the two columns stack into the original single flow.
- **Hero typography tightening**: h1 used `line-height: 1.1` at `lg`
  and `letter-spacing: -0.02em` (inline literal, not a token).
  (Issue #287: the h1 no longer renders text, so those text metrics
  no longer apply to it; the literal survives on the footer identity
  paragraph and the SectionHeading titles.) Mixed-script spans carry
  `lang="ja"` on Japanese and `lang="en"` on the Latin edition tags
  so the browser can pick the right rendering hints.
- **Section rhythm**: each section heading carries an editorial
  numbering prefix via the existing `eyebrow` prop
  (`01 — Capabilities`, `02 — System status`). Capability cards
  combine a mono ordinal + English label into a single caption
  (`01 · Portfolio`); the Footer leads with a `3xl` `04` display
  numeral preceded by a `04 — Edition` mono caption.
- **Capabilities card grid**: gap widens from `6` to `{ base: '6',
  md: '8' }`; card `h3` sits at `xl` to share size parity with the
  spread section heading's accent tier. The grid falls from 3
  columns at `md` to 2 because the spread right column carries
  only ~60% of the container width and 3 readable cards at `xl`
  would crowd the column.
- **Status rows**: `dt` stays sans-bold at `lg`; the binding renders
  adjacent in mono `sm`. The section uses proximity alone to group
  each row — no card border, no hairline rule between rows.
- **Footer weight**: the Identity paragraph is `lg` / `fontWeight:
  600` because the column is the page's social identifier and the
  page reads with one display voice (`3xl`) plus one voice-large
  (`lg`). The version / MIT line below drops to mono `sm` so the
  two-line column stays as a single editorial unit.

### What was deliberately not changed

- **No `Container` wide variant**. The shared coordinate system
  stays at 1024px; the asymmetric hero is built inside `Container`.
  (`responsive-design` §Macro layout: editorial surfaces maintain
  measure, they don't stretch.)
- **No `SectionHeading number` prop**. Editorial numbering is a
  caller-side pattern — the `eyebrow` string carries it. A primitive
  prop would be one-purpose and fail the `token-audit` §3-4
  evidence gate.
- **No raw `letterSpacing` tokens**. The inline literals
  (`-0.02em` on the footer identity paragraph — the hero h1 literal
  left with Issue #287 — and `0.04em` on the mono captions) are
  scoped to one component each. Promoting them to tokens would
  invite the "Japanese letter-spacing used as decoration" failure
  mode (`typesetting` §5).
- **No raw `4xl` / `5xl` font sizes**. See the third pass below for
  why they were dropped after a single round of use. Future tiers
  require a second consumer before they enter the raw layer.
- **No new motion, no per-section accent, no image-based titles**.
  All explicit `Avoid` items above remain in force.
- **No mixed-script font-feature-settings**. The
  `typesetting/references/japanese.md` document is not on disk in
  this release, so we cannot ground the full `palt` / `pkna` /
  `kern` treatment yet. The minimum that does not need reference
  data — `lang` attributes + tightened display `line-height` — is
  in place. The remaining treatment is a follow-up ticket once the
  reference document lands.

### Rationale chain

- `typesetting` §5: hero display line-height 1.1 for Japanese;
  Latin eyebrow keeps the system default. Inline letter-spacing
  literals scoped to one component, not promoted to tokens.
- `token-audit` §3-4: primitive promotion requires multi-site
  evidence. `3xl` was added when three sites shared it (Hero h1,
  SectionHeading spread title, Footer `04`); since Issue #287 the
  hero h1 renders the mark, so the live `3xl` consumer is the
  SectionHeading h2 tier. `4xl` / `5xl` were tried then dropped
  when the proximity-first revision made them visually
  unnecessary (see below).
- `responsive-design` §Macro layout: editorial surfaces hold their
  measure at wide viewports. `Container` stays 1024px; the
  asymmetric grid is built inside it.
- `accessibility-audit` §Reflow: 320 CSS px renders single-column;
  the metadata rail is `display: none` below `lg`. No horizontal
  scroll, no information loss at 200% zoom.

## Editorial proximity-first revision (Issue #31, third pass)

> The first pass added a numbered section rhythm; the second pass
> stacked the body sections as a 2-column magazine spread with
> card / hairline / box-decoration at every block. That read as a
> *shopping-mall editorial* — bordered cards, hairlines between
> status rows, 5xl outlier numerals, sticky left titles — when the
> reference site (`yell-movie2024.com`) reads as pure text flow
> with proximity alone doing the grouping. This third pass throws
> out every enclosure and replaces it with a 7-step type scale plus
> generous whitespace.

### What changed

- **Raw type scale**: drop `4xl` (3rem) and `5xl` (4rem). The
  display tier is just `3xl` (2.5rem / 40px). The scale is now
  `xs` / `sm` / `md` / `lg` / `xl` / `2xl` / `3xl` — seven tiers
  with explicit semantic roles.
- **Section dividers, card borders, hairline rules**: gone. The
  page reads as pure text flow with proximity alone doing the
  grouping.
- **Section padding**: 16/20 — each section sits in its own beat.
- **`SectionHeading`**: drops the spread variant entirely; renders
  as eyebrow → h2 → description → children stacked vertically.

## Editorial proximity — single-column iteration (Issue #31, fourth pass)

> The third pass landed semantic proximity *within* clusters, but
> even with the spread variant dropped, the per-section rhythm was
> flat. Every gap was either 4 or 8; every font-size either body
> (`md`) or h2 (`xl`). The reference site's editorial voice comes
> from *contrast* — small body type next to huge display type,
> tiny cluster gaps next to enormous page-level beats. The fourth
> pass attempted a single-column layout with semantic proximity, but
> the visual contrast was still flat.

## Editorial spread — grid + golden-ratio (Issue #31, fifth pass)

> The fourth pass went single-column and dropped the editorial
> spread entirely. That erased the reference site's editorial
> voice — the reader no longer met a giant headline sitting beside
> a column of dense content. The direction was wrong: the spread
> layout was right; the *contrast* within it was missing.
>
> This pass brings back the editorial spread, the giant display
> type, and the dramatic whitespace jumps — but follows the order
> the design review demanded:
>
> 1. **Grid system first** — define the spatial coordinate system.
> 2. **Layout second** — compose sections inside the grid.
> 3. **Whitespace third** — apply semantic spacing on the layout.
> 4. **Typography fourth** — type scale that complements the
>    whitespace and contrast.
>
> The contrast between the smallest and largest values is the
> editorial voice.

### 1. Grid system

The page sits on a 12-column grid inside a 1024px `Container`:

- **Container**: `max-width: 1024px`, centered, with horizontal
  page-margin at `4/6/8`.
- **Column system**: 12 conceptual columns used to define section
  ratios. The grid is implicit — sections render via `gridTemplateColumns`
  with `fr` units, not via a 12-col CSS grid utility.
- **Section ratios**:
  - Hero: `4fr / 8fr` — same axis as body sections. (Issue #287:
    the left span is the title span: eyebrow line + mark, exactly
    where the section titles sit; the right span starts with the
    description.)
  - Body sections: `4fr / 8fr` (heading cluster / content).
  - Footer: `4fr / 4fr / 4fr` (three columns).
- **Gutter**: 40px (`spacing: 10`) between the spread columns.

### 2. Layout — editorial spread

Each body section uses `SectionHeading` with `variant="spread"`:

- **Left column (4/12)**: eyebrow → h2 → description. The heading
  cluster fills the column with semantic content so it never
  creates wasted white space below the h2.
- **Right column (8/12)**: section content (cards, rows, etc.).

Below `lg` the columns stack vertically with the heading on top.
The Hero uses the same `4fr / 8fr` split so the metadata rail and
the body section headings share the same x-axis.

### 3. Whitespace — golden-ratio scale

The whitespace scale steps at ≈1.618× so the contrast between
small clusters and page-level beats is dramatic. Contrast is the
voice:

| Token | px | Ratio | Role |
| --- | --- | --- | --- |
| `1` | 4 | base | decoration on title, ordinal gap |
| `2` | 8 | ×2 | tight cluster, sibling gap |
| `4` | 16 | ×2 | cluster close, body block end |
| `6` | 24 | ×1.5 | cluster separator, column gap |
| `10` | 40 | ×1.67 | section block end, list gap |
| `16` | 64 | ×1.6 | section padding |
| `24` | 96 | ×1.5 | page-level beat |
| `32` | 128 | ×1.33 | hero entry breath |

Application:

- Hero `paddingBlock`: 16/32 (64/128 px). The hero gets the
  largest top padding — the page-entry breath.
- Body sections `paddingBlock`: 16/24 (64/96 px). Each section is
  a beat; the reader registers it before its content.
- Footer `paddingBlock`: 16/24 (64/96 px). The closing beat.
- Cards gap: 10 (40px). Between cards the reader sees a deliberate
  break, not a hairline.
- Status rows gap: 10 (40px). Same as cards — a uniform list gap.
- Column gap (spread): 10 (40px).

### 4. Typography — golden-ratio scale

The type scale jumps at ≈1.618× between major tiers. The contrast
between body (`md` 16px) and display (`4xl` 64px) is 4× — dramatic
and intentional.

| Tier | px | Ratio to body | Role |
| --- | --- | --- | --- |
| `xs` | 12 | ×0.75 | mono caption, label |
| `sm` | 14 | ×0.875 | body support |
| `md` | 16 | ×1 | body |
| `lg` | 18 | ×1.125 | lead body |
| `xl` | 24 | ×1.5 | subhead, card h3 |
| `2xl` | 32 | ×2 | footer identity, large subhead |
| `3xl` | 40 | ×2.5 | section h2, footer `04` |
| `4xl` | 64 | ×4 | Footer `04`, super display (Issue #287 — was Hero h1) |

Application:

- Hero h1: the identity mark at 64px (`16`) base / 96px (`24`) at
  `lg` (Issue #287) — it replaced the `3xl/4xl` text as the single
  top-of-hierarchy site, so the page still opens with one display
  voice.
- Body section h2: `2xl/3xl` (32/40 px). Strong but not as huge as
  h1.
- Card h3: `xl` (24 px). One tier above body.
- Footer `04`: `4xl` (64 px) — the page's only `4xl` consumer since
  Issue #287; the hero bookend is now the mark, not display text.
- Footer identity (`my-web-2026`): `2xl` (32 px). One tier below
  display. (Issue #287 — was the personal handle.)

### Proximity — per-element `marginBlockStart`

The previous passes used a parent `gap` to space siblings; that
gives every sibling the same relationship. Semantic proximity
needs *different* relationships (cluster, separator, continuous,
footnote). Encoding the relationship on each child keeps the rule
next to the element that uses it:

| Relationship | marginBlockStart | Token | Role |
| --- | --- | --- | --- |
| caption ↔ h1 (Hero) | `2` (8px) | tight | identity cluster |
| h1 ↔ lead body (Hero) | `10` (40px) | separator | cluster break |
| lead body ↔ secondary (Hero) | `0` | continuous | one thought |
| secondary ↔ CTAs (Hero) | `6` (24px) | close | body block end |
| eyebrow ↔ h2 (SectionHeading) | `2` (8px) | tight | heading cluster |
| h2 ↔ description (SectionHeading) | `4` (16px) | close | kicker |
| caption ↔ display (Footer `04`) | `2` (8px) | tight | identity cluster |
| caption ↔ name (Footer identity) | `2` (8px) | tight | identity cluster |
| h3 ↔ ordinal (Capability) | `1` (4px) | decoration | title decorator |
| ordinal ↔ JP summary (Capability) | `4` (16px) | separator | cluster break |
| JP ↔ EN summary (Capability) | `1` (4px) | translation | one thought |

### What was deliberately not changed

- **No `Container` size variants**. The shared coordinate system
  stays at 1024px. The Hero constrains itself with `max-width` only.
- **No promoted `letterSpacing` tokens**. The display headings use
  inline `-0.025em` / `-0.03em` / `-0.04em` literals — scoped to one
  element each. Promotion to tokens would invite the
  "letter-spacing as decoration" failure mode (`typesetting` §5).
- **No new motion, no per-section accent, no image-based titles**.
  All explicit `Avoid` items in the original brief remain in force.
- **No mixed-script font-feature-settings**. The
  `typesetting/references/japanese.md` document is not on disk, so
  the full `palt` / `pkna` / `kern` treatment remains a follow-up
  ticket. The minimum (`lang` attributes + tightened display
  `line-height`) is in place.

### Rationale chain

- **Order**: grid → layout → whitespace → typography. The previous
  passes designed in the wrong order (typography first, layout
  second) which is why the page kept re-arranging. This pass locks
  the grid first, then composes the layout, then applies the
  whitespace, then scales the type.
- **Golden ratio (1:1.618)**: a single ratio applied across type
  and whitespace makes the page feel coherent — every tier is a
  fixed jump from the tier below it. The contrast between body
  (`md` 16) and display (`4xl` 64) is 4×, which is dramatic but
  not absurd. Between sections the whitespace jumps from `6` (24)
  to `16` (64) — a 2.67× jump that the eye reads as "this is a
  new section" without needing a divider line.
- **Editorial spread**: the reference site (`yell-movie2024.com`)
  uses a heading-on-the-left / content-on-the-right layout for
  every body section. The home page inherits that pattern at
  4/12 + 8/12 so the heading and content columns share the page's
  baseline grid.
- `typesetting` §6: at `4xl` (64px) the heading reads as a section
  identifier, not as body copy. Pairing with `line-height: 1.05`
  and `letter-spacing: -0.03em` keeps multi-line titles from
  looking loose.
- `token-audit` §3-4: every primitive must have at least two
  non-trivial consumers. `4xl` had two when promoted (Hero h1 +
  Footer `04`); since Issue #287 the home consumer is Footer `04`
  alone (the hero h1 renders the mark). `5xl` is not introduced
  because no second consumer exists.
- `responsive-design` §Editorial rhythm: editorial surfaces stay
  readable at 200% zoom and at 320 CSS px. The grid collapses to
  a single column at `lg` and below; the type scale drops one tier
  at narrower widths.
- `accessibility-audit` §Reflow: at 320 CSS px everything stacks
  vertically — no horizontal scroll, no information loss.

## Identity motif amendment (Issue #287)

> Supersedes the hero / footer identity statements above: the
> "Hero h1: `3xl/4xl`" application line (Typography — golden-ratio
> scale) and the "no image-based titles" bullet under *What was
> deliberately not changed*. The footer identity line is updated in
> place to the platform name. Those bullets remain as historical
> record of their pass; this amendment is the current direction for
> the identity surface only. Everything else in the brief stays in
> force.

### What changed

- **Hero h1 is the identity motif, not a name.** The single `<h1>`
  renders `SiteMark` (`src/home/chrome/mark.tsx`) — the platform identity
  mark ported from my-web-2025 (`src/components/icons/SamuidoIcon.tsx`
  @ `27a2d02`) — and carries a visually-hidden accessible name
  (`my-web-2026`). `section[aria-labelledby="hero-title"]` therefore
  names the hero section `my-web-2026`. No personal name / handle /
  real-name domain remains on the top page.
- **The mark sits in the title span, grid-true.** The hero uses the
  spread grid verbatim (`minmax(0, 4fr) / minmax(0, 8fr)`,
  `columnGap 10`, `rowGap { base: 10, lg: 0 }` — the same rule the
  body sections' `SectionHeading variant="spread"` uses). The h1 is
  a child of the left-column `<header>`, so its x/width equal the
  section titles' x/width by construction, and it is separated from
  the eyebrow line by the same 8px (token `2`) tight cluster the
  eyebrow ↔ h2 pairs use. The right column starts with the lead
  description (top-aligned to the row like the spread sections'
  content column); CTAs follow the description.
- **Eyebrow line = caption at base, rail at `lg`.** The mono
  caption ("my-web-2026 · v… — 2026 Preview") and the metadata rail
  (edition / my-web-2026 · 2026 Preview / v… · MIT) carry the same
  version metadata, so exactly one of them renders above the mark at
  any breakpoint (they duplicate each other — the rail was already
  hidden below `lg` for that reason). Every breakpoint keeps a
  visible mono wordmark line above the mark.
- **The mark occupies the former display tier.** Sizing steps on the
  canonical spacing tokens: 64px (`16`) height base, 96px (`24`) at
  `lg` (width follows the artwork aspect) — where the `3xl/4xl`
  type used to sit. The h1 ↔ lead-body 40px (token `10`)
  separator is carried by the grid `rowGap` below `lg` (stacked
  columns); above `lg` the two spans start at the same row top, as
  in the spread sections.
- **Footer Identity column → Platform column.** Label `Platform`,
  value `my-web-2026` at `2xl` (unchanged size/voice), version · MIT
  line below (now `v… · MIT` without a duplicated platform name).
- **In-site destinations only.** The hero secondary CTA and the
  footer Index link point at `/portfolio`; the real-name-domain
  links are gone from the top page.

### Why the earlier rejections still hold

- *References — no avatar placement*: still refers to GitHub's
  avatar UI. `SiteMark` is the site's own logo — a flat geometric
  mark, no photo, no person rendering, no background box.
- *Avoid — no hero illustration / marketing deck*: the mark is a
  static identity asset in the h1's place, not a marketing
  illustration: no motion (hero stays static), no shadow, no
  per-section accent, no new radius or elevation.
- **Palette**: the mark keeps its original identity colors
  (`#ffd627` body / `#fff` highlight / `#000` eyes) verbatim for
  provenance. The single-accent rule governs UI accents (CTA, pill,
  card hover) — it does not recolor the logo.

## Locale formatting amendment (Issue #430)

> Adds a *feature-local* format adapter for the home surface. It
> extends the brief; the `Avoid`, `Color direction`, `Motion`, and
> `Typography direction` sections above remain in force, and the
> "Explicitly unresolved" note about i18n is narrowed, not removed.

### What changed

- **A format adapter, not an i18n framework.** `src/home/text/format.ts`
  owns the formatting of instants, counts, and relative spans through
  `Intl` (`DateTimeFormat` / `NumberFormat` / `RelativeTimeFormat`).
  It is a *home* module on purpose: the home is the only obligation
  that renders these values today, and AGENTS.md §3 forbids
  promoting a local implementation into a cross-cutting abstraction
  before a second obligation needs it. `portfolio`, `admin`, and
  `about` each grow their own adapter, or this one is promoted, when
  the second consumer actually appears.
- **Locale is opt-in per surface, never global.** The adapter's
  default is `'en'` + `'UTC'`, which is what the home shipped before
  it existed, so a surface that passes nothing keeps its previous
  output. `CounterTile` and `StatusTiles` take a `locale` prop;
  `HomePage` forwards it. The route passes nothing today.
- **No negotiation.** `Accept-Language`, URL prefixes, and cookies
  are not implemented. Choosing the locale source is a product
  decision, and guessing one would publish an unconfirmed default to
  every visitor. The adapter is ready for a decision, not a decision.
- **Formatting only, values untouched.** The adapter returns display
  strings; it never rewrites, rounds, re-units, or re-scales a value.
  The odometer digit strip stays locale-independent (a grouping
  separator would break its geometry) — only the accessible label and
  the delta label carry the grouped form.
- **Copy stays English.** The home's labels ("page views", "last
  hit:", "since") remain English until an approved translation
  source exists; only the value they wrap is localised. Choosing
  wording for a `ja` / `ko` reader is an editorial decision, not a
  formatting one.

### What was deliberately not changed

- **No visitor-local time zone.** The observed-at snapshot is one
  server instant shared by every visitor of a response, so it renders
  in UTC. A local-zone rendering has to be a post-mount upgrade, and
  a server/client zone mismatch would break hydration.
- **No message catalogue, no plural rules, no locale negotiation.**
  The adapter is `Intl` plus a locale list; everything else a full
  i18n layer would need is still deferred.
- **No CLDR unit wrapper.** The only unit-bearing values are the
  relative spans, which `Intl.RelativeTimeFormat` words per locale.
  No home surface renders a quantity whose unit is a CLDR unit, so
  the adapter does not wrap one.

### Typography / writing-quality differences (recorded, CLDR)

- `ja` separates the number from the unit with a space ("5 分前");
  `ko` writes the unit tight against the number ("5분 전") and puts
  the space in the word order. The exact space code point is ICU
  data, so nothing may depend on it.
- `ko` carries a day period ("오전 9:00"), `ja` is 24-hour ("9:00"),
  `en` is 12-hour ("9:00 AM"). The adapter does not pin `hourCycle`:
  the locale's own convention is the point.
- Date order flips: `en` "Jan 5, 2026", `ja` "2026/01/05", `ko`
  "2026. 1. 5.".
- Digit grouping does **not** differ today: `en` / `ja` / `ko` all
  render "1,234,567". Recorded as an observation, not an assumption —
  `src/home/text/format.test.ts` asserts it.

## Site-guide amendment (Issue #929 / Epic #928)

> Supersedes two earlier statements for the TOP PAGE ONLY: "Not an
> application workspace — no nested routes are reachable from the top"
> and "Header global navigation is deferred." Epic #928 makes `GET /`
> a station-directory-style entrance: the guide section
> (`src/home/guide/`) publishes the site's destinations as "facilities"
> with one level of subordinate destinations, plus a small set of
> explicitly chosen external bases. The guide data is a typed,
> hand-edited ledger (`ledger.ts`) validated against the generated
> route tree — it is NOT a URL-tree projection and NOT a CMS.
> Time-boxed promotions emphasise at most one entry inside their
> window and never remove permanent entries. The guide's visual
> language and its component live in `src/home/guide/` (Issue #930);
> this amendment records only the direction change. Other pages keep
> their existing navigation; nothing here propagates.

## Information-priority & ad-coexistence amendment (Issues #928 / #931 / #935)

> Records the composed top-page order and the standing decision that
> the advertising surface stays an independent interruption. Owned by
> Epic #928; #931 and #935 verify the composition against it.

### Reading order

The shipped order is the contract, top to bottom:

1. **Site guide** (`src/home/guide/`) — what exists and how to reach
   it. First read, first operable.
2. **Current projects** (`src/home/now/`) — what is being worked
   on now, from the committed roster + git facts.
3. **Capabilities** — the longer-term surface map.
4. **Advertising interruptions** — the #925 surface, placed between
   and beside the editorial blocks (leaderboard link card, carousel,
   video, playable, display rects, and the sponsored aside rail).
5. **Site status & participation** — one `サイトの状態` section whose
   `h3` subsections carry the meaningful states: platform health
   (`StatusTiles`), GitHub activity (`GitHubActivityCard`, committed
   snapshot), reactions (`ReactionsWidget`), access counter
   (`CounterTile`), and Discord presence (`PresenceCard`, D1 snapshot
   fed by the operator-side Gateway script — Issue #320).
6. **Contact / footer** — participation paths and identity.

### Advertising stays independent (#931)

- Ad units keep their own disclosure labels (`広告` / `スポンサー広告`
  / `PR` / `プレイアブル広告`) and `Sponsored` rail landmark; they are
  never re-styled into guide or status cards and never borrow the
  site's meaning-accent system.
- Placement count, position and screen share may be re-balanced for
  readability, but the interruption relationship — real ad formats
  breaking into the editorial flow — is the design, not a defect to
  remove.
- Ads promote only real published content (portfolio-backed projects
  or the Tool roster); no inflated numbers, unimplemented features or
  unreachable destinations.

### Status composition by meaning (#935)

- Each `h3` subsection answers a different visitor question:
  *is the site up*, *what is being worked on* (GitHub activity),
  *how do I react*, *how many visits*, *is the operator around*
  (Discord presence).
- Optional data sources degrade honestly: a missing or stale
  snapshot renders the card's unavailable state; it never blocks the
  guide, projects, reactions or counter, and never fabricates
  "online".
- No causal claims between unrelated sources (e.g. Discord activity
  and a specific commit are not linked).

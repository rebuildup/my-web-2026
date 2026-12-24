# Page coordinates

How a public page decides its horizontal position — its content width,
its left and right key lines, and the page gutter. Issue #1657.

## The one expression

Every width decision on a public page resolves to

```css
max-width: min(<measure>, calc(100% - var(--gutter) * 2));
```

- `<measure>` is `sizes.measure` (800px) for reading surfaces and
  `sizes.page` (1024px) for list / index canvases.
- `--gutter` is the page gutter ramp, declared once on `:root`
  (`panda.config.ts#globalCss`): 16px, then 24px from `md` (768px),
  then 32px from `lg` (1024px).

The published values are the fluid tokens `sizes.measure-fluid` and
`sizes.page-fluid` (`src/editorial/type/tokens.ts`). A page never
carries its own width.

Resolved, at the three widths the release verification measures:

| Viewport | reading measure | page canvas | gutter |
| --- | --- | --- | --- |
| 1280 | 800px, x = 240 … 1040 | 1024px, x = 128 … 1152 | 32px |
| 1440 | 800px, x = 320 … 1120 | 1024px, x = 208 … 1232 | 32px |
| 390 | 358px, x = 16 … 374 | 358px, x = 16 … 374 | 16px |

Home (`src/routes/index.tsx`) is the authority: its `<main>` is a
three-column grid whose centre track is exactly this measure, so a page
that resolves the expression above lands on Home's key line by
construction.

## The two roles

- **Reading measure** (`sizes.measure`): body copy, notices, editorial
  sections, the header bar, the breadcrumb chain, and the page's closing
  band. This is a reader's line length, not a layout width.
- **Page canvas** (`sizes.page`): surfaces whose primary content is a
  list, a tile grid or a media gallery (`/portfolio`, `/tools`,
  `/links`, admin). Wider on purpose; still inside the gutter ramp, so
  the edges never touch the viewport.

A page may mix them vertically: a tile grid on the canvas under a title
on the measure is a valid composition. What a page may NOT do is invent
a third key line, or narrow its reading column below the measure by
wrapping it in a second container.

## Where it is implemented

| Piece | File | Owns |
| --- | --- | --- |
| fluid measures + root gutter | `src/editorial/type/tokens.ts`, `panda.config.ts` | the values |
| width wrapper | `src/editorial/primitives/layout/Container.tsx` | the three semantic variants |
| page frame | `PAGE_MEASURE_GRID` in `src/editorial/primitives/layout/Flow.tsx` | Home's grid, reused by `/portfolio` and `/now` |
| section | `src/editorial/primitives/blocks/scaffold/PageSection.tsx` | one `Container` per section (`default` unless the page opts into `wide`) |
| page end | `src/editorial/primitives/blocks/scaffold/PageClosing.tsx` | the reaction widget + retention pointer band |
| chrome | `src/editorial/menu/PublicNav.tsx`, `Breadcrumbs.styles.ts` | the same measure for the header and the crumb chain |

## Nesting — the rule that fixes the drift

A `Container` measures against its containing block, so two nested
`Container`s still compound: the inner one caps at 100% of the outer
one's content box and loses another gutter. Therefore:

1. a `PageSection` or `PageHero` already renders one — put content
   directly inside it, never inside a second `Container`;
2. a page end is `PageClosing` (or `PageClosing measuredByParent` when
   the page frame already measured the column), not a hand-rolled
   wrapper;
3. a full-bleed band that needs the reading measure re-applies
   `Container` once, and nothing inside it re-applies it again.

## Two traps that are invisible without a browser

1. **A style value must be statically readable.** Panda reads style
   values from source. `maxWidth: MEASURE_WIDTH` (an imported
   TypeScript constant) put the class name into the DOM and emitted no
   rule, so the element kept `max-width: none`. Variants write the token
   name (`'{sizes.measure-fluid}'`) instead.
2. **`var()` inside a custom property resolves where the property is
   declared.** With `--gutter` declared only on the consuming element,
   `--sizes-measure-fluid` became invalid at computed-value time (an
   empty string) and every capped container silently collapsed to
   `max-width: none`. The gutter therefore lives on `:root`.

Both are pinned by `src/editorial/primitives/layout/Container.test.tsx`
(shape) and re-measured in a browser by `pnpm run layout:check <preview-url>`
(`scripts/layout/audit-check.mjs`), whose gate asserts that every section
title sits on one of the documented key lines rather than on a hard-coded
pixel. It reads the 15 public content routes at 1280 / 1440 / 390 / 375 —
the widths the owner reviews — and exits non-zero on the first failure.

## What this is not

- Not a page redesign. Each page still decides its own information
  architecture, density and composition; the coordinate only fixes where
  the content starts and how wide it may become.
- Not "everything is 800px". Index and gallery surfaces use the wider
  canvas, and `fullBleed` bands stay uncapped.
- Not a per-page override. An exception is a new variant or token with
  an independent reason, never a local `max-width` literal.

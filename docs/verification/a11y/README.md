# Verification — accessibility

> **証跡 media の扱い**: Issue #1622（unit C）で `docs/verification/**` の committed 画像を撤去した。
> 本文が `*.webp` / `*.png` の path を指す箇所は当時の判断の記録であり、ファイルは存在しない。
> 判定は各 gate の終了コードと unit test が担保する。

| Artefact | Issue | What it proves |
| --- | --- | --- |
| `axe-storybook-pass-fail.webp` | #392 | the Storybook story audit of the rendered DOM — one row per audited story (verdict, known / new violation counts, rule id with its WCAG tags, element count), with the pass half (a story as shipped) and the fail half (the same story with one injected `<img>` that axe-core reports as `image-alt`) photographed side by side, so the audit is shown to be neither blind nor permissive. `axe-storybook.md` is the write-up |
| `axe-route-report.webp` | #393 | the public-route axe-core audit of the rendered DOM — one row per audited route (verdict, known / new violation counts, rule id with its WCAG tags, element count) with one real violating element captured on the page, so a tolerated violation is visible and not only tabulated. `axe-route-report.md` is the write-up |
| `mixed-language-content.webp` | #409 | the shipped language-of-parts gallery in four states (mixed-language body / document-language-only body / refused parts / the same body at 320 px), with the WCAG 2.2 mapping table that separates the machine-checked rows from the human ones. `mixed-language-content.md` is the write-up |
| `table-code-mobile.webp` | #407 | the shipped `DataTable` / `CodeBlock` fixture in its four states at 375 px, with caption / per-cell `scope` / confined scroll / keyboard scrolling measured in Chromium. `table-code.md` is the write-up |
| `contrast.webp` | #399 | the shipped token pair matrix in both appearances (light / dark), every swatch rendered in its own foreground / background with the measured ratio printed beside it. `contrast.md` is the write-up |
| `form-error-story.webp` | #404 | the shipped form gallery in five states, with the failure panel's Chromium accessibility snapshot. `form-error-story.md` is the write-up |
| `icon-button-names.webp` | #396 | the repository's own icon-button fixtures side by side — one named, one not — with the accessible name Chromium resolves for each and the accessibility tree it reports. `icon-button-names.md` is the write-up |
| `category-appearance.webp`, `category-monochrome*.webp`, `status-*.webp` | earlier issues | monochrome / appearance proofs kept alongside the a11y artefacts |
| `motion-parity.webp` | #1534 | the shipped counter fixture rendered twice in one Chromium — `no-preference` and `reduce` — with the browser-reported `animation-name` (`counterDraw` in BOTH contexts), the emulated preference read back via `matchMedia`, the accessible label, the machine gate's verdict and the WCAG mapping printed above the two panels |
| `image-alt.webp` | #397 | the image alt / decorative-image contract on one screen: the two states a shipped surface may be in (a meaningful image with an alt, a decorative image with an empty alt plus a decorative mark) and the three states the gate rejects (no alt, an empty alt with no decorative mark, a blank alt), with every image's `alt` attribute and decorative mark read from the live DOM. `image-alt.md` is the write-up |
| `focus-visible.webp` | #395 | the focus contract on one screen: the SAME page in two states — without the focus compensation (the focused element is entirely behind the fixed overlay) and with the compensation `src/styles.css` ships (the element is clear of it). The focus ring is the one `src/editorial/menu/PublicNav.tsx` declares, it is painted by the `:focus-visible` state (the pointer control paints no ring), and the covering element is read from `document.elementFromPoint()`. `focus-visible.md` is the write-up |
| `heading-landmarks.webp` | #398 | the heading outline / landmark contract on one screen: a conforming page (one `main`, one `h1`, contiguous levels) next to a violating one (two `h1`, a skipped level, no `main`), with the per-page verdict of the source gate and the declared rule exemptions printed beside it. `heading-landmarks.md` is the write-up |
| `reflow.webp` | #400 | the text-reflow contract in two measurements, both at the 320 CSS px budget (SC 1.4.10 Reflow) and at 200% text (SC 1.4.4 Resize Text): the six fixture specimens (the pass fixtures must fit, the fail fixtures must overflow, read as `scrollWidth > clientWidth` from the live DOM) and the shipped routes `/` and `/portfolio/my-web-2026` opened in the same Chromium at 320 CSS px (the document must not scroll horizontally). The header prints the gate verdict, the number of scanned shipped source files, the per-route document width and the measurement conditions (Chromium version, `deviceScaleFactor` 1, the 320 CSS px viewport). `reflow.md` is the write-up |
| `keyboard-navigation.webp` | #394 | the keyboard-only navigation contract on one screen: the home page with the focus ring on the skip link (the first Tab stop), the recorded Tab order, and the measured focus hand-backs (the mobile menu on `Escape`, the picker dialog's focus trap and its `Escape` hand-back) printed beside it. `keyboard-navigation.md` is the write-up |
| `dialog-focus.webp` | #406 | the modal focus contract on one screen: the shipped picker `<dialog>` open in one Chromium (1280×900, deviceScaleFactor 2) with its `:modal` state, its focus trap, the inert background, the `Escape` close and the focus return to the trigger measured live, plus the negative control (a non-modal open) caught by the same verdict. `dialog-focus.md` is the write-up |
| `video-caption-track.webp` | #408 | the `<video>` contract on one screen: a work whose caption SOURCE the gate verified (the author's `data-caption-status` is a declaration, not a verification), a work with no caption track, a work with no controls, a work whose caption source 404s (the declaration does not become a verification: the source is reported as `video-caption-source-unverified`), and a work that declares no audio-description disposition (SC 1.2.3 A / 1.2.5 AA, fail closed), with each card's verdict computed by the gate's own `evaluateVideo` and the working / failing caption tracks read from the browser. `video-caption.md` is the write-up |
| `live-region-state.webp` | #405 | the shipped live-region contract driven through idle / pending / success / settled / failure / empty / 320 px in one Chromium: the status region's `role`, `aria-live`, `aria-atomic` and `aria-busy` read at every step, with the mutation count proving one announcement per result and no re-announce. `live-region.md` is the write-up |
| `tap-target-overlay.webp` | #401 | the tap / click target size contract on one screen: the repository's own target-size fixtures (five conforming specimens, five violating ones) and the three shipped surfaces the Issue names (the reaction picker, the nav, the facet filter), each target carrying the 24 × 24 CSS px minimum drawn over its hit box (green = meets it, red = misses it), with the measured size of every target printed beside it. `target-size.md` is the write-up |
| `screenreader-steps.webp` | #402 | the screen-reader procedure ledger as a record sheet: every step a person has to perform with an assistive technology (the operation, the surface and its state, the assistive technology, the environment, the expected announcement), with the columns a person fills — the observed announcement, the performer, the date — printed as empty cells, because no review has been performed yet. The header states the gate's verdict and that the picture is the design of the record, not a reading. `screenreader-steps.md` is the write-up |
| `wcag-review-matrix.webp` | #410 | the manual-review record for the WCAG 2.2 A/AA criteria a machine cannot decide, with the shipped form-state gallery on one screen, the failure panel's Chromium accessibility snapshot, and the gate's own report (machine-checked rows / outstanding rows / excluded criteria / scope decisions) printed above them. `wcag-review-matrix.md` is the write-up |

## Tap and click target size (Issue #401)

`tap-target-overlay.webp` is the committed screenshot of
`docs/verification/a11y/tap-target-overlay.png` with the `.webp`
extension (the repository's rule is that a verification artefact is
WebP; Issue #401 names a `.png` path — see "WebP, not PNG" below).

The criterion is WCAG 2.2 **SC 2.5.8 Target Size (Minimum), level AA**:
a pointer target is at least 24 × 24 CSS px, unless it falls under one
of the four exceptions the criterion names. The Issue is decided in two
halves, because the two halves can only say half of it:

| half | entry point | decides |
| --- | --- | --- |
| static | `pnpm run a11y:target-size:check` | the size a target **declares**, the validity of a declared exception, and whether a drag gesture has a click (or keyboard) alternative |
| measured | `pnpm run capture:a11y-target-size` | the **rendered** box in Chromium, and the exceptions the source cannot settle (the inline and the spacing exception) |

The scope is the three surfaces Issue #401 names — the reaction picker,
the nav, the facet filter. Everything else under `src/**` is excluded
**with its reason printed**, never silently skipped. The exceptions are
never ignored in silence either: `inline` and `spacing` are decided by
measurement, `user-agent control` and `essential` have to be declared
with a reason (`SHIPPED_EXCEPTIONS`, empty today and printed as such).


## WCAG AA manual review matrix (Issue #410)

`wcag-review-matrix.webp` is the committed screenshot of
`docs/verification/a11y/wcag-review-matrix.png` with the `.webp`
extension (Issue #410 names a `.png` path; see "WebP, not PNG" below).

The artefact of this issue is a **record**, not a verdict:

| Layer | What it is | Where it lives |
| --- | --- | --- |
| the table | the machine-readable matrix: every WCAG 2.2 A/AA criterion is covered by an item or excluded with a reason, and every item says whether a machine or a person decides it | `quality/wcag-review-matrix.json` |
| the criterion universe | the WCAG 2.2 Level A/AA criteria (55 of them, transcribed from the specification on 2026-10-23) with their level and name; the table's vocabulary and the scope decisions both read it, so the two can never disagree | `scripts/check-a11y-wcag/review-matrix.mjs` (`WCAG_22_A_AA_UNIVERSE`) |
| the scope decisions | the 25 A/AA criteria the table does not carry, each with a reason; the gate holds the list and the write-up mirrors it, so a drift is red | `scripts/check-a11y-wcag/review-matrix.mjs` (`SCOPE_DECISIONS`) and `docs/verification/a11y/wcag-review-matrix.md` |
| the gate | a pure Node / offline check that the record is intact | `scripts/check-a11y-wcag/review-matrix.mjs` (`pnpm run a11y:wcag-review-matrix:check`) |
| the capture | the shipped state gallery rendered in Chromium, plus that gate's report | `pnpm run capture:a11y-wcag-review-matrix` |

The review states are physically distinct, and the gate refuses to let
them blur into each other: `auto-pass` (a machine gate decided it — no
reviewer, date, environment or result may be attached), `human-verified`,
`human-failed` and `not-reviewed` (an assignee, no evidence). A
document may not turn a machine pass into a site-level conformance
claim; the gate scans the documents for completion wording — in Japanese
and in English, by pattern rather than by a fixed phrase list — and
reports `compliance-claim-unbacked` unless **every** manual item is
`human-verified` and the line names the record exactly
(`quality/wcag-review-matrix.json` or
`docs/verification/a11y/wcag-review-matrix.md`, which has to exist).

The gate also checks the criterion universe: the table's vocabulary and
the scope decisions must together decide all 55 A/AA criteria, so no
criterion can be dropped silently
(`criterion-universe-mismatch`). `4.1.1 Parsing` is recorded as
obsolete in WCAG 2.2 instead of being listed.

A green gate means the **table** is intact. It does not mean the site
conforms to WCAG 2.2 AA. The write-up
(`wcag-review-matrix.md`) carries the criterion-by-criterion split, the
list of A/AA criteria the table does not carry, the required fields, the
rules, and the procedure for releasing a false positive.

## Motion parity (Issue #1534)

`motion-parity.webp` is the committed screenshot of
`docs/verification/a11y/motion-parity.png` with the `.webp` extension.

Issue #1534 reversed the Issue #403 policy: every animation on the
site plays unconditionally, including under
`prefers-reduced-motion: reduce`. There is no opt-out left to verify —
the contract is now that the preference changes NOTHING, and this
artefact is the proof.

## What the image shows

Two panels of the SAME fixture
(`src/home/access/motion-parity.stories.tsx` → the `Fixture` story),
captured from the same Chromium with only the emulated OS preference
different:

| | left panel | right panel |
| --- | --- | --- |
| context | `reducedMotion: 'no-preference'` | `reducedMotion: 'reduce'` |
| `matchMedia('(prefers-reduced-motion: reduce)')` | `false` | `true` |
| `getComputedStyle(path).animationName` | `counterDraw` | `counterDraw` |
| digit slots animating | 7 / 7 | 7 / 7 |
| `aria-label` on the digit strip | `1,234 page views` | `1,234 page views` |

The `matchMedia` row is what makes the comparison honest: the capture
reads the preference inside the page itself, so a context whose
emulation never arrived cannot pass as "parity". The completion
condition of the Issue is the animation rows: turning the preference
on must not remove movement OR anything else. The capture script fails
(exit 1, no artefact written) if any pair disagrees, so the image
cannot be "regenerated until it looks right".

The states reproduced in each panel:

| Row | State | What it shows |
| --- | --- | --- |
| 01 | normal — 1,234 views, delta, period, last hit | path construction and ink sweeps play identically in both contexts; the value and every label are identical |
| 02 | empty — count 0, no first hit, no last hit | seven zero slots, `aria-label="0 page views"`, and the absent labels stay absent rather than animated into existence |
| 03 | failure — consumer API key not configured | the `—` placeholder and the reason it is unavailable; this state is text, so there is nothing to animate in either context |
| 04 | compact — the same tile in a 320 px column | the narrow layout keeps the full value; motion is not what makes it fit |

## Machine-checked vs. human evaluation

The distinction is the point of this document: a green gate is not a
conformance claim, and a screenshot is not an accessibility audit.

| SC (WCAG 2.2) | Level | Claim | How it is checked |
| --- | --- | --- | --- |
| 2.3.3 Animation from Interactions | AAA | the owner's policy is that motion plays for every visitor; the preference is not consulted | **machine**: `scripts/check-reduced/motion.mjs` refuses every opt-out form (`usePrefersReducedMotion`, `prefers-reduced-motion` media queries, `_motionSafe` / `_motionReduce` Panda conditions, `data-motion` hooks, the deleted `src/editorial/reduced-motion.ts` contract, the stylesheet floor); the capture reads `animation-name: counterDraw` in BOTH contexts, per state |
| 4.1.2 Name, Role, Value | A | the counter value is carried by an accessible name, not by the animation | **machine**: `src/home/access/tiles.test.tsx` asserts the label; the capture reads it from both contexts, per state |
| 1.4.13 Content on Hover or Focus | AA | the state a visitor triggers is conveyed by something other than movement | **human** for focus order, visible ring and contrast — not checked here |
| 2.2.2 Pause, Stop, Hide | A | nothing that moves starts by itself and runs longer than five seconds | **machine**: `scripts/check-reduced/motion.mjs` `no-autoplay-motion-media` refuses an autoplaying `<video>` / `<audio>`; looping decoration (the counter live dot, the mascot) is recorded in the WCAG review matrix as an owner decision |

Still human, and NOT claimed by this artefact:

- a screen-reader pass (VoiceOver / NVDA) reading the digit strip and
  the reactions chips end to end;
- reading comfort (contrast of the SVG contours against the canvas in
  both colour schemes);
- focus order and focus visibility across the home page.

## How to reproduce it

```sh
# 1. the machine gate (also part of pnpm run validate:fast)
pnpm run a11y:reduced-motion:check

# 2. build the harness, render both contexts, assert, write the WebP
pnpm run capture:a11y-reduced-motion
```

The capture writes `.tmp/a11y-reduced-motion/report.json` (observations,
gate verdict, WCAG mapping, viewport, encode settings). The harness is
generated into `.tmp/a11y-reduced-motion/harness`, built with Vite using
the repository's own `postcss.config.mjs`, and served over a loopback
port for the duration of the run.

### WebP, not PNG

Chromium only writes PNG and the Issue's verification convention is a
`.webp` artefact. The capture is taken into `.tmp/`, encoded with the
existing `sharp` devDependency at width <= 1600 / quality 80 with a
300 kB budget, and the committed file is the `.webp` sibling. The
script **refuses** any non-`.webp` output path and deletes the
intermediate PNGs. Chromium screenshots are not byte-reproducible
across processes, so the report records conditions instead of claiming
a deterministic artefact.

## The gate, and why it exists

`scripts/check-reduced/motion.mjs` is wired into `validate:fast` (and
registered in `quality/profile.yaml#gates.fast.components`). Its job
inverted with the policy: instead of requiring every motion surface to
carry an opt-out, it refuses the opt-out itself. The forbidden forms,
matched per top-level declaration in `src/**`:

- `usePrefersReducedMotion`, `prefersReducedMotion`,
  `resolveReducedMotion`, `REDUCED_MOTION_*` names, `matchMedia(` on a
  `prefers-reduced-motion` query, and the `reducedMotion` identifier —
  the whole preference-reading vocabulary;
- `prefers-reduced-motion` anywhere, including `@media` blocks in
  `src/styles.css`;
- the Panda `_motionSafe` / `_motionReduce` conditions;
- `data-motion` / `data-motion-state` attributes (the #403 hooks;
  `data-motion-part`, which names a decorative layer rather than a
  motion state, is deliberately not matched);
- the deleted contract module `src/editorial/reduced-motion.ts`
  reappearing;
- autoplaying `<video>` / `<audio>` (WCAG 2.2 SC 2.2.2, unchanged from
  #403).

A detector that finds nothing is indistinguishable from a broken one,
so the gate also prints the motion inventory — every declaration that
emits an animation — and the shipped-tree test asserts the inventory
still sees the hero, counter and mascot surfaces.

## Implementation traps from the previous WebP counter

The following two traps were recorded against the pre-#1501
`counter-roll` / WebP implementation. The SVG `counter-draw` surface
restores the baseline animation contract, so the stagger trap below is
closed by computing each slot's timeline in `--digit-motion`.

Recorded because both fail *silently* — the page renders, the class is
present, and nothing animates.

1. **Panda extracts utility classes from the literal object inside the
   `css()` call.** Moving the animation declarations into an exported
   helper (`counterRollStyle(index, reduced)`) left the component
   emitting class names that no stylesheet rule matched:
   `getComputedStyle(img).animationName` was `none` in BOTH contexts.
   The declarations therefore stay literal inside `css({ … })`, and the
   unit test recomputes the expected classes with `css()` instead of
   importing a helper.
2. **The previous per-digit delay utility was statically extracted.**
   Its runtime template literal produced only the `index = 0` rule, so
   all WebP digits animated with `animation-delay: 0s`. The restored SVG
   implementation builds the per-slot timing string in `--digit-motion`
   and the capture reads computed animation from the actual paths.

## Out of scope for this issue

- Whether unconditional motion is the right accessibility policy is the
  owner's decision recorded in Issue #1534; this document verifies the
  implementation matches it, it does not re-litigate it.
- The repository has **no video asset at all** (no `<video>`, no
  autoplaying iframe), which is why the media half of the gate reduces
  to the `no-autoplay-motion-media` rule keeping that true.
- Looping decoration (the counter live dot, the mascot idle loops) has
  no pause control; whether SC 2.2.2 applies to it is an open owner
  question in `wcag-review-matrix.md`, not resolved here.

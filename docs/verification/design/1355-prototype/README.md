# Issue #1355 — wave-4 art-direction prototype: MOTION evidence

Home page (`/`) prototype for the wave-4 direction
(`docs/visual/art-direction-2026.md`, Epic #1266), captured against
the `home/HomePage` **AllReachable** Storybook story — the same
component tree and the same Panda stylesheet the route renders,
including the `prefers-reduced-motion` opt-out block in
`src/styles.css`.

- Capture surfaces: the `home/HomePage` **AllReachable** Storybook
  story for the component-level motion layers, and the real dev
  route `/` (`pnpm dev:read-only-guard`, port 3060) for route
  transitions — the same component tree and the same Panda stylesheet
  the route renders, including the `prefers-reduced-motion` opt-out
  block in `src/styles.css`.
- Story: `iframe.html?id=home-homepage--all-reachable&viewMode=story`
  (port 6006). The story's `AllReachable` args were extended for this
  issue with `heroWorks` + `selectedWorksBand` fixtures pointing at
  committed `/tool-previews/*` captures.
- Capture surface note: the Vite dev server wedged repeatedly under
  extreme machine load (load avg >80; `vite ready` after ~12 min,
  SSR requests timing out for tens of minutes — runbook
  `docs/runbook/dev-server-troubleshooting.md` §3.2/§3.3). It
  eventually answered `GET /` (194 s cold SSR) once the transform
  cache warmed, which is what `e-`/`f-` recorded. The dev server's
  local D1 is empty (runbook §3.1), so the real route renders the
  hero band's designed FALLBACK plates (`/tool-previews/*` → `/tools`)
  and no Selected Works section — the Storybook story supplies the
  populated variant.
- Viewport 1440×900, Playwright `recordVideo` (.webm, VP8), ffmpeg
  for the GIF previews (`fps=10, scale=800`).

## Artifacts

| file | content |
| --- | --- |
| `a-load-hero.webm` (14.4 s) | initial load → hero entrance: staggered `Reveal` rise on the copy cluster, section index and the media band (`data-motion-state` pending → animated) |
| `b-scroll.webm` (35.3 s) | smooth scroll through the page: one-time IntersectionObserver reveals fire per section (works field band, Now, explore, status, sponsored, contact) |
| `c-hover.webm` (73.1 s) | hover pass over the hero media band — lead plate `scale(1.015)`, overlap plates `translateY(-2px)`, CTA/nav hover states |
| `e-route-transitions.webm` (133 s) | real route `/`: `/about` → `/` (hero entrance on the live document) → `/about` → back — client-side transition footage |
| `f-route-hero-load.webm` (9.6 s) | real route `/` fresh load — SSR document + hydration + hero entrance |
| `hero-entrance-preview.gif` | inline preview of the hero entrance (tail of `a-load-hero.webm`) |
| `scroll-reveal-preview.gif` | inline preview of scroll reveals (middle of `b-scroll.webm`) |
| `still-top-reduced.png` / `still-mid-reduced.png` / `still-bottom-reduced.png` | `prefers-reduced-motion: reduce` resting state — identical document, no animation classes (`data-motion-state="reduced"`) |

## What the prototype demonstrates (canon §7 three layers)

- **Ambient / ground**: mono page ground + one `accent.field.design`
  bleed disc exiting the viewport's top-right corner (§4.3 deco
  grammar — one bleed shape per viewport, `aria-hidden`,
  `pointer-events: none`).
- **Reveal**: new `src/editorial/reveal/Reveal.tsx` — IntersectionObserver
  (threshold 0.12, `rootMargin -4%`), one-time, transform-only
  `revealRise` (translateY 18 px → 0, 720 ms
  `cubic-bezier(0.22,1,0.36,1)`), 40–80 ms stagger via `delay`.
  Scroll-direction-aligned, no opacity, no layout properties.
  Reduced motion never applies the class (render-time
  `usePrefersReducedMotion()` + `data-motion="scroll-reveal"`
  stylesheet opt-out in `src/styles.css`).
- **Reaction**: plate hover lifts (`translateY(-2px)` / lead
  `scale(1.015)`), all inside the 200 ms state-change grammar.
- **Media-band hero** (`data-hero="media-band"`, contract updated in
  `quality/composition-contract.json`): viewport-wide `Breakout`
  band, lead cover full-bleed, two overlapping framed plates, Melty
  `look-right.webp` decorative cameo (canon §3.2 layer 2).
- **Field band**: the Selected Works section now sits on
  `tone="field.design"` — the page's first `field.*` colour surface
  (canon §4.2).

## Defects found and fixed during capture

1. **`clip-path` in `revealRise` clipped `Breakout` escapes.** The
   wipe keyframe ended at `clip-path: inset(0)`, which clips painting
   *and hit-testing* to the animated element's own border box — the
   Reveal wrapper is only ~960 px wide, so the viewport-wide band lost
   its outer ~240 px on each side (found via Playwright
   `elementFromPoint` probing: plate centres returned the `<section>`
   instead of the plate). `revealRise` is now transform-only; the
   primitive's doc comment records the constraint for future
   clip-path motion work.
2. **Plate hit-target overlap.** Both overlap plates were anchored to
   the same bottom-right corner, so the top plate's centre was covered
   by the plate below it. They are now staggered along the lower edge
   (`right: 6/60`, `bottom: 14/2` at `lg`) — visual overlap kept,
   centres verified clear.

## Canon §9 open questions — decisions taken for the prototype

- **Melty cameo**: used once, decorative, `aria-hidden`,
  `pointer-events: none`, at the band's lower edge (layer-2 motif).
- **Cover rights**: hero band uses the selection's resolved covers via
  `heroWorks`; the story fixtures and the no-data fallback use
  committed `/tool-previews/*` captures (site's own imagery). No
  unrecorded-rights media was added.
- **View transitions**: not used (would need ADR/manifest promotion
  per the #1354 audit).
- **Dependencies**: none added — IntersectionObserver + CSS classes
  only, per the audit's zero-dep recommendation.

## Reproduce

```bash
pnpm storybook -- --port 6006 --ci
# story: http://127.0.0.1:6006/iframe.html?id=home-homepage--all-reachable&viewMode=story

pnpm dev:read-only-guard -- --port 3060 --strictPort   # real route /
# capture scripts (scratch, not committed):
#   .tmp/capture-1355-storybook.mjs
#   .tmp/capture-1355-route.mjs
```

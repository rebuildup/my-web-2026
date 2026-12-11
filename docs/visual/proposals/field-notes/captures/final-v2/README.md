# Final-state capture sheets (2026-12-04, head db71557b+)

Owner-viewable contact sheets built from the full §6 capture matrix at
the final proposal head: 15 public editorial routes × desktop 1440×900 /
mobile 390×844 × light/dark × firstview+full-page
(`.tmp/capture-v2-one.mjs k all`, Playwright Chromium against
`vite preview` of the production build; manifests in
`img/proposals/field-notes/manifests/capture.json` and
`reduced-motion-manifest.json`).

- `k-<viewport>-<scheme>-full-gNN.jpg` — full-page sheets, 3 routes per
  sheet, routes labelled in the header strip. 20 sheets = 4 states ×
  5 groups covering all 15 routes. `*-firstview-gNN.jpg` adds 12
  first-view sheets per proposal (4 states × 3 groups of 6 routes).
- JPEG q84 for repository size; the underlying PNGs are reproducible via
  the capture script and manifest.
- Reduced-motion first-view captures: `captures-v2-rm` set, manifest
  committed; sheets not separately built (RM differs only in motion,
  layout identical — see `reduced-motion-manifest.json`).

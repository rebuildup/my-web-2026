# tests/browser/

Playwright specs that read the built Worker in a real browser. They are the
only place a gate can observe what a visitor actually receives: layout,
focus order, computed colour, network behaviour and every "the page still
works" claim that no static check can stand in for.

- `pnpm run e2e` runs this suite through `playwright.config.ts`
  (`testDir: './tests/browser'`).
- `tests/browser/global-setup.ts` seeds the local D1 fixture before a run, so
  a spec may read rows but must not prepare them itself.
- `tests/browser/viewport/`, `tests/browser/compat/` and the other
  subdirectories carry their own Playwright configs
  (`playwright.viewport.config.ts`, `playwright.compat.config.ts`,
  `playwright.storybook.config.ts`).
- Selecting or asserting on a DOM node is a contract: prefer the `data-*` hook
  the surface publishes over a class or element shape, so a visual refresh does
  not silently turn a spec into a no-op.

This directory was `browser/` at the repository root until Issue #1623 moved
it under `tests/`, so that the test trees the repository runs live under one
root.

`quality/release/gate.json` cites this file as the documentation for the
`playwright-e2e` gate; that is why it exists.

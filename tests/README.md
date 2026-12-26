# Tests

This is the one test root (Issue #1623). Issue #1621 folded the former
second root, `test/`, into it, and each fixture now lives beside the
obligation that reads it rather than in a shared tree.

Two Vitest projects (see `vitest.config.ts`):

- `unit` — Node environment, fast feedback. Lives next to the code
  it covers (`src/**\/*.{test,spec}.{ts,tsx}`).
- `integration` — workerd environment via
  `@cloudflare/vitest-plugin`, exercised through the `SELF` helper.
  Lives in `tests/contract/**`.

Also here:

- `tests/browser/**` — the Playwright suite (`playwright.config.ts`).
- `tests/setup/**`, `tests/support/**` — shared harness (Better Auth
  schema, warm-up, R2/D1 helpers).
- `tests/fixtures/**` — fixtures that belong to a test in this tree.

A fixture read by a `scripts/**` check lives next to that check
(`scripts/check-text/fixtures/**`, `scripts/validate/miro/**`), because
the check is the only reader.

Run them:

```bash
pnpm test                  # both projects
pnpm test --project unit
pnpm test --project integration
```

Both run inside `pnpm run validate:fast` and `pnpm run validate:integration`.

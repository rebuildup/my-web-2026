# Round 21 — /contact intent-first redesign

Spec line (§4): 「Contact | 連絡手段と用途の理解・選択が最優先」。With exactly
one verified channel live (`github-rebuildup-my-web-2026`, technical), the
per-channel verification admin outweighed the single contact route.

## Change (×3)

- Hero now states the live route count up front ("経路は現在1本 — GitHub
  リポジトリの Issue / Discussion") and adds an intent→route guide:
  technical discussion/corrections → repo Issue/Discussion,
  commission → /commission intake status, accounts → /links.
  Each proposal voices it differently (A ruled correspondence lines,
  B dashed transect dispatch, C floor-guide rows).
- Per-channel verification stamp compressed from a bilingual sentence to
  one line (`要再検証 — verified Nd ago / re-verification due`), keeping
  the Issue #833 honest-state tokens the contract tests pin.

Heads: A `7882358d` / B `b2eecf65` / C `a9b400f7`.

## Verified

- Intent guide renders ×3; console/pageerror 0; scrollWidth 1440 desktop.
- contact vitest 40/40 ×3 (honest-state tokens preserved);
  `tsc --noEmit` + `biome` clean ×3.

## Files

- `a-contact-fv.webp` / `b-contact-fv.webp` / `c-contact-fv.webp`

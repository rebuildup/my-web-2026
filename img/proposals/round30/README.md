# Round 30 — /tools/[slug] detail: submodule env fix + first VL pass

## Environment fix (not a proposal change)

VL first pass on `/tools/fillgen` scored all three **1/10** — the
tool iframe rendered only the dev error line
`[dev-tools] build-tools.mjs --tool=fillgen failed`. Root cause:
the `external/*` git submodules were never initialised in the
proposal worktrees (empty dirs; `git submodule status` showed `-`).

`git submodule update --init` ×3 worktrees → all 15 tool
submodules at their pinned gitlink SHAs. The Issue #1342 lazy
build middleware then built `fillgen` on first request
(`bun install && vite build` → `dist/client/tools/fillgen/app/`).

Note: the tool artefact bytes are identical across proposals
(shared submodule build); only host-page chrome differs.

## VL re-review (mistral-large-4, first viewport)

| 案 | score | notes |
|---|---|---|
| A | 7 | editor fully usable in-fold; output below fold |
| B | 6 | same; breadcrumb renders as numbered list (shared component) |
| C | 5 | same + tallest default textarea pushes output further down |

Remaining deductions are the contractual consent band
(Issue #1374) and the shared tool artefact's own editor→output
layout — identical bytes on all three proposals, so not a
proposal differentiator. C's "breadcrumb「アクセス解析／未選択」"
flag was DOM-verified as the consent panel's own status eyebrow,
not a breadcrumb bug.

`fillgen` only — other 14 tools lazy-build on demand with the
same mechanism now that submodules are initialised.

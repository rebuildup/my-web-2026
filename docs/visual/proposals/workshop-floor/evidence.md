# Evidence index — Proposal L `workshop-floor`

Issue #1266 v2 / branch `1266-proposal-l` / worktree
`my-web-2026-1266l`. Proposal docs and audit artefacts for the
WORKSHOP FLOOR site skin.

## Documents

- `concept.md` — the proposal concept (tilted workshop bench, camera
  dolly, material grammar per surface).
- `progress.md` — implementation log: tokens, `src/editorial/workshop/*`
  primitives, per-route composition, axe fix round, vision-review fix
  rounds 1–4.
- `materials.md` — AC-03 material provenance table (authored SVG/CSS
  workshop materials, real covers / tool previews / Melty sprites and
  their treatment, workshop tokens, tilted-stage parallax as graphic
  material).

- `materials/` — full-resolution PNG evidence of signature material
  moments, desktop 1440×900 light against the dev server (:3023):
  - `home-bench-firstview--desktop-light.png` — the tilted bench
    diorama: job ticket, pinned prints, Melty, mat offcut, tools.
  - `home-bench-midscroll-parallax--desktop-light.png` — mid-dolly
    camera frame: back dressing vs mid content layer at different
    `--ws-cam` depths.
  - `home-works-rail-closeup--desktop-light.png` — taped polaroid +
    pin-fastened prints on the wood rail.
  - `home-pinned-print-closeup--desktop-light.png` — single
    pin-fastened work print element.
  - `home-job-ticket-closeup--desktop-light.png` — binder-clipped
    paper job ticket (the hero statement).
  - `home-fullpage--desktop-light.png` — whole home bench journey.
  - `portfolio-wall-midscroll--desktop-light.png` — Selected Works
    corkboard scrolled into view (pinned plates + patrolling Melty).
  - `tools-index-firstview--desktop-light.png` — pegboard hero wall +
    corkboard preview polaroids.
  - `about-firstview--desktop-light.png` — corkboard experience pins.


## Routes and compositions

Every public editorial route composes inside the workshop grammar
(`src/editorial/workshop/*` + `textures.ts` inline SVG surfaces):
`/` (tilted bench diorama + camera parallax), `/portfolio` (corkboard
Selected Works + archive), `/portfolio/$slug` (pinned case-study
plates, 7/5 implementation split), `/tools` (pegboard wall + preview
polaroids), `/about` (corkboard pins + ExperienceCard showcase),
`/now` (job-ticket focus board + observation ledger), `/stack`
(pegboard tool wall + `RuntimeRelationMap` diagram + before/after
code compare), `/activity` (bench journal), `/keyboard` (machined
faceplate key caps), `/links` (material-differentiated board groups),
`/contact` (shop-counter protagonist channel), `/commission`
(job-ticket scope/process), `/design-system` (material swatch wall),
`/projects/dotfiles` (archived specimen crate). `/tools/$slug` embed
shells stay chrome-less (Issue #911).
## Automated audits (this directory)

- `audits/axe/early/r01.json` — axe-core 4.14.0 sweep, all 16
  public routes × light/dark on desktop + mobile light. Regenerated
  after the fix rounds: `color-contrast`, `link-name` and
  `label-content-name-mismatch` all at 0 violations. One known
  residual: `tools-color-palette` light reports a single
  `color-contrast` node — the colour-palette tool's own swatch text
  inside the embeddable iframe surface (tool-authored content, not
  proposal chrome).
- `audits/geometry/early/r01.json` — layout geometry sweep
  (overflow-x, clipped elements) per route × viewport. `overflowX`
  is 0 on every route/viewport. Recorded clipped/culprit nodes are
  the intentional camera-stage crops and sr-only/text-overflow
  bookkeeping, plus iframe-internal measurements on the
  `tools-<slug>` embeddable detail pages — content inside the tool
  iframe is the tool's own document (owner decision #911: full-bleed
  iframe, no chrome), so its internal overflow is a **baseline
  exception**, not a proposal defect.

## Interaction audits (main checkout `.tmp/`)

- `.tmp/interaction-v2.json` — hover / focus / consent-state
  interaction captures for proposals j/k/l (section `l`), paired
  with the committed stills under `img/proposals/l-workshop-floor/
  interaction/` (hover lifts, consent accepted/declined, mobile nav
  open, mobile tap landed).
- `.tmp/interaction2-v2.json` — second interaction pass (proposal k
  only; L was covered by the first pass).

## Vision-review rounds

`vision-review/` — independent `codex exec` critiques via
`.tmp/v2/vision-review.sh`, contact sheets archived per round:

- Round 1 (top level): `l-desktop-light-firstviews.md`,
  `l-desktop-dark-firstviews.md`, `l-mobile-light-firstviews.md` +
  `sheets/` — verdict FIX; fixes logged in `progress.md`.
- `round-2/` — re-review after fix round 1: same three sheets, verdict
  FIX; residual defects fixed (portfolio caption split, masthead nav
  parity, rail-label contrast).
- `round-4/` — `l-desktop-{light,dark}-firstviews.md` + mobile sheet;
  the final four desktop defects fixed (stage top clip, MultiSlicer
  date format, about tape overlap, contact muted notes).
- `round-5/` — `l-desktop-{light,dark}-r5.md` + sheets; final
  desktop re-check, **PASS** on both schemes (round-5 README).
- `design-round-1/` — full-page design-quality review (goal §12):
  **FIX on all 5 sheets** — THIN `/about` `/contact` `/links`
  `/portfolio/$slug` `/stack` + portfolio empty-frame defect; fixed
  in `114d493b`.
- design-r1 polish — ADEQUATE mid-sections materialised
  (`fb35053c`: commission work-order JobTickets + pinned software
  packets, dotfiles boundary material split) + mobile tape-overhang
  clip fix `d9d0bf24`; audits refreshed as `*-audit-r2.json`
  (`bca37c46`). Round-2 re-review runs on the post-polish sheets.
- Committed archive note: the on-disk review directories are the
  round-1 files at the top level plus `round-2/`, `round-4/` and
  `round-5/`; the round-3 pass ran in the main checkout
  (`.tmp/v2/reviews-r3`, sheets `.tmp/v2/sheets-r3`) and its fixes
  are logged in `progress.md` ("Vision-review 修正ラウンド 3/4").

## Design-quality final sheets (committed)

The authoritative final-state evidence — the five full-page contact
sheets that the design-quality verification PASSed — is committed
under `vision-review/design-round-verify/sheets/`
(`l-light-g01..g05.png`, desktop 1440 light, all public editorial
routes). Per-round verdict markdown lives in
`vision-review/design-round-N/`.

## Capture directories (main checkout `.tmp/`)

- `.tmp/captures-v2-all/l/` — the full first-view + full-page sweep
  (120 PNGs: 16 routes × viewports × schemes × firstview/full).
- `.tmp/captures-v2-fv/l/` — first-view-only recapture set used for
  the vision re-reviews (18 PNGs).
- Capture scripts used for this evidence: `.tmp/capture-l-materials.mjs`,
  `.tmp/capture-l-materials-2.mjs` (this materials set),
  `.tmp/capture-fv-v2.mjs` (fv sweep), `.tmp/capture-l-r5.mjs`
  (round-5 sheets).


---

## §15 再制作・最終検証記録（2026-12-10）

Goal 正本 §15 に基づき、確定した共通正本（`src/editorial/workshop/canon.ts` / `src/routes/portfolio/lead-works.ts`: `multislicer` → `kosen-fes-2025` → `seishun`）と作品固有素材対応のうえで、Proposal L（WORKSHOP FLOOR）を再制作・検証した。

- **主な再制作箇所**:
  - Home (`src/home/hero.tsx`, `src/home/composer.tsx`, `src/editorial/workshop/stage.tsx`, `melty.tsx`, `site-mark.tsx`): 3 深度パララックス `WorkshopStage` 上に代表 3 作品（クリップ・テープ・画鋲）＋3 領域ピルを 1440×900 ファーストビューへ全収容。`BenchSurface` 水平継ぎ目・6 コマスプライト漏れ・二重 Melty を解消。
  - Portfolio (`src/editorial/workshop/browser.tsx`, `src/routes/portfolio/index.tsx`, `PortfolioList.tsx`): 上部横並び作業票ピル切替（重複年号解消）＋傾斜作業台プレート、二重ヒーロー解消。
  - Detail / Now / About: 全幅 `<h1>`＋62/38 作業台スプレッド＋ミシン目 `JobTicket`（Mobile はチケット最上部配置 `order: { base: -1, lg: 0 }`）＋`slicing-model.svg`＋`Aulymo_v03`、`/now` 灰色 `"NO COVER PUBLISHED"` 箱廃止・1.75fr:1fr カッティングマット・`captionFlush`・行単位 `xs` メタ表示、`/about` テープずれ（`decor.tsx`）および `label-content-name-mismatch` 解消。
- **決定論監査（全 18 ルート）**:
  - `audits/s15/axe.json`: Light / Dark 計 36 件 **WCAG AA 違反 0 件**
  - `audits/s15/geometry.json`: Desktop / Mobile 計 36 件 **横はみ出し 0 件・破損 eager 画像 0 件・生 epoch-ms 0 件**（`/tools/color-palette` のみツール iframe のため `h1Count: 0`）
  - `audits/s15/interaction.json`: 初回同意検出・Portfolio 3/3 同期切替・Detail 遷移・`reduced-motion` 全通過
  - `audits/s15/perf.json`: Home CLS `0.0007` / LCP `440ms`
- **実サイト動画（4 本）**: `img/proposals/workshop-floor/video-s15/`（`l-home-scroll-reverse.mp4`, `l-portfolio-journey.mp4`, `l-mobile-journey.mp4`, `l-home-reduced-motion.mp4`, `l-video-manifest.json`）
- **原寸静止画（28 枚）**: `docs/visual/proposals/workshop-floor/captures/s15-final/`（7 主要面 × Desktop/Mobile × Light/Dark）
- **独立ビジュアルレビュー**: Pass A → 修正 → Pass B（`/now` 折り返し・Mobile Detail 順指摘）→ 修正 → Pass B-3 にて **PASS**（記録は `1266-three-design-goal` ブランチ `docs/visual/s15-comparison/independent-review-pass-{a,b}.md`）。

# #1266 — J SCREENING ROOM 証跡 index

Proposal J `screening-room` (試写室 / cinema screening room) — Issue
#1266 v2. Branch `1266-proposal-j`, worktree
`my-web-2026-1266j`. Dev server used for captures:
`http://127.0.0.1:3021`.

## Documents

| Document | Role |
| --- | --- |
| `concept.md` | Design concept (正本 reference: `docs/visual/proposals-v2-blueprint-2026.md` on the goal branch). |
| `progress.md` | Implementation log — shared kit `src/editorial/screening/`, home composition `src/home/screening/home.tsx`, per-route chrome rollout, axe/geometry fix rounds, vision-review fix rounds 1–3. |
| `materials.md` | AC-03 material provenance — authored SVG assets, real covers/tool previews, Melty sprites, generated film vocabulary, tokens. |
| `evidence.md` | This file — index of all evidence artefacts. |

## Routes implemented

- `/` — new composition `ScreeningHome` (`src/home/screening/home.tsx`):
  `ScreeningMasthead` + masthead nav (PublicNav-equivalent contract),
  "Now showing" hero with `HeroFilmStrip` (real covers as `FilmFrame`s),
  five `SceneBreak` bands, repertoire wall (`FilmFrame` grid),
  CurrentProjects / ExploreSection / status band / sponsored slots /
  EXIT contact band / Footer / PetCompanion. Loader and all
  `data-testid` / section-id / h1 contracts unchanged.
- `/portfolio` — `ScreeningAttractBand` ("Now showing — Program") +
  `AttractReel` ("予告編集 / Trailers": up to six first-page covers as
  scroll-snap `FilmFrame`s with title-scrim overlays).
- `/portfolio/$slug` — `ScreeningAttractBand` ("Now showing",
  slug-derived timecode seed); `PortfolioMediaFigure` gained
  `frameObjectPosition` so the hero plate crops `top`.
- `/tools` — `ScreeningAttractBand` ("Preview room") + `GrainOverlay` +
  `ToolPreviewBand` (tool previews between `FilmPerforation` rails).
  `/tools/<slug>` embed shells intentionally carry no chrome
  (Issue #911 owner decision).
- `/about` — `ScreeningAttractBand` ("Lobby") + `GrainOverlay` +
  `SceneBreak scene={1} label="Programme"`; body chapters carry act
  cues and a 2-column experience showcase (`AboutPage`/`SkillsList`).
- `/now` — `LeaderCountdown` hero mark, `CueTag` focus labels,
  `PerforationRails` on focus grid + `FocusMedia`, `SceneBreak`s
  between named/observed/closing sections.
- `/stack` — "Projection booth" cue hero, `StackAtlas` inside
  `FilmFramePlate`, per-section cue tags, `SPEC nn` mono lines,
  `RequestFlowDiagram` opening the runtime chapter, wide `CodeBlock`
  for sample comparisons.
- `/activity` — "Screening log"/"Showtimes ledger" cues, highlights
  between rails, per-year `TimecodeChip` in the timeline.
- `/keyboard` — poster diagram and live booth console inside
  `FilmFramePlate`s, "Booth poster"/"Booth" cues.
- `/links` — site group as `SiteEntranceList` (numbered display rows),
  external groups as `ExternalAccountIndex` dense rows between rails,
  `MarqueeWord` "Fin" + `LeaderCountdown` close.
- `/contact` — "Box office" cue, `BoxOfficeTicket` panel making the
  single GitHub channel the first-view protagonist, channel list
  between rails.
- `/commission` — "Private screening" attract band + status Panel in
  hero (protagonist), services/process/requirements/contact/software
  sections with cue tags and `PerforationRails`, 3×2 software grid.
- `/design-system` — ten cue tags (one per spec section — the cue
  sheet) + `GrainOverlay`.
- `/projects/dotfiles` — "Print"/"Excerpt"/"Related"/"Boundary"/
  "Provenance" cues, README `Disclosure` inside `FilmFramePlate`.
- `/tools` — preview-room cues, available/planned shelves between
  rails; reactions band aligned to content width.
- `/portfolio/$slug` — `ScreeningAttractBand` + per-body-section cues,
  `SECTION_TONES`, evidence screen (first non-cover media) + 2-col
  16/9 crops, "End notes"/"Next screening".
- Shared kit: `src/editorial/screening/{film,chrome,projectorist,programme,index}.ts(x)`
  — `FilmPerforation`, `FilmFrame`, `TimecodeChip`/`screeningTimecode`,
  `SceneBreak`, `GrainOverlay`, `ScreeningMasthead`,
  `ScreeningPageHeader`, `ScreeningAttractBand`, `ScreeningLegend`,
  `CueTag`, `LeaderCountdown`, `PerforationRails`, `FilmFramePlate`,
  `MarqueeWord`, `CreditLine`, `Projectorist` (exported; no current
  surface mounts it).

## Audit JSONs (committed, this directory)

- `screening-room-axe-audit.json` — axe-core WCAG 2.2 A/AA over 16
  routes (15 public + `/admin/login`) × light/dark. All surfaces clean **except**
  `/tools/color-palette`, which reports one `color-contrast` (serious)
  node in each theme — a remaining finding on the tool's own embed
  surface, not introduced by the proposal chrome.
- `screening-room-geometry-audit.json` — computed-layout audit,
  15 routes × desktop/mobile (30 surface/viewport pairs): `overflowX = 0` on every surface. The
  `culprits` lists inner scroll-contained regions (e.g. the keyboard
  diagram's `min-w_710px` scroller, table scroll areas, and tool-embed
  iframe-internal measurements treated as the baseline exception);
  none produce page-level horizontal overflow.

## Interaction evidence

- No interaction-audit JSON exists for J; the interaction captures
  live under `img/proposals/j-screening-room/interaction/` (10 files):
  hover stills on index/about/contact/portfolio, mobile nav-open and
  tap-landed states, consent-accepted state. Recorded in commit
  `e71516f1 docs(proposals): add interaction audit captures`.

## Vision-review evidence

Independent `codex exec` reviews, one directory per round under
`vision-review/` (J has rounds 1–4; round-5 was the L proposal's final
pass — J already PASSed at round 4):

| Round | Location | Verdict |
| --- | --- | --- |
| 1 | `vision-review/` (root) + `sheets/` | FIX on all sheets |
| 2 | `vision-review/round-2/` + `sheets/` | FIX (residuals) |
| 3 | `vision-review/round-3/` + `sheets/` | desktop PASS, mobile FIX |
| 4 | `vision-review/round-4/` + `sheets/` | **PASS on all sheets** |
| design-r1 | `vision-review/design-round-1/` + `sheets/` | Full-page design-quality review (goal §12): **FIX on all 5 sheets** — THIN `/commission` `/contact` `/links` `/portfolio/$slug` `/stack`; fixed in `42486f43`. |
| design-r1-polish | — | ADEQUATE pages deepened (`53b06dd1`: about premiere card + REEL chapters, keyboard close-up/reels, now focus alignment, tools Now-showing curation, dotfiles stamp) + axe regression fix `2402b5fb`; audits refreshed as `*-audit-r2.json` (`43d15f3c`). Round-2 re-review runs on the post-polish sheets. |

Each round dir holds per-sheet verdict markdown
(`j-desktop-light-firstviews.md`, `j-desktop-dark-firstviews.md`,
`j-mobile-light-firstviews.md`), a `README.md` describing inputs and
verdicts, and `sheets/*.png` contact sheets. Fixes landed between
rounds are logged in `progress.md` ("vision-review fix round" 1–3).

## Materials evidence (AC-03)

- `materials.md` — provenance/processing table.
- `img/proposals/j-screening-room/materials/` — full-resolution PNG
  captures (Playwright Chromium, 1440×900 viewport, `deviceScaleFactor
  1`, `prefers-color-scheme: light`, consent seeded `denied`, dev
  server `:3021`, 2026-12-03):
  - `home-firstview-hero-1440x900-light.png` — hero first view
    (masthead, "Now showing" board, film reel, Melty companion).
  - `filmframe-repertoire-card-perforations-timecode.png` — element
    close-up of a repertoire-wall `FilmFrame` (perforation rails,
    matte, timecode chip, caption).
  - `filmframe-portfolio-reel-overlay-titlecard.png` — attract-reel
    `FilmFrame` with the gradient title scrim and relocated
    upper-right timecode chip.
  - `scenebreak-band-scene01-repertoire.png` — `SceneBreak` band
    element (SCENE 01 — Repertoire, inverse plate, timecode).
  - `attractband-changeover-cue-about.png` — `ScreeningAttractBand`
    element on `/about` (legend + `changeover.svg` cue + timecode).
  - `about-firstview-vocabulary-1440x900-light.png` — `/about` first
    view showing vocabulary penetration (attract band, grain, scene
    break lower on the page).
  - `tools-previewband-sprocket-rails.png` — `/tools` preview band
    (sprocket rails around real tool captures).
  - `home-fullpage-tall-1440-light.png` — full-page `/` tall capture
    (1440×10795).
- Capture script: `/Users/rebui/work/my-web-2026/.tmp/j-materials-capture.mjs`
  (local only, not committed).

## Full-route capture archives

The authoritative final-state evidence — the five full-page contact
sheets that the design-quality reviewer PASSed at design-round-31 —
is committed under
`vision-review/design-round-31/sheets/` (`j-light-g01..g05.png`,
desktop 1440 light, all 14 public editorial routes). Per-round verdict
markdown lives in `vision-review/design-round-N/`.

The larger per-route PNG sets used to build those sheets remain in
the main checkout's `.tmp/` scratch and are intentionally not part of
this branch:

- `.tmp/captures-v2-all/j/` — 120 PNGs: 15 routes × desktop/mobile ×
  light/dark × firstview/full (pre-fix baseline captures).
- `.tmp/captures-v2-fv/j/` — 18 PNGs: post-fix first-view re-captures
  (desktop light/dark + mobile light).
- Manifests committed in-repo: `img/v2/j-screening-room/
  capture-manifest.json` and `reduced-motion-manifest.json`.

## Verification already on record (see `progress.md`)

`biome check`, `tsc --noEmit`, `check-architecture.mjs`,
`check-reduced-motion.mjs`, `vitest` (home/portfolio/editorial/
screening suites), `pnpm build`, `assets:license:check`,
`copy:i18n:check` — all passing at the logged heads; audits above were
regenerated after the round-2/round-3 fixes.


---

## §15 再制作・最終検証記録（2026-12-10）

Goal 正本 §15 に基づき、確定した共通正本（`src/editorial/screening/canon.ts` / `src/routes/portfolio/lead-works.ts`: `multislicer` → `kosen-fes-2025` → `seishun`）と作品固有素材対応のうえで、Proposal J（SCREENING ROOM）を再制作・検証した。

- **主な再制作箇所**:
  - Home (`src/home/screening.tsx`, `src/editorial/screening/chrome.tsx`, `film.tsx`, `projectorist.tsx`, `reel-progress.tsx`): 暗色シネマステージ（`#171322`）＋高コントラストラベンダー CTA、3 領域リンク、クリップ枠修正済み `Projectorist`、Dark mode でも明色反転しない `ScreeningMasthead` / `SceneBreak`。
  - Portfolio (`src/editorial/screening/explorer.tsx`, `src/routes/portfolio/index.tsx`, `src/portfolio/components/lists/Index.tsx`): 上段フル幅スクリーン＋下段 3 連スプロケット付きフィルムリール（`REEL 01`〜`03`）、二重ヒーロー解消。
  - Detail / Now / About / Contact: 暗色プレミアヒーロー＋即時 3 アクション＋誠実ラベル付き `slicing-model.svg`＋`Aulymo_v03` 関連導線、`/now` 2 列ライブ上映ヒーロー、`/about` 暗色ロビー＋代表 3 作品アンカー、`/contact` Dark mode 白反転解消（`<Panel variant="surface">`）。
- **決定論監査（全 18 ルート）**:
  - `audits/axe-s15.json`: Light / Dark 計 36 件 **WCAG AA 違反 0 件**
  - `audits/geometry-s15.json`: Desktop / Mobile 計 36 件 **横はみ出し 0 件・破損 eager 画像 0 件・生 epoch-ms 0 件**（`/tools/color-palette` のみツール iframe のため `h1Count: 0`）
  - `audits/interaction-s15.json`: 初回同意検出・Portfolio 3/3 同期切替・Detail 遷移・`reduced-motion` 全通過
  - `audits/perf-s15.json`: Home CLS `0.0005` / LCP `468ms`
- **実サイト動画（4 本）**: `img/proposals/screening-room/s15/`（`home-scroll.mp4`, `portfolio-journey.mp4`, `mobile-journey.mp4`, `home-rm.mp4`, `manifest.json`）
- **原寸静止画（28 枚）**: `docs/visual/proposals/screening-room/captures/s15-final/{index,about,now,portfolio,multislicer,kosenfes,seishun}/{desktop,mobile}-{dark,light}.png`（7 主要面 × Desktop/Mobile × Light/Dark）
- **独立ビジュアルレビュー**: Pass A → 修正 → Pass B（Dark 反転指摘）→ 修正 → Pass B-3 にて **PASS**（記録は `1266-three-design-goal` ブランチ `docs/visual/s15-comparison/independent-review-pass-{a,b}.md`）。

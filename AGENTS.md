# AGENTS.md — my-web-2026 root agent contract

This file is the **always-on** root contract for AI agents working on
my-web-2026. It contains only the invariants that apply on every
session. Domain-specific workflows live in Agent Skills installed from
[`skills-lock.json`](skills-lock.json) (§10) — external, gitignored,
restored with `bunx skills install --frozen-lockfile`.

> Read this file once per session. Read individual Skills only when
> the task actually requires them (progressive disclosure).

## 1. Project identity

- my-web-2026 replaces my-web-2025 as the personal Web Platform.
- 0.1.0 Foundation shipped in 2026-09; full migration is targeted for 2026-10.
- `package.json#version` is the sole current release-version source. Do not duplicate
  the current version in UI copy, README status prose, health responses, or runbooks;
  import/derive it or use GitHub Release metadata.
- Repository is a single Cloudflare Workers deployment, modular
  monolith architecture.
- Visibility: **public**. License: MIT. Canonical remote:
  `https://github.com/rebuildup/my-web-2026.git`.
- Source code, commit messages: **English**.
- Internal development docs, Issue / PR title and body, review
  discussion: **日本語**.
- Branch names are identifiers or release versions only — no prose.

## 2. Stack (do not invent alternatives without an ADR)

- Runtime / deployment: Cloudflare Workers (`@cloudflare/vite-plugin`,
  `cf` CLI — Wrangler is removed, Issue #247).
- Web framework: TanStack Start (`@tanstack/react-start` 1.168.x).
- External HTTP boundary: Hono (`hono` 4.13.x) at `/api/v1/*`,
  `/webhooks/*`, `/oauth/*`, `/integrations/*`.
- Internal application operations: TanStack Start server functions
  (`createServerFn`).
- Worker entry: `src/server.ts`. Default export `{ fetch(request, env,
  ctx) }` dispatches between Hono and the TanStack Start default
  handler based on path prefix. The default CSRF middleware is active
  because `src/start.ts` is intentionally absent — do not re-add it
  without an ADR.
- Styling: Panda CSS (`@pandacss/dev` 1.12.x). The shipped visual language is `src/editorial/`: `tokens.ts`, `semantic-tokens.ts`, and `primitives/`. **Tailwind CSS is forbidden.**
- Format / lint: Biome (`@biomejs/biome` 1.9.x). Replaces both
  Prettier and ESLint.
- Package manager: pnpm 12.30.x. **Bun is not the default.** Do not
  add Bun to scripts or CI.
- UI: React 19.2.x, Vite 7.1.x, TypeScript 5.9.x.
- Tests: Vitest 4.1.x + `@cloudflare/vitest-plugin` (workerd pool).

Verify all version-sensitive facts against current official docs.
This file is updated when the stack changes.

## 3. Architecture boundary (always enforce)

The TanStack Start / Hono split is enforced in `src/server.ts`. Do not bypass it.

Source ownership is **obligation-oriented** (ADR-0008). Path is a projection of
ownership, not the rule that creates ownership.

For every durable boundary, be able to answer:

1. Obligation — what work does it own?
2. Change reason — what decision or contract makes it change?
3. Authority — what has final decision authority over that change?
4. Dependency direction — who may know this contract?
5. Lifecycle — what is it born and removed with?

Do not create `modules/`, `components/`, `ui/`, `models/`, `services/`,
`utils/`, `shared/`, or similar folders merely to classify implementation
types. Technical names are allowed when they own an independent contract:
`http/`, `cloudflare/`, framework-imposed `routes/`, and runtime entrypoints
are current examples.

Current dependency direction:

```text
routes -> home
routes -> portfolio
routes -> about (`/portfolio/[slug]` embeds the approved person identity as the CreativeWork author; the fact stays owned by `about`)
routes -> keyboard (Issue #620 — read-only keyboard-layout reference; the
                   route supplies chrome only, the snapshot / parsers /
                   geometry / page stay in `keyboard`)
keyboard -> editorial (Issue #620 — display primitives and semantic tokens only)
routes -> projects (Issue #621 — `/projects/dotfiles` loader + page composition)
projects -> editorial (Issue #621 — display primitives only)
personal -> editorial (Issue #709 — the personal-document preview owner
                   composes display primitives only; it reads no
                   binding, no route and no peer obligation. This is the
                   one edge AGENTS.md §3 declares for it, so
                   `scripts/check/repo/architecture.mjs` enforces it as an
                   ALLOWLIST: every other owner directory under `src/`
                   is forbidden, including one that does not exist yet)
routes -> editorial (Issue #171 — GA4 mount in __root.tsx)
routes -> activity (Issue #352 — the `/activity` page is a follow-up
                   integration; the route will compose the timeline
                   from the home GitHub-activity projection and the
                   public portfolio index. `activity` itself declares
                   NO outgoing owner edge — its adapters take narrow
                   structural inputs — so the edge is one-directional
                   and enforced as an EMPTY allowlist)
home/reactions -> i18n (Issue #433)
editorial -> i18n (Issue #432 — the fr / de / pt / ru heading-glyph
                 fixture is policy data: which code points a heading
                 must render and which claims (number / negation /
                 permission) it must keep. `editorial` still owns the
                 font stack; the fixture declares a type TIER, not a
                 `font-family`)

server -> editorial (Issue #501 — SSR render-failure fallback document;
                     `src/server.ts` replaces a document React could not
                     render with `editorial/errors/ssr-fallback.ts`; the
                     entrypoint is the only layer outside React)
router -> editorial (Issue #501 — failure surfaces bound in getRouter())
about -> editorial (Issue #422 — approved snapshot → `Person` projection; the fact stays owned by `about`)

routes -> http/security (Issue #454 — `classifyRedirectTarget` in the
           /admin/login loader; the security classifier only, no router,
           no handler)
home/status -> cloudflare
home/reactions -> reactions
home/access -> http/access (schema types only)
home -> logging (Issue #467 — shared log redaction)
admin/emoji-catalog -> reactions
admin -> logging (Issue #467 — admin image diagnostics)
admin -> cloudflare (Issue #377 — the development data-source contract
                      `src/cloudflare/data-source.ts`; the admin write
                      paths ask it whether the runtime may write, and
                      refuse with a stable reason when it may not. The
                      module is binding-free: it reads the env value,
                      never a binding)
reactions -> cloudflare (env.DB at SSR time)
http/seo -> portfolio (public project index only; the public-visibility
             filter stays in the portfolio obligation — Issue #420)
portfolio -> cloudflare (env.DB / env.MEDIA at SSR time, DI seam)
portfolio -> editorial
reactions -> i18n (Issue #433)
portfolio -> i18n (Issue #433)
external-api -> editorial (Issue #499 — display primitives only)
legal -> editorial (Issue #497 — the asset rights-review obligation owns
            the rights / attribution / licence decision for every byte it
            publishes and references; it reads a committed record and
            renders the review with editorial primitives, and imports no
            peer obligation, route, binding or HTTP boundary)
server -> http
http -> cloudflare (env.DB / env.MEDIA at request time; pure rules such as
  `isPublicMediaKey` may be imported as values, since `cloudflare/**` stays binding-free)
http -> i18n (Issue #700 — `isAdminPath` reads the request path through
  `src/i18n/router/path.ts`, the one owner of "how a request path is
  READ" (percent-decode, then case-fold, then an exact-namespace-or-
  descendant match); the analytics mount gate in `editorial` obeys the
  same rule, and `editorial` may not import `http`, so the shared rule
  has to live in a leaf)
http -> editorial (Issue #530 — the public API directory preview story
            and its fixture column type; display primitives only)
http/media -> portfolio (Issue #634 — `GET /media/<key>` asks the portfolio
  obligation whether a `portfolio/` object is published; the route owns
  namespace and delivery, portfolio owns what "published" means)
http/github-profile -> portfolio (Issue #1170 / #1196 — the profile
  surfaces' work selection comes from `notionProjects()` (the
  committed public snapshot): the deprecated `/card` embeds covers as
  `data:` URIs after `isPublicMediaKey` gating, while `works.ts`
  resolves the ADR-0025 `works.json` manifest for the static
  `/github-profile/works/<slug>.webp` assets; the route owns the
  profile contract, portfolio owns what "published" means. See
  ADR-0024 / ADR-0025)
http/github-profile -> home/now (Issue #1205 / #1216 — the `/now`
  strip's IN PROGRESS panel and the `/current` card read
  `home/now/{roster,loader,types}.ts`: committed pure-data modules
  and their JSON-artefact composition with no binding, no fetch and
  no peer import; the exception is file-scoped to
  `src/http/github-profile/` and target-scoped to those modules,
  enforced by `isGithubProfileRosterEdge` in
  `scripts/check/repo/architecture.mjs`. `home` at large stays forbidden)
http -> logging (Issue #467 — boundary diagnostics)
http/reactions -> logging (Issue #467 — image-reference rejection record)
portfolio -> logging (Issue #467 — server-function public error boundary)
cloudflare -> logging (Issue #467 — auth email stub + binding probes)
editorial -> logging (Issue #467 — SSR fallback failure record)
vendor/github-readme-stats-fast -> logging (Issue #996 — the vendored
             upstream `logger` alias used to be `console`, which put
             GraphQL error payloads on the Worker log stream outside
             the redaction contract; diagnostics now go through the
             audit logger, silent under NODE_ENV=test)
server -> logging (Issue #481 — the Worker entry feeds every
             Worker-generated response to the request anomaly monitor,
             and the detection event's only shipped sink is the
             status-only `boundary` audit record; no delivery is
             configured before owner approval)
server -> tools (Issue #449 — `toolRouteSecurityPolicy()` reads
             `delivery.iframe.allow` / `referrer_policy` from the Tool
             manifest; the policy object is passed into the HTTP
             boundary, so the Tool Registry still imports nothing
             from `src/http/**`)
home -> editorial
home -> privacy (Issue #496 — `src/home/privacy/notice.tsx` renders the
             published data / retention notice from
             `src/privacy/data-lifecycle.ts`; the sentences live with the
             obligation that owns them so the public claim cannot drift
             from the implementation)
```

- `src/privacy/**` (Issue #496) owns the **published** data
  lifecycle: for every stored store, what is actually
  written, how long it stays, how it is deleted, which
  third party receives it, and which of those sentences
  the public surface may render
  (`src/privacy/data-lifecycle.ts` +
  `src/home/privacy/notice.tsx`). It is a **leaf** obligation —
  `leafOwners` in `scripts/check/repo/architecture.mjs` enforces it — so the
  registry can restate a retention number as prose without importing the
  module that owns the constant; `src/privacy/data-lifecycle.test.ts`
  cross-checks the prose against `ACTOR_COOKIE_MAX_AGE_SECONDS` and
  `DEDUP_WINDOW_MS`, which is what keeps the restatement honest. Entries
  are `approved` (published) or `pending` (documented, rendered
  nowhere); the filter is fail-closed. The obligation also owns the
  refusal list — claims the wording must never make (「匿名」, a deletion
  request channel, unqualified "nothing leaves", "deleted
  automatically") — because a privacy notice that overstates is the
  defect, not one that understates.
- `src/i18n/**` owns the platform's Unicode text
  policy (Issue #433): display text is preserved
  byte-exact and a URL slug is authored rather than
  derived, so normalization can never merge two
  distinct words onto one published URL. It is a
  **leaf obligation** — no repository imports — so
  `home/`, `portfolio/`, `reactions/`, `admin/` and
  `routes/` can all obey one rule without depending
  on each other. `scripts/check/repo/architecture.mjs`
  enforces the leaf rule (every `*.test.*` /
  `*.spec.*` file under a leaf is exempt, so
  `src/i18n/text/fixtures.test.ts` can assert against
  the owner-owned grammars; implementation modules
  are not exempt). The rule is pinned by
  `scripts/check/repo/architecture.test.mjs`: until the
  0.8.0 audit it was declared here but unreachable
  in the checker (the leaf test sat behind an early
  return that skipped every leaf owner), so a leaf
  obligation could have imported another one without
  the gate noticing. Each obligation keeps
  ownership of its own slug grammar:
  `src/reactions/slug-regex.ts` publishes
  `EMOJI_SLUG_GRAMMAR`, `src/portfolio/data/schema.ts`
  publishes `PORTFOLIO_SLUG_GRAMMAR`, and `i18n`
  owns only the rule for applying them. See
  `docs/adr/ADR-0017-unicode-normalization-and-url-slug-separation.md`
  and `docs/domain/i18n.md`.
  Issue #432 adds the glyph half of the same policy:
  `src/i18n/locale/glyphs.fixture.ts` is the shared fr / de / pt / ru
  heading fixture whose code points, guards and authored forms
  `src/i18n/locale/glyphs.test.ts` (CI),
  `src/editorial/glyph-headings.stories.tsx` (preview) and
  `scripts/capture/site/coverage.mjs` (measured artefact) all read.
  Issue #700 adds the request-path half: `src/i18n/router/path.ts`
  owns **how a request path is READ** (percent-decode, then
  case-fold, then an exact-namespace-or-descendant match) and
  publishes the platform's request-path namespaces
  (`ADMIN_SURFACE_NAMESPACE`). It is URL text policy — the same family
  as the slug and display-text rules — and it is a leaf, so the HTTP
  boundary (`src/http/admin-path.ts`, Issue #654) and the editorial
  analytics mount gate (`src/editorial/measurement/consent.ts`,
  Issue #495) can obey ONE rule without depending on each other:
  `editorial` may not import `http` (AGENTS.md §3), so a rule both of
  them need cannot live in the HTTP boundary. The route tree stays the
  authority for WHICH routes exist;
  `tests/contract/analytics/admin-path.test.ts` pins the
  published namespace against the router's own route tree.

- `src/home/**` owns the canonical Home surface and its presentation decisions.
- `src/editorial/**` owns the shipped editorial visual language.
- `src/cloudflare/**` owns Cloudflare-specific runtime behavior. It
  also owns the **development data-source contract** (Issue #377):
  `src/cloudflare/data-source.ts` decides which data the runtime is
  reading (the local copy / the canned mock / the production D1 and
  R2 reached through `remoteBindings`) and whether the runtime may
  write. The rule is a property of the Cloudflare runtime, so the
  module is binding-free and the three consumers — the external HTTP
  boundary (`http`), the admin write paths (`admin`) and the home's
  development indicator (`home/status`) — ask ONE module instead of
  restating it. The mode is carried by one development-only binding,
  `MY_WEB_2026_DATA_SOURCE`, whose ABSENCE identifies the deployed
  production Worker; an unrecognised value fails closed (writes are
  refused and the development screen says so). See
  `docs/runbook/review/development-data-source.md`.
- `src/http/**` owns the external HTTP boundary. It also owns the
  request anomaly contract (Issue #481):
  `src/http/middleware/anomaly-monitor.ts` decides whether the
  401 / 403 / 429 / 5xx rate of the two watched surfaces crossed a
  threshold and what the status-only detection event looks like. The
  aggregation key is `(surface, window)` and the event's field list is
  closed, so no identity dimension (IP, key id, cookie, path, user
  agent) can be added — that rule is a type, not a convention. The
  Worker entry (`src/server.ts`) is the only observation point, because
  `/admin*` and `/api/v1/*` are served by different layers. Delivery
  (e-mail, webhook, alert) is **not** implemented: it leaves the
  platform and needs an owner decision plus an ADR (AGENTS.md §4). See
  `docs/security/data/request-anomaly-monitor.md`.
- `src/logging/**` (Issue #467) is a **leaf** obligation owning
  the runtime log-redaction contract: `redact.ts` decides what may
  appear in a log record, `logger.ts` is the only module allowed
  to touch `console` in `src/**`. It owns the question "may this
  value be written to an operator-visible stream", not the question
  "what should be logged about a request" — each owner logs its own
  narrower record. Its independent contract: the AGENTS.md §4
  "no value-listing of real secrets" invariant generalizes from
  operator tooling to every runtime stream, and
  `scripts/check-log/redaction.mjs` is the gate that keeps
  `console.*` out of every other `src/**` file. `scripts/**`
  (operator tooling) does NOT import it: the Node scripts print
  status-only output by construction and must stay runnable without
  a Worker bundle, so the shared contract there is the marker-based
  `node --test` suites, not a shared module.
- `src/reactions/**` owns the slug-grammar / DB-backed emoji catalog
  shared by `home/` and `admin/`. Promoted in branch 39 from
  `src/http/reactions/` so neither the `home/` nor the `admin/`
  obligation has to value-import through the HTTP boundary (the
  reactions API does not own the catalog). The HTTP boundary's
  `src/http/reactions/**` keeps only the Hono router, schema, and
  reaction-image module; types and values about the catalog live
  here. AGENTS.md §3 "type-only edges" makes the
  `home → http` direction `import type`-only, so schemas under
  `src/http/access/schema.ts` are the allowed place for
  home to read counter result shapes.
- `src/portfolio/**` (Issue #76, target 0.5.0) owns the
  employment-facing Portfolio data model, publication contract,
  and R2 media composition. The D1 / R2 access uses a DI seam
  (`createD1PortfolioLoader(env)`) and a `PortfolioLoader`
  interface so routes / UI can be unit-tested with a fake
  implementation and so the on-disk shape can evolve without
  leaking through every consumer — see the home reactions
  loader for the same pattern. The portfolio obligation is a
  peer to `home/`; neither imports from the other.
- `src/external-api/**` (Issue #499) owns the reliability contract
  for a display component that reads a third-party API: bounded
  attempt, stale-aware snapshot, breaker state, and non-destructive
  fallback (`contract.ts`), the single place an outbound request is
  issued (`timeout.ts`), the attempt sequencing (`reader.ts`), one
  adapter (`github.ts`) and the display surface
  (`ExternalReadCard.tsx`). It composes `editorial` primitives and
  reads nothing through `http/` or a `cloudflare` binding. Nothing
  is wired to a route, so the repository makes **no outbound
  third-party request at runtime**; promotion follows
  `docs/domain/surface/integrations.md` (capability-scoped first).
- `src/keyboard/**` (Issue #620) owns the read-only keyboard-layout
  reference: the allowlisted, committed source snapshot and its
  provenance manifest (`sources/`), the bounded Kanata / hidutil
  parsers, the key-position geometry, the safe display model, and the
  page composition. It never fetches at request time; the snapshot is
  updated out-of-band by `scripts/sync/keyboard-layout.mjs` (the
  runbook is `docs/runbook/sync/keyboard-layout.md`). It is a peer to
  `home/` / `about/` / `portfolio/`, composes `editorial` primitives,
  and imports no other obligation, route, binding or HTTP boundary.
- `src/legal/**` (Issue #497) owns the publication-rights review of the
  bytes this platform publishes and references: the vocabulary that
  separates "written here", "derived here", "fetched from a provider",
  "bundled from a third party" and "provenance unrecorded"
  (`contract.ts`), the fail-closed reader of the reviewed record
  (`inventory.ts`), and the surface that shows one asset's rights,
  provenance, licence, conditions and evidence to a reader
  (`AssetLicenseReview.tsx`). The **evidence status** is **derived**
  from evidence, never declared by a record, so an asset whose rights
  are unrecorded cannot present itself as cleared. It reads
  `quality/licensing/license-inventory.json`, composes `editorial`
  primitives and touches no binding. The gate that runs it offline is
  `scripts/check-asset/licenses.mjs` (`pnpm run assets:license:check`);
  the verification report is
  `docs/verification/legal/asset-license-review.md` and its
  machine-generated run record is
  `docs/verification/legal/asset-license-review-report.md`.
  **The review is NOT a precondition for publication** (ADR-0019 /
  Issue #811, decision schema v2 / Issue #1740): the owner decides what
  is published, and the repository states what it knows on two axes —
  `evidenceStatus` (`reviewed` / `unreviewed` / `provider-terms` /
  `inconsistent`) and `publication`. Publication eligibility and the
  review state are recorded SEPARATELY: each publication the decision
  scopes carries an explicit `evidenceStatus`, and the state is NOT
  transcribed onto the public surface — the page carries the work's
  own sources, credits and conditions instead. The gate is
  fail-visible, not fail-open: the state itself is not an error, but
  an unverifiable decision record is (`L022`: the decision's `source`
  document must exist in-repo and carry the recorded quote and issue,
  checked against `quality/licensing/license-publication.json`).
  Rights records are never fabricated to make a gate quiet.
  Byte-level licence evidence for a Tool's own checkout belongs to
  Issue #466 (`src/tools/artifact-inventory.ts`), so the two owners
  never claim the same files.
- `src/projects/**` (Issue #621) owns the public project-introduction
  contract: the committed snapshot schema (`types.ts`), its reader-side
  structural validation and freshness evaluation (`state.ts`), and the
  page that composes the excerpt (`DotfilesIntroductionPage.tsx`). The
  snapshot is produced offline by `scripts/sync/project-introductions.mjs`
  from an explicit three-endpoint public GitHub allowlist; the Worker never
  calls GitHub for this page and reads no binding. The current surface is
  `/projects/dotfiles`; the upstream README is the canonical detail and the
  page always carries the pinned commit and its freshness state. See
  `docs/domain/project-introductions.md`. The offline gate is
  `pnpm run projects:check`; the scheduled refresh is
  `.github/workflows/projects-sync.yml`, whose PR base is the repository
  variable `PROJECTS_SYNC_BASE_REF` (the active release branch).
- `src/personal/**` (Issue #709) owns the **structured display data and
  the standalone preview** of the personal documents — the philosophy,
  the making motivation, the brand naming record, the influence notes
  — so that each document Issue can be completed by one fixture /
  Storybook preview without a page composition. The documents
  themselves are Markdown under `docs/**` (internal documentation);
  this owner holds only what a preview renders. It is a peer to
  `home/` / `portfolio/` / `about/`, composes `editorial` primitives,
  and imports no route, no binding and no peer obligation. A preview is
  a demo surface, so it stays outside the public-Japanese-copy gate for
  the same reason `**/*.stories.tsx` does. See
  `src/personal/README.md`.
- `src/activity/**` (Issue #352) owns the **unified activity-timeline
  read model**: the merged chronology contract (`contract.ts`), the
  date-descending merge (`merge.ts`), the per-source adapters
  (`sources.ts`) and the committed fixtures. It answers "what did the
  owner publish, and when" across GitHub releases, published articles
  and approved portfolio works — each item keeps its 種別 / 出典 /
  日付 / 詳細 URL, and unknown dates are never interpolated (a work
  contributes its authored `periodStart` / `periodLabel`; the
  portfolio model has no publication-date field, so none is claimed).
  Its adapters take narrow STRUCTURAL inputs, so the obligation
  imports no peer owner, no route, no binding and no boundary —
  `allowedOwnerDependencies` in `scripts/check/repo/architecture.mjs`
  registers it with an EMPTY allowlist. The timeline's display
  component lives in `src/routes/activity/Timeline.tsx` instead: a
  presentational surface must compose `editorial` primitives, and
  `activity` declares no outgoing edge, so the route layer owns the
  composition while `activity` keeps the read model (Issue #1109).
- `src/routes/**` is the TanStack Start file-route contract; keep route files thin.
- An external third-party read is not an `src/http/**` concern: `http/`
  owns the INBOUND external boundary (`/api/v1/*`, `/webhooks/*`),
  while `src/external-api/**` owns OUTBOUND reads a display component
  makes. The two must not import each other.
- Internal UI operations use TanStack Start server functions at the obligation
  that composes them (currently `src/home/{status,reactions,access}/load.ts`,
  `src/portfolio/public.ts`, and `src/admin/**/load.ts`).
- Hono handlers remain under `src/http/**`.
- TanStack Start's default CSRF middleware is canonical. A custom
  `startInstance` is forbidden without an ADR.

Do not pre-create shared abstractions, integrations, or future visual languages.
Promote a local implementation only after an independent contract / authority /
lifecycle is observed; demote it if that independence disappears.

Physical separation also has a cost. Do not split a conceptual distinction into
another directory unless the split improves ownership, dependency direction,
blast radius, or navigation.

**Type-only edges.** Some edges in the dependency table above are
annotated `(schema types only)`. They mean: the source owner may
import from the target, but only via `import type { … } from
"…/<schema>"` — never a value import. TypeScript's
`verbatimModuleSyntax: true` erases those at build time, so the
runtime obligation graph is unchanged. `scripts/check/repo/architecture.mjs`
enforces this for every edge registered in `typeOnlyEdges`; adding a
new edge requires an entry there AND in the dependency table above.
The currently registered type-only edge is `home → http`.

## 4. Cloudflare services policy

Only resources declared in the Wrangler configuration exist. The durable baseline is:

- Static Assets binding (`ASSETS`).
- D1 binding (`DB`, `database_name: my-web-2026`,
  `database_id: d761ddb7-8179-48dd-855f-c8b7b2924bad`, APAC).
- R2 binding (`MEDIA`, `bucket_name: my-web-2026`, Standard).

Every additional service (KV, Queues, Durable Objects, Workflows,
Vectorize, Workers AI) requires its own ticket and ADR entry, and
`pnpm run cf-typegen` after the binding change.

### Canonical production domain

The canonical production origin is `https://rebuildup.dev` (owned
in Cloudflare). Home, Admin, and `/api/v1/*` all serve from that
origin. Wiring is documented in `docs/adr/ADR-0014-rebuildup-dev-canonical-production-domain.md`
(Issue #43); `BETTER_AUTH_URL=https://rebuildup.dev` and the custom
domain binding for the bare hostname live in `cloudflare.config.ts`
(the single Worker-configuration SoT; Issue #247 removed the
`wrangler*.jsonc` pair). Production delivery is owned by Cloudflare
Workers Builds: pushes to `main` run the configured Cloudflare build command
and production deploy command. GitHub Actions owns validation and the
production-smoke workflow only (operator-triggered, plus a daily scheduled
pass — Issue #733 V-4); it must not deploy production. The local
`pnpm run deploy:production` command is a recovery/debugging fallback.
Historically the production overrides lived in a companion
`wrangler.production.jsonc` because declaring `env.production` inside
`wrangler.jsonc` caused wrangler 4.x typegen to narrow `Env` to
env-scoped bindings; `cloudflare.config.ts` expresses the same
distinction with `ConfigContext.mode`, so the file pair is gone
(Issue #247). The `*.workers.dev` URL is
debug / infrastructure only — never referenced as canonical in
ADRs, READMEs, user-facing copy, or example URLs.

### Runtime secret SoT + production release handshake

Runtime secret **values** live in Infisical. The Worker configuration
declares only the **names** (`bindings.secret()` entries in
`cloudflare.config.ts`, sourced from
`scripts/_cloudflare/contract.mjs#REQUIRED_RUNTIME_SECRETS`). The canonical production
release sequence and all failure / rollback paths are defined only in
[`docs/runbook/ci/cloudflare-workers-builds.md`](docs/runbook/ci/cloudflare-workers-builds.md).
Do not duplicate or reorder that sequence from memory. The canonical
secret inventory / environment separation / naming convention / rotation
ownership table lives in
[`docs/runbook/secrets/infisical.md`](docs/runbook/secrets/infisical.md)
(Issue #167). Its current
post-incident order is `#139 containment → #89 Phase B flip → Smoke #1
→ release PR merge / Cloudflare Workers Builds deploy → Smoke #2/#3
→ --delete-legacy-only → final drift`.

Issue #122 is closed / superseded historical context. Its dev→prod
reconciliation path MUST NOT be executed.

Authority:

- ADR-0015 [`docs/adr/ADR-0015-infisical-env-management.md`](docs/adr/ADR-0015-infisical-env-management.md)
  §1 (Infisical SoT) / §6 (consumer API key) / §9 (staged design +
  audit-only semantics).
- Issues #71 (runbook) / #89 (Phase B) / #124 (canonical sequence) /
  #139 (credential-containment incident). Issue #122 is historical
  only and is not an active release gate.
- `cloudflare.config.ts` declares the source-controlled desired
  contract; the distinction from the live Worker binding state during
  the Phase B window (former `wrangler.production.jsonc#secrets.required`
  header) is kept in `scripts/_cloudflare/contract.mjs` + the build runbook.

### Agent invariant: no value-listing of real secrets

Agents MUST NOT execute value-listing commands against real
environments. The originating incident (Issue #139, 2026-09-28) was
an `infisical secrets --env=dev --path=/` invocation whose plaintext
output was rendered into agent transcript, exposing four production
credentials. The same anti-pattern includes (non-exhaustive):

- `infisical secrets list ...` / `infisical secrets --env=... --path=...`
  / `infisical secrets get <name> --plain` (real value surfaces to
  stdout).
- any secret subcommand that exposes values (the `cf` CLI exposes
  names only; the agent must rely on the
  name-only contract). Historically the tool was `wrangler secret list`.
- `curl https://app.infisical.com/api/v3/secrets/raw/<name>` or any
  HTTPS call that requests `viewSecretValue=true` against a real
  environment unless explicitly authorized in the current
  interaction AND the response is consumed inside a dedicated script
  that prints status-only output (MATCH / DIFFER / MISSING) and
  NEVER the value itself.
- Direct `echo $VAR` / `printenv` / `cat .dev.vars` of any
  environment that holds a real production credential.

The canonical replacement path is a dedicated comparison script
(`scripts/rotate-better/auth-secret.mjs --verify-only`,
`scripts/reconcile-prod/auth-secret.mjs --verify`,
`scripts/check-cf/secrets.mjs`) that captures → compares → emits
status-only output. Agents MUST prefer these scripts over ad-hoc
debugging shortcuts that print values.

Secret value comparison via dedicated script (status-only output) is
NOT a debugging shortcut. It is the canonical verification surface.
The forbidden patterns above are the shortcuts.

This rule is enforced at three layers:

- **Repository policy** (this section): agents operating on this
  repository MUST follow the rule.
- **Operator authorization model**: ad-hoc value-listing requires
  explicit operator approval in the current interaction, scoped to a
  specific value (e.g. "for the next 60 seconds, you may read the
  Infisical `prod` `MY_WEB_2026_CONSUMER_API_KEY` value via the
  dedicated verification script"). Generic authorization does NOT
  cover value-listing.
- **Runtime CLI guard** (planned, Issue #140 follow-up): the
  repository-owned wrapper scripts listed above enforce the rule
  structurally — there is no `print-secret-value` subcommand and
  error paths never echo the underlying value.

## 5. Quality gates

Three deterministic entry points defined in `quality/profile.yaml`:

- `pnpm run validate:fast` — local feedback. Read-only.
  (`format:check` + `lint:check` + `architecture:check` +
  `log:redaction:check` (Issue #467 — `src/**` may only reach
  `console` through `src/logging/logger.ts`, and operator scripts may
  not print a secret value) +
  `structured-data:check` + `projects:check` (Issue #621 — the committed
  project-introduction snapshot's shape, digest, pinned SHA, sanitized
  link set and publication boundary; freshness is advisory only) +
  `index:boundary:check` +
  `seo:status:check` (Issue #419 — every shipped route must own a
  status row (200 / 404 / 500 / redirect / noindex) whose proof file
  cites it, so an unreviewed request class cannot pass silently) +
  `tools:check` + `security:headers:check` + `install:scripts:check` +
  `wrangler:independence:check` + `cloudflare:contract:check` +
  `cf:config:drift:check` (Issue #480 — the production Worker
  surface, the development surface, the Workers Builds build / deploy
  commands and the static-asset `_headers` coverage are compared against
  the recorded contract in `quality/config-drift.json`; one
  differing item is one red gate. Offline, credential-free, status-only —
  a `secret` binding is compared as a name and an unexpected text value is
  printed as `<redacted len=N>`; see
  `docs/runbook/ci/cloudflare-config-drift.md`) +
  `test:wiring:check` + release-asset checks + `version:check` +
  `typecheck` + `infisical:check:coverage` + `sbom:check` +
  `csrf:contract:check` + `compat:check` +
  `tools:provenance:check` +
  `tools:artifact:check` (Issue #466 — a Tool's declared license is
  checked against the license file in the pinned checkout and its
  dependency set against the reviewed record in
  `quality/artifact-inventory.json`; a shipped Tool whose evidence
  is missing or contradicts the record is an error, and
  `scripts/build/tools.mjs` refuses to publish it) +
  `copy:i18n:check` + `publication:check` +
  `content:links:check` (Issue #434 — internal link 404 / unsafe
  target / missing image alt is an error; external timeouts are
  warnings) +
  `routes:quality:check` (Issue #492) + `i18n:policy:check` +
  `a11y:reduced-motion:check` (Issue #403 — every motion surface
  must carry the `data-motion` hook, read or receive the shared
  preference, and be nameable by a reduced-motion selector) +
  `ci:pins:check` (Issue #472, GitHub
  Actions pin / token audit) + `knip:check` (Issue #531,
  diff gate vs `quality/knip-baseline.json`) + `test`.
  The canonical list is
  `quality/profile.yaml#gates.fast.components`; add a step there,
  not only in the script. Issue #566 made that list executable:
  each `validate:*` npm script is one line
  (`node scripts/run/quality-gates.mjs <gate>`) that runs the
  declared components in order, one command per line, and stops at
  the first failure with that failure's exit code. `pnpm run test`
  likewise delegates to `scripts/run/script-tests.mjs`, which
  discovers every `scripts/*.test.mjs` by convention — so adding a
  gate or a script test never edits a shared one-line chain.)
- `pnpm run validate:integration` — **release-candidate**
  verification (Issue #937). (`validate:fast` +
  `build:production` + per-route bundle budget
  (`bundle:budget:check`, Issue #482) + the `cf` prebuilt
  dry-run pair (`deploy:cf:prebuilt:selftest`, `scripts/cf/dry-run.mjs`)
  + `lint:ci` (actionlint 1.7.12, downloaded by
  `scripts/tasks/lint.mjs`) + `build-storybook` + artifact attestation)
- `pnpm run validate:release` — pre-`main` verification.
  (`validate:integration` + `cf-typegen:check`)

### Committed-text contamination (Issue #1038)

- Agent tool-call serialisation fragments were once concatenated onto
  the EOF of three committed verification documents; `tail`-style
  inspection missed them because no newline preceded the bytes. Only
  a byte-level scan finds them, so `pnpm run
  docs:contamination:check` (a `validate:fast` component) scans every
  file `git ls-files` reports for the prohibited marker set. The set
  lives in ONE place —
  `scripts/check-doc/contamination.mjs` (`CONTAMINATION_MARKERS` +
  `CONTAMINATION_PATTERNS`). **Never spell a marker literally in
  prose, docs or code** — this repository is itself scanned, and the
  script builds its own needles by concatenation for exactly that
  reason.
- **Before committing staged text** (docs, JSON, source — anything
  the gate scans), byte-check the staged content for those markers:
  `git diff --cached` piped through `grep -F` against the constant,
  or simply run `pnpm run docs:contamination:check` on the tree.
  Re-run it after pushing as well. A tracked file the gate cannot
  read fails loudly — that is a broken checkout to fix, never a
  reason to remove the path from the index.

Issue #937 split the CI triggers so heavy verification runs once per
candidate instead of once per ticket merge:

- **Ticket PR** (base `release-*` or a stacked numeric branch):
  `validate:fast` on the merge ref, plus the CI-only advisory steps
  (dependency advisory, issue-closure audit, SBOM). No production
  build, no Storybook, no dry-run.
- **`release-*` push**: `validate:fast` + `cf-typegen:check` only —
  an integration event, not a new candidate.
- **Candidate freeze**: `workflow_dispatch` on the frozen release
  SHA produces the attested bytes the release procedure consumes
  (dedicated `build:production` + `artifact:attestation:check` +
  `cf-typegen:check`). Issue #1531 removed the full-suite duplicates:
  the release PR (`release-* → main`) is the ONE
  `validate:integration` + E2E run per candidate tree, the freeze
  dispatch no longer repeats it, and a push to `main` runs
  `validate:fast` + `cf-typegen:check` + the dedicated build pair for
  the merge commit's Phase B attested bytes.
  #1740: Start with the visitor's decision, not interface inventory. Before reading implementation verdicts, follow whole journeys on desktop and mobile. Compare removing each element with keeping it: retain distinct recovery, direct entry, accessible alternatives, credits and safety. Test both omissions and unnecessary additions that still pass local checks. Show changed decisions with actual before/after images and actions on the existing release PR; partial tests never imply overall acceptance.
- **Playwright E2E / viewport / compat / storybook axe**: the release
  PR and PRs labelled `ui-change` (plus a `workflow_dispatch` on a
  non-release branch). Pushes to `main` and freeze dispatches on
  `release-*` skip — the release PR measured the same tree (Issue
  #1531). They are not part of the local `validate:release` command.

`validate:fast` also runs `install:scripts:check` (Issue #474): the
dependency install-lifecycle audit that keeps
`pnpm-workspace.yaml#allowBuilds` and
[`quality/security/install-scripts.json`](quality/security/install-scripts.json) in
agreement. It reads installed manifests and those two files only, is
status-only, and fails closed when the tree is not a pnpm install.
Runbook: [`docs/runbook/ci/install-script-audit.md`](docs/runbook/ci/install-script-audit.md).

One gate is deliberately **not** in the three entry points: the
dependency advisory gate (Issue #470,
[`quality/security/advisory-gate.json`](quality/security/advisory-gate.json),
`pnpm run dep-audit:check`). It needs the npm registry advisory
endpoint, and `validate:fast` is offline and read-only by contract, so
it runs as the `Dependency advisory audit` step of the `validate` job
instead. The decision logic is in `scripts/check-dependency/advisories.mjs`,
not in workflow YAML, and the same verdict is reproducible locally with
`pnpm run dep-audit:check`; whether it should also join a local entry
point is an open decision recorded in
[`quality/profile.yaml`](quality/profile.yaml). The declaration runs
`enforcement: block` (Issue #645), so that CI step fails the build on
any `critical` / `high` advisory that no approved exception covers. The
ledger is currently empty (the prior `GHSA-fc5q-39xc-vjpf` / `picomatch`
record from Issue #985 was retired in Issue #1430 when the advisory no
longer matched `pnpm audit --json`); an expired or out-of-scope record
blocks again.
Operator reference:
[`docs/runbook/ci/dependency-advisories.md`](docs/runbook/ci/dependency-advisories.md).

A second gate is deliberately **not** in the three entry points, and is
not a CI step either: the R2 key-set audit (Issue #577,
`pnpm run r2:media:audit`). It reads the **production** `MEDIA` bucket's
key set read-only and fails when a key exists outside
`PUBLIC_MEDIA_PREFIXES` — the enforcement owner chose for the public R2
custom domain. It needs an R2-scoped credential, and no workflow under
`.github/workflows/` holds a Cloudflare credential, so it runs as a
release step performed by an operator (step 9 of
[`docs/release.md`](docs/release.md)'s sprint cycle). It is
status-only (verdict, counts, reason codes — never an object key, a key
fragment, a credential or a raw CLI error) and fail-closed: anything it
cannot decide exits non-zero. Decision:
[`quality/profile.yaml`](quality/profile.yaml) の `r2_media_key_set_audit`。
Operator reference:
[`docs/runbook/data/r2-media-key-set-audit.md`](docs/runbook/data/r2-media-key-set-audit.md).

A third gate is deliberately **not** in the three entry points, and is
not a CI step either: the operator MFA confirmation audit (Issue #469,
`pnpm run check:operator-mfa`). It reads one local JSON ledger
(`quality/ledgers/mfa-ledger.json`) in which the operator records the
date they last verified 2FA / Passkey on the GitHub, Cloudflare,
Infisical and registrar accounts, and classifies each service as
`confirmed` / `unconfirmed` / `stale` / `missing` (ledger verdict
`OK` / `OUTSTANDING` / `UNDECIDABLE`, exit 0 / 1 / 2). It holds no
credential, calls no provider and touches no binding — the four account
states are not observable from a Worker, so what the gate audits is the
**record**, not the account. The ledger schema has no field for an
account identifier, an identifier-shaped key is `UNDECIDABLE`, and both
the ledger and the rendered report go through a status-only anonymization
guard. It stays out of `validate:*` because the shipped ledger is
unconfirmed until the owner fills it in (a CI step would be permanently
red for a condition only the owner can resolve). Decision:
[`quality/profile.yaml`](quality/profile.yaml) の `operator_mfa_audit`。
Operator reference:
[`docs/runbook/secrets/mfa-verification.md`](docs/runbook/secrets/mfa-verification.md).

A fourth gate is deliberately **not** in the three entry points, but is
a CI step: the public Japanese copy editorial approval gate (Issue
#506, `pnpm run copy:approval:check`). It judges a **diff** — the
Japanese text a pull request changed in a public copy surface
(`quality/text/editorial-surfaces.json`) — against the owner approval
records in `quality/text/editorial-approvals.json`, and it runs as the
`Copy editorial evidence (pending owner review is advisory)` step of the
`validate` job on `pull_request` events. `validate:fast` is an offline,
repository-state gate by contract, and a diff only exists against a base
branch, so the gate is a pull-request gate rather than a release gate.
Its verdicts are `pass` / `fail` (a review was recorded and it says no) /
`not run` (NEEDS REVIEW — no owner decision is recorded) / `not
applicable` (no public Japanese copy changed); the editing aid's output
is evidence and never approves anything on its own. In the required PR
step (Issue #761) the `not run` verdict is **advisory**: it emits a CI
warning and exits 0 so integration validation and Playwright E2E are not
blocked by a missing owner comment. The default CLI invocation stays
strict (exit 1), an explicit rejection or an inconsistent record still
fails, and an unreadable diff still fails closed. The advisory mode
never manufactures an owner decision — a record nobody confirmed stays
`agent-recorded / unconfirmed`. Decision:
[`quality/profile.yaml`](quality/profile.yaml) の `copy_editorial_approval`。
Operator reference:
[`docs/runbook/review/copy-editorial-approval.md`](docs/runbook/review/copy-editorial-approval.md).

Local agent and GitHub Actions invoke the same entry points. Do not
hide validation logic inside workflow YAML. Coverage thresholds are
**not** enforced at 0.1.0; that decision is in ADR-0007.

## 6. Sprint workflow

- A weekly sprint targets one minor release. Each version has one
  `release-x-y-z` branch. Independent patches need not wait for the
  weekly release (see [Patch releases](docs/release.md#patch-releases)).
- **Cutting `release-x-y-z` includes setting `package.json#version`
  to `x.y.z` in the same step.** `version:check` derives the
  expected version from the branch name and fails the whole
  `validate` job on a mismatch, so a release branch whose
  `package.json#version` still carries the previous sprint's
  number is red from its very first commit until it is bumped.
  This is option 1 + option 2 of Issue #253: the bump lands on
  the branch that needs it (rather than being deferred to a
  later ticket), **and** the cutting step itself now states the
  requirement so the next branch does not repeat it. The gate
  stays strict — a release-branch mismatch is an error, never
  a warning.
- Ticket branch is the Issue number only (`123`). No `issue/` prefix,
  no slug.
- 1 top-level Issue = 1 ticket branch = 1 ticket PR.
- Independent ticket PR base = `release-x-y-z`.
- Stacked dependent ticket PR base = immediate predecessor branch.
- All ticket branches start with: create branch → first meaningful
  commit → push to canonical remote → verify remote head SHA → open
  Draft PR → set linked Issue / assignee / reviewer / labels / target
  release / stack context.
- An active durable ticket branch without a Draft PR is a **bug**,
  not a normal state.
- `main` is the released source state. Only `release-x-y-z → main`
  PRs update `main` (and only when `main` protection / ruleset
  allows it).
- Stack landing: ticket Done = landed on target release trunk, not
  merely merged into an intermediate predecessor branch.
- **Release PR merge human gate**: agents MAY create and update the
  release PR, run validation, and report release readiness. Agents
  MUST NOT merge the release PR, push the release tag, or publish
  the GitHub Release without explicit human approval from the
  repository owner in the current interaction. "CI is green",
  "release-ready", or any pre-approved plan does NOT constitute
  merge approval. This applies even when the agent is implementing
  the rule itself (the rule cannot be tightened in a single
  autonomous pass without an interim human check). The canonical
  wording lives in
  [`docs/release.md`](docs/release.md#release-pr-merge-human-gate).
- **Ticket integration**: land ready tickets on their intended release
  branch (or immediate stack predecessor) via the verified merge wrapper
  after required checks, specialist reviews and dependency checks pass.
  No per-ticket owner approval is required. Verify every member of a
  contiguous stack before landing it. This does not authorize release
  merges, tags, publication, production writes or irreversible actions.
- See [`docs/release.md`](docs/release.md) for the full procedure.

### Issue closure requires evidence (Issue #741)

- **Closing an Issue is not the same as finishing it.** An Issue may be
  closed only when its **own acceptance criteria** are met, or when its
  state is recorded truthfully as *not* met (planned-unimplemented /
  partial / unassessed / deferred / rejected) **with a written reason**.
- **A merged PR, a green CI run, a written document, a release
  integration, or an agent's own report are NOT evidence** that the
  original goal was reached. Evidence is the artefact that satisfies the
  acceptance criteria, citable by repository path, PR, commit or URL.
- **Release integration is not completion.** "merged into
  `release-x-y-z`" says the change shipped, not that the goal was met.
- **The number of closed Issues is not a metric.** A sweep that closes
  many Issues at once is a defect signal. Never report Issue counts as
  progress, and never close Issues to make a backlog look tidy.
- **An agent may record what it did; it may not certify the goal.**
  A record written by an agent stays `ownerConfirmation:
  "unconfirmed"` until a traceable owner artefact (a review, an issue
  comment, a decision record) points at it. The owner may not be
  simulated, and an approval record may never be fabricated.
- Every closure the repository knows about is recorded in
  `quality/ledgers/closure/` (`meta.json` + `entries.jsonl`, an
  append-only log merged with `merge=union` — Issue #1504 split the
  single file so parallel PRs cannot conflict on it) and checked by
  `pnpm run issue:closure:check` (offline, part of `validate:fast`) and
  `pnpm run issue:closure:audit` (network, CI step). The canonical
  procedure is [`docs/runbook/review/issue-lifecycle.md`](docs/runbook/review/issue-lifecycle.md).
- Background for the rule: the 2026-10-31 sweep closed 133 Issues with
  one templated comment; the per-Issue audit is
  `docs/verification/backlog/closure-audit-2026-10-31.md` (the population
  was corrected from 132 to 133 on 2026-11-02 — see
  `docs/verification/backlog/closure-population-correction-2026-11-02.md`).

## 7. Recovery

Native session resume is an optimisation. Canonical recovery is from
durable project state:

- GitHub Issue + Project (status, target release, dependencies).
- Ticket branch, remote head SHA, Draft / Ready PR.
- Stack predecessor identity + exact predecessor SHA when stacked.
- Repository-controlled design / ADR / Skills / docs.
- Immutable worker / subagent results.

Active durable ticket branches must always have a published remote
head + Draft PR. Release branches are the only exception, and only
while they are zero-diff against `main`. Apply the recovery procedure
from the agent-recovery Skill; section 6 governs integration authority.

The primary checkout (`~/work/my-web-2026`) is shared by concurrent
agent sessions. Never switch its branch (or stash / reset / clean it)
while another session may hold uncommitted work — a branch switch
silently discards that state. Parallel work belongs in a dedicated
`git worktree` (e.g. `~/work/my-web-2026-<ticket>`); treat the shared
checkout's current branch as someone else's workspace. The
`worktree-workflow` Skill (§10) holds the mechanics.

Worktrees are owned by the session that created them. Never delete,
`git worktree remove`, or `rm -rf` a `my-web-2026-*` worktree that
another session may still be using — merged ticket branches do not
mean the worktree is abandoned, and uncommitted review state lives
only on disk. Remove a worktree only after its owning session has
confirmed the work landed (or explicitly abandoned it), prefer
`git worktree remove` over `rm -rf` so git refuses dirty trees, and
use `git worktree lock` for long-lived review worktrees. Bulk
cleanup scripts must never pattern-match `~/work/my-web-2026-*`.

## 8. Decision precedence

For any judgement call, follow:

1. project-wide policy / canonical architecture / this `AGENTS.md`
2. design / specification / explicit task instruction
3. coherent existing implementation
4. current official framework / runtime / SDK guidance
5. established ecosystem convention
6. local best judgment

Do not escalate a question whose answer is uniquely determined by the
precedence. Do escalate when the call affects product semantics,
public contracts, security, privacy, cost, release scope, or
external contracts.

## 9. Localised project state

- `.tmp/` — ephemeral verification artefacts. Gitignored.
- `.reference/` — external reference clones. Gitignored. Use
  `git clone <url> .reference/<name>` for short-lived research.
- `Containerfile` — when a custom container definition is added.
  Foundation release does not need one.

## 10. Available skills (progressive disclosure)

Read a Skill only when the task actually requires it.

### Agent Skills — external install + lock (Issue #1624, ADR-0027)

Agent Skills are **external dependencies, not repository content**. The
tracked `skills/` vendoring tree and its manual-fork model were removed;
the adopted set is recorded in [`skills-lock.json`](skills-lock.json)
and restored on demand:

- **Installed location**: `.agents/skills/<name>/SKILL.md` — gitignored;
  the skills CLI also manages the `.claude/skills/<name>` symlink.
  Never commit installed copies and never edit them in place — fixes go
  to the upstream repository.
- **The lock is the only provenance record.** Each entry carries the
  upstream `source`, the 40-hex **commit SHA** (plus `ref` where the
  entry is pinned) and a `computedHash` over the installed files.
  Entries are written ONLY by the skills CLI
  (`bunx skills add <source>@<ref> --skill <name> --gitignore`) —
  no hand-written hashes.
- **Restore** (fresh clone / CI):
  `bunx skills install --frozen-lockfile`. A checkout without the
  installed copies is a valid state (the paths are gitignored); the
  references below still hold.
- **Gate**: `pnpm run skills:lock:check` (a `validate:fast`
  component). It rejects a tracked `skills/<name>/` revival, an edited
  installed copy, and lock entries without real provenance.
- **Adoption criteria**: the installed `skill-selection` Skill
  (upstream [rebuildup/aude-skills](https://github.com/rebuildup/aude-skills/blob/v0.20.1/skills/skill-selection/SKILL.md))
  and its placement contract in `onboarding` §2 — one owner per
  capability, no duplicate responsibility, no router skills, external
  skills installed with `--gitignore`. Tracking the latest official
  release is the default; explicit pins only for the documented holds
  below. Adopted upstream relative links may point at skills this
  repository does not install (e.g. `interaction-state`); that is an
  upstream content question, not a local edit.

**Held pins** — historical rationale as of 2026-12-24 (Issue #1624).
Review upstream changes separately before updating the lock. The current
ticket and release rules in section 6 govern regardless of historical pin
reasons:

| Skill | Held at | Reason |
| --- | --- | --- |
| `agent-recovery`, `onboarding` | aude-skills `0.1.1` | grant autonomous Ready-ticket landing and Issue close during recovery — the previous contract required explicit authorization for every merge |
| `sandbox-runtime`, `policy-evaluation` | aude-skills `0.1.1` | written against upstream `constitution/` / 9-level-precedence vocabulary this repository does not have (§8 is the local contract) |
| `engineering-decisions` | aude-skills `0.1.1` | newer versions add a 9-level precedence list and an autonomous ticket-class landing clause that conflicted with the previous contract |
| `parallel-orchestration` | aude-skills `3d9f69a` | newer versions add an autonomous ticket-landing clause plus `organization/` references this repository does not adopt |
| `worktree-workflow` | aude-skills `88203fc5` | upstream assumes a Rust/Cargo toolchain this repository does not have and carries autonomous-landing wording |

**Deliberate special cases**:

- `interaction-states` is pinned to design-skills `06bb4b14` — the
  commit before upstream **deleted** the skill (`6c2acf5`, 2026-09-17).
  It is the 234-line component-state document (hover / focus / pressed /
  selected / disabled semantics) that `touch-interface`,
  `dark-mode-design` and `keyboard-interface` still reference. It is
  NOT upstream's current `interaction-state` (a different, later,
  experimental state-graph document). **Owner decision: OPEN** — keep
  this variant (current) or re-import upstream's `interaction-state`
  and re-point those references. The pinned text still contains one
  upstream-internal dangling reference (`references/states.md`); that
  fix belongs upstream.
- `github-delivery` is **dropped** (Issue #1624). Its local fork owned
  this repository's merge-authorization rules; they now live
  canonically in §6 and
  [`docs/release.md`](docs/release.md#release-pr-merge-human-gate).
  The upstream skill itself is **not adopted**: it grants autonomous
  ticket-class PR landing and routes planning through Linear, which
  would silently widen agent merge authority against §6 / §7.
- `quality-gate` is **dropped** (Issue #1624). The local fork's live
  sections (§17–§20) restated AGENTS.md §5; the executable SoT for the
  quality gates is [`quality/profile.yaml`](quality/profile.yaml).
- `herdr-runtime` (v0.20.1) is adopted verbatim; its former local
  adaptation is root contract: canonical state is the GitHub Issue /
  PR / branch (§6 / §7) and authority is §6 / §8 — a Herdr pane,
  workspace or agent name is a transient reference, never a durable
  task identity, and a pane that looks done is not Done. Native
  subagents are the default; promote work to a Herdr Worker only when
  an independent mutable workspace / lifecycle genuinely exists. No
  silent provider fallback in `herdr agent start --kind`.
- Declined upstream skills: `linear-release-control` (conflicts with
  §7's GitHub-Projects SoT), `orca-frontend`, `idea-discovery`,
  `supervisor-boundary`, and `GoogleChrome/modern-web-guidance`
  (runtime-fetched content cannot be locked). Evaluations: ADR-0021,
  Issues #1271 / #1275.

Upstreams and current lock refs: `rebuildup/aude-skills` — current
generation at **v0.20.1**, holds above; `rebuildup/design-skills` at
**v0.7.1**; `rebuildup/writing-skills` at `15b4c08`;
`cloudflare/skills` at `632f781`; `mattpocock/skills` at **v1.3.2**.
To take an upstream change: `bunx skills check`, review the diff in a
PR, land it as its own ticket, and re-check the §3 / §6 / §7 invariants
it touches. Update `skills-lock.json` only through the skills CLI.

Skills are named in the tables below; every named Skill is installed at
`.agents/skills/<name>/SKILL.md` after
`bunx skills install --frozen-lockfile`.

### Sprint / delivery

| Skill | Purpose |
| --- | --- |
| `parallel-orchestration` | multi-agent / stacked PR |
| `onboarding` | fresh contributor / fresh agent |
| `agent-delivery-estimation` | release / roadmap forecasting |
| `skill-selection` | aude-skills / external Skill selection |

### Quality / evaluation

| Skill | Purpose |
| --- | --- |
| `system-quality` | requirement preservation + whole-system consistency |
| `policy-evaluation` | policy / Skill change evaluation |
| `correctness-assurance` | invariant → minimal guarantee mapping |
| `security-maintenance` | framework advisory workflow |
| `security-audit` | proactive unknown-defect exploration |
| `secrets-management` | Infisical secret lifecycle |

### Engineering / design

| Skill | Purpose |
| --- | --- |
| `engineering-decisions` | decision precedence |
| `design-refinement` | pre-implementation design refinement |
| `code-naming` | symbol / file / directory naming |
| `diagnosing-bugs` | tight feedback-loop debugging |
| `tdd` | red → green test-first slices |

### Runtime / recovery

| Skill | Purpose |
| --- | --- |
| `debug-execution` | non-intrusive debug / GUI observation routes |
| `resource-efficiency` | resource-conscious execution / artifact hygiene |
| `herdr-runtime` | Herdr as an optional Supervisor / session runtime |
| `sandbox-runtime` | per-worker isolated runtime |
| `worktree-workflow` | Worktrunk / git worktree mechanics |
| `agent-recovery` | durable recovery |
| `cf-cli` | Cloudflare `cf` CLI surface |
| `workers-best-practices` | Workers runtime/config review |

### Communication

| Skill | Purpose |
| --- | --- |
| `writing-discipline` | reader-facing prose pipeline |
| `natural-japanese` | natural Japanese prose layer on writing-discipline |
| `interaction-discipline` | active-work interaction discipline |
| `skill-authoring` | creating / updating Agent Skills |

### Design (general-purpose)

Web fundamentals / design-layout / animation-interaction の汎用 Skills。
Vendor-specific design system / media production 系は含まない
(`design-skills` upstream から選抜; release-0-3-0 時点で 25 件、
Issue #1275 で v0.7.1 の候補を再評価し 9 件追加して 34 件;
現在の pin は **v0.7.1**)。

| Skill | Purpose |
| --- | --- |
| `design-intent` | DESIGN-BRIEF 起点の design direction |
| `color-system` | semantic color roles, light/dark |
| `typesetting` | text rhythm, mixed-script, hierarchy |
| `layout-system` | Marketing / Dashboard / Application / Swiss |
| `composition-review` | 完成画面の構図監査 (L-C、ADR-0023) |
| `responsive-design` | fluid / container query / breakpoint |
| `interaction-states` | hover / focus / pressed / loading 等 state |
| `navigation-design` | navigation model 選定 |
| `iconography-system` | icon family 設計 |
| `motion-system` | Marketing / Product UI / Navigation motion |
| `motion-audit` | 既存 UI の motion 調査 |
| `motion-implement` | motion 実装 |
| `motion-review` | motion review |
| `token-audit` | Panda CSS semantic-tokens 監査 |
| `document-design` | long-form paginated docs |
| `diagram-design` | architecture / process diagram |
| `dark-mode-design` | dark appearance 設計 |
| `content-design` | product / service content |
| `form-design` | form flow 設計 |
| `table-design` | table / data grid |
| `accessibility-audit` | accessibility 監査・修正 |
| `cognitive-accessibility` | 認知・学習障害への design |
| `inclusive-design` | exclusion 検出 + 多様な参加経路 |
| `high-contrast-design` | high-contrast / forced-colors |
| `touch-interface` | touch / coarse-pointer interaction |
| `keyboard-interface` | keyboard interaction model |
| `visual-hierarchy` | cross-channel priority system (position / type / contrast / grouping) |
| `visual-review` | rendered-UI review: screenshots, baselines, bounded rerender (Issue #1275) |
| `design-review-routing` | who reviews what: agent / deterministic / independent / human (Issue #1275) |
| `information-density` | task-appropriate density without shrinking everything (Issue #1275) |
| `numeric-typography` | numbers as a first-class reading/comparison surface (Issue #1275) |
| `ui-primitive-architecture` | which controls become shared primitives vs feature-local (Issue #1275) |
| `design-system-enforcement` | drift prevention via component/token contracts + focused checks (Issue #1275) |
| `design-discipline` | meaning-first redesign of 2D visual artifacts before generating (Issue #1275) |
| `reduced-motion-design` | preserve task meaning while reducing non-essential motion (Issue #1275) |

Architecture docs (`docs/architecture.md`), development docs
(`docs/development.md`), and release docs (`docs/release.md`) are the
canonical entry points for human contributors.

## 11. Out-of-scope at 0.1.0 (do not start)

- Product feature work (portfolio, content, activity, etc.)
- Tools submodule integration
- Webhook platform (beyond the `/webhooks/*` boundary contract)
- Personal Dashboard
- Multiple Workers / microservice split
- Coverage thresholds
- ESLint / Oxlint (Biome is sufficient at 0.1.0)

These are 0.2.0 / 0.3.0 work. The 0.1.0 goal is the foundation
release, not the feature release.

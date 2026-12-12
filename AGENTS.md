# AGENTS.md — my-web-2026 root agent contract

This file is the **always-on** root contract for AI agents working on
my-web-2026. It contains only the invariants that apply on every
session. Domain-specific workflows are in `skills/<skill>/SKILL.md`.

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
  `wrangler`).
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
- Package manager: pnpm 12.3.x. **Bun is not the default.** Do not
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
  `test/contract/analytics/admin-path.test.ts` pins the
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
  Issue #811): the owner decides what is published, and the repository
  states what it knows on two axes — `evidenceStatus` (`reviewed` /
  `unreviewed` / `provider-terms` / `inconsistent`) and `publication`.
  An `unreviewed` asset is published when the owner says so, and the
  public surface MUST show that it is unreviewed. The gate is
  fail-visible, not fail-open: the state itself is not an error, but
  HIDING it is (`L022`, checked against the disclosure declared in
  `quality/licensing/license-publication.json`). Rights records
  are never fabricated to make a gate quiet.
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
(Issue #43); `BETTER_AUTH_URL=https://rebuildup.dev` and the
`routes[]` binding for the bare hostname live in the companion
file `wrangler.production.jsonc`. Production delivery is owned by Cloudflare
Workers Builds: pushes to `main` run the configured Cloudflare build command
and production deploy command. GitHub Actions owns validation and the
production-smoke workflow only (operator-triggered, plus a daily scheduled
pass — Issue #733 V-4); it must not deploy production. The local
`pnpm run deploy:production` command is a recovery/debugging fallback. The
companion file exists because
declaring `env.production` inside `wrangler.jsonc` causes wrangler
4.x typegen to narrow `Env` to env-scoped bindings, breaking
every `env.DB` / `env.MEDIA` call site. The `*.workers.dev` URL is
debug / infrastructure only — never referenced as canonical in
ADRs, READMEs, user-facing copy, or example URLs.

### Runtime secret SoT + production release handshake

Runtime secret **values** live in Infisical. The Wrangler configuration
declares only the **names** (see `wrangler.jsonc#secrets.required` and
its `wrangler.production.jsonc` mirror). The canonical production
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
- The companion `wrangler.production.jsonc` `secrets.required` block
  header distinguishes the source-controlled desired contract from
  the live Worker binding state during the Phase B window.

### Agent invariant: no value-listing of real secrets

Agents MUST NOT execute value-listing commands against real
environments. The originating incident (Issue #139, 2026-09-28) was
an `infisical secrets --env=dev --path=/` invocation whose plaintext
output was rendered into agent transcript, exposing four production
credentials. The same anti-pattern includes (non-exhaustive):

- `infisical secrets list ...` / `infisical secrets --env=... --path=...`
  / `infisical secrets get <name> --plain` (real value surfaces to
  stdout).
- `wrangler secret:list --format pretty` or any wrangler secret
  subcommand that exposes values (Wrangler exposes names only via
  `wrangler secret list --format json`; the agent must rely on the
  name-only contract).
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
  (`bundle:budget:check`, Issue #482) + default/production Wrangler
  dry-runs + `lint:ci` (actionlint 1.7.12, downloaded by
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
  SHA runs the full `validate:integration` leg and produces the
  attested bytes the release procedure consumes; the release PR
  (`release-* → main`) and pushes to `main` run the same leg.
- **Playwright E2E / viewport / compat**: the release PR, PRs
  labelled `ui-change`, pushes to `main`, and `workflow_dispatch`.
  They are not part of the local `validate:release` command.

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
[`quality/profile.yaml`](quality/profile.yaml#r2_media_key_set_audit).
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
[`quality/profile.yaml`](quality/profile.yaml#operator_mfa_audit).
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
[`quality/profile.yaml`](quality/profile.yaml#copy_editorial_approval).
Operator reference:
[`docs/runbook/review/copy-editorial-approval.md`](docs/runbook/review/copy-editorial-approval.md).

Local agent and GitHub Actions invoke the same entry points. Do not
hide validation logic inside workflow YAML. Coverage thresholds are
**not** enforced at 0.1.0; that decision is in ADR-0007.

## 6. Sprint workflow

- One sprint = one week = one target semantic version = one
  release branch `release-x-y-z`.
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
  autonomous pass without an interim human check). See
  `skills/github-delivery/SKILL.md` for the canonical wording and
  scope.
- See `skills/github-delivery/SKILL.md` for the full procedure.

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
  `quality/ledgers/closure-ledger.json` and checked by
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
while they are zero-diff against `main`. See
`skills/agent-recovery/SKILL.md`.

The primary checkout (`~/work/my-web-2026`) is shared by concurrent
agent sessions. Never switch its branch (or stash / reset / clean it)
while another session may hold uncommitted work — a branch switch
silently discards that state. Parallel work belongs in a dedicated
`git worktree` (e.g. `~/work/my-web-2026-<ticket>`); treat the shared
checkout's current branch as someone else's workspace. See
`skills/worktree-workflow/SKILL.md`.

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

### Vendoring — do not sync mechanically (Issue #647)

`skills/` holds **manual vendored copies** tracked by
[`skills-lock.json`](skills-lock.json). The lock records each skill's
upstream `source` / `ref` / `skillPath` and the local directory hash;
it is provenance and drift evidence, not permission to sync
mechanically. Vendored skills keep the upstream support files they
ship: design skills keep `references/`, and `cf-cli`,
`workers-best-practices`, `diagnosing-bugs`, `tdd`, and
`security-audit` keep `references/` / `scripts/` / schema files.
Upstreams:

- `rebuildup/aude-skills` (formerly `rebuildup/project-init`) —
  delivery / quality / runtime / agent environment skills. The refreshed
  `skill-selection`, `system-quality`, `code-naming`, and
  `debug-execution` copies are pinned to **v0.17.1**
  (`a62e7fe6925d562abbb9c050d168265e5b6a9a3f`); other current-generation
  and intentionally forked skills keep their separately recorded refs;
  `secrets-management` and `security-maintenance` are byte-identical
  across v0.9.0→v0.14.1 so their lock `ref` reads v0.14.1, and
  `agent-delivery-estimation` / `correctness-assurance` were re-synced
  to v0.14.1 on 2026-11-29 with two upstream-URL link adaptations (see
  the fork table). Deliberately pinned or forked variants keep older
  `0.1.1` / commit-SHA provenance (see the fork table).
- `rebuildup/design-skills` — design skills, pinned to **v0.7.1**
  (`5ca210a1b8a72ec3857a50caf7f25971b1b111b6`, upstream merge of
  `release-0-7-1`); every vendored copy is
  byte-identical to that tag except the documented forks below.
- `rebuildup/writing-skills` — `writing-discipline`, `skill-authoring`,
  and `natural-japanese`, pinned to `43fecf5` (`release-0-5-0` merge
  head; the repository has no tags).
- `cloudflare/skills` — `cf-cli`, `workers-best-practices`, pinned to
  `ff191de`.
- `mattpocock/skills` — `diagnosing-bugs`, `tdd`, pinned to `6f7f783`.

This repository keeps `AGENTS.md` + `docs/adr/` as its agent contract
and decision history. It does **not** copy project-init's
`constitution/` / `organization/` tree: those upstream ADR numbers
collide with this repository's own `docs/adr/ADR-0001`…`ADR-0020`, and
the upstream release profile's Linear planning / autonomous ticket
landing defaults conflict with §6–§7. The equivalent guarantees are
recorded locally in ADR-0007 / ADR-0008 / ADR-0015 and the fork table
below; see ADR-0021 for the materialization decision.

**Running `npx skills update` (or `bunx skills update`) over the whole
directory is forbidden.** The following are **intentionally forked**,
and a blanket sync would silently reverse a project decision or break a
canonical link:

| Skill | Why it is forked |
| --- | --- |
| `github-delivery` | Owns the **all-merges-need-explicit-authorization** rule (§6) and the `Release PR merge human gate (canonical rule)` heading. `docs/release.md` and `docs/runbook/ci/sbom.md` anchor to that heading — upstream deleted it, and `scripts/check-content/links.mjs` excludes `skills/**`, so a broken anchor would not be caught. Upstream also grants *autonomous ticket-PR landing*, which would widen agent merge authority, and routes planning through Linear rather than the GitHub Projects SoT that §7 declares. **Issue #741 adds a third local divergence**: the Done criteria and the bulk-landing clause now require per-issue acceptance-criteria **evidence** before an Issue is closed (`docs/runbook/review/issue-lifecycle.md`). The 2026-10-31 sweep happened because the pre-amendment skill made "landed on the release trunk → close the Issue" a step with no evidence step, so a blanket sync would restore the rule that caused the incident. The vendored base is upstream commit `14ce6d7f` (2026-09-12, ancestor of `0.1.1`) plus the local divergences above — re-verified 2026-11-29 (Issue #1291); `v0.14.1` still routes planning through Linear and grants autonomous ticket-PR landing, so the hold continues. The `v0.14.2` one-line change (repair main protection/ruleset only when the request itself includes configuration changes; investigation/proposal reports state and diff instead) was ported into the local text on 2026-11-30 — it does not touch the divergences above. |
| `worktree-workflow` | The vendored `SKILL.md` is **byte-identical to upstream commit `88203fc5`** (2026-09-13, an ancestor of tag `0.1.1`); there is no local content edit — the pin itself is the fork. Re-verified against `v0.14.1` (2026-11-29, Issue #1291): upstream's additions assume a Rust/Cargo build this repository does not have and carry autonomous-landing wording, so the hold continues. |
| `engineering-decisions` | Not a content fork — the vendored file is **byte-identical to upstream tag `0.1.1`** (re-verified 2026-11-29, Issue #1291; the earlier "wording differs" note was stale). Held at `0.1.1` because `v0.14.1` introduces a 9-level precedence list (Constitution / Operating Model / Practice / ADR-0027 concepts this repository does not have, so §8 would have to change in the same commit) and a "ticket-class は自律 landing" clause that conflicts with §6's explicit-authorization rule. |
| `quality-gate` | The local file is upstream project-init 0.1.1 **minus** `## 7.1 Delivery-estimation integration` and **plus** four local-only sections that exist in no upstream release or branch tip: `## 17. Dependency / static-analysis goals`, `## 18. UI information architecture gate`, `## 19. Rendered UI verification`, `## 20. Build / container / deliverable verification`. Those local sections are the rules this repository's own `quality/profile.yaml` fast gate implements (`knip:check` ↔ §17, rendered-UI verification ↔ §19, build / deliverable verification ↔ §20), so a blanket sync would delete live local gates and re-add a section this repository does not use. **Owner decision: OPEN** — keep the local variant, or re-sync to upstream. |
| `parallel-orchestration`, `policy-evaluation` | Content sync deferred — see Issue #647. Re-verified 2026-11-29 (Issue #1291): `parallel-orchestration` is verbatim upstream commit `3d9f69a` (2026-09-13, ancestor of `0.1.1`); its `v0.14.1` text adds an autonomous ticket-landing clause plus `organization/` / `templates/agent-routing/` references this repository does not vendor, so the hold continues. `policy-evaluation` remains byte-identical to tag `0.1.1`. |
| `agent-recovery`, `onboarding`, `sandbox-runtime` | Byte-identical to aude-skills tag `0.1.1`. Re-verified against `v0.14.1` (2026-11-29, Issue #1291): the conflicts still stand — `agent-recovery` / `onboarding` grant autonomous Ready-ticket landing and Issue close during recovery, `sandbox-runtime` is written against upstream `constitution/` / ADR-0020 vocabulary this repository does not have. Re-sync requires a local adaptation pass, not a blanket copy. |
| `agent-delivery-estimation`, `correctness-assurance` | Re-synced to aude-skills `v0.14.1` on 2026-11-29 (Issue #1291). The upstream text's new sibling references do not exist in this repository's vendored set, so two links were repointed to pinned upstream URLs instead of shipping dangling pointers: `agent-delivery-estimation` links `adaptive-release-batching.md` and names `scripts/delivery-status/delivery-status.mts` as upstream `rebuildup/aude-skills@v0.14.1` (未 vendor); `correctness-assurance` links `gate-honesty.md` the same way. Its `metadata.requires-skills: system-quality` and `../system-quality/SKILL.md` link resolve — `system-quality` is vendored. If the referenced upstream files are ever vendored, restore the relative links. |
| `skill-selection` | Re-synced to aude-skills `v0.17.1` on 2026-12-12. The local copy uses `pnpm dlx` rather than Bun, points at this repository's installed sibling skills, and retains the project-specific `references/domain-candidates.md` with release-resolution evidence and local adoption constraints. |
| `system-quality` | Re-synced to aude-skills `v0.17.1` on 2026-12-12. Relative sibling links resolve to this repository's selected `code-naming`, `quality-gate`, `policy-evaluation`, and `correctness-assurance` copies; the existing local reference and script files were preserved and checked. |
| `code-naming` | Re-synced to aude-skills `v0.17.1` on 2026-12-12. The upstream `onboarding` placement reference is adapted to this repository's `AGENTS.md` architecture / workspace rules and `~/.config/dotfiles/workspace-policy.md`; the incompatible upstream onboarding skill remains forked at `0.1.1`. |
| `debug-execution` | Re-synced to aude-skills `v0.17.1` on 2026-12-12 with the complete upstream support references. Project-local links point to installed `quality-gate`, `sandbox-runtime`, `skill-selection`, and the `.tmp/` artifact contract in §9. |
| `form-design`, `motion-system` | Edited in this repository to stop cross-referencing upstream's `interaction-state`: `form-design` drops the single line that points at it, `motion-system` drops its whole `### Interaction-state boundary` section. Re-verified at design-skills `v0.7.1` (2026-11-29, Issue #1291): the divergence is unchanged — the local files differ from `v0.7.1` by exactly those dropped references and nothing else. |
| `interaction-states` | The local file is upstream design-skills' `interaction-states` **as it existed before upstream deleted it** in `6c2acf5` (2026-09-17, "remove duplicate interaction-states skill"); it was imported verbatim (commit `2a7460a6`). It is **not** a rename of upstream's current `interaction-state` — that is a different, later, "experimental" state-graph document (344 lines), while the local file is the 234-line component-state document (hover / focus / pressed / selected / disabled semantics) that `skills/touch-interface/SKILL.md:24`, `skills/dark-mode-design/SKILL.md:158` and `skills/keyboard-interface/SKILL.md:91,179` still point at. Copying upstream's current `interaction-state` over it would silently replace a different scope under the same name. **Owner decision: OPEN** — keep the deleted upstream variant, or re-import upstream's current `interaction-state` and re-point those references. **2026-11-29 (Issue #1291)**: one local edit was added on top of the verbatim import — workflow step 3 no longer links `./references/states.md`, a file that never existed upstream or locally (dangling pointer removed). |
| `herdr-runtime` | Base identified as upstream commit `90cb2915` (2026-10-29, first tagged in `v0.10.0`) — the earlier `0.1.1` lock ref was wrong because the skill did not exist at that tag. The local file keeps the `## Local adaptation (my-web-2026)` section (canonical state = GitHub Issue / PR / branch, authority = §6 / §8, native-subagent default, no silent provider fallback), drops the `organization/execution-placement.md`-dependent Cross-device placement section, and replaces the placement link with an inline rule, because the `organization/` tree is not vendored here. `v0.14.1` adds OpenClaw/inventory-settle content on top, so re-sync requires re-applying the local adaptation, not a blanket copy. |
| `design-discipline`, `visual-review` | Single-line local edits (2026-11-29, Issue #1291) that repoint `../../docs/research/*.md` links — upstream repo-internal research docs this repository does not vendor — to pinned `design-skills@v0.7.1` blob URLs marked 未 vendor. Otherwise byte-identical to `v0.7.1`. |

Upstream aude-skills skills this repository still does **not**
vendor: `linear-release-control` (explicitly declined — it conflicts
with §7's GitHub-Projects SoT), `orca-frontend` (explicitly declined),
`idea-discovery` (situational capability, not a standing need), and
`supervisor-boundary` (no dedicated non-authoring Supervisor profile is
selected). `system-quality` was adopted on 2026-11-27 together with
the `v0.14.1` sync (`code-naming`, `design-refinement`,
`interaction-discipline`, `security-audit`, `skill-selection`), and
`natural-japanese` / the `writing-skills` re-pin
(`writing-discipline`, `skill-authoring`) landed in the same pass
(Issue #1271 / PR #1272). `resource-efficiency` was adopted and
`skill-selection` re-synced to aude-skills `v0.14.2` on 2026-11-30;
`v0.14.2` changed no other vendored skill, and the `github-delivery`
fork absorbed only the narrowed ruleset-repair clause described above.
`debug-execution` was first adopted from aude-skills `v0.15.0`
(`388d6e3`) on 2026-12-02 (Issue #1393). It was re-synced to `v0.17.1`
on 2026-12-12; the complete timeout and qualified-backend references
are present, and project-specific path / peer links are adapted above.
This was not a bulk sync. The other `v0.17.1` changes do not alter the
intentionally forked `github-delivery`, `worktree-workflow`, or other
hold decisions.

`GoogleChrome/modern-web-guidance` was evaluated and **deferred**
(2026-11-27): the skill's operative content is fetched at runtime via
`npx modern-web-guidance@latest`, so `skills-lock.json` cannot pin what
an agent actually retrieves, and a faithful vendored copy carries a
2.4 MB / 212-file `guides/` corpus that `SKILL.md` never reads locally.
Revisit if upstream ships a pinned/offline retrieval path.

To take an upstream change, diff it first, land it as its own ticket,
and re-check the §3 / §6 / §7 invariants it touches. `rebuildup/
project-init` was renamed to `rebuildup/aude-skills` on 2026-11-27
(repository ID `1328121003`, upstream Issue #212); GitHub redirects
the old slug. `skills-lock.json` `source` fields were normalized to
the canonical `rebuildup/aude-skills` slug on 2026-11-29 (Issue #1291)
— `ref` keeps the tag or commit SHA that was actually fetched, which
is the provenance that matters. The update command is
`pnpm dlx skills add rebuildup/aude-skills --skill <name> --copy` —
**not** `bunx` (§2 forbids Bun here) and **never without `--copy``
(a symlinked install is not what §10 promises readers). The CLI installs
into an **agent** skills directory (`.claude/skills/`, `.agents/skills/`,
…), not into this repository's `skills/`: treat its output as a staging
copy and diff it into `skills/<name>/` by hand. Clone the upstream into
`.reference/<name>` (§9) to diff against.

### Sprint / delivery
- `skills/github-delivery/SKILL.md` — Issue / PR / release sprint
- `skills/parallel-orchestration/SKILL.md` — multi-agent / stacked PR
- `skills/onboarding/SKILL.md` — fresh contributor / fresh agent
- `skills/agent-delivery-estimation/SKILL.md` — release / roadmap forecasting
- `skills/skill-selection/SKILL.md` — aude-skills / external Skill selection

### Quality / evaluation
- `skills/quality-gate/SKILL.md` — quality profile + change-risk
- `skills/system-quality/SKILL.md` — requirement preservation + whole-system consistency
- `skills/policy-evaluation/SKILL.md` — policy / Skill change evaluation
- `skills/correctness-assurance/SKILL.md` — invariant → minimal guarantee mapping
- `skills/security-maintenance/SKILL.md` — framework advisory workflow
- `skills/security-audit/SKILL.md` — proactive unknown-defect exploration
- `skills/secrets-management/SKILL.md` — Infisical secret lifecycle

### Engineering / design
- `skills/engineering-decisions/SKILL.md` — decision precedence
- `skills/design-refinement/SKILL.md` — pre-implementation design refinement
- `skills/code-naming/SKILL.md` — symbol / file / directory naming
- `skills/diagnosing-bugs/SKILL.md` — tight feedback-loop debugging
- `skills/tdd/SKILL.md` — red → green test-first slices

### Runtime / recovery
- `skills/debug-execution/SKILL.md` — bounded, non-intrusive debug / verification routes
- `skills/resource-efficiency/SKILL.md` — resource-conscious execution / artifact hygiene
- `skills/herdr-runtime/SKILL.md` — Herdr as an optional Supervisor / session runtime
- `skills/sandbox-runtime/SKILL.md` — per-worker isolated runtime
- `skills/worktree-workflow/SKILL.md` — Worktrunk / git worktree mechanics
- `skills/agent-recovery/SKILL.md` — durable recovery
- `skills/cf-cli/SKILL.md` — Cloudflare `cf` CLI surface
- `skills/workers-best-practices/SKILL.md` — Workers runtime/config review

When actual native macOS window behavior is materially required, also read
the official [cua-driver Skill](https://github.com/trycua/cua/tree/main/libs/cua-driver/rust/Skills/cua-driver)
under the admission rules in `skills/debug-execution/SKILL.md`. Web page
review uses the project's isolated/headless route when it preserves the
behavior under review; it does not trigger native GUI setup.

### Communication
- `skills/writing-discipline/SKILL.md` — reader-facing prose pipeline
- `skills/natural-japanese/SKILL.md` — natural Japanese prose layer on writing-discipline
- `skills/interaction-discipline/SKILL.md` — active-work interaction discipline
- `skills/skill-authoring/SKILL.md` — creating / updating Agent Skills

### Design (general-purpose)

Web fundamentals / design-layout / animation-interaction の汎用 Skills。
Vendor-specific design system / media production 系は含まない
(`design-skills` upstream から選抜; release-0-3-0 時点で 25 件、
Issue #1275 で v0.7.1 の候補を再評価し 9 件追加して 34 件;
現在の pin は **v0.7.1**)。

- `skills/design-intent/SKILL.md` — DESIGN-BRIEF 起点の design direction
- `skills/color-system/SKILL.md` — semantic color roles, light/dark
- `skills/typesetting/SKILL.md` — text rhythm, mixed-script, hierarchy
- `skills/layout-system/SKILL.md` — Marketing / Dashboard / Application / Swiss
- `skills/composition-review/SKILL.md` — 完成画面の構図監査 (L-C、ADR-0023)
- `skills/responsive-design/SKILL.md` — fluid / container query / breakpoint
- `skills/interaction-states/SKILL.md` — hover / focus / pressed / loading 等 state
- `skills/navigation-design/SKILL.md` — navigation model 選定
- `skills/iconography-system/SKILL.md` — icon family 設計
- `skills/motion-system/SKILL.md` — Marketing / Product UI / Navigation motion
- `skills/motion-audit/SKILL.md` — 既存 UI の motion 調査
- `skills/motion-implement/SKILL.md` — motion 実装
- `skills/motion-review/SKILL.md` — motion review
- `skills/token-audit/SKILL.md` — Panda CSS semantic-tokens 監査
- `skills/document-design/SKILL.md` — long-form paginated docs
- `skills/diagram-design/SKILL.md` — architecture / process diagram
- `skills/dark-mode-design/SKILL.md` — dark appearance 設計
- `skills/content-design/SKILL.md` — product / service content
- `skills/form-design/SKILL.md` — form flow 設計
- `skills/table-design/SKILL.md` — table / data grid
- `skills/accessibility-audit/SKILL.md` — accessibility 監査・修正
- `skills/cognitive-accessibility/SKILL.md` — 認知・学習障害への design
- `skills/inclusive-design/SKILL.md` — exclusion 検出 + 多様な参加経路
- `skills/high-contrast-design/SKILL.md` — high-contrast / forced-colors
- `skills/touch-interface/SKILL.md` — touch / coarse-pointer interaction
- `skills/keyboard-interface/SKILL.md` — keyboard interaction model
- `skills/visual-hierarchy/SKILL.md` — cross-channel priority system (position / type / contrast / grouping)
- `skills/visual-review/SKILL.md` — rendered-UI review: screenshots, baselines, bounded rerender (Issue #1275)
- `skills/design-review-routing/SKILL.md` — who reviews what: agent / deterministic / independent / human (Issue #1275)
- `skills/information-density/SKILL.md` — task-appropriate density without shrinking everything (Issue #1275)
- `skills/numeric-typography/SKILL.md` — numbers as a first-class reading/comparison surface (Issue #1275)
- `skills/ui-primitive-architecture/SKILL.md` — which controls become shared primitives vs feature-local (Issue #1275)
- `skills/design-system-enforcement/SKILL.md` — drift prevention via component/token contracts + focused checks (Issue #1275)
- `skills/design-discipline/SKILL.md` — meaning-first redesign of 2D visual artifacts before generating (Issue #1275)
- `skills/reduced-motion-design/SKILL.md` — preserve task meaning while reducing non-essential motion (Issue #1275)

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

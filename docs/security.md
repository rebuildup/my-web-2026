# Security

> my-web-2026 security policy and current controls.

## Reporting vulnerabilities

- Open a GitHub Issue tagged `security`, target a release.
- Implement the fix in a normal ticket branch
  (`<issue-number>`) or a patch release branch.
- Run `pnpm run validate:release`.
- Land via the canonical release PR flow.

The full procedure — intake, P0-P3 triage, fixture-only reproduction,
regression test, release gate, and the publication decision — is
[`docs/runbook/review/security-disclosure.md`](runbook/review/security-disclosure.md),
and its machine-readable half (stages, priority rules, required operator
duties, forbidden operations) is
[`quality/security/disclosure.json`](../quality/security/disclosure.json).
That gate (`pnpm run security:disclosure:check`) simulates the flow over
committed fixtures and proves the runbook and the ledger still describe
each other; it decides nothing about a real report, and it prints
verdicts and reason codes only, never a reported value.

For urgent / out-of-band reports (live site exploitation, credential
leaks), contact the maintainer directly via the channel listed in
`CODEOWNERS` / repository Settings → Code security before opening a
public Issue. If you find a leaked credential, assume it is
compromised: revoke and rotate immediately. Do not wait for the
patch release.

`/.well-known/security.txt` is **not published yet** (Issue #468): the
endpoint answers `404` until an owner approves a reporting channel this
project actually monitors, and the repository publishes no address to
put in it. The delivery mechanism, the RFC 9116 validation and the
expiry gate are complete — see
[`docs/security/well-known.md`](security/well-known.md) for the
approval procedure and the rules a published document must satisfy.

## CSRF

The Worker serves two mutation layers, and **each layer owns a
different CSRF check**. `src/server.ts` dispatches by path prefix
*before* the TanStack Start handler runs, so anything under the
external boundary prefixes never reaches the framework middleware —
which is why the two cannot be one mechanism.

| Layer                            | Owner                                         | Applies to                                      |
| -------------------------------- | --------------------------------------------- | ----------------------------------------------- |
| TanStack Start server functions  | **framework default** CSRF middleware          | `/_serverFn/*` (`handlerType === 'serverFn'`)   |
| Hono external boundary           | `csrfGuard` (`src/http/middleware/csrf.ts`)   | `/api/v1/*` unsafe methods                      |
| `/api/v1/auth/*`                 | Better Auth (`trustedOrigins` + form CSRF)     | cookie-carrying writes                          |

### TanStack Start layer (default middleware)

`createStartHandler` installs
`createCsrfMiddleware({ filter: (ctx) => ctx.handlerType === 'serverFn' })`
**only while no custom `startInstance` exists**. `src/start.ts` is
intentionally absent: adding one would replace the default middleware
with whatever that file declares and leave every server-function
mutation unprotected, with no production warning. AGENTS.md §2
requires an ADR before that happens.

### Hono boundary layer (`csrfGuard`)

ADR-0002 §1/§2 split the Worker into two layers, so the external
boundary never reaches the framework middleware and therefore owes its
write methods their own origin check (that obligation is inferred
from the split, not quoted from the ADR; whether it deserves its own
ADR is an open owner decision). `csrfGuard` implements it for unsafe
methods (`POST` / `PUT` / `PATCH` / `DELETE`) under `/api/v1/*`:

1. Safe methods are **never** checked — the boundary exposes no
   state-changing `GET`.
2. `Sec-Fetch-Site` present → must be `same-origin`.
3. Else `Origin` present → must equal the request origin
   (`Origin: null` is never same-origin).
4. Else `Referer` present → must be same-origin, with a delimiter
   check so `https://host.evil.example` cannot pass.
5. Else → **rejected**. Fail-closed, matching the framework default
   (`allowRequestsWithoutOriginCheck: false`).

A refusal is `403` with a stable body and no caller-supplied value in
it:

```json
{ "error": "csrf_rejected", "reason": "cross_site_fetch_metadata" }
```

`reason` is one of `cross_site_fetch_metadata`, `origin_mismatch`,
`referer_mismatch`, `origin_check_missing`. It names the header that
failed, never its value.

One precedence note: the CORS layer (Issue #455) is mounted ahead of
this guard, so on a non-auth route a write whose `Origin` is outside
its allow-list is refused there first, with
`{ "error": "cors_origin_rejected" }` (`/api/v1/auth/*` is CSRF-exempt
and delegates to Better Auth). The
CSRF contract is unaffected — both refusals are `403` before
authentication or D1 — and a request whose `Origin` *is* allow-listed
but whose `Sec-Fetch-Site` says `cross-site` still gets
`csrf_rejected`.

The guard is mounted in `src/http/hono.ts` after the local mock gate
and the request-id middleware, and before every router — so a refused
cross-site write never reaches authentication, rate limiting, or D1.

**No credential-based exemption.** The boundary's writes use
`Authorization: Bearer <api key>`, which a browser cannot attach
cross-site by itself. Exempting bearer requests anyway would make the
guard untestable for the requests that matter, so first-party callers
declare their origin instead: the Home self-calls
(`src/home/{access,reactions}/load.ts`) send
`Origin: <the origin they are calling>`.

**Consequence for scripted API calls.** A non-browser client hitting a
write endpoint directly must send the header itself:

```bash
curl -s -X POST https://rebuildup.dev/api/v1/access/hit \
  -H 'Authorization: Bearer …' \
  -H 'Origin: https://rebuildup.dev' \
  -H 'Content-Type: application/json' -d '{…}'
```

Reads (`GET` / `HEAD` / `OPTIONS`) are unaffected. The local
`LOCAL_API_MODE=mock` gate answers before the guard, so the mock smoke
commands in [`docs/development.md`](development.md) keep working; the
mock has no D1 / R2 side effects.

**Consequence for the repository's own suites.** The same signal
applies in-process: a workerd integration suite that writes through the
real boundary must declare the origin in its shared request headers,
otherwise it measures the guard instead of what it was written to prove.
The suites that write today do exactly that —
`test/contract/d1/parameter-binding.test.ts` (`http://localhost`, the
origin Hono's `app.request()` resolves a relative path against),
`test/contract/admin/authorization.test.ts` and
`test/contract/auth/key-scope.test.ts` (`https://example.com`, the
pool's Worker origin). The guard's refusal behaviour is asserted
separately in `test/contract/edge/csrf-contract.test.ts`.

### What breaks the contract, and what catches it

| Break                                                | Caught by                                                     |
| ---------------------------------------------------- | ------------------------------------------------------------- |
| Adding `src/start.ts` / a custom `startInstance`      | `pnpm run csrf:contract:check` (`validate:fast`), integration test |
| Turning on `skipCSRFCheck` / `disableCSRFCheck` / `disableOriginCheck` / `disableCsrfMiddlewareWarning` | `pnpm run csrf:contract:check` |
| Removing or unmounting `csrfGuard`                    | `pnpm run csrf:contract:check`, workerd integration test       |
| Moving the guard mount below `route()` (Hono dispatches in registration order) | `pnpm run csrf:contract:check` (order rule) |
| Changing the rejection code / behaviour               | `src/http/middleware/csrf.test.ts`, `test/contract/edge/csrf-contract.test.ts` |
| A write endpoint answering on `GET`                   | `test/contract/edge/csrf-contract.test.ts` (D1 before/after read on `GET /api/v1/reactions`) |

Where the assertions live:

- `src/http/middleware/csrf.test.ts` — decision matrix (unit).
- `test/contract/edge/csrf-contract.test.ts` — end-to-end through the
  real Worker in the local workerd pool: a cross-site write with a
  **valid** API key is refused and leaves no D1 row; a same-origin
  write is accepted; cross-site reads stay readable and write nothing.
  The "GET writes nothing" evidence is a D1 before/after read on
  `GET /api/v1/reactions` only — the boundary's other reads
  (`/api/v1/access/count/:key`, `/api/v1/reaction-images/:id`,
  `/api/v1/db/ping`, `/api/v1/media/ping`) are asserted reachable but
  have no side-effect assertion, so widening that claim is future work
  rather than something this record overstates.
- `tests/browser/security/csrf.spec.ts` — the same positive/negative cases over HTTP
  against the built preview server, including the `/_serverFn/*`
  endpoint (the workerd pool does not wire that URL, see below).
- `scripts/check-csrf/contract.mjs` — the structural gate; its own
  tests are `scripts/check-csrf/contract.test.mjs`.

Why the `/_serverFn/*` half is not asserted in the workerd pool:
`TSS_SERVER_FN_BASE` is injected by the Vite plugin's `define`, which
the vitest worker bundle does not apply, so `createStartHandler` skips
its server-function branch and the router answers 404. Probing it
there would test the harness rather than the contract.

See also: [`ADR-0002`](adr/ADR-0002-architecture-boundary.md) (the
two-layer split), [`ADR-0010`](adr/ADR-0010-abuse-protection-rate-limit.md)
(the write-path rate limit that still applies after the guard).

## Session cookie attributes (Issue #438)

The cookies Better Auth sets on a successful sign-in have a pinned
attribute contract. It lives next to the auth configuration it
projects from — `src/cloudflare/identity/session-cookie-contract.ts` —
and is enforced by `src/cloudflare/identity/session-cookie-contract.test.ts`
in the local workerd pool:

| Cookie                     | Contract                                                        |
| -------------------------- | --------------------------------------------------------------- |
| `session_token`            | `HttpOnly`, `SameSite=Lax`, `Path=/`, host-only (no `Domain`), `Max-Age=2592000` (30 days), plus `Secure` + the `__Secure-` name prefix on an https origin |
| `session_data` (cookie cache) | same attribute policy, `Max-Age=300` (5 min)                  |

The `Secure` attribute and the `__Secure-` prefix are origin-dependent
by design: Better Auth derives both from the resolved base URL, so the
contract evaluates against an explicit profile.

- **https** — production. `wrangler.production.jsonc` pins
  `BETTER_AUTH_URL = https://rebuildup.dev` (ADR-0014) and
  `scripts/check-cloudflare/contract.mjs --build` proves the built
  Worker carries it. `Secure` and `__Secure-` are required.
- **http** — local dev and the test pool, where no origin is pinned.
  `Secure` is a violation there: a browser on a plain-http origin that
  is not localhost drops the cookie, and every later request comes back
  unauthenticated with no error.

`sessionCookieProfileFor()` mirrors only the base-URL *string* branch
of Better Auth's inference. `advanced.useSecureCookies` (an explicit
override the current configuration never sets) and the no-base-URL
`NODE_ENV=production` fallback are deliberately not modelled — the
latter means running the suite with `NODE_ENV=production` would make a
correct response look like a violation. Both are false-alarm risks, not
false passes.

The test drives a real sign-in through `SELF.fetch` and then a set of
forged fixtures in which exactly one attribute is weakened
(`HttpOnly` removed, `Secure` dropped, `Domain` added, `SameSite=None`,
`Path` narrowed, `Max-Age` extended, …). Every fixture must **fail**
the same evaluator, with exactly the violation codes it declares; a
fixture that passed, or that failed for an extra reason, would mean the
contract cannot detect the downgrade it exists to detect.

Two properties the test also pins:

- **No value in the report, and none in the evidence built on top of
  it.** The evaluator drops cookie values at parse time and the report
  type has no field for one. The verification evidence is a second
  layer: it keeps the `Set-Cookie` strings so a screenshot can show
  them, and a real sign-in response carries the signed session token
  plus a `session_data` cookie holding the signed user record. Those
  strings are therefore masked (`maskSetCookieValue`) as they enter the
  evidence map, and two tests assert the masking on the exact payload
  that is printed — not only on the report it derives from. CI logs,
  artefacts and verification screenshots therefore cannot carry a
  session token or a user record.
- **No production mutation.** The deployed cookie shape is computed
  locally by handing Better Auth's own `getCookies()` the pinned
  origin, not by signing in against production. Confirming the emitted
  headers on the live Worker needs a real account and is left to the
  operator.

Reproduce the verification report — this is the pipeline
`docs/verification/security/cookie-header-test.webp` was generated
from:

```bash
mkdir -p .tmp/cookie-contract
pnpm exec vitest run src/cloudflare/identity/session-cookie-contract.test.ts \
  --reporter=verbose > .tmp/cookie-contract/run.log 2>&1
node scripts/reports/content/session-cookie.mjs \
  .tmp/cookie-contract/run.log .tmp/cookie-contract/report.html
pnpm exec playwright screenshot --full-page --viewport-size=1600,1200 \
  "file://$PWD/.tmp/cookie-contract/report.html" .tmp/cookie-contract/report.png
node -e "require('sharp')('.tmp/cookie-contract/report.png')
  .resize({ width: 1600, withoutEnlargement: true })
  .webp({ quality: 80 })
  .toFile('docs/verification/security/cookie-header-test.webp')"
```

The run prints one `SESSION_COOKIE_CONTRACT_REPORT {…}` line
(visible with `--reporter=verbose`; the default reporter keeps
passing-test console output quiet). The renderer redacts nothing — it
**refuses** to render a payload whose headers are not masked, so a
regression in the test cannot be laundered into a clean-looking
screenshot.

## Login enumeration and credential brute force

`POST /api/v1/auth/sign-in/email` is the only unauthenticated
credential endpoint on the boundary. Two properties are pinned and
asserted in `test/contract/auth/login-hardening.test.ts`:

- A wrong password on an **existing** account and an attempt on a
  **non-existent** account return byte-identical responses (status,
  body, header set), so the endpoint is not an existence oracle.
- Failed logins are throttled **per client IP** — 3 attempts per 10
  seconds, then `429` with `X-Retry-After`. The throttle is evaluated
  before the password is checked, so it leaks nothing either, and it is
  scoped to one client so it cannot be used as a lockout.

The budget and the client-IP source are stated explicitly in
`src/cloudflare/identity/better-auth.ts` rather than inherited from Better
Auth's `NODE_ENV` / `x-forwarded-for` defaults, because neither default
holds for this deployment. Full contract, evidence, and known limits:
[`docs/security/login-enumeration-rate-limit.md`](security/login-enumeration-rate-limit.md).
## OAuth / OIDC callback: state and redirect (Issue #444)

The shipped auth config (`src/cloudflare/identity/better-auth.ts`) registers
the `admin()` and `apiKey()` plugins and **no social provider**. The
OAuth machinery therefore ships unconfigured: `/api/v1/auth/callback/:id`
and `/api/v1/auth/sign-in/social` are reachable, but no provider round
trip can complete, so **no callback can mint a session** on this
deployment. What an attacker controls is everything in front of that
stop, and that is what the contract test pins.

Contract: [`src/http/auth/oauth-callback.test.ts`](../src/http/auth/oauth-callback.test.ts).

An untrusted redirect target crosses two gates before a session could
exist: the project-owned
[`redirectTargetGuard`](../src/http/security/redirect-guard.ts) mounted
in front of the handler (Issue #454), and then Better Auth's own origin
check. Which gate answers is part of the contract, so both are pinned.

| Gate                                   | Rejection signal                                                  |
| -------------------------------------- | ----------------------------------------------------------------- |
| `state` missing                         | redirect to `<base>/error?error=state_not_found`                 |
| `state` unknown / tampered / replayed   | redirect to `<base>/error?error=state_mismatch`                  |
| `state` cookie absent, for another id, or with a forged signature | same (`state_security_mismatch` is reported as `state_mismatch`) |
| `state` payload expired                 | `state_mismatch`                                                  |
| valid `state`, provider not configured   | `oauth_provider_not_found` — the *next* gate, i.e. state passed   |
| redirect target in query or body that is not an internal path | `400` + `invalid_redirect_target { param, reason, source }`, and no `Location` |
| `Origin` / `Referer` from another site   | `403` + `INVALID_ORIGIN`                                          |
| cookie-bearing request with no origin    | `403` + `MISSING_OR_NULL_ORIGIN`                                  |

Three properties are asserted beyond the status codes, because any one
of them alone would still leave a redirect open:

1. Every callback `Location` stays on the base URL Better Auth resolved
   for that request. The suite runs without `BETTER_AUTH_URL` (see
   "Test scope" below), so Better Auth infers the base URL from the
   request origin — the assertion is *weaker* than production, where the
   base URL is pinned by the binding (ADR-0014), never stronger.
2. A guard rejection carries **no** `Location` header at all, and its
   body names the field, the reason and the source without echoing the
   value. A `callbackURL` injected on the callback request therefore
   cannot become the redirect target. The *success*-path redirect target
   is not observed on this deployment (there is no provider to reach
   it), so it is not claimed here.
3. No rejection path sets a session cookie or leaves a `session` row.

Each guard is paired with a positive control, so the suite cannot pass
by rejecting everything: a correctly bound `state` reaches the provider
gate instead of the state gate, and a *relative* `callbackURL` passes
both redirect gates instead of being refused.

One deviation is deliberate and recorded in the test: the pool omits
`BETTER_AUTH_URL`, so the guard's trusted-origin list is empty there and
**every** absolute URL is refused — including this origin's own
(`400`, reason `external_origin`). With the production binding that
value is trusted and downgraded to its path. The suite pins the
fail-closed direction, not the pinned-origin production configuration.

Scope note: the callback rejections above all take Better Auth's default
`${baseURL}/error` branch. A flow started with a validated
`errorCallbackURL` redirects to that trusted origin instead — a branch
this suite does not observe, because the fixture never writes `errorURL`
into the signed state. The chain is still defended at the entry point,
where an off-origin `errorCallbackURL` is refused.

Fixtures are local only: rows in the workerd test pool's D1 plus a cookie
signed with the dummy `BETTER_AUTH_SECRETS` binding that
`vitest.config.ts` declares. No production secret is read, logged, or
asserted, and no test contacts a real IdP. Response capture from the
local run:
[`verification/security/oauth-negative-tests.webp`](verification/security/oauth-negative-tests.webp).

## Write rate limit (Issue #456)

`/api/v1/reactions` (PUT / DELETE) and `/api/v1/access/hit` share one
`RATE_LIMIT_WRITE` budget per API key id; the read paths use the
independent `RATE_LIMIT_READ` binding (ADR-0010). The budgets
themselves are declared once, in `RATE_LIMITS`
(`scripts/_cloudflare/contract.mjs`). A throttled request answers
`429 { error: 'rate_limited' }` plus a `Retry-After` equal to the
binding's fixed window, and never reaches D1.

The operational contract — principal semantics, middleware ordering,
the client mapping, the drift guard between the retry window and
`RATE_LIMITS`, and what the local workerd suite does *not* prove —
lives in [`security/write-rate-limit.md`](security/write-rate-limit.md).

## Management data-store rate limit (Issue #1462)

`/api/v1/management` uses three dedicated bindings —
`RATE_LIMIT_MANAGEMENT_READ` (120/min), `_WRITE` (30/min), and
`_SNAPSHOT` (6/min, also counted against the read bucket) — keyed on
`CF-Connecting-IP` per `docs/domain/management.md` §6. `X-Forwarded-For`
is never consulted: in production the edge sets `CF-Connecting-IP` and
overwrites client-supplied values, so the header is trustworthy *only at
the edge*. Requests without it share one `unknown` bucket — fail closed,
never fail open per-header. A limiter error answers `503
{ error: 'temporarily_unavailable' }` rather than admitting the request.

The local proof boundary matters: `src/http/management/rate-limit.test.ts`
runs against stub limiter bindings and proves the middleware's key
choice, bucket separation, 429/`Retry-After`, and fail-closed 503;
`test/contract/management/*.test.ts` proves the real workerd bindings
enforce the budgets end-to-end. Neither can prove the *edge* property
that `CF-Connecting-IP` cannot be spoofed by a client — that is a
Cloudflare platform guarantee, verified post-deploy, not by the local
suite.

## Request anomaly monitor (Issue #481)

Two request surfaces are watched for **rates**, not for callers:
`/admin*` (`admin`) and `/api/v1/*` (`external-api`). The 401 / 403 /
429 / 5xx share of a five-minute fixed window is compared against a
per-signal threshold, and a crossing produces one status-only detection
event — latched to one announcement per window per signal.

Three properties are the contract:

- **no identity dimension.** The aggregation key is `(surface, window)`
  and the observation type has no slot for an IP, key id, cookie, path
  or user agent, so the counter cannot become a tracking surface by
  accident; the event's field list is closed and asserted.
- **no delivery.** The shipped sink writes one audit record through
  `src/logging`. No e-mail, webhook, alert or third-party call exists,
  because a destination outside the platform needs an owner decision and
  its own ADR (AGENTS.md §4).
- **per-isolate counts.** A Workers isolate sees only what it served, so
  this is a detection decision and a reproducible proof, not a durable
  global rate.

The contract, the thresholds, and the observation / remediation
procedure live in
[`security/request-anomaly-monitor.md`](security/data/request-anomaly-monitor.md).
The threshold crossings are reproduced from recorded fixtures
(`quality/fixtures/request-anomaly-monitor/`, no credential and no
production binding involved) by `pnpm run anomaly:fixture:proof`.

## CORS

The external boundary splits its routes into three origin classes
(Issue #455):

- `credentialed` — `/api/v1/auth/*`, `/api/v1/access/*`,
  `/api/v1/reactions`. The response echoes **one** allow-listed origin
  plus `Access-Control-Allow-Credentials: true`, restricted to a fixed
  method and request-header allow-list. Any other origin — including the
  opaque `null` origin a sandboxed `external_exception` iframe sends —
  gets `403` and no CORS header for preflights and state-changing
  requests. (A first-party `same_origin_static` Tool frame is not
  sandboxed under ADR-0020, so it sends the host origin.) A `GET`/`HEAD`
  from a foreign origin still reaches the handler (Issue #440's CSRF
  contract keeps safe reads unaffected) but carries no CORS echo, so the
  browser cannot read the body. On `/api/v1/auth/*` the actual-request
  refusal is Better Auth's (`INVALID_ORIGIN`, Issue #444); CORS only
  withholds the echo and owns the preflight refusal.
- `public-read` — `/api/v1/health` and `/api/v1/reaction-images/:id`.
  `Access-Control-Allow-Origin: *`, and never a credentials header.
- `none` — everything else, including `/api/v1/db/ping`,
  `/api/v1/media/ping` and the unimplemented `/webhooks/*`, `/oauth/*`,
  `/integrations/*` prefixes. No CORS header at all.

The allow-list is derived from runtime input only: the origin the
request arrived on, plus `env.BETTER_AUTH_URL` — the same value that
feeds Better Auth's `trustedOrigins`. A wildcard never reaches a
credentialed route, and that invariant is asserted over the whole
route × origin × method matrix in `src/http/cors/policy.test.ts` and
again against the real response bytes in
`test/contract/edge/cors.test.ts`.

The echo is rendered onto the **finalized** response, after
`await next()`. Hono only merges `c.header()` calls made before
`next()` into a response the context itself produced, so a handler
returning a raw `Response` — `auth.handler(c.req.raw)` and the
`LOCAL_API_MODE=mock` gate's `mockApp.fetch(...)` — would otherwise
drop the whole allow branch. Both shapes are asserted in
`src/http/cors/middleware.test.ts` and on the wire in
`test/contract/edge/cors.test.ts`.

Full contract, the measured matrix and the known local-dev deviation
(`vite dev` answers preflights itself, so the Worker is never consulted):
[`docs/security/api/cors.md`](security/api/cors.md).

## Response security headers

`X-Content-Type-Options: nosniff`, `Referrer-Policy` and
`Permissions-Policy` are emitted on every response. The contract, the
per-Tool permission grant, and how to verify both delivery surfaces
(Worker responses and Cloudflare Static Assets) are documented in
[`docs/security/headers.md`](security/headers.md).
The gate is `node scripts/check-security/headers.mjs`
(`pnpm run security:headers:check`, part of `validate:fast`).

## CSP frame-ancestors

> The inbound embed policy: which ancestor may put one of our
> responses inside an iframe. Issue #448. Distinct from the **outbound**
> Tool embed policy (`src/tools/registry.ts` + the manifest's
> `delivery.iframe`), which decides which Tools this host embeds.

### Three questions that are not the same question

| Question | Directive / contract | Owner |
| --- | --- | --- |
| Who may **read** a Tool artefact cross-origin? | `Access-Control-Allow-Origin` | `public/_headers` (Static Assets) |
| Who may **frame** one of our documents? | `Content-Security-Policy: frame-ancestors` | `src/server.ts` + `public/_headers` |
| Which Tools may this host **embed**? | `delivery.kind` / `delivery.iframe` | `src/tools/registry.ts` + `src/tools/manifest.json` |

The failure this separation prevents: `/tools/<slug>` renders an
`<iframe>`, which reads like "the Tool surface must be framable", and
by extension every surface. It is not. A document may embed an iframe
without being framable itself. Only the **ancestors of the Tool
document** matter for the Tool rule, and the only ancestor the Tool
document has is our own shell.

### Policy table

| Surface | Directive | Enforced in |
| --- | --- | --- |
| `/admin`, `/admin/*` | `frame-ancestors 'none'` | `src/server.ts` (Worker) |
| `/api/v1/auth`, `/api/v1/auth/*` (Better Auth — Account) | `frame-ancestors 'none'` | `src/server.ts` (covers the Hono response) |
| every other **Worker-generated** response (`/`, `/about`, `/contact`, `/portfolio/*`, `/tools*`, `/api/v1/*`) | `frame-ancestors 'self'` | `src/server.ts` (Worker) |
| `/tools/:slug/app`, `/tools/:slug/app/*` (Tool artefacts) | `frame-ancestors 'self'` | `public/_headers` (Static Assets) |
| `/share/*` (public static documents, e.g. `/share/procon2026/`) | `frame-ancestors 'self'` | `public/_headers` (Static Assets) |

Decisions behind the table:

- **Public stays `'self'`, not `'none'`.** Same-origin framing is a
  legitimate authoring/debugging affordance and a public marketing
  surface has no signed-in state to clickjack. Denying framing
  everywhere would buy nothing and cost the same-origin case.
- **Admin and Account are `'none'`** — clickjacking an operator's
  session is the threat (OWASP ASVS framing requirement, the second
  source cited by Issue #448).
- **Path only, no content-type or status gate.** Anonymous
  `GET /admin` answers `307` with no `content-type`, so a
  content-type-gated rule would skip exactly the response most worth
  protecting. Same reasoning as the cache policy in `src/server.ts`.
- **Prefix matching is exact-or-`/`**, so `/administrator` and
  `/api/v1/authentication` do not inherit a denial.
- **"Everything else" is a statement about Worker responses, not about
  every file this site serves.** Static Assets answer before the Worker
  runs (`wrangler.jsonc` declares no `assets.run_worker_first` and no
  `not_found_handling`), so the Worker's `'self'` default never reaches
  them. `/share/<slug>/` is the committed public HTML namespace
  (`docs/architecture.md`), and it carries its own `'self'` rule. The
  two Worker rows and the two `_headers` rows are disjoint halves of one
  policy, not overlapping descriptions of it.

### Why the existing Tool iframes keep working

`/tools/<slug>` (shell) is a Worker response carrying
`frame-ancestors 'self'`; the artefact it frames
(`/tools/<slug>/app/index.html`) is a Static Asset carrying
`frame-ancestors 'self'` in `public/_headers`. Both halves evaluate
against the **ancestor's** origin — the host, which is the same
origin in both cases — so `'self'` permits the embedding.

The `sandbox="allow-scripts"` (no `allow-same-origin`) attribute
historically made the framed document's own origin opaque, but
`frame-ancestors` is matched against the ancestor, not the framed
document, so the sandbox changed nothing here. ADR-0020 removed that
attribute for first-party Tools: the frame now runs on the host origin
and can read the host DOM, which is why the Tool build / review /
release boundary — not the iframe — is the isolation control. An
`external_exception` frame keeps its sandbox.

`frame-ancestors 'none'` on the artefact would break every integrated
Tool (the shell renders, the iframe never mounts), which is why the
static gate fails on that direction rather than leaving it to review.
`frame-ancestors *` would re-open third-party framing of Tool
documents, which is what the issue denies; the gate fails on it too.

### Why public static documents need their own rule

`/share/procon2026/` (and every future `share/<slug>/`) is delivered as
a Static Asset, so the Worker's default branch never runs for it: no
`_headers` rule means **no** `frame-ancestors`, which is precisely the
state the issue opened by describing ("no surface returned
`frame-ancestors`, so every page could be embedded by any third-party
iframe"). The rule is `'self'` for the same reason the Worker default
is: these are public documents with no signed-in state, so there is
nothing to clickjack, and same-origin framing stays available.

Coverage is checked rather than remembered. The static gate walks every
`.html` file under `public/`, derives the URLs Static Assets serves it
under (`/share/<slug>/` and `/share/<slug>/index.html`), and fails when
**either** served URL is not matched by a rule carrying a
`frame-ancestors` directive — so adding a public document, or protecting
only one of its two URLs, cannot ship framable by any third party by
omission.

### Where it is enforced

| Gate | What it proves | Where |
| --- | --- | --- |
| Runtime suite | Real headers through `SELF.fetch` for every Worker response: `/admin*` and `/api/v1/auth/*` are `'none'`, public surfaces are `'self'`, the anonymous `/admin` redirect carries the header with no content-type, lookalike paths do not inherit a denial, and `/tools/prototype` still mounts its same-origin artefact. | `test/contract/edge/frame-ancestors.test.ts` (workerd pool) |
| Static gate | The Static Assets half, which no runtime test can observe: every `_headers` rule under `/tools` carries `frame-ancestors 'self'`; every rule that is **not** written under `/tools` but whose pattern still matches a Tool delivery URL (`/*`, `/tools*`, …) carries `'self'` too, because Static Assets applies every matching rule and comma-joins same-named headers, so a wide `'none'` would deny the host shell's iframe even though the rule never mentions `/tools`; every served URL of every committed public HTML document under `public/` (directory and explicit `index.html`) is matched by a rule that carries one; no shipped value is permissive (`*`, `https:`, absolute origins); no rule targets a Worker-owned path; and the Worker half still exists. | `scripts/check-frame/ancestors-policy.mjs`, wired via `scripts/check-frame/ancestors-policy.test.mjs` |

Run the static gate on its own with `pnpm run security:embed:check`
(`node scripts/check-frame/ancestors-policy.mjs`). Exit 1 means a
`_headers` rule would widen framing, would break the Tool iframes,
targets a path Cloudflare never applies `_headers` to, or leaves a
committed public HTML document without a framing policy.

`test/contract/edge/frame-ancestors.test.ts` is the only runtime proof
of the Worker half, because it is the only layer that observes the
actual response headers the runtime emits.

### Known unscanned inventory

- **Tool artefact and `share/` responses are not observed at
  runtime.** The workerd pool declares no `assets` binding
  (`vitest.config.ts`), so `public/_headers` is never applied there.
  The static gate is the whole of their coverage; `tests/browser/tools/prototype.spec.ts`
  proves the artefact is served and mounts in a real browser but does not
  assert headers. Cloudflare applies `_headers` to Static Assets
  responses, and the same file is parsed by `vite preview`, so the rules
  are observable locally and in production.
- **No `X-Frame-Options`.** `frame-ancestors` is CSP 3 and is ignored
  by browsers without CSP support. Every browser this project targets
  supports CSP 3; the legacy header is deliberately not sent so the
  two headers cannot disagree about what is allowed.
- **`/api/v1/*` non-account endpoints carry `'self'`.** They are JSON
  with no document to frame; the value is the default branch, not a
  per-endpoint decision.
- **The existing-CSP branches of `withFrameAncestors` are not observed
  at runtime.** No shipped layer emits a CSP today, so every case in
  `test/contract/edge/frame-ancestors.test.ts` reaches the Worker with no
  pre-existing header. "A CSP that already carries `frame-ancestors` is
  left untouched, byte-for-byte" and "a CSP with other directives gains
  ours as one more directive" are therefore defensive code for a future
  caller, not asserted behaviour: the suite cannot fail if they regress
  until some layer starts sending a CSP, and the static gate does not
  cover them either (it reads `public/_headers` and canaries
  `src/server.ts` for the policy's presence). Exporting the helper from
  the Worker entry purely to test it is not worth the extra export.
- **Leaving an existing `frame-ancestors` alone is fail-open for
  `/admin`.** If a future layer stamps `frame-ancestors 'self'` on an
  Admin response, the Worker keeps it — ownership beats escalation.
  No layer does this today; recorded so the trade-off is visible if an
  Admin CSP is ever introduced.
- **A response with sealed `Headers` is returned unchanged** and
  silently gets no framing policy. Same trade-off, same rationale, as
  the cache policy in `src/server.ts`.

### Operational contract

This change adds no service, no binding, and no secret. Specifically:

- **Auth boundary untouched.** `/api/v1/auth/*` still runs through the
  same Better Auth handler with the same session checks; the header is
  stamped on the response in the Worker entry, not by an auth
  middleware. No token, cookie, or session semantic changed.
- **Cloudflare bindings untouched.** `ASSETS`, `DB`, `MEDIA` are
  unchanged; `wrangler.jsonc` is unchanged, so `cf-typegen` output is
  unchanged.
- **Tool Registry untouched.** `src/tools/manifest.json` and
  `src/tools/registry.ts` are unchanged — the outbound Tool policy is
  not derived from `frame-ancestors`, and no manifest field was added
  to express framing. `pnpm run tools:check` still passes unmodified.
- **Rollout / rollback** is a normal commit revert: the Worker
  half (`src/server.ts`) and the static half (`public/_headers`) are
  independent, so either can be reverted alone; reverting only
  `public/_headers` would leave Tool artefacts and `share/` documents
  with no stated framing policy, and
  `scripts/check-frame/ancestors-policy.mjs` would fail on the next
  commit that touched either file. Revert both together.
- **Verification artefact.** `docs/verification/security/frame-ancestors-test.webp`
  is generated by `pnpm run verify:frame-ancestors-screenshot`
  (`scripts/reports/platform/frame-ancestors.mjs`), which runs the suite and
  the static gate locally, renders the report, and encodes it as WebP.
  The Issue names a `.png`; the `.webp` extension is a deliberate
  substitution (the same one Issue #452 made for its report).
## CSP Report-Only

> The observation policy for subresource origins. Issue #447. It is
> deliberately **not** an enforcing CSP: a violation is reported to the
> browser, and the page behaves exactly as before. Moving a directive to
> enforcement is a separate decision.

### What is emitted

`src/http/policy/contentSecurity.ts` builds one
`Content-Security-Policy-Report-Only` value and
`src/server.ts` attaches it at the same choke point as the enforcing
security headers — after the Hono / TanStack Start dispatch, so SSR
documents, redirects, server-function payloads and `/api/v1/*` responses
all carry it. An existing Report-Only header is left untouched.

The enforcing `Content-Security-Policy: frame-ancestors` header from
Issue #448 remains separate. `frame-ancestors` is ignored in Report-Only
mode, so it is not repeated there.

### Measured origins

| Origin | Directive | Source of the measurement |
| --- | --- | --- |
| `'self'` | `default-src`, `script-src`, `style-src`, `img-src`, `font-src`, `connect-src`, `frame-src` | TanStack Start SSR document and hydration bundle, Panda CSS, favicon, self-hosted web fonts (`/fonts/*.woff2`), server functions, and the same-origin Tool iframe |
| `'unsafe-inline'` | `script-src`, `style-src` | One inline document script (GA4 bootstrap) and React inline `style` attributes |
| `https://www.googletagmanager.com` | `script-src` | GA4 loader in `src/editorial/measurement/GoogleAnalytics.tsx` |
| `https://*.google-analytics.com`, `https://*.analytics.google.com`, `https://*.googletagmanager.com` | `img-src`, `connect-src` | GA4 beacons; the runtime subdomain is chosen by Google, so the first-party source only pins the loader host |
| `MEDIA_PUBLIC_BASE_URL` origin (when configured) | `img-src` | Portfolio media served from the Worker media route (`/media/<key>`); the value is read from `env`, never hard-coded |

The first observation run also reported `script-src` violations with
`blockedURI: eval` from zod's client-side JIT compiler. The response was
to remove the source rather than widen the policy: `src/clientZodConfig.ts`
is imported first by `src/client.tsx` and calls
`z.config({ jitless: true })`, so validation keeps its semantics but no
longer generates code with `new Function`. `'unsafe-eval'` is therefore
deliberately absent, and the E2E positive case now observes no event.

The policy also carries `object-src 'none'`, `base-uri 'self'` and
`form-action 'self'`. It carries no `report-uri` / `report-to`: the
repository has no collector endpoint, and inventing one would send
visitor data to a destination with no owner or retention contract.
Detection is the browser's native report surface
(`securitypolicyviolation`), which the E2E contract observes locally.

### Scope and non-scope

- **In scope:** every response the Worker generates. This is the
  TanStack UI, its fonts, its analytics, and the Tool iframe element it
  embeds.
- **Out of scope:** Static Assets. `/tools/<slug>/app/**` is a
  Tool-owned document inside a Tool iframe, and `/share/**` is a
  self-contained static document. CSP is a per-document policy, and
  neither document is rendered by this Worker; a host-wide Report-Only
  rule in `public/_headers` would claim a policy this repository has not
  measured for those documents.
- **Not done here:** enforcement. No directive is switched to blocking,
  and no production origin is used as a breakage test. The local workerd
  pool, loopback Chromium fixture and static source inventory are the
  whole verification surface.
- **No new resource:** no KV, queue, binding, secret, or production
  request is added. The media origin comes from the existing
  `MEDIA_PUBLIC_BASE_URL` var.

### Where it is verified

| Gate | What it proves | Where |
| --- | --- | --- |
| Unit contract | The emitted value has the measured origins, no unobserved origin, no `'unsafe-eval'`, no blanket `*`, and no invented reporting endpoint; an existing header is not overwritten. | `src/http/policy/contentSecurity.test.ts` |
| Runtime contract | Real `SELF.fetch` responses carry the header on public, Tool, Admin and API surfaces while the enforcing `frame-ancestors` value is unchanged; the negative case checks that the policy is report-only and does not claim an unmeasured origin. | `test/contract/edge/csp-report.test.ts` (workerd pool) |
| Browser contract | A normal page load emits no violation; an unlisted image origin emits exactly one `img-src` event with `disposition: report` and is not blocked. | `tests/browser/security/csp-report.spec.ts` |
| Verification artefact | The measured Worker rows and the loopback browser probe rendered as one report. | `docs/verification/security/csp-report.webp`, generated by `pnpm run verify:csp-report-only-screenshot` |

### Known limitations

- **zod runs in non-JIT mode on the client.** This is a deliberate
  trade (a small validation-cost increase) made so the policy does not
  need `'unsafe-eval'`. The server path is unaffected; Workerd already
  skips the eval probe for Cloudflare user agents.
- **`'unsafe-inline'` is measured debt, not a permanent grant.** A
  nonce or hash migration is the condition for removing it. Until then
  the Report-Only policy would only report the inline scripts the
  document intentionally emits.
- **The GA4 origin family is a wildcard.** The exact beacon subdomain is
  selected by Google at runtime, so pinning one host would produce
  false reports. The loader itself is pinned to its exact host.
- **Static Assets and the Tool artefact are not observed.** The workerd
  pool declares no `assets` binding, and the framed Tool document has
  its own origin and policy. Their CSP is a Tool / Static Assets
  decision, not a Worker response header.
- **Report-Only is not enforcement.** A report is evidence, not a
  guarantee. The separate enforcement issue must re-measure after the
  observation window and decide per directive.

## Outbound fetch (SSRF)

A URL that did not come from this repository — a visitor-supplied
source URL, a stored record, an upstream service — is fetched through
`fetchExternalUrl()` in `src/http/outbound/fetch.ts` and nothing else.
`src/http/outbound/client.ts` refuses non-`http(s)` schemes, userinfo,
single-label and reserved/internal host names, and the loopback /
private / link-local / CGNAT / multicast / reserved address space
(including the IPv4-mapped, NAT64 and 6to4 embeddings of it). Redirects
are followed with `redirect: 'manual'` and every `Location` target is
re-classified before the next connection, so a hop is not a way around
the policy.

The classifier runs before DNS, so the runtime's
`global_fetch_strictly_public` flag is what refuses a connection that
resolves to a non-public address — both layers are load-bearing. The
shipped contract, operator duties and known limits:
[`docs/security/api/outbound-fetch.md`](security/api/outbound-fetch.md).

## Boundary input validation

Every untrusted value on the `/api/v1/*` endpoints listed in
[security/input-validation.md §3](security/input-validation.md#3-適用エンドポイントと応答)
is validated by `src/http/core/validation.ts` on four dimensions — size,
format, protocol, and type — and an invalid request always answers
with a defined response (`400` / `405` / `413` / `415`) whose body is
`{ error, reason }`. Client-side validation in the UI is a user
convenience, never a security control.

Not every `/api/v1/*` route is in that table, by design: `/api/v1/auth/*`
is owned by Better Auth (which validates its own input), and
`/api/v1/health`, `/api/v1/db/ping`, `/api/v1/media/ping` accept no
untrusted input.

The full contract, the per-endpoint table, and the reproduction
commands live in [`security/input-validation.md`](security/input-validation.md).
The measured matrix (real requests through the production boundary in
the local workerd pool) is committed as
`docs/verification/security/input-validation-matrix.webp` and is
regenerated with `pnpm run verification:input-matrix`.

## API key scope and revocation

The API keys that guard `/api/v1/access/*` and `/api/v1/reactions/*`
have two decision layers: the boundary middleware
(`src/http/api-keys/middleware.ts`) owns the `Authorization` shape and
the resource/action scope lookup, and `@better-auth/api-key` owns hash
verification, revocation, and expiry. Every denial collapses to a single
shape (`401 missing_authorization`, `401 invalid_api_key`, or
`403 missing_scope`) so a refusal cannot become an oracle.

The scope matrix, the fixtures that pin each refusal, and the
secret-handling invariants live in
[`docs/security/api/key-scope.md`](security/api/key-scope.md). Its
measured artefact is
[`docs/verification/security/api-key-scope-matrix.webp`](verification/security/api-key-scope-matrix.webp)
(regenerate with `pnpm run verification:api-key-scope`). Verification is
local-only: fixtures live in a throwaway Miniflare D1 database, and no
production endpoint, secret, or operator account is read or written.

## Cache isolation

Responses whose body depends on who asked for them (per-principal
counters, per-visitor reaction state, sessions, `/admin*`, and
server-function payloads) are marked so that a **shared** cache — CDN
edge, corporate proxy — cannot store them: `private, no-store` on the
external boundary, `private, no-cache` on caller-specific SSR
documents, `no-store` under `/admin*`. Public immutable payloads opt
in explicitly with `public, max-age=…, immutable`.

The full contract, the audit it came from, and the verification
suites are documented in
[`docs/security/data/cache-isolation.md`](security/data/cache-isolation.md).

## Open redirect

Every `returnTo`-shaped value that crosses the external boundary is
untrusted. `src/http/security/**` refuses anything that is not an
internal absolute path, and is mounted in front of the Better Auth
handler at `/api/v1/auth/*`. `BETTER_AUTH_URL` is the trusted-origin
allow-list; when it is unset the guard refuses every absolute URL
(fail-closed). The shipped contract, operator duties and known limits:
[`docs/security/open-redirect.md`](security/open-redirect.md).

## Inbound webhooks

`/webhooks/*` is dispatched to the external boundary but **no handler
is mounted** — a signed delivery answers `404 {"error":"not_found"}`.
The verification adapter for a future sender (GitHub, or a CMS later)
— HMAC signature, freshness window, delivery-id replay
de-duplication — exists as a reviewed contract with local fixtures and
tests, and ships without an entry point on purpose. Contract, failure
behaviour, and the promotion checklist that must be satisfied before a
route exists:
[`docs/security/api/webhook-signature-verification.md`](security/api/webhook-signature-verification.md).

## D1 parameter binding (Issue #452)

### Rule

Every D1 statement that user input reaches must bind that input with
`?` / `?N` + `.bind(...)`. Splicing a value into the statement text is
a defect even when the value is escaped today: the statement text is
the part a reviewer reads as structure, and a bound value cannot change
the parse tree.

### Where it is enforced

Two gates, both run by `pnpm run test` (and therefore by
`pnpm run validate:fast` and CI):

| Gate | What it proves | Where |
| --- | --- | --- |
| Runtime suite | Attack fixtures reach the real endpoints through `externalBoundary`; the recorded SQL text is byte-identical to the benign run, no payload appears in a statement, and the seeded rows survive. | `test/contract/d1/parameter-binding.test.ts` (workerd pool) |
| Static gate | The **literal argument** of every `prepare()` / `exec()` / `batch()` call in `src/**` contains no `${…}` interpolation. A statement assembled into a variable before the call is out of scope by design — that is a dataflow judgement, not a scan. | `scripts/check-d1/sql-binding.mjs`, wired via `scripts/check-d1/sql-binding.test.mjs` |

Run the static gate on its own with `node scripts/check-d1/sql-binding.mjs`.
Exit 1 means one of two things: an interpolated statement, or an
`SQL_STRUCTURE_ALLOWLIST` entry the scan never reached (dead
configuration). Adding an entry is a reviewable decision: it must name
the file, the interpolated identifier, and why the value cannot carry
user input. The current entries live in `src/portfolio/load.ts`,
`src/cloudflare/d1/archive.ts` and `src/http/management/` and are
**structure, never data**:

| File | Identifier | Shape |
| --- | --- | --- |
| `src/portfolio/load.ts` | `cursorPredicate` | a fixed chain of `?` placeholders (or the empty string), chosen by whether a cursor decoded; every cursor component is still bound |
| `src/portfolio/load.ts` | `linkPlaceholders` | a `?N` chain whose length is the id chunk size (Issue #491 batched link read); every project id is bound |
| `src/portfolio/load.ts` | `mediaPlaceholders` | the same chain for the batched media read |
| `src/cloudflare/d1/archive.ts` | `quoteIdentifier(name)` | the export's table name, read from `sqlite_master`; the export refuses a name outside the bare-identifier grammar (Issue #461) |
| `src/cloudflare/d1/archive.ts` | `quoteIdentifier(table.name)` | a restore's table name, validated by `isBareIdentifier` in `parseD1Backup` before any statement is built (Issue #461) |
| `src/cloudflare/d1/archive.ts` | `columns` | the restore's comma-separated column list; each name is a validated `quoteIdentifier` (Issue #461) |
| `src/cloudflare/d1/archive.ts` | `placeholders` | one `?` per exported column; every row value is bound with `.bind(...)` (Issue #461) |
| `src/http/management/store.ts` | `RECORD_COLS` | fixed column-name list for `management_records`; compile-time literal, every compared value bound (Issue #1462) |
| `src/http/management/store.ts` | `ORDER_COLS` | fixed column-name list for `management_orders`; same contract (Issue #1462) |
| `src/http/management/store.ts` | `conds.join(' AND ')` | join of fixed condition fragments from a closed set in `listStoredRecords`; values pushed to `params` and bound (Issue #1462) |
| `src/http/management/store.ts` | `where` | empty string or `WHERE ` + the same fixed-fragment join in `listStoredOrders` (Issue #1462) |

They are **live** only because those files pass their statements to
`prepare()` inline. Write the statement inline; a `const sql = …` in
front of it hides the interpolation from the gate, and the gate then
fails on the unreachable entry rather than letting it rot.

### Known unscanned inventory

The static gate reads literal arguments, so these D1 statements are
**not** covered by it. None of them interpolates — each is a constant,
or a choice between two literals — so what actually guards them is the
combination of that reading and review:

| Site | Shape | Other coverage |
| --- | --- | --- |
| `src/http/reactions/api.ts` (`REACTION_INSERT_SQL`, `REACTION_LOOKUP_SQL`) | module-level string constant | runtime suite (`PUT` / `DELETE` / `GET /api/v1/reactions`) |
| `src/portfolio/load.ts` (`prevSql`, `nextSql` in `loadPortfolioAdjacent`) | local string constant | runtime suite (portfolio slug read) |
| `src/reactions/emoji-catalog.ts` (`loadCatalog`) | `cond ? 'literal A' : 'literal B'` | `src/reactions/emoji-catalog.test.ts` (home widget read; no user input reaches either branch) |
| `src/http/management/store.ts` (`Cond.sql` fragments via `buildGuard`, `referenceConds`, `noCycleCond`, `orderRevisionsCond`, `sessionGoalRemovalCond`, `quotaConds`) | fixed SQL literals joined with ` AND `, values bound through `.bind(...)`; `noCycleCond` interpolates only `linkField`, a closed union of two column names (`parent_session_id`, `supersedes`) — never a value | management contract suite (`test/contract/management/*.test.ts`) exercises every fragment through real D1; fragments are literals or `?`-chains in the same file |

Two further limits are deliberate and documented in the gate's own
docstring: string concatenation inside a call argument
(`db.prepare('… WHERE k = ' + key)`) is not inspected, and `exec`
also matches `RegExp.prototype.exec` — all five `.exec(` sites in
`src/**` today are regexes, so D1 `exec()` / `batch()` have no shipped
call site yet (the fixture test covers both).

### Covered surfaces

Only endpoints that exist today (Issue #452 forbids inventing one):

- `POST /api/v1/access/hit`, `GET /api/v1/access/count/:key`
- `PUT` / `DELETE` / `GET /api/v1/reactions` (`target_key`, `actor_id`, `value`)
- `GET /api/v1/reaction-images/:id`
- portfolio loader slug read (`loadPortfolioProject`, `loadPortfolioAdjacent`)
- emoji catalog slug read (`getCatalogEntry`)

Payload families: tautology, comment tail, UNION, stacked statement,
backslash quote, LIKE wildcard, plus whitespace-free variants that
survive the access validators and inputs the validators reject
(over-length, embedded space, control character).

### Operational contract

This gate changes no runtime contract: the auth / API-key boundary,
the Cloudflare bindings (`DB`, `MEDIA`, `ASSETS`), and the Tool
Registry dependency are all untouched. (One production statement was
reshaped for the gate — `listPortfolioProjectsImpl` now passes its SQL
to `prepare()` inline instead of through a `const sql` local. The
statement text is byte-identical; only where it is written changed, so
the allowlist entry above is enforced rather than dead.)

A new D1 surface is covered by adding it to the runtime suite. An
existing one is covered by the static gate **only if it is written as
the literal argument of `prepare()` / `exec()` / `batch()`**: a
statement written inline fails the gate on its own commit, while a
statement assembled in a variable is not scanned at all and must be
caught by the runtime suite (or by review). The inventory above names
the variable-built statements that exist today — keep it current when
one is added.

## Markdown / Notion-derived HTML input boundary

Article bodies (Portfolio projects) are editor-controlled, third-party
originated text. Two input shapes exist, and each has exactly one
sanctioned entry point.

### Markdown — `src/portfolio/markdown/lexer.ts`

- The lexer **does not parse raw HTML**. Every text node reaches React
  as text, so `<script>` in a body renders as visible `&lt;script&gt;`,
  never as markup.
- `classifyHref` is the single href oracle. It allows `http:`,
  `https:`, root-relative and fragment hrefs, and **blocks**
  everything else — including values a browser would treat as a
  scheme after normalising: control-character obfuscation
  (`java<TAB>script:`), character-reference obfuscation
  (`javascript&#58;`), and protocol-relative hrefs (`//host`), which
  are resolved and inherit the external-link policy instead of
  masquerading as internal paths.
- A blocked href is **not** rewritten to `#`. It renders as an inert
  `<span class="portfolio-md-link-blocked">` carrying
  `data-blocked-reason` and `data-blocked-href`, so the refusal is
  visible to the author and to a reviewer. `safeHref` /
  `isExternalHref` remain for callers that only need the old
  string / boolean shape; they read the same oracle.

### Notion-derived HTML — `src/portfolio/markdown/notion.ts`

Notion exports carry `<script>`, `on*` handlers, `javascript:` hrefs
and inline `<svg>`, so HTML may only enter the renderer through this
adapter:

- **Allow list.** Elements not named in the module are unwrapped (text
  survives, markup does not); elements on the active list (`script`,
  `style`, `iframe`, `object`, `embed`, `svg`, `form`, …) are dropped
  with their subtree.
- **Attribute allow list.** Every `on*` attribute is dropped and
  recorded; every attribute outside the allow list is dropped; URL
  attributes go through `classifyHref`, so the scheme policy is not
  re-implemented.
- **Auditable.** `sanitizeNotionHtml` returns the refusals
  (`dropped[]`) rather than failing silently, and it never throws —
  malformed markup degrades to text, bounded by a depth and an output
  ceiling.

**Wiring status.** The adapter is **not** yet called by any ingest
path: the portfolio migration writes plain Markdown today. It landed
first, with tests, so that whichever migration introduces Notion HTML
inherits one sanitiser. Any new caller must go through it; adding a
second HTML path is a review failure, not a style preference.

### Verification

- Renderer level: `src/portfolio/markdown/security.test.tsx` and
  `src/portfolio/markdown/notion.test.tsx` over the shared corpus in
  `test/fixtures/markdown-xss-fixtures.ts`.
- Worker level: `test/contract/media/markdown-xss.test.ts` drives
  `GET /portfolio/<fixture>` through `SELF.fetch` with the corpus in a
  D1 row, and asserts over the served `<article>` region.
- Browser level: `tests/browser/portfolio/markdown-xss.spec.ts` seeds the same
  corpus into the local D1 and asserts in chromium that no payload
  executed. It is a local-only spec: the fixture row is only readable
  by the local Worker, so `playwright.config.ts` filters the file out
  of a non-local run and the spec also skips itself in-file.
- Screenshot: `docs/verification/security/markdown-xss-fixture.webp`
  (see `docs/verification/security/README.md` for how to read it and
  why its capture generator is not committed). The corpus carries
  attack simulations on purpose; it contains no credentials and no
  live third-party origin.

## HTTPS 強制と HSTS (Issue #446)

### ルール

**HTTPS で届いたリクエストに対する Worker のレスポンスだけが**、
意図した `Strict-Transport-Security` を返す。値は **`max-age` 単独**で、
`includeSubDomains` / `preload` は付けない。

| 経路 | HSTS | 根拠 |
| --- | --- | --- |
| SSR ドキュメント（`/` `/contact` など） | 付与 | `src/server.ts` の `applyTransportSecurityPolicy`（dispatch の外側） |
| 外部境界 `/api/v1/*` | 付与 | 同上（Hono パスにも同一ポリシーが乗る） |
| リダイレクト（`/admin` の 307 → `/admin/login` など） | 付与 | body / content-type が無くても同じ分岐を通る |
| `http://` で届いたリクエスト | **付与しない** | RFC 6797 §7.2 は非 secure 受信の HSTS を無視すると規定。付与しても無意味で、「HTTPS が設定済み」という誤解を生むだけ |
| Cloudflare Static Assets（`/assets/*` など） | **付与しない** | asset server のレスポンスであり Worker は header を付けられない（`_headers` の責務。Issue #291 と同じ制約） |

Static Assets .Named response が HSTS を持たないことは
**到達経路の穴ではない**。HSTS は host 単位で、一度でも secure 応答で
受け取るとその origin に対して固定され、ドキュメント応答がそれを
設定する。origin 全体で普遍に効かせるコントロールは Cloudflare
zone 設定（SSL/TLS → Edge Certificates → HSTS）であり、これは
operator 所有で**リポジトリからは観測できない**（後述「観測していないもの」）。

### 意図した値

```
Strict-Transport-Security: max-age=31536000
```

- 31536000 s = 365 日。ブラウザの preload 申請に必要な 2 年
  （63072000 s）にせず、zone の全ホストに対する長期コミットメントを
  避けるため 1 年で止める。
- 値は `src/server.ts` の `HSTS_DIRECTIVE` 1 箇所だけが所有する。
  他の場所（テスト・`_headers`・生成スクリプト）に書くと
  `scripts/check-hsts/policy.mjs` が exit 1 になる。この定数は
  **export しない**: Cloudflare Worker の entry module は handler 以外を
  export できず、`export const` にすると workerd が
  `Incorrect type for map entry 'HSTS_DIRECTIVE'` で起動に失敗する。
  gate は module の namespace ではなく `src/server.ts` のソース文を読む。

### 検証（4 層）

| Layer | 何を証明するか | Where |
| --- | --- | --- |
| 実行時スイート | HTTPS での SSR / 外部境界 / リダイレクトが正確に意図した値を 1 つだけ持つこと、http では 0 個であること、値に `includeSubDomains` / `preload` が無いこと | `test/contract/edge/transport-security.test.ts`（workerd pool） |
| 静的 gate | 宣言が 1 箇所だけであること、`max-age` が許可域（1 日〜2 年）であること、未知 directive が無いこと、`includeSubDomains` / `preload` が無いこと、コード全体のリテラルが canonical と一致すること | `scripts/check-hsts/policy.mjs`（fixture は `scripts/check-hsts/policy.test.mjs`） |
| E2E（local） | `pnpm preview`（`http://127.0.0.1:3000`）の応答に HSTS が無いこと。plaintext 配信を「HTTPS 化済み」に見せない | `tests/browser/smoke.spec.ts` |
| E2E（production、read-only） | canonical origin の**各 surface**（`/` と `/api/v1/health`）がそれぞれ host-scoped な値であること | `tests/browser/prod/smoke.spec.ts`（`workflow_dispatch` 手動 / 毎日 schedule / `pnpm run e2e:prod`） |

静的 gate 単体の実行:

```bash
node scripts/check-hsts/policy.mjs
```

gate は Cookie の `Max-Age` と Cache-Control の `max-age` を
HSTS と見間違えないよう、token 名ではなく**文脈**（`_headers` の
`Strict-Transport-Security:` 行、または `max-age` を含む文字列リテラル）で
判定する。対象は単一引用符・二重引用符・**テンプレートリテラル**の
3 種すべて（`` c.header(HSTS_HEADER, `max-age=…; includeSubDomains`) ``
のような拡張も走査対象）。RFC 6797 の directive 名は大文字小文字を
区別しないため、`MAX-AGE=…` も同じ候補として読み、canonical との比較も
case-insensitive に行う（Set-Cookie の `Max-Age` は属性の正確な綴りで
単独のときだけ Cookie として除外する）。`+` で連結されたリテラルは
**1 つの式として畳み込む**ため、`'max-age=31536000' + '; includeSubDomains'`
は拡張として落ちる。連結の相手がリテラルでない場合
（`SUFFIX + 'max-age=…'`、`HSTS_DIRECTIVE + '; …'`）は実行値が
静的には不明なので「composed at runtime」として報告する。
コメントは走査前に空白で埋めるため、
doc comment の markdown（`` `max-age=0` ``）を宣言と誤読しない。
`max-age` の一部が Cache-Control / Set-Cookie の token を伴う文字列
（`public, max-age=31536000, immutable` など）は他ヘッダーの値と
みなして対象外にする。RFC 6797 が定義しない token を含むリテラル
（`max-age=31536000; includeSubDomains; report-uri=x`）や、実行時に
組み立てられるため比較できないリテラル（`max-age=${seconds}`）は
「読み飛ばす」のではなく**違反として報告する**。fixture ファイル
（`*.test.*` / `*.spec.*`）は違反を意図的に植えるため対象外で、
実行時スイートと canonical 値の不一致は
`test/contract/edge/transport-security.test.ts` が落とす。

production smoke は **deploy 後**の観測専用である。HSTS を返す Worker
が本番に載る前に `pnpm run e2e:prod` を走らせると
「Worker policy is not live」で失敗するのが正しい挙動であり、
deploy 前のベースライン取得には
[`docs/runbook/secrets/issue-139-rotation.md`](runbook/secrets/issue-139-rotation.md)
の transition フェーズ
（`pnpm run e2e:prod:transition`、この検査を skip する）を使う。

### includeSubDomains / preload を付ける条件

両方とも **コード変更ではなく owner 決定**であり、下列を先に満たすまで
不可（gate が機械的に落とす）。

1. **サブドメインごとの HTTPS 到達性の監査**が本ドキュメントに
   記録されていること。zone には現在 `rebuildup.dev` 以外にも
   `media.rebuildup.dev`（R2 custom domain。Issue #634 以降
   `MEDIA_PUBLIC_BASE_URL` は `https://rebuildup.dev/media` を指すが、
   この attachment は撤退作業まで残る）が存在する。HTTPS 応答できない
   サブドメインが 1 つでもあれば、そのホストは `max-age` の間だけ
   到達不能になる。
2. **zone 設定側で HSTS を有効化**していること。zone の
   Edge Certificates → HSTS が Worker ヘッダーと二重にならないか
   確認する（両方が付く場合、ブラウザはカンマ区切り directives として
   解釈する。Worker は「既にヘッダーがある応答には付けない」ガードを
   持つが、zone 側は Worker から制御できない）。
3. `preload` はさらにブラウザ preload list への申請が prerequisite で、
   取り下げに月単位を要する。申請しない。

段階的な ramp（値を変更する場合は必ず gate とテストも同時に更新する）:

| 段階 | 値 | 条件 |
| --- | --- | --- |
| 1（現状） | `max-age=31536000` | HTTPS 到達性を local workerd で確認済み |
| 2 | `max-age=63072000` | 運用実績に基づいて長期化の可否を判断 |
| 3 | + `includeSubDomains` | サブドメイン監査（上記 1）が記録されていること |
| 4 | + `preload` | preload 申請の判断（上記 3） |

### 観測していないもの / 捏造していないもの

- **Cloudflare zone 設定**（Always Use HTTPS、Edge Certificates →
  HSTS、Minimum TLS Version 等）は dashboard 側の状態であり、
  Wrangler 設定ファイルには現れない。本 Issue はこれを変更せず、
  本番を触って観測もしない。production で実測するのは
  `tests/browser/prod/smoke.spec.ts` の read-only GET のみ。
- **本番の TLS チェーン / リダイレクトの実測値**は本 PR の証跡に
  含まれない（本番を破壊的操作に触れないという受け入れ条件のため）。
- **サブドメインの HTTPS 対応状況**は未監査。したがって
  `includeSubDomains` は付けない。
- 新規の HTTPS 強制機構（リダイレクト Worker、redirect rule、
  新しい endpoint）は追加していない。

### 運用契約

本 Issue で変更するのは**レスポンス header 1 つ**の付与のみ。
認証（Better Auth / API key）、rate limit、Cloudflare binding
（`DB` / `MEDIA` / `ASSETS`）、Tool Registry 依存、外部 HTTP 契約、
キャッシュポリシー（Issue #291）はいずれも不変。`_headers` には
一切変更を加えていない（Static Assets は本ポリシーの対象外という
判断であり、意図的な据え置き）。

## Step-up re-authentication

A live admin session (30-day `session.expiresIn`, ADR-0009 §8) is the
right precondition for *reading* the admin surface, but not for
*granting standing authority*: an API key issued at `/admin/keys`
outlives the session that created it. So that one operation asks the
operator to re-confenticate their password first (step-up), with a
five-minute window keyed on the server-resolved session id.

Implementation, the states it distinguishes (`required` / `confirmed`
/ `expired` / `rejected`), why the grant lives in D1 rather than in a
signed cookie, and why the refusals the UI branches on travel as
returned outcomes rather than thrown errors (TanStack Start's
`ShallowErrorPlugin` drops an `Error` subclass's own properties on the
wire) are recorded in
[`security/step-up-authentication.md`](security/step-up-authentication.md).
Verification runs in the local workerd pool; no production account or
credential is used.

## Test scope: local workerd vs real Cloudflare

`@cloudflare/vitest-plugin` runs SELF tests inside a local workerd
pool with **Miniflare-simulated** D1 / R2 / KV bindings. This proves:

- The Worker entry dispatches the request correctly.
- Hono handlers see the binding through `c.env.<binding>`.
- The D1 / R2 client API surface (`prepare`, `first`, `head`, …)
  behaves as documented.

It does **not** prove that real Cloudflare D1 / R2 resources
exist or are reachable. Real-resource smoke requires:

1. Real D1 `database_id` and real R2 `bucket_name` declared in
   `wrangler.jsonc`.
2. Production deploy via Cloudflare Workers Builds (canonical
   path — uses the `build_token_uuid` binding registered in
   Cloudflare project settings, NOT `CLOUDFLARE_API_TOKEN`). For
   local-diagnostic deploys the operator may instead use
   `pnpm deploy` with `wrangler login` (OAuth) or an explicit
   `CLOUDFLARE_API_TOKEN` env var; see
   [`docs/security/cloudflare-api-token-inventory.md`](security/cloudflare-api-token-inventory.md)
   for the consumer / non-consumer map.
3. A `curl` smoke against the deployed Worker URL: `/`,
   `/api/v1/health`, `/api/v1/db/ping`, `/api/v1/media/ping`.

This real-resource smoke is part of the 0.1.0 release cut (#009
in `docs/release.md`), not the per-binding local SELF tests (#006
/ #007). Until #009 lands, "D1 / R2 binding works" means **"the
binding API is reachable in the local workerd pool"**, not
**"the production database is online"**.

## R2 object visibility (public keys vs private objects)

Portfolio media is delivered by the **Worker** at
`https://rebuildup.dev/media/<key>` (Issue #634). The R2 custom domain
(`https://media.rebuildup.dev/<key>`) is a residual: as long as that
attachment is live in the Cloudflare account, it bypasses the Worker and
any key that exists in the `MEDIA` bucket can be fetched by anyone who
can guess it. Retiring it is an operator step recorded in
[`docs/security/data/r2-media-visibility.md`](security/data/r2-media-visibility.md);
pointing `MEDIA_PUBLIC_BASE_URL` back at it is the break-glass rollback.
`src/cloudflare/media/visibility.ts` (Issue #459) owns one
rule for the repository — a key is publicly servable only when it is
well-formed and lives under an explicitly declared **public prefix**
(`portfolio/`, `reactions/`); private and undeclared namespaces fail
closed.

The rule is **enforced in production code on every key-handling path**:
`composeMediaUrl`, `getImageStream` / `GET /api/v1/reaction-images/:id`,
and since Issue #634 the delivery adapter `createPublicMediaDelivery`
reached through `GET|HEAD /media/<key>` (`src/http/media/router.ts`).
That route additionally asks the owning obligation whether this
particular object is published (a D1 row), serves only the media types
the producers write, and answers every refusal with the same bodyless
404 carrying `no-store` — no 403 and no reason code, so the boundary is
not an existence oracle. The listing walk (`listPublicMediaKeys`) has no
production caller and no listing route exists.

Verified against the local workerd R2 fixture only — object enumeration
and a `cover-<n>` sequential sweep over the published key layout — by
`test/contract/r2/media-visibility.test.ts`. The bucket-level half
(unpublished objects must not sit in a custom-domain-served bucket) is
operator-side; the **key-set** half of it is closed since Issue #577 by
a read-only audit that classifies every key in the `MEDIA` bucket with
the same `isPublicMediaKey` predicate the code gates use and fails the
release gate on one key outside `PUBLIC_MEDIA_PREFIXES`
(`pnpm run r2:media:audit`, operator-run because CI holds no Cloudflare
credential; fail-closed and status-only). The residual is now the
**custom-domain path only**: an unpublished object that lives inside
`portfolio/` is refused by the Worker route, but the attached custom
domain would still serve it. Issue #459 must not be closed on repository
gates alone until that attachment is retired. Full
scope and procedure:
[`docs/security/data/r2-media-visibility.md`](security/data/r2-media-visibility.md)
and [`docs/runbook/data/r2-media-key-set-audit.md`](runbook/data/r2-media-key-set-audit.md).

## Operator account MFA (operational record)

The four control-plane accounts this project depends on — GitHub,
Cloudflare, Infisical (the runtime-secret SoT, ADR-0015) and the
registrar — have no MFA state a Worker can read, and reading one would
mean holding a provider credential this repository refuses to hold
(AGENTS.md §4). What *is* auditable is the operator's own record of
having checked them, so Issue #469 makes that record the subject:

- **SoT**: `quality/ledgers/mfa-ledger.json` — a schema with no field in
  which an account identifier, a recovery code or a TOTP seed can be
  written. A row is `{ service, confirmed_at, factors[{ kind,
  confirmed_at }] }` and nothing else.
- **Gate**: `pnpm run check:operator-mfa` classifies every required
  service as `confirmed` / `unconfirmed` / `stale` / `missing`, and the
  ledger as a whole as `OK` / `OUTSTANDING` / `UNDECIDABLE`
  (exit 0 / 1 / 2). It is fail-closed, status-only, and deliberately not
  wired into `validate:*`: the four account states are not observable from
  CI, and the shipped ledger is unconfirmed until the owner fills it in.
- **What it does not prove**: that an account actually has two factors
  enrolled. Only the record is verified; the console is human-side.
- Policy defaults (`min_factors: 2`, `require_phishing_resistant: true`,
  `max_confirmation_age_days: 180`) ship as `policy.status: "proposed"`
  and await owner ratification.

Scope and procedure:
[`docs/runbook/secrets/mfa-verification.md`](runbook/secrets/mfa-verification.md).

## R2 media restore (deleted public image)

The other half of the storage story is what happens when an object is
**gone**, not when it is visible. Nothing in this repository
re-creates a portfolio image: `portfolio_media` points at an R2 key,
the bucket holds the bytes, and the only thing that can put a deleted
object back is a **retained source captured before the deletion**.
`src/cloudflare/media/restore.ts` (Issue #462) owns that procedure as
a fail-closed model with three invariants:

1. the visibility gate runs **before any write**, so a restore can
   never republish a private or undeclared namespace;
2. the retained bytes must match the manifest (sha256 / byte length /
   content type) **before** the upload, so the wrong image is never
   written under a published key;
3. the object is **read back** and re-compared, so a truncated or
   mislabelled upload is reported as a failure rather than as a
   restore.

The states that are *not* a restore are part of the contract:
`refused_key`, `missing_source` (nothing was retained, and guessing
would substitute content silently), `metadata_drift`, and
`undecidable` (exit 2, so "could not check" never shares a signal with
"checked and fine"). The result object is **status-only by
construction** — it holds a verdict, a reason code, and the checks
that ran, and no object key, key fragment, namespace, or source path.

Verified against the local workerd R2 fixture — an object is really
deleted and then really restored, and delivery returns to 200 — by
`test/contract/r2/media-restore.test.ts`, plus a credential-free
fixture proof (`pnpm run r2:restore:proof`, seven recorded cases
under `quality/fixtures/r2-media-restore/`). **No production write is
performed by the repository**: a real restore needs an R2-scoped
credential that no workflow here holds, so it is an operator step.
Procedure, deletion handling, metadata contract and failure
behaviour: [`docs/runbook/data/r2-media-restore.md`](runbook/data/r2-media-restore.md).
Residual: `portfolio_media` records `r2_key` and `content_type` but
**no digest and no byte length** (`migrations/0007_portfolio.sql`), so
the manifest is an operator-side artefact today; adding those columns
is a separate schema decision.

## Session lifecycle (sign-in / sign-out)

Better Auth (`src/cloudflare/identity/better-auth.ts`, ADR-0009) owns the
session; the admin gates that consume it live in
`src/admin/auth/load.ts` and the `/admin/*` route loaders. The
behavioural contract is pinned by
`test/contract/auth/session-logout.test.ts` (Issue #439):

| Property                                                          | How it is proven                                                                 |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| A sign-in session authorizes `/admin` and `/api/v1/auth/get-session` | positive case: the issued cookie resolves the user (with role) and the dashboard renders 200 |
| The same cookie is refused after sign-out                         | negative case: `get-session` resolves no user, `/admin` and `/admin/keys` 307 to `/admin/login`, and the D1 `session` row is deleted |
| Sign-out clears the browser cookie jar                            | `Set-Cookie` re-issues `better-auth.session_token` **and** `better-auth.session_data` with `Max-Age=0` |
| A client-supplied cookie is never promoted by sign-in            | fixation case: an attacker-planted value resolves to no session before *and* after login; the server issues its own token |
| A rejected sign-out does not invalidate the session               | an `Origin` mismatch is refused (4xx) and the session row survives |
| Replaying a dead cookie is a no-op                                | a second sign-out neither errors nor resurrects a session                          |

Two notes on reading that table. The redirect is pinned as **307**
(TanStack Start `redirect()`) and the **exact** path is asserted, so a
role denial (bounced back to `/admin`) can never be mistaken for a
session denial (`/admin/login`). And the cookie names are the test
pool's un-prefixed form: under `https://` — production, where
`BETTER_AUTH_URL=https://rebuildup.dev` is pinned by ADR-0014 — Better
Auth prefixes both with `__Secure-`, so the production names are
`__Secure-better-auth.session_token` / `__Secure-better-auth.session_data`.
The local pool (no `baseURL`) exercises the un-prefixed form; the
prefix is a transport attribute, not a contract change.

Run it locally:

```bash
pnpm exec vitest run test/contract/auth/session-logout.test.ts
```

Every request goes through the local workerd pool, because sign-in and
sign-out write and delete D1 rows; running this against production
would mutate the operator's database and could invalidate the live
admin session. Fixture identities are local (`.test.local` addresses,
throwaway password) and cookie values are never printed — they are
never used as an operand of an assertion at all (vitest echoes both
operands of a failed `expect`), only cookie names, attributes, and
non-printing identity comparisons are asserted on.

Known residual (open owner decision, Issue #439): `session.cookieCache`
is enabled with `maxAge: 5 * 60`, so a party that captured BOTH
`better-auth.session_token` and `better-auth.session_data` *before* the
logout can replay the pair until the cache cookie expires — the cache
answers without consulting D1. A real browser is not exposed (the
sign-out response clears the pair), but the window is a real deviation
from "logout invalidates the session immediately", and closing it means
re-tuning the auth policy ADR-0009 owns. Until an owner decision is
taken, the window is **documented, not closed**.

The suite watches it as one `it.fails` case that asserts the *desired*
outcome ("a pair captured before sign-out is refused afterwards") and
therefore fails today. Because `/api/v1/auth/get-session` has no 401
path — an unknown or deleted session answers 200 with a `null` body —
"refused" is asserted as "resolves to no user" plus the `/admin`
redirect, never as a status code. The case fires on either remedy:
disabling the cache means no `session_data` cookie is issued at all, so
there is no pair to replay; shrinking it means the pair expires instead
of outliving the logout. Either way `it.fails` reports the unexpected
pass and the case is converted to a plain `it`. (Disabling the cache
also requires re-tuning the "sign-out clears the browser jar" case,
which by construction requires a cache cookie to clear.)

A redacted transcript of the observed responses is kept at
[`docs/verification/security/session-logout-e2e.webp`](verification/security/session-logout-e2e.webp).

## Inventory at 0.1.0

| Package                     | Pinned version | Notes                                 |
| --------------------------- | -------------- | ------------------------------------- |
| `wrangler`                  | `^4.131.0`     | Cloudflare Workers toolchain          |
| `@cloudflare/vite-plugin`   | `^1.0.0`       | Vite <-> Workers bundling             |
| `@cloudflare/vitest-plugin` | `^1.0.0`       | Worker test pool (local Miniflare)    |
| `@tanstack/react-start`     | `^1.168.52`    | Framework                             |
| `@tanstack/react-router`    | `^1.168.52`    | Router                                |
| `hono`                      | `^4.13.7`      | External HTTP boundary                |
| `@pandacss/dev`             | `^1.12.1`      | Styling                               |
| `@biomejs/biome`            | `^1.9.4`       | Format + lint                         |
| `actionlint`                | latest         | Workflow YAML lint (CI step)          |
| `storybook`                 | `^8.6.18`      | Design-system preview (dev only)      |
| `@playwright/test`          | `^1.63.0`      | E2E suite (chromium)                  |
| `vite`                      | `^7.1.0`       | Bundler                               |
| `vitest`                    | `~4.1.0`       | Test runner                           |
| `react` / `react-dom`       | `^19.2.0`      | UI runtime                            |
| `typescript`                | `^5.9.0`       | Language                              |

## Boundary contracts

Operational contracts for the boundaries that accept untrusted input are
recorded next to this file, so a reviewer can read the shipped rule and not
only the diff that introduced it.

| Document | Boundary |
| --- | --- |
| [`security/image-upload-guards.md`](security/image-upload-guards.md) | Admin reaction-image upload: declared MIME vs magic bytes, size, file name, SVG refusal, safe failure copy (#458) |

## Automated checks

- Per-capability threat model ledger (Issue #479):
  `pnpm run threat:model:check` resolves every feature unit's assets,
  trust zones, boundaries, STRIDE threats and review questions against
  the repository, and **fails** on any claim that does not point at
  something real — an asset whose `source_of_truth` is neither a file
  that exists nor the name of a runtime secret the Worker really binds
  (an invented name, or an audit-only one that is never bound, fails
  too), a node naming a `source` file that does not exist, a control or
  mitigation pointing at a file nobody shipped, a `live` capability
  carrying an uncovered threat, or a review item that is not a question. The ledger records assets by name and
  never by value: every string is shape-scanned with
  `scripts/_secret/scan.mjs#looksLikeCredentialValue`, and a credential
  shape fails the gate with a JSON pointer in the message and nothing
  else. Manifest `quality/security/threat-model.json`, contract and reading guide
  [`docs/verification/security/threat-model.md`](verification/security/threat-model.md),
  verification report
  `docs/verification/security/threat-model-diagram.webp`. Text scan
  only: no Worker, no binding, no network, no secret.
- Cloudflare configuration drift gate (Issue #480):
  `pnpm run cf:config:drift:check` compares the production Worker
  surface, the development surface, the Workers Builds build / deploy
  commands and the static-asset `_headers` coverage against the recorded
  contract in `quality/config-drift.json`, and fails on a
  single differing item. It reads no credential, calls no Cloudflare API
  and mutates nothing, so it is part of `validate:fast` and therefore of
  every release. A `secret` binding is compared as a NAME, and a text var
  value that differs from the record is printed as `<redacted len=N>`
  rather than as text. It does not claim the built artifact
  (`cloudflare:contract:check:build`), the live Worker binding state, or
  the Cloudflare Dashboard settings. Runbook:
  [`docs/runbook/ci/cloudflare-config-drift.md`](runbook/ci/cloudflare-config-drift.md);
  verification report `docs/verification/security/cloudflare-config-drift.webp`.
- Log redaction gate (Issue #467): `pnpm run log:redaction:check`
  fails when `src/**` writes to `console.*` outside `src/logging/`, or
  when an operator script prints a secret-named value. The contract,
  the coverage matrix, and the re-run procedure live in
  [`docs/security/log-redaction.md`](security/log-redaction.md); the
  verification report it produces is committed at
  `docs/verification/security/log-redaction-test.webp`.
- Secret scanning: enabled as an asynchronous CI job (see
  `quality/profile.yaml#security_gates.secret_scanning`), plus a
  deterministic pre-merge gate in this repository — `pnpm run secret:scan`
  over tracked and untracked-not-ignored files, and `pnpm run
  secret:scan:bundle` over the built bundle, both inside `validate`.
  Findings are status-only (path, line, detector, length, SHA-256 prefix)
  and never render the matched value. Runbook:
  [`docs/security/supply-chain/secret-scan.md`](security/supply-chain/secret-scan.md).
- Supply-chain SBOM: CycloneDX 1.6, generated from `pnpm-lock.yaml`,
  `package.json`, `pnpm-workspace.yaml` and `src/tools/manifest.json`
  by `pnpm run sbom:build`, verified against the live lockfile by
  `pnpm run sbom:check` inside `validate:fast`. The generator reads no
  environment credential, no `.dev.vars` file, no Infisical export and
  no Worker secret value; the gate rejects a document that contains a
  declared runtime-secret *name* or a credential-shaped value. CI
  retains the document as the `sbom-<sha>` workflow artifact, and the
  release attachment step is human-gated. See
  [`docs/runbook/ci/sbom.md`](runbook/ci/sbom.md).
- Dependency advisory gate: enabled (Issue #470, see
  `quality/profile.yaml#security_gates.dependency_review`). The
  `Dependency advisory audit` step of the `validate` job checks the
  committed lockfile with `pnpm audit --json` and evaluates it against
  the reviewed declaration in `quality/security/advisory-gate.json`:
  `critical` / `high` are the declared blocking severities, an approved
  exception is a record — keyed by `(advisoryId, package)`, because one
  advisory commonly spans several packages — carrying a reason, an
  approver, a tracking issue and an expiry date, and advisory data that
  cannot be read fails closed (exit `3`) instead of being reported as
  "0 vulnerabilities". A usage mistake or a malformed declaration is
  exit `2`, never a security verdict. The gate runs in CI rather than in
  `validate:fast` because it needs the registry advisory endpoint; the
  decision logic is in `scripts/check-dependency/advisories.mjs` and the
  same verdict is reproducible with `pnpm run dep-audit:check`. It ships
  with `enforcement: block` (Issue #645), so a blocking finding that no
  approved exception covers fails the `validate` job; the exception
  ledger is empty — the `braces` record was retired in Issue #704 when
  the advisory was withdrawn upstream — so every `critical` / `high`
  finding blocks, and an expired record would block again.
  Runbook:
  [`docs/runbook/ci/dependency-advisories.md`](runbook/ci/dependency-advisories.md).
- Code scanning (SAST): deferred.
- Container scanning: not applicable (no `Containerfile` at 0.1.0).
- Workflow YAML lint runs through `pnpm run lint:ci` inside the
  `validate` job (actionlint 1.7.12, downloaded by
  `scripts/tasks/lint.mjs`). Biome does not lint `.yml`.
- Workflow supply-chain audit runs through `pnpm run ci:pins:check`
  inside `validate:fast` (`scripts/check-workflow/pinning.mjs`, Issue
  #472). It fails on a `uses:` that is not a full commit SHA, a job
  token that is not least privilege, a workflow that can reach a
  secret value, or a production deploy / Release publish from CI. It
  fails closed: a `jobs:` / `permissions:` / `on:` / `uses:` shape it
  cannot read is a finding, not an inherited default. Contract, pin manifest and update
  procedure:
  [`docs/security/supply-chain/actions-pinning.md`](security/supply-chain/actions-pinning.md).

- Outbound URL matrix (Issue #453) is regenerated from the shipped
  adapter by `pnpm run security:ssrf:report`; the committed artefact
  and its reading guide are in
  [`docs/verification/security/`](verification/security/).
- Redirect-target matrix (Issue #454) is regenerated from the shipped
  guard by `pnpm run security:redirect:report`; the committed image and
  its reading guide are in
  [`docs/verification/security/`](verification/security/).
- Embed policy (Issue #448) is asserted at runtime by
  `test/contract/edge/frame-ancestors.test.ts` and, for the Static
  Assets half no runtime test can observe, by
  `pnpm run security:embed:check`; the committed report is in
  [`docs/verification/security/`](verification/security/).

## Error redaction (Issue #457)

The external HTTP boundary (`src/http/**`) and the public
server-function surfaces must never answer a client with an internal
error. "Internal" means: a stack trace or source location, a
SQL / D1 / R2 message, a table or column name, a binding name, a
secret or secret binding name, or the text of a caught exception.

### Boundary 5xx contract

`src/http/core/errors.ts` owns the only redaction path for 5xx responses.
Every body is exactly:

```json
{
  "error": "internal_error" | "service_unavailable",
  "message": "<repo-authored sentence>",
  "request_id": "<correlation id>"
}
```

The caught error is handed to the redacting logger and to nothing else.

| Concern | Contract |
| --- | --- |
| Correlation | `request_id` is byte-identical to the `X-Request-Id` response header. In the **log line** the id is printed only when this Worker minted it (Issue #467: a 32-hex id is indistinguishable from an opaque credential, so the redaction layer proves the mint format before printing it; a client-supplied id is replaced by `[redacted-correlation]` there — see the open decision below). A client-supplied `X-Request-Id` is reused when it matches `^[A-Za-z0-9._:-]{1,128}$` — the trace-id alphabets in real use (hex, UUID, W3C `traceparent`, dotted service ids) — so a reporter can be traced in the response; anything else (empty, too long, spaces, control characters) is replaced by a freshly minted 128-bit hex id. The charset is not cosmetic: since #457 the id is published in the **body** too, so an unconstrained echo would let any client string ride inside a documented contract field. |
| Ops probes | `/api/v1/health`, `/api/v1/db/ping` (200) and `/api/v1/media/ping` (404 `key_not_found`) keep their documented bodies, including the `binding` field. Only the **failure** branch changed: the old `{"status":"binding_error","binding":"d1"\|"r2"}` 503 is now the redacted body above. The request path already identifies which probe failed, so no operational signal is lost. |
| Minting outside `/api/v1/*` | `resolveRequestId` mints an id when the request-id middleware did not run — that is, the `/webhooks`, `/oauth`, and `/integrations` prefixes. None of those prefixes has a handler yet, so the branch is currently unreachable in production; it exists so that a future handler on those prefixes is correct by default rather than by remembering. |
| Auth | 401 / 403 bodies are unchanged (`missing_authorization`, `invalid_api_key`, `missing_scope`). They carry no server state, and the correlation id is still available through the `X-Request-Id` header. |
| 4xx bodies | Router-owned rejection bodies may echo a **repo-authored** validator message (a closed set: `kind must be one of: emoji, image`). They never echo an error object, a table name, or a stack. |

Open question (deliberately not decided here): whether the `binding`
field in the **200 / 404** probe bodies counts as internal
information. The failure branch no longer publishes it and the success
branch still does; this record states that fact rather than claiming
the binding is hidden.

Open question (deliberately not decided here, Issue #467
reconciliation): whether a **client-supplied** `X-Request-Id` still has
to be greppable in the log line. The redaction contract masks any
24+ character opaque run, so the log now prints the id only when the
Worker minted it, and answers `request_id=[redacted-correlation]`
otherwise. The response contract (body + header) is unchanged. If
tracing a client-supplied id matters operationally, a different,
deliberately non-reversible value (for example a truncated fingerprint)
has to be designed and reviewed as its own change; that decision was
not taken here.

### Server-function surfaces

TanStack Start serialises a thrown handler error into the
`/_serverFn/*` payload through `ShallowErrorPlugin`, which copies the
**message**. A raw D1 failure would therefore render
`D1_ERROR: no such table: …` on a public page.

Two rules cover the public server functions, and which one applies is
a property of the surface:

| Surface | Rule |
| --- | --- |
| `src/portfolio/public.ts` (`project` / `adjacent` / `list`) and `src/about/render/public.ts` (`about`) | The read **is** the page. A failure throws through `withPublicErrorBoundary` (`src/portfolio/public-errors.ts`): the internal error is logged once with a short `ref`, and the thrown error carries `portfolio_unavailable (ref=…)` — 16 hex chars — instead. `/about` uses the same boundary because its `experience` subset is composed from the same public portfolio rows, so it failed through the same mechanism. |
| `src/home/reactions/load.ts` (the `/` widget) | The read is an **input** to a widget on a page that must render regardless. Both legs are best-effort: the `reaction_emoji_catalog` read and the upstream `fetch` degrade to an empty catalog / empty aggregate list and log the internal error, so a storage or transport outage costs the widget its content rather than the home page its error screen. The sibling home loaders already worked this way (`getHomeCounter`, `getHomeSystemStatus`, `probeCloudflareHealth`); #457 brought `getHomeReactions` in line. |

### Verification

- Unit: `src/http/core/errors.test.ts`,
  `src/portfolio/public-errors.test.ts`, and the degradation cases in
  `src/home/reactions/load.test.ts`.
- Local worker: `test/contract/errors/redaction.test.ts` drives the
  real boundary (real middleware, real rate-limit binding, real D1)
  for accepted, rejected, and failed requests — including a real D1
  failure produced by dropping the `reactions` table, and injected
  D1 / R2 binding failures for the 503 branch. The same suite
  asserts the three rendered public screens through the real SSR
  pipeline: `/portfolio` and `/about` answer 500 with
  `portfolio_unavailable (ref=…)` and no D1 marker anywhere in the
  HTML, and `/` still answers 200 with a degraded reactions widget
  when `reaction_emoji_catalog` is absent.
- Screenshot:
  [`docs/verification/security/error-redaction-page.webp`](verification/security/error-redaction-page.webp),
  regenerated with `node scripts/capture-error/redaction-report.mjs`
  (or `pnpm run capture:error-redaction-report`). The page renders the
  responses the Worker actually produced; it contains no credential.
  The committed artefact is WebP (width ≤ 1600 px, quality 80) rather
  than PNG: Playwright cannot write WebP, so the capture script
  re-encodes the screenshot buffer with the `sharp` devDependency and
  never writes the intermediate PNG.

## Search index boundary (robots.txt is not access control)

`GET /robots.txt` and `GET /sitemap.xml` are served by
`src/http/seo/` (Issue #420: TanStack Start 1.168 cannot answer a
non-HTML document from a route file, so they are external-boundary
routes). What is a **contract** is `scripts/lib/runtime/boundary.mjs`: it
classifies every route in the generated route tree as crawlable /
indexable / `noindex`, and `pnpm run index:boundary:check` (part of
`validate:fast`) fails when the served documents contradict it.
Inspect the per-route intent with `pnpm run index:boundary:report`.

There is deliberately **no committed `public/robots.txt`**: Cloudflare
Static Assets answers a matching asset BEFORE the Worker runs
(`assets.run_worker_first` is unset), so a file in `public/` would
silently shadow the route instead of documenting it.

The boundary has exactly two halves, and they are not interchangeable:

- **Crawl control** — `Disallow` in `robots.txt` keeps a URL out of
  the crawl. The served policy declares none today, and in particular
  none for `/admin`: the admin subtree is de-indexed by its own
  `noindex` meta, which is only readable at fetch time, so blocking
  the crawl would leave the URLs "indexed, though blocked by
  robots.txt". The gate rejects that combination (`noindex-blocked`)
  rather than trusting this paragraph. Crawl budget for the machine
  boundaries (`/api/v1`, `/webhooks`, `/oauth`, `/integrations`,
  `/_serverFn`) is the SEO owner's call — they answer 401/404 rather
  than serving a document, so the contract neither demands nor forbids
  a rule for them.
- **Index control** — `<meta name="robots" content="noindex, nofollow">`
  is what actually removes a URL from the index. It is declared by the
  page itself (`src/routes/admin.tsx` for the whole admin subtree, and
  the Tool shell routes), which is why those pages stay crawlable: a
  page a crawler cannot fetch cannot deliver its own noindex, and
  Google then reports the URL as "Indexed, though blocked by
  robots.txt".

Neither half is authentication. `robots.txt` is a public document
served to anonymous clients — `curl`, a browser, or a scraper ignores
it — so the admin surface stays protected by `requireAdmin()`
(`src/admin/auth/require-admin.ts`) and `/api/v1/*` by the API-key
middleware. `test/contract/edge/index-boundary.test.ts` proves the two
are independent: a `Googlebot` User-Agent gets no privilege on
`/admin` or `/admin/keys`, and the API boundary still answers `401`.

The gate fails loudly rather than silently on: a site-wide
`Disallow: /`, a raw-prefix `Disallow` that would shadow a sibling
public route, an `indexable` route that a rule blocks, a route
de-indexed by its own `noindex` meta that is also kept out of the
crawl (`noindex-blocked` — the combination this paragraph describes),
a crawl-blocked route that lost its rule, a `noindex` meta on a public
route, a sitemap entry whose route does not exist (or vice versa), a
sitemap URL that disagrees with the page's own `canonical`, a sitemap
rendered off the canonical origin, a `Sitemap:` directive that is not
the canonical one, and any new route that has no declared index intent.
The meta and canonical checks strip comments before matching, so a
declaration that only survives in a comment — or that splits
`name: 'robots'` and `content: 'noindex'` across two entries — does
not count.

## Dependency install lifecycle scripts

`pnpm install` can execute third-party code before any repository
test exists. pnpm 12 is default-deny for that: only the packages
listed as `true` in `pnpm-workspace.yaml#allowBuilds` (or in
`#permissions`, which supersedes it) run their `preinstall` /
`install` / `postinstall` hooks.

That list is audited, not remembered:

- `quality/security/install-scripts.json` records, per package, whether the
  build is actually needed and why. `default_decision` is `block`;
  a record without a `justification` is rejected.
- `pnpm run install:scripts:check` (part of `validate:fast`) fails
  when an installed package can execute code at install time with no
  reviewed record, when the policy decision and pnpm's execution
  allow-list disagree in either direction, when a grant survives only
  in the legacy `onlyBuiltDependencies` list, or when an installed
  manifest grows an undocumented hook. "Can execute" includes an
  implicit `node-gyp rebuild` for a package that ships `binding.gyp`
  and the `prepare` of a git-hosted dependency. It warns when an
  allow-list entry buys no build, and on stale records.
- The audit is **status-only**: it reads package manifests plus those
  two policy files and prints package names, versions, hook names and
  policy text. No secret value (`.dev.vars`, Infisical, Worker
  secret) is read or printed, and nothing in the runtime / deploy
  path is touched.

Operator procedure (what each failure means, how to remediate, and
the recorded high-risk entry) lives in
[`docs/runbook/ci/install-script-audit.md`](runbook/ci/install-script-audit.md).
Tool-side / upstream changes are deliberately out of scope for the
audit itself (Issue #474): the gate records the risk and names the
removal condition instead of patching a dependency.

## Browser binaries (Playwright)

`pnpm run e2e` runs against `pnpm dev` (locally) or a deployed Worker
URL via `PLAYWRIGHT_BASE_URL`. The Chromium browser binary used by the
E2E suite is downloaded on demand:

- Locally: `pnpm run e2e:install` (`playwright install --with-deps
  chromium`). The `--with-deps` flag uses `sudo apt-get install` on
  Linux to add the system shared libraries Chromium needs
  (`libnspr4.so`, etc.) — operators should review this command before
  invoking it. The sandbox where development happens has no `sudo`,
  so `e2e:install` fails there; on CI runners `sudo` is available.
- On CI: the `Install Playwright Chromium` step in
  `.github/workflows/ci.yml` runs `pnpm exec playwright install
  --with-deps chromium`. The resulting `playwright-report/` artefact
  is uploaded via `actions/upload-artifact@v4` with a 7-day retention
  for triage; it contains the same HTML / traces that the local run
  would emit and must not include credentials or secrets.

Playwright is pinned in `package.json#devDependencies` and the
browser version is locked by `@playwright/test`'s `browsers` manifest
(see `pnpm exec playwright --version`). Bumping Playwright requires
running `pnpm run e2e:install` once after the lockfile update so the
new browser binary is available.

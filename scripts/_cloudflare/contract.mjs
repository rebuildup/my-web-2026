/**
 * Non-secret production / runtime contract (Issue #247, cleanup slice).
 *
 * Split from `scripts/_cloudflare/identity.mjs` on purpose:
 *
 *   - `scripts/_cloudflare/identity.mjs` answers "which Cloudflare resources
 *     does this repository own?" — account, Worker, database, bucket,
 *     local persistence paths. Those are stable for the life of the
 *     resource.
 *   - this module answers "what does the runtime REQUIRE?" — which
 *     secret NAMES must exist on the Worker, which names are retained
 *     for audit but must never be uploaded, and which non-secret
 *     production values are pinned (the canonical origin, the public
 *     media origin).
 *
 * Why a module and not a JSON file
 * --------------------------------
 * The consumer set spans TypeScript and plain Node: `cloudflare.config.ts`
 * imports it, and dozens of `.mjs` scripts and Playwright specs import it.
 * A module is loadable from both with no parser, no `readFileSync`, and
 * no schema to keep in sync. A JSON file would force the TS side to
 * import JSON and the scripts to parse it, and would introduce a SECOND
 * config format — exactly the shape the migration is removing.
 *
 * This is a shared constant, not a second Worker config.
 * `cloudflare.config.ts` remains the sole Worker configuration SoT: it
 * declares the actual bindings, and it derives their NAMES from here so
 * a name can never drift between the config and the deploy-time gate.
 *
 * NO SECRET VALUES BELONG HERE. Only names and non-secret identifiers.
 * Values live in Infisical (ADR-0015 §6) and reach the Worker through
 * the deploy-time secrets file. A value in this module would be a
 * committed credential.
 *
 * The Workers Builds trigger UUID is deliberately ABSENT. It is mutable
 * external state that is discovered, not a contract this repository
 * declares — see the discovery logic in `scripts/infisical-bootstrap/cf.mjs`.
 */

/**
 * Runtime secret names, named so call sites read as prose rather than
 * as string literals. A name appears exactly once in the codebase.
 */
export const WORKER_RUNTIME_SECRET = Object.freeze({
	/** Versioned 2-name `1:<plaintext>` form (Issue #89). */
	BETTER_AUTH_SECRETS: 'BETTER_AUTH_SECRETS',
	/** Home consumer API key, rotated by `scripts/rotate-home/api-key.mjs`. */
	CONSUMER_API_KEY: 'MY_WEB_2026_CONSUMER_API_KEY',
	/**
	 * GA4 measurement ID (Issue #187). A public identifier, but managed
	 * from the Infisical dashboard as a runtime secret so the operator
	 * can set it without a deploy. The placeholder `G-PLACEHOLDER000`
	 * is seeded at merge time; the operator replaces it before cutting
	 * traffic — see `docs/runbook/analytics.md`.
	 */
	GA_MEASUREMENT_ID: 'GOOGLE_ANALYTICS_MEASUREMENT_ID',
	/**
	 * Fine-grained GitHub PAT for the self-hosted Readme Stats cards
	 * (Issue #969). Public-read scopes only — the cards read public
	 * profile data, so a `repo`-scoped token must never sit on the
	 * public Worker. The router scans `GITHUB_README_STATS_PAT_*`, so
	 * `PAT_2..10` can be added later without a contract change; only
	 * the first slot is required.
	 */
	GITHUB_README_STATS_PAT_1: 'GITHUB_README_STATS_PAT_1',
	/**
	 * Owner Discord snowflake the presence card may claim (Issue #320).
	 * Semi-public (visible to mutual guild members) but operator-managed
	 * from the Infisical dashboard like the GA measurement ID, so the
	 * value never lives in committed config.
	 */
	DISCORD_PRESENCE_USER_ID: 'DISCORD_PRESENCE_USER_ID',
});

/**
 * The next deploy's required-secret set — NOT a claim about the live
 * Worker binding state. The two are independent facts:
 *
 *   - this array: the source-controlled desired contract
 *   - the live Worker: changes only via the operator-gated
 *     `scripts/phase-3-plus/prod-flip.mjs`, sequenced per
 *     `docs/runbook/ci/cloudflare-workers-builds.md`
 *
 * The generated Build Output is the deployed truth, and
 * `scripts/check-cloudflare/contract.mjs` compares it against this array.
 */
export const REQUIRED_RUNTIME_SECRETS = Object.freeze([
	WORKER_RUNTIME_SECRET.BETTER_AUTH_SECRETS,
	WORKER_RUNTIME_SECRET.CONSUMER_API_KEY,
	WORKER_RUNTIME_SECRET.GA_MEASUREMENT_ID,
	WORKER_RUNTIME_SECRET.GITHUB_README_STATS_PAT_1,
	WORKER_RUNTIME_SECRET.DISCORD_PRESENCE_USER_ID,
]);

/**
 * Audit-only names: retained in Infisical prod as a recovery trail
 * (ADR-0015 §9), never uploaded to the Worker.
 *
 * If `infisical run` injects one into `process.env`, the deploy path
 * removes it from the sanitized env AND MUST NOT include it in
 * `secrets.json` — that is the "legacy binding resurrects on next
 * deploy" failure mode. `BETTER_AUTH_SECRET` must be absent from the
 * Build Output; the contract check enforces that.
 */
export const AUDIT_ONLY_SECRETS = Object.freeze(['BETTER_AUTH_SECRET']);

/**
 * Canonical production origin (ADR-0014, Issue #43).
 *
 * The bare hostname. Home, Admin, and `/api/v1/*` all serve from it.
 * `*.workers.dev` is debug / infrastructure only and must never appear
 * in ADRs, READMEs, user-facing copy, or example URLs.
 */
export const PRODUCTION_CUSTOM_DOMAIN = 'rebuildup.dev';

/** `BETTER_AUTH_URL` pins the cookie domain and Better Auth `trustedOrigins`. */
export const PRODUCTION_BETTER_AUTH_URL = `https://${PRODUCTION_CUSTOM_DOMAIN}`;

/**
 * Public base URL for portfolio media.
 *
 * Issue #77 Decision 5 originally pointed this at the R2 custom domain
 * (`https://media.rebuildup.dev`), where the edge served every key that
 * exists. Issue #634 moved delivery into the Worker: the URL now carries
 * the `/media` path, so every composed URL passes the namespace and
 * publication gates in `src/http/media/router.ts` before a byte is
 * served. Pointing it back at the custom domain is the break-glass
 * rollback; retiring that attachment is an operator step recorded in
 * `docs/security/data/r2-media-visibility.md`.
 */
export const PRODUCTION_MEDIA_PUBLIC_BASE_URL = `https://${PRODUCTION_CUSTOM_DOMAIN}/media`;

/** Cloudflare zone for the canonical production domain (verified 2026-09-20). */
export const PRODUCTION_ZONE_ID = '7dde90c8a7be8a304300daa719a7de0a';

/**
 * Per-consumer-principal rate-limit bindings (ADR-0010).
 *
 * These are the runtime's only rate-limit layer; the Better Auth
 * api-key plugin's per-key limit is disabled because two layers would
 * gate on the lower budget.
 */
export const RATE_LIMIT_BINDING = Object.freeze({
	WRITE: 'RATE_LIMIT_WRITE',
	READ: 'RATE_LIMIT_READ',
	// Issue #1462 — dedicated management-store buckets (spec §6). These
	// are deliberately separate from the shared read/write buckets so
	// anonymous management traffic cannot starve the authenticated
	// surfaces, and vice versa.
	MANAGEMENT_READ: 'RATE_LIMIT_MANAGEMENT_READ',
	MANAGEMENT_WRITE: 'RATE_LIMIT_MANAGEMENT_WRITE',
	MANAGEMENT_SNAPSHOT: 'RATE_LIMIT_MANAGEMENT_SNAPSHOT',
});

export const RATE_LIMIT_NAMESPACES = Object.freeze({
	[RATE_LIMIT_BINDING.WRITE]: '00000000000000000000000000000001',
	[RATE_LIMIT_BINDING.READ]: '00000000000000000000000000000002',
	[RATE_LIMIT_BINDING.MANAGEMENT_READ]: '00000000000000000000000000000003',
	[RATE_LIMIT_BINDING.MANAGEMENT_WRITE]: '00000000000000000000000000000004',
	[RATE_LIMIT_BINDING.MANAGEMENT_SNAPSHOT]: '00000000000000000000000000000005',
});

export const RATE_LIMITS = Object.freeze({
	[RATE_LIMIT_BINDING.WRITE]: Object.freeze({ limit: 60, period: 60 }),
	[RATE_LIMIT_BINDING.READ]: Object.freeze({ limit: 600, period: 60 }),
	// docs/domain/management.md §6: read 120/min, write 30/min,
	// snapshot 6/min per trusted client IP.
	[RATE_LIMIT_BINDING.MANAGEMENT_READ]: Object.freeze({ limit: 120, period: 60 }),
	[RATE_LIMIT_BINDING.MANAGEMENT_WRITE]: Object.freeze({ limit: 30, period: 60 }),
	[RATE_LIMIT_BINDING.MANAGEMENT_SNAPSHOT]: Object.freeze({ limit: 6, period: 60 }),
});

import { resolveToolFrameSrc } from './embed/policy.ts';
import type { ToolHostMessageDeclaration, ToolIframeDeclaration } from './embed/policy.ts';
import type { ToolPrivacyDeclaration, ToolPrivacyPurpose } from './embed/privacy.ts';
import manifestJson from './manifest.json' with { type: 'json' };

/**
 * Tool Registry — host-side obligation for Issue #80.
 *
 * The registry reads the canonical manifest at build time. It is the
 * single source of truth for:
 *
 *   - which Tools are integrated
 *   - which delivery mode each Tool uses (same_origin_static,
 *     external_exception, host_disabled)
 *   - the iframe referrer policy (and, for an external frame, its
 *     sandbox) for the iframe route
 *   - the entry HTML URL for the iframe src
 *
 * Routes under `src/routes/tools.*` consume this module. The Tool
 * source under `external/<slug>/src/**` is NEVER imported here —
 * the only Tool data this module reads is the static JSON manifest.
 *
 * ADR-0006 §3 (revised 2026-09-27) names this module's obligation
 * as `host-side registry ownership`:
 *
 *   in-scope:
 *     - manifest parse
 *     - getTool / listTools
 *     - delivery metadata
 *     - host/embed policy
 *
 *   out-of-scope:
 *     - Tool UI implementation
 *     - Tool source code
 *     - Tool-specific framework adapter
 *     - Tool business logic
 *
 * Public surface — show-all policy (Issue #195, 2026-09-29):
 *
 *   The brief used to forbid showing Tools that are not actually
 *   integrated (host_disabled entries were kept out of the public
 *   list). Issue #195 flipped this so users can see the full my-web
 *   tool roadmap, with `host_disabled` Tools rendered with a
 *   "Coming soon" placeholder instead of being silently omitted.
 *
 *   Two parallel APIs reflect the flip:
 *
 *     - `listAllTools()` — every manifest entry, including
 *       `host_disabled` Tools, with `classification` and `delivery`
 *       exposed. The `/tools` index page uses this. Replaces the
 *       prior `listTools()` "all" + `listPublicTools()` "embeddable"
 *       split for index consumption.
 *     - `listPublicTools()` — ONLY Tools whose `delivery.kind` is
 *       `same_origin_static` or `external_exception`. The iframe
 *       shell route (`/tools/<slug>`) still uses this because the
 *       iframe can only mount an embeddable Tool.
 *
 *   `listTools()` is retained as an alias for `listAllTools()` so
 *   existing callers keep working.
 *
 * `verbatimModuleSyntax: true` lets `import type { Tool }` from this
 * file erase to zero runtime cost at build time, so consumers that
 * only need the type do not bundle the manifest.
 *
 * Embed privacy (Issue #498): `delivery.privacy` is carried through the
 * same way. This module does not decide embed policy either —
 * `src/tools/embed/privacy.ts` evaluates the declaration (fail closed on
 * a missing or malformed one) and the `/tools/<slug>` loader blocks on
 * its violations. What the registry contributes is the declared data, so
 * a route never re-reads raw manifest JSON.
 *
 * Embed policy (Issue #465): this module does NOT decide whether a
 * Tool may be framed. `src/tools/embed/policy.ts` owns that decision
 * (referrer policy, frame origin, message origin, and the sandbox that
 * only an external frame declares — ADR-0020) and
 * both `scripts/check-tools/manifest.mjs` and the `/tools/<slug>`
 * route consume it. What this module contributes is the resolved
 * frame `src` (`resolveToolEntryHtml`), so the route never has to
 * re-derive it from raw manifest strings.
 *
 * Manifest injection (Issue #861): `createToolRegistry(manifest)`
 * builds a registry over ANY manifest, and the module-level
 * `listAllTools` / `listTools` / `getTool` / `listPublicTools` /
 * `getPublicTool` / `toolRouteSecurityPolicy` are thin wrappers over
 * the registry of the SHIPPED manifest. The public API and its
 * behaviour are unchanged; what the factory adds is the ability to
 * state the "準備中（host_disabled）契約" against a synthetic manifest
 * instead of against the shipped Tool set, which is about to lose its
 * last waiting Tool.
 */

/** Manifest version. Bumped on breaking schema changes. */
export const MANIFEST_VERSION = 1 as const;

/** A Tool entry as recorded in the manifest. */
export interface ManifestTool {
	readonly slug: string;
	readonly display_name: string;
	/**
	 * Japanese description rendered on the `/tools` index (Issue #785).
	 * Required: the index leads with Japanese, so a Tool without one
	 * would render an unexplained row. The English `description`
	 * remains the maintainer-facing text.
	 */
	readonly description_ja: string;
	readonly description?: string;
	readonly source: {
		readonly canonical_repo: string;
		readonly submodule_path: string;
		readonly pinned_sha: string;
		readonly branch: string;
	};
	readonly build: {
		readonly command: string;
		readonly output_dir: string;
		readonly package_manager: 'pnpm' | 'bun' | 'npm' | 'yarn';
		readonly security?: { readonly ignore_scripts?: string };
	};
	readonly delivery:
		| {
				readonly kind: 'same_origin_static';
				readonly artifact_path: string;
				readonly entry_html?: string;
				// ADR-0020: a first-party Tool is served without a
				// sandbox. The iframe is a layout / URL / CSS-DOM
				// container; the build / review / release boundary is
				// what constrains the code. `sandbox` is therefore
				// absent by contract, not merely optional.
				readonly iframe?: {
					readonly referrer_policy: string;
					readonly allow?: string;
				};
				readonly host_message?: ToolHostMessageDeclaration;
				readonly privacy?: ToolPrivacyDeclaration;
		  }
		| {
				readonly kind: 'external_exception';
				readonly external_url: string;
				// An external frame needs the same declared iframe policy
				// as a same-origin one (Issue #465): the host does not
				// invent a sandbox for a foreign origin either.
				readonly iframe?: {
					readonly sandbox: string;
					readonly referrer_policy: string;
					readonly allow?: string;
					readonly sandbox_rationale?: string;
				};
				readonly host_message?: ToolHostMessageDeclaration;
				readonly privacy?: ToolPrivacyDeclaration;
		  }
		| {
				readonly kind: 'host_disabled';
				readonly disabled_reason: string;
				/**
				 * Issue #449: a not-yet-served Tool may still declare the
				 * delivery contract it will need once it graduates. The grant
				 * is reviewable and testable before the build exists, and
				 * `toolRouteSecurityPolicy()` resolves it to the same answer
				 * before and after graduation.
				 */
				readonly iframe?: ToolIframeDeclaration;
		  };
	readonly classification:
		| 'same_origin_static'
		| 'needs_tool_side_fix'
		| 'external_exception'
		| 'not_integrable_yet';
	readonly license: string | null;
	readonly notes?: string;
}

/** Top-level manifest shape. */
export interface Manifest {
	readonly version: typeof MANIFEST_VERSION;
	readonly tools: readonly ManifestTool[];
}

/**
 * The iframe-ready view of a Tool. This is what the route layer
 * consumes — it strips source/build/notes/private fields and
 * collapses the discriminated `delivery` union into a flat shape.
 */
export interface PublicToolSummary {
	readonly slug: string;
	readonly display_name: string;
	readonly description: string;
	readonly classification: ManifestTool['classification'];
	readonly license: string | null;
	readonly entry_html: string;
	readonly iframe: {
		/**
		 * ADR-0020: only an `external_exception` frame carries a
		 * sandbox. A first-party (`same_origin_static`) summary leaves
		 * this `undefined`, and the route consequently renders no
		 * `sandbox` attribute at all.
		 */
		readonly sandbox?: string;
		readonly referrer_policy: string;
		// Issue #465: the declared capability grant. Rendered on the
		// <iframe> as `allow` so the manifest declaration is not inert —
		// see `docs/tools/embed-policy.md` §2. Issue #449 additionally
		// turns the same declaration into a host-side response header.
		readonly allow?: string;
	};
	/**
	 * Issue #498: the declared third-party contacts. Absent means "no
	 * declaration", which `evaluateEmbedPrivacy` treats as a violation
	 * for an embeddable Tool — the route blocks the frame rather than
	 * rendering one behind a notice that would be empty.
	 */
	readonly privacy?: {
		readonly third_party_origins: readonly string[];
		readonly purpose?: ToolPrivacyPurpose;
	};
}

/**
 * Per-path security policy a Tool URL asks the host for (Issue #449).
 *
 * The Tool Registry owns this data because the manifest is where a
 * Tool's delivery contract lives (`delivery.iframe.allow` and
 * `.referrer_policy`). `src/server.ts` resolves it per request and
 * hands the result to `src/http/policy/security-headers.ts`, which owns the
 * header rendering. Nothing here imports the security-header module,
 * so the direction stays registry → (entry) → boundary.
 */
export interface ToolRouteSecurityPolicy {
	/** `Referrer-Policy` for the response; absent = keep the host default. */
	readonly referrerPolicy?: string;
	/** Feature NAMES to grant on this response. */
	readonly grantedPermissions?: readonly string[];
}

const manifest = manifestJson as Manifest;

/**
 * Kinds that are reachable from a public URL on the host. `host_disabled`
 * and `not_integrable_yet` are intentionally excluded from the
 * embeddable surface — the iframe shell can only mount a Tool that
 * has an actual `entry_html` / `external_url` to render.
 *
 * Note: this filter is only used by the iframe shell route now.
 * The `/tools` index page switched to `listAllTools()` per #195.
 */
const PUBLIC_DELIVERY_KINDS = new Set<ManifestTool['delivery']['kind']>([
	'same_origin_static',
	'external_exception',
]);

/**
 * A registry bound to ONE manifest (Issue #861).
 *
 * The registry's behaviour never depended on WHICH manifest it reads —
 * it read the shipped one by import. Issue #861 makes that explicit:
 * the registry is a pure function of the manifest it is given, so the
 * "準備中（`host_disabled`）契約" can be verified against a SYNTHETIC
 * manifest (a Tool that is still waiting, a Tool that is not) instead
 * of against whatever the shipped data happens to contain. The three
 * remaining `host_disabled` Tools (business-mail-block / history-quiz
 * / ae-expression) are all waiting to land, and the last one to land
 * would otherwise turn the contract's own test red.
 *
 * The shipped registry below keeps every existing caller unchanged.
 */
export interface ToolRegistry {
	/** The manifest this registry reads. */
	readonly manifest: Manifest;
	/** Every entry, including `host_disabled` ones (Issue #195). */
	listAllTools(): readonly ManifestTool[];
	/** Deprecated alias of {@link ToolRegistry.listAllTools}. */
	listTools(): readonly ManifestTool[];
	/** One entry by slug, or `undefined`. */
	getTool(slug: string): ManifestTool | undefined;
	/** Only the embeddable entries (the iframe shell mounts these). */
	listPublicTools(): readonly PublicToolSummary[];
	/** One embeddable entry by slug, or `undefined`. */
	getPublicTool(slug: string): PublicToolSummary | undefined;
	/** The per-path security policy this manifest asks for (Issue #449). */
	toolRouteSecurityPolicy(pathname: string): ToolRouteSecurityPolicy | undefined;
}

/**
 * Build a registry over the given manifest.
 *
 * Pure: the returned object reads only the manifest it was handed, so
 * two registries over two manifests answer independently — which is what
 * lets a test state the "準備中" contract without depending on the
 * shipped Tool set.
 */
export function createToolRegistry(manifest: Manifest): ToolRegistry {
	const registry: ToolRegistry = {
		manifest,
		listAllTools: () => manifest.tools,
		listTools: () => manifest.tools,
		getTool: (slug: string) => manifest.tools.find((t) => t.slug === slug),
		listPublicTools: () =>
			manifest.tools.filter((t) => PUBLIC_DELIVERY_KINDS.has(t.delivery.kind)).map(toSummary),
		getPublicTool: (slug: string) => registry.listPublicTools().find((t) => t.slug === slug),
		toolRouteSecurityPolicy: (pathname: string) =>
			resolveToolRouteSecurityPolicy(manifest, pathname),
	};
	return registry;
}

/** The registry over the SHIPPED manifest. */
const shippedRegistry = createToolRegistry(manifest);

/**
 * All Tools known to the registry, including `host_disabled` ones.
 *
 * Issue #195 (2026-09-29) flipped the `/tools` index to show every
 * manifest entry, so this is now the canonical "show-all" surface
 * for index consumers. Routes that need the embeddable-only subset
 * must call `listPublicTools()` instead.
 */
export function listAllTools(): readonly ManifestTool[] {
	return shippedRegistry.listAllTools();
}

/**
 * @deprecated Prefer `listAllTools()` for show-all consumers
 * (e.g. the `/tools` index after #195) and `listPublicTools()` for
 * embeddable-only consumers (e.g. the iframe shell route). This
 * alias is retained so existing callers keep compiling.
 */
export function listTools(): readonly ManifestTool[] {
	return shippedRegistry.listTools();
}

/** Look up a single Tool by slug. Returns `undefined` if absent. */
export function getTool(slug: string): ManifestTool | undefined {
	return shippedRegistry.getTool(slug);
}

/**
 * Embeddable Tools (the iframe shell route renders exactly these).
 * The `/tools` index page lists more than this — see
 * `listAllTools()` and Issue #195.
 */
export function listPublicTools(): readonly PublicToolSummary[] {
	return shippedRegistry.listPublicTools();
}

/** Look up a single public Tool by slug. */
export function getPublicTool(slug: string): PublicToolSummary | undefined {
	return shippedRegistry.getPublicTool(slug);
}

/**
 * The frame `src` for a Tool entry (Issue #465).
 *
 * `same_origin_static` → the root-relative artefact entry HTML
 * (ADR-0006 §1). `external_exception` → the declared external URL.
 * Anything else → `''` (no frame is rendered).
 *
 * Single source of truth: `src/tools/embed/policy.ts#resolveToolFrameSrc`
 * owns the rule, because the same rule decides which src the
 * embed-policy verifier and the route are allowed to use.
 */
export function resolveToolEntryHtml(tool: ManifestTool): string {
	return resolveToolFrameSrc(tool.delivery);
}

/**
 * Internal: flatten a ManifestTool into the iframe-ready summary.
 *
 * Issue #465: `entry_html` is whatever `resolveToolFrameSrc` decides
 * for the delivery kind — the root-relative artefact path for
 * `same_origin_static`, the declared external URL for
 * `external_exception`, `''` for anything else. The declared `iframe`
 * policy (referrer policy, plus a sandbox for the external kind) is
 * carried for every embeddable kind so the route never has to re-read
 * the manifest; a Tool that declares no `iframe` block surfaces as an
 * empty referrer policy, and `evaluateToolEmbedPolicy` refuses to frame
 * it at all.
 */
function toSummary(tool: ManifestTool): PublicToolSummary {
	const declared = tool.delivery.kind === 'host_disabled' ? undefined : tool.delivery.iframe;
	return {
		slug: tool.slug,
		display_name: tool.display_name,
		description: tool.description ?? tool.description_ja,
		classification: tool.classification,
		license: tool.license,
		entry_html: resolveToolEntryHtml(tool),
		iframe: declared ?? { referrer_policy: '' },
		privacy:
			tool.delivery.kind === 'host_disabled'
				? undefined
				: projectPublicPrivacy(tool.delivery.privacy),
	};
}

/**
 * The visitor-facing half of `delivery.privacy` (Issue #994): the
 * declared third-party origins and their bilingual purpose. `basis`
 * is review metadata — it names pinned commits and repo paths a
 * visitor cannot act on — so it never crosses into the serialized
 * summary even though the manifest keeps it for reviewers.
 */
function projectPublicPrivacy(
	privacy: ToolPrivacyDeclaration | undefined,
): PublicToolSummary['privacy'] {
	if (!privacy) return undefined;
	return {
		third_party_origins: privacy.third_party_origins,
		purpose: privacy.purpose,
	};
}

/**
 * Split a manifest `delivery.iframe.allow` string into feature names.
 *
 * The manifest convention is deliberately narrow (Issue #449): FEATURE
 * NAMES only, space separated. The origin part of a Permissions-Policy
 * allowlist is the HOST's decision — it is derived from the origin
 * that actually served the response, so the same manifest entry works
 * on `http://127.0.0.1` in local workerd and on the canonical
 * production origin. An entry that smuggles an origin in
 * (`microphone=(self)`) therefore parses to the single token
 * `microphone=(self)`, which matches no denied feature and is
 * rejected by `scripts/check-security/headers.mjs` rather than
 * silently granting nothing.
 */
export function parseGrantedPermissions(allow: string | undefined): readonly string[] {
	if (!allow) return [];
	return allow
		.split(/\s+/)
		.map((token) => token.trim())
		.filter((token) => token.length > 0);
}

/**
 * Resolve the security policy that applies to a URL path (Issue #449).
 *
 * Two shapes matter, and they are deliberately different:
 *
 *   - the Tool ARTIFACT path (`delivery.artifact_path`, i.e.
 *     `/tools/<slug>/app` and everything under it). This is Tool-owned
 *     content: it gets the manifest's `referrer_policy` (`no-referrer`
 *     today) plus whatever features the Tool declared. Those responses
 *     are Cloudflare Static Assets, so `public/_headers` has to carry
 *     the same grant — `scripts/check-security/headers.mjs` keeps the
 *     two in step.
 *   - the Tool SHELL path (`/tools/<slug>`, served by the SSR
 *     pipeline). It is a host document, so it keeps the host
 *     `Referrer-Policy`, but it must not deny the features it is
 *     about to delegate to its own iframe.
 *
 * Anything else — every host page, `/admin*`, `/api/v1/*` — returns
 * `undefined` and therefore gets the plain baseline.
 */
export function toolRouteSecurityPolicy(pathname: string): ToolRouteSecurityPolicy | undefined {
	return shippedRegistry.toolRouteSecurityPolicy(pathname);
}

/**
 * The per-path security policy, resolved against ONE manifest.
 *
 * The manifest is a parameter (not a module-level import) so a
 * `createToolRegistry()` over a synthetic manifest answers the same
 * question the shipped registry answers — see {@link createToolRegistry}.
 */
function resolveToolRouteSecurityPolicy(
	manifest: Manifest,
	pathname: string,
): ToolRouteSecurityPolicy | undefined {
	const tool = manifest.tools.find((candidate) => matchesToolPath(candidate, pathname));
	if (!tool) return undefined;

	const grantedPermissions = parseGrantedPermissions(tool.delivery.iframe?.allow);
	const isArtifactPath = matchesPath(artifactPathFor(tool), pathname);
	if (!isArtifactPath) {
		return grantedPermissions.length > 0 ? { grantedPermissions } : undefined;
	}
	return {
		referrerPolicy: tool.delivery.iframe?.referrer_policy,
		grantedPermissions,
	};
}

/** Exact-prefix-or-/ match, the same guard the Worker entry uses. */
function matchesPath(prefix: string, pathname: string): boolean {
	return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/**
 * Where a Tool's artefact is served, or would be served.
 *
 * A served Tool records the real path in `delivery.artifact_path`. A
 * Tool that is not served yet has no artefact, but it still owns a
 * canonical namespace — the one `public/_headers` and
 * `scripts/build/tools.mjs` use — so a declared grant resolves to the
 * SAME answer before and after the Tool graduates. That stability is
 * what lets `mic-level`'s grant be reviewed and tested while the Tool
 * is still `host_disabled`.
 */
function artifactPathFor(tool: ManifestTool): string {
	return tool.delivery.kind === 'same_origin_static'
		? tool.delivery.artifact_path
		: `/tools/${tool.slug}/app`;
}

/**
 * Does this pathname belong to the Tool?
 *
 * `/tools/<slug>` is the whole namespace: the iframe shell for a served
 * Tool, the "Coming soon" placeholder for a `host_disabled` one, and
 * the parent of the artefact directory. Matching the namespace (rather
 * than only the artefact) is what lets a declared grant be verified
 * before the Tool has a build.
 */
function matchesToolPath(tool: ManifestTool, pathname: string): boolean {
	return matchesPath(`/tools/${tool.slug}`, pathname);
}

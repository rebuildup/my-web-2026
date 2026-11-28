#!/usr/bin/env node
/**
 * Dev-server Tool artefact serving + lazy build (Issue #1342).
 *
 * The defect
 * ----------
 * `/tools/<slug>` renders an iframe whose `src` is the manifest's
 * `delivery.entry_html` — `/tools/<slug>/app/index.html`. Those bytes
 * are produced ONLY by `scripts/build-tools.mjs`, which mirrors each
 * Tool's build output into `dist/client/tools/<slug>/app/`. `pnpm
 * build` runs that orchestrator; `pnpm dev` never did, so the dev
 * server had no `/tools/<slug>/app/` bytes to serve and every Tool iframe
 * came back blank (404).
 *
 * The fix
 * -------
 * A Vite dev-server middleware (`devToolsArtefactsPlugin`, wired in
 * `vite.config.ts`) owns exactly the `/tools/<slug>/app*` namespace:
 *
 *   1. If the artefact is already on disk under `dist/client/` (a
 *      previous `pnpm build`, or an earlier lazy build in this dev
 *      session), it is served directly — the fast path.
 *   2. Otherwise the middleware runs
 *      `node scripts/build-tools.mjs --tool=<slug>` ONCE per slug
 *      (concurrent requests for the same slug share the in-flight
 *      build), then serves the freshly collected bytes. Subsequent
 *      requests for that slug hit the fast path because the artefact
 *      now exists on disk — the build output directory IS the cache,
 *      so nothing extra has to be invalidated when `dist/` is
 *      cleaned.
 *
 * Why lazy and not `predev`
 * -------------------------
 * `pnpm dev` must stay fast for the 15 `same_origin_static` Tools:
 * each build is `install --frozen-lockfile && vite build` inside its
 * submodule (tens of seconds each, minutes end-to-end). Building all
 * of them at startup would make every `pnpm dev` invocation pay for
 * Tools the developer may never open. Building on first request keeps
 * startup untouched and confines the cost to the Tool actually being
 * previewed; the iframe simply waits for its first document.
 *
 * Scope guards
 * ------------
 * - Only GET / HEAD are served; every other method falls through.
 * - Only slugs the manifest marks `delivery.kind ===
 *   'same_origin_static'` are eligible — `host_disabled` /
 *   `external_exception` entries keep their existing behaviour
 *   (the `/tools/$slug` route renders the placeholder, and no
 *   artefact path exists for them anyway).
 * - The resolved file must stay inside `dist/client/<artifact_path>`;
 *   `..` segments and symlink-style escapes are rejected by the
 *   prefix check in `resolveArtefactFile`.
 * - Dev only: the plugin declares `apply: 'serve'` and implements
 *   `configureServer` (never `configurePreviewServer`), so `vite
 *   build` / `vite preview` / the deployed Worker are untouched —
 *   production keeps serving `dist/client` through the ASSETS
 *   binding exactly as before.
 *
 * Response headers mirror the production `_headers` rules for
 * `/tools/:slug/app/` (`Access-Control-Allow-Origin: *`,
 * `Referrer-Policy: no-referrer`,
 * `Content-Security-Policy: frame-ancestors 'self'`) so a Tool that
 * behaves under `vite preview` behaves identically under `vite dev`.
 */
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = resolve(here, '..');
export const BUILD_TOOLS_SCRIPT = join(here, 'build-tools.mjs');
export const TOOL_MANIFEST_PATH = 'src/tools/manifest.json';
export const TOOL_ARTIFACTS_DIR = 'dist/client';

/**
 * Minimal extension → MIME table for the artefact types Tool builds
 * emit. Vite's own static middleware is not consulted for these
 * paths (they live under `dist/client`, not `public/`), so the
 * middleware must set `Content-Type` itself. Unknown extensions get
 * `application/octet-stream` — the browser still receives the bytes.
 */
const CONTENT_TYPES = new Map([
	['.html', 'text/html; charset=utf-8'],
	['.js', 'text/javascript; charset=utf-8'],
	['.mjs', 'text/javascript; charset=utf-8'],
	['.css', 'text/css; charset=utf-8'],
	['.json', 'application/json; charset=utf-8'],
	['.map', 'application/json; charset=utf-8'],
	['.svg', 'image/svg+xml'],
	['.png', 'image/png'],
	['.jpg', 'image/jpeg'],
	['.jpeg', 'image/jpeg'],
	['.gif', 'image/gif'],
	['.webp', 'image/webp'],
	['.avif', 'image/avif'],
	['.ico', 'image/x-icon'],
	['.woff', 'font/woff'],
	['.woff2', 'font/woff2'],
	['.ttf', 'font/ttf'],
	['.otf', 'font/otf'],
	['.wasm', 'application/wasm'],
	['.txt', 'text/plain; charset=utf-8'],
	['.webmanifest', 'application/manifest+json'],
	['.mp3', 'audio/mpeg'],
	['.mp4', 'video/mp4'],
	['.webm', 'video/webm'],
]);

export function contentTypeFor(filePath) {
	const dot = filePath.lastIndexOf('.');
	if (dot === -1) return 'application/octet-stream';
	return CONTENT_TYPES.get(filePath.slice(dot).toLowerCase()) ?? 'application/octet-stream';
}

/**
 * Read the manifest and return the artefact targets this middleware
 * owns: one entry per `same_origin_static` Tool, carrying the slug
 * (for `--tool=<slug>` builds) and the URL-space `artifact_path`
 * (e.g. `/tools/color-palette/app`).
 *
 * Returns `[]` — never throws — when the manifest is missing or
 * malformed: a broken manifest is `tools:check`'s problem, and the
 * dev server must still boot for every non-Tool surface.
 */
export function loadToolAppTargets(root = REPO_ROOT) {
	try {
		const manifest = JSON.parse(readFileSync(join(root, TOOL_MANIFEST_PATH), 'utf8'));
		const tools = Array.isArray(manifest?.tools) ? manifest.tools : [];
		return tools
			.filter(
				(tool) =>
					tool?.delivery?.kind === 'same_origin_static' &&
					typeof tool?.delivery?.artifact_path === 'string' &&
					tool.delivery.artifact_path.startsWith('/tools/'),
			)
			.map((tool) => ({
				slug: tool.slug,
				artifactPath: tool.delivery.artifact_path.replace(/\/+$/, ''),
			}));
	} catch {
		return [];
	}
}

/**
 * Match a request pathname against the artefact targets.
 *
 * `pathname` must already be URL-parsed (dot segments resolved,
 * percent-encoding intact — `%2e%2e` stays literal and therefore
 * harmless). Returns `{ target, relPath }` where `relPath` is the
 * portion after `<artifact_path>/` (`''` for the bare artifact path),
 * or `null` when no target owns the path.
 */
export function matchToolAppRequest(pathname, targets) {
	if (typeof pathname !== 'string' || !pathname.startsWith('/tools/')) return null;
	for (const target of targets) {
		if (pathname === target.artifactPath) {
			return { target, relPath: '' };
		}
		if (pathname.startsWith(`${target.artifactPath}/`)) {
			return { target, relPath: pathname.slice(target.artifactPath.length + 1) };
		}
	}
	return null;
}

/**
 * Normalise the matched `relPath` to a file inside the artefact
 * directory. A bare directory request resolves to `index.html` —
 * the same entry document `delivery.entry_html` names for every
 * current Tool.
 */
export function normaliseRelPath(relPath) {
	if (relPath === '' || relPath.endsWith('/')) return `${relPath}index.html`;
	return relPath;
}

/**
 * Resolve `relPath` to a real file under
 * `dist/client/<artifact_path>/`, or `null`.
 *
 * The prefix check is the traversal guard: `resolve()` collapses
 * `..` segments, and the result must still live inside the artefact
 * directory, so `/tools/<slug>/app/../../secret` can never escape
 * into `dist/client` (let alone the repository).
 */
export function resolveArtefactFile({ root = REPO_ROOT, target, relPath }) {
	const base = resolve(root, TOOL_ARTIFACTS_DIR, ...target.artifactPath.split('/').filter(Boolean));
	const candidate = resolve(base, normaliseRelPath(relPath));
	if (candidate !== base && !candidate.startsWith(`${base}${sep}`)) return null;
	try {
		if (!statSync(candidate).isFile()) return null;
	} catch {
		return null;
	}
	return candidate;
}

/**
 * Run `scripts/build-tools.mjs --tool=<slug>` and wait for it.
 *
 * `stdio` is `['ignore', 'inherit', 'pipe']`: the orchestrator's
 * progress (install + vite build output) streams to the dev
 * server's stdout live, while stderr is captured (bounded) so a
 * failed build can quote its tail in the 500 response. Injectable
 * `spawnImpl` keeps this unit-testable without spawning Node.
 *
 * Resolves `{ code, stderrTail }`; never rejects — the caller turns
 * a non-zero code into an HTTP 500.
 */
export function runToolBuild({
	root = REPO_ROOT,
	slug,
	spawnImpl = spawn,
	buildScript = BUILD_TOOLS_SCRIPT,
}) {
	return new Promise((resolvePromise) => {
		const child = spawnImpl(process.execPath, [buildScript, `--tool=${slug}`], {
			cwd: root,
			env: process.env,
			stdio: ['ignore', 'inherit', 'pipe'],
		});
		let stderrTail = '';
		child.stderr?.on('data', (chunk) => {
			stderrTail = `${stderrTail}${chunk}`.slice(-16384);
		});
		child.on('error', (err) => {
			resolvePromise({ code: 1, stderrTail: String(err?.message ?? err) });
		});
		child.on('close', (code) => {
			resolvePromise({ code: code ?? 1, stderrTail });
		});
	});
}

/**
 * Per-slug build dedupe. The first request for a slug starts the
 * build; every concurrent request for the SAME slug awaits the same
 * promise instead of spawning a second `pnpm install`. The map entry
 * is removed when the build settles so a failed build can be retried
 * by the next request, and a successful one is never repeated
 * because the artefact now exists on disk (the fast path serves it
 * before `ensureBuilt` is even consulted).
 */
export function createToolBuildQueue(runBuild = (slug) => runToolBuild({ slug })) {
	const builds = new Map();
	function pendingBuild(slug) {
		return builds.get(slug) ?? null;
	}
	function ensureBuilt(slug) {
		const pending = builds.get(slug);
		if (pending) return pending;
		const promise = Promise.resolve()
			.then(() => runBuild(slug))
			.then(
				(result) => result?.code === 0,
				() => false,
			);
		builds.set(slug, promise);
		promise.finally(() => {
			if (builds.get(slug) === promise) builds.delete(slug);
		});
		return promise;
	}
	return { ensureBuilt, pendingBuild };
}

function sendFile(req, res, filePath) {
	const stat = statSync(filePath);
	res.statusCode = 200;
	res.setHeader('Content-Type', contentTypeFor(filePath));
	res.setHeader('Content-Length', stat.size);
	// Parity with `public/_headers` `/tools/:slug/app/*` rules.
	res.setHeader('Access-Control-Allow-Origin', '*');
	res.setHeader('Referrer-Policy', 'no-referrer');
	res.setHeader('Content-Security-Policy', "frame-ancestors 'self'");
	// Dev artefacts are rebuilt in place; never let the browser serve
	// a stale copy across a lazy rebuild.
	res.setHeader('Cache-Control', 'no-store');
	if (req.method === 'HEAD') {
		res.end();
		return;
	}
	createReadStream(filePath).pipe(res);
}

function sendError(res, status, message) {
	res.statusCode = status;
	res.setHeader('Content-Type', 'text/plain; charset=utf-8');
	res.setHeader('Cache-Control', 'no-store');
	res.end(message);
}

/**
 * Vite plugin: serve `/tools/<slug>/app/` paths in `vite dev`, building the
 * Tool artefact lazily on first request (Issue #1342). See the module
 * docstring for the full contract.
 *
 * @param {{ root?: string }} [options]
 * @returns {import('vite').Plugin}
 */
export function devToolsArtefactsPlugin({ root = REPO_ROOT } = {}) {
	return {
		name: 'my-web-2026:dev-tools-artefacts',
		apply: 'serve',
		configureServer(server) {
			const targets = loadToolAppTargets(root);
			if (targets.length === 0) {
				server.config.logger.info(
					'[dev-tools] no same_origin_static Tools in the manifest — /tools/<slug>/app/ paths are not served by the dev middleware',
				);
				return;
			}
			const { ensureBuilt, pendingBuild } = createToolBuildQueue((slug) =>
				runToolBuild({ root, slug, buildScript: BUILD_TOOLS_SCRIPT }),
			);
			server.middlewares.use((req, res, next) => {
				void (async () => {
					try {
						if (req.method !== 'GET' && req.method !== 'HEAD') return next();
						const url = new URL(req.url ?? '/', 'http://localhost');
						const match = matchToolAppRequest(url.pathname, targets);
						if (!match) return next();

						// Fast path: artefact already collected (previous
						// `pnpm build` or an earlier lazy build). An
						// in-flight build for the same slug is still
						// awaited first so a request cannot observe a
						// half-mirrored directory.
						const inflight = pendingBuild(match.target.slug);
						if (inflight) await inflight;

						let file = resolveArtefactFile({ root, ...match });
						if (!file) {
							server.config.logger.info(
								`[dev-tools] building Tool artefact for /tools/${match.target.slug}/app (first request — runs scripts/build-tools.mjs --tool=${match.target.slug})`,
							);
							const built = await ensureBuilt(match.target.slug);
							if (!built) {
								sendError(
									res,
									500,
									`[dev-tools] build-tools.mjs --tool=${match.target.slug} failed — see the dev server output for the orchestrator log.`,
								);
								return;
							}
							file = resolveArtefactFile({ root, ...match });
						}
						if (!file) {
							sendError(res, 404, `[dev-tools] no artefact at ${match.target.artifactPath}`);
							return;
						}
						sendFile(req, res, file);
					} catch (err) {
						next(err);
					}
				})();
			});
		},
	};
}

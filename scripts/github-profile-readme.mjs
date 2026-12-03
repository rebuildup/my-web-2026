/**
 * Public-README image-URL versioning contract (Issue #1451 /
 * ADR-0028 §2.3).
 *
 * The profile README (rebuildup/rebuildup) embeds twenty render-contract
 * images: four split API surfaces in four theme/layout variants each,
 * plus the four static stack SVGs. Camo keys its cache on the full
 * target URL, so the ONLY way a render-contract generation change can
 * reach README viewers inside the origin Cache-Control window is a new
 * URL. This module owns that contract:
 *
 *   - `GITHUB_PROFILE_README_IMAGES` — the required image set. A
 *     missing surface, theme or layout variant is a contract failure,
 *     never a silent pass.
 *   - `auditReadmeMarkdown` — every contract image URL in the README
 *     must carry `v=<current generation>`; every required identity
 *     must be present; no unknown contract-surface variant may appear.
 *   - `syncReadmeImageVersions` — idempotent rewrite that sets `v` on
 *     every contract image URL. Same generation in → byte-identical
 *     markdown out, which is what makes "URL changes only when the
 *     render generation changes" a testable property instead of a
 *     convention.
 *
 * `v` is ignored by the origin (API handlers read only their declared
 * params; static assets match on pathname), so bumping it is safe at
 * any time — but it MUST happen after the new generation is deployed,
 * or Camo caches the old worker's unmarked bytes under the new URL
 * for the full TTL. See ADR-0028 §2.3 for the ordering rule.
 */

/** Query param carrying the render-contract generation in README URLs. */
export const README_VERSION_PARAM = 'v';

/** The API surfaces the README embeds, with their four variants. */
const API_SURFACES = Object.freeze(['identity', 'vitals', 'top-languages', 'activity-map']);

/** theme/layout combinations each API surface must appear in. */
const API_VARIANTS = Object.freeze([
	Object.freeze({ theme: 'light' }),
	Object.freeze({ theme: 'dark' }),
	Object.freeze({ theme: 'light', layout: 'mobile' }),
	Object.freeze({ theme: 'dark', layout: 'mobile' }),
]);

/**
 * Static stack SVG basename pattern. ANY `.svg` under
 * `/github-profile/stack/` is a build-generated render-contract asset,
 * so unknown variants (e.g. `light-tablet.svg`) are still classified
 * and then rejected by the required-set check — they must never be
 * silently ignored.
 */
const STATIC_STACK_PATH = /^\/github-profile\/stack\/[^/]+\.svg$/;

/**
 * Every image the public README is required to embed, as
 * `{ path, params, label }`. `params` holds the identity-defining
 * query params (`theme` / `layout`); the version param is NOT part of
 * the identity — it is what the sync rewrites.
 *
 * @type {ReadonlyArray<{path: string, params: Readonly<Record<string, string>>, label: string}>}
 */
export const GITHUB_PROFILE_README_IMAGES = Object.freeze([
	...API_SURFACES.flatMap((surface) =>
		API_VARIANTS.map((params) =>
			Object.freeze({
				path: `/api/v1/github-profile/${surface}`,
				params,
				label: `Profile ${surface} (${Object.entries(params)
					.map(([k, v]) => `${k}=${v}`)
					.join(', ')})`,
			}),
		),
	),
	...['light', 'dark'].flatMap((theme) =>
		['desktop', 'mobile'].map((layout) =>
			Object.freeze({
				path: `/github-profile/stack/${theme}-${layout}.svg`,
				params: Object.freeze({}),
				label: `Profile stack band (${theme} ${layout})`,
			}),
		),
	),
]);

/** Canonical identity key: `path` + sorted identity params. */
function identityKey(pathname, params) {
	const identity = Object.entries(params)
		.filter(([key]) => key !== README_VERSION_PARAM)
		.sort(([a], [b]) => a.localeCompare(b));
	if (identity.length === 0) return pathname;
	return `${pathname}?${identity.map(([k, v]) => `${k}=${v}`).join('&')}`;
}

/**
 * Classify one absolute URL found in the README. Returns
 * `{ key, url }` when it is a render-contract profile image on
 * rebuildup.dev, `null` for everything else (other hosts, non-image
 * paths, non-contract params on contract paths are still returned —
 * the audit decides whether the identity is required).
 *
 * @param {string} rawUrl
 * @returns {{key: string, url: URL} | null}
 */
export function readmeContractImage(rawUrl) {
	let url;
	try {
		// Attribute values may carry `&amp;` entities; decode before
		// parsing or `URLSearchParams` reads `amp;theme`-style keys.
		url = new URL(rawUrl.replaceAll('&amp;', '&'));
	} catch {
		return null;
	}
	if (url.protocol !== 'https:' || url.hostname !== 'rebuildup.dev') return null;
	const isApiSurface = API_SURFACES.includes(url.pathname.replace('/api/v1/github-profile/', ''));
	const isStaticStack = STATIC_STACK_PATH.test(url.pathname);
	if (!isApiSurface && !isStaticStack) return null;
	/** @type {Record<string, string>} */
	const params = {};
	for (const [key, value] of url.searchParams) {
		if (key !== README_VERSION_PARAM) params[key] = value;
	}
	return { key: identityKey(url.pathname, params), url };
}

/** Set of required identity keys. */
const REQUIRED_KEYS = new Set(
	GITHUB_PROFILE_README_IMAGES.map((image) => identityKey(image.path, image.params)),
);

/**
 * Extract every rebuildup.dev URL inside `src=` / `srcset=` attribute
 * values — the only places the README embeds images. Links (`href`)
 * are deliberately not scanned: an `<a>` to a profile path is not an
 * image and carries no render contract.
 *
 * @param {string} markdown
 * @returns {string[]}
 */
function extractImageUrls(markdown) {
	/** @type {string[]} */
	const urls = [];
	// HTML comments are not rendered — an `<img>` inside `<!-- -->`
	// must not satisfy (or trip) the required-image contract.
	const visible = markdown.replace(/<!--[\s\S]*?-->/g, '');
	for (const match of visible.matchAll(/\b(?:src|srcset)="([^"]+)"/g)) {
		for (const urlMatch of match[1].matchAll(/https:\/\/rebuildup\.dev\/[^\s,]+/g)) {
			urls.push(urlMatch[0]);
		}
	}
	return urls;
}

/**
 * Audit the README markdown against the versioning contract.
 *
 * @param {string} markdown Raw README.md contents.
 * @param {string} generation Current render-contract generation
 *   (the `generation` field of `render-contract.json`).
 * @returns {ReadonlyArray<string>} Problems; empty means compliant.
 */
export function auditReadmeMarkdown(markdown, generation) {
	/** @type {string[]} */
	const problems = [];
	const seen = new Set();
	for (const rawUrl of extractImageUrls(markdown)) {
		const image = readmeContractImage(rawUrl);
		if (image === null) continue;
		seen.add(image.key);
		const version = image.url.searchParams.get(README_VERSION_PARAM);
		if (version === null) {
			problems.push(
				`${rawUrl}: contract image URL carries no "${README_VERSION_PARAM}=" version — Camo cannot distinguish render generations (ADR-0028 §2.3)`,
			);
		} else if (version !== generation) {
			problems.push(
				`${rawUrl}: version "${version}" does not match current render-contract generation "${generation}" — the README still pins an older generation`,
			);
		}
		if (!REQUIRED_KEYS.has(image.key)) {
			problems.push(
				`${rawUrl}: contract-surface image identity "${image.key}" is not in the required README set — add it to GITHUB_PROFILE_README_IMAGES or remove the embed`,
			);
		}
	}
	for (const image of GITHUB_PROFILE_README_IMAGES) {
		const key = identityKey(image.path, image.params);
		if (!seen.has(key)) {
			problems.push(
				`required README image missing: ${image.label} (${key}) — a dropped embed must fail the check, not pass silently`,
			);
		}
	}
	return problems;
}

/**
 * Set `v=<generation>` on every contract image URL in the markdown.
 * Idempotent: when every URL already carries the generation the input
 * is returned unchanged (same string reference semantics — callers can
 * compare `===`).
 *
 * @param {string} markdown Raw README.md contents.
 * @param {string} generation Current render-contract generation.
 * @returns {string} Updated markdown.
 */
export function syncReadmeImageVersions(markdown, generation) {
	// Rewrite only outside HTML comments; comment segments pass through
	// untouched so a commented-out embed is never "fixed" into place.
	return markdown
		.split(/(<!--[\s\S]*?-->)/g)
		.map((segment, index) => (index % 2 === 1 ? segment : syncSegment(segment, generation)))
		.join('');
}

/** @param {string} segment Markdown outside HTML comments. */
function syncSegment(segment, generation) {
	return segment.replace(/\b(src|srcset)="([^"]+)"/g, (_attribute, attribute, value) => {
		const decoded = value.replaceAll('&amp;', '&');
		const synced = decoded.replace(/https:\/\/rebuildup\.dev\/[^\s,]+/g, (rawUrl) => {
			const image = readmeContractImage(rawUrl);
			if (image === null) return rawUrl;
			// Already pinned to this generation → return the URL verbatim.
			// Re-serializing would reorder params (`?v=G&theme=…` →
			// `?theme=…&v=G`) and break the same-generation byte-identity
			// contract even though the pin is correct.
			const versions = image.url.searchParams.getAll(README_VERSION_PARAM);
			if (versions.length === 1 && versions[0] === generation) return rawUrl;
			image.url.searchParams.delete(README_VERSION_PARAM);
			image.url.searchParams.append(README_VERSION_PARAM, generation);
			return image.url.toString();
		});
		// Nothing changed → keep the original attribute bytes (including
		// any `&amp;` entities) so same-generation sync stays identical.
		if (synced === decoded) return `${attribute}="${value}"`;
		return `${attribute}="${synced}"`;
	});
}

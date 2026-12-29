#!/usr/bin/env node
/**
 * GitHub profile works asset build (Issue #1196, ADR-0025).
 *
 * The `rebuildup/rebuildup` profile README embeds real portfolio works
 * as independent images. GitHub/Camo fetches each `<img>` URL once and
 * caches it, so the bytes behind
 * `https://rebuildup.dev/github-profile/works/<slug>.webp` must already
 * be display-sized: this script regenerates the committed WebP
 * derivatives under `public/github-profile/works/` from the SAME public
 * media the portfolio publishes — never from mockups or self-made art.
 *
 * Source selection (fail-closed, mirrors `model.ts#coverMediaCandidates`):
 *   - project resolved by slug from `src/portfolio/notion/snapshot.json` (the committed public snapshot),
 *   - `isCover` raster media only, in `displayOrder` — the recorded
 *     licence condition in `quality/licensing/license-inventory.json`
 *     (`github-profile-works`) is cover-only, so non-cover rasters are
 *     never candidates here,
 *   - each candidate is fetched through the production `/media/<key>`
 *     route, so a key that fails the public-media boundary answers 403
 *     and is skipped — the script cannot publish a private object.
 *
 * Stale-asset rule (Issue #1199): after processing the manifest, every
 * `<slug>.webp` under `public/github-profile/works/` that this run did
 * not produce — because the slug left `manifest.json`, the project left
 * the published+public snapshot, or no cover is publicly servable — is
 * removed (build mode) or reported (check mode). Static Assets serves
 * `public/` verbatim, so a leftover derivative would keep publishing
 * bytes for a work that is no longer public.
 *
 * Output: one `<slug>.webp` per manifest entry, max width 1200px,
 * WebP q80 via `sharp` (already a devDependency). Deterministic enough
 * for review: re-running on unchanged sources reproduces equivalent
 * bytes; the diff is the review surface.
 *
 * Usage:
 *   node scripts/build-github/profile-works.mjs          # regenerate
 *   node scripts/build-github/profile-works.mjs --check  # verify only
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { parseSnapshot } from '../../src/portfolio/notion/contract.ts';
import { publicProjects } from '../../src/portfolio/notion/publish.ts';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../');
const MANIFEST_PATH = join(REPO_ROOT, 'src/http/github-profile/works/manifest.json');
const SNAPSHOT_PATH = join(REPO_ROOT, 'src/portfolio/notion/snapshot.json');
const OUT_DIR = join(REPO_ROOT, 'public/github-profile/works');
const MEDIA_BASE = 'https://rebuildup.dev/media';
const MAX_WIDTH = 1200;
const WEBP_QUALITY = 80;

const RASTER_CONTENT_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

function loadJson(path) {
	return JSON.parse(readFileSync(path, 'utf8'));
}

async function publicCover(project, read) {
	const candidates = project.media.filter(
		(m) => m.isCover && RASTER_CONTENT_TYPES.has(m.contentType),
	);
	for (const { r2Key } of candidates) {
		const response = await read(`${MEDIA_BASE}/${r2Key}`, { redirect: 'error' });
		if ([403, 404, 410].includes(response.status)) continue;
		if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) {
			throw new Error(
				`[works] ${project.slug}: incomplete public image response (${response.status})`,
			);
		}
		const bytes = await sharp(Buffer.from(await response.arrayBuffer()))
			.resize({ width: MAX_WIDTH, withoutEnlargement: true })
			.webp({ quality: WEBP_QUALITY })
			.toBuffer();
		return { slug: project.slug, bytes, r2Key };
	}
	return null;
}

/** Finish the whole read before changing the directory. An upstream outage is not a withdrawal. */
export async function buildWorkAssets({ dir, checkOnly = false, read = fetch }) {
	const manifest = loadJson(MANIFEST_PATH);
	const snapshot = parseSnapshot(loadJson(SNAPSHOT_PATH));
	if (
		!snapshot ||
		manifest.schema !== 'github-profile-works.v1' ||
		!Array.isArray(manifest.works)
	) {
		throw new Error('[works] invalid snapshot or selection');
	}
	const bySlug = new Map(publicProjects(snapshot).map((p) => [p.slug, p]));
	const assets = [];
	const errors = [];
	for (const { slug } of manifest.works) {
		const project = bySlug.get(slug);
		const asset = project && (await publicCover(project, read));
		if (asset) assets.push(asset);
		else errors.push(`${slug}: not published or no public cover`);
	}
	const produced = new Set();
	if (!checkOnly) mkdirSync(dir, { recursive: true });
	for (const { slug, bytes } of assets) {
		const name = `${slug}.webp`;
		const file = join(dir, name);
		produced.add(name);
		if (!checkOnly) writeFileSync(file, bytes);
		else if (!existsSync(file) || !readFileSync(file).equals(bytes))
			errors.push(`${slug}: committed asset is stale or missing`);
	}
	// Static assets are served verbatim. Remove withdrawn works on a completed build.
	for (const file of existsSync(dir) ? readdirSync(dir) : []) {
		if (!file.endsWith('.webp') || produced.has(file)) continue;
		if (checkOnly) errors.push(`${file}: stale derived asset`);
		else rmSync(join(dir, file));
	}
	return { ok: !errors.length, assets, errors };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	const checkOnly = process.argv.includes('--check');
	const result = await buildWorkAssets({ dir: OUT_DIR, checkOnly });
	for (const error of result.errors) console.error(`[works] ${error}`);
	for (const { slug, bytes, r2Key } of result.assets)
		console.log(`[works] ${slug}.webp ${bytes.length}B <- ${r2Key}`);
	if (!result.ok) process.exitCode = 1;
	else
		console.log(
			`[works] ${result.assets.length} asset(s) ${checkOnly ? 'verified' : 'written'} to public/github-profile/works/`,
		);
}

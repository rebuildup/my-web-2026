#!/usr/bin/env node

/**
 * sync-github-profile-readme — Issue #1451 / ADR-0028 §2.3.
 *
 * The public README (rebuildup/rebuildup) pins every render-contract
 * image URL with `v=<generation>`. Camo keys its cache on the full
 * target URL, so this `v` bump is the ONLY mechanism that makes a
 * render-contract generation change visible to README viewers inside
 * the origin Cache-Control window — and it must run AFTER the new
 * generation is deployed, or Camo caches the old worker's unmarked
 * bytes under the new URL for the full TTL.
 *
 * Modes
 * -----
 *   --check   (default) Fetch the live README and audit it against the
 *             committed generation. Read-only; exits 1 on any problem
 *             (missing required image, missing/stale `v`). This is the
 *             same contract `tests/browser/prod/smoke.spec.ts` asserts post-deploy.
 *   --write   Fetch README.md + blob sha via `gh api`, rewrite every
 *             contract image URL to `v=<generation>` (idempotent — a
 *             same-generation README is left untouched), and commit the
 *             result to `rebuildup/rebuildup@main`. Requires `gh` auth.
 *
 * Release ops contract (docs/release.md): run `--write` only after the
 * release carrying the new generation is live on rebuildup.dev.
 */

import { execFileSync } from 'node:child_process';
import {
	GITHUB_PROFILE_README_IMAGES,
	auditReadmeMarkdown,
	syncReadmeImageVersions,
} from '../github/profile-readme.mjs';
import { GITHUB_PROFILE_RENDER_CONTRACT } from '../prod-smoke/github-profile.mjs';

const README_REPO = 'rebuildup/rebuildup';
const README_PATH = 'README.md';
const RAW_URL = `https://raw.githubusercontent.com/${README_REPO}/HEAD/${README_PATH}`;
const GENERATION = GITHUB_PROFILE_RENDER_CONTRACT;

const mode = process.argv.includes('--write') ? 'write' : 'check';

async function fetchLiveReadme() {
	const response = await fetch(RAW_URL);
	if (!response.ok) {
		throw new Error(`fetch ${RAW_URL}: HTTP ${response.status}`);
	}
	return response.text();
}

function ghApi(args) {
	return execFileSync('gh', ['api', ...args], { encoding: 'utf8' });
}

if (mode === 'check') {
	const markdown = await fetchLiveReadme();
	const problems = auditReadmeMarkdown(markdown, GENERATION);
	if (problems.length > 0) {
		console.error(
			`[readme-version] ${problems.length} problem(s) against generation ${GENERATION}:`,
		);
		for (const problem of problems) console.error(`  - ${problem}`);
		process.exit(1);
	}
	console.log(
		`[readme-version] OK — ${GITHUB_PROFILE_README_IMAGES.length} required images all carry v=${GENERATION}`,
	);
} else {
	const meta = JSON.parse(ghApi([`repos/${README_REPO}/contents/${README_PATH}`]));
	const markdown = Buffer.from(meta.content, 'base64').toString('utf8');
	const synced = syncReadmeImageVersions(markdown, GENERATION);
	if (synced === markdown) {
		console.log(`[readme-version] already at v=${GENERATION} — no commit needed`);
		process.exit(0);
	}
	const message = `chore: pin github-profile image URLs to render-contract ${GENERATION}`;
	const result = JSON.parse(
		ghApi([
			'-X',
			'PUT',
			`repos/${README_REPO}/contents/${README_PATH}`,
			'-f',
			`message=${message}`,
			'-f',
			`content=${Buffer.from(synced, 'utf8').toString('base64')}`,
			'-f',
			`sha=${meta.sha}`,
		]),
	);
	console.log(
		`[readme-version] committed ${result.commit?.sha?.slice(0, 12) ?? '?'} to ${README_REPO}@main — ${GITHUB_PROFILE_README_IMAGES.length} images pinned to v=${GENERATION}`,
	);
}

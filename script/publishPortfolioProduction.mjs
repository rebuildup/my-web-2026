#!/usr/bin/env node
/**
 * Repository-owned production publication driver for the current
 * release's portfolio publication flip window (Issue #78 Path A —
 * 3 candidates).
 *
 * This script exists because the generic production deploy surface
 * (`script/runDeployInner.mjs`) does NOT touch portfolio project /
 * link / media data or R2 media objects. The #120 supplementary seed
 * (`script/seedPortfolioPathA.mjs`) is explicitly local-only (rejects
 * `--target=remote`). This driver closes the gap.
 *
 * Usage:
 *
 *   node script/publishPortfolioProduction.mjs \
 *     --operation=prepare|verify|publish|unpublish \
 *     --environment=local|prod \
 *     [--execute]
 *
 * Default is **dry-run**. Production mutation requires `--execute` AND
 * an explicit `--environment=prod`. The driver is gated by [[release-merge-human-gate]]
 * + [[issue-99-driver-incident]]: agents MUST NOT pass `--execute
 * --environment=prod` without explicit operator authorization in the
 * current interaction.
 *
 * 4 operations:
 *
 *   prepare   — UPSERT project / link / media for the 3 candidates;
 *               R2 PUT the 3 manifest assets; visibility stays 'draft'.
 *   verify    — read-only check: 3 rows exist, content matches,
 *               R2 objects exist with correct SHA-256 + content type.
 *   publish   — exact 3 IDs: visibility='public' + status='published'.
 *               Requires a recent successful verify (state file).
 *   unpublish — rollback: exact 3 IDs: visibility='draft'.
 *
 * Invariants (same as #121):
 *
 *   - INSERT OR REPLACE forbidden (would destroy owner-added rows via
 *     ON DELETE CASCADE on portfolio_link / portfolio_media).
 *   - INSERT ... ON CONFLICT(id) DO UPDATE SET <content_only> for
 *     portfolio_project; UPDATE SET excludes visibility / status /
 *     created_at / pinned / display_order.
 *   - INSERT OR IGNORE for portfolio_link / portfolio_media.
 *   - owner-managed visibility / status preserved across re-runs.
 *
 * Media source:
 *
 *   3 immutable release assets under release-assets/portfolio/${version}/,
 *   described by manifest.json. Production execution never re-downloads
 *   from external sources; assets are committed to the repo.
 *
 * Production mutation order (operator-gated window):
 * Canonical co-owned runbook: Issue #82 §C + PR #91 body §B.
 *
 *   1. production D1 portfolio migration (existing)
 *   2. driver `prepare --execute --environment=prod`
 *   3. R2 custom-domain attachment (separate operator task)
 *   4. driver `verify --environment=prod --execute` (read-only remote state;
 *      local verify-state write only). This verifies public R2 bytes,
 *      SHA-256 and Content-Type through the custom domain.
 *   5. 0.5 Worker deploy
 *   6. production smoke
 *   7. driver `publish --execute --environment=prod`
 *   8. final portfolio E2E / optional `verify --expect-visibility=public`
 *   9. #78 / #82 close readiness
 */

import { spawn as _spawn, spawnSync as _spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
	createReadStream,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	unlinkSync,
	writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ACCOUNT_ID, R2_BUCKET_NAME } from './_cloudflare-identity.mjs';
import { executeSqlFile, queryRows } from './_d1Driver.mjs';
import { getObject, putObject } from './_r2.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '..');

// Canonical version source: package.json#version (per AGENTS.md §1).
// Never hard-code the current version in this script.
const RELEASE_VERSION = JSON.parse(readFileSync(resolve(repoRoot, 'package.json'), 'utf8')).version;
const DEFAULT_MANIFEST_PATH = `release-assets/portfolio/${RELEASE_VERSION}/manifest.json`;

const ALLOWED_CANDIDATE_IDS = new Set([
	'legacy_multislicer',
	'legacy_aulymo-v01',
	'legacy_aulymo-v02',
]);
export { ALLOWED_CANDIDATE_IDS, RELEASE_VERSION };

const _dbName = 'my-web-2026';
const R2_BUCKET = R2_BUCKET_NAME;
const MEDIA_PUBLIC_BASE_URL = 'https://media.rebuildup.dev';

const VERIFY_STATE_FILENAME = '.verify-state.json';
const VERIFY_STATE_MAX_AGE_MS = 30 * 60 * 1000; // 30 min

const PORTFOLIO_FACETS = new Set(['develop', 'video', 'design', 'other']);
const REQUIRED_MD_SECTIONS = [
	'motivation_md',
	'architecture_md',
	'constraints_md',
	'implementation_md',
	'evidence_md',
];

// ---------------------------------------------------------------------------
// Per-candidate seed entries.
//
//
// These duplicate the inline ENTRIES from `script/seedPortfolioPathA.mjs`
// (the local-only seed for #121). The duplication is intentional — the
// production driver must be self-contained at the publication moment so the
// operator can read and audit the exact content that will land on
// rebuildup.dev without jumping files. Keep the two in sync; if you change
// one, change the other.
//
// Markdown is grounded to: docs/personal/domain.md §8 + GitHub READMEs +
// YouTube descriptions + BOOTH listings + legacy SQLite
// (contents / content_links / content_tags / media BLOB).
// ---------------------------------------------------------------------------
export const ENTRIES = [
	{
		legacyId: 'MultiSlicer',
		slug: 'multislicer',
		title: 'MultiSlicer',
		summary: 'Aeで画像をスライスするエフェクトプラグインです',
		role: 'Plugin developer',
		periodStart: '2025-05-02T03:00:00.000Z',
		periodLabel: '2025-05-02',
		facets: ['design', 'develop', 'video'],
		technologies: ['C++', 'After Effects SDK', 'Visual Studio', 'AfterEffects'],
		manifestSlug: 'multislicer',
		mediaFilename: '20250503_multi.jpg',
		mediaContentType: 'image/jpeg',
		mediaAlt: 'MultiSlicer 動作スクリーンショット (2025-05-03 撮影)',
		mediaCaption: null,
		markdown: {
			motivation_md:
				'After Effects で画像スライス処理を行うエフェクトプラグイン。' +
				'プロジェクト owner が公開・配布した成果物として、native plugin ' +
				'development の実践を兼ねる。\n\n' +
				'公開チャネル: YouTube (`X7XddKpTolw` / "Ae版MultiSlicer PV")、' +
				'BOOTH (`6872180` / "【Aeエフェクトプラグイン】Ae版MultiSlicer")、' +
				'X (`361do_sleep/status/1918615732939575763`)。',
			architecture_md:
				'C++ + After Effects SDK による effect plugin 実装。\n\n' +
				'GitHub `rebuildup/Ae_MultiSlicer` リポジトリのソース構成:\n\n' +
				'- `MultiSlicer.cpp` (35,979 bytes) — plugin エントリポイント\n' +
				'- `MultiSlicer.h` (4,151 bytes) — header\n' +
				'- `MultiSlicerPiPL.r` (1,259 bytes) — PiPL resource\n' +
				'- `MultiSlicer_Strings.cpp` / `.h` — 文字列リソース\n' +
				'- `Mac/` / `Win/` ディレクトリ — プラットフォーム別ビルド\n' +
				'- `assets/` — 動作デモ用 MP4 / JPEG (`20250503_multi.jpg`)\n',
			constraints_md:
				'After Effects SDK + native C++ コンパイル環境 + Visual Studio ' +
				'(Windows) または Xcode (macOS) が必要。配布は BOOTH 経由 ' +
				'(個人開発者向け同人流通)。',
			implementation_md:
				'docs/personal/domain.md §8 の記述:\n\n' +
				'> MultiSlicer — C++ / After Effects SDK を使った effect plugin。' +
				'公開・配布を通して native plugin development を実践\n\n' +
				'legacy my-web-2025 の content_tags にも C++ / AfterEffects / ' +
				'VisualStudio / プラグイン が登録されており、上記 grounding と一致。',
			evidence_md:
				'**配布・公開の証拠**:\n\n' +
				'- YouTube auto-generated thumbnail + "Ae版MultiSlicer PV" 動画\n' +
				'- BOOTH 商品ページ `361do.booth.pm/items/6872180`\n' +
				'- X 告知 `x.com/361do_sleep/status/1918615732939575763`\n' +
				'- GitHub ソース `github.com/rebuildup/Ae_MultiSlicer`\n' +
				'- legacy media BLOB `20250503_multi.jpg` (image/jpeg, 417,357 bytes、' +
				'撮影日 2025-05-03) — R2 `portfolio/multislicer/` へ保存\n',
			retrospective_md: '',
		},
		links: [
			{
				legacyId: 'youtube_pv',
				href: 'https://www.youtube.com/watch?v=X7XddKpTolw',
				label: 'YouTube — Ae版MultiSlicer PV',
				order: 1,
			},
			{
				legacyId: 'booth_item',
				href: 'https://361do.booth.pm/items/6872180',
				label: 'BOOTH — 【Aeエフェクトプラグイン】Ae版MultiSlicer',
				order: 2,
			},
			{
				legacyId: 'x_status',
				href: 'https://x.com/361do_sleep/status/1918615732939575763',
				label: 'X 告知',
				order: 3,
			},
			{
				legacyId: 'github_repo',
				href: 'https://github.com/rebuildup/Ae_MultiSlicer',
				label: 'GitHub — rebuildup/Ae_MultiSlicer',
				order: 4,
			},
		],
	},
	{
		legacyId: 'aulymo-v01',
		slug: 'aulymo-v01',
		title: 'Aulymo',
		summary: 'Aeのスクリプトです　簡単にリリックモーションを作れます',
		role: 'Tool developer',
		periodStart: '2024-12-13T03:00:00.000Z',
		periodLabel: '2024-12-13',
		facets: ['develop'],
		technologies: ['AfterEffects', 'ExtendScript', 'VSCode'],
		manifestSlug: 'aulymo-v01',
		mediaFilename: 'aulymo-v01-maxres.jpg',
		mediaContentType: 'image/jpeg',
		mediaAlt: 'Aulymo v1 動作 PV (YouTube SewXH0Bbm-c auto-generated thumbnail)',
		mediaCaption: null,
		markdown: {
			motivation_md:
				'After Effects で全自動リリックモーションを作る ExtendScript ' +
				'スクリプト。\n\n' +
				'`docs/personal/domain.md` §8:\n\n' +
				'> Aulymo — After Effects で lyric motion を作るための tool。' +
				'配布・販売を通じ、実装だけでなく productization / support / update を経験\n\n' +
				'公開チャネル: YouTube (`SewXH0Bbm-c`)、BOOTH (`6403113`)。',
			architecture_md:
				'ExtendScript (.jsx) 単一ファイル。Ae の scripting API 上で ' +
				'lyric motion を生成するスクリプト。',
			constraints_md:
				'After Effects の ExtendScript 実行環境 + ExtendScript 編集環境 ' +
				'(legacy data の `content_tags` には `VSCode` も登録されている)。',
			implementation_md:
				'docs/personal/domain.md §8 Tool / plugin development に ' +
				'登録された tool の一つ。productization / support / update を ' +
				'通じて tool owner の責務を経験した成果物。',
			evidence_md:
				'**配布・公開の証拠**:\n\n' +
				'- YouTube `SewXH0Bbm-c` (auto-generated thumbnail を R2 ' +
				'`portfolio/aulymo-v01/` へ保存)\n' +
				'- BOOTH 商品ページ `361do.booth.pm/items/6403113`\n',
			retrospective_md: '',
		},
		links: [
			{
				legacyId: 'youtube_pv',
				href: 'https://www.youtube.com/watch?v=SewXH0Bbm-c',
				label: 'YouTube — Aulymo v1 動作 PV',
				order: 1,
			},
			{
				legacyId: 'booth_item',
				href: 'https://361do.booth.pm/items/6403113',
				label: 'BOOTH — Aulymo',
				order: 2,
			},
		],
	},
	{
		legacyId: 'aulymo-v02',
		slug: 'aulymo-v02',
		title: 'Aeスクリプト Aulymo',
		summary:
			'Ae全自動リリックモーション「Aulymo」v2の動作説明動画です。' +
			'PremiereProを初めてまともに使いました。あと、コンピュータ部のMacBookを借りました。',
		role: 'Tool developer',
		periodStart: '2024-12-20T03:00:00.000Z',
		periodLabel: '2024-12-20',
		facets: ['develop'],
		technologies: ['AfterEffects', 'VSCode'],
		manifestSlug: 'aulymo-v02',
		mediaFilename: 'aulymo-v02-maxres.jpg',
		mediaContentType: 'image/jpeg',
		mediaAlt: 'Aulymo v2 動作説明動画 (YouTube EbtybmiN5pM auto-generated thumbnail)',
		mediaCaption: null,
		markdown: {
			motivation_md:
				'Aulymo v2 の動作説明動画。v1 からの差分は、Premiere Pro を ' +
				'初めてまともに使ったこと、コンピュータ部の MacBook を ' +
				'借りたこと (legacy my-web-2025 の markdown body に記述あり)。',
			architecture_md:
				'v1 と同じ ExtendScript 単一ファイル構造。v2 としての差分は ' +
				'Premiere Pro 側の動画編集工程のみで、Ae スクリプト本体は ' +
				'v1 を継続。',
			constraints_md:
				'After Effects + Premiere Pro + 借用 MacBook (コンピュータ部所有)。' +
				'legacy my-web-2025 の `content_tags` には `AfterEffects` / `VSCode`。',
			implementation_md:
				'docs/personal/domain.md §8 Tool / plugin development の ' +
				'Aulymo 系統の v2 リリース。実装そのものは v1 を継続し、' +
				'動画制作工程のみが v2 で拡張された。',
			evidence_md:
				'**配布・公開の証拠**:\n\n' +
				'- YouTube `EbtybmiN5pM` (v2 動作説明動画、' +
				'auto-generated thumbnail を R2 `portfolio/aulymo-v02/` へ保存)\n' +
				'- BOOTH 商品ページ `361do.booth.pm/items/6403113` (v1/v2 共通)\n',
			retrospective_md: '',
		},
		links: [
			{
				legacyId: 'youtube_pv',
				href: 'https://www.youtube.com/watch?v=EbtybmiN5pM',
				label: 'YouTube — Aulymo v2 動作説明動画',
				order: 1,
			},
			{
				legacyId: 'booth_item',
				href: 'https://361do.booth.pm/items/6403113',
				label: 'BOOTH — Aulymo',
				order: 2,
			},
		],
	},
];

// ---------------------------------------------------------------------------
// CLI arg parsing.
// ---------------------------------------------------------------------------
function parseArgs(argv) {
	const args = new Set(argv);
	const out = {
		execute: args.has('--execute'),
		operation: null,
		environment: null,
		manifestPath: null,
		expectVisibility: 'draft',
	};
	for (const a of argv) {
		if (a.startsWith('--operation=')) {
			out.operation = a.slice('--operation='.length);
		} else if (a.startsWith('--environment=')) {
			out['environment'] = a.slice('--environment='.length);
		} else if (a.startsWith('--manifest=')) {
			out.manifestPath = a.slice('--manifest='.length);
		} else if (a.startsWith('--expect-visibility=')) {
			out.expectVisibility = a.slice('--expect-visibility='.length);
		}
	}
	return out;
}

// ---------------------------------------------------------------------------
// SQL primitives.
// ---------------------------------------------------------------------------
function sqlEscape(value) {
	if (value === null || value === undefined) return 'NULL';
	return `'${String(value).replace(/'/g, "''")}'`;
}

function sqlStrOrEmpty(value) {
	return sqlEscape(value ?? '');
}

function nowMs() {
	return Date.now();
}

/** Normalize a legacy id to a valid slug — same algorithm as
 * `script/seedPortfolioPathA.mjs#normalizeSlug`. */
export function normalizeSlug(legacyId) {
	return legacyId
		.toLowerCase()
		.replace(/_/g, '-')
		.replace(/[^a-z0-9-]/g, '')
		.replace(/-+/g, '-')
		.replace(/^-|-$/g, '');
}

/** Stable, human-readable id derived from a legacy id.
 * Same algorithm as `script/seedPortfolioPathA.mjs` — keeps the
 * migrate + seed + publish drivers aligned on id space. */
export function projectIdFor(entry) {
	const slug = normalizeSlug(entry.legacyId);
	entry.slug = slug;
	return `legacy${slug.replace(/[^a-z0-9-]/g, '_')}`;
}

export function linkIdFor(projectId, link) {
	return `legacyLink${projectId}_${link.legacyId}`;
}

export function mediaIdFor(projectId, manifestSlug, filename) {
	return `legacyMedia${projectId.replace(/[^a-z0-9-]/g, '_')}_${manifestSlug.replace(/[^a-z0-9-]/g, '_')}_${filename.replace(/[^a-z0-9._-]/g, '_')}`;
}

/** INSERT ... ON CONFLICT(id) DO UPDATE SET <contentOnly> for portfolioProject.
 *
 * `id` is the conflict target (preserved). UPDATE SET excludes
 * `visibility` / `status` / `createdAt` / `pinned` / `displayOrder`
 * — those are owner-managed and must NOT silently revert on re-run.
 * `updatedAt` IS overwritten so audit timestamps reflect the latest
 * write.
 */
export function buildProjectUpsert(entry, timestamp = nowMs()) {
	const id = projectIdFor(entry);
	const cols =
		'id, slug, title, summary, role, period_start: periodStart, period_end: periodEnd, period_label: periodLabel, motivation_md: motivationMd, architecture_md: architectureMd, constraints_md: constraintsMd, implementation_md: implementationMd, evidence_md: evidenceMd, retrospective_md: retrospectiveMd, facets, technologies, visibility, status, pinned, display_order: displayOrder, created_at: createdAt, updatedAt';
	const values = [
		sqlEscape(id),
		sqlEscape(entry.slug),
		sqlEscape(entry.title),
		sqlEscape(entry.summary),
		sqlEscape(entry.role),
		`${Date.parse(entry.periodStart)}`,
		'NULL',
		sqlEscape(entry.periodLabel),
		sqlStrOrEmpty(entry.markdown.motivation_md),
		sqlStrOrEmpty(entry.markdown.architecture_md),
		sqlStrOrEmpty(entry.markdown.constraints_md),
		sqlStrOrEmpty(entry.markdown.implementation_md),
		sqlStrOrEmpty(entry.markdown.evidence_md),
		sqlStrOrEmpty(entry.markdown.retrospective_md),
		sqlEscape(JSON.stringify(entry.facets)),
		sqlEscape(JSON.stringify(entry.technologies)),
		// INSERT-only values for visibility / status. These are
		// immediately overwritten by the DO UPDATE SET's exclusion —
		// the row's first visibility / status will be set to 'draft'
		// on insert, and the first publish step will flip them via a
		// dedicated UPDATE.
		sqlEscape('draft'),
		sqlEscape('published'),
		0,
		100,
		timestamp,
		timestamp,
	].join(', ');
	const updateCols = [
		'slug',
		'title',
		'summary',
		'role',
		'periodStart',
		'periodEnd',
		'periodLabel',
		'motivationMd',
		'architectureMd',
		'constraintsMd',
		'implementationMd',
		'evidenceMd',
		'retrospectiveMd',
		'facets',
		'technologies',
		'updatedAt',
	]
		.map((c) => `${c} = excluded.${c}`)
		.join(', ');
	return `INSERT INTO portfolioProject (${cols}) VALUES (${values}) ON CONFLICT(id) DO UPDATE SET ${updateCols};`;
}

/** INSERT OR IGNORE for portfolioLink. Preserves owner-added rows on
 * re-run (id collision is a no-op). */
export function buildLinkInserts(entry, timestamp = nowMs()) {
	const projectId = projectIdFor(entry);
	const stmts = [];
	for (const link of entry.links) {
		const linkId = linkIdFor(projectId, link);
		const kind = linkKindFromUrl(link.href);
		stmts.push(
			`INSERT OR IGNORE INTO portfolioLink (id, projectId, kind, label, url, displayOrder, createdAt) VALUES (${sqlEscape(linkId)}, ${sqlEscape(projectId)}, ${sqlEscape(kind)}, ${sqlEscape(link.label ?? null)}, ${sqlEscape(link.href)}, ${link.order ?? 0}, ${timestamp});`,
		);
	}
	return stmts;
}

/** INSERT OR IGNORE for portfolioMedia. Id is deterministic from
 * (projectId, manifestSlug, filename) so re-running never overwrites
 * owner-added rows. */
export function buildMediaInsert(entry, manifestAsset, timestamp = nowMs()) {
	const projectId = projectIdFor(entry);
	const mediaId = mediaIdFor(projectId, entry.manifestSlug, entry.mediaFilename);
	return `INSERT OR IGNORE INTO portfolioMedia (id, projectId, r2Key, contentType, width, height, alt, caption, isCover, displayOrder, createdAt) VALUES (${sqlEscape(mediaId)}, ${sqlEscape(projectId)}, ${sqlEscape(manifestAsset.r2_key)}, ${sqlEscape(manifestAsset.content_type)}, ${manifestAsset.width}, ${manifestAsset.height}, ${sqlEscape(entry.mediaAlt)}, ${sqlEscape(entry.mediaCaption)}, 1, 1, ${timestamp});`;
}

export function linkKindFromUrl(href) {
	const u = new URL(href);
	const host = u.hostname.toLowerCase();
	if (
		host === 'youtube.com' ||
		host === 'www.youtube.com' ||
		host === 'youtu.be' ||
		host === 'm.youtube.com' ||
		host === 'vimeo.com' ||
		host === 'nicovideo.jp' ||
		host === 'www.nicovideo.jp'
	) {
		return 'video';
	}
	if (host === 'github.com' || host === 'gitlab.com') {
		return 'repo';
	}
	if (host.endsWith('booth.pm') || host.endsWith('booth.pm')) {
		return 'shop';
	}
	return 'other';
}

// ---------------------------------------------------------------------------
// Manifest validation.
// ---------------------------------------------------------------------------
export function validateManifest(manifest) {
	const errors = [];
	if (!manifest || typeof manifest !== 'object') {
		return ['manifest must be a JSON object'];
	}
	if (manifest.release !== RELEASE_VERSION) {
		errors.push(
			`manifest.release must be ${RELEASE_VERSION}, got ${JSON.stringify(manifest.release)}`,
		);
	}
	if (manifest.r2_bucket !== R2_BUCKET) {
		errors.push(
			`manifest.r2_bucket must be ${R2_BUCKET}, got ${JSON.stringify(manifest.r2_bucket)}`,
		);
	}
	if (!Array.isArray(manifest.assets) || manifest.assets.length === 0) {
		errors.push('manifest.assets must be a non-empty array');
		return errors;
	}
	const seenIds = new Set();
	const seenR2Keys = new Set();
	for (const [i, a] of manifest.assets.entries()) {
		if (!ALLOWED_CANDIDATE_IDS.has(a.candidate_id)) {
			errors.push(
				`manifest.assets[${i}].candidate_id ${JSON.stringify(a.candidate_id)} is not in the publication allowlist ${JSON.stringify([...ALLOWED_CANDIDATE_IDS])}`,
			);
		}
		if (seenIds.has(a.candidate_id)) {
			errors.push(`manifest.assets[${i}].candidate_id duplicate: ${a.candidate_id}`);
		}
		seenIds.add(a.candidate_id);
		if (seenR2Keys.has(a.r2_key)) {
			errors.push(`manifest.assets[${i}].r2_key duplicate: ${a.r2_key}`);
		}
		seenR2Keys.add(a.r2_key);
		for (const required of [
			'candidateId',
			'slug',
			'title',
			'assetFilename',
			'assetRelativePath',
			'r2Key',
			'contentType',
			'byteSize',
			'width',
			'height',
			'sha256',
			'alt',
			'isCover',
		]) {
			if (!(required in a)) {
				errors.push(`manifest.assets[${i}] missing required field: ${required}`);
			}
		}
		if (typeof a.sha256 === 'string' && !/^[a-f0-9]{64}$/.test(a.sha256)) {
			errors.push(
				`manifest.assets[${i}].sha256 must be 64 lowercase hex chars, got ${JSON.stringify(a.sha256)}`,
			);
		}
	}
	return errors;
}

/** Load + validate the manifest from disk. Throws on validation failure. */
export function loadManifest(manifestPath) {
	const fullPath = resolve(repoRoot, manifestPath);
	if (!existsSync(fullPath)) {
		throw new Error(`manifest not found at ${fullPath}`);
	}
	const raw = JSON.parse(readFileSync(fullPath, 'utf8'));
	const errors = validateManifest(raw);
	if (errors.length > 0) {
		throw new Error(`manifest validation failed:\n  ${errors.join('\n  ')}`);
	}
	return raw;
}

function manifestAssetFor(manifest, slug) {
	for (const a of manifest.assets) {
		if (a.slug === slug) return a;
	}
	throw new Error(`manifest has no asset for slug ${JSON.stringify(slug)}`);
}

// ---------------------------------------------------------------------------
// Hash verification.
// ---------------------------------------------------------------------------
export async function sha256OfFile(filePath) {
	return new Promise((resolveHash, rejectHash) => {
		const hash = createHash('sha256');
		const stream = createReadStream(filePath);
		stream.on('data', (chunk) => hash.update(chunk));
		stream.on('end', () => resolveHash(hash.digest('hex')));
		stream.on('error', rejectHash);
	});
}

/** Verify an asset file's SHA-256 matches the manifest. Fails closed on
 * mismatch. */
export async function verifyAssetHash(assetRelativePath, expectedSha256) {
	const fullPath = resolve(
		repoRoot,
		'release-assets',
		'portfolio',
		RELEASE_VERSION,
		assetRelativePath,
	);
	if (!existsSync(fullPath)) {
		throw new Error(`asset missing: ${fullPath}`);
	}
	const actual = await sha256OfFile(fullPath);
	if (actual !== expectedSha256) {
		throw new Error(
			`asset hash mismatch at ${assetRelativePath}: expected ${expectedSha256}, got ${actual}`,
		);
	}
	return { path: fullPath, sha256: actual };
}

// ---------------------------------------------------------------------------
// Wrangler spawn wrappers (IO). Injected for tests.
// ---------------------------------------------------------------------------

/**
 * Issue #247: R2 goes through the repo driver.
 *
 * The wrangler spawn wrapper, the `bucket/key` argument builders, and
 * the config-file identity check are all gone. R2 addressing is now
 * `--bucket-name` plus an explicit local/production target, and the
 * canonical identity comes from `_cloudflare-identity.mjs` — a config
 * file is a document that can be edited to name another account, so
 * checking that a document agrees with itself was never a real gate.
 */

/** Local or production, named. Never "remote". */
function r2Target(env) {
	return env === 'prod' ? 'production' : 'local';
}

/**
 * Pre-check before a production mutation.
 *
 * This replaces `assertProductionIdentity(wranglerConfig)`, which
 * re-read a config file and checked that the document agreed with the
 * literals in this script — a self-consistency test wearing the costume
 * of a safety gate, because editing the config would have made it pass.
 *
 * There is nothing left to check here. The real gate is the driver's
 * `assertProductionWriteAllowed`, which every production R2 write passes
 * through and which checks the canonical account, the canonical bucket,
 * an explicit execute, and an R2-scoped credential. Identity is imported
 * from one module, so it cannot disagree with itself.
 *
 * What remains worth asserting is that the canonical identity is
 * well formed at all, which is what a drifted import would break.
 */
function assertProductionIdentity() {
	if (!/^[0-9a-f]{32}$/.test(ACCOUNT_ID)) {
		throw new Error(
			`canonical account id is malformed (${ACCOUNT_ID}); refusing to mutate production`,
		);
	}
	if (typeof R2_BUCKET !== 'string' || R2_BUCKET.length === 0) {
		throw new Error('canonical R2 bucket name is empty; refusing to mutate production');
	}
}

function d1Target(env) {
	return env === 'prod' ? 'production' : 'local';
}

function runD1(env, sqlPath) {
	executeSqlFile(sqlPath, { target: d1Target(env), execute: true });
}

/**
 * Upload one R2 object.
 *
 * Content-Type stays explicit and is never inferred: release assets are
 * served with their stored type by the R2 custom domain, so a guessed
 * type is a correctness bug rather than a default.
 *
 * A production PUT is a real release mutation, so it goes through the
 * driver's gate with `execute: true`. A local PUT needs no gate — it
 * writes an ephemeral store.
 */
function runR2Put(env, key, filePath, contentType) {
	return putObject(key, filePath, {
		target: r2Target(env),
		contentType,
		execute: env === 'prod',
	});
}

/**
 * Download one R2 object for LOCAL verification.
 *
 * Production integrity verification uses the custom-domain HTTPS path
 * instead, so HTTP metadata (especially Content-Type) is verified
 * together with the bytes. `cf r2 objects get` has no `--file`, so the
 * bytes are written here from the driver's Buffer return value.
 */
function runR2Get(env, key, _filePath) {
	const bytes = getObject(key, { target: r2Target(env) });
	writeFileSync(localPath, bytes);
	return { status: 0, stdout: '', stderr: '' };
}

/**
 * Run a read-only SELECT and return normalised object rows.
 *
 * Issue #247 (D1 slice) follow-up: this used to return a subprocess
 * result envelope `{ parsed }` while `verify` still read
 * `result.status` / `result.stderr` / `result.stdout`. `result.status`
 * was therefore `undefined`, so the caller's failure check
 * (`undefined !== 0`) was ALWAYS true and `verify` exited 1 on its
 * first D1 read — the path could not succeed at all. There is no
 * subprocess here any more, so there is no status, stderr, or stdout:
 * the rows ARE the result, and a failure is a throw from `queryRows`.
 */
function runD1Select(env, sqlText) {
	return queryRows(sqlText, { target: d1Target(env) });
}

/**
 * The three SELECTs `verify` performs, as normalised object rows.
 *
 * This exists as an exported, injectable seam so the verify flow can be
 * tested at the level it actually runs, rather than through helpers that
 * hide the wiring. The previous shape bug — `runD1Select` returning
 * `{ parsed }` while `verify` read `result.stdout` — was invisible to
 * every test in this file precisely because the orchestration between
 * the two was never executed.
 *
 * `select` defaults to the shared D1 driver. It is a seam, not a public
 * API: production always calls it with no override.
 */
export function readVerifyRows(env, idList, { select = runD1Select } = {}) {
	const ids = [...idList];
	const list = ids.map((id) => sqlEscape(id)).join(',');
	return {
		projectRows: select(
			env,
			`SELECT id, slug, title, role, visibility, status, motivationMd, architectureMd, constraintsMd, implementationMd, evidenceMd FROM portfolioProject WHERE id IN (${list}) ORDER BY id;`,
		),
		linkRows: select(
			env,
			`SELECT id, projectId, kind, label, url, displayOrder FROM portfolioLink WHERE projectId IN (${list}) ORDER BY projectId, displayOrder, id;`,
		),
		mediaRows: select(
			env,
			`SELECT id, projectId, r2Key, contentType, width, height, alt, caption, isCover, displayOrder FROM portfolioMedia WHERE projectId IN (${list}) ORDER BY projectId, displayOrder, id;`,
		),
	};
}

function publicMediaUrl(key) {
	const encodedPath = key
		.split('/')
		.map((segment) => encodeURIComponent(segment))
		.join('/');
	return `${MEDIA_PUBLIC_BASE_URL}/${encodedPath}`;
}

/** Fetch the production R2 object through its canonical custom domain.
 * This is intentionally a full GET: the assets are small and hashing the
 * returned bytes provides stronger integrity evidence than object presence. */
export async function fetchPublicR2Object(asset, fetchImpl = globalThis.fetch) {
	if (typeof fetchImpl !== 'function') {
		throw new Error('global fetch is unavailable');
	}
	const response = await fetchImpl(publicMediaUrl(asset.r2_key), {
		method: 'GET',
		redirect: 'error',
	});
	const body = Buffer.from(await response.arrayBuffer());
	return {
		status: response.status,
		contentType: (response.headers.get('content-type') ?? '').split(';', 1)[0].trim().toLowerCase(),
		byteSize: body.byteLength,
		sha256: createHash('sha256').update(body).digest('hex'),
	};
}

/** Compare remote/local object evidence with the immutable manifest. */
export function validateR2Evidence(asset, evidence) {
	const errors = [];
	if (evidence.status !== 200 && evidence.status !== 0) {
		errors.push(`${asset.slug}: object fetch failed (status=${evidence.status})`);
	}
	if (evidence.sha256 !== asset.sha256) {
		errors.push(`${asset.slug}: SHA-256 mismatch`);
	}
	if (evidence.byteSize !== asset.byte_size) {
		errors.push(
			`${asset.slug}: byte size mismatch (expected=${asset.byte_size}, actual=${evidence.byteSize})`,
		);
	}
	if (
		typeof evidence.contentType === 'string' &&
		evidence.contentType.length > 0 &&
		evidence.contentType !== asset.content_type.toLowerCase()
	) {
		errors.push(
			`${asset.slug}: Content-Type mismatch (expected=${asset.content_type}, actual=${evidence.contentType})`,
		);
	}
	return errors;
}

// ---------------------------------------------------------------------------
// Entry-level content validation (pre-mutation).
// ---------------------------------------------------------------------------
export function validateEntry(entry) {
	const errors = [];
	if (!ALLOWED_CANDIDATE_IDS.has(projectIdFor({ legacyId: entry.legacyId }))) {
		errors.push(`entry ${entry.legacyId}: derived id not in allowlist`);
	}
	for (const facet of entry.facets) {
		if (!PORTFOLIO_FACETS.has(facet)) {
			errors.push(`entry ${entry.legacyId}: facet ${facet} not in closed enum`);
		}
	}
	for (const section of REQUIRED_MD_SECTIONS) {
		if (!entry.markdown[section] || entry.markdown[section].trim() === '') {
			errors.push(`entry ${entry.legacyId}: markdown section ${section} is empty`);
		}
	}
	const slug = normalizeSlug(entry.legacyId);
	if (!/^[a-z0-9][a-z0-9-]{0,127}$/.test(slug)) {
		errors.push(`entry ${entry.legacyId}: slug ${slug} fails /^[a-z0-9][a-z0-9-]{0,127}$/`);
	}
	if (entry.links.length === 0) {
		errors.push(`entry ${entry.legacyId}: must have at least one link`);
	}
	return errors;
}

export function publicationContextDigest(manifest) {
	const payload = {
		release: RELEASE_VERSION,
		candidate_ids: [...ALLOWED_CANDIDATE_IDS].sort(),
		manifest,
		entries: ENTRIES.map((entry) => ({
			id: projectIdFor({ legacyId: entry.legacyId }),
			slug: normalizeSlug(entry.legacyId),
			title: entry.title,
			role: entry.role,
			markdown: entry.markdown,
			links: entry.links,
			manifestSlug: entry.manifestSlug,
			mediaFilename: entry.mediaFilename,
			mediaAlt: entry.mediaAlt,
		})),
	};
	return createHash('sha256').update(JSON.stringify(payload)).digest('hex');
}

export function verifyD1Content({
	projectRows,
	linkRows,
	mediaRows,
	manifest,
	expectedVisibility,
}) {
	const errors = [];
	if (projectRows.length !== ALLOWED_CANDIDATE_IDS.size) {
		errors.push(
			`project row count mismatch: expected=${ALLOWED_CANDIDATE_IDS.size}, actual=${projectRows.length}`,
		);
	}
	for (const entry of ENTRIES) {
		const id = projectIdFor({ legacyId: entry.legacyId });
		const project = projectRows.find((row) => row.id === id);
		if (!project) {
			errors.push(`${id}: project row missing`);
			continue;
		}
		const expectedProject = {
			slug: normalizeSlug(entry.legacyId),
			title: entry.title,
			role: entry.role,
			visibility: expectedVisibility,
			status: 'published',
		};
		for (const [key, expected] of Object.entries(expectedProject)) {
			if (project[key] !== expected) {
				errors.push(`${id}: ${key} mismatch`);
			}
		}
		for (const section of REQUIRED_MD_SECTIONS) {
			if (project[section] !== entry.markdown[section]) {
				errors.push(`${id}: ${section} content mismatch`);
			}
		}

		for (const link of entry.links) {
			const expectedLinkId = linkIdFor(id, link);
			const actual = linkRows.find((row) => row.id === expectedLinkId);
			if (!actual) {
				errors.push(`${id}: expected link missing (${expectedLinkId})`);
				continue;
			}
			if (
				actual.project_id !== id ||
				actual.kind !== linkKindFromUrl(link.href) ||
				actual.url !== link.href ||
				actual.label !== (link.label ?? null) ||
				Number(actual.display_order) !== Number(link.order ?? 0)
			) {
				errors.push(`${id}: expected link content mismatch (${expectedLinkId})`);
			}
		}

		const asset = manifestAssetFor(manifest, entry.manifestSlug);
		const expectedMediaId = mediaIdFor(id, entry.manifestSlug, entry.mediaFilename);
		const media = mediaRows.find((row) => row.id === expectedMediaId);
		if (!media) {
			errors.push(`${id}: expected media missing (${expectedMediaId})`);
			continue;
		}
		if (
			media.project_id !== id ||
			media.r2_key !== asset.r2_key ||
			media.content_type !== asset.content_type ||
			Number(media.width) !== Number(asset.width) ||
			Number(media.height) !== Number(asset.height) ||
			media.alt !== entry.mediaAlt ||
			Number(media.is_cover) !== 1 ||
			Number(media.display_order) !== 1
		) {
			errors.push(`${id}: expected media content mismatch (${expectedMediaId})`);
		}
	}
	return errors;
}

// ---------------------------------------------------------------------------
// Verify state file (for publish gating).
// ---------------------------------------------------------------------------
function verifyStatePath(env) {
	return resolve(repoRoot, '.tmp', `publish-portfolio-${env}-${VERIFY_STATE_FILENAME}`);
}

function readVerifyState(env) {
	const path = verifyStatePath(env);
	if (!existsSync(path)) return null;
	try {
		const raw = JSON.parse(readFileSync(path, 'utf8'));
		return raw;
	} catch {
		return null;
	}
}

function writeVerifyState(env, state) {
	const path = verifyStatePath(env);
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, JSON.stringify(state, null, 2), { mode: 0o600 });
}

function clearVerifyState(env) {
	const path = verifyStatePath(env);
	if (existsSync(path)) unlinkSync(path);
}

// ---------------------------------------------------------------------------
// Operations.
// ---------------------------------------------------------------------------
async function operationPrepare(parsed, manifest) {
	const env = parsed['environment'];
	const execute = parsed.execute;
	const dryRun = !execute;

	console.error(
		`[publish-portfolio] --operation=prepare --env=${env} ${dryRun ? 'DRY-RUN' : 'EXECUTE'}`,
	);

	if (env === 'prod') {
		assertProductionIdentity();
	}

	// 1. Validate all entries up front.
	const entryErrors = ENTRIES.flatMap(validateEntry);
	if (entryErrors.length > 0) {
		console.error('[publish-portfolio] entry validation failed:');
		for (const e of entryErrors) console.error(`  - ${e}`);
		process.exit(2);
	}

	// 2. Verify asset SHA-256 for every candidate.
	const verifiedAssets = new Map();
	for (const entry of ENTRIES) {
		const manifestAsset = manifestAssetFor(manifest, entry.manifestSlug);
		const verified = await verifyAssetHash(manifestAsset.asset_relative_path, manifestAsset.sha256);
		verifiedAssets.set(entry.manifestSlug, { ...verified, manifestAsset });
		console.error(
			`[publish-portfolio] asset OK: ${entry.manifestSlug} sha256=${verified.sha256.slice(0, 12)}…`,
		);
	}

	// 3. Build SQL bundle. Capture one wall-clock value at the operation
	// boundary and inject it into every SQL builder. This keeps the bundle
	// coherent and makes the pure builders deterministic under test.
	const timestamp = nowMs();
	const sqlBundle = [];
	for (const entry of ENTRIES) {
		sqlBundle.push(buildProjectUpsert(entry, timestamp));
		sqlBundle.push(...buildLinkInserts(entry, timestamp));
		const manifestAsset = verifiedAssets.get(entry.manifestSlug).manifestAsset;
		sqlBundle.push(buildMediaInsert(entry, manifestAsset, timestamp));
	}
	const fullSql = sqlBundle.join('\n');

	// 4. Write the SQL bundle to a temp file (avoid arg-list length limits).
	const tmpDir = process.env.TMPDIR || '/tmp';
	const _fs = await import('node:fs');
	const tmpFile = resolve(
		tmpDir,
		`publish-portfolio-${env}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.sql`,
	);
	writeFileSync(tmpFile, fullSql, { mode: 0o600 });
	console.error(`[publish-portfolio] SQL bundle written to ${tmpFile} (${sqlBundle.length} stmts)`);

	// 5. Apply the D1 batch through the shared driver.
	let d1Result = { stdout: '', stderr: '[dry-run] no spawn', status: 0 };
	if (!dryRun) {
		d1Result = runD1(env, tmpFile);
	}

	// 6. R2 PUT for each asset.
	const r2Results = [];
	for (const [slug, verified] of verifiedAssets.entries()) {
		const r2Result = dryRun
			? { stdout: '[dry-run] no spawn', stderr: '', status: 0 }
			: runR2Put(
					env,
					verified.manifestAsset.r2_key,
					verified.path,
					verified.manifestAsset.content_type,
				);
		r2Results.push({ slug, status: r2Result.status, stderr: r2Result.stderr });
	}

	// 7. Cleanup.
	try {
		unlinkSync(tmpFile);
	} catch {
		/* ignore */
	}

	// 8. Report.
	const summary = {
		operation: 'prepare',
		environment: env,
		execute: !dryRun,
		sql_statements: sqlBundle.length,
		r2_objects: verifiedAssets.size,
		d1_status: d1Result.status,
		r2_statuses: r2Results.map((r) => `${r.slug}:${r.status}`),
	};
	console.log(JSON.stringify(summary, null, 2));

	if (d1Result.status !== 0 || r2Results.some((r) => r.status !== 0)) {
		console.error('[publish-portfolio] prepare failed; see status above');
		process.exit(d1Result.status || 1);
	}
}

async function operationVerify(parsed, manifest) {
	const env = parsed['environment'];
	console.error(
		`[publish-portfolio] --operation=verify --env=${env} READ-ONLY expectedVisibility=${parsed.expectVisibility}`,
	);

	if (env === 'prod') {
		assertProductionIdentity();
	}

	// Reads, not writes: no execute gate applies. Each SELECT returns
	// normalised object rows directly; a failure throws out of
	// `queryRows` and is reported below rather than silently treated as
	// "no rows", which is what a missing `stdout` used to imply.
	let projectRows;
	let linkRows;
	let mediaRows;
	try {
		({ projectRows, linkRows, mediaRows } = readVerifyRows(env, ALLOWED_CANDIDATE_IDS));
	} catch (error) {
		console.error(`[publish-portfolio] verify: D1 read failed: ${error.message}`);
		process.exit(1);
	}

	const d1Errors = verifyD1Content({
		projectRows,
		linkRows,
		mediaRows,
		manifest,
		expectedVisibility: parsed.expectVisibility,
	});

	const r2States = [];
	const r2Errors = [];
	for (const asset of manifest.assets) {
		let evidence;
		if (env === 'prod') {
			try {
				evidence = await fetchPublicR2Object(asset);
			} catch (error) {
				evidence = {
					status: -1,
					contentType: '',
					byteSize: -1,
					sha256: '',
				};
				r2Errors.push(`${asset.slug}: public R2 fetch failed (${error.message})`);
			}
		} else {
			const localDir = mkdtempSync(resolve(tmpdir(), 'publish-portfolio-r2-verify-'));
			const localPath = resolve(localDir, 'object.bin');
			try {
				const result = runR2Get(env, asset.r2_key, localPath);
				if (result.status !== 0) {
					evidence = {
						status: result.status,
						contentType: asset.content_type,
						byteSize: -1,
						sha256: '',
					};
				} else {
					const body = readFileSync(localPath);
					evidence = {
						status: 0,
						contentType: asset.content_type,
						byteSize: body.byteLength,
						sha256: createHash('sha256').update(body).digest('hex'),
					};
				}
			} finally {
				rmSync(localDir, { recursive: true, force: true });
			}
		}
		const errors = validateR2Evidence(asset, evidence);
		r2Errors.push(...errors);
		r2States.push({
			slug: asset.slug,
			r2_key: asset.r2_key,
			status: evidence.status,
			content_type: evidence.contentType,
			byte_size: evidence.byteSize,
			sha256_match: evidence.sha256 === asset.sha256,
			content_type_match: evidence.contentType === asset.content_type.toLowerCase(),
			byte_size_match: evidence.byteSize === asset.byte_size,
		});
	}

	const contextDigest = publicationContextDigest(manifest);
	const allContentValid = d1Errors.length === 0;
	const allR2Valid = r2Errors.length === 0;
	const state = {
		environment: env,
		verified_at: new Date().toISOString(),
		expected_visibility: parsed.expectVisibility,
		context_digest: contextDigest,
		d1_rows: projectRows,
		r2_objects: r2States,
		all_content_valid: allContentValid,
		all_r2_valid: allR2Valid,
	};

	if (parsed.execute && allContentValid && allR2Valid && parsed.expectVisibility === 'draft') {
		writeVerifyState(env, state);
	}

	console.log(JSON.stringify(state, null, 2));
	for (const error of [...d1Errors, ...r2Errors]) {
		console.error(`[publish-portfolio] verify FAIL: ${error}`);
	}
	if (!allContentValid || !allR2Valid) {
		process.exit(2);
	}
	console.error('[publish-portfolio] verify PASS');
}

function operationPublish(parsed, manifest) {
	const env = parsed['environment'];
	if (!parsed.execute) {
		console.error('[publish-portfolio] publish requires --execute');
		process.exit(2);
	}
	if (env === 'prod') {
		assertProductionIdentity();
	}
	const state = readVerifyState(env);
	if (!state) {
		console.error(`[publish-portfolio] no verify state for env=${env}; run verify --execute first`);
		process.exit(2);
	}
	const ageMs = Date.now() - new Date(state.verified_at).getTime();
	if (!Number.isFinite(ageMs) || ageMs < 0 || ageMs > VERIFY_STATE_MAX_AGE_MS) {
		console.error('[publish-portfolio] verify state is stale or invalid; re-run verify');
		process.exit(2);
	}
	const currentDigest = publicationContextDigest(manifest);
	if (
		state.context_digest !== currentDigest ||
		state.expected_visibility !== 'draft' ||
		!state.all_content_valid ||
		!state.all_r2_valid
	) {
		console.error('[publish-portfolio] verify state does not match current publication context');
		process.exit(2);
	}

	const ids = [...ALLOWED_CANDIDATE_IDS];
	const sql = `UPDATE portfolioProject SET visibility='public', status='published', updatedAt=${nowMs()} WHERE id IN (${ids.map((i) => `'${i}'`).join(',')});`;
	console.error(`[publish-portfolio] publish: ${ids.length} candidates → public`);

	const tmpDir = process.env.TMPDIR || '/tmp';
	const tmpFile = resolve(
		tmpDir,
		`publish-portfolio-publish-${env}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.sql`,
	);
	writeFileSync(tmpFile, sql, { mode: 0o600 });

	const result = runD1(env, tmpFile);
	try {
		unlinkSync(tmpFile);
	} catch {
		/* ignore */
	}

	if (result.status !== 0) {
		console.error('[publish-portfolio] publish failed');
		console.error(result.stderr);
		process.exit(result.status);
	}
	clearVerifyState(env);
	console.error(`[publish-portfolio] publish OK; ${ids.length} candidates visibility=public`);
}

export function buildUnpublishSql(timestamp = nowMs()) {
	const ids = [...ALLOWED_CANDIDATE_IDS];
	return `UPDATE portfolioProject SET visibility='draft', updatedAt=${timestamp} WHERE id IN (${ids.map((i) => `'${i}'`).join(',')});`;
}

function operationUnpublish(parsed /* , manifest */) {
	const env = parsed['environment'];
	if (!parsed.execute) {
		console.error('[publish-portfolio] unpublish requires --execute');
		process.exit(2);
	}
	if (env === 'prod') {
		assertProductionIdentity();
	}
	const ids = [...ALLOWED_CANDIDATE_IDS];
	const sql = buildUnpublishSql();
	console.error(`[publish-portfolio] unpublish: ${ids.length} candidates → draft (rollback)`);

	const tmpDir = process.env.TMPDIR || '/tmp';
	const tmpFile = resolve(
		tmpDir,
		`publish-portfolio-unpublish-${env}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.sql`,
	);
	writeFileSync(tmpFile, sql, { mode: 0o600 });

	const result = runD1(env, tmpFile);
	try {
		unlinkSync(tmpFile);
	} catch {
		/* ignore */
	}

	if (result.status !== 0) {
		console.error('[publish-portfolio] unpublish failed');
		console.error(result.stderr);
		process.exit(result.status);
	}
	clearVerifyState(env);
	console.error(`[publish-portfolio] unpublish OK; ${ids.length} candidates visibility=draft`);
}

// ---------------------------------------------------------------------------
// CLI dispatch.
// ---------------------------------------------------------------------------
async function main() {
	const parsed = parseArgs(process.argv.slice(2));

	if (!parsed.operation) {
		console.error(
			'Usage: node script/publishPortfolioProduction.mjs --operation=prepare|verify|publish|unpublish --env=local|prod [--execute] [--expect-visibility=draft|public]',
		);
		process.exit(2);
	}
	if (!parsed['environment']) {
		console.error('--env=local|prod is required');
		process.exit(2);
	}
	if (!['local', 'prod'].includes(parsed['environment'])) {
		console.error(`--env must be local|prod, got ${parsed['environment']}`);
		process.exit(2);
	}
	if (!['prepare', 'verify', 'publish', 'unpublish'].includes(parsed.operation)) {
		console.error(`--operation must be prepare|verify|publish|unpublish, got ${parsed.operation}`);
		process.exit(2);
	}
	if (!['draft', 'public'].includes(parsed.expectVisibility)) {
		console.error(`--expect-visibility must be draft|public, got ${parsed.expectVisibility}`);
		process.exit(2);
	}
	if (parsed['environment'] === 'prod' && parsed.execute) {
		console.error(
			'[publish-portfolio] WARNING: --execute --env=prod is gated by [[release-merge-human-gate]].',
		);
		console.error(
			'  Agent MUST NOT pass --execute --env=prod without explicit operator authorization in the current interaction.',
		);
		console.error('  See [[issue-99-driver-incident]] for prior incident details.');
	}

	const manifestPath = parsed.manifestPath ?? DEFAULT_MANIFEST_PATH;
	let manifest;
	try {
		manifest = loadManifest(manifestPath);
	} catch (err) {
		console.error(`[publish-portfolio] ${err.message}`);
		process.exit(2);
	}

	switch (parsed.operation) {
		case 'prepare':
			await operationPrepare(parsed, manifest);
			break;
		case 'verify':
			await operationVerify(parsed, manifest);
			break;
		case 'publish':
			operationPublish(parsed, manifest);
			break;
		case 'unpublish':
			operationUnpublish(parsed, manifest);
			break;
		default:
			console.error(`unknown operation: ${parsed.operation}`);
			process.exit(2);
	}
}

// ---------------------------------------------------------------------------
// ESM main-module guard. Only invoke main() when the file is executed
// directly (not when imported for testing).
// ---------------------------------------------------------------------------
if (import.meta.url === `file://${process.argv[1]}`) {
	main().catch((err) => {
		console.error('[publish-portfolio] unhandled error:', err.stack || err.message);
		process.exit(1);
	});
}

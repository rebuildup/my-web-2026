#!/usr/bin/env node
/**
 * Conditional D1 repair — my-web-2026 portfolio storage contract (Issue #1008).
 *
 * WHY THIS EXISTS
 * ---------------
 * Issue #1008's production audit concluded the reported gaps are NOTION
 * AUTHORING gaps, not D1 storage corruption: empty `role` is a legal
 * state (Issue #813), empty media/links are content absences the CMS
 * merge already covers or cannot invent (ADR-0018 §2.11, ADR-0019), and
 * `scripts/verify/portfolio.mjs` splits the STORAGE contract from the
 * PUBLIC contract for exactly that reason. **No production repair is
 * currently indicated.**
 *
 * This script is the contingency: IF a future `scripts/verify/portfolio.mjs
 * --target=production` run reports STORAGE-contract violations that
 * have a deterministic, non-invented fix, this tool generates — and,
 * only under explicit flags, applies — the minimal UPDATE statements.
 * It never DELETEs, never INSERTs, and never writes a value the
 * contract does not already define.
 *
 * What it repairs (the ONLY violation kinds with a safe fix):
 *
 *   1. `facet-derived-role` — a public+published row stores a
 *      facet-kind label (`kind-labels.ts`, e.g. "Development") in
 *      `role`. Issue #813: that is not a recorded role. Fix:
 *      `role = ''` — the column's documented "no role recorded"
 *      encoding (`schema.ts`; `rowToProject` maps '' → null).
 *
 *   2. `facets-not-json` / `facets-unknown-values` — `facets` is not a
 *      JSON array, or holds values outside the closed enum. Fix:
 *      rewrite to the valid subset (order preserved, de-duplicated);
 *      `'[]'` when nothing valid remains. Never invents a facet.
 *
 *   3. `duplicate-cover-media` — more than one `is_cover = 1` row per
 *      project (the partial UNIQUE index should prevent this; a row
 *      set that predates it or bypassed it can still carry it). Fix:
 *      keep the cover with the lowest `display_order` (ties: lowest
 *      `id`) and set `is_cover = 0` on the rest.
 *
 *   4. `cover-curation` (Issue #1610): the committed Notion snapshot is
 *      the owner-reviewed curation (ADR-0018: Notion is the authoring
 *      store; consistency is kept by one-shot operator operations and
 *      the reviewed committed snapshot — never automatically). The
 *      read-time CMS merge deliberately keeps "the cover D1 curated"
 *      (`src/portfolio/data/cms-merge.ts`), so a snapshot curation flip
 *      only reaches the page when the D1 rows follow. This repair
 *      applies the snapshot's per-slug cover decision — `is_cover`
 *      and `display_order` on the matching `r2_key` rows, and
 *      `is_cover = 0` on D1 covers the reviewed snapshot no longer
 *      curates — as UPDATE-only statements, with snapshot + rollback.
 *      It never INSERTs a missing media row (reported as
 *      `cover-row-missing` instead) and never touches rows of a slug
 *      the snapshot does not carry.
 *
 *      Issue #1610 RE-AUDIT (comment 7978592552) — the curation is
 *      EXPLICIT and FAIL-CLOSED, not a scan over every snapshot record:
 *
 *      - every snapshot record is enumerated in a target manifest
 *        (`coverCuration.targets` in the JSON report; a dedicated
 *        section in the markdown report) with slug / status / reason /
 *        CURRENT D1 cover / EXPECTED snapshot cover / pinned rows;
 *      - a target whose candidates are missing (`cover-row-missing`),
 *        ambiguous (`snapshot-multi-cover`), duplicated in D1
 *        (`duplicate-r2-key`), undecided (`no-curated-cover`) or
 *        drifted from the pinned reviewed manifest (`current-drift`)
 *        emits ZERO statements — the old cover is kept, never demoted
 *        behind an explicit diff;
 *      - `verifyCoverCurationPlan` mechanically resolves every
 *        statement's `WHERE id` against the apply targets' pinned rows
 *        before ANY artifact is written;
 *      - `--apply --execute` REQUIRES `--manifest=<dry-run
 *        target-manifest-*.json>`: apply can only write what a
 *        reviewed dry-run pinned, and every target that drifted since
 *        the review is refused (zero changes) and reported;
 *      - the repair tool depends only on `scripts/d1/driver.mjs` — the
 *        regular ingest paths
 *        (`scripts/publish/portfolio-production.mjs`,
 *        `scripts/seed/portfolio.mjs`, `scripts/sync/portfolio-notion.mjs`)
 *        create rows and stay the ONLY way to fill `cover-row-missing`
 *        gaps; neither side imports the other
 *        (`portfolio-d1.boundaries.test.mjs` pins this).
 *
 *      Issue #1610 SECOND audit (comment 7988653860) — NO-GO on
 *      968208c9b; the four findings are addressed structurally:
 *
 *      1. MODE SEPARATION. The general repairs (`facet-derived-role`,
 *         `facets-*`, `duplicate-cover-media`) and the target-limited
 *         cover-curation apply are two DISJOINT modes. The default CLI
 *         mode is `targeted` (cover curation only); `--general` opts
 *         into the general repairs (and excludes cover curation). A
 *         targeted plan that contains ANY non-`cover-curation` repair
 *         fails closed (`assertTargetedPlan`) before any artifact is
 *         written or any statement executed.
 *      2. MANIFEST SCHEMA v2 IS MANDATORY. A manifest without
 *         `env` (environment), the source-snapshot digest, an explicit
 *         per-target `expectedStatements` / `expectedChanges` (slug +
 *         row + column + old value + new value) and a `planDigest` over
 *         the exact statement set is refused; a missing, unknown or
 *         changed field is refused (`validateTargetManifest`). A pin
 *         recorded `no-change` / `in-sync` can never be turned into an
 *         apply, and a snapshot whose digest changed after the dry-run
 *         invalidates every pin.
 *      3. PER-SLUG ROW-SET VERIFICATION + GUARDED EXECUTION.
 *         `verifyCoverCurationPlan` resolves every statement's row
 *         against THAT slug's apply target (not a global id pool) and
 *         enforces the allowed table / column set. Execution rewrites
 *         each UPDATE with an old-value guard and requires the expected
 *         ownership, membership and changes() in the same batch. A stale
 *         predicate aborts the transaction. Response counts are checked
 *         separately, including the assertion statements.
 *      4. INDEPENDENT POST-CHECK. The apply verdict is
 *         `verifyApplyOutcome`: a fresh read of all three portfolio tables compared
 *         against the pre-write snapshot — the diff must be EXACTLY the
 *         planned changes (new value in place on every target row,
 *         every non-target row and column bit-identical, the expected
 *         cover readable per target slug). The old "re-run detection
 *         with the same pins" post-check (which mis-read a drifted pin
 *         as clean) is gone.
 *
 * What it does NOT repair — reported under `manualFindings`, no SQL:
 *   * empty title / summary / period_start = 0 (identity the merge
 *     cannot supply — needs an owner decision, not a guess);
 *   * invalid link URLs / unknown link kinds;
 *   * empty media `alt` / malformed `r2_key`;
 *   * slug grammar / non-deterministic legacy ids (the id is a PK
 *     referenced by child rows — renaming is a migration, not a repair);
 *   * empty role, empty media, empty links — LEGAL states (#813,
 *     ADR-0019), never violations.
 *
 * Usage:
 *   node scripts/repair/portfolio-d1.mjs [--target=local|production]
 *   node scripts/repair/portfolio-d1.mjs --general [--target=…]
 *   node scripts/repair/portfolio-d1.mjs --apply --execute --manifest=<target-manifest.json> [--target=…]
 *   node scripts/repair/portfolio-d1.mjs --general --apply --execute [--target=…]
 *   node scripts/repair/portfolio-d1.mjs --rollback=<snapshot.json> [--execute]
 *
 * Modes (DISJOINT — Issue #1610 second audit):
 *   targeted (default)
 *                      Cover-curation only. Dry-run is read-only and
 *                      writes the diff report plus the pinned
 *                      `target-manifest-<stamp>.json` (schema v2) under
 *                      `--out-dir` (default `.tmp/portfolio-d1-repair/`).
 *                      `--apply --execute --manifest=<file>` re-validates
 *                      every pin and executes the guarded batch. General
 *                      repairs are NEVER planned here — they are reported
 *                      as `outOfScopeFindings` (no SQL) and their presence
 *                      in a targeted apply plan fails closed.
 *   --general          The general repairs ONLY (`facet-derived-role`,
 *                      `facets-*`, `duplicate-cover-media`); cover
 *                      curation is not planned. `--apply --execute`
 *                      runs the same guarded pipeline (old-value
 *                      guards, per-statement count check, independent
 *                      post-check) without a manifest.
 *   --rollback=<file>  Checks the verified apply receipt and current pins.
 *                      Restores only the applied cells. Dry-run by default;
 *                      --execute performs the write.
 *
 * In every mode, --apply keeps compensation data and submits one
 * checked batch through
 * `scripts/d1/driver.mjs` (the same production write gate every other
 * mutation uses).
 *
 * Credentials: a production read needs `CLOUDFLARE_D1_API_TOKEN`
 * (D1-scoped; `scripts/d1/driver.mjs` enforces it and never falls back to the Worker
 * deploy token). Local needs none. Missing credentials fail closed with
 * the driver's own error — this script adds no credential path of its
 * own.
 *
 * Exit codes: 0 = clean (or applied successfully), 1 = violations
 * remain / apply refused, 2 = bad usage or unreadable input.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { databaseIdentity, executeBatchWithStats, queryRows } from '../d1/driver.mjs';
import { parseArg } from '../lib/cli.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../');

// The SAME vocabulary the Worker ships. `kind-labels.ts` is a
// type-only-import leaf (`import type` from schema), so Node's type
// stripping loads it without the schema module's runtime graph — the
// same reason `scripts/verify/portfolio.mjs` imports it directly.
const { isFacetDerivedRole } = await import('../../src/portfolio/data/kind-labels.ts');

// Closed enums, mirrored from `src/portfolio/data/schema.ts`. The verify
// script keeps its own copies for the same reason (the schema module
// pulls in Zod); if either enum changes, BOTH verifiers go red — which
// is the intended drift signal.
const PORTFOLIO_FACETS = new Set(['develop', 'video', 'design', 'other']);
const PORTFOLIO_LINK_KINDS = new Set([
	'repo',
	'demo',
	'release',
	'article',
	'shop',
	'video',
	'other',
]);
const SLUG_REGEX = /^[a-z0-9][a-z0-9-]{0,127}$/;
const R2_KEY_REGEX = /^[a-z0-9][a-z0-9._/-]{0,255}$/i;

// ---------------------------------------------------------------------------
// Pure core — everything below the CLI boundary is unit-testable with
// fixture rows; no D1, no credentials, no filesystem.
// ---------------------------------------------------------------------------

/** SQL literal for a batch statement (params are inlined; values are script-generated). */
export function sqlLiteral(value) {
	if (value === null || value === undefined) return 'NULL';
	if (typeof value === 'number') {
		if (!Number.isFinite(value)) throw new Error(`refusing non-finite number literal: ${value}`);
		return String(value);
	}
	return `'${String(value).replaceAll("'", "''")}'`;
}

/** Short content hash for the diff report — proves WHAT changed without pasting payloads. */
export function valueDigest(value) {
	return createHash('sha256')
		.update(String(value ?? ''))
		.digest('hex')
		.slice(0, 12);
}

/** Truncate a stored value for human-readable diff output. */
export function summariseValue(value, max = 80) {
	const text = String(value ?? '');
	return text.length <= max ? text : `${text.slice(0, max)}…`;
}

function isPublicPublished(project) {
	return project.status === 'published' && project.visibility === 'public';
}

/**
 * Detection modes (Issue #1610 second audit — the modes are DISJOINT).
 *
 * The default CLI mode is `targeted`; `--general` opts into the general
 * repairs. `'all'` exists ONLY as the library-level default so the
 * pre-hardening unit fixtures keep their exact behaviour — the CLI
 * never selects it, and the apply path refuses any plan that mixes the
 * two families (`assertTargetedPlan`).
 */
export const DETECTION_MODES = Object.freeze({
	/** General repairs only (`facet-derived-role`, `facets-*`, `duplicate-cover-media`). */
	GENERAL: 'general',
	/** Cover-curation only; general findings are reported without SQL. */
	TARGETED: 'targeted',
	/** Library default: both families (never selected by the CLI). */
	ALL: 'all',
});

/** Repair kinds that belong to the GENERAL repair family. */
export const GENERAL_REPAIR_KINDS = Object.freeze([
	'facet-derived-role',
	'facets-not-json',
	'facets-unknown-values',
	'duplicate-cover-media',
]);

/**
 * Detect every repairable storage-contract violation plus the
 * non-repairable ones (reported, never fixed).
 *
 * @param {object} input
 * @param {Array<object>} input.projects  `portfolio_project` rows (snake_case)
 * @param {Array<object>} input.links     `portfolio_link` rows
 * @param {Array<object>} input.media     `portfolio_media` rows
 * @param {object} [input.pinnedManifest] reviewed target manifest (Issue
 *   #1610 re-audit). When present, every cover-curation target whose
 *   live D1 state no longer matches the pinned current values is
 *   demoted to `no-change:current-drift` and emits ZERO statements —
 *   the apply step can only write what a reviewed dry-run pinned.
 * @param {string} [input.mode] `general` | `targeted` | `all`
 *   (default `all`, library-only; the CLI always passes an explicit
 *   disjoint mode — see `DETECTION_MODES`).
 * @returns {{
 *   repairs: Array<object>,
 *   manualFindings: Array<object>,
 *   targets: Array<object>,
 *   outOfScopeFindings: Array<object>,
 * }}
 *
 * Repair entries carry `statements` — UPDATE-only SQL, one per changed
 * column/row — and `changes`, the structured `{ table, id, column,
 * from, to }` form of the same diff (the source for the guarded
 * UPDATEs and for the manifest's `expectedChanges`). `current`/
 * `proposed` are report summaries, not the full payload. `targets` is
 * the explicit cover-curation target manifest (one entry per snapshot
 * record), the auditable answer to "WHAT will this plan touch, and
 * what does it deliberately NOT touch".
 *
 * In `targeted` mode the general repair kinds are NOT planned: they are
 * surfaced as `outOfScopeFindings` (descriptions only, zero SQL) so the
 * visibility is not lost while the plan stays exclusively
 * cover-curation.
 */
export function detectPortfolioViolations({
	projects,
	links,
	media,
	snapshot,
	pinnedManifest,
	mode = DETECTION_MODES.ALL,
}) {
	if (!Object.values(DETECTION_MODES).includes(mode)) {
		throw new Error(`unknown detection mode: ${JSON.stringify(mode)}`);
	}
	const generalEnabled = mode !== DETECTION_MODES.TARGETED;
	const curationEnabled = mode !== DETECTION_MODES.GENERAL;
	const repairs = [];
	const outOfScopeFindings = [];
	const pushRepair = (repair) => {
		if (generalEnabled) repairs.push(repair);
		else
			outOfScopeFindings.push({
				kind: repair.kind,
				table: repair.table,
				rowId: repair.rowId,
				slug: repair.slug,
				detail: `${repair.rationale} (out of scope for the targeted mode — run --general to plan this repair)`,
			});
	};
	const manualFindings = [];
	const targets = [];

	const mediaByProject = new Map();
	for (const row of media) {
		const list = mediaByProject.get(row.project_id) ?? [];
		list.push(row);
		mediaByProject.set(row.project_id, list);
	}
	const projectById = new Map(projects.map((p) => [p.id, p]));

	for (const project of projects) {
		const publicRow = isPublicPublished(project);
		const slug = project.slug ?? project.id;

		// --- Repairable: facet-derived role (public surface only) -------
		if (publicRow && project.role && isFacetDerivedRole(project.role)) {
			pushRepair({
				kind: 'facet-derived-role',
				table: 'portfolio_project',
				rowId: project.id,
				slug,
				current: { role: project.role, digest: valueDigest(project.role) },
				proposed: { role: '' },
				changes: [
					{
						table: 'portfolio_project',
						id: project.id,
						column: 'role',
						from: project.role,
						to: '',
					},
				],
				rationale:
					'Issue #813: a facet-kind label is not a recorded role; "" is the documented "no role recorded" encoding.',
				statements: [`UPDATE portfolio_project SET role = '' WHERE id = ${sqlLiteral(project.id)}`],
			});
		}

		// --- Repairable: facets column ----------------------------------
		// Verify's scope is EVERY portfolio_project row (draft included):
		// a malformed facets value is malformed regardless of visibility.
		const facetsRepair = planFacetsRepair(project);
		if (facetsRepair) pushRepair(facetsRepair);

		// --- Manual: identity fields the merge cannot supply ------------
		if (publicRow) {
			if (!project.title || String(project.title).trim() === '') {
				manualFindings.push({
					kind: 'empty-title',
					table: 'portfolio_project',
					rowId: project.id,
					slug,
					detail: 'public+published row has an empty title; the CMS merge cannot invent one',
				});
			}
			if (!project.summary || String(project.summary).trim() === '') {
				manualFindings.push({
					kind: 'empty-summary',
					table: 'portfolio_project',
					rowId: project.id,
					slug,
					detail: 'public+published row has an empty summary; the CMS merge cannot invent one',
				});
			}
			if (!project.period_start || project.period_start === 0) {
				manualFindings.push({
					kind: 'zero-period-start',
					table: 'portfolio_project',
					rowId: project.id,
					slug,
					detail: 'public+published row has period_start = 0 (no known date)',
				});
			}
		}

		// --- Manual: slug / legacy id shape ------------------------------
		if (project.slug && !SLUG_REGEX.test(project.slug)) {
			manualFindings.push({
				kind: 'invalid-slug',
				table: 'portfolio_project',
				rowId: project.id,
				slug,
				detail: `slug "${summariseValue(project.slug)}" violates the slug grammar`,
			});
		}
		if (typeof project.id === 'string' && project.id.startsWith('legacy_')) {
			const expected = `legacy_${String(project.slug ?? '').replace(/[^a-z0-9-]/g, '_')}`;
			if (project.id !== expected) {
				manualFindings.push({
					kind: 'non-deterministic-legacy-id',
					table: 'portfolio_project',
					rowId: project.id,
					slug,
					detail: `legacy id "${project.id}" does not match deterministic "${expected}"; the id is a PK referenced by child rows — a migration, not a repair`,
				});
			}
		}
	}

	// --- Repairable: more than one cover per project -------------------
	for (const [projectId, rows] of mediaByProject) {
		const covers = rows.filter((row) => row.is_cover === 1 || row.is_cover === true);
		if (covers.length <= 1) continue;
		// Keeper: lowest display_order, ties broken by lowest id — the same
		// deterministic order `ORDER BY display_order, id` would surface.
		const sorted = [...covers].sort(
			(a, b) =>
				Number(a.display_order ?? 0) - Number(b.display_order ?? 0) ||
				String(a.id).localeCompare(String(b.id)),
		);
		const keeper = sorted[0];
		const project = projectById.get(projectId);
		for (const demoted of sorted.slice(1)) {
			pushRepair({
				kind: 'duplicate-cover-media',
				table: 'portfolio_media',
				rowId: demoted.id,
				slug: project?.slug ?? projectId,
				current: { is_cover: 1, display_order: demoted.display_order ?? 0 },
				proposed: { is_cover: 0 },
				changes: [{ table: 'portfolio_media', id: demoted.id, column: 'is_cover', from: 1, to: 0 }],
				rationale: `project already has a cover (kept media id ${keeper.id}); at most one is_cover = 1 per project`,
				statements: [
					`UPDATE portfolio_media SET is_cover = 0 WHERE id = ${sqlLiteral(demoted.id)}`,
				],
			});
		}
	}

	// --- Manual: links ---------------------------------------------------
	for (const link of links) {
		try {
			const url = new URL(link.url);
			if (url.protocol !== 'http:' && url.protocol !== 'https:') {
				manualFindings.push({
					kind: 'non-http-link-url',
					table: 'portfolio_link',
					rowId: link.id,
					projectId: link.project_id,
					slug: projectById.get(link.project_id)?.slug,
					detail: `url uses ${url.protocol}, not http(s)`,
				});
			}
		} catch {
			manualFindings.push({
				kind: 'unparseable-link-url',
				table: 'portfolio_link',
				rowId: link.id,
				projectId: link.project_id,
				slug: projectById.get(link.project_id)?.slug,
				detail: `url is unparseable: ${summariseValue(link.url)}`,
			});
		}
		if (!PORTFOLIO_LINK_KINDS.has(link.kind)) {
			manualFindings.push({
				kind: 'unknown-link-kind',
				table: 'portfolio_link',
				rowId: link.id,
				projectId: link.project_id,
				slug: projectById.get(link.project_id)?.slug,
				detail: `kind "${link.kind}" is not in the closed enum`,
			});
		}
	}

	// --- Manual: media alt / r2_key on public+published projects ---------
	for (const row of media) {
		const project = projectById.get(row.project_id);
		if (!project || !isPublicPublished(project)) continue;
		if (!row.alt || String(row.alt).trim() === '') {
			manualFindings.push({
				kind: 'empty-media-alt',
				table: 'portfolio_media',
				rowId: row.id,
				projectId: row.project_id,
				slug: project.slug,
				detail: 'public+published media row has an empty alt',
			});
		}
		if (!row.r2_key || !R2_KEY_REGEX.test(row.r2_key)) {
			manualFindings.push({
				kind: 'invalid-media-r2-key',
				table: 'portfolio_media',
				rowId: row.id,
				projectId: row.project_id,
				slug: project.slug,
				detail: `r2_key "${summariseValue(row.r2_key)}" violates the <bucket>/<key> grammar`,
			});
		}
	}

	// --- Repairable: cover curation from the reviewed snapshot (Issue #1610)
	// The snapshot is optional so the existing unit tests (which call this
	// function without one) keep their exact behaviour. In `general` mode
	// the curation is not planned at all — the modes are disjoint.
	if (snapshot && curationEnabled) {
		const curation = planCoverCurationRepairs({ projects, media, snapshot, pinnedManifest });
		repairs.push(...curation.repairs);
		manualFindings.push(...curation.manualFindings);
		targets.push(...curation.targets);
	}

	return { repairs, manualFindings, targets, outOfScopeFindings };
}

/** Target status of one cover-curation manifest entry (Issue #1610 re-audit). */
export const CURATION_TARGET_STATUS = Object.freeze({
	/** D1 differs from the reviewed snapshot and every candidate resolved — the diff is planned. */
	APPLY: 'apply',
	/** D1 already matches the reviewed snapshot — nothing to write. */
	IN_SYNC: 'in-sync',
	/** The tool refuses to plan ANY change for this slug (fail-closed). */
	NO_CHANGE: 'no-change',
});

/**
 * Closed vocabulary of fail-closed no-change reasons. A target classified
 * with ANY of these emits zero statements — this is the mechanical answer
 * to the re-audit finding that missing / multi / duplicate / drifted
 * candidates used to keep planning changes.
 */
export const CURATION_NO_CHANGE_REASONS = Object.freeze([
	/** Snapshot record without a public+published D1 project (served via the CMS path). */
	'cms-only',
	/** Snapshot record curates no media at all. */
	'no-curated-media',
	/** Snapshot media exist but flag no cover — demoting the D1 cover needs an explicit decision this snapshot does not carry. */
	'no-curated-cover',
	/** Snapshot flags more than one cover — the curation is ambiguous. */
	'snapshot-multi-cover',
	/** The curated cover key has no D1 row — this tool never INSERTs. */
	'cover-row-missing',
	/** D1 carries duplicate rows of a key the plan would have to write — the write target is ambiguous. */
	'duplicate-r2-key',
	/** Live D1 no longer matches the pinned reviewed manifest — refuse and re-dry-run. */
	'current-drift',
]);

/**
 * One line per snapshot record: what the plan would touch, what it
 * deliberately refuses to touch, and the pinned current state an apply
 * run must still observe. Pure over fixture rows.
 *
 * Fail-closed contract (Issue #1610 re-audit, supersedes the previous
 * "scan everything, keep going past manual findings" behaviour):
 *
 *   * a target whose candidates are ambiguous (multi-cover), missing
 *     (cover-row-missing), duplicated (duplicate-r2-key), unpinned or
 *     drifted (current-drift) emits ZERO statements;
 *   * demoting a D1 cover the snapshot no longer curates needs an
 *     explicit decision — a snapshot without an isCover flag never
 *     clears an existing cover;
 *   * only `apply` targets contribute repairs, and every statement's
 *     WHERE id is one of the target's pinned row ids (verified by
 *     `verifyCoverCurationPlan` before any artifact is written).
 */
export function planCoverCurationRepairs({ projects, media, snapshot, pinnedManifest }) {
	const repairs = [];
	const manualFindings = [];
	const targets = [];
	if (!snapshot) {
		return { repairs, manualFindings, targets };
	}
	const projectBySlug = new Map(
		projects.filter((p) => isPublicPublished(p)).map((p) => [p.slug, p]),
	);
	const mediaByProject = new Map();
	for (const row of media) {
		const list = mediaByProject.get(row.project_id);
		if (list) list.push(row);
		else mediaByProject.set(row.project_id, [row]);
	}
	const pins =
		pinnedManifest?.targets instanceof Map
			? pinnedManifest.targets
			: pinnedManifest?.targets
				? new Map(Object.entries(pinnedManifest.targets))
				: null;

	const pushTarget = (target) => {
		targets.push({
			kind: 'cover-curation-target',
			statements: [],
			changes: [],
			drift: [],
			...target,
		});
	};

	for (const record of snapshot.records ?? []) {
		const slug = record.slug;
		if (!slug) continue;
		const project = projectBySlug.get(slug);
		if (!project) {
			// Snapshot-only record: served via the CMS path, no shadow to fix.
			pushTarget({
				slug,
				projectId: null,
				status: CURATION_TARGET_STATUS.NO_CHANGE,
				reason: 'cms-only',
				currentCover: null,
				expectedCover: null,
				pinnedRows: [],
			});
			continue; // snapshot-only record: served via the CMS path, no shadow to fix
		}
		const rows = mediaByProject.get(project.id) ?? [];
		const snapshotMedia = Array.isArray(record.media) ? record.media : [];
		const currentCover = rows.find((r) => r.is_cover === 1)?.r2_key ?? null;
		const pinnedRows = [...rows]
			.sort((a, b) => String(a.id).localeCompare(String(b.id)))
			.map((r) => ({
				id: r.id,
				r2_key: r.r2_key,
				is_cover: r.is_cover,
				display_order: r.display_order,
			}));
		if (snapshotMedia.length === 0) {
			pushTarget({
				slug,
				projectId: project.id,
				status: CURATION_TARGET_STATUS.NO_CHANGE,
				reason: 'no-curated-media',
				currentCover,
				expectedCover: null,
				pinnedRows,
			});
			continue; // record curates no media; storage stays as-is
		}

		const expectedCover = snapshotMedia.filter((m) => m.isCover);
		const expectedCoverKey = expectedCover[0]?.r2Key ?? null;
		if (expectedCover.length > 1) {
			manualFindings.push({
				kind: 'snapshot-multi-cover',
				table: 'portfolio_media',
				rowId: null,
				projectId: project.id,
				slug,
				detail: `snapshot flags ${expectedCover.length} covers; curation is ambiguous — zero changes for this slug`,
			});
			pushTarget({
				slug,
				projectId: project.id,
				status: CURATION_TARGET_STATUS.NO_CHANGE,
				reason: 'snapshot-multi-cover',
				currentCover,
				expectedCover: null,
				pinnedRows,
			});
			continue;
		}
		if (expectedCoverKey === null) {
			// The snapshot curates media but no cover. Demoting the D1 cover
			// would be a change with no explicit decision behind it — the
			// re-audit forbids exactly that. The old cover stays.
			pushTarget({
				slug,
				projectId: project.id,
				status: CURATION_TARGET_STATUS.NO_CHANGE,
				reason: 'no-curated-cover',
				currentCover,
				expectedCover: null,
				pinnedRows,
			});
			continue;
		}

		// Duplicate D1 rows of any key the plan would have to write to
		// (the curated keys, which include the cover key) make the write
		// target ambiguous. The previous behaviour — pick the lowest id —
		// is exactly what the re-audit rejected; duplicates are now a
		// no-change category to be resolved by the regular ingest path.
		const keyCounts = new Map();
		for (const row of rows) {
			keyCounts.set(row.r2_key, (keyCounts.get(row.r2_key) ?? 0) + 1);
		}
		const curatedKeys = new Set(snapshotMedia.map((m) => m.r2Key));
		const duplicatedCuratedKeys = [...curatedKeys].filter((key) => (keyCounts.get(key) ?? 0) > 1);
		if (duplicatedCuratedKeys.length > 0) {
			manualFindings.push({
				kind: 'duplicate-r2-key',
				table: 'portfolio_media',
				rowId: null,
				projectId: project.id,
				slug,
				detail: `${duplicatedCuratedKeys.length} curated key(s) carry duplicate D1 rows (${duplicatedCuratedKeys
					.map((k) => summariseValue(k))
					.join(', ')}); resolve via the regular ingest path — zero changes for this slug`,
			});
			pushTarget({
				slug,
				projectId: project.id,
				status: CURATION_TARGET_STATUS.NO_CHANGE,
				reason: 'duplicate-r2-key',
				currentCover,
				expectedCover: expectedCoverKey,
				pinnedRows,
			});
			continue;
		}

		const keyRows = rows.filter((row) => row.r2_key === expectedCoverKey);
		if (keyRows.length === 0) {
			manualFindings.push({
				kind: 'cover-row-missing',
				table: 'portfolio_media',
				rowId: null,
				projectId: project.id,
				slug,
				detail: `snapshot cover r2_key ${summariseValue(expectedCoverKey)} has no D1 row; this tool never INSERTs — ingest the row first, zero changes for this slug`,
			});
			pushTarget({
				slug,
				projectId: project.id,
				status: CURATION_TARGET_STATUS.NO_CHANGE,
				reason: 'cover-row-missing',
				currentCover,
				expectedCover: expectedCoverKey,
				pinnedRows,
			});
			continue;
		}

		// Pinned-manifest drift: apply must only ever write what a
		// reviewed dry-run pinned and the live database still matches.
		const drift = pins ? manifestDrift({ slug, pin: pins.get(slug), rows, currentCover }) : [];
		if (pins && drift.length > 0) {
			pushTarget({
				slug,
				projectId: project.id,
				status: CURATION_TARGET_STATUS.NO_CHANGE,
				reason: 'current-drift',
				currentCover,
				expectedCover: expectedCoverKey,
				pinnedRows,
				drift,
			});
			continue;
		}

		const statements = [];
		const changes = [];
		// The curation speaks in r2_keys over rows that passed the
		// duplicate gate above. Statement order inside one repair entry
		// is significant: every demotion precedes every promotion so the
		// partial UNIQUE index never sees two covers at once.
		//
		// Pass 1 — demote every current cover whose key is not the
		// curated cover key. This demotion is part of the EXPLICIT
		// per-slug diff (current cover → expected cover) carried by this
		// target; with no curated cover the target never reaches this
		// point.
		for (const row of rows) {
			if (row.is_cover === 1 && row.r2_key !== expectedCoverKey) {
				statements.push(`UPDATE portfolio_media SET is_cover = 0 WHERE id = ${sqlLiteral(row.id)}`);
				changes.push({
					table: 'portfolio_media',
					id: row.id,
					r2_key: row.r2_key,
					column: 'is_cover',
					from: 1,
					to: 0,
				});
			}
		}
		// Pass 2 — align display_order with the reviewed curation, for
		// every row holding a curated key.
		const expectedByKey = new Map(snapshotMedia.map((m) => [m.r2Key, m]));
		for (const row of rows) {
			const curated = expectedByKey.get(row.r2_key);
			if (!curated || !Number.isInteger(curated.displayOrder)) continue;
			if (row.display_order !== curated.displayOrder) {
				statements.push(
					`UPDATE portfolio_media SET display_order = ${curated.displayOrder} WHERE id = ${sqlLiteral(row.id)}`,
				);
				changes.push({
					table: 'portfolio_media',
					id: row.id,
					r2_key: row.r2_key,
					column: 'display_order',
					from: row.display_order,
					to: curated.displayOrder,
				});
			}
		}
		// Pass 3 — promote the single row of the cover key. A row that
		// already holds the flag wins (no-op); otherwise the lowest id —
		// deterministic, and unambiguous because the duplicate gate above
		// already refused multi-row keys.
		const winner = [...keyRows].sort((a, b) => String(a.id).localeCompare(String(b.id)))[0];
		if (!keyRows.some((row) => row.is_cover === 1)) {
			statements.push(
				`UPDATE portfolio_media SET is_cover = 1 WHERE id = ${sqlLiteral(winner.id)}`,
			);
			changes.push({
				table: 'portfolio_media',
				id: winner.id,
				r2_key: winner.r2_key,
				column: 'is_cover',
				from: 0,
				to: 1,
			});
		}

		// Pin-status compliance (Issue #1610 second audit, finding 2): a
		// pin the reviewed dry-run recorded as `no-change` or `in-sync`
		// can NEVER be turned into an apply — not when the missing row
		// appeared since, not when the recorded reason no longer holds.
		// And a pin's expected cover is part of the reviewed decision:
		// if the live snapshot's expectation differs from the pinned
		// one, the same pin must not be writable. Both fail closed here,
		// BEFORE any statement survives into the plan.
		if (statements.length > 0 && pins) {
			const pin = pins.get(slug);
			const pinProblems = [];
			if (!pin) {
				pinProblems.push(`slug ${slug} is not pinned by the reviewed manifest`);
			} else {
				if (pin.status !== CURATION_TARGET_STATUS.APPLY) {
					pinProblems.push(
						`pin status is ${JSON.stringify(pin.status ?? null)}, not "apply" — a reviewed non-apply pin cannot be turned into an apply`,
					);
				}
				if ((pin.expectedCover ?? null) !== (expectedCoverKey ?? null)) {
					pinProblems.push(
						`expected cover drifted: pinned ${summariseValue(pin.expectedCover)} vs snapshot ${summariseValue(expectedCoverKey)}`,
					);
				}
			}
			if (pinProblems.length > 0) {
				pushTarget({
					slug,
					projectId: project.id,
					status: CURATION_TARGET_STATUS.NO_CHANGE,
					reason: 'current-drift',
					currentCover,
					expectedCover: expectedCoverKey,
					pinnedRows,
					drift: pinProblems,
				});
				continue;
			}
		}

		if (statements.length === 0) {
			pushTarget({
				slug,
				projectId: project.id,
				status: CURATION_TARGET_STATUS.IN_SYNC,
				reason: null,
				currentCover,
				expectedCover: expectedCoverKey,
				pinnedRows,
			});
			continue;
		}
		pushTarget({
			slug,
			projectId: project.id,
			status: CURATION_TARGET_STATUS.APPLY,
			reason: null,
			currentCover,
			expectedCover: expectedCoverKey,
			pinnedRows,
			statements,
			changes,
		});
		repairs.push({
			kind: 'cover-curation',
			table: 'portfolio_media',
			rowId: project.id,
			slug,
			current: { cover: currentCover },
			proposed: { cover: expectedCoverKey, changes },
			// Structured form of the same diff (top-level, like every
			// other repair kind) — the source for the guarded batch and
			// the manifest's expectedChanges.
			changes,
			rationale:
				'Issue #1610: the committed snapshot is the reviewed curation (ADR-0018); the read-time merge deliberately keeps the D1 cover, so curation reaches the page only through the D1 rows.',
			statements,
		});
	}
	return { repairs, manualFindings, targets };
}

/**
 * Compare one target's live D1 rows against its pinned manifest entry.
 * Returns a list of human-readable drift descriptions; empty when the
 * pin is absent-matching (unpinned target under a manifest = drift, so
 * a plan can never grow a target a reviewed dry-run did not contain).
 */
export function manifestDrift({ slug, pin, rows, currentCover }) {
	const drift = [];
	if (!pin) {
		return [`slug ${slug} is not pinned by the reviewed manifest`];
	}
	if ((pin.currentCover ?? null) !== (currentCover ?? null)) {
		drift.push(
			`current cover drifted: pinned ${summariseValue(pin.currentCover)} vs live ${summariseValue(currentCover)}`,
		);
	}
	const pinnedById = new Map((pin.pinnedRows ?? []).map((r) => [r.id, r]));
	const liveById = new Map(rows.map((r) => [r.id, r]));
	for (const [id, pinned] of pinnedById) {
		const live = liveById.get(id);
		if (!live) {
			drift.push(`pinned row ${id} no longer exists`);
			continue;
		}
		for (const column of ['r2_key', 'is_cover', 'display_order']) {
			if ((live[column] ?? null) !== (pinned[column] ?? null)) {
				drift.push(
					`row ${id} ${column} drifted: pinned ${summariseValue(pinned[column])} vs live ${summariseValue(live[column])}`,
				);
			}
		}
	}
	for (const id of liveById.keys()) {
		if (!pinnedById.has(id)) drift.push(`unpinned row ${id} appeared in live D1`);
	}
	return drift;
}

/**
 * Value of a `WHERE id = <literal>` right-hand side, or null.
 *
 * Understands the guarded form the apply path emits
 * (`... WHERE id = 'x' AND col = <old>`); anything the strict
 * `parseUpdateStatement` grammar cannot fully parse yields null — an
 * unparseable statement must never be treated as scoped.
 */
export function whereClauseId(statement) {
	const parsed = parseUpdateStatement(statement);
	if (!parsed) return null;
	if (parsed.where.column !== 'id') return null;
	return parsed.where.value;
}

/**
 * Split a comma-separated SQL fragment on commas that are NOT inside a
 * single-quoted string literal.
 */
function splitSqlList(fragment) {
	const parts = [];
	let current = '';
	let inString = false;
	for (let i = 0; i < fragment.length; i += 1) {
		const char = fragment[i];
		if (inString) {
			current += char;
			if (char === "'") {
				if (fragment[i + 1] === "'") {
					current += "'";
					i += 1;
				} else {
					inString = false;
				}
			}
			continue;
		}
		if (char === "'") {
			inString = true;
			current += char;
			continue;
		}
		if (char === ',') {
			parts.push(current.trim());
			current = '';
			continue;
		}
		current += char;
	}
	if (inString) return null; // unterminated literal
	if (current.trim().length > 0) parts.push(current.trim());
	return parts;
}

/** Parse one SQL literal (string / number / NULL) into a JS value. */
function parseSqlLiteral(token) {
	if (token === undefined) return undefined;
	const value = token.trim();
	if (/^NULL$/i.test(value)) return null;
	if (value.startsWith("'")) {
		if (!/^'(?:[^']|'')*'$/.test(value)) return undefined;
		return value.slice(1, -1).replaceAll("''", "'");
	}
	if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
	return undefined;
}

/**
 * Split a WHERE clause on top-level `AND` keywords (outside string
 * literals). Returns null on an unterminated literal.
 */
function splitSqlWhere(clause) {
	const parts = [];
	let current = '';
	let inString = false;
	const push = () => {
		const part = current.trim();
		if (part.length > 0) parts.push(part);
		current = '';
	};
	for (let i = 0; i < clause.length; i += 1) {
		const char = clause[i];
		if (inString) {
			current += char;
			if (char === "'") {
				if (clause[i + 1] === "'") {
					current += "'";
					i += 1;
				} else {
					inString = false;
				}
			}
			continue;
		}
		if (char === "'") {
			inString = true;
			current += char;
			continue;
		}
		if (/\s/.test(char)) {
			const rest = clause.slice(i);
			if (/^\s+AND\s/i.test(rest)) {
				push();
				i += rest.match(/^\s+AND\s/i)[0].length - 1;
				continue;
			}
			current += char;
			continue;
		}
		current += char;
	}
	if (inString) return null;
	push();
	return parts;
}

/**
 * Strictly parse the ONLY statement shapes this tool generates:
 *
 *   UPDATE <table> SET <col> = <value> [, <col> = <value>]*
 *   WHERE id = <value> [AND <col> = <value> | AND <col> IS NULL]*
 *
 * Anything else — OR clauses, sub-selects, a WHERE that does not start
 * with `id =`, a trailing comment — returns null, and every caller
 * treats null as "unparseable ⇒ refuse". This is the parse half of the
 * second audit's "statement exact set" requirement: a statement that
 * cannot be proven scoped cannot be executed.
 *
 * @returns {null | {
 *   table: string,
 *   set: Array<{ column: string, value: string | number | null }>,
 *   where: { column: string, value: string | number | null,
 *            guards: Array<{ column: string, value: string | number | null }> },
 * }}
 */
export function parseUpdateStatement(statement) {
	if (typeof statement !== 'string') return null;
	// Reject comments / semicolons / whitespace tricks outright.
	if (/;|--|\/\*/.test(statement)) return null;
	const match = statement.match(
		/^UPDATE\s+([A-Za-z_][A-Za-z0-9_]*)\s+SET\s+(.+?)\s+WHERE\s+(.+)$/is,
	);
	if (!match) return null;
	const [, table, setClause, whereClause] = match;
	const setParts = splitSqlList(setClause);
	if (!setParts || setParts.length === 0) return null;
	const set = [];
	for (const part of setParts) {
		const assignment = part.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+)$/s);
		if (!assignment) return null;
		const value = parseSqlLiteral(assignment[2]);
		if (value === undefined) return null;
		set.push({ column: assignment[1], value });
	}
	const whereParts = splitSqlWhere(whereClause);
	if (!whereParts || whereParts.length === 0) return null;
	const first = whereParts[0].match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+)$/s);
	if (!first) return null;
	const firstValue = parseSqlLiteral(first[2]);
	if (firstValue === undefined) return null;
	const guards = [];
	for (const part of whereParts.slice(1)) {
		const isNull = part.match(/^([A-Za-z_][A-Za-z0-9_]*)\s+IS\s+NULL$/i);
		if (isNull) {
			guards.push({ column: isNull[1], value: null });
			continue;
		}
		const eq = part.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+)$/s);
		if (!eq) return null;
		const value = parseSqlLiteral(eq[2]);
		if (value === undefined) return null;
		guards.push({ column: eq[1], value });
	}
	return {
		table,
		set,
		where: { column: first[1], value: firstValue, guards },
	};
}

/** The only table/columns a cover-curation statement may touch. */
export const CURATION_ALLOWED_WRITES = Object.freeze({
	table: 'portfolio_media',
	columns: Object.freeze(['is_cover', 'display_order']),
});

/**
 * Mechanically verify that a generated cover-curation plan only ever
 * touches rows pinned by `apply` targets — PER SLUG (Issue #1610
 * second audit, finding 3: the old global id pool let a statement
 * targeting ANOTHER slug's apply row pass). Also enforces the allowed
 * table / column set for every statement, and refuses any statement
 * the strict parser cannot fully prove scoped.
 */
export function verifyCoverCurationPlan({ targets, repairs }) {
	const problems = [];
	const writableBySlug = new Map();
	for (const target of targets) {
		if (target.status !== CURATION_TARGET_STATUS.APPLY) continue;
		writableBySlug.set(target.slug, new Set((target.pinnedRows ?? []).map((row) => row.id)));
	}
	for (const target of targets) {
		if (target.status === CURATION_TARGET_STATUS.APPLY) continue;
		for (const statement of target.statements ?? []) {
			problems.push(
				`${target.slug}: ${target.reason} target must emit zero statements, got: ${statement}`,
			);
		}
	}
	for (const repair of repairs) {
		if (repair.kind !== 'cover-curation') continue;
		const writable = writableBySlug.get(repair.slug);
		if (!writable) {
			problems.push(`cover-curation repair for ${repair.slug} has no apply target`);
			continue;
		}
		for (const statement of repair.statements) {
			const parsed = parseUpdateStatement(statement);
			if (!parsed) {
				problems.push(`unparseable statement (refusing): ${statement}`);
				continue;
			}
			if (parsed.where.column !== 'id') {
				problems.push(`statement is not scoped by id (refusing): ${statement}`);
				continue;
			}
			if (parsed.table !== CURATION_ALLOWED_WRITES.table) {
				problems.push(
					`statement touches table ${parsed.table}, only ${CURATION_ALLOWED_WRITES.table} is allowed: ${statement}`,
				);
			}
			for (const { column } of parsed.set) {
				if (!CURATION_ALLOWED_WRITES.columns.includes(column)) {
					problems.push(
						`statement writes column ${column}, only ${CURATION_ALLOWED_WRITES.columns.join('/')} are allowed: ${statement}`,
					);
				}
			}
			for (const guard of parsed.where.guards) {
				if (!CURATION_ALLOWED_WRITES.columns.includes(guard.column)) {
					problems.push(
						`statement guards on column ${guard.column}, only ${CURATION_ALLOWED_WRITES.columns.join('/')} are allowed: ${statement}`,
					);
				}
			}
			if (!writable.has(parsed.where.value)) {
				problems.push(
					`statement touches a row outside the ${repair.slug} apply target's pinned rows: ${statement}`,
				);
			}
		}
	}
	return { ok: problems.length === 0, problems };
}

/**
 * Fail-closed mode-separation gate (Issue #1610 second audit,
 * finding 1): a TARGETED apply plan may contain NOTHING but
 * `cover-curation` repairs. Any other repair kind in the plan means
 * the general-repair family leaked into the target-limited path —
 * refuse the whole plan.
 */
export function assertTargetedPlan({ repairs }) {
	const problems = [];
	for (const repair of repairs) {
		if (repair.kind !== 'cover-curation') {
			problems.push(
				`non-targeted repair kind "${repair.kind}" (${repair.table} row ${repair.rowId}) leaked into the targeted apply plan — refusing`,
			);
		}
	}
	return { ok: problems.length === 0, problems };
}

// ---------------------------------------------------------------------------
// Target manifest schema v2 (Issue #1610 second audit, finding 2)
// ---------------------------------------------------------------------------
//
// The v1 manifest pinned only each target's current D1 state, so a
// manifest with missing targets silently disabled verification
// (`pins = null`) and a pin never constrained WHICH columns/values a
// write might carry. V2 is mandatory and self-describing:
//
//   {
//     version: 2,
//     kind: 'portfolio-d1-repair.target-manifest',
//     env: 'local' | 'production',           // the environment (must equal --target)
//     generatedAt: ISO-8601,
//     sourceSnapshot: { digest },            // sha256 of the committed
//                                            // snapshot file the plan
//                                            // was computed from
//     planDigest,                            // sha256 over the exact
//                                            // ordered statement set
//     targets: { [slug]: {
//       slug, status, reason, currentCover, expectedCover, pinnedRows,
//       // apply targets ONLY:
//       expectedStatements: [...],           // the exact SQL, in order
//       expectedChanges: [{ table, id, column, from, to }],
//     } }
//   }
//
// Anything missing, unknown or changed fails closed.

export const TARGET_MANIFEST_VERSION = 2;
export const TARGET_MANIFEST_KIND = 'portfolio-d1-repair.target-manifest';

export function sha256Hex(text) {
	return createHash('sha256').update(text).digest('hex');
}

/** Digest over the exact ordered statement set a manifest pins. */
export function planDigestOf(statements) {
	return sha256Hex(JSON.stringify(statements));
}

/** Normalised comparison key for one structured change. */
function changeKey(change) {
	return JSON.stringify([
		change.table,
		change.id,
		change.column,
		change.from ?? null,
		change.to ?? null,
	]);
}

/**
 * Build the schema-v2 target manifest from a planned target list.
 * Pure; the CLI writes it during the dry-run.
 */
export function buildTargetManifest({ target, snapshotDigest, targets, generatedAt }) {
	const sortedTargets = targets.slice().sort((a, b) => a.slug.localeCompare(b.slug));
	const applyTargets = sortedTargets.filter(
		(t) => t.status === CURATION_TARGET_STATUS.APPLY && (t.statements ?? []).length > 0,
	);
	const entries = {};
	for (const targetEntry of sortedTargets) {
		const entry = {
			slug: targetEntry.slug,
			status: targetEntry.status,
			reason: targetEntry.reason ?? null,
			currentCover: targetEntry.currentCover ?? null,
			expectedCover: targetEntry.expectedCover ?? null,
			pinnedRows: targetEntry.pinnedRows,
		};
		if (
			targetEntry.status === CURATION_TARGET_STATUS.APPLY &&
			(targetEntry.statements ?? []).length > 0
		) {
			entry.expectedStatements = targetEntry.statements;
			entry.expectedChanges = (targetEntry.changes ?? []).map((change) => ({
				table: change.table,
				id: change.id,
				column: change.column,
				from: change.from ?? null,
				to: change.to ?? null,
			}));
		}
		entries[targetEntry.slug] = entry;
	}
	return {
		version: TARGET_MANIFEST_VERSION,
		kind: TARGET_MANIFEST_KIND,
		env: target,
		generatedAt,
		sourceSnapshot: { digest: snapshotDigest },
		planDigest: planDigestOf(applyTargets.flatMap((t) => t.statements)),
		targets: entries,
	};
}

const HEX64 = /^[0-9a-f]{64}$/;

/**
 * Validate a target manifest AGAINST THE CURRENT CONTEXT (Issue #1610
 * second audit, finding 2). Schema-only + environment + snapshot
 * identity; the plan cross-check lives in `verifyPlanAgainstManifest`.
 * Every problem is a refusal — there is no warning level.
 *
 * @param {object} input
 * @param {object} input.manifest parsed manifest JSON
 * @param {string} input.target the --target the apply will run against
 * @param {string} [input.snapshotDigest] sha256 of the committed
 *   snapshot file as it is NOW; when given, a mismatch fails closed
 *   (the snapshot's expectations changed after the reviewed dry-run).
 */
export function validateTargetManifest({ manifest, target, snapshotDigest }) {
	const problems = [];
	const fail = (message) => problems.push(message);
	if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
		fail('manifest is not a JSON object');
		return { ok: false, problems };
	}
	if (manifest.version !== TARGET_MANIFEST_VERSION) {
		fail(
			`manifest version must be ${TARGET_MANIFEST_VERSION}, got ${JSON.stringify(manifest.version)} — re-run the dry-run to produce a current manifest`,
		);
	}
	if (manifest.kind !== TARGET_MANIFEST_KIND) {
		fail(
			`manifest kind must be "${TARGET_MANIFEST_KIND}", got ${JSON.stringify(manifest.kind ?? null)}`,
		);
	}
	if (manifest.env !== target) {
		fail(
			`manifest env ${JSON.stringify(manifest.env ?? null)} (environment) does not match the apply target ${JSON.stringify(target)}`,
		);
	}
	const digest = manifest.sourceSnapshot?.digest;
	if (typeof digest !== 'string' || !HEX64.test(digest)) {
		fail('manifest.sourceSnapshot.digest is missing or malformed (64 hex chars required)');
	} else if (snapshotDigest !== undefined && digest !== snapshotDigest) {
		fail(
			`the committed snapshot changed after this manifest was written (manifest ${digest.slice(0, 12)}… vs current ${snapshotDigest.slice(0, 12)}…) — the pinned expectations no longer describe the reviewed snapshot; re-run the dry-run`,
		);
	}
	if (typeof manifest.planDigest !== 'string' || !HEX64.test(manifest.planDigest)) {
		fail('manifest.planDigest is missing or malformed (64 hex chars required)');
	}
	if (
		!manifest.targets ||
		typeof manifest.targets !== 'object' ||
		Array.isArray(manifest.targets)
	) {
		fail('manifest.targets is missing or not an object');
		return { ok: false, problems };
	}
	const applyStatements = [];
	for (const [slug, entry] of Object.entries(manifest.targets)) {
		if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
			fail(`target ${slug} is not an object`);
			continue;
		}
		if (entry.slug !== slug) {
			fail(`target key ${slug} does not match entry.slug ${JSON.stringify(entry.slug ?? null)}`);
		}
		if (!Object.values(CURATION_TARGET_STATUS).includes(entry.status)) {
			fail(
				`target ${slug} has status ${JSON.stringify(entry.status ?? null)}, outside the closed status set`,
			);
		}
		if (!Array.isArray(entry.pinnedRows)) {
			fail(`target ${slug} has no pinnedRows array`);
		}
		if (entry.status === CURATION_TARGET_STATUS.APPLY) {
			if (!Array.isArray(entry.expectedStatements) || entry.expectedStatements.length === 0) {
				fail(
					`apply target ${slug} carries no expectedStatements — the exact write set is mandatory`,
				);
			} else {
				for (const statement of entry.expectedStatements) {
					if (typeof statement !== 'string')
						fail(`apply target ${slug} has a non-string statement`);
					else if (parseUpdateStatement(statement) === null) {
						fail(`apply target ${slug} has an unparseable expectedStatement: ${String(statement)}`);
					}
				}
				applyStatements.push(...entry.expectedStatements.filter((s) => typeof s === 'string'));
			}
			if (!Array.isArray(entry.expectedChanges) || entry.expectedChanges.length === 0) {
				fail(
					`apply target ${slug} carries no expectedChanges — slug+row+column+old+new is mandatory`,
				);
			} else {
				for (const change of entry.expectedChanges) {
					const columns = SNAPSHOT_COLUMNS[change?.table];
					if (!columns) {
						fail(
							`apply target ${slug} expectedChange references unknown table ${JSON.stringify(change?.table ?? null)}`,
						);
						continue;
					}
					if (!columns.includes(change.column)) {
						fail(
							`apply target ${slug} expectedChange writes column ${JSON.stringify(change.column ?? null)}, not allowed on ${change.table}`,
						);
					}
					if (change.id === undefined || change.id === null) {
						fail(`apply target ${slug} expectedChange has no row id`);
					}
					if (!('from' in change) || !('to' in change)) {
						fail(
							`apply target ${slug} expectedChange is missing the old ("from") or new ("to") value`,
						);
					}
				}
			}
			if (
				Array.isArray(entry.expectedStatements) &&
				Array.isArray(entry.expectedChanges) &&
				entry.expectedStatements.length !== entry.expectedChanges.length
			) {
				fail(
					`apply target ${slug} has ${entry.expectedStatements.length} statement(s) but ${entry.expectedChanges.length} expectedChange(s)`,
				);
			}
		} else if (entry.expectedStatements !== undefined || entry.expectedChanges !== undefined) {
			fail(
				`non-apply target ${slug} (${entry.status}) carries expected writes — a reviewed no-change/in-sync pin cannot be turned into an apply`,
			);
		}
	}
	if (problems.length === 0 && manifest.planDigest !== planDigestOf(applyStatements)) {
		fail(
			`manifest.planDigest does not match its own expectedStatements (expected ${manifest.planDigest.slice(0, 12)}…, computed ${planDigestOf(applyStatements).slice(0, 12)}…) — the manifest was edited after the dry-run`,
		);
	}
	return { ok: problems.length === 0, problems };
}

/**
 * Cross-check the LIVE plan against a validated manifest (Issue #1610
 * second audit, findings 2 + 3): per-slug statement exact set, no
 * no-change→apply conversion, no unplanned slug, no plan growth.
 * Pure.
 */
export function verifyPlanAgainstManifest({ manifest, targets, repairs }) {
	const problems = [];
	const targeted = assertTargetedPlan({ repairs });
	if (!targeted.ok) problems.push(...targeted.problems);
	const manifestTargets =
		(manifest && typeof manifest.targets === 'object' && manifest.targets) || {};
	const seenSlugs = new Set();
	for (const target of targets) {
		seenSlugs.add(target.slug);
		const statements = target.statements ?? [];
		const entry = manifestTargets[target.slug];
		if (statements.length > 0) {
			if (!entry) {
				problems.push(
					`slug ${target.slug} plans ${statements.length} statement(s) but is not in the manifest`,
				);
				continue;
			}
			if (entry.status !== CURATION_TARGET_STATUS.APPLY) {
				problems.push(
					`slug ${target.slug} is pinned ${JSON.stringify(entry.status)} in the manifest — a reviewed non-apply pin cannot be turned into an apply`,
				);
				continue;
			}
			if (JSON.stringify(entry.expectedStatements ?? []) !== JSON.stringify(statements)) {
				problems.push(
					`slug ${target.slug}: the live statement set differs from the pinned plan (expected drift) — re-run the dry-run`,
				);
				continue;
			}
			const liveKeys = (target.changes ?? []).map(changeKey).sort();
			const pinnedKeys = (entry.expectedChanges ?? []).map(changeKey).sort();
			if (JSON.stringify(liveKeys) !== JSON.stringify(pinnedKeys)) {
				problems.push(
					`slug ${target.slug}: the live column/old/new values differ from the pinned expectedChanges — re-run the dry-run`,
				);
			}
		} else if (entry && entry.status === CURATION_TARGET_STATUS.APPLY) {
			problems.push(
				`slug ${target.slug} is pinned apply in the manifest but the live plan emits zero statements (already applied or drifted) — re-run the dry-run`,
			);
		}
	}
	for (const [slug, entry] of Object.entries(manifestTargets)) {
		if (entry.status === CURATION_TARGET_STATUS.APPLY && !seenSlugs.has(slug)) {
			problems.push(
				`manifest apply slug ${slug} is missing from the live plan — re-run the dry-run`,
			);
		}
	}
	return { ok: problems.length === 0, problems };
}

// ---------------------------------------------------------------------------
// Guarded execution (Issue #1610 second audit, finding 3)
// ---------------------------------------------------------------------------

/** Fields this tool can repair. Identity and ownership can only be predicates. */
const WRITABLE = {
	portfolio_project: ['role', 'facets'],
	portfolio_media: ['is_cover', 'display_order'],
};

function checkCell(table, column) {
	if (!Object.hasOwn(WRITABLE, table) || !WRITABLE[table].includes(column)) {
		throw new Error('refusing a repair outside the writable columns');
	}
}

/** SQL is derived from the structured plan, not accepted from a snapshot. */
export function buildGuardedUpdate({ table, id, column, from, to }) {
	checkCell(table, column);
	if (typeof id !== 'string' || !id || from === undefined || to === undefined || from === to)
		throw new Error('invalid repair change');
	for (const v of [id, from, to]) {
		if (v !== null && !(typeof v === 'string' && !v.includes('\0')) && !Number.isSafeInteger(v))
			throw new Error('invalid repair value');
	}
	const guard = from === null ? `${column} IS NULL` : `${column} = ${sqlLiteral(from)}`;
	return `UPDATE ${table} SET ${column} = ${sqlLiteral(to)} WHERE id = ${sqlLiteral(id)} AND ${guard}`;
}

// A stale comparison must throw in SQLite, before D1 commits the batch.
// CASE short-circuits. abs(INT64_MIN) is a documented SQLite overflow.
// No explicit transaction statements or persistent helper tables are used.
function requireRow(condition) {
	const sql = `SELECT CASE WHEN ${condition} THEN 1 ELSE abs(-9223372036854775808) END AS repair_guard`;
	if (Buffer.byteLength(sql) > 100000) throw new Error('repair guard exceeds D1 statement limit');
	return sql;
}

const pinColumns = {
	portfolio_project: ['id', 'slug', 'visibility', 'status', 'created_at'],
	portfolio_media: ['id', 'project_id', 'r2_key', 'is_cover', 'display_order', 'created_at'],
};

/**
 * Pin the exact media membership (including unmodified rows), ownership,
 * publication state and the old value of every planned cell. Leave unrelated
 * content out of the compensation file and out of its write set.
 */
function capturePins(changes, rows) {
	const projectIds = new Set();
	const touched = new Map();
	for (const change of changes) {
		buildGuardedUpdate(change);
		const { table, id, column, from } = change;
		const matches = rows.filter((r) => r.table === table && r.values.id === id);
		if (matches.length !== 1 || matches[0].values[column] !== from)
			throw new Error('missing or stale repair input');
		const r = matches[0];
		const columns = touched.get(r) ?? new Set();
		if (columns.has(column)) throw new Error('duplicate repair cell');
		columns.add(column);
		touched.set(r, columns);
		projectIds.add(table === 'portfolio_project' ? id : r.values.project_id);
	}
	const pins = [];
	for (const id of projectIds) {
		const project = rows.filter((r) => r.table === 'portfolio_project' && r.values.id === id);
		if (project.length !== 1) throw new Error('invalid project owner');
		const media = rows
			.filter((r) => r.table === 'portfolio_media' && r.values.project_id === id)
			.sort((a, b) => (a.values.id < b.values.id ? -1 : a.values.id > b.values.id ? 1 : 0));
		for (const row of [...project, ...media]) {
			const columns = new Set([...pinColumns[row.table], ...(touched.get(row) ?? [])]);
			const values = {};
			for (const name of columns) {
				const value = row.values[name];
				const text = typeof value === 'string' && !value.includes('\0');
				const valid = ['created_at', 'display_order', 'is_cover'].includes(name)
					? Number.isSafeInteger(value)
					: text && (value.length > 0 || name === 'role' || name === 'facets');
				if (!valid) throw new Error('invalid repair pin');
				values[name] = value;
			}
			pins.push({ table: row.table, values });
		}
	}
	return pins;
}

function guardPins(pins) {
	const statements = [];
	for (const { table, values } of pins) {
		const conditions = Object.entries(values).map(
			([column, value]) => `${column} IS ${sqlLiteral(value)}`,
		);
		statements.push(
			requireRow(`EXISTS (SELECT 1 FROM ${table} WHERE ${conditions.join(' AND ')})`),
		);
		if (table === 'portfolio_project') {
			const count = pins.filter(
				(p) => p.table === 'portfolio_media' && p.values.project_id === values.id,
			).length;
			statements.push(
				requireRow(
					`(SELECT count(*) FROM portfolio_media WHERE project_id = ${sqlLiteral(values.id)}) = ${count}`,
				),
			);
		}
	}
	return statements;
}

function expectedRows(rows, changes) {
	const copy = structuredClone(rows);
	for (const { table, id, column, from, to } of changes) {
		const row = copy.find((r) => r.table === table && r.values.id === id);
		if (!row || row.values[column] !== from)
			throw new Error('repair plan does not match the snapshot');
		row.values[column] = to;
	}
	return copy;
}

/** Each changes() assertion immediately follows its UPDATE in the SAME D1 batch. */
export function buildGuardedBatch(changes, rows) {
	if (!changes.length) return [];
	const before = capturePins(changes, rows);
	const updates = changes.flatMap((change) => [
		buildGuardedUpdate(change),
		requireRow('changes() = 1'),
	]);
	const sql = [...guardPins(before), ...updates, ...guardPins(expectedRows(before, changes))];
	if (sql.some((s) => Buffer.byteLength(s) > 100000))
		throw new Error('repair statement exceeds D1 statement limit');
	return sql;
}

/** This checks the transport, not atomicity. A lost reply is indeterminate. */
export function verifyBatchCounts({ results, statements }) {
	const problems = [];
	if (
		!Array.isArray(statements) ||
		!statements.length ||
		!Array.isArray(results) ||
		results.length !== statements.length
	) {
		return { ok: false, problems: ['statement count does not match the complete planned batch'] };
	}
	for (const [index, sql] of statements.entries()) {
		const r = results[index];
		const expected = sql.startsWith('UPDATE ') ? 1 : sql.startsWith('SELECT CASE WHEN ') ? 0 : null;
		if (!r || r.index !== index || r.success !== true || expected === null)
			problems.push(`statement ${index} missing, reordered or failed`);
		if (typeof r?.changes !== 'number')
			problems.push(`statement ${index} reported no affected-row count`);
		else if (r.changes !== expected)
			problems.push(
				`statement ${index} affected ${r.changes} rows instead of ${expected} (race or invalid response)`,
			);
	}
	return { ok: problems.length === 0, problems };
}

// ---------------------------------------------------------------------------
// Independent post-check (Issue #1610 second audit, finding 4)
// ---------------------------------------------------------------------------
//
// The old post-check re-ran detection with the SAME manifest pins; the
// just-updated rows then failed the pins' "current" match, were
// excluded as current-drift, and a plan that had written nothing at all
// reported "clean". The post-check below shares NO state with the
// planner: it compares a fresh full-table read against the pre-write
// snapshot and demands that the observed diff EQUALS the planned
// changes — new value in place, every non-target row and column
// untouched, and the expected cover readable per target slug.

/**
 * Compare two full-table snapshots ({ table, values } rows) and return
 * every cell-level difference as `{ table, id, column, from, to }`,
 * plus row appearance/disappearance problems.
 */
export function diffRowSets({ before, after }) {
	const problems = [];
	const changes = [];
	const key = (row) => `${row.table}::${row.values.id}`;
	const beforeByKey = new Map(before.map((row) => [key(row), row]));
	const afterByKey = new Map(after.map((row) => [key(row), row]));
	for (const [key, beforeRow] of beforeByKey) {
		const afterRow = afterByKey.get(key);
		if (!afterRow) {
			problems.push(`row ${key} disappeared during apply`);
			continue;
		}
		const columns = new Set([...Object.keys(beforeRow.values), ...Object.keys(afterRow.values)]);
		for (const column of columns) {
			const beforeValue = beforeRow.values[column];
			const afterValue = afterRow.values[column];
			if (beforeValue !== afterValue) {
				changes.push({
					table: beforeRow.table,
					id: beforeRow.values.id,
					column,
					from: beforeValue,
					to: afterValue,
				});
			}
		}
	}
	for (const key of afterByKey.keys()) {
		if (!beforeByKey.has(key)) problems.push(`row ${key} appeared during apply`);
	}
	return { problems, changes };
}

/**
 * The independent apply verdict. The observed database diff must EQUAL
 * the planned changes — nothing more, nothing less — and every apply
 * target's expected cover must be readable from the post state.
 *
 * @param {object} input
 * @param {Array<{table: string, values: object}>} input.before  pre-write full-table snapshot
 * @param {Array<{table: string, values: object}>} input.after   post-write full-table snapshot
 * @param {Array<{table,id,column,from,to}>} input.expectedChanges
 * @param {Array<{slug, expectedCover}>} [input.expectedCovers]
 */
export function verifyApplyOutcome({ before, after, expectedChanges, expectedCovers = [] }) {
	const problems = [];
	const { problems: structural, changes: actualChanges } = diffRowSets({ before, after });
	problems.push(...structural);
	const expectedByKey = new Map(
		expectedChanges.map((change) => [`${change.table}::${change.id}::${change.column}`, change]),
	);
	const actualByKey = new Map(
		actualChanges.map((change) => [`${change.table}::${change.id}::${change.column}`, change]),
	);
	for (const change of actualChanges) {
		const key = `${change.table}::${change.id}::${change.column}`;
		const expected = expectedByKey.get(key);
		if (!expected) {
			problems.push(
				`UNEXPECTED change after apply: ${change.table} row ${change.id} ${change.column} ${JSON.stringify(change.from)} → ${JSON.stringify(change.to)}`,
			);
		} else if (expected.from !== change.from || expected.to !== change.to) {
			problems.push(
				`change mismatch on ${change.table} row ${change.id} ${change.column}: planned ${JSON.stringify(expected.from)} → ${JSON.stringify(expected.to)}, observed ${JSON.stringify(change.from)} → ${JSON.stringify(change.to)}`,
			);
		}
	}
	for (const [key, expected] of expectedByKey) {
		if (!actualByKey.has(key)) {
			problems.push(
				`EXPECTED change not applied: ${key} ${JSON.stringify(expected.from)} → ${JSON.stringify(expected.to)}`,
			);
		}
	}
	// Independent read of the post-state covers: the whole point of the
	// curation is the per-slug cover the page will serve.
	if (expectedCovers.length > 0) {
		const slugById = new Map(
			after
				.filter((row) => row.table === 'portfolio_project')
				.map((row) => [row.values.id, row.values.slug]),
		);
		const mediaByProject = new Map();
		for (const row of after) {
			if (row.table !== 'portfolio_media') continue;
			const list = mediaByProject.get(row.values.project_id) ?? [];
			list.push(row.values);
			mediaByProject.set(row.values.project_id, list);
		}
		for (const { slug, expectedCover } of expectedCovers) {
			const projectId = [...slugById.entries()].find(([, slugValue]) => slugValue === slug)?.[0];
			if (projectId === undefined) {
				problems.push(`post-check cover read: slug ${slug} has no project row after apply`);
				continue;
			}
			const covers = (mediaByProject.get(projectId) ?? []).filter((row) => row.is_cover === 1);
			const observed = covers.length === 1 ? covers[0].r2_key : `<${covers.length} covers>`;
			if (observed !== expectedCover) {
				problems.push(
					`post-check cover read for ${slug}: expected ${expectedCover}, got ${observed}`,
				);
			}
		}
	}
	return { ok: problems.length === 0, problems, changes: actualChanges };
}

/**
 * Plan the `facets` column repair for one project row, or null when the
 * stored value already satisfies the contract.
 *
 * Legal stored shapes: a JSON array whose members are all strings drawn
 * from `PORTFOLIO_FACETS` (duplicates tolerated — the loader treats it
 * as a set; we still normalise them away only when OTHER values forced a
 * rewrite, to keep the diff minimal).
 */
function planFacetsRepair(project) {
	const raw = project.facets;
	let parsed;
	try {
		parsed = JSON.parse(raw ?? '[]');
	} catch {
		return facetsViolation(
			project,
			'facets-not-json',
			raw,
			'[]',
			'facets is not valid JSON; rewritten to the empty array — no facet is invented',
		);
	}
	if (!Array.isArray(parsed)) {
		return facetsViolation(
			project,
			'facets-not-json',
			raw,
			'[]',
			'facets is not a JSON array; rewritten to the empty array',
		);
	}
	const kept = [];
	const seen = new Set();
	let dropped = 0;
	for (const value of parsed) {
		if (typeof value === 'string' && PORTFOLIO_FACETS.has(value)) {
			// Valid facet — kept once, in first-seen order. A duplicate is
			// legal (the loader treats facets as a set) and is NOT a
			// dropped member, so it never triggers a rewrite by itself.
			if (!seen.has(value)) {
				seen.add(value);
				kept.push(value);
			}
		} else {
			dropped += 1;
		}
	}
	if (dropped === 0) return null; // already a clean array of valid facets
	const proposedJson = JSON.stringify(kept);
	// Defensive: if the stored text already equals the proposal there is
	// nothing to write (unreachable today — dropped > 0 implies the
	// stored array held an invalid member the proposal lacks).
	if (raw === proposedJson) return null;
	return facetsViolation(
		project,
		'facets-unknown-values',
		raw,
		proposedJson,
		`${dropped} member(s) outside the closed facet enum removed; valid facets preserved in order`,
	);
}

function facetsViolation(project, kind, raw, proposedJson, rationale) {
	return {
		kind,
		table: 'portfolio_project',
		rowId: project.id,
		slug: project.slug ?? project.id,
		current: { facets: summariseValue(raw), digest: valueDigest(raw) },
		proposed: { facets: proposedJson },
		changes: [
			{
				table: 'portfolio_project',
				id: project.id,
				column: 'facets',
				from: raw ?? null,
				to: proposedJson,
			},
		],
		rationale,
		statements: [
			`UPDATE portfolio_project SET facets = ${sqlLiteral(proposedJson)} WHERE id = ${sqlLiteral(project.id)}`,
		],
	};
}

/**
 * Columns snapshotted before apply, per table. The rollback restores
 * exactly these — nothing else is touched, so nothing else needs
 * restoring.
 */
export const SNAPSHOT_COLUMNS = Object.freeze({
	portfolio_project: ['id', 'slug', 'role', 'facets'],
	portfolio_media: ['id', 'project_id', 'is_cover', 'display_order'],
});

/** SELECT statement fetching the snapshot columns for the affected ids. */
export function snapshotSelectStatement(repairs) {
	const byTable = new Map();
	for (const repair of repairs) {
		const list = byTable.get(repair.table) ?? new Set();
		list.add(repair.rowId);
		byTable.set(repair.table, list);
	}
	const parts = [];
	for (const [table, ids] of byTable) {
		const cols = SNAPSHOT_COLUMNS[table].join(', ');
		const idList = [...ids].map((id) => sqlLiteral(id)).join(', ');
		parts.push(`SELECT ${cols} FROM ${table} WHERE id IN (${idList})`);
	}
	return parts;
}

/**
 * SELECT statements fetching the snapshot columns for the rows a plan's
 * STRUCTURED changes touch (Issue #1610 second audit): the cover-curation
 * repair's `rowId` is the PROJECT id, so a repair-level select would
 * snapshot zero media rows and an empty rollback. The changes carry the
 * actual row ids — the snapshot (and therefore the rollback) is built
 * from them.
 */
export function snapshotSelectStatementsForChanges(changes) {
	const byTable = new Map();
	for (const change of changes) {
		const list = byTable.get(change.table) ?? new Set();
		list.add(change.id);
		byTable.set(change.table, list);
	}
	const parts = [];
	for (const [table, ids] of byTable) {
		const cols = SNAPSHOT_COLUMNS[table].join(', ');
		const idList = [...ids].map((id) => sqlLiteral(id)).join(', ');
		parts.push(`SELECT ${cols} FROM ${table} WHERE id IN (${idList})`);
	}
	return parts;
}

/**
 * An apply receipt carries only the cell-level compensation plan and its
 * ownership pins. The digest detects mixed-up files, not malicious edits.
 * Never accept SQL from disk or claim success on an unverified apply.
 */
export function buildRepairReceipt({ target, snapshotDigest, changes, rows }) {
	if (!/^[a-f0-9]{64}$/.test(snapshotDigest) || !changes.length)
		throw new Error('invalid repair receipt input');
	const pins = capturePins(changes, rows);
	const record = {
		version: 2,
		target,
		database: sha256Hex(JSON.stringify(databaseIdentity(target))),
		snapshotDigest,
		changes,
		pins,
	};
	return { ...record, digest: sha256Hex(JSON.stringify(record)) };
}

function inverseChanges(changes) {
	// Undo in reverse order so a unique cover is demoted before its predecessor is restored.
	return changes
		.toReversed()
		.map(({ table, id, column, from, to }) => ({ table, id, column, from: to, to: from }));
}

export function buildRollbackStatements(receipt, context) {
	if (
		receipt?.version !== 2 ||
		!context ||
		receipt.target !== context.target ||
		receipt.snapshotDigest !== context.snapshotDigest ||
		!Array.isArray(receipt.changes) ||
		!Array.isArray(receipt.pins)
	) {
		throw new Error('stale or invalid repair receipt');
	}
	const current = buildRepairReceipt({ ...context, changes: receipt.changes, rows: receipt.pins });
	if (current.digest !== receipt.digest || JSON.stringify(current) !== JSON.stringify(receipt)) {
		throw new Error('repair receipt does not match the database or changes');
	}
	return buildGuardedBatch(
		inverseChanges(receipt.changes),
		expectedRows(receipt.pins, receipt.changes),
	);
}

/** Render the human-readable markdown diff report. */
export function renderMarkdownReport({
	target,
	repairs,
	manualFindings,
	targets,
	outOfScopeFindings,
}) {
	const lines = [];
	lines.push(`# portfolio D1 repair report — target: ${target}`);
	lines.push('');
	lines.push(
		'Generated by `scripts/repair/portfolio-d1.mjs` (dry-run analysis). ' +
			'Repairs are UPDATE-only; nothing is deleted or invented.',
	);
	lines.push('');
	lines.push(`## Repairable violations (${repairs.length})`);
	lines.push('');
	if (repairs.length === 0) {
		lines.push('None.');
	} else {
		for (const repair of repairs) {
			lines.push(`### ${repair.kind} — ${repair.table} \`${repair.rowId}\``);
			lines.push('');
			lines.push(`- slug: \`${repair.slug ?? '-'}\``);
			lines.push(`- current: \`${JSON.stringify(repair.current)}\``);
			lines.push(`- proposed: \`${JSON.stringify(repair.proposed)}\``);
			lines.push(`- rationale: ${repair.rationale}`);
			for (const statement of repair.statements) {
				lines.push(`- \`\`\`sql\n  ${statement}\n  \`\`\``);
			}
			lines.push('');
		}
	}
	lines.push(`## Manual findings — reported, NOT auto-repaired (${manualFindings.length})`);
	lines.push('');
	if (manualFindings.length === 0) {
		lines.push('None.');
	} else {
		lines.push('| kind | table | row | slug | detail |');
		lines.push('| --- | --- | --- | --- | --- |');
		for (const finding of manualFindings) {
			lines.push(
				`| ${finding.kind} | ${finding.table} | \`${finding.rowId}\` | ${finding.slug ?? '-'} | ${finding.detail} |`,
			);
		}
	}
	lines.push('');
	if (outOfScopeFindings && outOfScopeFindings.length > 0) {
		lines.push(
			`## Out-of-scope findings — detected in THIS mode's other family, ZERO SQL (${outOfScopeFindings.length})`,
		);
		lines.push('');
		lines.push(
			'The modes are disjoint: these general-repair findings are NOT part of this plan. ' +
				'Run `--general` to plan them.',
		);
		lines.push('');
		lines.push('| kind | table | row | slug | detail |');
		lines.push('| --- | --- | --- | --- | --- |');
		for (const finding of outOfScopeFindings) {
			lines.push(
				`| ${finding.kind} | ${finding.table} | \`${finding.rowId}\` | ${finding.slug ?? '-'} | ${finding.detail} |`,
			);
		}
		lines.push('');
	}
	if (targets) {
		lines.push(renderTargetManifestSection(targets));
	}
	return `${lines.join('\n')}\n`;
}

/**
 * Explicit target manifest section (Issue #1610 re-audit): one line per
 * snapshot record showing the pinned current cover, the expected cover,
 * the status and — for every refused target — the closed no-change
 * reason. A plan is only credible if it also states what it does NOT
 * touch and why.
 */
export function renderTargetManifestSection(targets) {
	const lines = [];
	const byStatus = { apply: 0, 'in-sync': 0, 'no-change': 0 };
	const byReason = new Map();
	for (const target of targets) {
		byStatus[target.status] = (byStatus[target.status] ?? 0) + 1;
		if (target.reason) byReason.set(target.reason, (byReason.get(target.reason) ?? 0) + 1);
	}
	lines.push(
		`## Cover curation target manifest — explicit, fail-closed (${targets.length} targets)`,
	);
	lines.push('');
	lines.push(
		'One line per snapshot record that could map to D1. Targets classified ' +
			'`no-change` (missing / multi / duplicate / drifted / no explicit decision) ' +
			'emit ZERO statements — the statements below are mechanically verified ' +
			'(`verifyCoverCurationPlan`) to touch only pinned rows of `apply` targets.',
	);
	lines.push('');
	lines.push(
		`apply: ${byStatus.apply ?? 0} / in-sync: ${byStatus['in-sync'] ?? 0} / no-change: ${byStatus['no-change'] ?? 0}${
			[...byReason].length > 0
				? ` — no-change reasons: ${[...byReason].map(([r, n]) => `${r}=${n}`).join(', ')}`
				: ''
		}`,
	);
	lines.push('');
	lines.push(
		'| slug | status | reason | current cover (D1) | expected cover (snapshot) | pinned rows | statements |',
	);
	lines.push('| --- | --- | --- | --- | --- | --- | --- |');
	for (const target of targets) {
		lines.push(
			`| \`${target.slug}\` | ${target.status} | ${target.reason ?? '-'} | ` +
				`\`${target.currentCover ?? '(none)'}\` | \`${target.expectedCover ?? '(none)'}\` | ` +
				`${target.pinnedRows.length} | ${(target.statements ?? []).length} |`,
		);
	}
	for (const target of targets.filter((t) => (t.drift ?? []).length > 0)) {
		lines.push('');
		lines.push(`### drift — \`${target.slug}\` (${target.reason})`);
		for (const item of target.drift) lines.push(`- ${item}`);
	}
	lines.push('');
	return lines.join('\n');
}

// ---------------------------------------------------------------------------
// CLI boundary
// ---------------------------------------------------------------------------

function loadRows(target) {
	// Same read surface as scripts/verify/portfolio.mjs: `scripts/d1/driver.mjs#queryRows`,
	// which enforces the canonical identity and the D1-scoped credential.
	return {
		projects: queryRows('SELECT * FROM portfolio_project', { target }),
		links: queryRows('SELECT * FROM portfolio_link', { target }),
		media: queryRows('SELECT * FROM portfolio_media', { target }),
	};
}

function runDetection(target, { pinnedManifest, mode } = {}) {
	const { projects, links, media } = loadRows(target);
	// The committed snapshot is only meaningful to the targeted mode;
	// general mode plans nothing from it (disjoint modes).
	let snapshot;
	const snapshotDigest = sha256Hex(readFileSync(snapshotPath()));
	if (mode !== DETECTION_MODES.GENERAL) {
		const snapshotFile = snapshotPath();
		snapshot = JSON.parse(readFileSync(snapshotFile, 'utf8'));
	}
	const detection = detectPortfolioViolations({
		projects,
		links,
		media,
		snapshot,
		pinnedManifest,
		mode,
	});
	return { detection, snapshotDigest, rows: asRows({ projects, media, links }) };
}

/** The committed, owner-reviewed Notion snapshot (ADR-0018 §2.1). */
function snapshotPath() {
	return resolve(root, 'src', 'portfolio', 'notion', 'snapshot.json');
}

function writeArtifacts(outDir, target, detection, stamp, { mode, snapshotDigest, rows } = {}) {
	// Fail-closed gates BEFORE any artifact is written:
	//   1. mode separation — a targeted plan may contain NOTHING but
	//      cover-curation repairs (Issue #1610 second audit, finding 1);
	//   2. the plan's statements must mechanically resolve, per slug, to
	//      pinned rows of `apply` targets only, on the allowed table and
	//      columns (findings 2 + 3).
	if (mode === DETECTION_MODES.TARGETED) {
		const targeted = assertTargetedPlan({ repairs: detection.repairs });
		if (!targeted.ok) {
			throw new Error(
				`mode separation violated — refusing to write artifacts:\n${targeted.problems.map((p) => `  - ${p}`).join('\n')}`,
			);
		}
	}
	if (mode !== DETECTION_MODES.GENERAL) {
		const verification = verifyCoverCurationPlan({
			targets: detection.targets ?? [],
			repairs: detection.repairs,
		});
		if (!verification.ok) {
			throw new Error(
				`cover-curation plan verification failed — refusing to write artifacts:\n${verification.problems.map((p) => `  - ${p}`).join('\\n')}`,
			);
		}
	}
	mkdirSync(outDir, { recursive: true });
	const jsonPath = join(outDir, `repair-report-${stamp}.json`);
	const mdPath = join(outDir, `repair-report-${stamp}.md`);
	const sqlPath = join(outDir, `repair-${stamp}.sql`);
	const batchPath = join(outDir, `repair-${stamp}.batch.json`);
	const manifestPath = join(outDir, `target-manifest-${stamp}.json`);
	const curationTargets = detection.targets ?? [];
	const noChangeReasons = {};
	for (const t of curationTargets) {
		if (t.reason) noChangeReasons[t.reason] = (noChangeReasons[t.reason] ?? 0) + 1;
	}
	const document = {
		version: 3,
		mode,
		target,
		generatedAt: new Date().toISOString(),
		summary: {
			repairCount: detection.repairs.length,
			statementCount: detection.repairs.reduce((n, r) => n + r.statements.length, 0),
			manualCount: detection.manualFindings.length,
			outOfScopeCount: (detection.outOfScopeFindings ?? []).length,
			curationTargets: {
				apply: curationTargets.filter((t) => t.status === CURATION_TARGET_STATUS.APPLY).length,
				inSync: curationTargets.filter((t) => t.status === CURATION_TARGET_STATUS.IN_SYNC).length,
				noChange: curationTargets.filter((t) => t.status === CURATION_TARGET_STATUS.NO_CHANGE)
					.length,
				noChangeReasons,
			},
		},
		coverCuration: {
			// Explicit target manifest: slug / current cover / expected
			// cover / status / no-change reason / pinned rows per target.
			targets: curationTargets,
		},
		repairs: detection.repairs,
		manualFindings: detection.manualFindings,
		outOfScopeFindings: detection.outOfScopeFindings ?? [],
	};
	writeFileSync(jsonPath, `${JSON.stringify(document, null, '\t')}\n`, { mode: 0o600 });
	writeFileSync(mdPath, renderMarkdownReport({ target, ...detection }), { mode: 0o600 });
	// The pinned manifest an --apply run must reference (schema v2): it
	// fixes the environment, the committed snapshot's digest, and the
	// EXACT per-slug statement set + structured changes this plan was
	// reviewed against. Apply re-validates every field and refuses
	// anything missing, unknown or changed.
	let manifest = null;
	if (mode !== DETECTION_MODES.GENERAL) {
		manifest = buildTargetManifest({
			target,
			snapshotDigest,
			targets: curationTargets,
			generatedAt: document.generatedAt,
		});
		writeFileSync(manifestPath, `${JSON.stringify(manifest, null, '\t')}\n`, { mode: 0o600 });
	}
	const statements = detection.repairs.flatMap((r) => r.statements);
	const guardedStatements = buildGuardedBatch(
		detection.repairs.flatMap((r) => r.changes ?? []),
		rows,
	);
	writeFileSync(sqlPath, `${guardedStatements.join(';\n')}\n`, { mode: 0o600 });
	writeFileSync(
		batchPath,
		`${JSON.stringify(
			guardedStatements.map((sql) => ({ sql, params: [] })),
			null,
			'\t',
		)}\n`,
		{ mode: 0o600 },
	);
	return {
		jsonPath,
		mdPath,
		sqlPath,
		batchPath,
		manifestPath: manifest ? manifestPath : null,
		manifest,
		statements,
		guardedStatements,
	};
}

function asRows({ projects, media, links }) {
	return [
		...projects.map((values) => ({ table: 'portfolio_project', values })),
		...media.map((values) => ({ table: 'portfolio_media', values })),
		...links.map((values) => ({ table: 'portfolio_link', values })),
	];
}

/** Compare all columns of the three portfolio tables, including links. */
function captureFullSnapshot(target) {
	return asRows(loadRows(target));
}

function verifyExecution({ batchPath, target, statements, changes, expectedCovers }) {
	const before = captureFullSnapshot(target);
	const generated = buildGuardedBatch(changes, before);
	// The comparison is by cell, not by read order. Reorder the fresh read
	// deterministically in capturePins before comparing the two batches.
	if (JSON.stringify(generated) !== JSON.stringify(statements))
		throw new Error('repair ownership or media changed since planning');
	const expectedBatch = JSON.stringify(statements.map((sql) => ({ sql, params: [] })));
	if (JSON.stringify(JSON.parse(readFileSync(batchPath, 'utf8'))) !== expectedBatch)
		throw new Error('repair batch differs from verified plan');
	const results = executeBatchWithStats(batchPath, { target });
	const counts = verifyBatchCounts({ results, statements });
	const after = captureFullSnapshot(target);
	const outcome = verifyApplyOutcome({ before, after, expectedChanges: changes, expectedCovers });
	if (!counts.ok || !outcome.ok) {
		throw new Error(
			`unverified write: ${counts.problems.length} statement errors, ${outcome.problems.length} unexpected portfolio differences. Inspect the database before any further action.`,
		);
	}
}

function stamp() {
	return new Date().toISOString().replace(/[:.]/g, '-');
}

async function main() {
	const args = new Set(process.argv.slice(2));
	const target = parseArg(args, '--target') ?? 'local';
	const outDir = parseArg(args, '--out-dir') ?? join(root, '.tmp', 'portfolio-d1-repair');
	const apply = args.has('--apply');
	const execute = args.has('--execute');
	const general = args.has('--general');
	const rollbackPath = parseArg(args, '--rollback');
	const manifestPath = parseArg(args, '--manifest');
	// Disjoint modes (Issue #1610 second audit, finding 1): the default
	// is the TARGET-LIMITED mode; --general opts into the general
	// repairs and excludes cover curation.
	const mode = general ? DETECTION_MODES.GENERAL : DETECTION_MODES.TARGETED;

	if (target !== 'local' && target !== 'production') {
		process.stderr.write(`--target must be 'local' or 'production', got: ${target}\n`);
		return 2;
	}

	if (rollbackPath) {
		return runRollback({ rollbackPath, target, outDir, execute });
	}

	if (general && manifestPath) {
		process.stderr.write(
			'[repair] --general and --manifest are mutually exclusive: the manifest pins a\n' +
				'        target-limited cover-curation plan, while --general plans the general\n' +
				'        repairs. Run them as two separate invocations.\n',
		);
		return 2;
	}
	if (apply && !execute) {
		process.stderr.write(
			'[repair] --apply requires --execute. Without --execute this tool is dry-run only;\n' +
				'        nothing is written. Re-run with both flags to perform the repair.\n',
		);
		return 2;
	}
	if (apply && !general && !manifestPath) {
		process.stderr.write(
			'[repair] --apply requires --manifest=<dry-run target-manifest>.json (Issue #1610 audits).\n' +
				'        Apply can only write what a reviewed dry-run pinned: the manifest (schema v2)\n' +
				'        records the environment, the committed snapshot digest, and every target\u2019s\n' +
				'        exact expected statements + old/new values. Run the dry-run first, review\n' +
				'        target-manifest-*.json, then re-run with --apply --execute --manifest=<path>.\n',
		);
		return 2;
	}
	if (manifestPath && !apply) {
		process.stderr.write(
			'[repair] --manifest only matters for --apply; ignoring it for the dry-run.\n',
		);
	}
	if (manifestPath && !existsSync(manifestPath)) {
		process.stderr.write(`[repair] --manifest not found: ${manifestPath}\n`);
		return 2;
	}

	let manifest;
	if (manifestPath) {
		try {
			manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
		} catch (error) {
			process.stderr.write(`[repair] --manifest is not readable JSON: ${error.message}\n`);
			return 2;
		}
	}

	const { detection, snapshotDigest, rows } = runDetection(target, {
		pinnedManifest: manifest,
		mode,
	});
	const drifted = (detection.targets ?? []).filter((t) => t.reason === 'current-drift');
	if (apply && drifted.length > 0) {
		for (const t of drifted) {
			process.stderr.write(
				`[repair] REFUSED (current-drift) ${t.slug}: zero changes for this target\n`,
			);
			for (const item of t.drift) process.stderr.write(`[repair]   - ${item}\n`);
		}
	}
	const ts = stamp();
	if (apply && drifted.length) return 1;
	const artifacts = writeArtifacts(outDir, target, detection, ts, { mode, snapshotDigest, rows });

	process.stdout.write(renderMarkdownReport({ target, ...detection }));
	const modeNote = general
		? ''
		: ' (target-limited cover curation; general repairs are out of scope here)';
	process.stdout.write(
		`[repair] mode: ${mode}${modeNote}\n` +
			`[repair] ${detection.repairs.length} repairable violation(s), ` +
			`${detection.manualFindings.length} manual finding(s), ` +
			`${(detection.outOfScopeFindings ?? []).length} out-of-scope finding(s) ` +
			`(${artifacts.statements.length} statement(s)).\n` +
			`[repair] curation targets: apply=${(detection.targets ?? []).filter((t) => t.status === 'apply').length} ` +
			`in-sync=${(detection.targets ?? []).filter((t) => t.status === 'in-sync').length} ` +
			`no-change=${(detection.targets ?? []).filter((t) => t.status === 'no-change').length}\n` +
			`[repair] artifacts: ${artifacts.jsonPath}\n` +
			`[repair] pinned manifest: ${artifacts.manifestPath ?? '(general mode: no manifest)'}\n`,
	);

	if (detection.repairs.length === 0) {
		if (apply && !general) {
			const check = validateTargetManifest({ manifest, target, snapshotDigest });
			if (
				!check.ok ||
				!verifyPlanAgainstManifest({ manifest, targets: detection.targets ?? [], repairs: [] }).ok
			)
				return 1;
		}
		process.stdout.write('[repair] no changes planned for this mode.\n');
		return detection.manualFindings.length > 0 ? 1 : 0;
	}

	if (!apply) {
		const nextStep = general
			? '        --general --apply --execute.\n'
			: '        --apply --execute --manifest=<target-manifest-*.json> (and --target=production for production).\n';
		process.stdout.write(
			`[repair] DRY-RUN: no writes performed. Review the diff, then re-run with\n${nextStep}`,
		);
		return 1;
	}

	// --- apply -----------------------------------------------------------
	// Targeted mode: re-validate the manifest against THIS run before
	// anything else happens (Issue #1610 second audit, finding 2).
	let validatedManifest = null;
	if (!general) {
		const validation = validateTargetManifest({ manifest, target, snapshotDigest });
		if (!validation.ok) {
			process.stderr.write(
				`[repair] REFUSED: manifest validation failed (fail closed):\n${validation.problems.map((p) => `  - ${p}`).join('\n')}\n`,
			);
			return 1;
		}
		// Cross-check the LIVE plan against the pinned plan (findings 2+3):
		// per-slug exact statement sets, no no-change→apply conversion, no
		// unplanned slug.
		const planCheck = verifyPlanAgainstManifest({
			manifest,
			targets: detection.targets ?? [],
			repairs: detection.repairs,
		});
		if (!planCheck.ok) {
			process.stderr.write(
				`[repair] REFUSED: the live plan does not match the reviewed manifest (fail closed):\n${planCheck.problems.map((p) => `  - ${p}`).join('\n')}\n`,
			);
			return 1;
		}
		validatedManifest = manifest;
	}

	if (target === 'production') {
		process.stderr.write(
			'[repair] WARNING: applying UPDATE statements to PRODUCTION D1.\n' +
				'        This requires operator credentials and owner authorization\n' +
				'        (docs/runbook/data/portfolio-d1-repair.md §2). Continuing because\n' +
				'        --apply --execute were both passed explicitly.\n',
		);
	}

	// The executed changes are the REVIEWED ones (the manifest's
	// expectedChanges in targeted mode; the plan's own structured
	// changes in general mode) — never a re-derivation.
	const plannedChanges = general
		? detection.repairs.flatMap((r) => r.changes ?? [])
		: (detection.targets ?? [])
				.filter((t) => t.status === CURATION_TARGET_STATUS.APPLY)
				.flatMap((t) => t.changes ?? []);
	if (plannedChanges.length !== artifacts.statements.length) {
		process.stderr.write(
			`[repair] REFUSED: ${plannedChanges.length} structured change(s) for ${artifacts.statements.length} statement(s) — refusing an unverifiable write.\n`,
		);
		return 1;
	}
	// Self-check: every guarded statement must parse back to exactly the
	// change it guards (the execution artifact is derived, not trusted).
	for (const [index, statement] of plannedChanges.map(buildGuardedUpdate).entries()) {
		const parsed = parseUpdateStatement(statement);
		const change = plannedChanges[index];
		const matches =
			parsed &&
			parsed.table === change.table &&
			parsed.where.column === 'id' &&
			parsed.where.value === change.id &&
			parsed.set.length === 1 &&
			parsed.set[0].column === change.column &&
			parsed.set[0].value === change.to &&
			parsed.where.guards.length === 1 &&
			parsed.where.guards[0].column === change.column &&
			(change.from === null || change.from === undefined
				? parsed.where.guards[0].value === null
				: parsed.where.guards[0].value === change.from);
		if (!matches) {
			process.stderr.write(
				`[repair] REFUSED: guarded statement ${index} does not round-trip to its planned change — failing closed.\n`,
			);
			return 1;
		}
	}

	const receipt = buildRepairReceipt({ target, snapshotDigest, rows, changes: plannedChanges });
	const snapshotPath = join(outDir, `snapshot-${ts}.json`);
	const expectedCovers = general
		? []
		: Object.values(validatedManifest.targets)
				.filter((entry) => entry.status === CURATION_TARGET_STATUS.APPLY)
				.map((entry) => ({ slug: entry.slug, expectedCover: entry.expectedCover }));
	// Keep the recovery information on disk before calling the driver.
	// Only a verified execution earns a rollback receipt.
	const pending = join(outDir, `pending-${ts}.json`);
	writeFileSync(pending, `${JSON.stringify({ pending: receipt }, null, '\t')}\n`, {
		mode: 0o600,
		flag: 'wx',
	});
	try {
		verifyExecution({
			batchPath: artifacts.batchPath,
			target,
			statements: artifacts.guardedStatements,
			changes: plannedChanges,
			expectedCovers,
		});
		writeFileSync(snapshotPath, `${JSON.stringify(receipt, null, '\t')}\n`, {
			mode: 0o600,
			flag: 'wx',
		});
	} catch {
		process.stderr.write(
			`[repair] execution or verification failed. Check all three portfolio tables before retrying. Recovery record: ${pending}\n`,
		);
		return 1;
	}
	process.stdout.write(
		`[repair] verified ${plannedChanges.length} changed cells across the three portfolio tables.\n[repair] rollback receipt: ${snapshotPath}\n`,
	);
	return 0;
}

function runRollback({ rollbackPath, target, outDir, execute }) {
	const receipt = JSON.parse(readFileSync(rollbackPath, 'utf8'));
	const statements = buildRollbackStatements(receipt, {
		target,
		snapshotDigest: sha256Hex(readFileSync(snapshotPath())),
	});
	const changes = inverseChanges(receipt.changes);
	const before = captureFullSnapshot(target);
	if (JSON.stringify(buildGuardedBatch(changes, before)) !== JSON.stringify(statements)) {
		throw new Error('rollback no longer matches the applied portfolio state');
	}
	process.stdout.write(`[repair] rollback of ${changes.length} cells in ${target} requested.\n`);
	if (!execute) {
		process.stdout.write('[repair] DRY-RUN: no changes written.\n');
		return 1;
	}
	mkdirSync(outDir, { recursive: true });
	const batchPath = join(outDir, `rollback-${stamp()}.batch.json`);
	writeFileSync(
		batchPath,
		`${JSON.stringify(
			statements.map((sql) => ({ sql, params: [] })),
			null,
			'\t',
		)}\n`,
		{ mode: 0o600, flag: 'wx' },
	);
	try {
		verifyExecution({ batchPath, target, statements, changes });
	} catch {
		process.stderr.write(
			'[repair] rollback failed or could not be verified. Inspect all three portfolio tables.\n',
		);
		return 1;
	}
	process.stdout.write('[repair] rollback verified.\n');
	return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
	main()
		.then((code) => {
			process.exitCode = code;
		})
		.catch((error) => {
			// Fail closed: a D1 read/write failure (missing
			// CLOUDFLARE_D1_API_TOKEN, unreachable local state, cf error)
			// surfaces as a clean message, never a partial write — apply
			// snapshots before executing and reports the snapshot path on
			// failure.
			process.stderr.write(`[repair] ${error.message}\n`);
			process.exitCode = 2;
		});
}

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
 *        `scripts/seed/path-a.mjs`, `scripts/sync/portfolio-notion.mjs`)
 *        create rows and stay the ONLY way to fill `cover-row-missing`
 *        gaps; neither side imports the other
 *        (`portfolio-d1.boundaries.test.mjs` pins this).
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
 *   node scripts/repair/portfolio-d1.mjs --apply --execute --manifest=<target-manifest.json> [--target=…]
 *   node scripts/repair/portfolio-d1.mjs --rollback=<snapshot.json> [--execute]
 *
 * Modes:
 *   default            DRY-RUN. Read-only. Prints the diff report and
 *                      writes `repair-report.{json,md}` and the pinned
 *                      `target-manifest-<stamp>.json` under `--out-dir`
 *                      (default `.tmp/portfolio-d1-repair/`).
 *   --apply            Requires --execute AND --manifest as well;
 *                      without either it exits 2. With all: re-checks
 *                      every target against the manifest pins (drifted
 *                      targets are refused, zero changes), snapshots
 *                      every touched row, writes the forward batch +
 *                      rollback SQL, executes the batch through
 *                      `scripts/d1/driver.mjs#executeBatch` (the same
 *                      production write gate every other mutation
 *                      uses), then re-runs detection as a post-check.
 *   --rollback=<file>  Reads a snapshot written by --apply and emits
 *                      the compensating UPDATEs. Dry-run by default;
 *                      --execute performs the write.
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
import { executeBatch, queryRows } from '../d1/driver.mjs';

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
 * @returns {{
 *   repairs: Array<object>,
 *   manualFindings: Array<object>,
 *   targets: Array<object>,
 * }}
 *
 * Repair entries carry `statements` — UPDATE-only SQL, one per changed
 * column/row. `current`/`proposed` are report summaries, not the full
 * payload. `targets` is the explicit cover-curation target manifest
 * (one entry per snapshot record), the auditable answer to "WHAT will
 * this plan touch, and what does it deliberately NOT touch".
 */
export function detectPortfolioViolations({ projects, links, media, snapshot, pinnedManifest }) {
	const repairs = [];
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
			repairs.push({
				kind: 'facet-derived-role',
				table: 'portfolio_project',
				rowId: project.id,
				slug,
				current: { role: project.role, digest: valueDigest(project.role) },
				proposed: { role: '' },
				rationale:
					'Issue #813: a facet-kind label is not a recorded role; "" is the documented "no role recorded" encoding.',
				statements: [`UPDATE portfolio_project SET role = '' WHERE id = ${sqlLiteral(project.id)}`],
			});
		}

		// --- Repairable: facets column ----------------------------------
		// Verify's scope is EVERY portfolio_project row (draft included):
		// a malformed facets value is malformed regardless of visibility.
		const facetsRepair = planFacetsRepair(project);
		if (facetsRepair) repairs.push(facetsRepair);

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
			repairs.push({
				kind: 'duplicate-cover-media',
				table: 'portfolio_media',
				rowId: demoted.id,
				slug: project?.slug ?? projectId,
				current: { is_cover: 1, display_order: demoted.display_order ?? 0 },
				proposed: { is_cover: 0 },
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
	// function without one) keep their exact behaviour.
	if (snapshot) {
		const curation = planCoverCurationRepairs({ projects, media, snapshot, pinnedManifest });
		repairs.push(...curation.repairs);
		manualFindings.push(...curation.manualFindings);
		targets.push(...curation.targets);
	}

	return { repairs, manualFindings, targets };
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
				changes.push({ r2_key: row.r2_key, column: 'is_cover', from: 1, to: 0 });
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
			changes.push({ r2_key: winner.r2_key, column: 'is_cover', from: 0, to: 1 });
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

/** Value of a `WHERE id = <literal>` right-hand side, or null. */
export function whereClauseId(statement) {
	const match = statement.match(/\bWHERE\s+id\s*=\s*('(?:[^']|'')*'|[0-9]+)\s*$/i);
	if (!match) return null;
	const literal = match[1];
	if (literal.startsWith("'")) return literal.slice(1, -1).replaceAll("''", "'");
	return Number(literal);
}

/**
 * Mechanically verify that a generated cover-curation plan only ever
 * touches rows pinned by `apply` targets (Issue #1610 re-audit, negative
 * test (c) — the check runs in production dry-run/apply too, not only in
 * the unit suite).
 */
export function verifyCoverCurationPlan({ targets, repairs }) {
	const problems = [];
	const writableIds = new Set();
	for (const target of targets) {
		if (target.status !== CURATION_TARGET_STATUS.APPLY) continue;
		for (const row of target.pinnedRows) writableIds.add(row.id);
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
		const target = targets.find((t) => t.slug === repair.slug);
		if (!target || target.status !== CURATION_TARGET_STATUS.APPLY) {
			problems.push(`cover-curation repair for ${repair.slug} has no apply target`);
			continue;
		}
		for (const statement of repair.statements) {
			const id = whereClauseId(statement);
			if (id === null) problems.push(`unparseable WHERE id clause: ${statement}`);
			else if (!writableIds.has(id))
				problems.push(`statement touches a row outside the apply targets: ${statement}`);
		}
	}
	return { ok: problems.length === 0, problems };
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
 * Build the compensating UPDATEs for a snapshot document produced by
 * `writeSnapshot`. Pure — the rollback path is testable without D1.
 */
export function buildRollbackStatements(snapshot) {
	const statements = [];
	for (const entry of snapshot.rows ?? []) {
		const cols = SNAPSHOT_COLUMNS[entry.table];
		if (!cols) continue;
		const setClause = cols
			.filter((col) => col !== 'id')
			.map((col) => `${col} = ${sqlLiteral(entry.values[col] ?? null)}`)
			.join(', ');
		statements.push(
			`UPDATE ${entry.table} SET ${setClause} WHERE id = ${sqlLiteral(entry.values.id)}`,
		);
	}
	return statements;
}

/** Render the human-readable markdown diff report. */
export function renderMarkdownReport({ target, repairs, manualFindings, targets }) {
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

function parseArg(set, name) {
	for (const arg of set) {
		if (arg.startsWith(`${name}=`)) return arg.slice(name.length + 1);
	}
	return null;
}

function loadRows(target) {
	// Same read surface as scripts/verify/portfolio.mjs: `scripts/d1/driver.mjs#queryRows`,
	// which enforces the canonical identity and the D1-scoped credential.
	return {
		projects: queryRows('SELECT * FROM portfolio_project', { target }),
		links: queryRows('SELECT * FROM portfolio_link', { target }),
		media: queryRows('SELECT * FROM portfolio_media', { target }),
	};
}

function runDetection(target, { pinnedManifest } = {}) {
	const { projects, links, media } = loadRows(target);
	const snapshot = JSON.parse(readFileSync(snapshotPath(), 'utf8'));
	return detectPortfolioViolations({ projects, links, media, snapshot, pinnedManifest });
}

/** The committed, owner-reviewed Notion snapshot (ADR-0018 §2.1). */
function snapshotPath() {
	return resolve(root, 'src', 'portfolio', 'notion', 'snapshot.json');
}

function writeArtifacts(outDir, target, detection, stamp) {
	// Fail-closed gate BEFORE any artifact is written: the plan's
	// statements must mechanically resolve to pinned rows of `apply`
	// targets only (Issue #1610 re-audit, negative test (c)).
	const verification = verifyCoverCurationPlan({
		targets: detection.targets ?? [],
		repairs: detection.repairs,
	});
	if (!verification.ok) {
		throw new Error(
			`cover-curation plan verification failed — refusing to write artifacts:\n${verification.problems.map((p) => `  - ${p}`).join('\n')}`,
		);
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
		version: 2,
		target,
		generatedAt: new Date().toISOString(),
		summary: {
			repairCount: detection.repairs.length,
			statementCount: detection.repairs.reduce((n, r) => n + r.statements.length, 0),
			manualCount: detection.manualFindings.length,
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
	};
	writeFileSync(jsonPath, `${JSON.stringify(document, null, '\t')}\n`, { mode: 0o600 });
	writeFileSync(mdPath, renderMarkdownReport({ target, ...detection }), { mode: 0o600 });
	// The pinned manifest an --apply run must reference: it fixes the
	// current D1 state this plan was reviewed against. Apply re-checks
	// every target against these pins and refuses drifted ones.
	const pinnedManifest = {
		version: 1,
		generatedFrom: jsonPath,
		targets: Object.fromEntries(
			curationTargets.map((t) => [
				t.slug,
				{
					status: t.status,
					currentCover: t.currentCover,
					expectedCover: t.expectedCover,
					pinnedRows: t.pinnedRows,
				},
			]),
		),
	};
	writeFileSync(manifestPath, `${JSON.stringify(pinnedManifest, null, '\t')}\n`, { mode: 0o600 });
	const statements = detection.repairs.flatMap((r) => r.statements);
	writeFileSync(sqlPath, `${statements.join(';\n')}\n`, { mode: 0o600 });
	writeFileSync(
		batchPath,
		`${JSON.stringify(
			statements.map((sql) => ({ sql, params: [] })),
			null,
			'\t',
		)}\n`,
		{ mode: 0o600 },
	);
	return { jsonPath, mdPath, sqlPath, batchPath, manifestPath, statements };
}

/**
 * Read the current values of every column a repair touches, for every
 * affected row. Runs immediately before apply so the snapshot reflects
 * the database as it is NOW, not as the diff saw it.
 */
function captureSnapshot(target, repairs, stamp) {
	const selects = snapshotSelectStatement(repairs);
	const rows = [];
	for (const sql of selects) {
		for (const row of queryRows(sql, { target })) {
			rows.push({
				table: sql.includes('portfolio_media') ? 'portfolio_media' : 'portfolio_project',
				values: row,
			});
		}
	}
	return {
		version: 1,
		createdAt: new Date().toISOString(),
		stamp,
		rows,
	};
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
	const rollbackPath = parseArg(args, '--rollback');
	const manifestPath = parseArg(args, '--manifest');

	if (target !== 'local' && target !== 'production') {
		process.stderr.write(`--target must be 'local' or 'production', got: ${target}\n`);
		return 2;
	}

	if (rollbackPath) {
		return runRollback({ rollbackPath, target, outDir, execute });
	}

	if (apply && !manifestPath) {
		process.stderr.write(
			'[repair] --apply requires --manifest=<dry-run target-manifest>.json (Issue #1610 re-audit).\n' +
				'        Apply can only write what a reviewed dry-run pinned: the manifest pins every\n' +
				"        target's current D1 state, and any target that has drifted since the reviewed\n" +
				'        dry-run is refused (zero changes) and reported. Run the dry-run first, review\n' +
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

	if (apply && !execute) {
		process.stderr.write(
			'[repair] --apply requires --execute. Without --execute this tool is dry-run only;\n' +
				'        nothing is written. Re-run with both flags to perform the repair.\n',
		);
		return 2;
	}

	const pinnedManifest = manifestPath ? JSON.parse(readFileSync(manifestPath, 'utf8')) : undefined;
	const detection = runDetection(target, { pinnedManifest });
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
	const artifacts = writeArtifacts(outDir, target, detection, ts);

	process.stdout.write(renderMarkdownReport({ target, ...detection }));
	process.stdout.write(
		`[repair] ${detection.repairs.length} repairable violation(s), ` +
			`${detection.manualFindings.length} manual finding(s) ` +
			`(${artifacts.statements.length} statement(s)).\n` +
			`[repair] curation targets: apply=${(detection.targets ?? []).filter((t) => t.status === 'apply').length} ` +
			`in-sync=${(detection.targets ?? []).filter((t) => t.status === 'in-sync').length} ` +
			`no-change=${(detection.targets ?? []).filter((t) => t.status === 'no-change').length}\n` +
			`[repair] artifacts: ${artifacts.jsonPath}\n` +
			`[repair] pinned manifest: ${artifacts.manifestPath}\n`,
	);

	if (detection.repairs.length === 0) {
		process.stdout.write('[repair] nothing to repair — storage contract holds.\n');
		return detection.manualFindings.length > 0 ? 1 : 0;
	}

	if (!apply) {
		process.stdout.write(
			'[repair] DRY-RUN: no writes performed. Review the diff, then re-run with\n' +
				'        --apply --execute (and --target=production for production).\n',
		);
		return 1;
	}

	// --- apply -----------------------------------------------------------
	if (target === 'production') {
		process.stderr.write(
			'[repair] WARNING: applying UPDATE statements to PRODUCTION D1.\n' +
				'        This requires operator credentials and owner authorization\n' +
				'        (docs/runbook/data/portfolio-d1-repair.md §2). Continuing because\n' +
				'        --apply --execute were both passed explicitly.\n',
		);
	}

	const snapshotDoc = captureSnapshot(target, detection.repairs, ts);
	const snapshotPath = join(outDir, `snapshot-${ts}.json`);
	const rollbackSqlPath = join(outDir, `rollback-${ts}.sql`);
	writeFileSync(snapshotPath, `${JSON.stringify(snapshotDoc, null, '\t')}\n`, { mode: 0o600 });
	const rollbackStatements = buildRollbackStatements(snapshotDoc);
	writeFileSync(rollbackSqlPath, `${rollbackStatements.join(';\n')}\n`, { mode: 0o600 });
	process.stdout.write(
		`[repair] snapshot written: ${snapshotPath}\n` +
			`[repair] rollback SQL:     ${rollbackSqlPath}\n`,
	);

	try {
		executeBatch(artifacts.batchPath, { target, execute: true });
	} catch (error) {
		process.stderr.write(`[repair] apply failed: ${error.message}\n`);
		process.stderr.write(
			`[repair] snapshot preserved at ${snapshotPath} — use --rollback to compensate.\n`,
		);
		return 1;
	}

	// Post-check: the same detection (same manifest pins) must now report
	// zero repairs — drift-refused targets stay refused, so a clean
	// post-check means every target that WAS writable is now in sync.
	const after = runDetection(target, { pinnedManifest });
	if (after.repairs.length > 0) {
		process.stderr.write(
			`[repair] POST-CHECK FAILED: ${after.repairs.length} violation(s) remain after apply.\n` +
				`        Snapshot: ${snapshotPath}\n`,
		);
		return 1;
	}
	process.stdout.write(
		`[repair] applied ${artifacts.statements.length} statement(s); post-check clean.\n` +
			`[repair] rollback if needed: node scripts/repair/portfolio-d1.mjs --rollback=${snapshotPath} --execute\n`,
	);
	return after.manualFindings.length > 0 ? 1 : 0;
}

function runRollback({ rollbackPath, target, outDir, execute }) {
	if (!existsSync(rollbackPath)) {
		process.stderr.write(`[repair] rollback snapshot not found: ${rollbackPath}\n`);
		return 2;
	}
	const snapshotDoc = JSON.parse(readFileSync(rollbackPath, 'utf8'));
	const statements = buildRollbackStatements(snapshotDoc);
	if (statements.length === 0) {
		process.stderr.write('[repair] snapshot contains no rows — nothing to roll back.\n');
		return 2;
	}
	const ts = stamp();
	mkdirSync(outDir, { recursive: true });
	const batchPath = join(outDir, `rollback-${ts}.batch.json`);
	writeFileSync(
		batchPath,
		`${JSON.stringify(
			statements.map((sql) => ({ sql, params: [] })),
			null,
			'\t',
		)}\n`,
		{ mode: 0o600 },
	);
	process.stdout.write(
		`[repair] rollback: ${statements.length} compensating UPDATE(s) from ${rollbackPath}\n${statements.map((s) => `  ${s}`).join('\n')}\n`,
	);
	if (!execute) {
		process.stdout.write('[repair] DRY-RUN: pass --execute to perform the rollback write.\n');
		return 1;
	}
	if (target === 'production') {
		process.stderr.write(
			'[repair] WARNING: rolling back PRODUCTION D1 — operator credentials and owner\n' +
				'        authorization required (docs/runbook/data/portfolio-d1-repair.md).\n',
		);
	}
	try {
		executeBatch(batchPath, { target, execute: true });
	} catch (error) {
		process.stderr.write(`[repair] rollback failed: ${error.message}\n`);
		return 1;
	}
	process.stdout.write('[repair] rollback applied.\n');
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

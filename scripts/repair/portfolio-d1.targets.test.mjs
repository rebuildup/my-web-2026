import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { describe, it } from 'node:test';
import {
	CURATION_NO_CHANGE_REASONS,
	CURATION_TARGET_STATUS,
	detectPortfolioViolations,
	manifestDrift,
	planCoverCurationRepairs,
	verifyCoverCurationPlan,
	whereClauseId,
} from './portfolio-d1.mjs';

/**
 * Target-manifest and fail-closed coverage for the cover-curation
 * planner (Issue #1610 re-audit, comment 7978592552).
 *
 * What class of defect this catches
 * ---------------------------------
 * The pre-re-audit planner scanned EVERY snapshot record and kept
 * planning demotions / display_order rewrites even when the curated
 * cover row was missing, ambiguous (multi-cover) or duplicated in D1,
 * picking "any lowest id" for duplicates. A 24-repair / 126-statement
 * report therefore proved nothing about TARGETING. These tests pin the
 * opposite contract:
 *
 *   * every snapshot record appears in the manifest with an explicit
 *     status, reason, current cover and expected cover;
 *   * missing / multi / duplicate / drifted / undecided targets emit
 *     ZERO statements;
 *   * a simulated apply leaves every non-target row — in particular
 *     every non-target slug's cover — bit-for-bit unchanged;
 *   * the mechanical `verifyCoverCurationPlan` check refuses any
 *     statement whose WHERE id falls outside the apply targets' pinned
 *     rows (this same check gates dry-run/apply artifact writing).
 *
 * Pure fixtures: no D1, no credentials, no filesystem.
 */

function project(overrides = {}) {
	return {
		id: 'legacy_demo',
		slug: 'demo',
		title: 'Demo',
		summary: 'A demo project',
		role: '',
		period_start: 1700000000000,
		period_end: null,
		facets: '["develop"]',
		technologies: '[]',
		visibility: 'public',
		status: 'published',
		...overrides,
	};
}

function mediaRow(overrides = {}) {
	return {
		id: 'media_1',
		project_id: 'legacy_demo',
		r2_key: 'portfolio/demo/cover.webp',
		alt: 'cover',
		is_cover: 0,
		display_order: 0,
		...overrides,
	};
}

const SNAPSHOT = {
	records: [
		{
			slug: 'demo',
			media: [
				{ r2Key: 'portfolio/demo/new-cover.webp', isCover: true, displayOrder: 0 },
				{ r2Key: 'portfolio/demo/cover.webp', isCover: false, displayOrder: 1 },
			],
		},
	],
};

/**
 * Simulate the apply of generated statements against fixture rows —
 * supports exactly the two UPDATE shapes the planner emits. Returns a
 * NEW array; the input is never mutated.
 */
function simulateApply(mediaRows, statements) {
	const rows = mediaRows.map((r) => ({ ...r }));
	for (const statement of statements) {
		const set = statement.match(
			/^UPDATE portfolio_media SET (is_cover|display_order) = (\S+) WHERE id = (.+)$/,
		);
		assert.ok(set, `unsupported statement shape: ${statement}`);
		const [, column, rawValue, rawId] = set;
		const id = rawId.startsWith("'") ? rawId.slice(1, -1).replaceAll("''", "'") : Number(rawId);
		const row = rows.find((r) => r.id === id);
		assert.ok(row, `statement targets unknown row id: ${statement}`);
		row[column] = Number(rawValue);
	}
	return rows;
}

function rowDigest(rows) {
	const canonical = [...rows]
		.sort((a, b) => String(a.id).localeCompare(String(b.id)))
		.map((r) => JSON.stringify([r.id, r.project_id, r.r2_key, r.is_cover, r.display_order]))
		.join('\n');
	return createHash('sha256').update(canonical).digest('hex');
}

describe('cover-curation target manifest — explicit enumeration', () => {
	it('emits one manifest entry per snapshot record with current and expected cover', () => {
		const { targets } = planCoverCurationRepairs({
			projects: [project()],
			media: [
				mediaRow({ id: 'm_old', is_cover: 1, display_order: 0 }),
				mediaRow({ id: 'm_new', r2_key: 'portfolio/demo/new-cover.webp', display_order: 1 }),
			],
			snapshot: SNAPSHOT,
		});
		assert.equal(targets.length, 1);
		const target = targets[0];
		assert.equal(target.status, CURATION_TARGET_STATUS.APPLY);
		assert.equal(target.reason, null);
		assert.equal(target.currentCover, 'portfolio/demo/cover.webp');
		assert.equal(target.expectedCover, 'portfolio/demo/new-cover.webp');
		assert.deepEqual(
			target.pinnedRows.map((r) => r.id),
			['m_new', 'm_old'],
		);
		for (const row of target.pinnedRows) {
			assert.deepEqual(Object.keys(row).sort(), ['display_order', 'id', 'is_cover', 'r2_key']);
		}
	});

	it('classifies snapshot-only and coverless records instead of silently skipping them', () => {
		const { targets } = planCoverCurationRepairs({
			projects: [project(), project({ id: 'p_empty', slug: 'demo-empty' })],
			media: [mediaRow({ id: 'm_old', is_cover: 1 })],
			snapshot: {
				records: [
					{
						slug: 'demo',
						media: [{ r2Key: 'portfolio/demo/cover.webp', isCover: false, displayOrder: 1 }],
					},
					{ slug: 'cms-only-slug', media: [{ r2Key: 'x', isCover: true, displayOrder: 0 }] },
					{ slug: 'demo-empty', media: [] },
				],
			},
		});
		assert.deepEqual(
			targets.map((t) => [t.slug, t.status, t.reason]),
			[
				['demo', 'no-change', 'no-curated-cover'],
				['cms-only-slug', 'no-change', 'cms-only'],
				['demo-empty', 'no-change', 'no-curated-media'],
			],
		);
	});

	it('keeps the no-change reason vocabulary closed', () => {
		// A new reason must extend this frozen list explicitly — a report
		// category nobody pinned is a report category nobody reviewed.
		assert.deepEqual(
			[...CURATION_NO_CHANGE_REASONS],
			[
				'cms-only',
				'no-curated-media',
				'no-curated-cover',
				'snapshot-multi-cover',
				'cover-row-missing',
				'duplicate-r2-key',
				'current-drift',
			],
		);
	});
});

describe('negative tests — non-target rows are invariant (re-audit acceptance)', () => {
	const TARGETED = [
		project({ id: 'p_target', slug: 'demo' }),
		project({ id: 'p_other', slug: 'other-project' }),
	];
	const MEDIA = [
		mediaRow({
			id: 'm_old',
			project_id: 'p_target',
			r2_key: 'portfolio/demo/cover.webp',
			is_cover: 1,
			display_order: 0,
		}),
		mediaRow({
			id: 'm_new',
			project_id: 'p_target',
			r2_key: 'portfolio/demo/new-cover.webp',
			is_cover: 0,
			display_order: 1,
		}),
		mediaRow({
			id: 'o_1',
			project_id: 'p_other',
			r2_key: 'portfolio/other/a.webp',
			is_cover: 1,
			display_order: 0,
		}),
		mediaRow({
			id: 'o_2',
			project_id: 'p_other',
			r2_key: 'portfolio/other/b.webp',
			is_cover: 0,
			display_order: 1,
		}),
	];

	function planAgainst(pinnedManifest) {
		return detectPortfolioViolations({
			projects: TARGETED,
			links: [],
			media: MEDIA,
			snapshot: SNAPSHOT,
			pinnedManifest,
		});
	}

	it('(a) applying the plan leaves every non-target media row byte-identical', () => {
		const { repairs } = planAgainst();
		const allStatements = repairs.flatMap((r) => r.statements);
		assert.ok(allStatements.length > 0, 'fixture must actually plan statements');
		const before = MEDIA;
		const after = simulateApply(MEDIA, allStatements);
		const touchedIds = new Set(allStatements.map((s) => s.match(/WHERE id = '([^']+)'/)[1]));
		const untouchedBefore = before.filter((r) => !touchedIds.has(r.id));
		const untouchedAfter = after.filter((r) => !touchedIds.has(r.id));
		assert.equal(rowDigest(untouchedBefore), rowDigest(untouchedAfter));
		// and every untouched row belongs to the NON-target project — the
		// target project's rows are exactly the changed ones
		for (const row of untouchedBefore) assert.equal(row.project_id, 'p_other');
	});

	it('(b) a non-target slug keeps its cover after the apply', () => {
		const { repairs } = planAgainst();
		const after = simulateApply(
			MEDIA,
			repairs.flatMap((r) => r.statements),
		);
		const otherCover = after.filter((r) => r.project_id === 'p_other' && r.is_cover === 1);
		assert.deepEqual(
			otherCover.map((r) => [r.id, r.r2_key]),
			[['o_1', 'portfolio/other/a.webp']],
		);
	});

	it('(c) verifyCoverCurationPlan passes the generated plan and refuses a foreign-row statement', () => {
		const detection = planAgainst();
		const clean = verifyCoverCurationPlan(detection);
		assert.deepEqual(clean.problems, []);
		assert.equal(clean.ok, true);

		const tampered = {
			targets: detection.targets,
			repairs: [
				...detection.repairs,
				{
					kind: 'cover-curation',
					table: 'portfolio_media',
					rowId: 'p_target',
					slug: 'demo',
					current: {},
					proposed: {},
					rationale: 'smuggled write',
					statements: ["UPDATE portfolio_media SET is_cover = 0 WHERE id = 'o_1'"],
				},
			],
		};
		const dirty = verifyCoverCurationPlan(tampered);
		assert.equal(dirty.ok, false);
		assert.equal(dirty.problems.length, 1);
		assert.ok(dirty.problems[0].includes("WHERE id = 'o_1'"));
	});

	it('(c) a no-change target can never carry statements', () => {
		const detection = detectPortfolioViolations({
			projects: [project({ id: 'p_dup', slug: 'demo' })],
			links: [],
			media: [
				mediaRow({
					id: 'm_a',
					project_id: 'p_dup',
					r2_key: 'portfolio/demo/new-cover.webp',
					is_cover: 1,
				}),
				mediaRow({
					id: 'm_b',
					project_id: 'p_dup',
					r2_key: 'portfolio/demo/new-cover.webp',
					is_cover: 0,
				}),
			],
			snapshot: SNAPSHOT,
		});
		assert.equal(detection.targets[0].status, 'no-change');
		const check = verifyCoverCurationPlan(detection);
		assert.equal(check.ok, true);
	});
});

describe('negative tests — pinned-manifest drift refuses the target', () => {
	it('a drifted current cover yields zero statements for the slug', () => {
		const pinnedManifest = {
			version: 1,
			targets: {
				demo: {
					status: 'apply',
					currentCover: 'portfolio/demo/expected-old.webp', // live: cover.webp
					expectedCover: 'portfolio/demo/new-cover.webp',
					pinnedRows: [
						{ id: 'm_old', r2_key: 'portfolio/demo/cover.webp', is_cover: 1, display_order: 0 },
						{ id: 'm_new', r2_key: 'portfolio/demo/new-cover.webp', is_cover: 0, display_order: 1 },
					],
				},
			},
		};
		const { repairs, targets } = detectPortfolioViolations({
			projects: [project()],
			links: [],
			media: [
				mediaRow({ id: 'm_old', is_cover: 1, display_order: 0 }),
				mediaRow({ id: 'm_new', r2_key: 'portfolio/demo/new-cover.webp', display_order: 1 }),
			],
			snapshot: SNAPSHOT,
			pinnedManifest,
		});
		assert.equal(repairs.length, 0);
		assert.equal(targets[0].status, 'no-change');
		assert.equal(targets[0].reason, 'current-drift');
		assert.deepEqual(targets[0].statements, []);
		assert.ok(targets[0].drift.some((d) => d.includes('current cover drifted')));
	});

	it('row-level drift (value or existence) is reported per row', () => {
		const pin = {
			status: 'apply',
			currentCover: 'portfolio/demo/cover.webp',
			expectedCover: 'portfolio/demo/new-cover.webp',
			pinnedRows: [
				{ id: 'm_old', r2_key: 'portfolio/demo/cover.webp', is_cover: 1, display_order: 0 },
				{ id: 'm_gone', r2_key: 'portfolio/demo/deleted.webp', is_cover: 0, display_order: 2 },
			],
		};
		const drift = manifestDrift({
			slug: 'demo',
			pin,
			rows: [
				mediaRow({ id: 'm_old', is_cover: 1, display_order: 5 }), // display_order drifted
				mediaRow({ id: 'm_arrived', r2_key: 'portfolio/demo/new.webp', is_cover: 0 }), // unpinned
			],
			currentCover: 'portfolio/demo/cover.webp',
		});
		assert.ok(drift.some((d) => d.includes('m_old display_order drifted')));
		assert.ok(drift.some((d) => d.includes('pinned row m_gone no longer exists')));
		assert.ok(drift.some((d) => d.includes('unpinned row m_arrived appeared')));
		assert.ok(!drift.some((d) => d.includes('m_old r2_key drifted')));
	});

	it('an unpinned target under a manifest is itself drift (no plan growth)', () => {
		const drift = manifestDrift({
			slug: 'not-reviewed',
			pin: undefined,
			rows: [],
			currentCover: null,
		});
		assert.equal(drift.length, 1);
		assert.ok(drift[0].includes('not pinned by the reviewed manifest'));
	});

	it('a matching pin keeps the apply plan intact', () => {
		const pinnedManifest = {
			version: 1,
			targets: {
				demo: {
					status: 'apply',
					currentCover: 'portfolio/demo/cover.webp',
					expectedCover: 'portfolio/demo/new-cover.webp',
					pinnedRows: [
						{ id: 'm_old', r2_key: 'portfolio/demo/cover.webp', is_cover: 1, display_order: 0 },
						{ id: 'm_new', r2_key: 'portfolio/demo/new-cover.webp', is_cover: 0, display_order: 1 },
					],
				},
			},
		};
		const { repairs, targets } = detectPortfolioViolations({
			projects: [project()],
			links: [],
			media: [
				mediaRow({ id: 'm_old', is_cover: 1, display_order: 0 }),
				mediaRow({ id: 'm_new', r2_key: 'portfolio/demo/new-cover.webp', display_order: 1 }),
			],
			snapshot: SNAPSHOT,
			pinnedManifest,
		});
		assert.equal(targets[0].status, 'apply');
		assert.equal(repairs.length, 1);
		assert.equal(repairs[0].statements.length, 4);
	});
});

describe('whereClauseId / mechanical WHERE scoping', () => {
	it('parses quoted and numeric ids and rejects non-id clauses', () => {
		assert.equal(whereClauseId("UPDATE portfolio_media SET is_cover = 1 WHERE id = 'm_1'"), 'm_1');
		assert.equal(whereClauseId("UPDATE t SET x = 1 WHERE id = 'o''brien'"), "o'brien");
		assert.equal(whereClauseId('UPDATE t SET x = 1 WHERE id = 42'), 42);
		assert.equal(whereClauseId("UPDATE t SET x = 1 WHERE project_id = 'm_1'"), null);
		assert.equal(whereClauseId('UPDATE t SET x = 1'), null);
	});
});

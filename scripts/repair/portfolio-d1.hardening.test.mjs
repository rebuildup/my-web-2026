import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
	CURATION_TARGET_STATUS,
	DETECTION_MODES,
	assertTargetedPlan,
	buildGuardedUpdate,
	buildRepairReceipt,
	buildRollbackStatements,
	buildTargetManifest,
	detectPortfolioViolations,
	parseUpdateStatement,
	planDigestOf,
	validateTargetManifest,
	verifyApplyOutcome,
	verifyBatchCounts,
	verifyCoverCurationPlan,
	verifyPlanAgainstManifest,
	whereClauseId,
} from './portfolio-d1.mjs';

/**
 * Hardening coverage for the Issue #1610 SECOND independent audit
 * (comment 7988653860 — NO-GO on 968208c9b). The four findings and
 * their negative fixtures:
 *
 *   1. mode separation — the general repairs (facet-derived-role /
 *      facets / duplicate-cover-media) never reach the targeted apply
 *      path; a leaked general repair fails closed.
 *   2. manifest schema v2 mandatory — environment, source snapshot
 *      digest, explicit slug+row+column+old+new and a plan digest;
 *      missing / unknown / changed ⇒ refused. A `no-change` pin cannot
 *      be turned into an apply; a snapshot whose digest changed
 *      invalidates the pins.
 *   3. per-slug row-set verification + guarded execution — a statement
 *      against ANOTHER slug's apply row, a foreign column, or a race
 *      between read and write all fail closed.
 *   4. independent post-check — the verdict compares a fresh read
 *      against the pre-write snapshot and demands the diff EQUAL the
 *      planned changes; a half-applied write is never "clean".
 *
 * All fixtures are pure / in-memory. No D1, no credentials.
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
				{ r2Key: 'portfolio/demo/old-cover.webp', isCover: false, displayOrder: 1 },
			],
		},
		{
			slug: 'beta',
			media: [{ r2Key: 'portfolio/beta/new-cover.webp', isCover: true, displayOrder: 0 }],
		},
		{
			// already curated in D1 — an in-sync target
			slug: 'stable',
			media: [{ r2Key: 'portfolio/stable/cover.webp', isCover: true, displayOrder: 0 }],
		},
	],
};

/**
 * The unfixed fixture (audit acceptance (a)): two slugs whose D1 cover
 * still points at the pre-curation row, one in-sync slug, one project
 * carrying LEGACY general violations (facet-derived role, malformed
 * facets) that is not a curation target at all.
 */
function unfixedFixture() {
	const projects = [
		project({ id: 'p_demo', slug: 'demo' }),
		project({ id: 'p_beta', slug: 'beta' }),
		project({ id: 'p_stable', slug: 'stable' }),
		// legacy general violations — NOT in the snapshot, so not a target
		project({
			id: 'p_legacy',
			slug: 'legacy-violations',
			role: 'Development',
			facets: '["bogus"]',
		}),
	];
	const media = [
		// demo: old cover still flagged, new cover present but not flagged
		mediaRow({
			id: 'demo_old',
			project_id: 'p_demo',
			r2_key: 'portfolio/demo/old-cover.webp',
			is_cover: 1,
			display_order: 0,
		}),
		mediaRow({
			id: 'demo_new',
			project_id: 'p_demo',
			r2_key: 'portfolio/demo/new-cover.webp',
			is_cover: 0,
			display_order: 1,
		}),
		// beta: same shape
		mediaRow({
			id: 'beta_old',
			project_id: 'p_beta',
			r2_key: 'portfolio/beta/old-cover.webp',
			is_cover: 1,
			display_order: 0,
		}),
		mediaRow({
			id: 'beta_new',
			project_id: 'p_beta',
			r2_key: 'portfolio/beta/new-cover.webp',
			is_cover: 0,
			display_order: 1,
		}),
		// stable: already correct
		mediaRow({
			id: 'stable_cover',
			project_id: 'p_stable',
			r2_key: 'portfolio/stable/cover.webp',
			is_cover: 1,
			display_order: 0,
		}),
		// the legacy-violations project's cover — must stay untouched
		mediaRow({
			id: 'legacy_cover',
			project_id: 'p_legacy',
			r2_key: 'portfolio/legacy/cover.webp',
			is_cover: 1,
			display_order: 0,
		}),
	];
	return { projects, links: [], media };
}

/** A minimal in-memory executor for the guarded UPDATE shapes. */
function executeGuarded(db, statements) {
	const results = [];
	for (const statement of statements) {
		const parsed = parseUpdateStatement(statement);
		assert.ok(parsed, `fixture executor got an unparseable statement: ${statement}`);
		const table = parsed.table === 'portfolio_project' ? db.projects : db.media;
		const row = table.find((candidate) => candidate.id === parsed.where.value);
		let changes = 0;
		if (row) {
			const guardMatches = parsed.where.guards.every((guard) =>
				guard.value === null
					? row[guard.column] === null || row[guard.column] === undefined
					: String(row[guard.column]) === String(guard.value),
			);
			if (guardMatches) {
				for (const assignment of parsed.set) row[assignment.column] = assignment.value;
				changes = 1;
			}
		}
		results.push({ index: results.length, success: true, changes });
	}
	return results;
}

/** Full-table snapshot in the post-check's { table, values } shape. */
function snapshotOfDb(db) {
	return [
		...db.projects.map((row) => ({
			table: 'portfolio_project',
			values: { created_at: 1, ...row },
		})),
		...db.media.map((row) => ({ table: 'portfolio_media', values: { created_at: 1, ...row } })),
		...(db.links ?? []).map((row) => ({ table: 'portfolio_link', values: { ...row } })),
	];
}

function deepClone(value) {
	return JSON.parse(JSON.stringify(value));
}

describe('finding 1 — mode separation (targeted plan carries ONLY cover curation)', () => {
	it('targeted detection plans the two curation targets and NOTHING else', () => {
		const fixture = unfixedFixture();
		const { repairs, targets, outOfScopeFindings } = detectPortfolioViolations({
			...fixture,
			snapshot: SNAPSHOT,
			mode: DETECTION_MODES.TARGETED,
		});
		assert.deepEqual(
			repairs.map((repair) => repair.kind),
			['cover-curation', 'cover-curation'],
		);
		assert.deepEqual(
			repairs.map((repair) => repair.slug),
			['demo', 'beta'],
		);
		// the legacy general violations are REPORTED, with zero SQL
		assert.deepEqual(outOfScopeFindings.map((finding) => finding.kind).sort(), [
			'facet-derived-role',
			'facets-unknown-values',
		]);
		for (const finding of outOfScopeFindings)
			assert.equal(finding.detail.includes('out of scope'), true);
		assert.equal(
			repairs
				.flatMap((repair) => repair.statements)
				.some((statement) => statement.includes('role') || statement.includes('facets')),
			false,
		);
		// exactly two apply targets; stable is in-sync
		assert.deepEqual(
			targets.map((target) => [target.slug, target.status]),
			[
				['demo', 'apply'],
				['beta', 'apply'],
				['stable', 'in-sync'],
			],
		);
	});

	it('general detection plans ONLY the general repairs and no curation', () => {
		const fixture = unfixedFixture();
		const { repairs, targets } = detectPortfolioViolations({
			...fixture,
			snapshot: SNAPSHOT,
			mode: DETECTION_MODES.GENERAL,
		});
		assert.deepEqual(repairs.map((repair) => repair.kind).sort(), [
			'facet-derived-role',
			'facets-unknown-values',
		]);
		assert.deepEqual(targets, []);
	});

	it('an unknown mode is refused', () => {
		assert.throws(
			() => detectPortfolioViolations({ ...unfixedFixture(), mode: 'everything' }),
			/unknown detection mode/,
		);
	});

	it('a leaked general repair in the targeted plan fails closed (assertTargetedPlan)', () => {
		const clean = assertTargetedPlan({
			repairs: [
				{
					kind: 'cover-curation',
					table: 'portfolio_media',
					rowId: 'p',
					slug: 'demo',
					statements: [],
				},
			],
		});
		assert.equal(clean.ok, true);

		const mixed = assertTargetedPlan({
			repairs: [
				{
					kind: 'cover-curation',
					table: 'portfolio_media',
					rowId: 'p',
					slug: 'demo',
					statements: [],
				},
				{
					kind: 'facet-derived-role',
					table: 'portfolio_project',
					rowId: 'p_legacy',
					slug: 'legacy-violations',
					statements: ["UPDATE portfolio_project SET role = '' WHERE id = 'p_legacy'"],
				},
			],
		});
		assert.equal(mixed.ok, false);
		assert.equal(mixed.problems.length, 1);
		assert.ok(mixed.problems[0].includes('facet-derived-role'));
	});
});

describe('finding 2 — manifest schema v2 is mandatory and fail-closed', () => {
	const digest = 'a'.repeat(64);

	function validManifest() {
		const { targets } = detectPortfolioViolations({
			...unfixedFixture(),
			snapshot: SNAPSHOT,
			mode: DETECTION_MODES.TARGETED,
		});
		return buildTargetManifest({
			target: 'local',
			snapshotDigest: digest,
			targets,
			generatedAt: '2026-01-01T00:00:00.000Z',
		});
	}

	it('the built manifest carries environment, snapshot digest, planDigest, expectedStatements and expectedChanges', () => {
		const manifest = validManifest();
		assert.equal(manifest.version, 2);
		assert.equal(manifest.env, 'local');
		assert.equal(manifest.sourceSnapshot.digest, digest);
		assert.equal(
			manifest.planDigest,
			planDigestOf([
				...manifest.targets.beta.expectedStatements,
				...manifest.targets.demo.expectedStatements,
			]),
		);
		for (const slug of ['demo', 'beta']) {
			const entry = manifest.targets[slug];
			assert.equal(entry.status, 'apply');
			assert.ok(entry.expectedStatements.length > 0);
			assert.equal(entry.expectedStatements.length, entry.expectedChanges.length);
			for (const change of entry.expectedChanges) {
				assert.deepEqual(Object.keys(change).sort(), ['column', 'from', 'id', 'table', 'to']);
				assert.equal(change.table, 'portfolio_media');
				assert.ok(['is_cover', 'display_order'].includes(change.column));
			}
		}
		// the in-sync target carries NO expected writes
		assert.equal(manifest.targets.stable.status, 'in-sync');
		assert.equal(manifest.targets.stable.expectedStatements, undefined);
		assert.equal(manifest.targets.stable.expectedChanges, undefined);
	});

	it('accepts a valid manifest and refuses a malformed one', () => {
		assert.equal(
			validateTargetManifest({ manifest: validManifest(), target: 'local', snapshotDigest: digest })
				.ok,
			true,
		);
		for (const bad of [null, 'manifest', 42, [], {}]) {
			const result = validateTargetManifest({
				manifest: bad,
				target: 'local',
				snapshotDigest: digest,
			});
			assert.equal(result.ok, false, `expected refusal for ${JSON.stringify(bad)}`);
		}
	});

	it('refuses a manifest without targets, or with an unsupported version/kind', () => {
		const manifest = validManifest();
		const noTargets = { ...manifest };
		noTargets.targets = undefined;
		assert.equal(
			validateTargetManifest({ manifest: noTargets, target: 'local', snapshotDigest: digest }).ok,
			false,
		);

		assert.equal(
			validateTargetManifest({
				manifest: { ...manifest, version: 1 },
				target: 'local',
				snapshotDigest: digest,
			}).ok,
			false,
		);
		assert.equal(
			validateTargetManifest({
				manifest: { ...manifest, kind: 'something-else' },
				target: 'local',
				snapshotDigest: digest,
			}).ok,
			false,
		);
	});

	it('refuses an environment mismatch', () => {
		const result = validateTargetManifest({
			manifest: validManifest(),
			target: 'production',
			snapshotDigest: digest,
		});
		assert.equal(result.ok, false);
		assert.ok(result.problems.some((problem) => problem.includes('environment')));
	});

	it('refuses when the committed snapshot changed after the dry-run (expected drift)', () => {
		const result = validateTargetManifest({
			manifest: validManifest(),
			target: 'local',
			snapshotDigest: 'b'.repeat(64),
		});
		assert.equal(result.ok, false);
		assert.ok(result.problems.some((problem) => problem.includes('snapshot changed')));
	});

	it('refuses a missing/malformed snapshot digest and a tampered planDigest', () => {
		const manifest = validManifest();
		const noDigest = { ...manifest, sourceSnapshot: {} };
		assert.equal(
			validateTargetManifest({ manifest: noDigest, target: 'local', snapshotDigest: digest }).ok,
			false,
		);

		const tampered = {
			...validManifest(),
			planDigest: 'c'.repeat(64),
		};
		const result = validateTargetManifest({
			manifest: tampered,
			target: 'local',
			snapshotDigest: digest,
		});
		assert.equal(result.ok, false);
		assert.ok(result.problems.some((problem) => problem.includes('planDigest')));
	});

	it('refuses an apply target without expectedStatements / expectedChanges, and a 0→n change mismatch', () => {
		const manifest = validManifest();
		const stripped = {
			...manifest,
			targets: {
				...manifest.targets,
				demo: { ...manifest.targets.demo, expectedStatements: [], expectedChanges: [] },
			},
		};
		const result = validateTargetManifest({
			manifest: stripped,
			target: 'local',
			snapshotDigest: digest,
		});
		assert.equal(result.ok, false);
		assert.ok(result.problems.some((problem) => problem.includes('demo')));

		const mismatched = {
			...manifest,
			targets: {
				...manifest.targets,
				beta: {
					...manifest.targets.beta,
					expectedChanges: manifest.targets.beta.expectedChanges.slice(1),
				},
			},
		};
		assert.equal(
			validateTargetManifest({ manifest: mismatched, target: 'local', snapshotDigest: digest }).ok,
			false,
		);
	});

	it('checks the proposed cells against the write contract before approving a plan', () => {
		for (const [table, column] of [
			['portfolio_media', 'id'],
			['portfolio_media', 'project_id'],
			['portfolio_project', 'slug'],
			['portfolio_project', 'role'],
			['toString', 'is_cover'],
		]) {
			const manifest = validManifest();
			const draft = structuredClone(manifest);
			draft.targets.demo.expectedChanges[0] = {
				...draft.targets.demo.expectedChanges[0],
				table,
				column,
			};
			const result = validateTargetManifest({
				manifest: draft,
				target: 'local',
				snapshotDigest: digest,
			});
			assert.equal(result.ok, false, `${table}.${column}`);
		}
	});

	it('refuses expectedChanges outside the allowed table/column set', () => {
		const manifest = validManifest();
		const foreign = {
			...manifest,
			targets: {
				...manifest.targets,
				demo: {
					...manifest.targets.demo,
					expectedChanges: manifest.targets.demo.expectedChanges.map((change) => ({
						...change,
						column: 'alt',
					})),
				},
			},
		};
		assert.equal(
			validateTargetManifest({ manifest: foreign, target: 'local', snapshotDigest: digest }).ok,
			false,
		);
	});

	it('a no-change pin can never be turned into an apply (planner level)', () => {
		// The reviewed dry-run recorded demo as no-change (e.g. the cover
		// row was missing then, or the reviewer declined). The live state
		// otherwise matches the pin exactly — ONLY the status differs —
		// and the same manifest must still not authorize the write.
		const pinnedManifest = {
			version: 2,
			targets: {
				demo: {
					slug: 'demo',
					status: 'no-change',
					reason: 'current-drift',
					currentCover: 'portfolio/demo/old-cover.webp',
					expectedCover: 'portfolio/demo/new-cover.webp',
					pinnedRows: [
						{
							id: 'demo_old',
							r2_key: 'portfolio/demo/old-cover.webp',
							is_cover: 1,
							display_order: 0,
						},
						{
							id: 'demo_new',
							r2_key: 'portfolio/demo/new-cover.webp',
							is_cover: 0,
							display_order: 1,
						},
					],
				},
			},
		};
		const { repairs, targets } = detectPortfolioViolations({
			...unfixedFixture(),
			snapshot: SNAPSHOT,
			pinnedManifest,
			mode: DETECTION_MODES.TARGETED,
		});
		const demo = targets.find((target) => target.slug === 'demo');
		assert.equal(demo.status, 'no-change');
		assert.equal(demo.reason, 'current-drift');
		assert.deepEqual(demo.statements, []);
		assert.ok(demo.drift.some((item) => item.includes('cannot be turned into an apply')));
		assert.equal(repairs.length, 0);
	});

	it('a pin whose expected cover no longer matches the snapshot is refused (same-pin reuse after expectation change)', () => {
		const pinnedManifest = {
			version: 2,
			targets: {
				demo: {
					slug: 'demo',
					status: 'apply',
					reason: null,
					currentCover: 'portfolio/demo/old-cover.webp',
					// the reviewed snapshot expected a DIFFERENT cover
					expectedCover: 'portfolio/demo/another-cover.webp',
					pinnedRows: [
						{
							id: 'demo_old',
							r2_key: 'portfolio/demo/old-cover.webp',
							is_cover: 1,
							display_order: 0,
						},
						{
							id: 'demo_new',
							r2_key: 'portfolio/demo/new-cover.webp',
							is_cover: 0,
							display_order: 1,
						},
					],
				},
			},
		};
		const { repairs, targets } = detectPortfolioViolations({
			...unfixedFixture(),
			snapshot: SNAPSHOT,
			pinnedManifest,
			mode: DETECTION_MODES.TARGETED,
		});
		const demo = targets.find((target) => target.slug === 'demo');
		assert.equal(demo.status, 'no-change');
		assert.deepEqual(demo.statements, []);
		assert.ok(demo.drift.some((item) => item.includes('expected cover drifted')));
		assert.equal(repairs.length, 0);
	});

	it('a live plan that contradicts the manifest fails closed (verifyPlanAgainstManifest)', () => {
		const manifest = validManifest();
		const { targets, repairs } = detectPortfolioViolations({
			...unfixedFixture(),
			snapshot: SNAPSHOT,
			mode: DETECTION_MODES.TARGETED,
		});
		assert.equal(verifyPlanAgainstManifest({ manifest, targets, repairs }).ok, true);

		// (i) the plan now wants to write a slug the manifest pinned no-change
		const noChangeManifest = {
			...manifest,
			targets: { ...manifest.targets, demo: { ...manifest.targets.demo, status: 'no-change' } },
		};
		const transferred = verifyPlanAgainstManifest({
			manifest: noChangeManifest,
			targets,
			repairs,
		});
		assert.equal(transferred.ok, false);
		assert.ok(
			transferred.problems.some(
				(problem) => problem.includes('demo') && problem.includes('no-change'),
			),
		);

		// (ii) the live plan's statements differ from the pinned exact set
		const driftedManifest = {
			...manifest,
			targets: {
				...manifest.targets,
				beta: {
					...manifest.targets.beta,
					expectedStatements: [
						...manifest.targets.beta.expectedStatements,
						"UPDATE portfolio_media SET is_cover = 0 WHERE id = 'beta_old'",
					],
				},
			},
		};
		assert.equal(
			verifyPlanAgainstManifest({ manifest: driftedManifest, targets, repairs }).ok,
			false,
		);

		// (iii) a manifest apply slug the live plan no longer contains
		const ghost = {
			...manifest,
			targets: {
				...manifest.targets,
				ghost: {
					...manifest.targets.demo,
					slug: 'ghost',
					expectedStatements: ["UPDATE portfolio_media SET is_cover = 1 WHERE id = 'x'"],
					expectedChanges: [
						{ table: 'portfolio_media', id: 'x', column: 'is_cover', from: 0, to: 1 },
					],
				},
			},
		};
		const result = verifyPlanAgainstManifest({ manifest: ghost, targets, repairs });
		assert.equal(result.ok, false);
		assert.ok(result.problems.some((problem) => problem.includes('ghost')));

		// (iv) a live apply slug that already went in-sync (someone applied)
		const appliedFixture = unfixedFixture();
		for (const row of appliedFixture.media) {
			if (row.project_id === 'p_demo') {
				// fully applied: the new cover carries the flag AND the
				// snapshot's display order
				row.is_cover = row.r2_key === 'portfolio/demo/new-cover.webp' ? 1 : 0;
				row.display_order = row.r2_key === 'portfolio/demo/new-cover.webp' ? 0 : 1;
			}
		}
		const applied = detectPortfolioViolations({
			...appliedFixture,
			snapshot: SNAPSHOT,
			mode: DETECTION_MODES.TARGETED,
		});
		const stale = verifyPlanAgainstManifest({
			manifest,
			targets: applied.targets,
			repairs: applied.repairs,
		});
		assert.equal(stale.ok, false);
		assert.ok(
			stale.problems.some(
				(problem) => problem.includes('demo') && problem.includes('zero statements'),
			),
		);

		// (v) a general repair leaked into the plan
		const leaked = verifyPlanAgainstManifest({
			manifest,
			targets,
			repairs: [
				...repairs,
				{
					kind: 'duplicate-cover-media',
					table: 'portfolio_media',
					rowId: 'legacy_cover',
					slug: 'legacy-violations',
					changes: [
						{ table: 'portfolio_media', id: 'legacy_cover', column: 'is_cover', from: 1, to: 0 },
					],
					statements: ["UPDATE portfolio_media SET is_cover = 0 WHERE id = 'legacy_cover'"],
				},
			],
		});
		assert.equal(leaked.ok, false);
		assert.ok(leaked.problems.some((problem) => problem.includes('duplicate-cover-media')));
	});
});

describe('finding 3 — per-slug row sets, allowed table/columns, guarded execution', () => {
	it("refuses a statement against ANOTHER slug's apply row (old global-id-pool hole)", () => {
		const { targets } = detectPortfolioViolations({
			...unfixedFixture(),
			snapshot: SNAPSHOT,
			mode: DETECTION_MODES.TARGETED,
		});
		// demo's repair smuggling a write to beta's row (beta IS an apply
		// target — the old global id pool accepted exactly this)
		const tampered = {
			targets,
			repairs: [
				{
					kind: 'cover-curation',
					table: 'portfolio_media',
					rowId: 'p_demo',
					slug: 'demo',
					current: {},
					proposed: {},
					rationale: 'smuggled cross-slug write',
					statements: ["UPDATE portfolio_media SET is_cover = 0 WHERE id = 'beta_old'"],
				},
			],
		};
		const result = verifyCoverCurationPlan(tampered);
		assert.equal(result.ok, false);
		assert.ok(
			result.problems.some(
				(problem) => problem.includes("id = 'beta_old'") && problem.includes('demo'),
			),
		);
	});

	it('refuses a foreign column and a foreign table', () => {
		const { targets } = detectPortfolioViolations({
			...unfixedFixture(),
			snapshot: SNAPSHOT,
			mode: DETECTION_MODES.TARGETED,
		});
		const base = {
			table: 'portfolio_media',
			rowId: 'p_demo',
			slug: 'demo',
			current: {},
			proposed: {},
			rationale: 'column/table smuggle',
		};
		const column = verifyCoverCurationPlan({
			targets,
			repairs: [
				{
					...base,
					kind: 'cover-curation',
					statements: ["UPDATE portfolio_media SET alt = 'x' WHERE id = 'demo_old'"],
				},
			],
		});
		assert.equal(column.ok, false);
		assert.ok(column.problems.some((problem) => problem.includes('alt')));

		const table = verifyCoverCurationPlan({
			targets,
			repairs: [
				{
					...base,
					kind: 'cover-curation',
					statements: ["UPDATE portfolio_project SET role = '' WHERE id = 'demo_old'"],
				},
			],
		});
		assert.equal(table.ok, false);
		assert.ok(table.problems.some((problem) => problem.includes('portfolio_project')));
	});

	it('refuses statements the strict parser cannot prove scoped', () => {
		assert.equal(
			parseUpdateStatement("UPDATE portfolio_media SET is_cover = 0 WHERE id = 'x' OR 1=1"),
			null,
		);
		// a non-id WHERE parses structurally but is NOT id-scoped
		const notId = parseUpdateStatement("UPDATE portfolio_media SET is_cover = 0 WHERE slug = 'x'");
		assert.equal(notId.where.column, 'slug');
		assert.equal(whereClauseId("UPDATE portfolio_media SET is_cover = 0 WHERE slug = 'x'"), null);
		assert.equal(
			parseUpdateStatement(
				"UPDATE portfolio_media SET is_cover = 0 WHERE id = 'x'; DROP TABLE portfolio_media",
			),
			null,
		);
		assert.equal(
			parseUpdateStatement("UPDATE portfolio_media SET is_cover = (SELECT 1) WHERE id = 'x'"),
			null,
		);
		assert.equal(whereClauseId("UPDATE t SET x = 1 WHERE project_id = 'm_1'"), null);
		// the guarded form parses, including a string containing AND/commas
		const guarded = "UPDATE portfolio_media SET alt = 'a, b AND c' WHERE id = 'm''1' AND alt = 'x'";
		const parsed = parseUpdateStatement(guarded);
		assert.equal(parsed.where.value, "m'1");
		assert.deepEqual(parsed.where.guards, [{ column: 'alt', value: 'x' }]);
		assert.deepEqual(parsed.set, [{ column: 'alt', value: 'a, b AND c' }]);
		assert.equal(whereClauseId(guarded), "m'1");
	});

	it('a NULL old value guards with IS NULL and the guarded statement round-trips', () => {
		const statement = buildGuardedUpdate({
			table: 'portfolio_media',
			id: 'm1',
			column: 'display_order',
			from: null,
			to: 3,
		});
		assert.equal(
			statement,
			"UPDATE portfolio_media SET display_order = 3 WHERE id = 'm1' AND display_order IS NULL",
		);
		const parsed = parseUpdateStatement(statement);
		assert.deepEqual(parsed.where.guards, [{ column: 'display_order', value: null }]);
	});

	it('the transport verdict spots a zero-row update after execution', () => {
		const { targets } = detectPortfolioViolations({
			...unfixedFixture(),
			snapshot: SNAPSHOT,
			mode: DETECTION_MODES.TARGETED,
		});
		const changes = targets
			.filter((target) => target.status === CURATION_TARGET_STATUS.APPLY)
			.flatMap((target) => target.changes);
		const guarded = changes.map(buildGuardedUpdate);
		// the database MOVES between plan and execute: someone flipped
		// demo_new to is_cover = 1 already
		const raced = unfixedFixture();
		raced.media.find((row) => row.id === 'demo_new').is_cover = 1;
		const results = executeGuarded(raced, guarded);
		const demoPromotion =
			results[
				changes.findIndex(
					(change) => change.id === 'demo_new' && change.column === 'is_cover' && change.to === 1,
				)
			];
		assert.equal(demoPromotion.changes, 0, 'the guard must have matched zero rows');
		const verdict = verifyBatchCounts({ results, statements: changes.map(buildGuardedUpdate) });
		assert.equal(verdict.ok, false);
		assert.ok(
			verdict.problems.some((problem) => problem.includes('demo_new') || problem.includes('race')),
		);
	});

	it('a missing per-statement count is a failure, never a pass', () => {
		const verdict = verifyBatchCounts({
			statements: ['UPDATE portfolio_media SET is_cover=0'],
			results: [{ index: 0, success: true, changes: null }],
		});
		assert.equal(verdict.ok, false);
		assert.ok(verdict.problems.some((problem) => problem.includes('no affected-row count')));
		assert.equal(verifyBatchCounts({ results: [] }).ok, false);
	});

	it('each guarded UPDATE encodes one validated cell', () => {
		const { targets } = detectPortfolioViolations({
			...unfixedFixture(),
			snapshot: SNAPSHOT,
			mode: DETECTION_MODES.TARGETED,
		});
		const changes = targets
			.filter((target) => target.status === CURATION_TARGET_STATUS.APPLY)
			.flatMap((target) => target.changes);
		const guarded = changes.map(buildGuardedUpdate);
		assert.equal(guarded.length, changes.length);
		for (const [index, statement] of guarded.entries()) {
			const parsed = parseUpdateStatement(statement);
			assert.equal(parsed.table, changes[index].table);
			assert.equal(parsed.where.value, changes[index].id);
			assert.deepEqual(parsed.set, [{ column: changes[index].column, value: changes[index].to }]);
			assert.deepEqual(parsed.where.guards, [
				{ column: changes[index].column, value: changes[index].from },
			]);
		}
	});
});

describe('finding 4 — the post-check is an independent comparison', () => {
	function applyPlan(db) {
		const { targets, repairs } = detectPortfolioViolations({
			...db,
			snapshot: SNAPSHOT,
			mode: DETECTION_MODES.TARGETED,
		});
		const changes = targets
			.filter((target) => target.status === CURATION_TARGET_STATUS.APPLY)
			.flatMap((target) => target.changes);
		const before = snapshotOfDb(db);
		const results = executeGuarded(db, changes.map(buildGuardedUpdate));
		const counts = verifyBatchCounts({ results, statements: changes.map(buildGuardedUpdate) });
		assert.equal(counts.ok, true);
		return {
			before,
			changes,
			expectedCovers: [
				{ slug: 'demo', expectedCover: 'portfolio/demo/new-cover.webp' },
				{ slug: 'beta', expectedCover: 'portfolio/beta/new-cover.webp' },
			],
			repairs,
			targets,
		};
	}

	it('the clean apply verifies: new values in place, non-target rows untouched, covers readable', () => {
		const db = unfixedFixture();
		const legacyBefore = deepClone(db.media.find((row) => row.id === 'legacy_cover'));
		const stableBefore = deepClone(db.media.find((row) => row.id === 'stable_cover'));
		const legacyProjectBefore = deepClone(db.projects.find((row) => row.id === 'p_legacy'));
		const { before, changes, expectedCovers } = applyPlan(db);
		const after = snapshotOfDb(db);
		const outcome = verifyApplyOutcome({ before, after, expectedChanges: changes, expectedCovers });
		assert.deepEqual(outcome.problems, []);
		assert.equal(outcome.ok, true);
		// expected covers ARE readable after the apply
		const demoCover = db.media.find((row) => row.id === 'demo_new');
		assert.equal(demoCover.is_cover, 1);
		assert.equal(db.media.find((row) => row.id === 'demo_old').is_cover, 0);
		// untouched rows are bit-identical
		assert.deepEqual(
			db.media.find((row) => row.id === 'legacy_cover'),
			legacyBefore,
		);
		assert.deepEqual(
			db.media.find((row) => row.id === 'stable_cover'),
			stableBefore,
		);
		assert.deepEqual(
			db.projects.find((row) => row.id === 'p_legacy'),
			legacyProjectBefore,
		);
		// the observed diff is EXACTLY the planned changes
		assert.deepEqual(
			outcome.changes.map((change) => [change.id, change.column, change.from, change.to]).sort(),
			changes.map((change) => [change.id, change.column, change.from, change.to]).sort(),
		);
	});

	it('a HALF-APPLIED write is never "clean" (the old false-clean is gone)', () => {
		const db = unfixedFixture();
		const { before, changes, expectedCovers } = applyPlan(db);
		// undo exactly one planned change after the fact
		const undone = changes[0];
		const row = (undone.table === 'portfolio_media' ? db.media : db.projects).find(
			(candidate) => candidate.id === undone.id,
		);
		row[undone.column] = undone.from;
		const outcome = verifyApplyOutcome({
			before,
			after: snapshotOfDb(db),
			expectedChanges: changes,
			expectedCovers,
		});
		assert.equal(outcome.ok, false);
		assert.ok(outcome.problems.some((problem) => problem.includes('not applied')));
	});

	it('an UNPLANNED change is reported even when every planned change landed', () => {
		const db = unfixedFixture();
		const { before, changes, expectedCovers } = applyPlan(db);
		// someone (or a bug) also touched an unrelated row
		db.media.find((row) => row.id === 'stable_cover').display_order = 99;
		const outcome = verifyApplyOutcome({
			before,
			after: snapshotOfDb(db),
			expectedChanges: changes,
			expectedCovers,
		});
		assert.equal(outcome.ok, false);
		assert.ok(outcome.problems.some((problem) => problem.includes('UNEXPECTED')));
	});

	it('a wrong post-state cover fails the independent cover read', () => {
		const db = unfixedFixture();
		const { before, changes, expectedCovers } = applyPlan(db);
		// the promotion landed on the WRONG row of the right slug
		db.media.find((row) => row.id === 'demo_new').is_cover = 0;
		db.media.find((row) => row.id === 'demo_old').is_cover = 1;
		const outcome = verifyApplyOutcome({
			before,
			after: snapshotOfDb(db),
			expectedChanges: changes,
			expectedCovers,
		});
		assert.equal(outcome.ok, false);
		assert.ok(
			outcome.problems.some((problem) => problem.includes('post-check cover read for demo')),
		);
	});

	it('row appearance/disappearance after apply is a failure', () => {
		const db = unfixedFixture();
		const { before, changes } = applyPlan(db);
		db.media.push(
			mediaRow({
				id: 'surprise',
				project_id: 'p_demo',
				r2_key: 'portfolio/demo/x.webp',
				is_cover: 0,
			}),
		);
		const outcome = verifyApplyOutcome({
			before,
			after: snapshotOfDb(db),
			expectedChanges: changes,
		});
		assert.equal(outcome.ok, false);
		assert.ok(outcome.problems.some((problem) => problem.includes('appeared')));
	});
});

describe('acceptance (a) — unfixed fixture: apply 2 targets, re-dry-run, rollback', () => {
	it('the full cycle restores the original state through the rollback snapshot', () => {
		const db = unfixedFixture();
		const original = deepClone(db);

		// 1. dry-run plan (targeted, no pins)
		const { targets, repairs } = detectPortfolioViolations({
			...db,
			snapshot: SNAPSHOT,
			mode: DETECTION_MODES.TARGETED,
		});
		const applyTargets = targets.filter((target) => target.status === CURATION_TARGET_STATUS.APPLY);
		assert.equal(applyTargets.length, 2);
		const changes = applyTargets.flatMap((target) => target.changes);
		assert.equal(changes.length, repairs.flatMap((repair) => repair.statements).length);

		// 2. manifest + validation + plan cross-check (the apply gate)
		const manifest = buildTargetManifest({
			target: 'local',
			snapshotDigest: 'a'.repeat(64),
			targets,
			generatedAt: '2026-01-01T00:00:00.000Z',
		});
		assert.equal(
			validateTargetManifest({ manifest, target: 'local', snapshotDigest: 'a'.repeat(64) }).ok,
			true,
		);
		assert.equal(verifyPlanAgainstManifest({ manifest, targets, repairs }).ok, true);
		assert.equal(verifyCoverCurationPlan({ targets, repairs }).ok, true);

		// 3. guarded execution
		const before = snapshotOfDb(db);
		const results = executeGuarded(db, changes.map(buildGuardedUpdate));
		assert.equal(
			verifyBatchCounts({ results, statements: changes.map(buildGuardedUpdate) }).ok,
			true,
		);

		// 4. independent post-check
		const outcome = verifyApplyOutcome({
			before,
			after: snapshotOfDb(db),
			expectedChanges: changes,
			expectedCovers: manifest.targets.demo
				? [
						{ slug: 'demo', expectedCover: manifest.targets.demo.expectedCover },
						{ slug: 'beta', expectedCover: manifest.targets.beta.expectedCover },
					]
				: [],
		});
		assert.equal(outcome.ok, true);

		// 5. re-dry-run: the two slugs are now in-sync and emit ZERO statements
		const reRun = detectPortfolioViolations({
			...db,
			snapshot: SNAPSHOT,
			mode: DETECTION_MODES.TARGETED,
		});
		assert.deepEqual(
			reRun.targets.map((target) => [target.slug, target.status]),
			[
				['demo', 'in-sync'],
				['beta', 'in-sync'],
				['stable', 'in-sync'],
			],
		);
		assert.equal(reRun.repairs.length, 0);

		// 6. Only the inverse assignments are applied here. Actual SQL
		// rollback, plan errors and concurrent writes are covered in the SQLite suite.
		const context = { target: 'local', snapshotDigest: 'a'.repeat(64) };
		const receipt = buildRepairReceipt({ ...context, rows: before, changes });
		const rollback = buildRollbackStatements(receipt, context).filter((s) =>
			s.startsWith('UPDATE '),
		);
		assert.equal(rollback.length, changes.length);
		const result = executeGuarded(db, rollback);
		assert.equal(verifyBatchCounts({ results: result, statements: rollback }).ok, true);
		assert.deepEqual(db, original);
	});
});

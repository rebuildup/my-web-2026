import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { describe, it } from 'node:test';

/**
 * UI composition-contract gate tests (Issue #1107, ADR-0022).
 *
 * The gate is AST-based over the scan root; policy data is
 * quality/ui/contract.json (fixture variant:
 * scripts/fixtures/ui-contract/contract.json). These tests pin:
 *
 *  - the real contract file is well-formed and declares C-1…C-8;
 *  - the gate is green on the current tree (legacy debt lives in
 *    signature allowlists, which the gate keeps honest by failing on
 *    stale entries);
 *  - every clause detects a planted violation and accepts clean code;
 *  - allowlist entries waive EXACTLY their recorded signatures: a new
 *    violation in an allowlisted file fails, a shrunken debt fails as
 *    stale until the entry shrinks.
 */

const SCRIPT = 'scripts/check-ui/contract.mjs';
const REAL_CONTRACT = 'quality/ui/contract.json';
const FIXTURE_CONTRACT = 'scripts/fixtures/ui-contract/contract.json';
const VIOLATING = 'scripts/fixtures/ui-contract/cases/violating';
const CLEAN = 'scripts/fixtures/ui-contract/cases/clean';

function runGate(args) {
	return spawnSync('node', [SCRIPT, ...args], {
		encoding: 'utf8',
		timeout: 120_000,
	});
}

function runJson(args) {
	const r = runGate([...args, '--json']);
	assert.equal(r.status !== null, true, `gate did not exit: ${r.error}`);
	return { status: r.status, data: JSON.parse(r.stdout) };
}

// op: [find, replace] or [find, replace, nth] — replaces the nth
// (1-based) occurrence of `find` so retargets can pick a specific JSX
// attribute among same-text neighbours (e.g. a comment mention).
function applyRetarget(text, [find, replace, nth = 1]) {
	let idx = -1;
	for (let i = 0; i < nth; i += 1) {
		idx = text.indexOf(find, idx + 1);
		assert.notEqual(idx, -1, `retarget anchor not found: ${find}`);
	}
	return text.slice(0, idx) + replace + text.slice(idx + find.length);
}

describe('check-ui-contract', () => {
	it('real contract JSON is well-formed and declares all clauses', () => {
		const contract = JSON.parse(readFileSync(REAL_CONTRACT, 'utf8'));
		for (const clause of ['C-1', 'C-2', 'C-3', 'C-4', 'C-5', 'C-6', 'C-7', 'C-8']) {
			assert.ok(contract.clauses[clause], `missing clause ${clause}`);
		}
		for (const key of [
			'colorAllowlist',
			'gridAllowlist',
			'sectionAllowlist',
			'controlAllowlist',
			'listAllowlist',
			'enumerationAllowlist',
			'duplicateAllowlist',
		]) {
			assert.ok(Array.isArray(contract[key]), `missing allowlist ${key}`);
		}
	});

	it('gate exits 0 on the current tree', () => {
		const r = runGate([]);
		assert.equal(r.status, 0, r.stdout + r.stderr);
	});

	it('detects every clause C-1…C-8 on the violating fixture', () => {
		const { status, data } = runJson(['--root', VIOLATING, '--contract', FIXTURE_CONTRACT]);
		assert.equal(status, 1);
		const clauses = new Set(data.violations.map((v) => v.clause));
		for (const c of ['C-1', 'C-2', 'C-3', 'C-4', 'C-5', 'C-6', 'C-8']) {
			assert.ok(clauses.has(c), `clause ${c} not detected`);
		}
		assert.ok(data.c7.length >= 1, 'C-7 duplicate literal group not detected');
	});

	it('passes the clean fixture', () => {
		const r = runGate(['--root', CLEAN, '--contract', FIXTURE_CONTRACT]);
		assert.equal(r.status, 0, r.stdout + r.stderr);
	});

	it('allowlist waives exactly the recorded signatures', () => {
		// 1. scan the violating fixture and build an allowlist that
		//    mirrors every violation signature.
		const first = runJson(['--root', VIOLATING, '--contract', FIXTURE_CONTRACT]);
		const LIST = {
			'C-1': 'sectionAllowlist',
			'C-2': 'colorAllowlist',
			'C-3': 'sectionAllowlist',
			'C-4': 'gridAllowlist',
			'C-5': 'listAllowlist',
			'C-6': 'controlAllowlist',
			'C-8': 'enumerationAllowlist',
		};
		const contract = JSON.parse(readFileSync(FIXTURE_CONTRACT, 'utf8'));
		const groups = new Map();
		for (const v of first.data.violations) {
			const ln = LIST[v.clause];
			const key = `${ln}${v.file}`;
			if (!groups.has(key)) groups.set(key, { ln, file: v.file, sig: new Map() });
			const g = groups.get(key);
			g.sig.set(v.detail, (g.sig.get(v.detail) ?? 0) + 1);
		}
		for (const g of groups.values()) {
			contract[g.ln].push({
				path: g.file,
				clause: 'fixture',
				reason: 'fixture waiver',
				signatures: Object.fromEntries(g.sig),
			});
		}
		// C-7 duplicateAllowlist for the shared literal file set
		for (const d of first.data.c7) {
			contract.duplicateAllowlist.push({ files: d.files, reason: 'fixture waiver' });
		}
		const dir = mkdtempSync(join(tmpdir(), 'uic-'));
		const contractPath = join(dir, 'contract.json');
		writeFileSync(contractPath, JSON.stringify(contract));

		// 2. mirrored allowlist -> gate green
		const second = runGate(['--root', VIOLATING, '--contract', contractPath]);
		assert.equal(second.status, 0, second.stdout + second.stderr);

		// 3. remove one signature -> that violation is live again
		const narrowed = JSON.parse(JSON.stringify(contract));
		const entry = narrowed.sectionAllowlist.find((e) => e.path.includes('page.tsx'));
		const dropped = Object.keys(entry.signatures)[0];
		delete entry.signatures[dropped];
		const narrowedPath = join(dir, 'contract-narrowed.json');
		writeFileSync(narrowedPath, JSON.stringify(narrowed));
		const third = runJson(['--root', VIOLATING, '--contract', narrowedPath]);
		assert.equal(third.status, 1);
		assert.ok(
			third.data.violations.some((v) => v.detail === dropped),
			`expected live violation for dropped signature ${dropped}`,
		);

		// 4. bogus extra signature -> stale entry fails
		const bloated = JSON.parse(JSON.stringify(contract));
		const bloatedEntry = bloated.sectionAllowlist.find((e) => e.path.includes('page.tsx'));
		bloatedEntry.signatures['never: happens'] = 1;
		const bloatedPath = join(dir, 'contract-bloated.json');
		writeFileSync(bloatedPath, JSON.stringify(bloated));
		const fourth = runJson(['--root', VIOLATING, '--contract', bloatedPath]);
		assert.equal(fourth.status, 1);
		assert.ok(
			fourth.data.stale.some(
				(s) => s.includes('never: happens') || s.includes('no live violation'),
			),
			'expected stale-signature failure',
		);
	});

	it('anchored section signatures reject same-count unrelated replacements in KeyboardPage and Timeline', () => {
		// The 12/28 review asked for a counterexample where the legitimate
		// tab/axis declarations still pass, while replacing them with
		// unrelated section surfaces of the same signature counts fails.
		// Copy the two real files into a temporary scan root, rewrite the
		// real contract's entries for them, and compare the anchored
		// contract with the pre-anchor count-only form.
		const cases = [
			{
				path: 'src/keyboard/components/KeyboardPage.tsx',
				rename: [
					['platformTabStyle', 'unrelatedSectionSurfaceA'],
					['layerTabStyle', 'unrelatedSectionSurfaceB'],
				],
				// Swap the applying target while keeping every declaration
				// name and violation count identical: the tab buttons become
				// plain buttons and the flow rail renders as a list. The
				// first `role="tab"` match is a comment, so each JSX
				// attribute is the 2nd remaining match when its turn comes.
				retarget: [
					['role="tab"', 'role="button"', 2],
					['role="tab"', 'role="button"', 2],
					['as="ol"', 'as="ul"', 1],
				],
				expectLiveAnchors: [
					/decl:platformTabStyle@role:button/,
					/decl:layerTabStyle@role:button/,
					/decl:flowRailStyle#& li::before@as:ul/,
				],
			},
			{
				path: 'src/routes/activity/Timeline.tsx',
				rename: [
					['compactItemClassName', 'unrelatedSectionRowA'],
					['featureItemClassName', 'unrelatedSectionRowB'],
					['yearPillClassName', 'unrelatedSectionPill'],
				],
				// Same declarations, same counts — but the chronology rows
				// lose their timeline-item marker and the year pill moves
				// onto a plain div.
				retarget: [
					[
						'className={featureItemClassName} data-timeline-item={item.id}',
						'className={featureItemClassName}',
					],
					[
						'className={compactItemClassName} data-timeline-item={item.id}',
						'className={compactItemClassName}',
					],
					[
						'<span className={yearPillClassName}>{year.year}</span>',
						'<div className={yearPillClassName}>{year.year}</div>',
					],
				],
				expectLiveAnchors: [
					/decl:featureItemClassName#&::before@tag:li/,
					/decl:compactItemClassName#&::before@tag:li/,
					/decl:yearPillClassName@tag:div/,
				],
			},
		];
		const realContract = JSON.parse(readFileSync(REAL_CONTRACT, 'utf8'));
		const dir = mkdtempSync(join(tmpdir(), 'uic-anchor-'));
		const pathMap = new Map();
		const files = new Map();
		for (const c of cases) {
			// Mirror the repo-relative layout (keyboard/..., routes/...) so the
			// C-8 scope check sees the same home/routes trees it sees in src/.
			const abs = join(dir, c.path.replace(/^src\//, ''));
			mkdirSync(dirname(abs), { recursive: true });
			files.set(c.path, { abs, text: readFileSync(c.path, 'utf8'), rename: c.rename });
			writeFileSync(abs, files.get(c.path).text);
			pathMap.set(c.path, relative(process.cwd(), abs).split('\\').join('/'));
		}
		const rewrite = (anchored) => {
			const variant = structuredClone(realContract);
			for (const listName of [
				'colorAllowlist',
				'sectionAllowlist',
				'gridAllowlist',
				'listAllowlist',
				'controlAllowlist',
				'enumerationAllowlist',
			]) {
				variant[listName] = variant[listName]
					.filter((e) => pathMap.has(e.path))
					.map((e) => {
						const next = { ...e, path: pathMap.get(e.path) };
						if (!anchored) {
							next.signatures = Object.fromEntries(
								Object.entries(e.signatures).map(([detail, spec]) => [
									detail,
									typeof spec === 'number'
										? spec
										: Object.values(spec.anchors).reduce((a, n) => a + n, 0),
								]),
							);
						}
						return next;
					});
			}
			return variant;
		};
		const contractPath = (name, anchored) => {
			const p = join(dir, name);
			writeFileSync(p, JSON.stringify(rewrite(anchored), null, 2));
			return p;
		};
		const anchoredPass = runJson([
			'--root',
			dir,
			'--contract',
			contractPath('anchored.json', true),
		]);
		assert.equal(
			anchoredPass.status,
			0,
			`legitimate tab/axis declarations must pass: ${JSON.stringify(anchoredPass.data.violations)}`,
		);

		for (const c of cases) {
			const file = files.get(c.path);
			let replaced = file.text;
			for (const [from, to] of file.rename) replaced = replaced.replaceAll(from, to);
			writeFileSync(file.abs, replaced);
			const live = runJson(['--root', dir, '--contract', join(dir, 'anchored.json')]);
			assert.equal(live.status, 1, `${c.path}: same-count unrelated replacement must fail`);
			assert.ok(
				live.data.violations.some((v) => v.file === pathMap.get(c.path)),
				`${c.path}: replacement must produce a live violation, not only stale entries`,
			);
			// Document the loophole the anchors close: the count-only model
			// accepted the same replacement because every detail count matched.
			const legacy = runJson(['--root', dir, '--contract', contractPath('legacy.json', false)]);
			assert.equal(
				legacy.status,
				0,
				`${c.path}: count-only signature was expected to accept the same-count replacement`,
			);
			writeFileSync(file.abs, file.text);

			// Applying-target swap: restore the declarations verbatim and move
			// only the JSX application onto unrelated elements. Declaration
			// names and signature counts are unchanged, so the count-only
			// model must still accept while the usage-site anchor rejects.
			let retargeted = file.text;
			for (const op of c.retarget ?? []) retargeted = applyRetarget(retargeted, op);
			writeFileSync(file.abs, retargeted);
			const swapped = runJson(['--root', dir, '--contract', join(dir, 'anchored.json')]);
			assert.equal(
				swapped.status,
				1,
				`${c.path}: applying-target swap must fail the anchored contract`,
			);
			const liveAnchors = swapped.data.violations
				.filter((v) => v.file === pathMap.get(c.path))
				.map((v) => v.anchor ?? '');
			for (const expected of c.expectLiveAnchors ?? []) {
				assert.ok(
					liveAnchors.some((a) => expected.test(a)),
					`${c.path}: expected a live violation anchored at ${expected}; got ${liveAnchors.join(', ')}`,
				);
			}
			const swappedLegacy = runJson(['--root', dir, '--contract', join(dir, 'legacy.json')]);
			assert.equal(
				swappedLegacy.status,
				0,
				`${c.path}: count-only signature accepted the applying-target swap`,
			);
			writeFileSync(file.abs, file.text);
		}
	});
});

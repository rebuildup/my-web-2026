import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
	DEFAULT_GATE_JOBS,
	JOBS_ENV_VAR,
	buildPlan,
	main,
	parseJobs,
	runParallelSegment,
	runPlan,
	successLine,
} from '../run/quality-gates.mjs';
import { isParallelSafeComponent, pnpmRunScriptOf, segmentPlan } from './gate-parallel.mjs';
import {
	GATE_NAMES,
	PROFILE_RELATIVE_PATH,
	parseGateProfile,
	planForGate,
	resolveGatePlan,
	scriptNamesOf,
	validateGateComponents,
} from './gate-plan.mjs';

/**
 * Fixture coverage for the declared quality-gate plan (Issue #566).
 *
 * The parser is only worth having if it fails closed: a gate roster
 * that silently drops a line would run less validation while still
 * printing "OK". So the fixtures plant each unsupported shape and
 * assert the refusal, and the last block checks the real repository —
 * the plan that `pnpm run validate:fast` will actually execute.
 */

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../');
const RUNNER_RELATIVE_PATH = 'scripts/run/quality-gates.mjs';

const FIXTURE_PROFILE = `# header comment
schema_version: 1

gates:
  fast:
    command: 'pnpm run validate:fast'
    components:
      # a comment line inside the list
      - 'pnpm run format:check' # biome format (read-only)
      - 'node scripts/check/release/assets.mjs'
    cost_class: cheap
    trigger: local + every CI run

  integration:
    command: 'pnpm run validate:integration'
    components:
      - fast
      - 'pnpm run build:production'
    cost_class: medium
    trigger: pull_request

  release:
    command: 'pnpm run validate:release'
    components:
      - integration
      - 'pnpm run cf-typegen:check'
    cost_class: medium
    trigger: push_to_main_and_release

change_risk_mapping:
  doc_only:
    gate: fast
`;

/**
 * The fast plan pinned as of Issue #566, one command per line.
 *
 * It is the merge-base `validate:fast` `&&` chain (43 steps) with the two
 * explicit `node --test scripts/check-{release-assets,app-icons}.test.mjs`
 * steps folded into `pnpm run test`, and the two raw node calls replaced
 * by their existing npm-script aliases (41 steps). The whole list is
 * compared, so a dropped or reordered component fails instead of only
 * breaking one of five spot-checked orderings.
 *
 * Issue #477 adds one line here with its gate: `secrets:status:check`,
 * declared in `quality/profile.yaml` right after
 * `infisical:check:coverage`; Issue #478 (`security:disclosure:check`)
 * and Issue #464 (`integration:scope:check`) add theirs on the release
 * trunk, so the reconciled pin holds one entry per declared
 * `gates.fast.components` entry, in the same order. The pin keeps its
 * job (a dropped or moved
 * component still fails); a new gate is still one line in the profile
 * plus one line here.
 */
const EXPECTED_FAST_PLAN = [
	'pnpm run format:check',
	'pnpm run lint:check',
	'pnpm run architecture:check',
	// Issue #1624: the vendored-skill lock gate sits where the profile
	// declares it — before the lane-agreement gate.
	'pnpm run skills:lock:check',
	// Issue #1621: the lane declaration guard reads must agree with this
	// file's gate names, and a new gate is what makes them disagree.
	'pnpm run quality-profile:lanes:check',
	'pnpm run log:redaction:check',
	// Issue #1038: the committed-text contamination gate, declared in
	// `quality/profile.yaml` right after the log-redaction gate — both
	// are cheap static sweeps over the repository's own text.
	'pnpm run docs:contamination:check',
	'pnpm run structured-data:check',
	// Issue #621: the offline project-introduction contract reads the
	// committed snapshot the same way the structured-data gate reads its
	// contract, so it runs next to it.
	'pnpm run projects:check',
	// Issue #316: the committed home git-facts snapshot behind the
	// "現在地" section — the same kind of offline snapshot check.
	'pnpm run current:facts:check',
	// Issue #719: the committed keyboard-layout snapshot, checked the
	// same way — the recorded provenance must still describe the
	// committed bytes, and the daily refresh workflow runs this same
	// check before it publishes anything.
	'pnpm run keyboard:check',
	'pnpm run ogp:card:check',
	'pnpm run index:boundary:check',
	'pnpm run tools:check',
	// Issue #1107 / ADR-0022: the UI composition-contract gate, declared
	// in `quality/profile.yaml` right after `tools:check`.
	'pnpm run ui:contract:check',
	// Issue #1451: the GitHub-profile render-contract fingerprint and
	// the committed static stack SVGs must match the current renderer.
	'pnpm run profile:render-contract:check',
	'pnpm run profile:stack-svg:check',
	'pnpm run install:scripts:check',
	'pnpm run wrangler:independence:check',
	'pnpm run cloudflare:contract:check',
	// Issue #480: the drift gate runs immediately after the binding
	// contract it extends, so a drift finding is read next to the contract
	// finding rather than at the end of the chain.
	'pnpm run cf:config:drift:check',
	'pnpm run test:wiring:check',
	'pnpm run release:assets:check',
	'pnpm run version:check',
	'pnpm run typecheck',
	'pnpm run infisical:check:coverage',
	'pnpm run secrets:status:check',
	'pnpm run sbom:check',
	'pnpm run csrf:contract:check',
	'pnpm run compat:check',
	'pnpm run tools:provenance:check',
	'pnpm run storybook:ownership:check',
	'pnpm run copy:i18n:check',
	// Issue #437: the owner review-date gate for the time-sensitive
	// public copy. It runs right after the copy locale contract, so a
	// review-pending finding is read next to the other copy findings.
	'pnpm run copy:stale:check',
	// Issue #837 (O-8): the internal-identifier gate runs with the other
	// copy gates — a leak finding is read next to the copy findings.
	'pnpm run copy:internal-ids:check',
	'pnpm run publication:check',
	// Issue #834: the portfolio slug ledger must match the canonical
	// published set — runs with the publication gates it extends.
	'pnpm run portfolio:ledger:check',
	// Issue #734: the sitemap-membership cross-check runs right after the
	// publication ledger it compares against the sitemap generator, so a
	// disagreement is read next to the ledger finding it belongs to.
	'pnpm run sitemap:ledger:check',
	'pnpm run content:links:check',
	'pnpm run publication:redaction:check',
	'pnpm run routes:quality:check',
	'pnpm run security:headers:check',
	'pnpm run security:disclosure:check',
	'pnpm run asvs:check',
	'pnpm run html:standards:check',
	'pnpm run i18n:policy:check',
	'pnpm run test',
	'pnpm run seo:status:check',
	'pnpm run ci:pins:check',
	'pnpm run knip:check',
	'pnpm run secret:scan',
	'pnpm run a11y:reduced-motion:check',
	// Issue #396: the icon-button accessible-name contract, declared in
	// `quality/profile.yaml` right after the reduced-motion gate.
	'pnpm run a11y:icon-button-names:check',
	'pnpm run a11y:table:code:check',
	'pnpm run a11y:image-alt:check',
	// Issue #400: the text reflow / resize-text contract, declared in
	// `quality/profile.yaml` right after the image-alt gate.
	'pnpm run a11y:reflow:check',
	'pnpm run a11y:language-of-parts:check',
	// Issue #398: the heading-outline / landmark contract. It runs
	// right after the other `a11y` contracts, so an outline finding is
	// read next to the other accessibility findings.
	'pnpm run a11y:heading-landmarks:check',
	// Issue #410: the WCAG 2.2 A/AA manual review matrix, declared in
	// `quality/profile.yaml` right after the heading / landmark gate.
	// Both read the accessibility contract of the shipped surfaces; this
	// one reads the RECORD of the judgements a machine cannot make. The
	// position is deliberately NOT right after the colour-contrast gate,
	// so a gate that needs that position does not collide with this one.
	'pnpm run a11y:wcag-review-matrix:check',
	'pnpm run css:check',
	// Issue #399: the colour-contrast AA contract. It runs right after the
	// CSS gate, because both read the shipped token / stylesheet layer.
	'pnpm run a11y:contrast:check',
	// Issue #401: the tap / click target size contract. It runs right
	// after the colour-contrast contract, so the two accessibility
	// findings a reader has to judge together are read together.
	'pnpm run a11y:target-size:check',
	'pnpm run a11y:dialog-focus:check',
	// Issue #402: the screen-reader procedure ledger, declared in
	// `quality/profile.yaml` right after the contrast gate. It reads the
	// committed ledger of the manual review and keeps the RECORD honest
	// (complete step, existing surface, no automated audit passed off as
	// a human screen-reader verification).
	'pnpm run a11y:screenreader-steps:check',
	// Issue #405: the live-region / status-message contract, declared in
	// `quality/profile.yaml` right after the contrast gate.
	'pnpm run a11y:live-region:check',
	// Issue #395: the focus visibility / focus-not-obscured contract. It
	// runs right after the colour gate, because both read the shipped
	// source and the shipped stylesheet.
	'pnpm run a11y:focus-visible:check',
	// Issue #392: the offline half of the Storybook story axe audit. It
	// sits with the other accessibility gates, right after the contrast
	// contract, and it is a pure Node gate — the browser half
	// (`a11y:axe-storybook:e2e`) needs a Storybook server and is
	// therefore not part of the offline fast plan. The browser half runs
	// in CI, in the dedicated `storybook axe` job.
	'pnpm run a11y:axe-storybook:check',
	// Issue #408: the prerecorded-video caption / text-alternative
	// contract, declared in `quality/profile.yaml` right after the
	// focus-visible gate. The position is deliberately NOT right after the
	// colour-contrast gate, so it does not collide with the gates that
	// already claim that position.
	'pnpm run a11y:video-caption:check',
	'pnpm run app:icons:check',
	'pnpm run threat:model:check',
	'pnpm run release:gate:check',
	'pnpm run integration:scope:check',
	'pnpm run tools:artifact:check',
	'pnpm run assets:license:check',
	'pnpm run issue:closure:check',
];

describe('runPlan', () => {
	it('reports a signal-killed step as 128 + signal, like the old shell chain', async () => {
		const output = [];
		const code = await runPlan(['kill -TERM $$'], {
			stream: { write: (line) => output.push(line) },
		});
		assert.equal(code, 143, 'SIGTERM is 15, so the shell chain exited 143');
		assert.match(output.join(''), /\[1\/1\] kill -TERM \$\$/);
	});

	it('keeps the serial path byte-identical when jobs is 1', async () => {
		const output = [];
		// `pnpm run version:check` is parallel-safe, so jobs=1 is the
		// only way this plan proves the serial fallback still runs it
		// through spawnSync with inherited output.
		const code = await runPlan(['pnpm run version:check'], {
			jobs: 1,
			stream: { write: (line) => output.push(line) },
		});
		assert.equal(code, 0);
		assert.match(output.join(''), /\[1\/1\] pnpm run version:check/);
		assert.match(output.join(''), /\(\d+ms\)/);
	});
});

describe('the parallel-safe allowlist (Issue #1007)', () => {
	it('accepts exactly a bare `pnpm run <script>` with an audited script', () => {
		assert.equal(pnpmRunScriptOf('pnpm run format:check'), 'format:check');
		assert.equal(isParallelSafeComponent('pnpm run format:check'), true);
		assert.equal(isParallelSafeComponent('pnpm run test'), true);
	});

	it('rejects arguments, other commands and unaudited scripts', () => {
		// A trailing argument can turn a read-only check into a writer
		// (`-- --report out.html`), so only the bare invocation counts.
		for (const component of [
			'pnpm run format:check -- --fix',
			'pnpm run not:a:real:script',
			'node scripts/check/repo/architecture.mjs',
			'pnpm run build:production',
			'pnpm exec biome format .',
		]) {
			assert.equal(isParallelSafeComponent(component), false, component);
		}
	});

	it('groups consecutive safe components and isolates the rest', () => {
		const plan = [
			'pnpm run format:check',
			'pnpm run lint:check',
			'pnpm run build:production',
			'node scripts/check/release/assets.mjs',
			'pnpm run typecheck',
		];
		assert.deepEqual(segmentPlan(plan), [
			{
				parallel: true,
				items: [
					{ index: 0, command: 'pnpm run format:check' },
					{ index: 1, command: 'pnpm run lint:check' },
				],
			},
			{ parallel: false, items: [{ index: 2, command: 'pnpm run build:production' }] },
			{
				parallel: false,
				items: [{ index: 3, command: 'node scripts/check/release/assets.mjs' }],
			},
			{ parallel: true, items: [{ index: 4, command: 'pnpm run typecheck' }] },
		]);
	});

	it('keeps every current fast component parallel-safe, so a new gate is a conscious decision', () => {
		// The allowlist is the audit record. If a new `gates.fast`
		// component lands without an allowlist entry it still RUNS —
		// serially — but this pin forces the reviewer to make the
		// safety call explicit instead of letting the allowlist drift.
		const { plan } = buildPlan('fast');
		for (const command of plan) {
			assert.equal(
				isParallelSafeComponent(command),
				true,
				`${command} is not in PARALLEL_SAFE_SCRIPTS — audit it and extend scripts/_quality/gate-parallel.mjs`,
			);
		}
	});
});

describe('runParallelSegment', () => {
	const echo = (tag) => `node -e "console.log('${tag}')"`;

	it('runs gates concurrently and flushes output in plan order', async () => {
		const output = [];
		const items = [
			{ index: 0, command: echo('first') },
			{ index: 1, command: 'node -e "setTimeout(() => console.log(\'slow-second\'), 150)"' },
			{ index: 2, command: echo('third') },
		];
		const code = await runParallelSegment(items, 3, {
			jobs: 3,
			stream: { write: (line) => output.push(line) },
		});
		assert.equal(code, 0);
		const text = output.join('');
		// Deterministic plan-order flush even though "third" finished
		// before the delayed "slow-second".
		assert.ok(text.indexOf('[1/3]') < text.indexOf('[2/3]'));
		assert.ok(text.indexOf('[2/3]') < text.indexOf('[3/3]'));
		assert.match(text, /first/);
		assert.match(text, /slow-second/);
		assert.match(text, /third/);
		assert.equal((text.match(/\(\d+ms\)/g) ?? []).length, 3);
	});

	it('stops scheduling after a failure and reports the lowest plan index', async () => {
		const output = [];
		const items = [
			{ index: 0, command: 'node -e "process.exit(3)"' },
			{ index: 1, command: echo('never-scheduled') },
			{ index: 2, command: 'node -e "process.exit(7)"' },
		];
		// jobs=1 inside the segment: the first failure must prevent the
		// remaining items from ever spawning.
		const code = await runParallelSegment(items, 3, {
			jobs: 1,
			stream: { write: (line) => output.push(line) },
		});
		assert.equal(code, 3, 'the failing step’s own exit code propagates');
		const text = output.join('');
		assert.match(text, /\[1\/3\]/);
		assert.doesNotMatch(text, /\[2\/3\]/, 'later steps must not run after a failure');
		assert.doesNotMatch(text, /never-scheduled/);
	});

	it('reports the lowest-index failure when several gates fail', async () => {
		const items = [
			{ index: 0, command: 'node -e "setTimeout(() => process.exit(5), 120)"' },
			{ index: 1, command: 'node -e "process.exit(9)"' },
		];
		// jobs=2: both run; index 1 fails first chronologically but the
		// reported failure must still be the lowest plan index (0).
		const code = await runParallelSegment(items, 2, {
			jobs: 2,
			stream: { write: () => {} },
		});
		assert.equal(code, 5);
	});
});

describe('jobs resolution', () => {
	it('parses --jobs N, --jobs=N, the env var and the default', () => {
		assert.deepEqual(parseJobs(['fast', '--jobs', '2'], {}), {
			jobs: 2,
			rest: ['fast'],
		});
		assert.deepEqual(parseJobs(['fast', '--jobs=3'], {}), {
			jobs: 3,
			rest: ['fast'],
		});
		assert.deepEqual(parseJobs(['fast'], { [JOBS_ENV_VAR]: '6' }), {
			jobs: 6,
			rest: ['fast'],
		});
		// An explicit flag beats the environment.
		assert.deepEqual(parseJobs(['fast', '--jobs=2'], { [JOBS_ENV_VAR]: '6' }), {
			jobs: 2,
			rest: ['fast'],
		});
		const fallback = parseJobs(['fast'], {});
		assert.deepEqual(fallback.rest, ['fast']);
		assert.ok(fallback.jobs >= 1 && fallback.jobs <= DEFAULT_GATE_JOBS);
	});

	it('rejects invalid job counts as usage errors', async () => {
		for (const argv of [
			['fast', '--jobs'],
			['fast', '--jobs', '0'],
			['fast', '--jobs=-2'],
			['fast', '--jobs=abc'],
		]) {
			assert.equal(await main(argv, { env: {} }), 2, argv.join(' '));
		}
		assert.equal(await main(['fast'], { env: { [JOBS_ENV_VAR]: 'nope' } }), 2);
	});
});

describe('parseGateProfile', () => {
	it('reads the gates block, ignoring the rest of the document', () => {
		const { gates } = parseGateProfile(FIXTURE_PROFILE);
		assert.deepEqual(GATE_NAMES, Object.keys(gates));
		assert.deepEqual(gates.fast.components, [
			'pnpm run format:check',
			'node scripts/check/release/assets.mjs',
		]);
		assert.equal(gates.fast.cost_class, 'cheap');
		assert.equal(gates.fast.command, 'pnpm run validate:fast');
		assert.deepEqual(gates.integration.components, ['fast', 'pnpm run build:production']);
	});

	it('refuses an unknown gate rather than skipping it', () => {
		const profile = FIXTURE_PROFILE.replace('  integration:', '  smoke:');
		assert.throws(() => parseGateProfile(profile), /unknown gate "smoke"/);
	});

	it('refuses an unknown key inside a gate', () => {
		const profile = FIXTURE_PROFILE.replace('    cost_class: cheap', '    allowed_patterns:');
		assert.throws(() => parseGateProfile(profile), /unsupported key "allowed_patterns"/);
	});

	it('refuses tab indentation', () => {
		const profile = FIXTURE_PROFILE.replace('  fast:', '\tfast:');
		assert.throws(() => parseGateProfile(profile), /tab indentation/);
	});

	it('refuses an unterminated quoted value', () => {
		const profile = FIXTURE_PROFILE.replace(
			"'pnpm run build:production'",
			"'pnpm run build:production",
		);
		assert.throws(() => parseGateProfile(profile), /unterminated quoted value/);
	});

	it('refuses a list item that is not a command', () => {
		const profile = FIXTURE_PROFILE.replace(
			"      - 'node scripts/check/release/assets.mjs'",
			'      fast',
		);
		assert.throws(() => parseGateProfile(profile), /expected a "- <command>" list item/);
	});

	it('refuses a profile that declares no gate at all', () => {
		assert.throws(() => parseGateProfile('schema_version: 1\n'), /gates.fast is missing/);
	});

	it('refuses a gate with an empty component list', () => {
		const empty = FIXTURE_PROFILE.replace(
			[
				'      # a comment line inside the list',
				"      - 'pnpm run format:check' # biome format (read-only)",
				"      - 'node scripts/check/release/assets.mjs'",
				'',
			].join('\n'),
			'',
		);
		assert.throws(() => parseGateProfile(empty), /gates.fast.components is empty/);
	});
});

describe('resolveGatePlan', () => {
	const { gates } = parseGateProfile(FIXTURE_PROFILE);

	it('expands a composed gate in place, keeping declared order', () => {
		assert.deepEqual(resolveGatePlan(gates, 'integration'), [
			'pnpm run format:check',
			'node scripts/check/release/assets.mjs',
			'pnpm run build:production',
		]);
		assert.deepEqual(resolveGatePlan(gates, 'release'), [
			...resolveGatePlan(gates, 'integration'),
			'pnpm run cf-typegen:check',
		]);
	});

	it('keeps a repeated component instead of de-duplicating it', () => {
		const duplicated = parseGateProfile(
			FIXTURE_PROFILE.replace(
				"      - integration\n      - 'pnpm run cf-typegen:check'",
				"      - integration\n      - 'pnpm run cf-typegen:check'\n      - 'pnpm run cf-typegen:check'",
			),
		);
		assert.equal(
			resolveGatePlan(duplicated.gates, 'release').filter((c) => c === 'pnpm run cf-typegen:check')
				.length,
			2,
		);
	});

	it('refuses an unknown gate and a composition cycle', () => {
		assert.throws(() => resolveGatePlan(gates, 'smoke'), /unknown gate "smoke"/);
		const cyclic = parseGateProfile(
			FIXTURE_PROFILE.replace('      - integration', '      - release'),
		);
		assert.throws(() => resolveGatePlan(cyclic.gates, 'release'), /gate composition cycle/);
	});
});

describe('validateGateComponents', () => {
	it('accepts a known script and a raw command', () => {
		assert.deepEqual(validateGateComponents(['pnpm run test', 'node scripts/x.mjs'], ['test']), []);
	});

	it('rejects a pnpm run of a script that does not exist', () => {
		assert.deepEqual(validateGateComponents(['pnpm run test:nope'], ['test']), [
			'no such npm script: pnpm run test:nope (in "pnpm run test:nope")',
		]);
	});

	it('accepts trailing arguments after the script name', () => {
		const known = ['dep-audit:check'];
		assert.deepEqual(
			validateGateComponents(['pnpm run dep-audit:check -- --report x.html'], known),
			[],
		);
	});

	it('rejects a line that chains several commands', () => {
		assert.deepEqual(validateGateComponents(['pnpm run test && pnpm run typecheck'], []), [
			'one line must be one command: pnpm run test && pnpm run typecheck',
		]);
	});

	it('rejects a backgrounded command and command substitution', () => {
		for (const component of [
			'pnpm run secret:scan & pnpm run knip:check',
			'pnpm run secret:scan; pnpm run knip:check',
			'node scripts/report.mjs `git rev-parse HEAD`',
			'node scripts/report.mjs $(git rev-parse HEAD)',
		]) {
			assert.deepEqual(validateGateComponents([component], []), [
				`one line must be one command: ${component}`,
			]);
		}
	});
});

describe('the repository plan', () => {
	const profileText = readFileSync(join(REPO_ROOT, PROFILE_RELATIVE_PATH), 'utf8');
	const packageJsonText = readFileSync(join(REPO_ROOT, 'package.json'), 'utf8');
	const pkg = JSON.parse(packageJsonText);
	const { gates } = parseGateProfile(profileText);
	const plan = (gate) => resolveGatePlan(gates, gate);

	it('declares every pnpm run component against a script that exists', () => {
		for (const gate of GATE_NAMES) {
			const { problems } = planForGate({ profileText, packageJsonText, gateName: gate });
			assert.deepEqual(problems, [], `gates.${gate} declares an unrunnable component`);
		}
	});

	it('runs each gate through the exact one-line runner script, not a chain', () => {
		for (const gate of GATE_NAMES) {
			assert.equal(gates[gate].command, `pnpm run validate:${gate}`);
			assert.equal(
				pkg.scripts[`validate:${gate}`],
				`node scripts/run/quality-gates.mjs ${gate}`,
				`validate:${gate} must be exactly the runner in run mode`,
			);
		}
		assert.equal(successLine('fast', 3), '\nvalidate:fast OK — 3 declared step(s)\n');
	});

	it('keeps the integration gate a superset of the fast gate, in order', () => {
		assert.deepEqual(plan('integration').slice(0, plan('fast').length), plan('fast'));
	});

	it('keeps the release gate a superset of the integration gate', () => {
		const integration = plan('integration');
		const release = plan('release');
		assert.deepEqual(release.slice(0, integration.length), integration);
		assert.deepEqual(release.slice(integration.length), ['pnpm run cf-typegen:check']);
	});

	it('runs the cheap policy gates, typecheck and the test suite inside fast', () => {
		for (const component of [
			'pnpm run format:check',
			'pnpm run lint:check',
			'pnpm run architecture:check',
			'pnpm run quality-profile:lanes:check',
			'pnpm run test:wiring:check',
			'pnpm run typecheck',
			'pnpm run test',
			'pnpm run secret:scan',
			'pnpm run knip:check',
		]) {
			assert.ok(plan('fast').includes(component), `gates.fast must still run ${component}`);
		}
	});

	it('runs the historical validate:fast chain, gate for gate, in order', () => {
		// The historical one-line chain is the order criterion 5 protects.
		// Compare the WHOLE list: five relative orderings would not notice a
		// dropped publication / release-asset / app-icons component or a
		// component moved away from its merge-base position.
		assert.deepEqual(plan('fast'), EXPECTED_FAST_PLAN);
		// Pin the tail explicitly: `tools:artifact:check` landed at the END of
		// the merge-base chain (after `release:gate:check`), so the failure
		// path stops after every other fast gate exactly as it used to. A
		// gate added later keeps that merge-base step in place and lands
		// beside it, so every historical step keeps the position — and
		// therefore the failure path — it already had: Issue #464 added
		// `integration:scope:check` BEFORE that merge-base tail, Issue #497
		// added `assets:license:check` AFTER it, and Issue #741 added
		// `issue:closure:check` after that.
		assert.deepEqual(plan('fast').slice(-5), [
			'pnpm run release:gate:check',
			'pnpm run integration:scope:check',
			'pnpm run tools:artifact:check',
			'pnpm run assets:license:check',
			'pnpm run issue:closure:check',
		]);
	});

	it('lists the same plan the runner would execute', () => {
		const listed = execFileSync(
			process.execPath,
			[join(REPO_ROOT, RUNNER_RELATIVE_PATH), 'fast', '--list'],
			{ cwd: REPO_ROOT, encoding: 'utf8' },
		)
			.trim()
			.split('\n')
			.map((line) => line.split('\t')[1]);
		assert.deepEqual(listed, plan('fast'));
		assert.deepEqual(buildPlan('fast').plan, plan('fast'));
	});

	it('exposes the npm scripts of the manifest it validates', () => {
		assert.ok(scriptNamesOf(pkg).includes('validate:fast'));
		assert.deepEqual(scriptNamesOf({}), []);
	});

	it('refuses usage errors and never lets --list replace a gate run', async () => {
		assert.equal(await main(['smoke'], { env: {} }), 2, 'an unknown gate is a usage error');
		assert.equal(
			await main(['fast', '--nope'], { env: {} }),
			2,
			'an unknown option is a usage error',
		);
		assert.equal(
			await main(['fast', '--list'], { lifecycleEvent: undefined, env: {} }),
			0,
			'a direct diagnostic listing succeeds',
		);
		for (const lifecycleEvent of ['validate:fast', 'validate:integration', 'validate:release']) {
			assert.equal(
				await main(['fast', '--list'], { lifecycleEvent, env: {} }),
				2,
				`${lifecycleEvent} must run the plan, never print it`,
			);
		}
	});
});

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
	GITHUB_PROFILE_RENDER_CONTRACT,
	GITHUB_PROFILE_SURFACES,
	MIN_SVG_BYTES,
	auditProfileImageSurface,
	auditSnapshotHealth,
	camoContractExpectation,
	svgRenderContractGeneration,
} from './prod-smoke-github-profile.mjs';

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="200">${'x'.repeat(MIN_SVG_BYTES)}</svg>`;
const MARKED_SVG = `<svg xmlns="http://www.w3.org/2000/svg" data-render-contract="${GITHUB_PROFILE_RENDER_CONTRACT}" width="800" height="200">${'x'.repeat(MIN_SVG_BYTES)}</svg>`;

describe('auditProfileImageSurface', () => {
	it('passes a healthy SVG observation', () => {
		assert.deepEqual(
			auditProfileImageSurface('Test', '/api/v1/github-profile/vitals', {
				status: 200,
				contentType: 'image/svg+xml; charset=utf-8',
				bodyText: SVG,
			}),
			[],
		);
	});

	it('fails on non-200, wrong content type, missing svg, and tiny body', () => {
		const problems = auditProfileImageSurface('Test', '/x', {
			status: 500,
			contentType: 'text/html',
			bodyText: 'oops',
		});
		assert.equal(problems.length, 4);
	});

	it('fails when the honest-variant floor is not met', () => {
		const problems = auditProfileImageSurface('Test', '/x', {
			status: 200,
			contentType: 'image/svg+xml',
			bodyText: '<svg></svg>',
		});
		assert.ok(problems.some((p) => p.includes('bytes')));
	});

	// Issue #1451: an old-generation SVG is a perfectly healthy HTTP
	// 200 document — only the render-contract marker distinguishes it.
	it('passes a marked SVG at the current generation', () => {
		assert.deepEqual(
			auditProfileImageSurface(
				'Test',
				'/api/v1/github-profile/identity',
				{
					status: 200,
					contentType: 'image/svg+xml; charset=utf-8',
					bodyText: MARKED_SVG,
				},
				GITHUB_PROFILE_RENDER_CONTRACT,
			),
			[],
		);
	});

	it('fails an unmarked SVG when a contract is expected', () => {
		const problems = auditProfileImageSurface(
			'Test',
			'/api/v1/github-profile/identity',
			{ status: 200, contentType: 'image/svg+xml', bodyText: SVG },
			GITHUB_PROFILE_RENDER_CONTRACT,
		);
		assert.equal(problems.length, 1);
		assert.ok(problems[0].includes('no data-render-contract marker'));
	});

	it('fails a stale-generation marker when a contract is expected', () => {
		const stale = SVG.replace('<svg ', `<svg data-render-contract="v0-deadbeefdeadbeef" `);
		const problems = auditProfileImageSurface(
			'Test',
			'/api/v1/github-profile/identity',
			{ status: 200, contentType: 'image/svg+xml', bodyText: stale },
			GITHUB_PROFILE_RENDER_CONTRACT,
		);
		assert.equal(problems.length, 1);
		assert.ok(problems[0].includes('does not match current'));
	});

	it('does not require a marker when no contract is expected', () => {
		assert.deepEqual(
			auditProfileImageSurface('Test', '/x', {
				status: 200,
				contentType: 'image/svg+xml',
				bodyText: SVG,
			}),
			[],
		);
	});
});

describe('svgRenderContractGeneration', () => {
	it('extracts the marker and returns null without one', () => {
		assert.equal(svgRenderContractGeneration(MARKED_SVG), GITHUB_PROFILE_RENDER_CONTRACT);
		assert.equal(svgRenderContractGeneration(SVG), null);
	});
});

describe('camoContractExpectation', () => {
	it('maps API surface targets to their contract label', () => {
		assert.equal(
			camoContractExpectation('https://rebuildup.dev/api/v1/github-profile/identity?theme=dark'),
			'Profile identity band',
		);
		assert.equal(
			camoContractExpectation(
				'https://rebuildup.dev/api/v1/github-profile/vitals?layout=mobile&theme=light',
			),
			'Profile vitals surface',
		);
	});

	it('maps the four committed static stack SVGs', () => {
		for (const name of ['dark-desktop', 'dark-mobile', 'light-desktop', 'light-mobile']) {
			assert.equal(
				camoContractExpectation(`https://rebuildup.dev/github-profile/stack/${name}.svg`),
				'Profile stack band (static asset)',
				name,
			);
		}
	});

	it('returns null for non-contract images, foreign hosts, and bad input', () => {
		assert.equal(
			camoContractExpectation('https://rebuildup.dev/github-profile/showcase.webp'),
			null,
		);
		assert.equal(
			camoContractExpectation('https://rebuildup.dev/api/v1/github-profile/profile'),
			null,
		);
		assert.equal(
			camoContractExpectation('https://example.com/api/v1/github-profile/identity'),
			null,
		);
		assert.equal(camoContractExpectation('not a url'), null);
	});
});

describe('camo render-contract assertion (Issue #1451)', () => {
	// The regression the camo block exists for: origin serves the new
	// generation while Camo still holds the previous one. The camo URL
	// decodes to a contract surface, so the observation is audited
	// against the committed generation — a stale camo entry cannot
	// pass as current.
	it('fails when camo serves a previous-generation SVG while origin is current', () => {
		const target = 'https://rebuildup.dev/api/v1/github-profile/identity?theme=dark';
		const expectation = camoContractExpectation(target);
		assert.equal(expectation, 'Profile identity band');
		const camoOld = MARKED_SVG.replace(GITHUB_PROFILE_RENDER_CONTRACT, 'v0-0000000000000000');
		const problems = auditProfileImageSurface(
			expectation,
			`https://camo.githubusercontent.com/aa/bb -> ${target}`,
			{ status: 200, contentType: 'image/svg+xml', bodyText: camoOld },
			GITHUB_PROFILE_RENDER_CONTRACT,
		);
		assert.equal(problems.length, 1);
		assert.ok(problems[0].includes('does not match current'));
	});

	it('fails when camo still serves a pre-contract (unmarked) SVG', () => {
		// Exactly what Camo holds today: prod predates the marker, so
		// the post-deploy smoke only goes green after Camo's TTL
		// expires — the bounded window ADR-0028 §2.3 documents.
		const target = 'https://rebuildup.dev/github-profile/stack/dark-desktop.svg';
		const expectation = camoContractExpectation(target);
		assert.equal(expectation, 'Profile stack band (static asset)');
		const problems = auditProfileImageSurface(
			expectation,
			`https://camo.githubusercontent.com/cc/dd -> ${target}`,
			{ status: 200, contentType: 'image/svg+xml', bodyText: SVG },
			GITHUB_PROFILE_RENDER_CONTRACT,
		);
		assert.equal(problems.length, 1);
		assert.ok(problems[0].includes('no data-render-contract marker'));
	});

	it('passes when camo serves the current generation', () => {
		const target = 'https://rebuildup.dev/api/v1/github-profile/top-languages?theme=light';
		const expectation = camoContractExpectation(target);
		assert.deepEqual(
			auditProfileImageSurface(
				expectation,
				`https://camo.githubusercontent.com/ee/ff -> ${target}`,
				{ status: 200, contentType: 'image/svg+xml', bodyText: MARKED_SVG },
				GITHUB_PROFILE_RENDER_CONTRACT,
			),
			[],
		);
	});
});

describe('auditSnapshotHealth', () => {
	const fresh = {
		source: 'github-activity',
		state: 'fresh',
		smokeCritical: true,
		ageSeconds: 60,
	};
	const statsFresh = { ...fresh, source: 'github-stats' };
	const presenceAny = { source: 'discord-presence', state: 'stale', smokeCritical: false };

	it('passes when critical sources are fresh', () => {
		assert.deepEqual(
			auditSnapshotHealth({ json: { sources: [fresh, statsFresh, presenceAny] } }),
			[],
		);
	});

	it('fails a stale critical source but tolerates stale presence', () => {
		const problems = auditSnapshotHealth({
			json: {
				sources: [{ ...fresh, state: 'stale', ageSeconds: 200_000 }, statsFresh, presenceAny],
			},
		});
		assert.equal(problems.length, 1);
		assert.ok(problems[0].includes('github-activity'));
		assert.ok(problems[0].includes('stale'));
	});

	it('fails an absent critical source distinctly from stale', () => {
		const problems = auditSnapshotHealth({
			json: {
				sources: [
					{ ...fresh, state: 'absent', receivedAt: null, ageSeconds: null },
					statsFresh,
					presenceAny,
				],
			},
		});
		assert.equal(problems.length, 1);
		assert.ok(problems[0].includes('never landed'));
	});

	it('fails a fresh-but-degraded critical source (Issue #1457)', () => {
		const problems = auditSnapshotHealth({
			json: {
				sources: [
					{
						...fresh,
						fetchStatus: 'failed',
						completeness: 'partial',
					},
					{ ...statsFresh, fetchStatus: 'ok', completeness: 'complete' },
					presenceAny,
				],
			},
		});
		assert.equal(problems.length, 1);
		assert.ok(problems[0].includes('github-activity'));
		assert.ok(problems[0].includes('degraded'));
	});

	it('tolerates explicit complete signals and absent signal fields', () => {
		// Old deployments report no fetchStatus/completeness — the
		// classifier must not fail them on missing fields.
		assert.deepEqual(
			auditSnapshotHealth({
				json: {
					sources: [
						{ ...fresh, fetchStatus: 'ok', completeness: 'complete' },
						statsFresh,
						presenceAny,
					],
				},
			}),
			[],
		);
	});

	it('fails on missing sources and undocumented states', () => {
		const problems = auditSnapshotHealth({
			json: { sources: [{ source: 'github-activity', state: 'weird', smokeCritical: true }] },
		});
		assert.ok(problems.some((p) => p.includes('undocumented state')));
		assert.ok(problems.some((p) => p.includes('github-stats')));
		assert.ok(problems.some((p) => p.includes('discord-presence')));
	});

	it('fails when the payload is not the documented shape', () => {
		assert.equal(auditSnapshotHealth({ json: null }).length, 1);
		assert.equal(auditSnapshotHealth({ json: {} }).length, 1);
	});
});

describe('GITHUB_PROFILE_SURFACES', () => {
	it('covers every README-embedded split surface', () => {
		const paths = GITHUB_PROFILE_SURFACES.map((s) => s.path);
		for (const required of [
			'/api/v1/github-profile/identity',
			'/api/v1/github-profile/vitals',
			'/api/v1/github-profile/top-languages',
			'/api/v1/github-profile/activity-map',
			'/api/v1/github-profile/stack',
		]) {
			assert.ok(paths.includes(required), `missing ${required}`);
		}
	});
});

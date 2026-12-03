import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
	GITHUB_PROFILE_README_IMAGES,
	README_VERSION_PARAM,
	auditReadmeMarkdown,
	readmeContractImage,
	syncReadmeImageVersions,
} from './github-profile-readme.mjs';
import { GITHUB_PROFILE_RENDER_CONTRACT } from './prod-smoke-github-profile.mjs';

const GEN = 'v1-testgeneration0000';
const OTHER_GEN = 'v1-oldergeneration111';

/** Canonical unversioned URL for a required image entry. */
function imageUrl(image, version) {
	const params = Object.entries(image.params)
		.map(([k, v]) => `${k}=${v}`)
		.join('&');
	const query = [params, version ? `${README_VERSION_PARAM}=${version}` : '']
		.filter(Boolean)
		.join('&');
	return `https://rebuildup.dev${image.path}${query ? `?${query}` : ''}`;
}

/** Minimal README embedding every required image once, plus noise. */
function fixtureMarkdown(version) {
	const parts = [
		'<a href="https://rebuildup.dev/portfolio">Portfolio</a>',
		'<img src="https://rebuildup.dev/github-profile/showcase.webp" alt="showcase">',
	];
	for (const image of GITHUB_PROFILE_README_IMAGES) {
		parts.push(`<img src="${imageUrl(image, version)}" alt="${image.label}">`);
	}
	return parts.join('\n');
}

describe('syncReadmeImageVersions', () => {
	it('pins every contract image URL to the given generation', () => {
		const synced = syncReadmeImageVersions(fixtureMarkdown(null), GEN);
		for (const image of GITHUB_PROFILE_README_IMAGES) {
			assert.ok(
				synced.includes(`${imageUrl(image, GEN)}`),
				`missing pinned URL for ${image.label}`,
			);
		}
	});

	it('is idempotent — same generation produces byte-identical markdown', () => {
		const once = syncReadmeImageVersions(fixtureMarkdown(null), GEN);
		const twice = syncReadmeImageVersions(once, GEN);
		assert.equal(twice, once);
	});

	it('updates every URL when the generation changes (URL versioning contract)', () => {
		const old = syncReadmeImageVersions(fixtureMarkdown(null), OTHER_GEN);
		const updated = syncReadmeImageVersions(old, GEN);
		assert.ok(!updated.includes(OTHER_GEN), 'stale generation must be fully replaced');
		assert.equal(auditReadmeMarkdown(updated, GEN).length, 0);
	});

	it('leaves non-contract rebuildup.dev URLs untouched', () => {
		const markdown = fixtureMarkdown(GEN);
		const synced = syncReadmeImageVersions(markdown, 'v1-newgeneration999');
		assert.ok(synced.includes('showcase.webp'));
		assert.ok(synced.includes('href="https://rebuildup.dev/portfolio"'));
	});

	it('does not rewrite URLs inside HTML comments', () => {
		const commented = `<!-- <img src="https://rebuildup.dev/api/v1/github-profile/identity?theme=light"> -->`;
		const markdown = `${fixtureMarkdown(null)}\n${commented}`;
		const synced = syncReadmeImageVersions(markdown, GEN);
		assert.ok(synced.includes(commented), 'comment segment must pass through verbatim');
	});

	it('keeps byte-identity when v is already pinned but param order differs', () => {
		// `?v=GEN&theme=light` is a valid pin; re-serializing it to
		// `?theme=light&v=GEN` would create a spurious README diff.
		const markdown = fixtureMarkdown(null).replace(
			'src="https://rebuildup.dev/api/v1/github-profile/identity?theme=light"',
			`src="https://rebuildup.dev/api/v1/github-profile/identity?${README_VERSION_PARAM}=${GEN}&theme=light"`,
		);
		const synced = syncReadmeImageVersions(markdown, GEN);
		assert.ok(
			synced.includes(`?${README_VERSION_PARAM}=${GEN}&theme=light"`),
			'reordered-but-correct pin must be preserved verbatim',
		);
		// And a fully pinned doc is a sync no-op.
		assert.equal(syncReadmeImageVersions(synced, GEN), synced);
	});
});

describe('auditReadmeMarkdown', () => {
	it('passes a fully versioned README', () => {
		assert.deepEqual(auditReadmeMarkdown(fixtureMarkdown(GEN), GEN), []);
	});

	it('fails when a required image is missing', () => {
		const markdown = fixtureMarkdown(GEN)
			.split('\n')
			.filter((line) => !line.includes('activity-map') || !line.includes('layout=mobile'))
			.join('\n');
		const problems = auditReadmeMarkdown(markdown, GEN);
		assert.ok(
			problems.some((p) => p.includes('required README image missing')),
			`expected a missing-image problem, got: ${problems.join(' | ')}`,
		);
	});

	it('fails on an old-generation version pin', () => {
		const problems = auditReadmeMarkdown(fixtureMarkdown(OTHER_GEN), GEN);
		assert.ok(problems.length > 0);
		assert.ok(problems.every((p) => p.includes('does not match current render-contract')));
	});

	it('fails on a contract image URL with no version param', () => {
		const problems = auditReadmeMarkdown(fixtureMarkdown(null), GEN);
		assert.ok(problems.some((p) => p.includes('carries no "v=" version')));
	});

	it('fails on an unknown contract-surface variant', () => {
		const markdown = `${fixtureMarkdown(GEN)}\n<img src="https://rebuildup.dev/api/v1/github-profile/identity?theme=sepia&v=${GEN}">`;
		const problems = auditReadmeMarkdown(markdown, GEN);
		assert.ok(problems.some((p) => p.includes('not in the required README set')));
	});

	it('fails on an unknown static stack variant — never silently ignored', () => {
		const markdown = `${fixtureMarkdown(GEN)}\n<img src="https://rebuildup.dev/github-profile/stack/light-tablet.svg">`;
		const problems = auditReadmeMarkdown(markdown, GEN);
		assert.ok(
			problems.some((p) => p.includes('stack/light-tablet.svg')),
			`expected the unknown variant to be flagged, got: ${problems.join(' | ')}`,
		);
	});

	it('does not count images inside HTML comments toward the required set', () => {
		// Comment out one required image — the audit must still report it
		// missing rather than letting the comment satisfy the contract.
		const target = GITHUB_PROFILE_README_IMAGES.find(
			(image) =>
				image.path === '/api/v1/github-profile/identity' &&
				image.params.layout === 'mobile' &&
				image.params.theme === 'dark',
		);
		assert.ok(target);
		const markdown = fixtureMarkdown(GEN).replace(
			`<img src="${imageUrl(target, GEN)}" alt="${target.label}">`,
			`<!-- <img src="${imageUrl(target, GEN)}" alt="${target.label}"> -->`,
		);
		const problems = auditReadmeMarkdown(markdown, GEN);
		assert.ok(
			problems.some((p) => p.includes('required README image missing')),
			`expected missing-image problem, got: ${problems.join(' | ')}`,
		);
	});

	it('audits URLs whose attributes use &amp; entities', () => {
		const markdown = fixtureMarkdown(GEN).replaceAll('&', '&amp;');
		assert.deepEqual(auditReadmeMarkdown(markdown, GEN), []);
		const stale = fixtureMarkdown(OTHER_GEN).replaceAll('&', '&amp;');
		assert.ok(auditReadmeMarkdown(stale, GEN).length > 0);
	});

	it('ignores non-image links to rebuildup.dev', () => {
		const markdown = `${fixtureMarkdown(GEN)}\n<a href="https://rebuildup.dev/api/v1/github-profile/identity?theme=light">link</a>`;
		assert.deepEqual(auditReadmeMarkdown(markdown, GEN), []);
	});
});

describe('readmeContractImage', () => {
	it('classifies API surface and static stack URLs, rejects others', () => {
		assert.notEqual(
			readmeContractImage('https://rebuildup.dev/api/v1/github-profile/vitals?theme=dark'),
			null,
		);
		assert.notEqual(
			readmeContractImage('https://rebuildup.dev/github-profile/stack/dark-mobile.svg?v=x'),
			null,
		);
		assert.equal(readmeContractImage('https://rebuildup.dev/github-profile/showcase.webp'), null);
		assert.equal(readmeContractImage('https://example.com/api/v1/github-profile/vitals'), null);
		assert.equal(readmeContractImage('not a url'), null);
	});
});

describe('committed generation sanity', () => {
	it('the committed render-contract generation is well-formed', () => {
		assert.match(GITHUB_PROFILE_RENDER_CONTRACT, /^v1-[0-9a-f]{16}$/);
	});
});

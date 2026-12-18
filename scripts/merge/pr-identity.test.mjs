import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildMergeCommitMessage, evaluateMergeCandidate } from './pr-identity.mjs';

/**
 * Decision-table tests for the release-PR mis-merge guard (Issue
 * #1461). The logic is pure — every row here is a path the CLI can
 * take, and the v0-21-2 incident's exact shape (ticket merge lands
 * the release PR) is the HEAD_MISMATCH row.
 */

const TICKET_PR = {
	headRefName: '1460',
	baseRefName: 'release-0-21-2',
	title: 'fix: something (#1460)',
	isDraft: false,
	state: 'OPEN',
	mergeStateStatus: 'CLEAN',
};

const RELEASE_PR = {
	headRefName: 'release-0-21-2',
	baseRefName: 'main',
	title: 'release: v0-21-2',
	isDraft: false,
	state: 'OPEN',
	mergeStateStatus: 'CLEAN',
};

describe('evaluateMergeCandidate', () => {
	it('merges a ticket PR whose identity matches the declared expectation', () => {
		const verdict = evaluateMergeCandidate(TICKET_PR, {
			expectHead: '1460',
			expectBase: 'release-0-21-2',
		});
		assert.deepEqual(verdict, { ok: true, releaseMerge: false });
	});

	it('refuses when no expectation is declared (the bare-number incident path)', () => {
		const verdict = evaluateMergeCandidate(TICKET_PR, {});
		assert.equal(verdict.ok, false);
		assert.equal(verdict.reason, 'EXPECTATION_REQUIRED');
	});

	it('refuses when the number pointed at a different PR than intended (v0-21-2 shape)', () => {
		// The caller intended the ticket PR but the number resolved to
		// the release PR.
		const verdict = evaluateMergeCandidate(RELEASE_PR, {
			expectHead: '1460',
			expectBase: 'release-0-21-2',
		});
		assert.equal(verdict.ok, false);
		assert.equal(verdict.reason, 'HEAD_MISMATCH');
	});

	it('refuses a base mismatch even when the head matches', () => {
		const verdict = evaluateMergeCandidate(TICKET_PR, {
			expectHead: '1460',
			expectBase: 'main',
		});
		assert.equal(verdict.ok, false);
		assert.equal(verdict.reason, 'BASE_MISMATCH');
	});

	it('refuses a release PR merge unless the operator confirms the human gate', () => {
		const refused = evaluateMergeCandidate(RELEASE_PR, {
			expectHead: 'release-0-21-2',
			expectBase: 'main',
		});
		assert.equal(refused.ok, false);
		assert.equal(refused.reason, 'RELEASE_MERGE_UNCONFIRMED');

		const confirmed = evaluateMergeCandidate(RELEASE_PR, {
			expectHead: 'release-0-21-2',
			expectBase: 'main',
			allowReleaseMerge: true,
		});
		assert.deepEqual(confirmed, { ok: true, releaseMerge: true });
	});

	it('refuses a PR into main from a non-release branch', () => {
		const verdict = evaluateMergeCandidate(
			{ ...RELEASE_PR, headRefName: '1460' },
			{ expectHead: '1460', expectBase: 'main', allowReleaseMerge: true },
		);
		assert.equal(verdict.ok, false);
		assert.equal(verdict.reason, 'MAIN_MERGE_NOT_FROM_RELEASE');
	});

	it('refuses drafts and closed PRs', () => {
		const draft = evaluateMergeCandidate(
			{ ...TICKET_PR, isDraft: true },
			{ expectHead: '1460', expectBase: 'release-0-21-2' },
		);
		assert.equal(draft.reason, 'PR_IS_DRAFT');

		const merged = evaluateMergeCandidate(
			{ ...TICKET_PR, state: 'MERGED' },
			{ expectHead: '1460', expectBase: 'release-0-21-2' },
		);
		assert.equal(merged.reason, 'PR_NOT_OPEN');
	});

	it('fails closed on an unreadable mergeStateStatus', () => {
		for (const status of ['UNKNOWN', 'BLOCKED', 'DIRTY', 'UNSTABLE', 'BEHIND', 'DRAFT', '']) {
			const verdict = evaluateMergeCandidate(
				{ ...TICKET_PR, mergeStateStatus: status },
				{ expectHead: '1460', expectBase: 'release-0-21-2' },
			);
			assert.equal(verdict.ok, false, status);
			assert.equal(verdict.reason, 'PR_NOT_MERGEABLE', status);
		}
	});

	it('lets HAS_HOOKS through (a post-merge webhook is not a blocker)', () => {
		const verdict = evaluateMergeCandidate(
			{ ...TICKET_PR, mergeStateStatus: 'HAS_HOOKS' },
			{ expectHead: '1460', expectBase: 'release-0-21-2' },
		);
		assert.deepEqual(verdict, { ok: true, releaseMerge: false });
	});

	it('refuses on unreadable PR identity', () => {
		const verdict = evaluateMergeCandidate(null, {
			expectHead: '1460',
			expectBase: 'release-0-21-2',
		});
		assert.equal(verdict.ok, false);
		assert.equal(verdict.reason, 'PR_UNREADABLE');
	});
});

describe('buildMergeCommitMessage', () => {
	it('records the verified identity and the authorization reason in Git', () => {
		const { subject, body } = buildMergeCommitMessage(RELEASE_PR, {
			number: 1530,
			reason: 'owner approved the v0-21-2 release in this interaction',
			verifiedBy: 'operator',
		});
		assert.equal(subject, 'release: v0-21-2 (#1530)');
		assert.match(body, /Merged via scripts\/merge\/pr-merge\.mjs \(operator\)/);
		assert.match(body, /head=release-0-21-2 base=main state=OPEN mergeStateStatus=CLEAN/);
		assert.match(body, /Merge authorization: owner approved the v0-21-2 release/);
	});

	it('omits the authorization line when no reason was given', () => {
		const { body } = buildMergeCommitMessage(TICKET_PR, {
			number: 1460,
			verifiedBy: 'agent',
		});
		assert.equal(body.includes('Merge authorization:'), false);
	});
});

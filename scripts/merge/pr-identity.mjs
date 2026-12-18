/**
 * Release-PR mis-merge guard — pure decision logic (Issue #1461).
 *
 * The v0-21-2 incident: a `gh pr merge 1460` meant for a ticket PR
 * actually landed the release PR (`release-0-21-2 → main`), crossing
 * the human-gate boundary by hand-slip. `gh pr merge <number>` takes
 * only a number and verifies nothing, so the same slip is open to any
 * operator or agent.
 *
 * This module owns the QUESTION "is this the PR the caller intends to
 * merge" — the CLI wrapper (`pr-merge.mjs`) owns asking GitHub and
 * executing. The logic is pure so the whole decision table is unit
 * tested without network access.
 */

/**
 * @typedef {object} PrIdentity
 * @property {string} headRefName
 * @property {string} baseRefName
 * @property {string} title
 * @property {boolean} isDraft
 * @property {string} state            - GitHub issue/PR state: OPEN | CLOSED | MERGED
 * @property {string} mergeStateStatus - BEHIND | BLOCKED | CLEAN | DIRTY | DRAFT | HAS_HOOKS | UNKNOWN | UNSTABLE
 */

/**
 * @typedef {object} MergeExpectation
 * @property {string} expectHead        - the head branch the caller believes it is merging
 * @property {string} expectBase        - the base branch the caller believes it is merging into
 * @property {boolean} [allowReleaseMerge] - must be true when the target PR is itself a release PR (`base == main`)
 */

/**
 * mergeStateStatus values that let a merge go through. CLEAN is the
 * normal case; HAS_HOOKS means a repository webhook will run after
 * the merge. Everything else (BLOCKED, DIRTY, UNSTABLE, BEHIND,
 * DRAFT, UNKNOWN) stops the merge — a UNKNOWN state is not proof the
 * PR is mergeable, and fail-closed is the point of this guard.
 */
const MERGEABLE_STATES = new Set(['CLEAN', 'HAS_HOOKS']);

/**
 * Pattern of a release branch — the branch whose PR into `main` is
 * the release PR under the human gate (AGENTS.md §6). A base of
 * `main` can ONLY be legitimately reached from such a branch.
 */
const RELEASE_BRANCH_PATTERN = /^release-\d+-\d+-\d+$/;

/**
 * @param {PrIdentity} pr
 * @param {MergeExpectation} expected
 * @returns {{ ok: true, releaseMerge: boolean } | { ok: false, reason: string, message: string }}
 */
export function evaluateMergeCandidate(pr, expected) {
	if (
		!expected ||
		typeof expected.expectHead !== 'string' ||
		typeof expected.expectBase !== 'string'
	) {
		return {
			ok: false,
			reason: 'EXPECTATION_REQUIRED',
			message:
				'the caller must state what it intends to merge: pass --expect-head=<branch> and --expect-base=<branch>. A bare PR number is exactly the path that landed the wrong PR in the v0-21-2 incident.',
		};
	}

	if (!pr || typeof pr.headRefName !== 'string' || typeof pr.baseRefName !== 'string') {
		return {
			ok: false,
			reason: 'PR_UNREADABLE',
			message:
				'could not read the PR identity from GitHub — refusing to merge on unverifiable state.',
		};
	}

	if (pr.state !== 'OPEN') {
		return {
			ok: false,
			reason: 'PR_NOT_OPEN',
			message: `PR state is ${pr.state}, not OPEN — refusing.`,
		};
	}

	if (pr.isDraft) {
		return {
			ok: false,
			reason: 'PR_IS_DRAFT',
			message: 'PR is a Draft — move it to Ready for review before merging.',
		};
	}

	if (pr.headRefName !== expected.expectHead) {
		return {
			ok: false,
			reason: 'HEAD_MISMATCH',
			message: `the PR's actual head is "${pr.headRefName}", but the caller declared --expect-head="${expected.expectHead}" — this is the v0-21-2 mis-target shape. Verify the number and retry with the corrected expectation.`,
		};
	}

	if (pr.baseRefName !== expected.expectBase) {
		return {
			ok: false,
			reason: 'BASE_MISMATCH',
			message: `the PR's actual base is "${pr.baseRefName}", but the caller declared --expect-base="${expected.expectBase}" — refusing to merge against an unverified integration target.`,
		};
	}

	const releaseMerge = pr.baseRefName === 'main';
	if (releaseMerge) {
		if (!RELEASE_BRANCH_PATTERN.test(pr.headRefName)) {
			return {
				ok: false,
				reason: 'MAIN_MERGE_NOT_FROM_RELEASE',
				message: `PR into main must come from a canonical release-* branch; the head is "${pr.headRefName}". The repository's main-merge policy (AGENTS.md §6) allows only release-x-y-z → main.`,
			};
		}
		if (expected.allowReleaseMerge !== true) {
			return {
				ok: false,
				reason: 'RELEASE_MERGE_UNCONFIRMED',
				message:
					"this PR is the release PR (release-* → main) under the AGENTS.md §6 human gate. Merging it requires the repository owner's explicit approval in the current interaction; pass --allow-release-merge only when that approval exists.",
			};
		}
	}

	if (!MERGEABLE_STATES.has(pr.mergeStateStatus)) {
		return {
			ok: false,
			reason: 'PR_NOT_MERGEABLE',
			message: `mergeStateStatus is ${pr.mergeStateStatus} (mergeable: CLEAN | HAS_HOOKS) — resolve the blocking state first.`,
		};
	}

	return { ok: true, releaseMerge };
}

/**
 * Build the merge-commit subject/body that records in Git WHAT was
 * verified and WHY the merge was authorized — the acceptance
 * criterion "再発時に「どの PR を・なぜ merge したか」が Git に残る".
 *
 * @param {PrIdentity} pr
 * @param {{ number: number, reason?: string, verifiedBy: string }} ctx
 * @returns {{ subject: string, body: string }}
 */
export function buildMergeCommitMessage(pr, ctx) {
	const subject = `${pr.title} (#${ctx.number})`;
	const lines = [
		`Merged via scripts/merge/pr-merge.mjs (${ctx.verifiedBy}).`,
		`Verified identity: head=${pr.headRefName} base=${pr.baseRefName} state=${pr.state} mergeStateStatus=${pr.mergeStateStatus}.`,
	];
	if (ctx.reason) {
		lines.push(`Merge authorization: ${ctx.reason}`);
	}
	return { subject, body: lines.join('\n') };
}

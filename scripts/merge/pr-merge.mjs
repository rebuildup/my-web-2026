#!/usr/bin/env node
/**
 * Verified PR merge — the release-PR mis-merge guard (Issue #1461).
 *
 * `gh pr merge <number>` takes only a number and verifies nothing:
 * the v0-21-2 incident landed the release PR when the ticket PR was
 * meant. This CLI closes that path:
 *
 *   node scripts/merge/pr-merge.mjs <pr-number> \
 *     --expect-head=<branch> --expect-base=<branch> \
 *     [--reason "<why this merge is authorized>"] \
 *     [--allow-release-merge]   # release PR (release-* → main) only,
 *                               # after the owner's explicit approval
 *     [--execute]               # default is verify-only
 *
 * Verify-only (no --execute) prints the identity audit and exits 0 /
 * non-zero without touching GitHub. With --execute it re-evaluates,
 * prints the same audit, and runs `gh pr merge --merge` with a merge
 * commit body that records the verified identity and the
 * authorization reason, so Git itself answers "which PR was merged
 * and why" afterwards.
 *
 * Status-only by construction: no secret is ever read or printed.
 */

import { buildMergeCommitMessage, evaluateMergeCandidate } from './pr-identity.mjs';
import { spawn } from 'node:child_process';

/** @returns {never} */
function usage() {
	process.stderr.write(`usage: node scripts/merge/pr-merge.mjs <pr-number> \\
  --expect-head=<branch> --expect-base=<branch> \\
  [--reason "<why this merge is authorized>"] \\
  [--allow-release-merge] [--execute]\n`);
	process.exit(2);
}

function parseArgs(argv) {
	const args = { positional: [] };
	for (const raw of argv) {
		if (raw.startsWith('--')) {
			const eq = raw.indexOf('=');
			const key = eq === -1 ? raw.slice(2) : raw.slice(2, eq);
			const value = eq === -1 ? true : raw.slice(eq + 1);
			args[key] = value;
		} else {
			args.positional.push(raw);
		}
	}
	return args;
}

/**
 * Run `gh <args...>`, capture stdout as text, pass stderr through on
 * failure. Status-only: the caller never receives more than gh's own
 * name-level output (no secret surface exists in the pr view path).
 */
function ghJson(...args) {
	return new Promise((resolve, reject) => {
		const child = spawn('gh', args, { stdio: ['ignore', 'pipe', 'pipe'] });
		let out = '';
		let err = '';
		child.stdout.on('data', (chunk) => {
			out += chunk;
		});
		child.stderr.on('data', (chunk) => {
			err += chunk;
		});
		child.on('close', (code) => {
			if (code !== 0) {
				reject(new Error(`gh ${args.join(' ')} failed (exit ${code}): ${err.trim()}`));
			} else {
				resolve(JSON.parse(out));
			}
		});
	});
}

async function main() {
	const args = parseArgs(process.argv.slice(2));
	const number = args.positional[0];
	if (!number || !/^\d+$/.test(String(number))) usage();
	if (typeof args['expect-head'] !== 'string' || typeof args['expect-base'] !== 'string') usage();

	let pr;
	try {
		pr = await ghJson(
			'pr',
			'view',
			String(number),
			'--json',
			'headRefName,baseRefName,title,isDraft,state,mergeStateStatus',
		);
	} catch (error) {
		console.log(
			`[pr-merge] REFUSED PR_UNREADABLE — ${error instanceof Error ? error.message : String(error)}`,
		);
		process.exit(1);
	}
	const expected = {
		expectHead: args['expect-head'],
		expectBase: args['expect-base'],
		allowReleaseMerge: args['allow-release-merge'] === true,
	};

	const verdict = evaluateMergeCandidate(pr, expected);
	const execute = args.execute === true;

	// Status-only audit line — what was verified, at which decision.
	console.log(
		`[pr-merge] PR #${number}: head=${pr.headRefName} base=${pr.baseRefName} state=${pr.state} draft=${pr.isDraft} mergeStateStatus=${pr.mergeStateStatus}`,
	);
	console.log(
		`[pr-merge] expectation: head=${expected.expectHead} base=${expected.expectBase} allowReleaseMerge=${expected.allowReleaseMerge}`,
	);

	if (!verdict.ok) {
		console.log(`[pr-merge] REFUSED ${verdict.reason} — ${verdict.message}`);
		process.exit(1);
	}

	const { subject, body } = buildMergeCommitMessage(pr, {
		number: Number(number),
		reason: typeof args.reason === 'string' ? args.reason : undefined,
		verifiedBy: execute ? 'operator (scripts/merge/pr-merge.mjs --execute)' : 'verify-only',
	});

	if (!execute) {
		console.log(
			'[pr-merge] VERIFIED — verify-only run, no merge executed. Re-run with --execute to merge.',
		);
		console.log(`[pr-merge] merge commit subject: ${subject}`);
		process.exit(0);
	}

	console.log(`[pr-merge] MERGING with merge-commit subject: ${subject}`);
	const code = await new Promise((resolve) => {
		const child = spawn(
			'gh',
			['pr', 'merge', String(number), '--merge', '--subject', subject, '--body', body],
			{
				stdio: 'inherit',
			},
		);
		child.on('close', resolve);
	});
	if (code !== 0) {
		console.log(`[pr-merge] FAILED — gh pr merge exited ${code}`);
		process.exit(code);
	}
	console.log(`[pr-merge] MERGED PR #${number} (head=${pr.headRefName} base=${pr.baseRefName})`);
}

main();

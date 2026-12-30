import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { acquireSyncLock } from './ops.mjs';

const root = resolve(fileURLToPath(new URL('../../../', import.meta.url)));
const repo = 'rebuildup/my-web-2026';
const snapshot = 'src/portfolio/notion/snapshot.json';
const publication = 'src/i18n/router/publication.json';
const scratch = join(root, '.tmp/runs');
const execute = process.argv.length === 3 && process.argv[2] === '--execute';
let stage = 'setup';

function run(command, args, options = {}) {
	return execFileSync(command, args, {
		cwd: root,
		encoding: 'utf8',
		stdio: ['pipe', 'pipe', 'pipe'],
		timeout: 180000,
		maxBuffer: 8 * 1024 * 1024,
		...options,
	});
}

function refresh(dir) {
	const git = (...args) => run('git', args).trim();
	const gh = (...args) => run('gh', [...args, '--repo', repo]).trim();
	stage = 'release';
	if (git('remote', 'get-url', 'origin').replace(/\.git$/, '') !== `https://github.com/${repo}`)
		throw new Error();
	const base = run(process.execPath, ['scripts/resolve/release-base.mjs']).trim();
	if (!/^release-\d+-\d+-\d+$/.test(base)) throw new Error();
	git('fetch', '--no-tags', 'origin', `refs/heads/${base}`);
	const sha = git('rev-parse', 'FETCH_HEAD');
	// Never execute a release branch's scripts with the operator's credentials.
	// Read data only, and only while publication authority agrees.
	if (
		git('show', `${sha}:${publication}`) !== readFileSync(join(root, publication), 'utf8').trim()
	) {
		throw new Error();
	}
	const file = join(dir, 'snapshot.json');
	const before = git('show', `${sha}:${snapshot}`);
	writeFileSync(file, before);
	stage = 'ingest';
	run('infisical', [
		'run',
		'--env=dev',
		'--',
		process.execPath,
		'scripts/sync/portfolio-notion.mjs',
		'--published-only',
		'--out',
		file,
	]);
	const candidate = JSON.parse(readFileSync(file, 'utf8'));
	if (isDeepStrictEqual(JSON.parse(before), candidate)) return 'unchanged';
	stage = 'format';
	const changes = new Map();
	function propose(path, value) {
		const formatted = run(
			join(root, 'node_modules/.bin/biome'),
			['format', `--stdin-file-path=${path}`],
			{ input: JSON.stringify(value) },
		);
		if (!isDeepStrictEqual(JSON.parse(formatted), value)) throw new Error();
		changes.set(path, formatted);
	}
	propose(snapshot, candidate);
	// The release reports pin this sample's authored copy. Keep the URL,
	// fallback image, author and every other contract field independent.
	const sample = candidate.records.find((record) => record.slug === 'ugoita');
	const previous = JSON.parse(before).records.find((record) => record.slug === 'ugoita');
	if (sample && (sample.title !== previous?.title || sample.summary !== previous?.summary)) {
		const ogPath = 'tests/contract/fixtures/ogpCardSnapshot.json';
		const seoPath = 'tests/contract/fixtures/structuredDataSnapshot.json';
		const og = JSON.parse(git('show', `${sha}:${ogPath}`));
		const seo = JSON.parse(git('show', `${sha}:${seoPath}`));
		const card = og['/portfolio/ugoita'];
		card.ogTitle = sample.title;
		card.twitterTitle = sample.title;
		card.ogDescription = sample.summary;
		card.twitterDescription = sample.summary;
		seo.portfolio.creativeWork.name = sample.title;
		seo.portfolio.creativeWork.description = sample.summary;
		propose(ogPath, og);
		propose(seoPath, seo);
	}
	if (!execute) return 'change detected';

	stage = 'proposal';
	const branch = `portfolio-sync-${base.slice(8)}-${candidate.contentDigest.slice(7, 23)}`;
	const existing = JSON.parse(
		gh('pr', 'list', '--state', 'all', '--head', branch, '--base', base, '--json', 'state'),
	);
	if (existing.length) return 'already proposed';
	const remote = git('ls-remote', '--heads', 'origin', `refs/heads/${branch}`).split(/\s/)[0];
	if (!remote) {
		// A private index keeps the tagged runtime and its installed modules intact.
		const env = { ...process.env, GIT_INDEX_FILE: join(dir, 'index') };
		const index = (...args) => run('git', args, { env }).trim();
		index('read-tree', sha);
		for (const [path, input] of changes) {
			const blob = run('git', ['hash-object', '-w', '--stdin'], { input }).trim();
			index('update-index', '--cacheinfo', `100644,${blob},${path}`);
		}
		const commit = git(
			'commit-tree',
			index('write-tree'),
			'-p',
			sha,
			'-m',
			'chore(portfolio): refresh approved Notion content',
		);
		git('push', 'origin', `${commit}:refs/heads/${branch}`);
	} else {
		git('fetch', '--no-tags', 'origin', `refs/heads/${branch}`);
		// Re-verify what the remote actually holds before trusting it: the
		// branch must still point at the SHA ls-remote reported, be a
		// single-commit child of this run's base, and touch only the
		// proposed paths — each relative to the SAME base tree this run
		// read, never a moved FETCH_HEAD.
		const proposal = git('rev-parse', 'FETCH_HEAD');
		if (proposal !== remote) throw new Error();
		const parent = git('merge-base', sha, proposal);
		if (git('rev-list', '--parents', '-n', '1', proposal) !== `${proposal} ${parent}`)
			throw new Error();
		const paths = git('diff', '--name-only', parent, proposal).split('\n');
		if (paths.length !== changes.size) throw new Error();
		for (const path of paths) {
			if (!changes.has(path)) throw new Error();
			if (git('rev-parse', `${parent}:${path}`) !== git('rev-parse', `${sha}:${path}`))
				throw new Error();
			const proposed = JSON.parse(git('show', `${proposal}:${path}`));
			const expected = JSON.parse(changes.get(path));
			if (path === snapshot) {
				proposed.source.fetchedAt = expected.source.fetchedAt;
				proposed.observedAt = expected.observedAt;
			}
			if (!isDeepStrictEqual(proposed, expected)) throw new Error();
		}
	}
	gh(
		'pr',
		'create',
		'--draft',
		'--head',
		branch,
		'--base',
		base,
		'--title',
		'公開中の作品に Notion の編集内容を反映する',
		'--body',
		'Refs #1787。公開対象は変更しません。一覧・詳細・Home の表示と配信画像を確認してから統合してください。',
	);
	return 'proposed';
}

mkdirSync(scratch, { recursive: true });
const lock = acquireSyncLock(join(scratch, 'portfolio.lock'));
if (lock) {
	const dir = mkdtempSync(join(scratch, 'portfolio-'));
	const marker = join(scratch, 'portfolio-failure');
	try {
		console.log(`portfolio: ${refresh(dir)}`);
		if (execute && existsSync(marker)) writeFileSync(marker, '');
	} catch {
		console.error(`portfolio: failed at ${stage}`);
		process.exitCode = 1;
		if (execute && (!existsSync(marker) || !readFileSync(marker, 'utf8'))) {
			run('gh', [
				'issue',
				'comment',
				'1787',
				'--repo',
				repo,
				'--body',
				`Portfolio の定期取り込みが ${stage} で停止しました。次の実行時に再試行します。公開データは変更していません。`,
			]);
			writeFileSync(marker, stage);
		}
	} finally {
		rmSync(dir, { recursive: true });
		lock.release();
	}
}

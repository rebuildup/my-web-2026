/**
 * Hand-written overrides for GitHub-derived projects (Issues #316 /
 * #932). The generator supplies FACTS; this file supplies the words
 * and the exceptions — exactly the split the Epic requires
 * ("説明や例外はコード/設定で補完。基本情報の手入力を自動選定の
 * 前提にしない").
 *
 * Keys are the snapshot ids: `owner/name` for public repos,
 * `private-<hash>` for anonymised private ones. An override can
 * rename the display, replace the summary, set a weight level, or
 * exclude the project entirely. It can NEVER add a repository the
 * generator did not observe — overrides annotate, they do not invent.
 */

import type { ActivityRepoFacts } from './contract.ts';

export interface ActivityOverride {
	readonly name?: string;
	readonly summaryJa?: string;
	readonly weightLevel?: ActivityRepoFacts['weightLevel'];
	readonly exclude?: boolean;
}

export const ACTIVITY_OVERRIDES: Readonly<Record<string, ActivityOverride>> = {
	// my-web-2026 is already the roster's flagship entry: its dates and
	// commit counts come from the git snapshot (`git-facts.json`), which
	// is reproducible evidence. Publishing the same project a second
	// time as a GitHub-observed row would duplicate it under a
	// different id (Issue #967).
	'rebuildup/my-web-2026': { exclude: true },
	// Example shape (uncomment and fill as needed):
	// 'rebuildup/my-web-2026': { summaryJa: '個人 Web Platform の再構築。' },
	'rebuildup/aude-skills': {
		summaryJa: '要求と開発の改善を支える、agent・人間向けの開発 framework。',
	},
	'rebuildup/design-skills': {
		summaryJa: '実例を参照しながら2D visual artifactを設計・制作・検証する Agent Skills。',
	},
	'rebuildup/hoxay': {
		summaryJa: 'herdr の terminal session を GUI から操作する、macOS / Windows 向け client。',
	},
	'rebuildup/hoxay-plugins': {
		summaryJa: 'herdr 向けに個別導入できる agent workflow plugins。',
	},
	'rebuildup/ae-devtools': {
		summaryJa: 'After Effects の script / plugin 開発を IDE と agent から扱う toolchain。',
	},
};

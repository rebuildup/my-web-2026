/**
 * Skills — the committed evidence-linked list behind the `/about`
 * skills surface (Issue #391).
 *
 * What this module owns
 * ---------------------
 * The structured display data for the skills view: which technology
 * was used, in which role (current vs past), and WHICH work or
 * record proves it. It is data, not a surface — the presentation
 * lives in `src/about/components/SkillsList.tsx`.
 *
 * The honesty contract (Issue #391 acceptance criteria)
 * -----------------------------------------------------
 *   - Every entry carries at least one `evidence` link to the work
 *     or record that demonstrates the use. A skill with no evidence
 *     does not belong in this list — the legacy site's logo wall
 *     ("1回ちゃんと使ったというくらいを最低ライン") is exactly the
 *     shape this module refuses to reproduce.
 *   - `usage` distinguishes `current` (used in shipped work or the
 *     current toolchain today) from `past` (used in work that is
 *     finished and not part of the current toolchain).
 *   - There is NO proficiency field, by construction: the type has
 *     nowhere to put 「上級」「90%」, and `skills.test.ts` asserts the
 *     committed data carries no level-shaped key. Proficiency is
 *     never guessed; the evidence link is the claim.
 *
 * Evidence targets
 * ----------------
 * `href` is either an internal route (`/portfolio/<slug>` — resolved
 * through the canonical portfolio surface so the public-visibility
 * boundary still applies) or an absolute external URL (the legacy
 * site's history section, which is the only surviving record for
 * the pre-portfolio contest work).
 */

/** Coarse technology family — a label, not a ranking. */
export type SkillCategory = 'language' | 'framework' | 'platform' | 'sdk' | 'tool' | 'design-tool';

/** Whether the technology is part of the current toolchain. */
export type SkillUsage = 'current' | 'past';

/**
 * The body of work a skill primarily belongs to (Issue #1296).
 *
 * The `/about` skills surface used to be one flat 「現在使用 /
 * 過去に使用」 list, which read as a inventory rather than as
 * evidence of what the person builds. Grouping by context restores
 * the project relationship the audit asked for: a reader sees WHICH
 * work a technology belongs to, and the per-skill `evidence` links
 * still carry every other work that demonstrates the same use.
 *
 * `context` names the PRIMARY body of work only — a skill used by
 * several projects sits in one group and its `evidence` row lists
 * the rest, so nothing is duplicated and nothing is hidden.
 */
export type SkillContext = 'platform' | 'tastile' | 'creative-tools' | 'past';

/** A work or record that demonstrates the use. */
export interface SkillEvidence {
	readonly label: string;
	/** Internal route (`/portfolio/<slug>`) or absolute external URL. */
	readonly href: string;
}

export interface SkillEntry {
	readonly id: string;
	readonly name: string;
	readonly category: SkillCategory;
	readonly usage: SkillUsage;
	readonly context: SkillContext;
	readonly summary?: string;
	readonly evidence: readonly SkillEvidence[];
}

/** Link to the revision that substantiates a particular use, including retired projects. */
const SITE =
	'https://github.com/rebuildup/my-web-2026/blob/87445e846f666e0f57e0bd334a3810e255800136/';
const TASTILE_WEB =
	'https://github.com/tastile/tastile-web/blob/8b51c4303f9fab43fe0f820fff228d0502413a5b/README.md#L31-L45';
const EARLY_WORK =
	'https://github.com/rebuildup/my-web-2025/blob/ed1b9dff8d1e2c8df33dd747a0f5cdae3d7d00c2/src/app/about/data.ts#';
export const SKILLS: readonly SkillEntry[] = [
	{
		id: 'typescript',
		name: 'TypeScript',
		category: 'language',
		usage: 'current',
		context: 'platform',
		evidence: [
			{ label: '型検査の設定', href: `${SITE}tsconfig.json` },
			{ label: 'Tastile Web', href: TASTILE_WEB },
		],
	},
	{
		id: 'react',
		name: 'React',
		category: 'framework',
		usage: 'current',
		context: 'platform',
		evidence: [
			{
				label: '画面の組み立て',
				href: 'https://github.com/rebuildup/my-web-2026/blob/87445e846f666e0f57e0bd334a3810e255800136/src/routes/index.tsx',
			},
			{ label: 'Tastile Web', href: TASTILE_WEB },
		],
	},
	{
		id: 'tanstack-start',
		name: 'TanStack Start',
		category: 'framework',
		usage: 'current',
		context: 'platform',
		evidence: [{ label: '描画とルーティング', href: `${SITE}vite.config.ts#L3-L17` }],
	},
	{
		id: 'hono',
		name: 'Hono',
		category: 'framework',
		usage: 'current',
		context: 'platform',
		evidence: [
			{
				label: '公開 API の入口',
				href: 'https://github.com/rebuildup/my-web-2026/blob/87445e846f666e0f57e0bd334a3810e255800136/src/http/hono.ts#L1',
			},
		],
	},
	{
		id: 'panda-css',
		name: 'Panda CSS',
		category: 'tool',
		usage: 'current',
		context: 'platform',
		evidence: [{ label: 'スタイルの設定', href: `${SITE}panda.config.ts#L1-L16` }],
	},
	{
		id: 'cloudflare-workers',
		name: 'Cloudflare Workers',
		category: 'platform',
		usage: 'current',
		context: 'platform',
		evidence: [{ label: 'D1 と R2 の接続', href: `${SITE}cloudflare.config.ts#L230-L242` }],
	},
	{
		id: 'vite',
		name: 'Vite',
		category: 'tool',
		usage: 'current',
		context: 'platform',
		evidence: [{ label: 'ビルドの設定', href: `${SITE}vite.config.ts#L3-L17` }],
	},
	{
		id: 'biome',
		name: 'Biome',
		category: 'tool',
		usage: 'current',
		context: 'platform',
		evidence: [{ label: '書式と検査の設定', href: `${SITE}biome.json` }],
	},
	{
		id: 'nextjs',
		name: 'Next.js',
		category: 'framework',
		usage: 'current',
		context: 'tastile',
		evidence: [{ label: 'Web 版の構成', href: TASTILE_WEB }],
	},
	{
		id: 'kotlin',
		name: 'Kotlin',
		category: 'language',
		usage: 'current',
		context: 'tastile',
		evidence: [
			{
				label: 'Android 版のビルド設定',
				href: 'https://github.com/tastile/tastile-android/blob/8bef645246ead1c9720165f74867943f328fb945/app/build.gradle.kts#L1-L7',
			},
		],
	},
	{
		id: 'csharp',
		name: 'C#',
		category: 'language',
		usage: 'current',
		context: 'tastile',
		evidence: [
			{
				label: 'Windows 版のプロジェクト',
				href: 'https://github.com/tastile/tastile-desktop/blob/b182c39ac72830ca13022140bd201273cdc10ee7/src/TastileDesktop/TastileDesktop.csproj',
			},
		],
	},
	{
		id: 'c-plus-plus',
		name: 'C++',
		category: 'language',
		usage: 'current',
		context: 'creative-tools',
		evidence: [
			{
				label: 'MultiSlicer の処理',
				href: 'https://github.com/rebuildup/Ae_MultiSlicer/blob/c5bf994b6de6f562564037aed00902ef50e51fd7/MultiSlicer.cpp',
			},
		],
	},
	{
		id: 'after-effects-sdk',
		name: 'After Effects SDK',
		category: 'sdk',
		usage: 'current',
		context: 'creative-tools',
		evidence: [
			{
				label: 'MultiSlicer の開発環境',
				href: 'https://github.com/rebuildup/Ae_MultiSlicer/blob/c5bf994b6de6f562564037aed00902ef50e51fd7/README.md#L1-L4',
			},
			{ label: '作品紹介', href: '/portfolio/multislicer' },
		],
	},
	{
		id: 'extendscript',
		name: 'ExtendScript',
		category: 'language',
		usage: 'current',
		context: 'creative-tools',
		evidence: [{ label: '開発環境 ae-devtools', href: '/portfolio/ae-devtools' }],
	},
	{
		id: 'rust',
		name: 'Rust',
		category: 'language',
		usage: 'current',
		context: 'creative-tools',
		evidence: [
			{
				label: 'テスト補助ツール ac-test',
				href: 'https://github.com/rebuildup/ac-test/blob/1553e038a0ab77fcdbfb23aa24ae03c7ff861ab7/src/main.rs',
			},
		],
	},
	{
		id: 'scratch',
		name: 'Scratch',
		category: 'tool',
		usage: 'past',
		context: 'past',
		evidence: [{ label: '掛け算ゲーム', href: `${EARLY_WORK}L64` }],
	},
	{
		id: 'unity',
		name: 'Unity',
		category: 'tool',
		usage: 'past',
		context: 'past',
		evidence: [{ label: 'リズムゲーム', href: `${EARLY_WORK}L95` }],
	},
	{
		id: 'flask',
		name: 'Flask',
		category: 'framework',
		usage: 'past',
		context: 'past',
		evidence: [{ label: '文書エディターの試作', href: `${EARLY_WORK}L124-L126` }],
	},
];

/** The category label written next to each skill name. */
export const SKILL_CATEGORY_LABELS: Readonly<Record<SkillCategory, string>> = {
	language: '言語',
	framework: 'フレームワーク',
	platform: 'プラットフォーム',
	sdk: 'SDK',
	tool: 'ツール',
	'design-tool': '制作ツール',
};

/** The usage label used to split the list into current / past. */
export const SKILL_USAGE_LABELS: Readonly<Record<SkillUsage, string>> = {
	current: '現在使用',
	past: '過去に使用',
};

/** A group names the work. Its rows lead to the individual sources. */
export interface SkillContextGroup {
	readonly id: SkillContext;
	readonly label: string;
	readonly description?: string;
	readonly href?: string;
}

export const SKILL_CONTEXTS: readonly SkillContextGroup[] = [
	{
		id: 'platform',
		label: 'このサイト',
		description: '表示・配信・開発環境',
		href: 'https://github.com/rebuildup/my-web-2026',
	},
	{
		id: 'tastile',
		label: '予定管理アプリ Tastile',
		description: 'Web・Android・Windows',
		href: TASTILE_WEB,
	},
	{
		id: 'creative-tools',
		label: '映像制作と開発の道具',
		description: 'プラグインや作業を助けるツール',
	},
	{ id: 'past', label: '以前の制作', description: 'ゲームや Web アプリの試作' },
];

export interface SkillContextBucket {
	readonly context: SkillContextGroup;
	readonly skills: readonly SkillEntry[];
}

/** Skills currently in the toolchain, in committed order. */
export function selectCurrentSkills(skills: readonly SkillEntry[] = SKILLS): readonly SkillEntry[] {
	return skills.filter((skill) => skill.usage === 'current');
}

/** Skills from finished work, in committed order. */
export function selectPastSkills(skills: readonly SkillEntry[] = SKILLS): readonly SkillEntry[] {
	return skills.filter((skill) => skill.usage === 'past');
}

/**
 * Group skills by their primary context, in `SKILL_CONTEXTS`
 * order. Groups with no entries are dropped; skills keep their
 * committed order inside a group. A skill whose `context` is not
 * declared in `SKILL_CONTEXTS` is dropped rather than rendered
 * under a fabricated heading — the fail-closed rule the rest of
 * this module follows.
 */
export function groupSkillsByContext(
	skills: readonly SkillEntry[] = SKILLS,
): readonly SkillContextBucket[] {
	return SKILL_CONTEXTS.map((context) => ({
		context,
		skills: skills.filter((skill) => skill.context === context.id),
	})).filter((bucket) => bucket.skills.length > 0);
}

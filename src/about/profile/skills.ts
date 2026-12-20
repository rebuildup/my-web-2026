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

const PORTFOLIO = (slug: string) => `/portfolio/${slug}`;

/**
 * Evidence for the current platform itself: the public repository is
 * the work record (the site has no portfolio entry of its own).
 */
const SITE_REPO_URL = 'https://github.com/rebuildup/my-web-2026';

/**
 * Tastile is a current project but has no public portfolio entry yet;
 * `/about`'s Current section is the public record that names it.
 */
const ABOUT_URL = '/about';

const LEGACY_ABOUT_URL = 'https://yusuke-kim.com/about/';

/**
 * The committed skills list. Every `evidence` entry points at a
 * portfolio project that exists in `src/portfolio/data/seed.ts` or at the
 * legacy record for the contest-era work; `skills.test.ts` re-checks
 * the portfolio slugs against the seed so a renamed project cannot
 * leave a dead link behind.
 */
export const SKILLS: readonly SkillEntry[] = [
	// --- Current toolchain -------------------------------------------------
	{
		id: 'typescript',
		name: 'TypeScript',
		category: 'language',
		usage: 'current',
		context: 'platform',
		summary: 'my-web-2026 / tastile / Aulymo の実装言語。',
		evidence: [
			{ label: 'my-web-2026', href: SITE_REPO_URL },
			{ label: 'Tastile', href: ABOUT_URL },
			{ label: 'Aulymo', href: PORTFOLIO('aulymo-v03') },
		],
	},
	{
		id: 'react',
		name: 'React',
		category: 'framework',
		usage: 'current',
		context: 'platform',
		summary: 'my-web-2026 と Tastile の UI 実装。',
		evidence: [
			{ label: 'my-web-2026', href: SITE_REPO_URL },
			{ label: 'Tastile', href: ABOUT_URL },
		],
	},
	{
		id: 'tanstack-start',
		name: 'TanStack Start',
		category: 'framework',
		usage: 'current',
		context: 'platform',
		summary: 'my-web-2026 の Web framework。',
		evidence: [{ label: 'my-web-2026', href: SITE_REPO_URL }],
	},
	{
		id: 'hono',
		name: 'Hono',
		category: 'framework',
		usage: 'current',
		context: 'platform',
		summary: 'my-web-2026 の外部 HTTP boundary (`/api/v1/*` 等)。',
		evidence: [{ label: 'my-web-2026', href: SITE_REPO_URL }],
	},
	{
		id: 'panda-css',
		name: 'Panda CSS',
		category: 'framework',
		usage: 'current',
		context: 'platform',
		summary: 'my-web-2026 の styling 基盤。',
		evidence: [{ label: 'my-web-2026', href: SITE_REPO_URL }],
	},
	{
		id: 'cloudflare-workers',
		name: 'Cloudflare Workers / D1 / R2',
		category: 'platform',
		usage: 'current',
		context: 'platform',
		summary: 'my-web-2026 の runtime とデータ層。',
		evidence: [{ label: 'my-web-2026', href: SITE_REPO_URL }],
	},
	{
		id: 'vite',
		name: 'Vite',
		category: 'tool',
		usage: 'current',
		context: 'platform',
		summary: 'my-web-2026 / Tastile の build toolchain。',
		evidence: [
			{ label: 'my-web-2026', href: SITE_REPO_URL },
			{ label: 'Tastile', href: ABOUT_URL },
		],
	},
	{
		id: 'biome',
		name: 'Biome',
		category: 'tool',
		usage: 'current',
		context: 'platform',
		summary: 'my-web-2026 の format / lint 基盤。',
		evidence: [{ label: 'my-web-2026', href: SITE_REPO_URL }],
	},
	{
		id: 'kotlin',
		name: 'Kotlin',
		category: 'language',
		usage: 'current',
		context: 'tastile',
		summary: 'Tastile の Android client 実装。',
		evidence: [{ label: 'Tastile', href: ABOUT_URL }],
	},
	{
		id: 'rust',
		name: 'Rust',
		category: 'language',
		usage: 'current',
		context: 'tastile',
		summary: 'Tastile の desktop / backend 側で使用。',
		evidence: [{ label: 'Tastile', href: ABOUT_URL }],
	},
	{
		id: 'tauri',
		name: 'Tauri',
		category: 'framework',
		usage: 'current',
		context: 'tastile',
		summary: 'Tastile の desktop client。',
		evidence: [{ label: 'Tastile', href: ABOUT_URL }],
	},
	{
		id: 'c-plus-plus',
		name: 'C++',
		category: 'language',
		usage: 'current',
		context: 'creative-tools',
		summary: 'MultiSlicer の After Effects native plugin 実装。',
		evidence: [{ label: 'MultiSlicer', href: PORTFOLIO('multislicer') }],
	},
	{
		id: 'after-effects-sdk',
		name: 'After Effects SDK',
		category: 'sdk',
		usage: 'current',
		context: 'creative-tools',
		summary: 'MultiSlicer の effect plugin 開発。',
		evidence: [{ label: 'MultiSlicer', href: PORTFOLIO('multislicer') }],
	},
	{
		id: 'extendscript',
		name: 'ExtendScript',
		category: 'language',
		usage: 'current',
		context: 'creative-tools',
		summary: 'Aulymo の After Effects 向け tool 実装。',
		evidence: [{ label: 'Aulymo', href: PORTFOLIO('aulymo-v03') }],
	},
	// --- Past use ----------------------------------------------------------
	{
		id: 'unity',
		name: 'Unity',
		category: 'platform',
		usage: 'past',
		context: 'past',
		summary:
			'U-16 プログラミングコンテスト向けのゲーム制作で使用。現在の制作 toolchain には含まれない。',
		evidence: [{ label: '旧サイト 経歴', href: LEGACY_ABOUT_URL }],
	},
	{
		id: 'scratch',
		name: 'Scratch',
		category: 'tool',
		usage: 'past',
		context: 'past',
		summary: 'U-16 プログラミングコンテスト2023 の作品制作で使用。',
		evidence: [{ label: '旧サイト 経歴', href: LEGACY_ABOUT_URL }],
	},
	{
		id: 'flask',
		name: 'Flask',
		category: 'framework',
		usage: 'past',
		context: 'past',
		summary: 'ドキュメントエディター Web アプリ試作で使用（旧サイト記載）。',
		evidence: [{ label: '旧サイト 経歴', href: LEGACY_ABOUT_URL }],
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

/**
 * The context groups the skills surface renders, in committed
 * order (Issue #1296). `href` links the group header to the work
 * that anchors it — the platform's repository, the `/about`
 * current section for Tastile (no public portfolio entry yet),
 * the MultiSlicer case study for the After Effects tools, and the
 * legacy record for finished work.
 */
export interface SkillContextGroup {
	readonly id: SkillContext;
	readonly label: string;
	readonly description?: string;
	readonly href?: string;
}

export const SKILL_CONTEXTS: readonly SkillContextGroup[] = [
	{
		id: 'platform',
		label: 'my-web-2026',
		description: 'このサイト自身の platform stack。',
		href: SITE_REPO_URL,
	},
	{
		id: 'tastile',
		label: 'Tastile',
		description: 'scheduling product の multi-client stack。',
		href: ABOUT_URL,
	},
	{
		id: 'creative-tools',
		label: 'After Effects tools',
		description: 'script / plugin / extension の制作基盤。',
		href: PORTFOLIO('multislicer'),
	},
	{
		id: 'past',
		label: '過去の制作',
		description: '現在の toolchain には含まれない、完了した制作での使用。',
		href: LEGACY_ABOUT_URL,
	},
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

/**
 * The /about skills plane's CATEGORY ROWS (Issue #1555 round-3 audit):
 * the same lane grouping the GitHub profile's stack band renders
 * (`src/http/github-profile/works/stack-icons.ts#STACK_GROUPS` — the
 * owner's approved `Design & media` / `Code & platform` split), pointed
 * at the committed public icon assets
 * (`public/github-profile/skills/*.svg`, dark chip face). This file
 * does NOT import the HTTP obligation (AGENTS.md §3): the grouping is
 * restated here as owned page content, and
 * `skills-icon-assets.test.ts` cross-checks every id against the
 * committed files, which is what keeps the restatement honest.
 */
export interface SkillIconGroup {
	readonly label: string;
	readonly icons: readonly { readonly id: string; readonly src: string; readonly title: string }[];
}

const ICON_ASSET_BASE = '/github-profile/skills';

function icon(id: string, title: string) {
	return { id, src: `${ICON_ASSET_BASE}/${iconSrc(id)}`, title };
}

/**
 * The committed asset's variant name: most icons carry a `-dark` /
 * `-light` chip pair (the DARK chip is the skillicons.dev face the 2025
 * wall used); some ship one variant only.
 */
function iconSrc(id: string): string {
	// Keep in sync with the committed files; the test verifies.
	const singleVariant = new Set([
		'aftereffects',
		'c',
		'cpp',
		'csharp',
		'css',
		'dotnet',
		'git',
		'golang',
		'html',
		'illustrator',
		'javascript',
		'p5js',
		'photoshop',
		'premiere',
		'rust',
		'sass',
		'sqlite',
		'swift',
		'typescript',
		'xd',
	]);
	return singleVariant.has(id) ? `${id}.svg` : `${id}-dark.svg`;
}

const DESIGN_MEDIA_IDS = [
	'figma',
	'blender',
	'photoshop',
	'illustrator',
	'aftereffects',
	'premiere',
	'xd',
	'p5js',
	'unity',
	'tailwind',
	'sass',
] as const;

const CODE_PLATFORM_IDS = [
	'typescript',
	'javascript',
	'python',
	'rust',
	'golang',
	'csharp',
	'cpp',
	'c',
	'swift',
	'bash',
	'powershell',
	'react',
	'nextjs',
	'nodejs',
	'bun',
	'dotnet',
	'html',
	'css',
	'vite',
	'vercel',
	'supabase',
	'pnpm',
	'npm',
	'gradle',
	'androidstudio',
	'visualstudio',
	'vscode',
	'github',
	'git',
	'gcp',
	'cloudflare',
	'sqlite',
	'markdown',
	'notion',
	'linux',
	'ubuntu',
	'debian',
] as const;

const TITLES: Readonly<Record<string, string>> = {
	figma: 'Figma',
	blender: 'Blender',
	photoshop: 'Photoshop',
	illustrator: 'Illustrator',
	aftereffects: 'After Effects',
	premiere: 'Premiere Pro',
	xd: 'Adobe XD',
	p5js: 'p5.js',
	unity: 'Unity',
	tailwind: 'Tailwind CSS',
	sass: 'Sass',
	typescript: 'TypeScript',
	javascript: 'JavaScript',
	python: 'Python',
	rust: 'Rust',
	golang: 'Go',
	csharp: 'C#',
	cpp: 'C++',
	c: 'C',
	swift: 'Swift',
	bash: 'Bash',
	powershell: 'PowerShell',
	react: 'React',
	nextjs: 'Next.js',
	nodejs: 'Node.js',
	bun: 'Bun',
	dotnet: '.NET',
	html: 'HTML',
	css: 'CSS',
	vite: 'Vite',
	vercel: 'Vercel',
	supabase: 'Supabase',
	pnpm: 'pnpm',
	npm: 'npm',
	gradle: 'Gradle',
	androidstudio: 'Android Studio',
	visualstudio: 'Visual Studio',
	vscode: 'VS Code',
	github: 'GitHub',
	git: 'Git',
	gcp: 'Google Cloud',
	cloudflare: 'Cloudflare',
	sqlite: 'SQLite',
	markdown: 'Markdown',
	notion: 'Notion',
	linux: 'Linux',
	ubuntu: 'Ubuntu',
	debian: 'Debian',
};

export const SKILL_ICON_GROUPS: readonly SkillIconGroup[] = [
	{
		label: 'Design & media',
		icons: DESIGN_MEDIA_IDS.map((id) => icon(id, TITLES[id] ?? id)),
	},
	{
		label: 'Code & platform',
		icons: CODE_PLATFORM_IDS.map((id) => icon(id, TITLES[id] ?? id)),
	},
];

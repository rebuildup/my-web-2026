import type { AboutData } from './types.ts';

/**
 * Repo-controlled source of truth for the `/about` narrative copy.
 *
 * `identity` / `interests` / `current` / `future` /
 * `externalHandles` are stored as in-repo TypeScript constants
 * (rather than JSON) so the page loader can type-check the shape
 * at build time and the editorial coordinate system stays free
 * of an extra loader. `experienceSlugs` is the narrative-ordered
 * subset of `/portfolio` items the page should surface — the
 * actual projects are fetched through `src/portfolio/load.ts` so
 * the public visibility boundary is preserved.
 *
 * Cross-references:
 *   - `docs/personal/domain.md` §11 narrative invariants — no
 *     fabricated affordances, no skill percentages, no current
 *     metrics framed as current value.
 *   - `docs/decisions/about-cv-contact.md` §「/about
 *     structure」 — the repo-controlled copy is bound here, the
 *     experience subset flows from `portfolio`.
 *   - Decision §「How to apply」 — the page is fail-closed: if a
 *     handle, an identity field, or a curated slug disappears, the
 *     page renders less, never fabricates an alternative.
 *
 * Update policy:
 *   `docs/personal/domain.md` §14 (Freshness guidance) treats
 *   identity (`high` stability), interests (`medium` — revisit
 *   every half year), current / future / externalHandles
 *   (`low` — update as the underlying state changes) at different
 *   freshness horizons. Treat this file the same way: identity
 *   rows rarely change; `current` / `future` change whenever the
 *   actual project / role state changes; `externalHandles`
 *   change whenever a channel is opened or retired.
 */

export const ABOUT_DATA: AboutData = {
	identity: {
		name: '木村友亮 / Yusuke Kimura',
		handle: 'samuido',
		firstName: 'Yusuke',
		lastName: 'Kimura',
		role: '宇部高専 制御情報工学科 本科4年 / developer & creator',
		lead: 'Web アプリや映像を作っています。映像制作で使う After Effects のプラグインやスクリプトも開発・配布しています。',
		secondary: 'samuido / 361do / rebuildup は、いずれも私の活動名です。',
	},
	interests: [
		{
			title: '映像と開発',
			description: '映像を作る中で試した表現を、次の作品でも使える道具にしています。',
		},
		{
			title: '公開したあとも',
			description: '自分の制作で使いながら、操作画面や配布方法、使い方の説明まで見直します。',
		},
	],
	// Narrative subset of public+published portfolio projects.
	// Ordered as the visitor should read them (story arc), not the
	// canonical `pinned → display_order → updated_at → id` sort.
	// Slugs that no longer resolve to a public project are dropped
	// at load time — this list does not pin visibility itself.
	experienceSlugs: ['my-web-2025', 'multislicer', 'aulymo-v03', 'reel-2025'],
	current: [
		'このサイトに、これまでの作品とツールを移しています。',
		'予定を管理する Tastile の Web 版、Android 版、デスクトップ版とサーバー側を開発しています。',
		'After Effects 用のスクリプトやプラグイン、拡張機能を作っています。',
		'AI エージェントを使って調査や実装、動作確認を行い、試した手順を記録しています。',
	],
	future: {
		active: [
			'卒業後はフロントエンドを中心に、ソフトウェア開発の仕事を目指しています。',
			'就職後も個人で作品を作り、ソースコードの公開やツールの配布を続けたいと考えています。',
		],
		parked: [
			'開発・映像・デザインの新規制作依頼は、現在受け付けていません。',
			'プラグインやツールの販売先を BOOTH 以外に広げる時期は未定です。',
		],
	},
	externalHandles: [
		{
			label: 'GitHub (rebuildup)',
			href: 'https://github.com/rebuildup',
		},
		{
			label: 'X (samuido)',
			href: 'https://x.com/samuido',
		},
		{
			label: 'BOOTH (361do)',
			href: 'https://samuido.booth.pm',
		},
	],
} as const;

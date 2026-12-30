import { isPublishedPage } from '../../i18n/router/publication.ts';

/**
 * `/links` — the published external-link inventory (Issue #390).
 *
 * This directory and its profile subset supply Home, /about and Person
 * as well as /links. The predecessor's list is a starting point only.
 * Verify accounts against their owners before carrying them forward.
 *
 *   - The `yusuke-kim.com` profile / portfolio / gallery rows pointed
 *     at the predecessor domain. The successor platform owns
 *     `/about` and `/portfolio`, so those rows became internal links
 *     (`external: false`) instead of external URLs — the gallery
 *     rows (develop / video / design) have no 2026 equivalent and
 *     are dropped rather than pointed at a 404.
 *   - The two `mailto:` rows are NOT carried over. Issue #390 scopes
 *     this surface to "承認した URL のみ" and forbids growing private
 *     contact channels on its own; the published contact routes
 *     stay owned by `src/contact/channels.json`, and this page links
 *     to `/contact` instead of restating an address.
 *
 * A display name or repository owner does not imply a handle on
 * another service.
 *
 * No entry here may carry an email address, a phone number, or a
 * personal-data-shaped literal: `src/about/**` is a declared
 * published-content root for `scripts/check-publication/redaction.mjs`
 * (D001 fires on any `local@domain` shape).
 */

/** One row of the links page. */
export interface AboutLink {
	readonly id: string;
	/** Display title — the service / account name. */
	readonly title: string;
	/** Absolute `https:` URL, or an internal `/path` for on-site rows. */
	readonly url: string;
	/** Short qualifier shown beside the title (handle, audience, note). */
	readonly description: string;
	/** `true` renders the external-link affordance (`target=_blank`). */
	readonly external: boolean;
}

/** A labelled group of links. */
export interface AboutLinkGroup {
	readonly id: string;
	readonly label: string;
	readonly labelEn: string;
	readonly links: readonly AboutLink[];
}

function account(id: string, title: string, url: string, description: string): AboutLink {
	return { id, title, url, description, external: true };
}

// Issue #1739. These identities are linked by the owner profile at
// github.com/rebuildup/rebuildup. Keep the Person set deliberately
// narrower than the directory of accounts, groups and other services.
const github = account('github', 'GitHub', 'https://github.com/rebuildup', 'rebuildup');
const development = account(
	'x-tech',
	'X（開発・技術）',
	'https://x.com/361do_sleep',
	'@361do_sleep',
);
const design = account(
	'x-design',
	'X（映像・デザイン）',
	'https://x.com/361do_design',
	'@361do_design',
);
const booth = account('booth', 'BOOTH', 'https://361do.booth.pm/', '361doのBOOTH');

export const PROFILE_HANDLES = [
	{ label: 'GitHub (rebuildup)', href: github.url },
	{ label: development.title, href: development.url },
	{ label: design.title, href: design.url },
	{ label: 'BOOTH (361do)', href: booth.url },
] as const;

/**
 * Ordered link groups. Order is editorial (the order a reader meets
 * them), ported from the 2025 `links` / `contactLinks` arrays.
 */
const linkGroups: readonly AboutLinkGroup[] = [
	{
		id: 'site',
		label: 'このサイト',
		labelEn: 'On this site',
		links: [
			{
				id: 'portfolio',
				title: '作品',
				url: '/portfolio',
				description: '開発・映像・デザイン',
				external: false,
			},
			{
				id: 'contact',
				title: 'お問い合わせ',
				url: '/contact',
				description: '用件別の X プロフィール',
				external: false,
			},
			{
				id: 'commission',
				title: '制作依頼',
				url: '/commission',
				description: '受付休止中・制作分野と作例',
				external: false,
			},
		],
	},
	{
		id: 'accounts',
		label: 'アカウント',
		labelEn: 'Accounts',
		links: [
			development,
			design,
			github,
			account(
				'linkedin',
				'LinkedIn',
				'https://www.linkedin.com/in/yusuke-kimura-835055398/',
				'Yusuke Kimura',
			),
			account('youtube', 'YouTube', 'https://www.youtube.com/@361do_sleep', '@361do_sleep'),
			account('discord', 'Discord Server', 'https://discord.gg/qmCGSBmc28', 'いど端'),
			booth,
			account('bluesky', 'BlueSky', 'https://bsky.app/profile/361do.bsky.social', '361do'),
		],
	},
	{
		id: 'development',
		label: '開発',
		labelEn: 'Development',
		links: [
			account('zenn', 'Zenn', 'https://zenn.dev/361do_sleep', '361do_sleep'),
			account('qiita', 'Qiita', 'https://qiita.com/samuido', 'samuido'),
			account('atcoder', 'AtCoder', 'https://atcoder.jp/users/rebuild', 'rebuild'),
			account('gitty', 'Gitty', 'https://gitty-code.com/user/rebuildup', 'rebuildup'),
		],
	},
	{
		id: 'games',
		label: 'ゲーム・その他',
		labelEn: 'Games & more',
		links: [
			account('tetrio', 'Tetrio', 'https://ch.tetr.io/u/samuido', 'samuido'),
			account('osu', 'osu!', 'https://osu.ppy.sh/users/36986836', 'samuido'),
			account('duolingo', 'Duolingo', 'https://www.duolingo.com/profile/samuido', 'samuido'),
		],
	},
];

export const ABOUT_LINK_GROUPS: readonly AboutLinkGroup[] = linkGroups.map((group) => ({
	...group,
	links: group.links.filter((link) => link.external || isPublishedPage(link.url)),
}));

/** Flattened inventory — tests and future consumers read this. */
export const ABOUT_LINKS: readonly AboutLink[] = ABOUT_LINK_GROUPS.flatMap((group) => group.links);

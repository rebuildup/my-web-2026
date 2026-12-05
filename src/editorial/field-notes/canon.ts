/**
 * The shared editorial canon — Issue #1266 goal §15 (commit c4f79c8d).
 *
 * §15.2/§15.3 fix ONE publication design that every proposal must
 * present: the same work selection, the same order, the same copy,
 * the same evidence links. The differences between the three design
 * candidates are the composition, space, operation and time they use
 * to present THIS content — never a different content set.
 *
 * Every fact here is verified against the committed data sources:
 *   - work slugs / roles / links: `src/portfolio/notion/generated/
 *     snapshot.json` (contentDigest sha256:824c8df2…, records
 *     `published` + `public`)
 *   - identity: `src/about/data.ts#identity`
 *   - current focus: `src/home/current/roster.ts` (recordedOn
 *     2026-11-24) — the route passes the live roster rows; this
 *     module only carries the presentation copy.
 *   - material rights: `quality/asset-license-inventory.json`
 *     (github-profile-works = MIT, repository-generated),
 *     `docs/verification/legal/pet-melty-rights-review.md` (Melty =
 *     owner attestation 2026-11-01), the festival plate's MIT
 *     licence shipped beside it (`festival-LICENSE`).
 *
 * This is a COMPARISON-CANDIDATE editorial decision. The public
 * canonical selection (`src/portfolio/selected.ts`), the CMS
 * publication state and the README work selection are NOT changed by
 * this module.
 *
 * Claims that the data does not make are not written here: no
 * proficiency rates, no user counts, no award records, no
 * "全ビジュアル単独著作" for the festival site, and the MV's
 * singing / mix / edit / illustration credits stay attributed to
 * their owners.
 */

export interface CanonMaterial {
	/** Runtime path of the processed asset (under `public/`). */
	readonly src: string;
	readonly alt: string;
	readonly width: number;
	readonly height: number;
	/**
	 * What the image IS — printed as the figure caption. The
	 * MultiSlicer plate names its provenance (a part of the product's
	 * introduction artwork, not a live render).
	 */
	readonly caption: string;
}

export interface CanonWork {
	/** The snapshot slug this entry presents. */
	readonly slug: string;
	readonly title: string;
	readonly roleJa: string;
	readonly year: string;
	readonly mediumJa: string;
	readonly descriptionJa: string;
	/** The work's own material when the proposal shows a fixed plate. */
	readonly material: CanonMaterial;
	/** The operations the detail page offers, in display order. */
	readonly actions: readonly {
		readonly label: string;
		readonly href: string;
		/** External links open in a new tab with `noopener`. */
		readonly external: boolean;
	}[];
}

/**
 * One resolved lead work: the canon entry below plus the cover the
 * portfolio obligation resolved for it at request time. The canon's
 * own material is the fallback so a plate never renders an empty
 * frame. Proposal display kits render THIS shape; the canon stays
 * the single content authority (goal §15.2).
 */
export interface CanonLeadRow {
	readonly slug: string;
	readonly title: string;
	readonly roleJa: string;
	readonly year: string;
	readonly descriptionJa: string;
	readonly mediumJa: string;
	/** What the plate's image IS (the material's provenance caption). */
	readonly materialCaption: string;
	readonly coverUrl: string;
	readonly coverAlt: string;
	readonly coverWidth: number | null;
	readonly coverHeight: number | null;
}

/** The three lead works — order IS the display order (goal §15.2). */
export const CANON_LEAD_WORKS: readonly CanonWork[] = [
	{
		slug: 'multislicer',
		title: 'MultiSlicer',
		roleJa: 'プラグイン開発',
		year: '2025',
		mediumJa: 'After Effects プラグイン',
		descriptionJa: '画像をスライスする、After Effects のエフェクトプラグイン。',
		material: {
			src: '/proposals/canon/multislicer-artwork.webp',
			alt: 'MultiSlicerの製品紹介図版。青いグラフィックが斜めにスライスされている。',
			width: 1000,
			height: 580,
			caption: '製品紹介図版の一部',
		},
		actions: [
			{ label: 'デモ・映像を見る', href: 'https://youtu.be/X7XddKpTolw', external: true },
			{ label: 'BOOTHで配布を見る', href: 'https://361do.booth.pm/items/6872180', external: true },
			{
				label: 'GitHubでソースを見る',
				href: 'https://github.com/rebuildup/Ae_MultiSlicer',
				external: true,
			},
		],
	},
	{
		slug: 'kosen-fes-2025',
		title: '宇部高専祭ウェブサイト2025',
		roleJa: 'Web開発・グラフィック制作',
		year: '2025',
		mediumJa: 'Web / グラフィック',
		descriptionJa: '高専祭のテーマグラフィックから、ステージ案内・会場マップまで。',
		material: {
			src: '/proposals/canon/festival-ticket.webp',
			alt: '宇部高専祭2025の黄色いチケット図版。テーマのPOP!と開催情報。',
			width: 1034,
			height: 566,
			caption: '高専祭のチケット図版',
		},
		actions: [
			{ label: '公式サイトを見る', href: 'https://www2.ube-k.ac.jp/fes2025/', external: true },
			{
				label: 'GitHubでソースを見る',
				href: 'https://github.com/rebuildup/kosen-fes-2025',
				external: true,
			},
		],
	},
	{
		slug: 'seishun',
		title: '青春コンプレックス',
		roleJa: 'MV制作',
		year: '2026',
		mediumJa: 'Music video',
		descriptionJa: 'darupoi様の3ヶ国語カバー楽曲のミュージックビデオ。',
		// The cover resolves from the portfolio loader at request time
		// (`public` + `published` boundary); this static record is the
		// fallback the surfaces use when the row cannot resolve — the
		// published cover derivative already committed for the GitHub
		// profile works.
		material: {
			src: '/github-profile/works/seishun.webp',
			alt: '青春コンプレックスMVの公開カバー。イラストと韓国語・日本語の歌詞の映像構成。',
			width: 1200,
			height: 1200,
			caption: '公開済みMVカバー / darupoi様',
		},
		actions: [
			{
				label: 'MVとクレジットを見る',
				href: 'https://www.youtube.com/watch?v=B0qWZH3e5ik',
				external: true,
			},
		],
	},
] as const;

/** Related-work pointers the detail surfaces offer (goal §15.4). */
export const CANON_RELATED_WORKS: Readonly<
	Record<string, readonly { readonly slug: string; readonly label: string }[]>
> = {
	multislicer: [{ slug: 'aulymo-v03', label: 'Aulymo_v03 — リリックモーションのAeスクリプト' }],
};

/** The home's identity copy (goal §15.2 P-identity). */
export const CANON_IDENTITY = {
	name: '木村友亮 / samuido',
	headlineTop: 'ソフトウェアと',
	headlineBottom: '映像・デザイン。',
	introTop: 'Web、After Effects のツール、映像。',
	introBottom: '公開している制作物を紹介します。',
	/** The quiet domain strip under the hero stage — each names a work. */
	domains: [
		{ label: 'After Effects のツール', slug: 'multislicer' },
		{ label: 'Web・グラフィック', slug: 'kosen-fes-2025' },
		{ label: '映像制作', slug: 'seishun' },
	],
} as const;

/**
 * The home's current-focus band (goal §15.2 A-current): a SHORT
 * summary of the primary roster entry plus the route to /now, where
 * all four entries expand. The roster's own wording is passed by the
 * caller from `src/home/current/roster.ts`; the recordedOn label
 * here is presentation copy only.
 */
export const CANON_CURRENT = {
	heading: 'my-web-2026',
	recordedLabel: '注力状況の記録',
	nowHref: '/now',
} as const;

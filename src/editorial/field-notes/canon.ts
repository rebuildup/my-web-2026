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
 */

export interface CanonMaterial {
	/** Runtime path of the curated work-native asset (under `public/`). */
	readonly src: string;
	readonly alt: string;
	readonly width: number;
	readonly height: number;
	/** What the image IS — printed as the figure caption. */
	readonly caption: string;
}

export interface CanonAction {
	readonly label: string;
	readonly href: string;
	/** External links open in a new tab with `noopener`. */
	readonly external: boolean;
}

export interface CanonDiagram {
	readonly eyebrow: string;
	readonly heading: string;
	readonly src: string;
	readonly alt: string;
	readonly width: number;
	readonly height: number;
	readonly caption: string;
	readonly note: string;
}

export interface CanonWork {
	/** The snapshot slug this entry presents. */
	readonly slug: string;
	readonly title: string;
	/** Compact title for tight selectors when needed. */
	readonly shortTitle: string;
	readonly roleJa: string;
	readonly year: string;
	readonly mediumJa: string;
	readonly descriptionJa: string;
	/** Short summary of verifiable artifacts (e.g. デモ / 配布 / ソース). */
	readonly evidenceSummaryJa: string;
	/** The work's own curated visual material (goal §15.4: work-native, not site screenshot). */
	readonly material: CanonMaterial;
	/** The operations the detail page offers, in display order. */
	readonly actions: readonly CanonAction[];
	/** Optional honest conceptual diagram (never presented as live render). */
	readonly diagram?: CanonDiagram;
	/** Related works to link from detail without empty thumbnail frames. */
	readonly related?: readonly { readonly slug: string; readonly label: string }[];
}

export interface CanonLeadRow {
	readonly slug: string;
	readonly title: string;
	readonly shortTitle: string;
	readonly roleJa: string;
	readonly year: string;
	readonly descriptionJa: string;
	readonly mediumJa: string;
	readonly evidenceSummaryJa: string;
	readonly materialCaption: string;
	readonly coverUrl: string;
	readonly coverAlt: string;
	readonly coverWidth: number | null;
	readonly coverHeight: number | null;
	readonly actions: readonly CanonAction[];
}

/** The three lead works — order IS the display order (goal §15.2). */
export const CANON_LEAD_WORKS: readonly CanonWork[] = [
	{
		slug: 'multislicer',
		title: 'MultiSlicer',
		shortTitle: 'MultiSlicer',
		roleJa: 'プラグイン開発',
		year: '2025',
		mediumJa: 'After Effects プラグイン',
		descriptionJa: '画像をスライスする、After Effects のエフェクトプラグイン。',
		evidenceSummaryJa: 'デモ / 配布 / ソース',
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
		diagram: {
			eyebrow: '公開実装から見る',
			heading: '分割を、再現できる形に。',
			src: '/proposals/canon/slicing-model.svg',
			alt: 'MultiSlicerの分割と描画の関係。Seedと分割数から分割位置を計算し、Angle/Shift/Widthで座標変換して描画する模式図。',
			width: 760,
			height: 320,
			caption: '実装の模式図 — プラグインの実行結果ではありません',
			note: '公開ソースコードに基づき、Seed と分割数から分割位置を計算し、Angle / Shift / Width で座標変換して描画する流れを整理しています。',
		},
		related: [{ slug: 'aulymo-v03', label: 'Aulymo_v03 — リリックモーションのAeスクリプト' }],
	},
	{
		slug: 'kosen-fes-2025',
		title: '宇部高専祭ウェブサイト2025',
		shortTitle: '宇部高専祭2025',
		roleJa: 'Web開発・グラフィック制作',
		year: '2025',
		mediumJa: 'Web / グラフィック',
		descriptionJa: '高専祭のテーマグラフィックから、ステージ案内・会場マップまで。',
		evidenceSummaryJa: '公式サイト / ソース',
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
		shortTitle: '青春コンプレックス',
		roleJa: 'MV制作',
		year: '2026',
		mediumJa: 'Music video',
		descriptionJa: 'darupoi様の3ヶ国語カバー楽曲のミュージックビデオ。',
		evidenceSummaryJa: 'MV / クレジット',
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

/** Look up one canon work by slug. */
export function findCanonWork(slug: string): CanonWork | undefined {
	return CANON_LEAD_WORKS.find((work) => work.slug === slug);
}

/** The home's identity copy (goal §15.2 P-identity). */
export const CANON_IDENTITY = {
	name: '木村友亮 / samuido',
	headlineTop: 'ソフトウェアと',
	headlineBottom: '映像・デザイン。',
	introTop: 'Web、After Effects のツール、映像を制作。',
	introBottom: '2028年3月卒業予定。ソフトウェア／フロントエンド志望。',
	/** The quiet domain strip under the hero stage — each names a work. */
	domains: [
		{ label: 'After Effects のツール', slug: 'multislicer' },
		{ label: 'Web・グラフィック', slug: 'kosen-fes-2025' },
		{ label: '映像制作', slug: 'seishun' },
	],
} as const;

/** The home's current-focus band (goal §15.2 A-current). */
export const CANON_CURRENT = {
	heading: 'my-web-2026',
	recordedLabel: '注力状況の記録',
	nowHref: '/now',
} as const;

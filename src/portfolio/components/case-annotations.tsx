import type { ReactNode } from 'react';
import { css } from '../../../styled-system/css';

/**
 * Case annotations — per-project presentation notes the committed
 * snapshot cannot carry (Issue #1266 round-4, g04 review).
 *
 * The portfolio case study is data-driven: section bodies come from
 * the Notion snapshot, so a page-specific DIAGRAM or a caption that
 * says WHERE on a screenshot a judgment appears has no column to
 * live in. This module is the repo-controlled place for exactly
 * that — authored presentation keyed by slug, the same pattern as
 * `src/portfolio/selected.ts`. An entry here is a claim about ONE
 * published work; it must restate facts the project's own sections
 * and the repository's architecture already own, never invent a
 * result. A slug with no entry renders nothing extra.
 */

export interface CaseAnnotation {
	/**
	 * A small diagram of the design judgment the implementation
	 * section argues — rendered between the section heading and the
	 * prose/screen rail, full measure.
	 */
	readonly implementationDiagram?: ReactNode;
	/**
	 * Caption override for the evidence (成果) screen: where on the
	 * published screenshot the judgment the section argues actually
	 * appears. `null` keeps the media row's own caption.
	 */
	readonly evidenceCaption?: string;
	/**
	 * Region map for the evidence screen (Issue #1266 round-6,
	 * g04): the implementation diagram names lanes; this list says
	 * WHERE each lane appears — or deliberately does not appear —
	 * on the published screenshot, so the reader can trace the
	 * design judgment to the result with their eyes, not only
	 * with the prose.
	 */
	readonly evidenceRegions?: readonly { readonly region: string; readonly note: string }[];
	/**
	 * Zoomed crops of the evidence screen (Issue #1266 round-11,
	 * g04): the outcome chapter must show WHERE on the published
	 * page each decision appears, so instead of re-printing the
	 * same full screenshot the implementation chapter already
	 * showed, each entry renders the screen cropped to the region
	 * the note names (`objectPosition` picks the band,
	 * `aspectRatio` sets the zoom). `region` matches an
	 * `evidenceRegions` entry so a lane covered by a crop is not
	 * repeated as a text row.
	 */
	readonly evidenceCrops?: readonly {
		readonly region: string;
		readonly note: string;
		readonly objectPosition: string;
		readonly aspectRatio: string;
	}[];
	/**
	 * Short annotations beside the implementation diagram
	 * (Issue #1266 round-11, g04): each row names one lane of the
	 * drawn decision and the fact that lane rests on, so the
	 * 実装 chapter shows 構成図 + 注釈 — the design judgment —
	 * without borrowing the outcome screen for it.
	 */
	readonly implementationNotes?: readonly { readonly region: string; readonly note: string }[];
}

const annotationNodeClass = css({
	display: 'inline-flex',
	flexDirection: 'column',
	gap: '1',
	paddingBlock: '2',
	paddingInline: '3',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	borderRadius: 'sm',
	backgroundColor: 'bg.canvas',
	minWidth: '0',
});

const annotationTitleClass = css({
	fontFamily: 'sans',
	fontSize: 'md',
	fontWeight: '700',
	color: 'text.default',
});

const annotationSubClass = css({
	fontFamily: 'mono',
	fontSize: 'xs',
	color: 'text.muted',
});

const annotationArrowClass = css({
	fontFamily: 'mono',
	fontSize: 'md',
	color: 'text.muted',
});

/**
 * my-web-2026 — the judgment the implementation section states:
 * TanStack Start owns the UI and internal operations, Hono owns
 * the external HTTP boundary, and BOTH ship inside the one
 * Cloudflare Worker deployment (AGENTS.md §2/§3). The diagram draws
 * that split as two lanes meeting at the Worker — the relation the
 * prose names, visible before it is read.
 */
const MY_WEB_2026_IMPLEMENTATION_DIAGRAM = (
	<div
		className={css({
			display: 'flex',
			alignItems: 'flex-start',
			flexWrap: 'wrap',
			gap: '3',
			// Issue #1266 round-9 (g04) — the page owns the diagram's
			// beat now: the implementation act pairs it with the
			// outcome screen inside one grid, so the node carries no
			// margin of its own.
			marginBlock: '0',
			padding: '6',
			borderWidth: '1px',
			borderStyle: 'solid',
			borderColor: 'border.subtle',
			borderRadius: 'md',
			backgroundColor: 'bg.surface',
		})}
	>
		<div
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '3',
				minWidth: '0',
			})}
		>
			<span className={annotationSubClass}>公開ページ側 / public pages</span>
			<div className={css({ display: 'flex', flexWrap: 'wrap', gap: '3' })}>
				<span className={annotationNodeClass}>
					<span className={annotationTitleClass}>TanStack Start</span>
					<span className={annotationSubClass}>routes · SSR · server functions</span>
				</span>
				<span className={annotationNodeClass}>
					<span className={annotationTitleClass}>React 19</span>
					<span className={annotationSubClass}>UI components</span>
				</span>
			</div>
		</div>
		<span aria-hidden="true" className={annotationArrowClass}>
			→
		</span>
		<span className={annotationNodeClass}>
			<span className={annotationTitleClass}>Cloudflare Worker</span>
			<span className={annotationSubClass}>src/server.ts — 1 deployment</span>
		</span>
		<span aria-hidden="true" className={annotationArrowClass}>
			→
		</span>
		<div
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '3',
				minWidth: '0',
			})}
		>
			<span className={annotationSubClass}>外部 HTTP 境界 / external boundary</span>
			<span className={annotationNodeClass}>
				<span className={annotationTitleClass}>Hono</span>
				<span className={annotationSubClass}>/api/v1/* · /webhooks/* · /oauth/*</span>
			</span>
		</div>
	</div>
);

const CASE_ANNOTATIONS: Readonly<Record<string, CaseAnnotation>> = {
	'my-web-2026': {
		implementationDiagram: MY_WEB_2026_IMPLEMENTATION_DIAGRAM,
		// The evidence screen is the published portfolio index. The
		// judgment — public pages and the external HTTP boundary are
		// two lanes of ONE Worker — is visible as: the whole screen
		// is the TanStack Start public page (nav + work grid), while
		// the Hono boundary never appears on a page screen at all; it
		// lives at /api/v1/* on the same deployment.
		evidenceCaption:
			'公開版ポートフォリオ一覧 — 画面全体が TanStack Start の公開ページ側。Hono の外部 HTTP 境界（/api/v1/*）はページの画面には現れず、同一 Worker 内の別経路として動く。',
		// Round-6 (g04): the diagram's two lanes mapped onto the
		// actual screen — the public-pages lane IS the whole
		// screenshot, the HTTP-boundary lane is the part of the
		// system a page capture can never show.
		// Round-11 (g04): the outcome chapter no longer re-prints the
		// full screen — it shows the judgment's footprint as zoomed
		// crops. Both crops read the SAME published index shot at
		// square-ish frames (`object-position` picks the band), so
		// 「該当箇所の拡大」 is literal: the nav/headline band and
		// the work grid, magnified. The two lanes a page capture can
		// never show (the Hono boundary, the Worker merge point)
		// stay as `evidenceRegions` text rows — an honest "not on
		// this screen" is itself the annotation.
		evidenceCrops: [
			{
				region: '公開ページ lane — TanStack Start',
				note: '画面上部 — ナビと見出し。file-based routes が SSR した公開ページ側の出力。',
				objectPosition: 'left top',
				aspectRatio: '1 / 1',
			},
			{
				region: '公開ページ lane — TanStack Start',
				note: '画面右側 — 作品グリッドの列。公開 portfolio index が同じ lane で配信される部分。',
				objectPosition: 'right top',
				aspectRatio: '1 / 1',
			},
		],
		// Round-11 (g04): the implementation chapter's annotations —
		// one row per diagram lane, restating the fact that lane
		// owns (AGENTS.md §2/§3 owns the contract; this page only
		// points at it).
		implementationNotes: [
			{
				region: '公開ページ lane — TanStack Start',
				note: 'file-based routes が公開ページを所有し、内部操作は createServerFn に閉じる。',
			},
			{
				region: '外部 HTTP 境界 lane — Hono',
				note: '/api/v1/* ・ /webhooks/* ・ /oauth/* ・ /integrations/* だけを外部境界として公開。',
			},
			{
				region: '合流点 — Cloudflare Worker',
				note: 'src/server.ts が path prefix で dispatch — ページも API も 1 つの deployment。',
			},
		],
		evidenceRegions: [
			{
				region: '公開ページ lane — TanStack Start',
				note: '画面全体（ナビ + 作品グリッド）がこの lane の出力。file-based routes が SSR した公開ページ。',
			},
			{
				region: '外部 HTTP 境界 lane — Hono',
				note: 'この画面には現れない。/api/v1/* ・ /webhooks/* は同一 Worker 内の別経路で、実装図の右レーンに相当。',
			},
			{
				region: '合流点 — Cloudflare Worker',
				note: '両レーンが 1 つのデプロイ（src/server.ts の path dispatch）に合流する。ページも API も同じ Worker が配信。',
			},
		],
	},
};

/** The annotation for one project slug, or `undefined`. */
export function caseAnnotationFor(slug: string): CaseAnnotation | undefined {
	return CASE_ANNOTATIONS[slug];
}

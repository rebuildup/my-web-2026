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
	 * Frame ratio override for the evidence screen (Issue #1266
	 * round-15, g04): the published capture is a fixed bitmap, so
	 * when part of it must not be shown — the my-web-2026 capture
	 * has the site's cookie-consent banner baked into its bottom
	 * edge — the frame crops it with `object-fit: cover` anchored
	 * top instead of asking for a re-upload. `undefined` keeps the
	 * default `16 / 9` frame.
	 */
	readonly evidenceFrameAspectRatio?: string;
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
	 * Short annotations beside the implementation diagram
	 * (Issue #1266 round-11, g04): each row names one lane of the
	 * drawn decision and the fact that lane rests on, so the
	 * 実装 chapter shows 構成図 + 注釈 — the design judgment —
	 * without borrowing the outcome screen for it.
	 */
	readonly implementationNotes?: readonly { readonly region: string; readonly note: string }[];
	/**
	 * Forward trace for the implementation chapter (Issue #1266
	 * round-13, g04): the round-12 review asked 実装 and 成果 to
	 * read as ONE continuous composition — the diagram's lanes must
	 * be bound to the matching spot on the published screen with
	 * SHORT captions, not only argued in prose two chapters apart.
	 * Each row names one diagram lane (`region`, the same label the
	 * diagram and `implementationNotes` use) and the short caption
	 * of where — or whether — it appears on the outcome screen
	 * (`note`). Rendered as a bridge band at the end of the
	 * implementation chapter with a jump link into the evidence
	 * chapter, whose `evidenceRegions` stays the detailed map.
	 */
	readonly outcomeTrace?: readonly { readonly region: string; readonly note: string }[];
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
		// Round-12 (g04): the outcome chapter shows the published
		// screen ONCE, large and uncropped — the round-11 square
		// crops cut the page's own headings mid-word at the frame
		// edge, and a second image would have had to argue a
		// different outcome the project does not publish. The whole
		// screenshot IS the framing where the heading↔works-grid
		// relation reads; `evidenceRegions` below carries the
		// lane-by-lane trace, including the honest "not on this
		// screen" rows a page capture can never show.
		evidenceCaption:
			'公開版ポートフォリオ一覧の上部 — ナビゲーションと作品グリッドが見える範囲が TanStack Start の公開ページ側。画面下部の同意バナーは掲載範囲から外している。Hono の外部 HTTP 境界（/api/v1/*）はページの画面には現れず、同一 Worker 内の別経路として動く。',
		// Round-15 (g04): the committed capture has the site's cookie
		// consent banner baked into its bottom ~18%. The R2 object is
		// immutable publication data, so the frame re-crops it: a
		// 9/4 frame on the 16/9 bitmap keeps the top ~79% — every
		// pixel of page content — and drops the banner band.
		evidenceFrameAspectRatio: '9 / 4',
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
		// Round-13 (g04): the forward half of the trace — the same
		// three lanes the diagram draws, each bound to the matching
		// spot on the published screen in one short caption. The
		// evidence chapter's `evidenceRegions` remains the detailed
		// map; this strip is the signpost that makes 実装 → 成果 one
		// composition instead of two adjacent chapters.
		outcomeTrace: [
			{
				region: '公開ページ lane — TanStack Start',
				note: '画面全体（ナビ + 作品グリッド）— この lane が SSR した公開ページ。',
			},
			{
				region: '外部 HTTP 境界 lane — Hono',
				note: 'この画面には現れない — /api/v1/* は同一 Worker 内の別経路。',
			},
			{
				region: '合流点 — Cloudflare Worker',
				note: 'ページと API を 1 つの deployment が配信 — src/server.ts の path dispatch。',
			},
		],
	},
};

/** The annotation for one project slug, or `undefined`. */
export function caseAnnotationFor(slug: string): CaseAnnotation | undefined {
	return CASE_ANNOTATIONS[slug];
}

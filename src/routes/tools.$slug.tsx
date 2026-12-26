import { createFileRoute, notFound } from '@tanstack/react-router';
import { useCallback, useRef } from 'react';
import type { HTMLAttributeReferrerPolicy, ReactNode } from 'react';
import { css } from '../../styled-system/css';
import { PublicNav } from '../editorial/menu';
import { breadcrumbsChrome } from '../editorial/menu/Breadcrumbs.styles.ts';
import { BreadcrumbJsonLd, Breadcrumbs } from '../editorial/menu/Breadcrumbs.tsx';
import { PageSection } from '../editorial/primitives/blocks/scaffold/PageSection.tsx';
import { Badge } from '../editorial/primitives/controls/Badge.tsx';
import { Button } from '../editorial/primitives/controls/Button.tsx';
import { Panel } from '../editorial/primitives/feedback/Panel.tsx';
import { Stack, listResetClassName } from '../editorial/primitives/layout/Flow.tsx';
import { MaterialSymbol } from '../editorial/primitives/media/Symbol.tsx';
import {
	ARROW_FORWARD_PATH,
	CLOSE_PATH,
	INFO_PATH,
} from '../editorial/primitives/media/materialSymbolPaths.ts';
import {
	bodySansMd,
	eyebrowMonoXs,
	monoSmDefault,
	noteSansSm,
	sizeTitle,
} from '../editorial/primitives/type/shared-styles.ts';
import type {
	AcceptedToolMessage,
	EmbedViolation,
	ToolHostMessageDeclaration,
} from '../tools/embed/policy.ts';
import type { EmbedPrivacyViolation } from '../tools/embed/privacy.ts';
import type { BlockedToolView, DisabledToolView } from '../tools/public.ts';
import { loadToolPage } from '../tools/public.ts';
import { useToolHostMessage } from '../tools/useToolHostMessage.ts';

/**
 * TanStack Start route for any Tool iframe shell.
 *
 * Issue #195 (2026-09-29) extended this route to render a
 * "Coming soon" placeholder for `host_disabled` Tools instead of
 * throwing `notFound()` for every slug that is not embeddable.
 * The `/tools` index page now lists every manifest entry, so
 * `/tools/<slug>` must produce a meaningful response when the
 * user clicks through to a `host_disabled` Tool.
 *
 * Loader behaviour:
 *
 *   - slug not in manifest at all       → throw notFound()
 *     (404 page; this is the "genuinely missing" case.)
 *   - slug in manifest, embeddable      → return PublicToolSummary
 *     and render the iframe as before.
 *   - slug in manifest, host_disabled   → return a placeholder
 *     shape (`{ state: 'disabled', tool }`) and render the
 *     "Coming soon" copy + disabled_reason + back-link.
 *
 * The route throws `notFound()` when the slug is genuinely absent
 * from the manifest. `notFoundComponent` (Issue #183) renders
 * `ToolNotFound` instead of falling back to TanStack's
 * `<p>Not Found</p>` default. The component reuses the editorial
 * primitives (`Container`, `SectionHeading`) and links back to
 * `/tools`, so the 404 path is a meaningful surface — not a blank
 * page with a default string. The breadcrumb chain also drops the
 * `/tools/$slug` leaf when the loader throws (see
 * `src/editorial/menu/route-labels.ts`), so the visible chrome
 * stops at "Home > Tools" rather than misleadingly showing a
 * stub "Tool" leaf for a slug that does not exist.
 *
 * Chrome convention — three owner decisions in sequence:
 *
 *   - Issue #1616: `__root.tsx` mounts the shared header for the public
 *     shell paths. `/tools/<slug>` is deliberately NOT one of them —
 *     whether this page shows chrome at all depends on the Tool's own
 *     embeddability (Issue #911), which is a render-time fact, so the
 *     page keeps its own `<PublicNav />` call.
 *   - 2026-11-01 (Issue #785): the owner abolished Issue #288 and put
 *     `<PublicNav />` / `<Breadcrumbs />` / `<BreadcrumbJsonLd />` back
 *     on EVERY `/tools/<slug>` state — 「`/tools` は index・詳細とも
 *     PublicNav とパンくずを戻す。 #288 を全面廃止する。」 — and the
 *     subtraction was done by layout (`ToolChrome` stacked chrome and
 *     frame in one `100dvh` flex column).
 *   - 2026-11-05 (Issue #911): the owner narrowed that restoration to
 *     the states that do NOT show a Tool — 「各ツールはヘッダーなどを
 *     いれず、各ツール全画面でそれぞれ使われるようにする」. The
 *     embeddable shell renders NO chrome and
 *     gives the whole viewport to the Tool (`100dvh`, no subtraction
 *     layout); the 404 / `host_disabled` / `blocked` placeholders keep
 *     `ToolChrome` because a visitor who is not using a Tool still has
 *     to be able to leave. The `/tools` index is a list page, not
 *     「各ツール」, so it keeps its chrome (#785 stands for it).
 *
 * Case-insensitive lookup (Issue #183): the manifest schema
 * constrains slugs to `[a-z0-9][a-z0-9-]{0,127}` but a visitor
 * arriving from a third-party link or a stale bookmark may type
 * `/tools/ProtoType` (display case). The loader lowercases the URL
 * parameter before consulting the registry so display-case URLs
 * still resolve to the canonical lowercase slug. The canonical URL
 * itself remains lowercase (`/tools/prototype`) — this is URL
 * tolerance, not a canonicalisation contract.
 *
 * This is a THIRD published URL slug space, and it is the one URL
 * space the Issue #433 Unicode policy does NOT classify. The loader
 * folds case with `.toLowerCase()` instead of routing `params.slug`
 * through `classifySlugCandidate`, which means
 * `/tools/MultiSlicer` and `/tools/multislicer` resolve to one
 * published identity. The grammar is ASCII-only
 * (`src/tools/manifest.schema.json`), so no non-ASCII character can
 * reach this path today; what stays unresolved is the case-folding
 * tolerance. Recorded as an open owner decision in
 * `docs/adr/ADR-0017-unicode-normalization-and-url-slug-separation.md`
 * §6.4 — do not read `pnpm run i18n:policy:check` as coverage here: the
 * gate has no rule for case folding a URL parameter. Retiring the
 * tolerance is Issue #183's behaviour change, not this file's call.
 *
 * Fail-closed embed policy (Issue #465): the loader runs
 * `evaluateToolEmbedPolicy()` (src/tools/embed/policy.ts) over the
 * manifest entry BEFORE deciding to render a frame. Three states:
 *
 *   - `embeddable` — the entry satisfies every referrer / origin /
 *     privacy rule. The iframe renders with the DECLARED
 *     `referrerPolicy` (and `allow`); nothing is defaulted here. A
 *     first-party `same_origin_static` Tool carries NO `sandbox`
 *     (ADR-0020) — the frame is a layout / URL / CSS-DOM container,
 *     not a security boundary. Only an `external_exception` frame
 *     renders one.
 *   - `blocked`   — the entry violates the policy. The route renders
 *     a placeholder naming each violation code and NO iframe, so a
 *     manifest edit cannot silently downgrade a live Tool's contract
 *     (e.g. declaring a sandbox on a first-party entry, adding
 *     `allow-same-origin` to an external one, or pointing
 *     `entry_html` at a foreign origin).
 *   - `disabled`  — the manifest marks the Tool `host_disabled`
 *     (nothing to police; see the "Coming soon" copy below).
 *
 * Third-party contact contract (Issue #498): the loader ALSO runs
 * `evaluateEmbedPrivacy()` (`src/tools/embed/privacy.ts`) over the same
 * entry. A violation blocks the frame exactly like an embed violation.
 * The former `click_to_load` consent gate was removed by owner decision
 * (PR #914): the iframe mounts directly, and the manifest's
 * `delivery.privacy` declaration remains the published disclosure of
 * which origins the framed document may contact.
 *
 * The `embeddable` branch also carries the Tool's `host_message`
 * declaration into `ToolEmbedShell`, which is the only place a
 * `message` listener can be attached for a Tool frame — and it
 * attaches one only when the manifest declares a contract. With no
 * declaration (today: every Tool), an unexpected message from the
 * frame reaches no host code at all.
 */
export const Route = createFileRoute('/tools/$slug')({
	loader: async ({ params }) => {
		// Issue #1005/#1009: the whole state machine — slug tolerance,
		// embed-policy evaluation, the third-party contact contract and
		// every view projection — runs inside `loadToolPage`, a
		// `createServerFn` boundary in `src/tools/public.ts`. The
		// manifest never enters the client bundle, and the hydration
		// payload carries only the fields each state renders.
		const data = await loadToolPage({ data: { slug: params.slug } });
		if (data.state === 'missing') throw notFound();
		return data;
	},
	head: ({ loaderData }) => {
		// TanStack calls `head()` server-side even when the loader
		// throws `notFound()` (the route still needs an HTTP <head>
		// before the notFound boundary can short-circuit). Guard
		// against `loaderData` being undefined — fall back to a
		// generic head instead of crashing the SSR pipeline. The
		// fallback deliberately declares NO canonical: a 404 document
		// must not name a canonical URL (the public-route head gate,
		// Issue #418, fails the build on `not-found.canonical-present`).
		if (!loaderData) {
			return {
				meta: [{ title: 'Tool — my-web-2026' }, { name: 'robots', content: 'noindex' }],
			};
		}
		if (loaderData.state === 'disabled') {
			const tool = loaderData.tool;
			const url = `https://rebuildup.dev/tools/${tool.slug}`;
			return {
				meta: [
					{ title: `${tool.display_name} — coming soon — my-web-2026 Tools` },
					{
						name: 'description',
						content: `${tool.display_name} is registered in the my-web-2026 Tool Registry but not yet integrated.`,
					},
					{ property: 'og:url', content: url },
					{ name: 'robots', content: 'noindex' },
				],
				links: [{ rel: 'canonical', href: url }],
			};
		}
		if (loaderData.state === 'blocked') {
			return {
				meta: [
					{ title: `${loaderData.tool.display_name} — blocked — my-web-2026 Tools` },
					{
						name: 'description',
						content: `${loaderData.tool.display_name} is not embedded because its registry entry violates the host embed policy or the third-party contact contract.`,
					},
					{ name: 'robots', content: 'noindex' },
				],
			};
		}
		const tool = loaderData.public;
		const url = `https://rebuildup.dev/tools/${tool.slug}`;
		return {
			meta: [
				{ title: `${tool.display_name} — my-web-2026 Tools` },
				{
					name: 'description',
					content: tool.description,
				},
				{ property: 'og:url', content: url },
				// Explicit noindex for Tool iframe shell routes — Tool content
				// is served at /tools/<slug>/<artifact_path>/, and the host
				// shell is intentionally not part of the public canonical
				// surface. Operators can flip this once the Tool surface
				// graduates from pilot to production.
				//
				// Issue #418: the exclusion is declared in
				// `INDEX_EXCLUSIONS` (scripts/ogp/card.mjs), so
				// the gate reads this as a recorded decision rather than
				// as drift, and it still requires the canonical below.
				{ name: 'robots', content: 'noindex' },
			],
			links: [{ rel: 'canonical', href: url }],
		};
	},
	notFoundComponent: ToolNotFound,
	component: ToolRoute,
});

/**
 * The chrome column the states that do NOT show a Tool render inside
 * (owner decision 2026-11-01 — Issue #785; narrowed by the owner
 * decision of 2026-11-05 — Issue #911).
 *
 * `ToolChrome` now wraps exactly three surfaces: the 404, the
 * `host_disabled` placeholder and the `blocked` placeholder. The
 * embeddable shell does NOT come through here any
 * more — #911 gave it the whole viewport, so this column exists for
 * the surfaces where a visitor is NOT using a Tool and therefore still
 * needs the site chrome to leave.
 *
 * The page is a full-height column: `PublicNav` and the breadcrumb band
 * keep their natural height, and whatever comes after them is the
 * placeholder's own area. `minHeight: '100dvh'` (not `height`) so a
 * short viewport can still grow the document rather than clip the
 * chrome, and the content area carries `minHeight: '0'` so the flex
 * track is allowed to give it exactly the leftover space instead of the
 * content's intrinsic height.
 */
const toolColumn = css({
	display: 'flex',
	flexDirection: 'column',
	minHeight: '100dvh',
});

/**
 * The Tool's own area: no chrome, no subtraction.
 *
 * `height: '100dvh'` is the whole contract #911 asks for. The
 * pre-#911 version was `flex: '1 1 auto'` + `min-height: 0` inside
 * `ToolChrome`'s `100dvh` column, i.e. `viewport - chrome`; with the
 * chrome gone there is nothing left to subtract from, and keeping a
 * flex track would only reintroduce the intrinsic-150px iframe
 * problem the flex was there to solve. A definite `100dvh` parent also
 * lets the iframe use `height: '100%'` instead of growing into a flex
 * track.
 */
const frameArea = css({
	width: '100%',
	height: '100dvh',
	minWidth: '0',
	overflow: 'hidden',
});

function ToolChrome({ children }: { children: ReactNode }) {
	return (
		<div className={toolColumn}>
			<PublicNav />
			<Breadcrumbs className={breadcrumbsChrome} />
			<BreadcrumbJsonLd />
			{children}
		</div>
	);
}

/**
 * Issue #1570 — the chrome states recomposed in the Home tone.
 *
 * The embeddable shell above is NOT part of this redesign: owner
 * decision #911 gives the Tool the whole viewport, and #1551 protects
 * every Tool's own operations and contract, so the recomposition lands
 * on the three surfaces where a visitor is NOT inside a Tool — the
 * 404, the `host_disabled` placeholder and the `blocked` placeholder.
 * Each used to be the exact shape the round-3 rules forbid (a heading
 * with elements stacked under it, bare on the ground); each is now one
 * white Panel (the Home card basis — flat `bg.surface`, radius `md`,
 * Issue #1554) on the page ground, read as state mark → explanation →
 * action. The composition varies with what the state has to say — the
 * 404 carries the code itself as its mark, the disabled
 * placeholder carries the Tool's identity, and the blocked placeholder
 * carries a quiet violation-report record under a hairline rule below
 * the action — so the three states are one family, not one template
 * stamped three times.
 *
 * Round-4 audit (rebuildup, 2026-12-21) on the blocked state: the
 * violation report used to be a large strong-cyan `field.code` plate —
 * the loudest face on the page — which let the implementation detail
 * outprioritise the visitor's judgement. The re-submission keeps the
 * report (the manifest contract renders each violation's `code` and
 * `message` verbatim, `data-tool-policy-violations` /
 * `data-violation-code` unchanged) but demotes it to a secondary,
 * hairline-separated record under the recovery CTA; no strong colour
 * plane remains in the state.
 *
 * No new primitive is introduced: PageSection / Panel / Button /
 * Badge / MaterialSymbol only.
 */

const stateCardClassName = css({
	display: 'flex',
	flexDirection: 'column',
	gap: '4',
});

const stateHeaderClassName = css({
	display: 'flex',
	alignItems: 'center',
	gap: '3',
	flexWrap: 'wrap',
});

/**
 * The state mark's tile: one quiet square carrying the state's glyph
 * (or, for the 404, the code itself). `bg.subtle` on the white Panel —
 * the same icon-tile step the /tools index rows use (Issue #1560).
 */
const stateTileClassName = css({
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'center',
	flexShrink: '0',
	width: '12',
	height: '12',
	borderRadius: 'md',
	backgroundColor: 'bg.subtle',
});

const stateTitleClassName = css(sizeTitle, {
	fontFamily: 'heading',
	fontWeight: '700',
	lineHeight: '1.4',
	color: 'text.default',
	margin: '0',
});

const stateEyebrowClassName = css(eyebrowMonoXs, {
	margin: '0',
});

const stateBodyClassName = css({
	display: 'flex',
	flexDirection: 'column',
	gap: '2',
});

/**
 * The blocked state's violation-report record (round-4 re-submission,
 * Issue #1570): a secondary block under the recovery CTA, separated by
 * one `border.subtle` hairline — the DS-3 frame expression — instead
 * of a colour plane. The report is machine-facing detail; the hairline
 * is the information boundary, so no strong-cyan plate is needed to
 * classify it.
 */
const violationReportClassName = css({
	display: 'flex',
	flexDirection: 'column',
	gap: '2',
	borderTopWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	paddingTop: '4',
});

/**
 * The one recovery action every chrome state shares: the Tool list is
 * where each of these states resolves, so the affordance is the same
 * primary control everywhere (the DS-2 TextLink of the previous layout
 * was a bare inline link with no visual exit — the action is now the
 * page's one strong CTA, in the Home hero's control idiom).
 */
function BackToToolsAction() {
	return (
		<Button
			as="a"
			href="/tools"
			variant="primary"
			size="md"
			icon={<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />}
		>
			{/* The label is Japanese only: the Button clips its label to a
			    single line, and the bilingual string overflows the card on
			    the 390 px viewport (sp390 capture). The English name of the
			    destination stays in the nav / the /tools index; the state's
			    English explanation sits right above the action. */}
			ツール一覧に戻る
		</Button>
	);
}

/**
 * Empty state for `/tools/<unknown>` (Issue #183).
 *
 * Renders inside the same `<Outlet />` slot the iframe would occupy,
 * with the chrome every non-Tool state keeps (`ToolChrome`, #911). The
 * breadcrumb chain stops at "Home > Tools": `route-labels.ts` marks this
 * route `dropOnMissingLoaderData`, so a slug that is not in the registry
 * never produces a stub leaf in the chain.
 *
 * This route deliberately renders no `<main>` landmark. `nav` and
 * `main` are separate decisions: restoring / removing the chrome does
 * not create a content landmark, and both `tests/browser/compat/contract.ts` and
 * `scripts/check-a11y/landmarks/rules.mjs` register `main: 'none'`
 * for the Tools surfaces.
 */
function ToolNotFound() {
	return (
		<ToolChrome>
			<PageSection rhythm="hero" name="tool-not-found" labelledBy="tools-not-found-title">
				<Panel variant="surface" padding="6" radius="md">
					<div data-testid="tools-not-found" className={stateCardClassName}>
						<header className={stateHeaderClassName}>
							<span aria-hidden="true" className={stateTileClassName}>
								<span
									className={css({
										fontFamily: 'mono',
										fontSize: 'lg',
										fontWeight: '700',
										letterSpacing: '0.04em',
										color: 'text.muted',
									})}
								>
									404
								</span>
							</span>
							<div>
								<p lang="en" className={stateEyebrowClassName}>
									Tool not found
								</p>
								<h2 lang="ja" id="tools-not-found-title" className={stateTitleClassName}>
									ツールが見つかりません
								</h2>
							</div>
						</header>
						<div className={stateBodyClassName}>
							<p lang="ja" className={css(bodySansMd)}>
								指定されたツールは Tool Registry に見つかりませんでした。
							</p>
							<p lang="en" className={css(noteSansSm)}>
								The requested Tool is not in the Tool Registry. It may be a typo, or the Tool may be
								host_disabled until its upstream repo adds a standalone build path.
							</p>
						</div>
						<div>
							<BackToToolsAction />
						</div>
					</div>
				</Panel>
			</PageSection>
		</ToolChrome>
	);
}

function ToolRoute() {
	const loaderData = Route.useLoaderData();
	if (loaderData.state === 'disabled') {
		return <DisabledPlaceholder tool={loaderData.tool} />;
	}
	if (loaderData.state === 'blocked') {
		return (
			<BlockedPlaceholder
				tool={loaderData.tool}
				violations={loaderData.violations}
				privacyViolations={loaderData.privacyViolations}
			/>
		);
	}
	const { tool, public: summary } = loaderData;
	return (
		// Owner decision (PR #914): no consent gate — the iframe mounts
		// directly. `src` was resolved in the loader by
		// `resolveToolEntryHtml`, the same function the embed-policy
		// verifier uses, so the rendered frame can never point
		// somewhere the policy did not see.
		<ToolEmbedShell
			slug={tool.slug}
			displayName={tool.display_name}
			src={tool.src}
			sandbox={summary.iframe.sandbox}
			referrerPolicy={summary.iframe.referrer_policy}
			allow={summary.iframe.allow}
			hostMessage={tool.host_message}
		/>
	);
}

/**
 * Whether the manifest's capability grant names `fullscreen`.
 *
 * The grant is the ONE field that decides it (`delivery.iframe.allow`,
 * Issue #449 / #465): the container half of a fullscreen permission is
 * the HTML `allowfullscreen` attribute on the iframe, and the policy
 * half is the `allow="fullscreen"` delegation plus the response header
 * — all three are derived from this declaration, so a Tool cannot get
 * one half without the others.
 */
function grantsFullscreen(allow: string | undefined): boolean {
	return (allow ?? '').split(/\s+/).some((token) => token.trim().toLowerCase() === 'fullscreen');
}

/**
 * The embeddable state (Issue #465).
 *
 * Three responsibilities:
 *
 *   1. Render the iframe with the manifest's DECLARED referrer policy
 *      and capability grant (`allow`) — no defaults, no client-side
 *      "upgrade". A first-party `same_origin_static` Tool declares no
 *      sandbox (ADR-0020), so `sandbox` is `undefined` and React omits
 *      the attribute; only an `external_exception` frame renders one.
 *      `allow` remains the Permissions-Policy delegation for either
 *      kind (see `docs/tools/embed-policy.md` §2).
 *   2. Host the message channel. `useToolHostMessage` attaches a
 *      `message` listener only when the manifest declares
 *      `delivery.host_message`; otherwise there is no listener at all.
 *      `onToolMessage` is the only host action a Tool can trigger, and
 *      it is a no-op seam today: no Tool declares a contract, so the
 *      effect body never runs. It exists so the contract is complete
 *      (declaration → origin-exact, type-allowlisted channel) rather
 *      than a stub that a future Tool has to re-invent.
 *   3. Own the viewport (owner decision 2026-11-05 — Issue #911): the
 *      shell renders no `PublicNav` / breadcrumb band and gives the
 *      frame the full `100dvh`. This is the one state a visitor
 *      actually uses a Tool in, which is exactly why the owner took
 *      the chrome off it.
 */
function ToolEmbedShell({
	slug,
	displayName,
	src,
	sandbox,
	referrerPolicy,
	allow,
	hostMessage,
}: {
	slug: string;
	displayName: string;
	src: string;
	sandbox?: string | undefined;
	referrerPolicy: string;
	allow?: string | undefined;
	hostMessage: ToolHostMessageDeclaration | undefined;
}) {
	const frameRef = useRef<HTMLIFrameElement | null>(null);
	const getToolWindow = useCallback(() => frameRef.current?.contentWindow ?? null, []);
	const onToolMessage = useCallback((_message: AcceptedToolMessage) => {
		// No Tool declares a message contract yet (#465), so this branch
		// is unreachable by construction. When the first Tool declares
		// one, its host-side action belongs here — behind the origin /
		// source / type checks the guard already performed.
	}, []);

	useToolHostMessage({ slug, declaration: hostMessage, getToolWindow, onMessage: onToolMessage });

	return (
		// Owner decision 2026-11-05 (Issue #911): no `ToolChrome` — the
		// Tool gets the viewport. `frameArea` is a definite `100dvh`, so
		// there is no subtraction layout left to do and no chrome height
		// the frame can be shorter or taller than.
		<div data-route="tools/$slug" data-tool-slug={slug} className={frameArea}>
			<iframe
				ref={frameRef}
				title={`${displayName} Tool`}
				src={src}
				// ADR-0020: `undefined` for a first-party Tool, so
				// React renders NO `sandbox` attribute. A sandbox on a
				// `same_origin_static` entry is a build-time violation
				// (`embed.sandbox.not-allowed-for-first-party`), not a
				// weaker declaration.
				sandbox={sandbox}
				referrerPolicy={referrerPolicy as HTMLAttributeReferrerPolicy}
				// Issue #465: render the DECLARED capability grant.
				// `allow` is the Permissions-Policy delegation; since
				// Issue #449 the matching response header IS sent: the
				// shell route goes through `toolRouteSecurityPolicy()`
				// in `src/server.ts` and `public/_headers` carries the
				// grant for `/tools/<slug>/app/**` (see
				// `docs/security/headers.md` §3). See
				// `docs/tools/embed-policy.md` §2.
				allow={allow}
				// Issue #817: the Permissions-Policy half of the
				// fullscreen grant (`allow="fullscreen"` + the
				// response header) is not enough on its own —
				// Chromium reads the CONTAINER half, the HTML
				// `allowfullscreen` attribute, before it lets the
				// framed document call requestFullscreen(). The
				// attribute is derived from the same manifest
				// declaration, so the two halves cannot disagree.
				allowFullScreen={grantsFullscreen(allow)}
				style={{
					width: '100%',
					// Definite because `frameArea` is a definite
					// `100dvh` — a percentage height resolves against
					// it, so the frame IS the viewport (#911).
					height: '100%',
					border: '0',
					display: 'block',
				}}
			/>
		</div>
	);
}

/**
 * Blocked state (Issue #465) — the manifest entry violates the host
 * embed policy, so the host renders NO iframe.
 *
 * This is the fail-closed surface: a sandbox declared on a first-party
 * entry, a bad external sandbox token, a missing referrer policy, or a
 * frame `src` whose origin contradicts the delivery kind stops at this
 * page instead of at the browser. Each violation code is rendered so
 * the fix is mechanical.
 *
 * Composition (round-4 re-submission, Issue #1570): the protagonist is
 * what a visitor needs — the state explanation and the recovery CTA.
 * The violation report is the state's record, not its face: it sits
 * below the action, under a `border.subtle` hairline, in muted ink.
 * The report is still rendered verbatim (each entry's `code` and
 * `message`, `data-tool-policy-violations` / `data-violation-code`
 * kept) because the fix is mechanical only if the report is exact —
 * the earlier strong-cyan `field.code` plate was removed, not the
 * contract it carried.
 *
 * It carries the site chrome (`ToolChrome`, owner decision
 * 2026-11-01, kept by the owner decision of 2026-11-05 — Issue
 * #911): a blocked Tool shows no Tool, so #911's chrome removal does
 * not apply here, and this is the surface where a visitor most needs
 * a way out.
 */
function BlockedPlaceholder({
	tool,
	violations,
	privacyViolations,
}: {
	tool: BlockedToolView;
	violations: readonly EmbedViolation[];
	privacyViolations: readonly EmbedPrivacyViolation[];
}) {
	// Issue #498: embed violations and third-party-contact violations
	// share one list. They are different contracts with different
	// authors, but a blocked frame has exactly one fix path, and two
	// lists would only make that path slower to read.
	const allViolations = [
		...violations.map((entry) => ({ code: entry.code, message: entry.message })),
		...privacyViolations.map((entry) => ({ code: entry.code, message: entry.message })),
	];
	return (
		<ToolChrome>
			<PageSection rhythm="hero" name="tool-blocked" labelledBy="tools-blocked-title">
				<Panel variant="surface" padding="6" radius="md">
					<div
						data-route="tools/$slug"
						data-tool-slug={tool.slug}
						data-tool-state="blocked"
						data-testid="tools-embed-blocked"
						className={stateCardClassName}
					>
						<header className={stateHeaderClassName}>
							<span aria-hidden="true" className={stateTileClassName}>
								<MaterialSymbol d={CLOSE_PATH} size={24} className={css({ color: 'text.muted' })} />
							</span>
							<div>
								<p lang="en" className={stateEyebrowClassName}>
									Blocked by embed policy
								</p>
								<h2 lang="ja" id="tools-blocked-title" className={stateTitleClassName}>
									{tool.display_name}
								</h2>
							</div>
						</header>
						{/* The protagonist read is two steps: what happened
						    (Japanese, body voice) then the exact contract scope
						    (English, note voice). The Japanese sentence is the
						    state's published explanation and stays verbatim; the
						    English note no longer announces the report's position —
						    the report carries its own label below. */}
						<div className={stateBodyClassName}>
							<p lang="ja" className={css(bodySansMd)}>
								この Tool はホストの埋め込みポリシー（referrerPolicy / origin
								契約）または第三者通信の契約に違反するため、 iframe は描画されません。
							</p>
							<p lang="en" className={css(noteSansSm)}>
								This Tool is not embedded: its registry entry violates the host embed policy or the
								third-party contact contract, so the host renders no iframe.
							</p>
						</div>
						{/* The recovery CTA is the page's one next action, placed
						    directly after the explanation — the visitor's read
						    ends in the way out, not in operator detail. */}
						<div>
							<BackToToolsAction />
						</div>
						{/* The violation report is the state's RECORD, not its
						    face (round-4 audit: the strong-cyan `field.code` plate
						    outprioritised the visitor's judgement). It sits below
						    the action, under one `border.subtle` hairline — the
						    DS-3 frame expression — in muted ink. The manifest's
						    report contract is preserved verbatim: every entry's
						    `code` and `message`, `data-tool-policy-violations` and
						    per-entry `data-violation-code` unchanged. */}
						<div className={violationReportClassName}>
							<p lang="en" className={css(eyebrowMonoXs, { color: 'text.muted' })}>
								Violation report
							</p>
							<Stack as="ul" data-tool-policy-violations gap="2" className={listResetClassName}>
								{allViolations.map((v) => (
									<li
										key={`${v.code}-${v.message}`}
										data-violation-code={v.code}
										className={css({
											display: 'flex',
											flexDirection: 'column',
											gap: '1',
										})}
									>
										<code className={css(monoSmDefault)}>{v.code}</code>
										<span className={css(noteSansSm, { color: 'text.muted' })}>{v.message}</span>
									</li>
								))}
							</Stack>
						</div>
					</div>
				</Panel>
			</PageSection>
		</ToolChrome>
	);
}

/**
 * Placeholder for `/tools/<host_disabled_slug>` (Issue #195).
 *
 * The `/tools` index lists every manifest entry; a user clicking
 * through to a `host_disabled` Tool must reach a meaningful
 * response (this placeholder) rather than a 404. The Tool name and
 * public Japanese description come from the manifest via `getTool()`.
 * `disabled_reason` is operator documentation (Issue #836): it names
 * build/repo facts a visitor cannot act on, so it stays in the
 * manifest and never reaches this surface.
 *
 * It carries the site chrome (`ToolChrome`, owner decision
 * 2026-11-01, kept by the owner decision of 2026-11-05 — Issue
 * #911): the fullscreen treatment applies to surfaces that SHOW a
 * Tool, and a 「準備中」 page shows none — dropping the site nav there
 * would strand the visitor on the one surface that has nothing to do.
 */
function DisabledPlaceholder({ tool }: { tool: DisabledToolView }) {
	return (
		<ToolChrome>
			<PageSection rhythm="hero" name="tool-disabled" labelledBy="tools-disabled-title">
				<Panel variant="surface" padding="6" radius="md">
					<div
						data-route="tools/$slug"
						data-tool-slug={tool.slug}
						data-tool-state="host_disabled"
						className={stateCardClassName}
					>
						<header className={stateHeaderClassName}>
							<span aria-hidden="true" className={stateTileClassName}>
								<MaterialSymbol d={INFO_PATH} size={24} className={css({ color: 'text.muted' })} />
							</span>
							<div>
								<p lang="en" className={stateEyebrowClassName}>
									Coming soon
								</p>
								<h2 lang="ja" id="tools-disabled-title" className={stateTitleClassName}>
									{tool.display_name}
								</h2>
							</div>
							<Badge tone="neutral">準備中</Badge>
						</header>
						{/* The Tool's public description is the body of THIS
						    state: a visitor who clicked through from the index
						    wants to know what the Tool will do, not that a build
						    is missing (the internal reason never leaves the
						    manifest — Issue #836). */}
						<p lang="ja" className={css(bodySansMd)}>
							{tool.description_ja}
						</p>
						<div>
							<BackToToolsAction />
						</div>
					</div>
				</Panel>
			</PageSection>
		</ToolChrome>
	);
}

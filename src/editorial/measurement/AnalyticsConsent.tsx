/**
 * The visitor-facing analytics consent surface (Issue #495).
 *
 * Two components, one decision
 * -----------------------------
 * `AnalyticsGate` lives in the document `<head>` and is the ONLY path
 * to GA4 markup: it renders the loader script and the route-change
 * tracker together, and only when `./consent` has resolved an
 * affirmative decision. `AnalyticsConsentControl` lives in the
 * `<body>` and is the only place a decision is recorded.
 *
 * They stay in sync through one `localStorage` key and one window
 * event (`ANALYTICS_CONSENT_CHANGE_EVENT`). A context provider was
 * rejected deliberately: the two consumers render in different parts
 * of the document, and a provider that has to wrap both `<head>` and
 * `<body>` would own the document shell — a page-composition decision
 * this Issue does not make.
 *
 * SSR renders neither
 * -------------------
 * `useEffect` does not run on the server, so the first server render
 * and the first client render both produce nothing: there is no
 * hydration mismatch, and a crawler or a visitor whose JavaScript
 * never runs is never measured and never prompted. Measurement
 * therefore starts strictly after hydration and strictly after a
 * stored `granted` — there is no code path where GA4 loads before the
 * visitor is asked.
 *
 * Refusing is a first-class state, not an error
 * ---------------------------------------------
 * `AnalyticsConsentPanel` renders a confirmation of the recorded
 * state and a way back into the choice. Nothing about the page changes
 * with the decision: this component never disables navigation, never
 * blocks input, and never re-renders a route. The integration suite
 * (`tests/contract/analytics/consent.test.ts`) proves the no-script
 * half at the request level.
 *
 * A refusal is also enforced against a tag that is already running.
 * The decision path calls `revokeAnalyticsMeasurement()` before it
 * announces the change, so the copy can say the measurement stops
 * instead of only that nothing new is loaded. A store that refuses
 * the write is treated the same way: nothing was recorded, so
 * nothing is measured, and the panel reports the failure rather than
 * the state it could not persist.
 *
 * The browser signal is reported, not hidden
 * -------------------------------------------
 * When Do Not Track / Global Privacy Control is on, the panel says the
 * measurement is off because of the browser setting and offers no
 * override. The signal is a browser fact, not a legal conclusion, and
 * the copy deliberately stops there (see `docs/verification/privacy/
 * analytics-disabled.md`).
 *
 * Two senders, named as two (Issue #662)
 * ---------------------------------------
 * The copy says what reaches GA4 (path, referrer, browser / device
 * information) and names the two routes it travels: the values this
 * site’s own code sends explicitly (the measurement id and the path),
 * and GA4’s own automatic collection. The published data lifecycle
 * registry (`src/privacy/data-lifecycle.ts`) splits the same transfer
 * the same way, so the two public surfaces cannot contradict each
 * other: the banner names what arrives, the registry names who sends
 * what. The banner’s factual claim about GA4’s automatic collection is
 * not weakened by that split.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { css, cx } from '../../../styled-system/css';
import { Button } from '../primitives/controls/Button.tsx';
import { infoTooltipTrigger } from '../primitives/controls/compact-surfaces.ts';
import { StateMark } from '../primitives/feedback/StateMark.tsx';
import { TextLink } from '../primitives/feedback/TextLink.tsx';
import { MaterialSymbol } from '../primitives/media/Symbol.tsx';
import { INFO_PATH, SETTINGS_PATH } from '../primitives/media/materialSymbolPaths.ts';
import { controlMotionClass } from '../primitives/type/shared-styles.ts';
import {
	GoogleAnalytics,
	GoogleAnalyticsRouteTracker,
	allowAnalyticsMeasurement,
	revokeAnalyticsMeasurement,
} from './GoogleAnalytics.tsx';
import {
	ANALYTICS_CONSENT_CHANGE_EVENT,
	type ANALYTICS_CONSENT_OFFSET_PROPERTY,
	ANALYTICS_CONSENT_OPEN_EVENT,
	type AnalyticsConsentDecision,
	type AnalyticsConsentOffSwitch,
	type AnalyticsConsentState,
	type ResolvedAnalyticsConsent,
	effectiveAnalyticsConsentState,
	resolveAnalyticsConsent,
	setDocumentAnalyticsConsent,
	writeAnalyticsConsent,
} from './consent.ts';

/**
 * The custom property that carries this surface's height to the
 * document's focus compensation.
 *
 * Issue #395 (WCAG 2.2 SC 2.4.11 Focus Not Obscured — Minimum, AA): the
 * expanded band is `position: fixed` at the bottom of the viewport, so
 * it is author-created content that can cover a focused element. The
 * browser scrolls a focused element to the edge of the viewport, and
 * the bottom edge is where this surface is. The collapsed status
 * control is NOT fixed (Issue #1301): a floating pill covers whatever
 * scrolls under it, so it docks in the document's flow instead and
 * publishes no offset.
 *
 * The compensation is a chain, and this file is one end of it: the
 * surface publishes the height it occupies, and `src/styles.css` consumes
 * it as the document's `scroll-padding` and as the room at the end of
 * the document (`body { padding-bottom }`). The browser then keeps a
 * focused element clear of the reserved space when it scrolls it into
 * view. The reserved height follows the rendered surface instead of a
 * guessed number, and with the surface off the page the property is
 * absent and the fallback reserves nothing.
 *
 * The literal is declared HERE, not imported, because
 * `scripts/check-a11y/visible.mjs` closes the chain only when the
 * overlay's OWN file publishes the offset it occupies. The type
 * annotation pins the string to `./consent.ts`, which
 * `src/editorial/mascot/art/PetSprite.tsx` also reads (Issue #274), so a rename
 * on either side is a `typecheck` error rather than silent drift.
 */
const FOCUS_OFFSET_PROPERTY =
	'--analytics-consent-offset' satisfies typeof ANALYTICS_CONSENT_OFFSET_PROPERTY;

/**
 * Publish how much of the viewport this surface occupies.
 *
 * The measurement is re-published when the surface is resized, so a
 * surface whose content changes height (a longer answer, a wrapped
 * label) keeps the compensation honest.
 *
 * The band sits flush against the bottom edge of the viewport, so the
 * published height needs no gap term.
 */
function useFocusOffset(element: HTMLElement | null) {
	useEffect(() => {
		if (!element) return;
		const root = document.documentElement;
		const publish = () => {
			const { height } = element.getBoundingClientRect();
			root.style.setProperty(FOCUS_OFFSET_PROPERTY, `${Math.ceil(height)}px`);
		};
		publish();
		const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(publish);
		observer?.observe(element);
		return () => {
			observer?.disconnect();
			root.style.removeProperty(FOCUS_OFFSET_PROPERTY);
		};
	}, [element]);
}

/** Copy for the panel. Kept next to the markup so a wording change is one edit. */
export const ANALYTICS_CONSENT_COPY = {
	regionLabel: '解析の設定',
	unsetDescription: 'Google アナリティクスでアクセスを解析してもよいですか？',
	grantedDescription: 'アクセス解析は有効です。',
	deniedDescription: 'アクセス解析は無効です。',
	offSwitchDescription: 'ブラウザの「追跡しない」設定により無効です。',
	storageBlockedDescription: '解析の設定を保存できませんでした。',
	storageBlockedStatus:
		'このページでは計測を停止しました。以前の同意が残っていると、再読み込み後に計測が再開する場合があります。ブラウザの保存設定を確認し、もう一度選んでください。',
	storageUnavailableDescription:
		'ブラウザの保存領域を利用できないため、設定を読み取れませんでした。設定を選ぶまで計測しません。',
	grantLabel: '同意する',
	denyLabel: '拒否する',
	toggleLabel: '解析の設定',
	infoLabel: 'アクセス解析について',
	closeLabel: '閉じる',
	detailDescription:
		'送信されるのはページ情報・参照元・ブラウザや端末の情報です。保存項目・保持期間・削除方法は「データと保持期間」の通知に記載しています。',
} as const;

const ConsentCheckIcon = () => (
	<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
		<path
			d="m3.5 8.5 3 3 6-7"
			stroke="currentColor"
			strokeWidth="1.8"
			strokeLinecap="round"
			strokeLinejoin="round"
		/>
	</svg>
);

const ConsentCrossIcon = () => (
	<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
		<path d="m4.5 4.5 7 7m0-7-7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
	</svg>
);

export interface AnalyticsConsentPanelProps {
	/** The decision in force, already resolved against any browser signal. */
	state: AnalyticsConsentState;
	/** The browser signal that overrode a stored grant, if any. */
	offSwitch: AnalyticsConsentOffSwitch | null;
	/** `true` when the store could not be read or written. */
	storageUnavailable: boolean;
	/** `true` after a write the store rejected. */
	writeFailed: boolean;
	onDecide: (decision: AnalyticsConsentDecision) => void;
}

/**
 * The presentational panel (Issue #495).
 *
 * Exported so the Storybook story and the DOM test can render a state
 * without a `localStorage`, and so every visual state of the decision
 * is reviewable without touching the real site.
 *
 * Accessibility: the panel is a named `<section>`; the status line is
 * an `aria-live="polite"` region so a decision is announced without
 * moving focus; both actions are real `<button>` elements, so keyboard
 * and screen-reader activation are native. When the browser off-switch
 * is on the grant button is replaced by an explanation — the copy
 * never offers an action the code would refuse to perform.
 *
 * A full-width band, not a floating card (Issue #783)
 * ---------------------------------------------------
 * The owner chose a band across the page width over a centred 560px
 * card: it covers less of the viewport on desktop while keeping the
 * same content. The band is flush with the bottom edge, carries no
 * border, radius or shadow (a surface is told apart by its fill), and
 * its inner content uses the shared reading measure. The actions
 * stack on narrow screens so the explanation stays readable.
 */
export function AnalyticsConsentPanel({
	state,
	offSwitch,
	storageUnavailable,
	writeFailed,
	onDecide,
}: AnalyticsConsentPanelProps) {
	const descriptionId = 'analytics-consent-description';
	const details = useRef<HTMLDialogElement>(null);
	// The band is measured so the document can reserve the space it
	// occupies (Issue #395, SC 2.4.11), and it sits flush against the
	// bottom of the viewport (Issue #783).
	const [surface, setSurface] = useState<HTMLElement | null>(null);
	useFocusOffset(surface);
	// A refused write outranks the recorded state: the browser does not
	// hold the decision, so reporting "許可されています" here would be a
	// claim about a state the visitor no longer has.
	const description = writeFailed
		? ANALYTICS_CONSENT_COPY.storageBlockedDescription
		: offSwitch !== null
			? ANALYTICS_CONSENT_COPY.offSwitchDescription
			: state === 'granted'
				? ANALYTICS_CONSENT_COPY.grantedDescription
				: state === 'denied'
					? ANALYTICS_CONSENT_COPY.deniedDescription
					: ANALYTICS_CONSENT_COPY.unsetDescription;
	const statusMessage = writeFailed
		? ANALYTICS_CONSENT_COPY.storageBlockedStatus
		: storageUnavailable && state === 'unset'
			? ANALYTICS_CONSENT_COPY.storageUnavailableDescription
			: '';
	return (
		<section
			ref={setSurface}
			aria-label={ANALYTICS_CONSENT_COPY.regionLabel}
			aria-describedby={descriptionId}
			data-testid="analytics-consent"
			data-analytics-consent={state}
			data-analytics-off-switch={offSwitch ?? 'none'}
			className={css({
				position: 'fixed',
				insetInline: 0,
				containerType: 'inline-size',
				maxHeight: '50dvh',
				overflowY: 'auto',
				overscrollBehavior: 'contain',
				bottom: 0,
				zIndex: '20',
				backgroundColor: 'bg.surface',
				color: 'text.default',
			})}
		>
			<div
				className={css({
					width: '100%',
					maxWidth: '{sizes.measure-fluid}',
					marginInline: 'auto',
					display: 'grid',
					gridTemplateColumns: 'minmax(0, 1fr) max-content',
					'@container (width < 20em)': {
						gridTemplateColumns: 'minmax(0,1fr)',
						rowGap: '2',
						paddingBlock: '2',
					},
					columnGap: { base: '3', md: '8' },
					alignItems: 'center',
					// Extra room under the action row: the buttons' float
					// shadow needs somewhere to fall — the band is docked
					// to the viewport's bottom edge, so a shallow padding
					// would clip the shadow against the screen itself.
					paddingBlockStart: { base: '4', lg: '5' },
					paddingBlockEnd: '6',
				})}
			>
				<div className={css({ maxWidth: { lg: '68ch' } })}>
					{/* A native disclosure keeps the explanation available above a scrolling panel. */}
					<p
						id={descriptionId}
						className={css({
							position: 'relative',
							margin: '0',
							fontFamily: 'sans',
							fontSize: 'sm',
							lineHeight: '1.7',
							overflowWrap: 'anywhere',
							'@container (width < 20em)': { lineHeight: '1.4' },
							color: 'text.muted',
						})}
					>
						{description}
						<button
							type="button"
							aria-label={ANALYTICS_CONSENT_COPY.infoLabel}
							aria-haspopup="dialog"
							aria-controls="analytics-consent-detail"
							onClick={() => details.current?.showModal()}
							className={css(infoTooltipTrigger, {
								verticalAlign: 'middle',
								marginInlineStart: '1',
							})}
						>
							<MaterialSymbol d={INFO_PATH} size={14} />
						</button>
					</p>
					<dialog
						ref={details}
						id="analytics-consent-detail"
						aria-label={ANALYTICS_CONSENT_COPY.infoLabel}
						aria-describedby="analytics-consent-explanation"
						className={css({
							position: 'fixed',
							inset: '0',
							margin: 'auto',
							width: 'min(30rem, 100vw - 2rem)',
							maxHeight: '80dvh',
							overflowY: 'auto',
							padding: '4',
							border: 'none',
							borderRadius: 'md',
							backgroundColor: 'bg.surface',
							color: 'text.default',
							fontFamily: 'sans',
							fontSize: 'sm',
							lineHeight: '1.5',
							textAlign: 'start',
							overflowWrap: 'anywhere',
							'&::backdrop': { backgroundColor: 'rgba(0, 0, 0, 0.45)' },
						})}
					>
						<Button variant="secondary" size="sm" onClick={() => details.current?.close()}>
							{ANALYTICS_CONSENT_COPY.closeLabel}
						</Button>
						<p id="analytics-consent-explanation" className={css({ marginBlockStart: '4' })}>
							{ANALYTICS_CONSENT_COPY.detailDescription}
						</p>
						<TextLink
							href="/privacy#lifecycle-analytics-events"
							onClick={() => details.current?.close()}
						>
							解析データと保持期間の詳細
						</TextLink>
					</dialog>
					{/* Status region: the decision and any storage failure are
					    announced politely, and neither moves focus — a visitor who
					    activated a button should keep their place in the page.
					    A storage failure is a FAILURE, and under the monochrome
					    ground (Issue #887) a failure reads as ink: the region
					    therefore carries the `unreachable` silhouette, the word
					    already in the copy, and strong ink against the muted
					    status text of a healthy panel. */}
					<p
						aria-live="polite"
						data-testid="analytics-consent-status"
						className={css({
							margin: '0',
							marginBlockStart: statusMessage ? '2' : '0',
							display: statusMessage ? 'flex' : 'block',
							alignItems: 'center',
							gap: '2',
							fontFamily: 'sans',
							fontSize: 'xs',
							lineHeight: '1.6',
							color: statusMessage ? 'text.default' : 'text.muted',
						})}
					>
						{statusMessage ? <StateMark kind="unreachable" size="sm" /> : null}
						{statusMessage}
					</p>
				</div>
				<div
					className={css({
						display: 'flex',
						flexDirection: { base: 'column', sm: 'row' },
						gap: '2',
						justifySelf: 'end',
						'@container (width < 20em)': {
							flexDirection: 'row',
							justifySelf: 'stretch',
							justifyContent: 'end',
							gap: '1',
							'& > button': { flex: '1 1 0', minWidth: '0', paddingInline: '1' },
							'& [data-btn-icon]': { display: 'none' },
						},
					})}
				>
					{offSwitch === null ? (
						<Button
							variant="primary"
							size="sm"
							icon={<ConsentCheckIcon />}
							onClick={() => onDecide('granted')}
							data-testid="analytics-consent-grant"
						>
							{ANALYTICS_CONSENT_COPY.grantLabel}
						</Button>
					) : null}
					<Button
						variant="secondary"
						size="sm"
						icon={<ConsentCrossIcon />}
						onClick={() => onDecide('denied')}
						data-testid="analytics-consent-deny"
					>
						{ANALYTICS_CONSENT_COPY.denyLabel}
					</Button>
				</div>
			</div>
		</section>
	);
}

/**
 * Resolves the document-scoped decision on the client and keeps it in
 * sync with the control's writes.
 *
 * The effect (not the render) publishes the decision, so the value
 * `GoogleAnalytics` reads during render is always one this document
 * resolved from a stored answer.
 */
function useAnalyticsConsentDecision(): ResolvedAnalyticsConsent {
	const [resolved, setResolved] = useState<ResolvedAnalyticsConsent>({
		state: 'unset',
		granted: false,
		offSwitch: null,
		storageUnavailable: false,
	});

	useEffect(() => {
		const apply = () => {
			const next = resolveAnalyticsConsent();
			setDocumentAnalyticsConsent(effectiveAnalyticsConsentState(next));
			setResolved(next);
		};
		apply();
		window.addEventListener(ANALYTICS_CONSENT_CHANGE_EVENT, apply);
		return () => window.removeEventListener(ANALYTICS_CONSENT_CHANGE_EVENT, apply);
	}, []);

	return resolved;
}

export interface AnalyticsGateProps {
	/** GA4 measurement ID from the root loader (Issue #171). */
	measurementId?: string | undefined;
	/** `pathname + searchStr` from `useLocation()`. */
	locationKey: string;
}

/**
 * The measurement gate (Issue #495) — the only path to GA4.
 *
 * The loader script and the route tracker mount together and only
 * after an affirmative decision. Mounting them together is what keeps
 * the one-page_view-per-location invariant true when consent arrives
 * mid-session: the freshly mounted inline `gtag('config', …)` records
 * the current page and the freshly mounted tracker seeds its dedupe
 * state with the same location, so it stays silent for it.
 */
export function AnalyticsGate({ measurementId, locationKey }: AnalyticsGateProps) {
	const { granted } = useAnalyticsConsentDecision();
	if (!granted) return null;
	return (
		<>
			<GoogleAnalytics measurementId={measurementId} />
			<GoogleAnalyticsRouteTracker measurementId={measurementId} locationKey={locationKey} />
		</>
	);
}

/**
 * The consent control (Issue #495) — the only place a decision is
 * recorded.
 *
 * Rendered at the end of `<body>` and on public routes only: `/admin/*`
 * is the operator's own surface and is already excluded from
 * measurement by the mount gate in `src/routes/__root.tsx`, so a
 * consent prompt there would ask a question whose answer is fixed.
 *
 * Before a decision is recorded the panel is expanded; afterwards it
 * collapses to nothing, and the way back in is `AnalyticsConsentEntry`
 * — a quiet control the shared chrome (public nav, the Home footer)
 * mounts in its own auxiliary area. The recorded state is reported
 * inside the opened panel, never as a permanent line at the end of
 * every page body (supervisor review, PR #1821).
 */
export function AnalyticsConsentControl() {
	const { state, offSwitch, storageUnavailable } = useAnalyticsConsentDecision();
	const [expanded, setExpanded] = useState(true);
	const [writeFailed, setWriteFailed] = useState(false);
	// A returning visitor who already answered sees nothing until an
	// entry point reopens the panel. The effect decides rather than the
	// initial state, because the stored answer is unreadable until the
	// mount effect resolves it — starting collapsed would be a guess.
	const decided = state !== 'unset';
	useEffect(() => {
		if (decided) setExpanded(false);
	}, [decided]);
	// Nothing is rendered before hydration: the stored decision is only
	// readable in the browser, so a server render could only show the
	// `unset` panel and would flash it at a visitor who already answered.
	const [mounted, setMounted] = useState(false);
	useEffect(() => setMounted(true), []);

	const decide = useCallback((decision: AnalyticsConsentDecision) => {
		const written = writeAnalyticsConsent(decision);
		setWriteFailed(!written);
		if (!written) {
			// The store refused the value, so nothing was recorded — and
			// that is a non-measuring document. A previous grant may have
			// loaded the tag already, so stop it here rather than waiting
			// for a decision that will never be stored. The panel then
			// says the write failed instead of reporting the old state.
			setDocumentAnalyticsConsent('unset');
			revokeAnalyticsMeasurement();
			return;
		}
		if (decision === 'denied') {
			// The visitor withdrew after the tag may have loaded. Unmounting
			// the React tree does not unload gtag.js, so stop it in place
			// (see `revokeAnalyticsMeasurement`).
			revokeAnalyticsMeasurement();
		} else {
			// A re-grant after a withdrawal has to clear the opt-out flag
			// before the freshly mounted inline `config` runs.
			allowAnalyticsMeasurement();
		}
		setExpanded(false);
		window.dispatchEvent(new CustomEvent(ANALYTICS_CONSENT_CHANGE_EVENT));
	}, []);

	// The entry points live in the page chrome, outside this component's
	// subtree — they reopen the panel through the same-realm event the
	// change contract already uses.
	useEffect(() => {
		const open = () => setExpanded(true);
		window.addEventListener(ANALYTICS_CONSENT_OPEN_EVENT, open);
		return () => window.removeEventListener(ANALYTICS_CONSENT_OPEN_EVENT, open);
	}, []);

	if (!mounted) return null;

	if (expanded) {
		return (
			<AnalyticsConsentPanel
				state={state}
				offSwitch={offSwitch}
				storageUnavailable={storageUnavailable}
				writeFailed={writeFailed}
				onDecide={decide}
			/>
		);
	}

	// Collapsed means nothing at all: the recorded state is reported
	// inside the opened panel, and the way back in is
	// `AnalyticsConsentEntry` in the shared chrome — a permanent
	// "解析の設定: 無効" line at the end of every page body read as page
	// furniture announcing a state the visitor already chose
	// (supervisor review, PR #1821).
	return null;
}

/**
 * The reopen entry for a recorded decision — mounted by the shared
 * chrome (the public nav's auxiliary area, the Home footer), never by
 * the page body. It renders only once a decision exists: before that
 * the panel itself is already open, so an entry would duplicate it.
 * The recorded state is deliberately NOT shown here — it lives inside
 * the opened panel.
 */
export function AnalyticsConsentEntry({ className }: { className?: string }) {
	const { state } = useAnalyticsConsentDecision();
	const [mounted, setMounted] = useState(false);
	useEffect(() => setMounted(true), []);
	if (!mounted || state === 'unset') return null;
	return (
		<button
			type="button"
			// Icon-only: any text label overflows the nav row at 320px /
			// 200% text (PR #1821 review), and a container-query label swap
			// goes stale when the reader's text size changes without a
			// relayout. The gear glyph is the settings affordance; the
			// accessible name carries the full label.
			aria-label={ANALYTICS_CONSENT_COPY.toggleLabel}
			data-testid="analytics-consent-toggle"
			onClick={() => window.dispatchEvent(new Event(ANALYTICS_CONSENT_OPEN_EVENT))}
			className={cx(
				controlMotionClass,
				css({
					display: 'inline-flex',
					alignItems: 'center',
					justifyContent: 'center',
					minHeight: '9',
					minWidth: '9',
					paddingInline: '1',
					border: 'none',
					background: 'none',
					color: 'text.muted',
					cursor: 'pointer',
					_hover: { color: 'text.default' },
					_focusVisible: {
						outline: '2px solid {colors.border.focus}',
						outlineOffset: '2px',
						borderRadius: 'sm',
					},
				}),
				className,
			)}
		>
			<MaterialSymbol d={SETTINGS_PATH} size={18} />
		</button>
	);
}

/**
 * Analytics consent decision contract (Issue #495).
 *
 * What this module decides, and what it deliberately does not
 * ---------------------------------------------------------
 * It decides ONE question: *may this document send measurement
 * events to the GA4 property?* The answer is `granted` only when a
 * visitor has recorded an affirmative decision AND the browser is not
 * asking not to be tracked. Everything else is `denied` or `unset`,
 * and both of those mean **no measurement**.
 *
 * It does NOT decide which law applies to a visitor. This repository
 * is one origin with one visitor mix, and the applicable regime is an
 * owner decision that cannot be derived from code (see
 * `docs/verification/privacy/analytics-disabled.md` §「適用法の判断」).
 * The module therefore implements the two states that are defensible
 * without that decision — a real affirmative grant and a real
 * non-tracking state — and no per-region branching. A visitor in a
 * regime that requires consent before any storage gets exactly that:
 * nothing is sent until they choose.
 *
 * The default is non-tracking
 * ---------------------------
 * `unset` (no stored decision) is NOT a grant. It renders no GA4
 * script, queues no event, and reads no analytics identifier, because
 * the browser's storage is unreadable during SSR and a server that
 * guessed `granted` would be measuring exactly the visitors who never
 * asked for it. Turning measurement on therefore requires a stored
 * `granted` written by a click.
 *
 * What is stored, and where
 * -------------------------
 * One key, `localStorage`, holding the literal string `granted` or
 * `denied`. No identifier, no timestamp, no visitor data, no
 * fingerprint — a reviewer can read the whole stored state from the
 * key alone. `sessionStorage` and cookies are deliberately unused: a
 * cookie would be a new tracked surface, and a session-scoped record
 * would re-prompt every visitor on every tab.
 *
 * Storage is treated as untrusted input. A browser with storage
 * disabled, a Safari private window, or a visitor who edited the value
 * by hand all produce a value this module does not recognise, and an
 * unrecognised value degrades to `unset` (no measurement), never to
 * `granted`. The same applies to a `setItem` that throws.
 *
 * Do Not Track / Global Privacy Control
 * -------------------------------------
 * `navigator.doNotTrack === '1'` and `navigator.globalPrivacyControl
 * === true` are browser signals, not legal conclusions. They are
 * honoured as hard off-switches: a stored `granted` does not override
 * either of them, because a browser that says "do not track me" has
 * already answered the question this module asks. Nothing here claims
 * what any jurisdiction requires of the site operator.
 */

import { ADMIN_SURFACE_NAMESPACE, isPathInNamespace } from '../../i18n/router/path.ts';

/** `localStorage` key holding the recorded decision. */
export const ANALYTICS_CONSENT_STORAGE_KEY = 'my-web-2026:analytics-consent';

/**
 * The custom property that carries the height the consent surface
 * occupies at the bottom of the viewport.
 *
 * The value is published on `:root` by `AnalyticsConsent.tsx` and read
 * back by `src/styles.css` (focus compensation, WCAG 2.2 SC 2.4.11) and
 * by `src/editorial/mascot/art/PetSprite.tsx`, which must sit ABOVE the surface
 * rather than on top of it. It is exported here because two owners now
 * read the same CSS contract: if one file renamed the property and the
 * other kept the literal, the companion would silently stop clearing
 * the consent surface and only a browser check would notice.
 */
export const ANALYTICS_CONSENT_OFFSET_PROPERTY = '--analytics-consent-offset';

/**
 * Window event fired after a decision is recorded, so a component that
 * mounted the GA4 script decision separately (the head gate) can react
 * without a reload. Same-realm only — a cross-document signal would
 * be an unrequested cross-tab channel.
 */
export const ANALYTICS_CONSENT_CHANGE_EVENT = 'my-web-2026:analytics-consent-change';

/**
 * Window event an auxiliary entry point dispatches to reopen the
 * consent panel (Issue #1821 review). The panel and its entries live
 * in different parts of the document — the fixed band at the body end,
 * the quiet entry inside the shared nav / page footer — and a context
 * provider was rejected for the same reason the change event exists:
 * same-realm notification, no shared React state.
 */
export const ANALYTICS_CONSENT_OPEN_EVENT = 'my-web-2026:analytics-consent-open';

/** A decision a visitor can record. */
export type AnalyticsConsentDecision = 'granted' | 'denied';

/**
 * The state of the consent answer in this document.
 *
 * `unset` is a first-class state, not an error case: it is what a
 * first-time visitor has, and it means "no measurement".
 */
export type AnalyticsConsentState = AnalyticsConsentDecision | 'unset';

/** The browser signals that force the non-tracking state. */
export type AnalyticsConsentOffSwitch = 'do-not-track' | 'global-privacy-control';

/** The subset of the `Storage` interface this module uses. */
export interface AnalyticsConsentStorage {
	getItem(key: string): string | null;
	setItem(key: string, value: string): void;
	removeItem?(key: string): void;
}

/** The resolved answer plus the reason it is the answer. */
export interface ResolvedAnalyticsConsent {
	/** The recorded decision, or `unset`. */
	state: AnalyticsConsentState;
	/** `true` only for an affirmative decision with no off-switch. */
	granted: boolean;
	/** The browser signal that overrode a stored `granted`, if any. */
	offSwitch: AnalyticsConsentOffSwitch | null;
	/** `true` when the value could not be read from storage. */
	storageUnavailable: boolean;
}

/**
 * Parses a stored value into a state.
 *
 * Anything that is not exactly `granted` or `denied` — including
 * `null`, an empty string, whitespace, a hand-edited JSON blob, or a
 * value written by a future version of this module — is `unset`.
 * Trimming is deliberate: a value pasted with a trailing newline is a
 * user typo, not a grant.
 */
export function parseAnalyticsConsent(raw: string | null | undefined): AnalyticsConsentState {
	if (typeof raw !== 'string') return 'unset';
	const value = raw.trim();
	if (value === 'granted' || value === 'denied') return value;
	return 'unset';
}

/**
 * Returns `localStorage` when it is usable, `null` otherwise.
 *
 * The global is read through `globalThis` and touched inside the try,
 * because reading or using `localStorage` throws in some privacy
 * configurations and is simply absent on the server and in workerd. A
 * caller that receives `null` treats the document as having no stored
 * decision.
 */
export function analyticsConsentStorage(): AnalyticsConsentStorage | null {
	try {
		const candidate = (globalThis as { localStorage?: AnalyticsConsentStorage }).localStorage;
		if (!candidate || typeof candidate.getItem !== 'function') return null;
		candidate.getItem(ANALYTICS_CONSENT_STORAGE_KEY);
		return candidate;
	} catch {
		return null;
	}
}

/**
 * Reads the recorded decision. A throwing or absent store is `unset`
 * (no measurement), never a grant.
 */
export function readAnalyticsConsent(
	storage: AnalyticsConsentStorage | null = analyticsConsentStorage(),
): AnalyticsConsentState {
	if (!storage) return 'unset';
	try {
		return parseAnalyticsConsent(storage.getItem(ANALYTICS_CONSENT_STORAGE_KEY));
	} catch {
		return 'unset';
	}
}

/**
 * Records a decision.
 *
 * Returns `false` when the store rejected the write (quota, private
 * mode, blocked storage). The caller must keep the UI consistent with
 * what is actually stored — a "granted" label over an unwritten value
 * would claim measurement that never happens.
 */
export function writeAnalyticsConsent(
	decision: AnalyticsConsentDecision,
	storage: AnalyticsConsentStorage | null = analyticsConsentStorage(),
): boolean {
	if (!storage) return false;
	try {
		storage.setItem(ANALYTICS_CONSENT_STORAGE_KEY, decision);
		return true;
	} catch {
		// A full store may still allow removal. Never report an erased grant as a saved denial.
		if (decision === 'denied' && readAnalyticsConsent(storage) === 'granted') {
			try {
				storage.removeItem?.(ANALYTICS_CONSENT_STORAGE_KEY);
			} catch {
				return false;
			}
		}
		return false;
	}
}

/**
 * The state that must be published for a resolved answer.
 *
 * A stored `granted` under a browser off-switch resolves to
 * `denied` here on purpose: the document-level value answers "may this
 * document measure?", and under Do Not Track the honest answer is no,
 * whatever the stored preference says.
 */
export function effectiveAnalyticsConsentState(
	resolved: ResolvedAnalyticsConsent,
): AnalyticsConsentState {
	if (resolved.granted) return 'granted';
	return resolved.state === 'granted' ? 'denied' : resolved.state;
}

/** The browser signal to honour, or `null` when neither is set. */
export function analyticsOffSwitch(): AnalyticsConsentOffSwitch | null {
	// The privacy signals are not in the DOM lib's `Navigator`, and both
	// are absent on the server, so the shape is stated here.
	const nav = (
		globalThis as {
			navigator?: { globalPrivacyControl?: boolean; doNotTrack?: string | null };
		}
	).navigator;
	if (!nav) return null;
	if (nav.globalPrivacyControl === true) return 'global-privacy-control';
	if (nav.doNotTrack === '1') return 'do-not-track';
	return null;
}

/**
 * Resolves the final answer for this document.
 *
 * The browser signal wins over a stored `granted`. Everything else
 * follows the stored value, and `unset` stays unmeasured.
 */
export function resolveAnalyticsConsent(
	options: {
		storage?: AnalyticsConsentStorage | null;
		offSwitch?: AnalyticsConsentOffSwitch | null;
	} = {},
): ResolvedAnalyticsConsent {
	const storage = options.storage === undefined ? analyticsConsentStorage() : options.storage;
	const offSwitch = options.offSwitch === undefined ? analyticsOffSwitch() : options.offSwitch;
	const state = readAnalyticsConsent(storage);
	return {
		state,
		granted: state === 'granted' && offSwitch === null,
		offSwitch: offSwitch === null ? null : offSwitch,
		storageUnavailable: storage === null,
	};
}

/* ------------------------------------------------------------------------- *
 * Document-scoped consent state
 *
 * `GoogleAnalytics` (the markup) and `trackRoutePageView` (the
 * event emitter) are both called from render and from effects, and
 * neither owns the decision UI. They read the resolved state from one
 * module-level value, exactly as `GoogleAnalytics.tsx` keeps one
 * write-once measurement ID, so a mount site cannot skip the gate by
 * forgetting a prop.
 * ------------------------------------------------------------------------- */

let documentConsent: AnalyticsConsentState = 'unset';

/**
 * Publishes the resolved state for this document.
 *
 * Unlike the measurement-ID capture this is NOT write-once: a visitor
 * may record a decision at any moment, and the value has to follow.
 * It is still only ever set from a resolved decision (the gate's
 * effect), never from a prop that SSR could have guessed.
 */
export function setDocumentAnalyticsConsent(state: AnalyticsConsentState): AnalyticsConsentState {
	documentConsent = state;
	return documentConsent;
}

/** The decision currently in force for this document. */
export function getDocumentAnalyticsConsent(): AnalyticsConsentState {
	return documentConsent;
}

/**
 * The single gate every measurement path consults.
 *
 * `granted` is the only value that measures. A caller that never sets
 * the document state (SSR, a test, a mount site added later) measures
 * nothing, which is the direction a privacy gate has to fail.
 */
export function analyticsMeasurementAllowed(
	state: AnalyticsConsentState = documentConsent,
): boolean {
	return state === 'granted';
}

/**
 * Whether measurement may mount for a pathname (Issue #495).
 *
 * `/admin/*` is the operator's own UI, and a page_view recorded there
 * pollutes the public funnel — worse, the initial `gtag('config', …)`
 * hit reads the document URL itself, so an admin URL carrying an
 * invitation token would be sent even though every later event is
 * query-stripped. The exclusion therefore has to be decided at the
 * mount site, before the tag exists.
 *
 * It lives here rather than inline in `src/routes/__root.tsx` so the
 * rule can be exercised without a router: the mount site is a
 * one-line call, and the table in `consent.test.ts` is the evidence.
 * The match is `/admin` or `/admin/…` exactly, not a bare prefix, so
 * a future public route such as `/administration` is not silently
 * excluded from measurement.
 *
 * The path is read the way the ROUTER reads it (Issue #700): the
 * comparison is case-insensitive because TanStack Router matches
 * static segments after `toLowerCase()` (`caseSensitive: false` is
 * the default, and `src/router.tsx` does not override it), and the
 * pathname is percent-decoded because the router decodes it before
 * matching. `/ADMIN/INVITATIONS/ACCEPT` and `/%61dmin/keys` therefore
 * render the admin screen, and a reader that does not decode would let
 * their invitation token reach GA4 through the document URL.
 *
 * The reading rule itself is owned by `src/i18n/router/path.ts` — the
 * same owner the Admin cache policy and the anomaly monitor obey, so
 * the three surfaces cannot classify one request as two things.
 */
export function isAnalyticsMountPath(pathname: string): boolean {
	return !isPathInNamespace(pathname, ADMIN_SURFACE_NAMESPACE);
}

/**
 * Test seam. Resets the document-scoped decision; production code
 * never calls this.
 */
export function resetDocumentAnalyticsConsentForTests(): void {
	documentConsent = 'unset';
}

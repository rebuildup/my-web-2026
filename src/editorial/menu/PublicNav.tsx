import { Link, useLocation } from '@tanstack/react-router';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { css, cx } from '../../../styled-system/css';
import { isPublishedPage } from '../../i18n/router/publication.ts';
import { AnalyticsConsentEntry } from '../measurement/AnalyticsConsent.tsx';
import { Button } from '../primitives/controls/Button.tsx';
import { ControlLink } from '../primitives/controls/ControlLink.tsx';
import { Container } from '../primitives/layout/Container.tsx';
import { MaterialSymbol } from '../primitives/media/Symbol.tsx';
import { CODE_BRACKETS_PATH, PERSON_PATH } from '../primitives/media/materialSymbolPaths.ts';

/**
 * PublicNav — the shared chrome for the opt-in public routes, rebuilt
 * on the current Home's operating vocabulary (Issue #1616).
 *
 * The visual and interaction language is the one `src/routes/index.tsx`
 * ships: the same `Button` / `ControlLink` primitives, the same
 * `controlMotionClass` press step, and the same `useControlHoverMotion`
 * choreography (hover fill sweep, glyph wave, icon pop; the mirrored
 * leave drop; the 1px press; the ink focus ring). The old chrome — a
 * full-bleed bottom rule, the `wide` 1024px canvas, and underlined
 * `TextLink` items — is gone. The bar now sits quietly on the page
 * canvas with its content aligned to the same measure and gutter ramp
 * as the Home body (`Container` default), and the roster reads as one
 * grouped cluster of control faces, not a row of underlined strings
 * and not a row of separate cards.
 *
 * Accessibility contract (preserved from #168 / #777 / #394 / #718):
 *
 *   - `<nav aria-label="Public">` is the only top-level landmark.
 *   - The desktop strip and the compact panel are real lists: every
 *     entry is an `<li>` inside a `<ul>` (WCAG 2.2 SC 1.3.1). The
 *     Japanese label text itself never changes.
 *   - The active route is announced via `aria-current="page"` on the
 *     matching `<a>`. Visually the current page is marked by two
 *     channels at once — the persistent `secondary`-plan face
 *     (surface + hairline frame) plus the default ink, against the
 *     quieter muted ink of the inactive entries — never colour alone
 *     (WCAG SC 1.4.1). The attribute is the programmatic signal and
 *     stays independent of the visual cue.
 *   - The compact menu takes over when the roster no longer fits one
 *     line at the reader's own text size (Issue #777): the threshold
 *     is a container query in `em` (NAV_STRIP_QUERY), so the strip
 *     never wraps onto a second row (`flex-wrap: nowrap`) and the
 *     roster collapses into the panel exactly when it would overflow.
 *   - The trigger is a `<button>` with `aria-expanded` / `aria-controls`,
 *     always rendered so the affordance is stable. The panel is closed
 *     by default; Escape closes it and hands focus back to the trigger
 *     (#394, SC 2.1.2 / 2.4.3), a route change closes it (#1548), and
 *     using a link inside it closes it as well.
 *
 * The component is presentational: it reads the router state
 * (`useLocation`) and emits link clicks — no data, no server fns.
 *
 * Persistent shell (Issue #1616)
 * -----------------------------
 * This component is mounted ONCE by `src/routes/__root.tsx` for the
 * paths `isPublicShellPath()` accepts (see `public-shell.ts`), not by
 * each page. The per-page `<PublicNav />` calls of Issue #199 are gone
 * for every shell path, so an internal transition keeps the header's DOM
 * identity instead of rebuilding it. Every entry is a router `<Link>`
 * (`ControlLink to` / `Button as={Link}`), so a normal click is a client
 * transition with no document reload, while modifier clicks, new-tab,
 * external URLs and the Tool page's own chrome keep their native
 * contract. The nav is sticky (`position: sticky`) because a persistent
 * shell that scrolls away is not persistent from the reader's point of
 * view.
 * Motion is unconditional (Issue #1534) and comes entirely from the
 * shared primitives, which already carry the touch guard so a tap
 * never leaves a hover state behind.
 */

export interface PublicNavItem {
	/** Internal route. */
	to: string;
	/** Japanese label — first-class on Japanese-language pages. */
	labelJa: string;
	/** English label — secondary voice, kept in the accessible name. */
	labelEn: string;
}

/**
 * Canonical nav roster. Order matters — left-to-right on desktop,
 * top-to-bottom on the compact panel. Order is editorial, not
 * alphabetical: `/contact` is last, with discovery destinations first.
 */
const destinations: readonly PublicNavItem[] = [
	{ to: '/portfolio', labelJa: 'ポートフォリオ', labelEn: 'Portfolio' },
	{ to: '/tools', labelJa: 'ツール', labelEn: 'Tools' },
	{ to: '/about', labelJa: '自己紹介', labelEn: 'About' },
	{ to: '/links', labelJa: 'リンク集', labelEn: 'Links' },
	{ to: '/contact', labelJa: 'お問い合わせ', labelEn: 'Contact' },
	{ to: '/design-system', labelJa: 'デザインシステム', labelEn: 'Design system' },
];

export const PUBLIC_NAV_ITEMS: readonly PublicNavItem[] = destinations.filter((item) =>
	isPublishedPage(item.to),
);

/*
 * Leading glyphs per destination, drawn with the shared MaterialSymbol
 * primitive (`d` stays a prop — the surface owns the glyph choice).
 * PERSON and CODE_BRACKETS come from the shared platform path module.
 * The work-case, extension and mail outlines mirror exactly what Home
 * (`src/routes/index.tsx` `pageIcons`) and the Tools index draw for the
 * same destinations; they are restated here because editorial cannot
 * import from home (AGENTS.md §3) and pulling the Tools chunk's path
 * module into every route's chrome would hoist the whole tool-glyph
 * table into every public route bundle (Issue #482 budget). All glyphs
 * are Google Material Symbols (Apache-2.0).
 */
const NAV_ICON_PATHS: Record<string, string | undefined> = {
	'/': undefined,
	'/portfolio':
		'M160-120q-33 0-56.5-23.5T80-200v-440q0-33 23.5-56.5T160-720h160v-80q0-33 23.5-56.5T400-880h160q33 0 56.5 23.5T640-800v80h160q33 0 56.5 23.5T880-640v440q0 33-23.5 56.5T800-120H160Zm0-80h640v-440H160v440Zm240-520h160v-80H400v80Z',
	'/tools':
		'M200-200h520v-184l45-22q16-8 25.5-22t9.5-32q0-17-9.5-31.5T765-514l-45-21v-185H528l-10-68q-3-22-19.5-37T460-840q-23 0-39.5 15T401-788l-10 68H200v86q56 21 88 68t32 106q0 60-32 107t-88 68v85Zm0 80q-34 0-57-23t-23-57v-152q48 0 84-30.5t36-77.5q0-46-36-76t-84-32v-152q0-33 23.5-56.5T200-800h122q7-51 46-85.5t92-34.5q52 0 91 34.5t47 85.5h122q33 0 56.5 23.5T800-720v134q36 18 58 52t22 74q0 41-22 75t-58 51v134q0 34-23.5 57T720-120H200Zm300-340Z',
	'/about': PERSON_PATH,
	'/contact':
		'M160-160q-33 0-56.5-23.5T80-240v-480q0-33 23.5-56.5T160-800h640q33 0 56.5 23.5T880-720v480q0 33-23.5 56.5T800-160H160Zm320-280L160-640v400h640v-400L480-440Zm0-80 320-200H160l320-200Z',
	'/design-system': CODE_BRACKETS_PATH,
};

/**
 * Pure predicate — exported for unit testing so the active-route rule
 * can be checked without rendering the component.
 *
 * - `/` is active only on the exact path (otherwise Home would light
 *   up on every page).
 * - `/<segment>` is active on the segment itself or any descendant
 *   (`/tools`, `/tools/pomodoro`).
 *
 * @param currentPath - `location.pathname`, e.g. `/about` or `/tools/pomodoro`
 * @param target - one of `PUBLIC_NAV_ITEMS[*].to`
 */
export function isActiveRoute(currentPath: string, target: string): boolean {
	if (target === '/') return currentPath === '/';
	if (currentPath === target) return true;
	return currentPath.startsWith(`${target}/`);
}

export interface PublicNavProps {
	/**
	 * Override the rendered pathname. Defaults to `useLocation()`.
	 * Provided so unit tests / Storybook can drive the component
	 * without wrapping it in a router.
	 */
	currentPath?: string;
}

const NAV_LABEL_TEXT = 'Public';

/**
 * Width, in the nav's own em, at or above which the desktop strip
 * renders and the compact menu steps out (Issue #777). Expressed as a
 * container query in `em`, not a viewport `@media`, because the failure
 * it prevents is a text-fitting failure: the threshold must follow the
 * reader's text size. At the 768px tablet breakpoint the companion
 * occupies 68px, leaving 700px (43.75em) including the two gutters.
 * Keep every label and the wordmark; omit decorative glyphs in the
 * smaller strip. Measuring a capped frame also handles large text on
 * a wide viewport where the reading column still stops at 800px.
 */
export const NAV_STRIP_QUERY = '@container (min-width: 43.75em)';

/**
 * The custom property this bar publishes for the document's scroll
 * compensation (WCAG 2.2 SC 2.4.11 Focus Not Obscured).
 *
 * A sticky bar occupies the top of the scrollport, and the browser's
 * default scroll-into-view parks a focused element at the viewport
 * edge under the bar. The root scroll padding in `src/styles.css`
 * combines this measured height with the About section index.
 */
export const PUBLIC_NAV_OFFSET_VAR = '--public-nav-offset';

/* ---------------------------------------------------------------------------
 * Chrome-local styling. Every face here is an existing editorial
 * primitive (ControlLink / Button) plus a thin chrome layer — the same
 * composition style Home uses on its own controls. No new primitive.
 * -------------------------------------------------------------------------- */

/** The hover fill sweep layer (`[data-btn-fill]` contract). */
const fillLayerClass = css({
	position: 'absolute',
	backgroundColor: 'bg.subtle',
	borderRadius: '50%',
	opacity: 0,
	pointerEvents: 'none',
});

const iconSlotClass = css({
	'@container (width < 51em)': { display: 'none' },
	position: 'relative',
	display: 'flex',
	flexShrink: 0,
	alignItems: 'center',
});

const charClass = css({ display: 'inline-block', whiteSpace: 'pre' });

/** Per-glyph wave units — the same splitting Home's `LinkLabel` does. */
function NavLabel({ text }: { text: string }) {
	return Array.from(text).map((char, index) => (
		// Key carries the glyph order; glyphs repeat, so index alone is the identity.
		<span key={`${index}-${char}`} data-btn-char="" className={charClass}>
			{char}
		</span>
	));
}

/** Brand mark: the heading voice with the full hover choreography. */
const brandClass = css({
	flexShrink: 0,
	display: 'inline-flex',
	alignItems: 'center',
	borderRadius: 'md',
	overflow: 'hidden',
	paddingInline: '1',
	marginInlineStart: '-4px',
	fontFamily: 'heading',
	fontSize: 'lg',
	fontWeight: '700',
	letterSpacing: '-0.02em',
	color: 'text.default',
	whiteSpace: 'nowrap',
});

/**
 * Desktop strip entry: a compact face on Home's chip plan (fixed
 * height, quiet ink at rest). Hover, leave, press and focus feedback
 * come from ControlLink itself — no transition restated here.
 */
const stripChipClass = css({
	display: 'inline-flex',
	alignItems: 'center',
	gap: '1',
	height: '9',
	paddingInline: '2',
	borderRadius: 'md',
	fontSize: 'sm',
	fontWeight: '600',
	whiteSpace: 'nowrap',
	overflow: 'hidden',
	boxSizing: 'border-box',
});

/** Inactive ink sits quieter than the current page. The cue for the
 * current page is the persistent face below (surface + frame + ink),
 * never colour alone. */
const idleChipClass = css({
	'&&': { color: 'text.muted', _hover: { color: 'text.default' } },
});

/** The persistent current-page face: the Home `secondary` chip plan. */
const activeChipClass = css({
	backgroundColor: 'bg.surface',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	color: 'text.default',
});

/** Compact panel: one grouped face holding the roster as rows. */
const panelFaceClass = css({
	backgroundColor: 'bg.surface',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	borderRadius: 'md',
	padding: '2',
});

const panelListClass = css({
	display: 'flex',
	flexDirection: 'column',
	gap: '1',
	margin: '0',
	padding: '0',
	listStyle: 'none',
});

/** Full-width quiet row, on the Home footer's page-button plan. */
const panelRowClass = css({
	// `&&` doubles the class specificity: the Button primitive's base
	// centers its content, and same-specificity cascade order between
	// two generated utilities is not a contract to lean on.
	'&&': {
		justifyContent: 'flex-start',
	},
	width: '100%',
	boxSizing: 'border-box',
	paddingInline: '2',
});

/**
 * Header + compact panel. See the module docstring for the full
 * accessibility contract.
 */
export function PublicNav({ currentPath }: PublicNavProps = {}) {
	const location = useLocation();
	const resolvedPath = currentPath ?? location.pathname;
	const [menuOpen, setMenuOpen] = useState(false);
	const menuId = useId();
	// The trigger keeps a stable id so Escape can hand the focus back
	// (Issue #394). Closing the panel while the focus sits inside it
	// would drop the focus to the document body; restoring after the
	// DOM update (the panel `hidden`) avoids that race.
	const buttonId = useId();
	// Set only when Escape closed the menu, so the focus hand-back runs
	// for that gesture and nothing else.
	const restoreFocusRef = useRef(false);
	const barRef = useRef<HTMLElement>(null);

	const closeMenu = useCallback(() => setMenuOpen(false), []);

	// Close the panel on every route change (Issue #1548: TanStack
	// Router keeps PublicNav mounted, so the effect is the reliable
	// signal).
	// biome-ignore lint/correctness/useExhaustiveDependencies: justified — the effect body is intentionally pure (no reads of `resolvedPath`) but must re-run on every route change (Issue #1548).
	useEffect(() => {
		setMenuOpen(false);
	}, [resolvedPath]);

	// Escape closes the open panel and hands the focus back to the
	// trigger (SC 2.1.2 / SC 2.4.3; Issue #394's spec asserts this).
	useEffect(() => {
		if (!menuOpen) return;
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === 'Escape') {
				event.preventDefault();
				restoreFocusRef.current = true;
				setMenuOpen(false);
			}
		};
		document.addEventListener('keydown', onKeyDown);
		return () => document.removeEventListener('keydown', onKeyDown);
	}, [menuOpen]);

	// Publish the bar's own height for the document's scroll
	// compensation (SC 2.4.11). CSS reserves the initial space;
	// this effect replaces it with the measured value
	// as soon as the bar exists, and re-measures when the bar's own size
	// changes (a breakpoint swap between the strip and the panel row).
	useEffect(() => {
		const bar = barRef.current;
		if (!bar) return;
		const publish = () => {
			const height = Math.ceil(bar.getBoundingClientRect().height);
			if (height > 0) {
				document.documentElement.style.setProperty(PUBLIC_NAV_OFFSET_VAR, `${height}px`);
			}
		};
		publish();
		const observer = new ResizeObserver(publish);
		observer.observe(bar);
		return () => {
			observer.disconnect();
			document.documentElement.style.removeProperty(PUBLIC_NAV_OFFSET_VAR);
		};
	}, []);

	// The focus hand-back runs after the panel is actually hidden.
	useEffect(() => {
		if (menuOpen) return;
		if (!restoreFocusRef.current) return;
		restoreFocusRef.current = false;
		document.getElementById(buttonId)?.focus();
	}, [menuOpen, buttonId]);

	return (
		<nav
			ref={barRef}
			onBlur={(event) => {
				if (!event.currentTarget.contains(event.relatedTarget)) closeMenu();
			}}
			aria-label={NAV_LABEL_TEXT}
			data-public-nav=""
			className={css({
				backgroundColor: 'bg.canvas',
				// Root scroll padding keeps linked and focused content visible.
				position: 'sticky',
				top: '0',
				zIndex: '30',
			})}
		>
			<div
				className={css({
					containerType: 'inline-size',
					maxWidth: 'calc({sizes.measure} + var(--gutter) * 2)',
					marginInline: 'auto',
					position: 'relative',
					paddingBlockStart: 'env(safe-area-inset-top)',
				})}
			>
				{/* The bar's width and gutter are the default Container — the
			    same reading measure and gutter ramp the Home body sits on
			    (Issue #1616: the header answers the body's edges, not the
			    old 1024px `wide` canvas). No ruling border: the bar reads
			    as a quiet face on the page canvas. */}
				<Container
					className={css({
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						gap: '2',
						paddingBlock: '2',
					})}
				>
					<ControlLink to="/" aria-label="samuido — Home" className={brandClass}>
						<span data-btn-fill="" aria-hidden="true" className={fillLayerClass} />
						<span aria-hidden="true">
							<NavLabel text="samuido" />
						</span>
					</ControlLink>

					{/* Desktop strip: the roster as one row of Home-vocabulary
				    control faces. A real list (Issue #718). */}
					<ul
						data-testid="public-nav-desktop"
						className={css({
							display: 'none',
							margin: '0',
							padding: '0',
							listStyle: 'none',
							alignItems: 'center',
							flexWrap: 'nowrap',
							gap: '1',
							md: { [NAV_STRIP_QUERY]: { display: 'flex' } },
						})}
					>
						{PUBLIC_NAV_ITEMS.map((item) => (
							<li key={item.to} className={css({ display: 'flex' })}>
								<NavChip item={item} isActive={isActiveRoute(resolvedPath, item.to)} />
							</li>
						))}
					</ul>

					{/* Consent settings entry (Issue #495 / PR #1821 review):
					    the auxiliary slot of the shared chrome, quiet enough
					    to sit beside the roster — it renders only after a
					    decision exists, and it reopens the panel rather than
					    repeating its state. */}
					<AnalyticsConsentEntry />

					{/* Compact trigger. Always rendered so the `aria-expanded` /
				    `aria-controls` wiring stays stable; only its display
				    follows the container query (conditional rules emit after
				    the primitive's base layer, so this wins). */}
					<Button
						id={buttonId}
						type="button"
						aria-label={menuOpen ? 'Close menu' : 'Open menu'}
						aria-expanded={menuOpen}
						aria-controls={menuId}
						onClick={() => setMenuOpen((open) => !open)}
						variant="secondary"
						frame="subtle"
						size="sm"
						icon={<span aria-hidden="true">{menuOpen ? '✕' : '☰'}</span>}
						className={css({ md: { [NAV_STRIP_QUERY]: { display: 'none' } } })}
					>
						{menuOpen ? 'Close' : 'Menu'}
					</Button>
				</Container>

				{/* Compact panel: one grouped face on the same surface
			    vocabulary, holding the roster as rows. Hidden entirely
			    (`hidden`) when closed so it leaves the focus order. */}
				<div
					id={menuId}
					hidden={!menuOpen}
					data-testid="public-nav-mobile-panel"
					className={css({
						// Expanding the menu must not change the document's
						// height or the scroll position recorded in history.
						position: 'absolute',
						backgroundColor: 'bg.canvas',
						insetInline: '0',
						top: '100%',
						maxHeight:
							'calc(100dvh - var(--public-nav-offset, 3.5rem) - var(--analytics-consent-offset, 0px))',
						overflowY: 'auto',
						md: { [NAV_STRIP_QUERY]: { display: 'none' } },
					})}
				>
					<Container className={css({ paddingBlock: '1', paddingBlockEnd: '4' })}>
						<div className={panelFaceClass}>
							<ul className={panelListClass}>
								{PUBLIC_NAV_ITEMS.map((item) => {
									const isActive = isActiveRoute(resolvedPath, item.to);
									const iconPath = NAV_ICON_PATHS[item.to];
									return (
										<li key={item.to}>
											<Button
												as={Link}
												to={item.to}
												aria-current={isActive ? 'page' : undefined}
												aria-label={`${item.labelJa} / ${item.labelEn}`}
												onClick={closeMenu}
												variant={isActive ? 'secondary' : 'ghost'}
												frame="subtle"
												size="sm"
												icon={iconPath ? <MaterialSymbol d={iconPath} size={14} /> : undefined}
												className={panelRowClass}
											>
												{item.labelJa}
											</Button>
										</li>
									);
								})}
							</ul>
						</div>
					</Container>
				</div>
			</div>
		</nav>
	);
}

interface NavChipProps {
	item: PublicNavItem;
	isActive: boolean;
}

/**
 * One desktop strip entry: a `ControlLink` on Home's chip plan. The
 * hover fill sweep, glyph wave, icon pop, leave drop, press step and
 * focus ring are the shared control vocabulary itself — restated
 * nowhere. The current page carries the persistent surface face plus
 * `aria-current="page"`; the inactive entries keep the quieter muted
 * ink.
 */
function NavChip({ item, isActive }: NavChipProps) {
	const iconPath = NAV_ICON_PATHS[item.to];
	return (
		<ControlLink
			to={item.to}
			aria-current={isActive ? 'page' : undefined}
			aria-label={`${item.labelJa} / ${item.labelEn}`}
			className={cx(stripChipClass, isActive ? activeChipClass : idleChipClass)}
		>
			<span data-btn-fill="" aria-hidden="true" className={fillLayerClass} />
			{iconPath ? (
				<span data-btn-icon="" className={iconSlotClass}>
					<MaterialSymbol d={iconPath} size={14} />
				</span>
			) : null}
			<span lang="ja">
				<NavLabel text={item.labelJa} />
			</span>
		</ControlLink>
	);
}

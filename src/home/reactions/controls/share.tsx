import { type ReactNode, useEffect, useState } from 'react';
import { css } from '../../../../styled-system/css';
import { useControlHoverMotion } from '../../../editorial/primitives/controls/control-hover';
import { BrandGlyph, X_PATH } from '../../../editorial/primitives/media/BrandGlyph';
import { controlTransition, focusRing } from '../../../editorial/primitives/type/shared-styles';
import { usePrefersReducedMotion } from '../../../editorial/reduced-motion';
import { ControlFillLayer, ControlFrameLayer } from './control-layers';

/**
 * PageShareRow — the "share this page" cluster on the reactions
 * card's footnote row.
 *
 * The widget is mounted on several routes, so the share target is
 * always the page the visitor is actually on: `window.location.href`
 * read after hydration, never a guessed canonical. Until then the
 * row renders nothing — an SSR anchor with a placeholder URL would
 * share the wrong page, and the footnote's own line height keeps the
 * row from shifting when the cluster arrives.
 *
 * Each control is a real member of the card's control family: the
 * same `bg.surface` tile, hairline frame overlay, `controlFloat`
 * shadow, press settle and pointer-tracked fill sweep the chips and
 * the add button run — the tile itself carries no scale; only the
 * glyph inside the `[data-btn-icon]` slot pops, the same tempo the
 * chip icons run. They are
 * icon-only, so each carries its name on `aria-label` / `title` —
 * the glyph itself is `aria-hidden`, the same contract
 * `MaterialSymbol` documents for decorative icons.
 */
export function PageShareRow() {
	const [target, setTarget] = useState<{ url: string; title: string } | null>(null);
	const [copied, setCopied] = useState(false);
	const [copyFailed, setCopyFailed] = useState(false);

	useEffect(() => {
		setTarget({ url: window.location.href, title: document.title });
	}, []);

	useEffect(() => {
		if (!copied) return;
		const timer = setTimeout(() => setCopied(false), 2000);
		return () => clearTimeout(timer);
	}, [copied]);

	if (!target) return null;

	const url = encodeURIComponent(target.url);
	const title = encodeURIComponent(target.title);
	const services = [
		{
			label: 'X',
			href: `https://twitter.com/intent/tweet?text=${title}&url=${url}`,
			d: X_PATH,
			// The X mark fills its viewBox edge to edge, so at the
			// shared 20 px it reads a size larger than the padded
			// Facebook / LINE marks — drawn 4 px smaller to match.
			size: 16,
		},
		{
			label: 'Facebook',
			href: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
			d: FACEBOOK_PATH,
			size: 20,
		},
		{
			label: 'LINE',
			href: `https://social-plugins.line.me/lineit/share?url=${url}`,
			d: LINE_PATH,
			size: 20,
		},
	];

	const copyLink = async () => {
		try {
			await navigator.clipboard.writeText(target.url);
			setCopyFailed(false);
			setCopied(true);
		} catch {
			setCopied(false);
			setCopyFailed(true);
		}
	};

	return (
		<div
			className={css({
				display: 'flex',
				alignItems: 'center',
				gap: '1',
				flexShrink: '0',
				// Right-aligned even when the footnote row wraps: the
				// auto margin pushes the cluster to the trailing edge
				// on whatever line it lands.
				marginInlineStart: 'auto',
			})}
		>
			{copyFailed ? <span role="alert">リンクをコピーできませんでした。</span> : null}
			{services.map((service) => (
				<ShareControl key={service.label} href={service.href} label={`${service.label}で共有`}>
					<BrandGlyph d={service.d} size={service.size} />
				</ShareControl>
			))}
			<ShareControl label={copied ? 'コピーしました' : 'リンクをコピー'} onClick={copyLink}>
				{copied ? <MaterialGlyph d={CHECK_PATH} /> : <MaterialGlyph d={LINK_PATH} />}
			</ShareControl>
			{/* The toast anchors to the CARD (nearest positioned
			    ancestor), straddling its bottom edge — a caption tag,
			    not a floating notification. `<output>` carries the
			    implicit status role, so the same sentence is the
			    polite live announcement. */}
			{copied ? <output className={css(TOAST_STYLE)}>リンクをコピーしました</output> : null}
		</div>
	);
}

interface ShareControlProps {
	/** External share intent — renders an `<a>` when present. */
	readonly href?: string;
	/** The control's accessible name (icon-only, so it lives here). */
	readonly label: string;
	readonly onClick?: () => void;
	readonly children: ReactNode;
}

/**
 * One share control — anchor for the SNS intents, button for the
 * clipboard copy. Both render the `[data-btn-fill]` / `[data-btn-frame]`
 * layers and drive `useControlHoverMotion`, so a share icon gets the
 * same pointer-tracked fill sweep, float shadow and press settle the
 * chips run. The tile carries no hover scale of its own — the fill
 * sweep, the shadow lift and the ink change stay quiet, and the
 * only scale is the shared `[data-btn-icon]` slot pop on the glyph.
 */
function ShareControl({ href, label, onClick, children }: ShareControlProps) {
	const reducedMotion = usePrefersReducedMotion();
	// Half the chip icon pop — these are 20 px footnote glyphs, so the
	// full 1.32 peak reads as a lurch rather than a nudge.
	const hover = useControlHoverMotion(reducedMotion, { iconPopScale: 0.5 });
	const controlProps = {
		ref: hover.rootRef,
		'aria-label': label,
		title: label,
		onPointerEnter: hover.onPointerEnter,
		onPointerLeave: hover.onPointerLeave,
		className: css(SHARE_CONTROL_CHROME),
	};
	const content = (
		<>
			<ControlFillLayer />
			<ControlFrameLayer />
			{/* The glyph must be POSITIONED to paint above the absolute
			    fill/frame layers — without it the sweep covers the icon
			    and the control reads as empty on hover. `data-btn-icon`
			    opts it into the shared icon slot: the hover hook pops
			    it at half the chip magnitude (`iconPopScale: 0.5` —
			    peak 1.16, settle 1.09) and settles it back on leave. */}
			<span data-btn-icon className={css({ position: 'relative', display: 'inline-flex' })}>
				{children}
			</span>
		</>
	);
	if (href) {
		return (
			<a href={href} target="_blank" rel="noopener noreferrer" {...controlProps}>
				{content}
			</a>
		);
	}
	return (
		<button type="button" onClick={onClick} {...controlProps}>
			{content}
		</button>
	);
}

/**
 * Square tile chrome — the chip family's `bg.surface` / hairline
 * frame / `controlFloat` vocabulary at icon-button metrics: 32 px
 * circle (`full`, deliberately not the chips' `md` — these are
 * quieter footnote controls, not chip family), `text.muted` ink at
 * rest lifting to body ink on hover. No layout border: the frame is
 * the overlay, so the fill sweep reaches the tile's edge. The glyph
 * renders in the `[data-btn-icon]` slot — the tile itself carries
 * NO transform; the sweep, the press, the ink change and the
 * slot's scale pop are the whole interaction.
 */
const SHARE_CONTROL_CHROME = {
	display: 'inline-flex',
	alignItems: 'center',
	justifyContent: 'center',
	width: '8',
	height: '8',
	padding: '0',
	borderRadius: 'full',
	borderWidth: '0',
	position: 'relative',
	overflow: 'hidden',
	backgroundColor: 'bg.surface',
	color: 'text.muted',
	cursor: 'pointer',
	transition: controlTransition,
	boxShadow: '0 1px 2px rgba(11, 16, 32, 0.05), 0 12px 32px rgba(11, 16, 32, 0.14)',
	_active: { transform: 'translateY(1px)' },
	_hover: {
		boxShadow: '0 2px 4px rgba(11, 16, 32, 0.06), 0 20px 48px rgba(11, 16, 32, 0.18)',
		color: 'text.default',
	},
	_motionReduce: { _hover: { backgroundColor: 'bg.subtle', color: 'text.default' } },
	_focusVisible: focusRing,
} as const;

/**
 * A Material Symbols glyph (Apache-2.0) authored in the `0 -960 960
 * 960` space, mapped into the same 24 px box the brand glyphs use.
 * `translate(0 24) scale(0.025)` is exactly that remap: 960 units →
 * 24 px, and the -960..0 band → 0..24.
 */
function MaterialGlyph({ d }: { d: string }) {
	return (
		<svg
			aria-hidden="true"
			focusable="false"
			height={20}
			viewBox="0 0 24 24"
			width={20}
			xmlns="http://www.w3.org/2000/svg"
		>
			<path d={d} fill="currentColor" transform="translate(0 24) scale(0.025)" />
		</svg>
	);
}

// Simple Icons (https://simpleicons.org, CC0) — the brand marks the
// share intents point at. X / Facebook / LINE have no Material
// Symbols equivalent; Material Symbols ships no brand glyphs.
const FACEBOOK_PATH =
	'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z';

const LINE_PATH =
	'M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.386c.346 0 .627.285.627.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314';

// Material Symbols `link` / `check` (Apache-2.0), same 960-space
// convention as materialSymbolPaths.ts — kept local to this route's
// chunk rather than the entry-shell glyph table.
const LINK_PATH =
	'M440-280H280q-83 0-141.5-58.5T80-480q0-83 58.5-141.5T280-680h160v80H280q-50 0-85 35t-35 85q0 50 35 85t85 35h160v80ZM320-440v-80h320v80H320Zm200 160v-80h160q50 0 85-35t35-85q0-50-35-85t-85-35H520v-80h160q83 0 141.5 58.5T880-480q0 83-58.5 141.5T680-280H520Z';

const CHECK_PATH = 'M382-240 154-468l57-57 171 171 367-367 57 57-424 424Z';

// The shared reaction toast: an ink tag straddling the card's bottom edge —
// `bg.accent`/`text.inverse` is the platform's inverse pairing, and
// `floatDeep` lifts it off the card surface. The copy confirmation
// and the mutation-failure alert share it; each appears and leaves
// with its state; no animation, so the reduced-motion gate has
// nothing to pair.
export const TOAST_STYLE = {
	position: 'absolute',
	bottom: '-14px',
	left: '50%',
	transform: 'translateX(-50%)',
	backgroundColor: 'bg.accent',
	color: 'text.inverse',
	borderRadius: 'full',
	paddingBlock: '1',
	paddingInline: '3',
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'sm',
	lineHeight: '1.6',
	whiteSpace: 'nowrap',
	boxShadow: '0 2px 4px rgba(11, 16, 32, 0.06), 0 20px 48px rgba(11, 16, 32, 0.18)',
	pointerEvents: 'none',
} as const;

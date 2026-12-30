import type { ReactNode } from 'react';
import type { ButtonHTMLAttributes, ElementType } from 'react';
import { css, cx } from '../../../../styled-system/css';
import { PublicLink } from '../../menu/PublicLink.tsx';
import { controlFloatClass, controlMotionClass } from '../type/shared-styles';
import { useControlHoverMotion } from './control-hover';

/**
 * Button — the only owner of control chrome (ADR-0022 C-6,
 * layout-system.md §8).
 *
 * `variant` is the closed vocabulary: `primary` is the ink operation
 * fill, `secondary`/`ghost` step through surface roles, `link` is a
 * control that reads as a link. Callers never restyle padding,
 * radius, background or border on a button-like element.
 *
 * `icon` is the leading glyph slot. The slot is ALWAYS rendered at a
 * fixed width — with or without an icon — so labels line up across a
 * control row and adding an icon later never shifts the text.
 */

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'link';
export type ButtonSize = 'sm' | 'md';
export type ButtonShape = 'default' | 'pill';

const VARIANT_STYLES = {
	primary: css({
		backgroundColor: 'bg.accent',
		color: 'text.inverse',
	}),
	secondary: css({
		// Home basis (Issue #1565): the hero work-link controls
		// (`src/routes/index.tsx:644-650`) read secondary as a quiet,
		// hairline-framed surface chip, not a boxed standout control.
		backgroundColor: 'bg.surface',
		color: 'text.default',
	}),
	ghost: css({
		backgroundColor: 'transparent',
		color: 'text.default',
	}),
	link: css({
		backgroundColor: 'transparent',
		color: 'text.accent',
		textDecoration: 'underline',
		// Home text-hover standard (Issue #1565): underline carries a
		// `0.2em` offset (`src/routes/index.tsx:778`, `:1008`) so the
		// rule clears the glyph's descender band at both button sizes.
		textUnderlineOffset: '0.2em',
		_hover: { color: 'text.default', transitionDelay: '90ms' },
	}),
};
const SIZE_STYLES = {
	// Density already sits on the Home rhythm (spacing scale 1/2/4/6,
	// tight gaps): the Home hero confirms the `sm` face as
	// paddingBlock 2 / paddingInline 4 (`src/routes/index.tsx:602-622`,
	// `:644-654` — no size override there); the footer nav's tighter
	// `paddingInline` (`:691-697`) is a left-aligned-column layout
	// override, not the control's face. No value change (Issue #1565).
	sm: css({ paddingBlock: '2', paddingInline: '4', fontSize: 'sm' }),
	md: css({ paddingBlock: '4', paddingInline: '6', fontSize: 'md' }),
};
const LABEL_CLIP_BAND = {
	sm: css({ minHeight: '1.35em', marginBlock: '-0.175em' }),
	md: css({ minHeight: '1.7em', marginBlock: '-0.35em' }),
};
const BASE_STYLES = css({
	maxWidth: '100%',
	display: 'inline-flex',
	alignItems: 'center',
	justifyContent: 'center',
	gap: '1',
	position: 'relative',
	overflow: 'hidden',
	fontFamily: 'sans',
	fontWeight: '600',
	lineHeight: '1',
	cursor: 'pointer',
	textDecoration: 'none',
	borderWidth: '0',
	_focusVisible: {
		outlineWidth: '2px',
		outlineStyle: 'solid',
		outlineColor: 'border.focus',
		outlineOffset: '2px',
	},
	_disabled: { backgroundColor: 'bg.subtle', color: 'text.muted', cursor: 'not-allowed' },
});
const FILL_COLOR = {
	primary: css({ backgroundColor: 'accent.interactive' }),
	secondary: css({ backgroundColor: 'bg.subtle' }),
	// Home tonal hover standard (Issue #1565): the chip-class surfaces
	// sweep `bg.subtle` (`src/routes/index.tsx:1059`), which this
	// fill layer already encodes — ghost needs no extra color shift.
	ghost: css({ backgroundColor: 'bg.subtle' }),
	link: null,
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLElement> {
	variant?: ButtonVariant;
	size?: ButtonSize;
	/** `pill` renders the capsule radius (`full`); default keeps `md`. */
	shape?: ButtonShape;
	/**
	 * Weight of `secondary`'s inner frame. `subtle` (default, Issue
	 * #1565 Home basis) is the hairline the Home hero work links and
	 * the public-nav trigger both choose (`src/routes/index.tsx:644-650`,
	 * `src/editorial/menu/PublicNav.tsx:326-335`); `strong` keeps the
	 * 3:1 identifying rule for callers that opt into a standout boxed
	 * control. Ignored by other variants — only `secondary` renders a
	 * frame.
	 */
	frame?: 'strong' | 'subtle';
	/**
	 * Leading decorative icon (typically an `<svg>`). The fixed-width
	 * slot is rendered either way; pass nothing and the width is still
	 * reserved.
	 */
	icon?: ReactNode;
	/** Render as another element (e.g. `a` for a link-button). */
	as?: ElementType;
	/** Anchor target when `as="a"`. PublicLink handles reading routes and Home. */
	href?: string;
	/**
	 * Explicit router target when `as={Link}`, used by the compact
	 * navigation panel and Home's primary links (Issue #1616).
	 */
	to?: string;
	/** Anchor `target` when `as="a"`. */
	target?: string;
	/** Anchor `rel` when `as="a"`. */
	rel?: string;
	children?: ReactNode;
}

export function Button({
	variant = 'primary',
	size = 'md',
	shape = 'default',
	// Default frame weight follows the Home basis (Issue #1565): every
	// explicit `frame` choice in the shipped call sites is `subtle`
	// (`src/routes/index.tsx:644-650`, `src/editorial/menu/PublicNav.tsx:334`),
	// so the hairline — not the 3:1 `strong` rule — is the resting
	// secondary face.
	frame = 'subtle',
	icon,
	as,
	className,
	children,
	type,
	disabled,
	'aria-label': ariaLabel,
	onPointerEnter,
	onPointerLeave,
	...rest
}: ButtonProps) {
	const Tag: ElementType = as === 'a' ? PublicLink : (as ?? 'button');
	const isNativeButton = Tag === 'button';
	// The shared control-hover choreography (fill sweep, glyph wave,
	// icon pop, leave drop) — see `control-hover.ts` for the DOM
	// contract this component renders below. Motion is unconditional
	// (Issue #1534): the pop plays for every visitor.
	const hover = useControlHoverMotion();
	const text = typeof children === 'string' ? children : null;

	const handlePointerEnter = (event: Parameters<typeof hover.onPointerEnter>[0]) => {
		onPointerEnter?.(event);
		if (!disabled && event.pointerType !== 'touch') hover.onPointerEnter(event);
	};
	const handlePointerLeave = (event: Parameters<typeof hover.onPointerLeave>[0]) => {
		onPointerLeave?.(event);
		if (!disabled && event.pointerType !== 'touch') hover.onPointerLeave(event);
	};

	return (
		<Tag
			ref={hover.rootRef}
			className={cx(
				BASE_STYLES,
				SIZE_STYLES[size],
				VARIANT_STYLES[variant],
				shape === 'pill' ? css({ borderRadius: 'full' }) : css({ borderRadius: 'md' }),
				// The `buttonPop` declaration stays inside this component
				// region on purpose so the animation and its hover
				// trigger are declared together.
				variant !== 'link' &&
					css({
						_hover: {
							animationName: 'buttonPop',
							animationDuration: '200ms',
							animationTimingFunction: 'ease-out',
						},
					}),
				controlMotionClass,
				(variant === 'primary' || variant === 'secondary') && controlFloatClass,
				className,
			)}
			{...rest}
			disabled={disabled}
			type={isNativeButton ? (type ?? 'button') : type}
			aria-label={ariaLabel ?? text ?? undefined}
			onPointerEnter={handlePointerEnter}
			onPointerLeave={handlePointerLeave}
		>
			{FILL_COLOR[variant] ? (
				<span
					data-btn-fill
					aria-hidden="true"
					className={cx(
						FILL_COLOR[variant],
						css({
							position: 'absolute',
							borderRadius: '50%',
							opacity: '0',
							pointerEvents: 'none',
						}),
					)}
				/>
			) : null}
			{variant === 'secondary' ? (
				<span
					data-btn-frame
					aria-hidden="true"
					className={cx(
						frame === 'subtle'
							? css({ borderColor: 'border.subtle' })
							: css({ borderColor: 'border.strong' }),
						css({
							position: 'absolute',
							inset: '0',
							borderRadius: 'inherit',
							borderWidth: '1px',
							borderStyle: 'solid',
							pointerEvents: 'none',
						}),
					)}
				/>
			) : null}
			<span
				data-btn-icon
				aria-hidden="true"
				className={css({
					position: 'relative',
					display: 'inline-flex',
					flexShrink: '0',
					alignItems: 'center',
					justifyContent: 'center',
					width: '14px',
					height: '14px',
					transformOrigin: 'center',
					'& svg': { width: '100%', height: '100%' },
				})}
			>
				{icon}
			</span>
			{text !== null ? (
				<span
					aria-hidden="true"
					className={cx(
						LABEL_CLIP_BAND[size],
						css({
							position: 'relative',
							display: 'inline-flex',
							alignItems: 'center',
							minWidth: '0',
							flexWrap: 'wrap',
							rowGap: '0.25em',
							justifyContent: 'center',
							// Let long text grow the band without clipping the second line.
							// Clip band for the leave-phase drop — sized per
							// button size so the clip line lands near the
							// control's vertical middle. The negative block
							// margin keeps the button's own height unchanged.
							overflow: 'hidden',
						}),
					)}
				>
					{Array.from(text).map((char, index) => (
						<span
							// biome-ignore lint/suspicious/noArrayIndexKey: glyph order is the identity
							key={index}
							data-btn-char
							className={css({ display: 'inline-block' })}
						>
							{char === ' ' ? ' ' : char}
						</span>
					))}
				</span>
			) : (
				<span
					className={css({
						position: 'relative',
						display: 'inline-flex',
						alignItems: 'center',
					})}
				>
					{children}
				</span>
			)}
		</Tag>
	);
}

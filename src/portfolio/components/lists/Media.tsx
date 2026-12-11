import { type ReactEventHandler, type ReactNode, useState } from 'react';
import { css, cx } from '../../../../styled-system/css';
import { Stack } from '../../../editorial/primitives/layout/Flow.tsx';
import { eyebrowMonoXsLoose } from '../../../editorial/primitives/type/shared-styles.ts';
import type { PortfolioMedia as PortfolioMediaData } from '../../data/schema.ts';

/**
 * Render a single portfolio media asset.
 *
 * Contract — `media.url === null` renders a placeholder. The
 * loader returns `null` when the R2 custom domain has not been
 * configured (Decision 5); the placeholder is part of the public
 * surface, not an error state.
 *
 * Image load failures are also rendered through the placeholder
 * branch — when an `<img>` fires its `error` event (network
 * failure, 404 on the custom domain, an unsupported content
 * type, …) we flip React state to `errored` and the next render
 * emits the styled frame instead of the broken-image glyph. The
 * `<figure role="img" aria-label>` keeps the alt text reachable
 * for assistive tech, and the same aspect-ratio frame keeps the
 * page layout from collapsing.
 *
 * Reserved box (Issue #486)
 * -------------------------
 * `portfolio_media.width` / `.height` already travel with every
 * loaded row (`src/portfolio/schema.ts`), but the `<img>` never
 * emitted them. With `width: 100%` + `height: auto` and no
 * intrinsic size, the box is 0px tall until the bytes arrive, so a
 * `loading="lazy"` cover that resolves after the visitor scrolled
 * to it pushes every element below it down — a pure CLS shift on a
 * surface whose whole point is imagery.
 *
 * The fix is confined to this one element:
 *
 *   - `width` / `height` attributes are emitted whenever the row
 *     carries a positive intrinsic size, so the UA derives
 *     `aspect-ratio: auto <w> / <h>` and reserves the box from the
 *     first paint,
 *   - an explicit `aspect-ratio` inline style repeats that ratio so
 *     the reservation also holds on engines that do not derive it
 *     from the attributes, and
 *   - the placeholder branch is painted with the SAME data-derived
 *     ratio, so the `error` swap never changes the box height.
 *
 * The inline style is deliberate and matches existing precedent
 * (`src/routes/design-system/sections/ColorSwatches.tsx`,
 * `SpacingRuler.tsx`): the ratio is data derived from the media row,
 * not a design token, so it does not belong in the Panda layer.
 *
 * `srcset` / `sizes` are intentionally NOT emitted. A truthful
 * `srcset` needs a second, smaller rendition of every asset, and
 * this repository has no variant pipeline: `composeMediaUrl`
 * (`src/portfolio/media.ts`) resolves one object key to exactly one
 * R2 URL, and nothing in front of the bucket resizes it. Emitting
 * `srcset` would mean inventing URL syntax for a transformation the
 * delivery surface does not perform. The measured state and the
 * options are recorded in `docs/verification/perf/README.md`; the
 * variant pipeline is an owner decision (Cloudflare Image Resizing
 * vs. pre-generated R2 variants), not a rendering detail.
 */
export interface PortfolioMediaProps {
	media: PortfolioMediaData;
	loading?: 'eager' | 'lazy';
	className?: string;
	/**
	 * Issue #912 — render this media inside a FIXED frame instead of
	 * the row's intrinsic ratio.
	 *
	 * The `/portfolio` list card needs every thumbnail box to be the
	 * same shape so the covers line up on the grid: the box ratio is
	 * then a layout decision (`16 / 9`, passed by the card) rather
	 * than a property of whatever bitmap happens to be the cover, and
	 * `object-fit: cover` crops the bitmap into it instead of
	 * stretching it.
	 *
	 * The Issue #486 reservation contract is unchanged and gets
	 * stronger: `width` / `height` attributes are still emitted from
	 * the row's intrinsic size, and the inline `aspect-ratio` now
	 * carries the FRAME ratio — which is server-rendered, so the box
	 * is reserved from the first paint even when the row declares no
	 * intrinsic size (a state the default path cannot reserve). The
	 * placeholder branch paints the same frame ratio, so the error
	 * swap still cannot move the layout.
	 */
	frameAspectRatio?: string;
	/**
	 * Issue #1266 round-2 vision review — caption inset for plates
	 * whose frame is itself narrow (the `/portfolio` hero wall's
	 * ~200px exhibits). The default `paddingInline: 6` aligns the
	 * caption with a full-width card's body column, but inside a
	 * ~127–200px plate it eats a third of the text measure and
	 * shreds tokens like `my-web-2026` / `rebuildup.dev` across
	 * lines. `true` drops the inset to `2` so the caption measure
	 * tracks the plate it captions.
	 */
	captionFlush?: boolean;
	/**
	 * Issue #1266 round-2 design review — suppress the in-figure
	 * `<figcaption>` so the CALLER can place the caption where the
	 * composition needs it. Used by the exhibition diptych
	 * (`SelectedWorks` `SeriesMedia`): two half-width frames each
	 * carrying a caption shredded the text into a few characters
	 * per line, so the captions are hoisted to span the pair at
	 * full cell width via {@link PortfolioMediaCaption}.
	 */
	hideCaption?: boolean;
	/**
	 * Issue #1266 vision review — `object-position` for the frame
	 * crop. The default `50% 50%` centres the bitmap; a cover whose
	 * subject sits at the top of the source (a page screenshot whose
	 * title band leads) loses it to the crop. `top` anchors the frame
	 * to the bitmap's top edge. Only meaningful together with
	 * `frameAspectRatio` (it is the crop's anchor, not a layout
	 * decision), so it travels as an inline style next to the
	 * aspect-ratio reservation rather than a Panda class.
	 */
	frameObjectPosition?: string;
	/**
	 * Issue #1266 round-6 review — a magnified render of the SAME
	 * frame: the bitmap is scaled inside an `overflow: hidden` well
	 * carrying the identical frame ratio, so a detail page can show
	 * "the screen region this decision shipped" enlarged without a
	 * second asset or a stretched bitmap. Only meaningful together
	 * with `frameAspectRatio` (the well reserves the same box the
	 * unzoomed frame would, so the Issue #486 CLS contract is
	 * unchanged). Static transform — no motion, nothing for
	 * `prefers-reduced-motion` to suppress.
	 */
	frameZoom?: number;
}

/**
 * Intrinsic size of a media row, or `null` when the row does not
 * declare one.
 *
 * `portfolio_media.width` / `.height` are nullable in the D1 schema,
 * so "unknown" is a real state and must not be coerced into a bogus
 * `0` (a `width="0"` attribute is invalid and browsers treat it as
 * unparseable). A non-positive or non-integer value is rejected the
 * same way, so a corrupt row degrades to the un-reserved rendering
 * that predates Issue #486 rather than to a collapsed box.
 */
function intrinsicSize(media: PortfolioMediaData): { width: number; height: number } | null {
	const { width, height } = media;
	if (width === null || height === null) return null;
	if (!Number.isInteger(width) || !Number.isInteger(height)) return null;
	if (width <= 0 || height <= 0) return null;
	return { width, height };
}

/** CSS `aspect-ratio` value for the media box, or `undefined` when unknown. */
function boxAspectRatio(media: PortfolioMediaData): string | undefined {
	const size = intrinsicSize(media);
	return size ? `${size.width} / ${size.height}` : undefined;
}

export function PortfolioMediaFigure({
	media,
	loading = 'lazy',
	className,
	frameAspectRatio,
	frameObjectPosition,
	frameZoom,
	captionFlush = false,
	hideCaption = false,
}: PortfolioMediaProps) {
	const [errored, setErrored] = useState(false);
	const handleError: ReactEventHandler<HTMLImageElement> = () => {
		setErrored(true);
	};

	const size = intrinsicSize(media);
	// Issue #912: a frame ratio, when given, is the box decision — it
	// wins over the row's intrinsic ratio for BOTH branches below, so
	// the loaded image and the placeholder paint the same box.
	const aspectRatio = frameAspectRatio ?? boxAspectRatio(media);

	if (media.url === null || errored) {
		// An empty alt is a DECORATIVE image (the mapper's contract: no
		// caption → decorative). A `role="img"` figure with an empty
		// `aria-label` is invalid HTML (`html.bad-value`), so a
		// placeholder for a decorative row is a presentational frame —
		// the visible "placeholder" text is its whole content.
		const named = media.alt.trim().length > 0;
		return (
			<figure
				role={named ? 'img' : undefined}
				aria-label={named ? media.alt : undefined}
				className={cx(mediaFrameStyle, className)}
				style={aspectRatio ? { aspectRatio } : undefined}
			>
				<span className={mediaFrameLabel}>placeholder</span>
			</figure>
		);
	}

	// `frameZoom` only has a well to live in when a frame ratio was
	// declared — without one the row's intrinsic box is the contract
	// and a magnified crop would break it.
	const zoomed = frameZoom !== undefined && frameAspectRatio !== undefined && frameZoom > 1;
	return (
		<Stack as="figure" gap="2" className={cx(css({ margin: '0' }), className)}>
			{zoomed ? (
				// The well carries the frame's own box (same inline
				// `aspect-ratio` reservation the unzoomed `<img>` used)
				// and clips the scaled bitmap — the magnifier without
				// a second request.
				<span className={zoomWellStyle} style={aspectRatio ? { aspectRatio } : undefined}>
					<img
						src={media.url}
						alt={media.alt}
						width={size?.width}
						height={size?.height}
						loading={loading}
						decoding="async"
						onError={handleError}
						className={zoomImageStyle}
						style={{
							transform: `scale(${frameZoom})`,
							transformOrigin: '50% 30%',
						}}
					/>
				</span>
			) : (
				<img
					src={media.url}
					alt={media.alt}
					width={size?.width}
					height={size?.height}
					loading={loading}
					decoding="async"
					onError={handleError}
					className={cx(imageStyle, frameAspectRatio ? frameCropStyle : undefined)}
					style={
						aspectRatio || frameObjectPosition
							? {
									...(aspectRatio ? { aspectRatio } : {}),
									...(frameObjectPosition ? { objectPosition: frameObjectPosition } : {}),
								}
							: undefined
					}
				/>
			)}
			{media.caption && !hideCaption ? (
				<figcaption className={captionFlush ? captionFlushStyle : captionStyle}>
					{media.caption}
				</figcaption>
			) : null}
		</Stack>
	);
}

const mediaFrameStyle = css({
	margin: '0',
	display: 'grid',
	placeItems: 'center',
	width: '100%',
	aspectRatio: '16 / 9',
	backgroundColor: 'bg.subtle',
	border: '1px solid {colors.border.subtle}',
	borderRadius: '6px',
});

const mediaFrameLabel = css(eyebrowMonoXsLoose);

const imageStyle = css({
	width: '100%',
	height: 'auto',
	borderRadius: '6px',
	backgroundColor: 'bg.subtle',
	// Issue #1295 (agy review of PR #1299): a bare bitmap dissolves
	// into same-value surfaces — dark UI shots on the dark canvas,
	// light pages on beige. The hairline is the frame that keeps
	// every published cover a distinct artifact in both themes.
	border: '1px solid {colors.border.subtle}',
});

/**
 * Issue #912 — `object-fit: cover` for a fixed-frame render.
 *
 * Applied ONLY when `frameAspectRatio` is set: the default path keeps
 * the row's intrinsic ratio as its box, where the UA default
 * `object-fit: fill` draws the bitmap 1:1 into its own box (no
 * distortion possible). A frame box has a DIFFERENT ratio than the
 * bitmap, so `fill` would stretch it — `cover` crops instead.
 */
const frameCropStyle = css({
	objectFit: 'cover',
});

/**
 * `frameZoom` well — the clipping frame the magnified bitmap lives
 * in. It reserves the SAME `aspect-ratio` the unzoomed `<img>` used
 * (inline style, server-rendered), so the reserved-box contract of
 * Issue #486 holds identically; `overflow: hidden` is what turns
 * the scaled bitmap into a crop instead of a layout overflow.
 */
const zoomWellStyle = css({
	display: 'block',
	width: '100%',
	overflow: 'hidden',
	borderRadius: '6px',
	backgroundColor: 'bg.subtle',
	border: '1px solid {colors.border.subtle}',
});

/**
 * The magnified bitmap inside the well: fills the well's box (the
 * unzoomed path's `height: auto` + intrinsic ratio does not apply —
 * the well owns the ratio now) and is then scaled past it. This is
 * a COMPLETE class, not an override over `imageStyle`: `cx()` does
 * not order conflicting atomic declarations, so `height: '100%'`
 * could lose to `imageStyle`'s `height: 'auto'`. It restates the
 * whole frame contract — `object-fit: cover` included, since the
 * well's ratio differs from the bitmap's — and the hairline border
 * travels with the bitmap, so the zoom reads as the screen itself
 * enlarged, bezel included.
 */
const zoomImageStyle = css({
	display: 'block',
	width: '100%',
	height: '100%',
	objectFit: 'cover',
	borderRadius: '6px',
	backgroundColor: 'bg.subtle',
	border: '1px solid {colors.border.subtle}',
});

const captionStyle = css({
	fontFamily: 'sans',
	fontSize: 'sm',
	color: 'text.muted',
	lineHeight: '1.5',
	// Issue #1277 — the caption sits under a full-bleed bitmap, so
	// without an inset it printed flush against the card's left and
	// right edges while the copy below it is padded. `6` is the same
	// inset the project card's body column uses, so the caption and
	// the copy share one text axis.
	paddingInline: '6',
});

/**
 * `captionFlush` variant — the narrow-plate inset (`paddingInline: 2`,
 * 8px). A COMPLETE class, not an override composed over `captionStyle`:
 * `cx()` does not order conflicting atomic declarations, so the flush
 * caption restates the whole contract with only the inset changed.
 */
const captionFlushStyle = css({
	fontFamily: 'sans',
	fontSize: 'sm',
	color: 'text.muted',
	lineHeight: '1.5',
	paddingInline: '2',
});

/**
 * A media caption rendered OUTSIDE its figure — the hoisted form
 * `PortfolioMediaFigure hideCaption` asks the caller to provide
 * (Issue #1266 round-2 review: the exhibition diptych's captions
 * span the pair at full cell width instead of each half-frame).
 * Same type contract as the in-figure `figcaption`; it is a `<p>`
 * because it no longer sits inside a `<figure>`.
 */
export function PortfolioMediaCaption({
	children,
	flush = false,
}: {
	children: ReactNode;
	flush?: boolean;
}) {
	return <p className={flush ? captionFlushStyle : captionStyle}>{children}</p>;
}

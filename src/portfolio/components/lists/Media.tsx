import { type ReactEventHandler, useState } from 'react';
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
 * loaded row (`src/portfolio/data/schema.ts`), but the `<img>` never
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
 * (`src/routes/design-system/sections/color/Swatches.tsx`,
 * `SpacingRuler.tsx`): the ratio is data derived from the media row,
 * not a design token, so it does not belong in the Panda layer.
 *
 * `srcset` / `sizes` are intentionally NOT emitted. A truthful
 * `srcset` needs a second, smaller rendition of every asset, and
 * this repository has no variant pipeline: `composeMediaUrl`
 * (`src/portfolio/media/assets.ts`) resolves one object key to exactly one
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
	 * Issue #1266 round-15 — suppress the figure's own `<figcaption>`.
	 *
	 * The archive ledger row mounts a thumbnail whose caption must
	 * read at BODY column width, not inside the thumbnail's narrow
	 * column (round-15 g04 defect: the caption wrapped a few
	 * characters per line under the plate). Callers that move the
	 * caption into the text column pass this and print
	 * `media.caption` themselves; every other mount keeps the
	 * default caption behaviour.
	 */
	hideCaption?: boolean;
	/**
	 * Issue #1266 round-15 — the caption to print when the media row
	 * carries none (`media.caption === null`). The detail page's
	 * evidence plates must each say WHAT they show even when the
	 * stored row has no caption, so the surface may supply the
	 * fallback text (the row's `alt`, which already describes the
	 * bitmap). Ignored when `hideCaption` is set or a real caption
	 * exists.
	 */
	captionFallback?: string;
	/**
	 * Issue #1266 round-6 — where inside the bitmap a fixed frame
	 * anchors its crop. `object-fit: cover` crops symmetrically
	 * around `object-position`; the default `top` centres the crop
	 * horizontally, which cut the LEFT edge of every text line in a
	 * screenshot — the detail annotation's headings became
	 * unreadable. `'left top'` keeps the reading edge (line starts)
	 * inside the frame. Applied as an inline style for the same
	 * reason `aspectRatio` is: it is a per-mount layout decision,
	 * not a token.
	 */
	frameObjectPosition?: string;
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

/**
 * Issue #1266 round-16 — `url === null` means the media host is not
 * configured for this runtime: the row exists but no bytes can be
 * delivered. Catalogue surfaces treat such a row as NO media and
 * fall back to typography instead of mounting the placeholder
 * frame at exhibit scale (the round-16 g04 defect: large empty
 * grey figures at the archive's domain entrances and split
 * strips). `PortfolioMediaFigure` itself keeps the placeholder
 * contract for mounts that deliberately render a known row. The
 * predicate itself lives in `../views` (the pure decision seam) so
 * the catalogue views and the figures share one definition; it is
 * re-exported here for the components' import site.
 */
export { isDeliverableMedia } from '../../views.ts';

export function PortfolioMediaFigure({
	media,
	loading = 'lazy',
	className,
	frameAspectRatio,
	frameObjectPosition,
	hideCaption = false,
	captionFallback,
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
	// Round-15: a stored caption wins byte-exact; an empty/absent
	// caption falls back to the caller-supplied text (the row's alt).
	const captionText =
		media.caption !== null && media.caption.trim() !== '' ? media.caption : captionFallback;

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

	return (
		<Stack as="figure" gap="2" className={cx(css({ margin: '0' }), className)}>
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
			{!hideCaption && captionText ? (
				<figcaption className={portfolioMediaCaptionStyle}>{captionText}</figcaption>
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
	// Vision-review fix (Issue #1266 v2): the covers are screen
	// captures whose identity sits at the TOP of the bitmap (title
	// bar, hero heading). The UA default `50% 50%` centred the crop
	// and clipped that heading at the frame's top edge; anchoring to
	// `top` keeps the capture's own header inside every plate.
	objectPosition: 'top',
});

/**
 * The caption VOICE — face, size, ink and wrap rules — shared by the
 * media figure's `figcaption` and by `PortfolioHeroWall`'s own plate
 * captions (Issue #1266 v2 round 3). The box (margin, inline inset)
 * stays with each surface: the figure caption aligns to the card
 * body column (`paddingInline: '6'`, Issue #1277), while a hero-wall
 * plate needs a tighter measure for its glued CJK runs.
 */
export const portfolioMediaCaptionVoice = {
	fontFamily: 'sans',
	fontSize: 'sm',
	// Vision-review fix (Issue #1266 v2 round 2): `text.muted` read as
	// dark-on-dark on the field-notes paper in the dark scheme; the
	// secondary ink step keeps the quiet-caption voice at a
	// readable contrast on both grounds.
	color: 'mono.ink.secondary',
	lineHeight: '1.5',
	// `pretty` keeps a lone glyph (the review caught a stray 「ジ」)
	// from wrapping onto its own line at the plate's narrow measure.
	textWrap: 'pretty',
	// …and `word-break: normal` opts the caption out of the base
	// layer's `auto-phrase` experiment (src/styles.css, Issue #300):
	// at the hero strip's ~170 px measure the phrase breaker isolated
	// the final kana of 「トップページ」 onto its own line. A caption
	// is a label, not prose — ordinary CJK breaking plus `pretty`
	// wraps it as a unit.
	wordBreak: 'normal',
} as const;

export const portfolioMediaCaptionStyle = css({
	...portfolioMediaCaptionVoice,
	// Issue #1277 — the caption sits under a full-bleed bitmap, so
	// without an inset it printed flush against the card's left and
	// right edges while the copy below it is padded. `6` is the same
	// inset the project card's body column uses, so the caption and
	// the copy share one text axis.
	paddingInline: '6',
});

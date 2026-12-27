import { useEffect, useRef, useState } from 'react';
import { css, cx } from '../../../../styled-system/css';
import { Stack } from '../../../editorial/primitives/layout/Flow.tsx';
import { eyebrowMonoXsLoose } from '../../../editorial/primitives/type/shared-styles.ts';
import type { PortfolioMedia as PortfolioMediaData } from '../../data/schema.ts';
import coverSizes from '../../media/cover-sizes.json';

/**
 * Render a single portfolio media asset.
 *
 * Contract — `media.url === null` renders a placeholder. The
 * loader returns `null` when the R2 custom domain has not been
 * configured (Decision 5); the placeholder is part of the public
 * surface, not an error state.
 *
 * A failed request leaves a named, stable placeholder with the caption.
 * A single retry can recover a transient failure, including an error
 * that fired before hydration. A URL change starts a fresh lifetime.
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
	/** Reserve a distant gallery cover until it is within one row of the viewport. */
	deferOffscreen?: boolean;
	className?: string;
	/**
	 * Issue #1556 — the index card renders the caption's content
	 * itself (the card copy IS the minimal label), so the figure's
	 * own caption line is suppressed there. Detail surfaces keep the
	 * default (`true`).
	 */
	withCaption?: boolean;
	/**
	 * Issue #912 — render this media inside a FIXED frame instead of
	 * the row's intrinsic ratio.
	 *
	 * The `/portfolio` list card needs every thumbnail box to be the
	 * same shape so the covers line up on the grid: the box ratio is
	 * then a layout decision (`16 / 9`, passed by the card). Both frames
	 * and intrinsic views preserve the entire work, including the edges
	 * of artwork and application screenshots.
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
}

// The layout index needs only the project and upload identifier. Do
// not bundle camera filenames, timestamps or an alternative URL catalogue.
// Notion keys are content-addressed. The original Aulymo posters use
// stable, distinct names. No key here grants access to storage.
const observed: Readonly<Record<string, readonly number[]>> = coverSizes;

function sizeKey(key: string) {
	const upload = /^portfolio\/([^/]+)\/[^/]+\/media_\d{13}_([a-z0-9]{9}|[a-z0-9]{32})-[^/]+$/.exec(
		key,
	);
	if (upload) return `${upload[1]}/${upload[2]}`;
	// A 96-bit content prefix uniquely identifies the measured objects
	// for layout. Full keys are always used for loading and publication.
	if (/^portfolio\/notion\/[a-f0-9]{64}\.[a-z]+$/.test(key)) {
		return key.slice('portfolio/'.length, 'portfolio/notion/'.length + 24);
	}
	return key.startsWith('portfolio/aulymo-') ? key.slice('portfolio/'.length) : '';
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
	if (width === null || height === null) {
		const key = sizeKey(media.r2Key);
		const pair = Object.hasOwn(observed, key) ? observed[key] : null;
		return pair?.[0] && pair[1] ? { width: pair[0], height: pair[1] } : null;
	}
	if (!Number.isInteger(width) || !Number.isInteger(height)) return null;
	if (width <= 0 || height <= 0) return null;
	return { width, height };
}

export function PortfolioMediaFigure(props: PortfolioMediaProps) {
	const { media } = props;
	// Defer only the distant, caption-free covers with a stable slot.
	// The title, destination and document order are always in the HTML.
	if (
		props.deferOffscreen &&
		props.withCaption === false &&
		media.url &&
		props.loading !== 'eager'
	) {
		const size = intrinsicSize(media);
		const ratio = props.frameAspectRatio ?? (size ? `${size.width} / ${size.height}` : undefined);
		if (ratio) return <NearbyCover key={media.url} {...props} ratio={ratio} />;
	}
	return <MediaRequest key={media.url} {...props} />;
}

function NearbyCover({ ratio, ...props }: PortfolioMediaProps & { ratio: string }) {
	const slot = useRef<HTMLDivElement>(null);
	const [nearby, setNearby] = useState(false);

	useEffect(() => {
		if (nearby) return;
		const node = slot.current;
		if (!node || typeof IntersectionObserver !== 'function') {
			setNearby(true);
			return;
		}
		const reveal = () => setNearby(true);
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) reveal();
			},
			{ rootMargin: '180px 0px' },
		);
		observer.observe(node);
		const link = node.closest('a');
		link?.addEventListener('focus', reveal);
		window.addEventListener('beforeprint', reveal);
		return () => {
			observer.disconnect();
			link?.removeEventListener('focus', reveal);
			window.removeEventListener('beforeprint', reveal);
		};
	}, [nearby]);

	if (nearby) return <MediaRequest {...props} />;
	return (
		<div
			ref={slot}
			style={{ aspectRatio: ratio }}
			className={cx(
				css({ width: '100%', minWidth: '0', backgroundColor: 'bg.subtle' }),
				props.className,
			)}
		>
			<noscript>
				<MediaRequest {...props} />
			</noscript>
		</div>
	);
}

function MediaRequest({
	media,
	loading = 'lazy',
	className,
	frameAspectRatio,
	withCaption = true,
}: PortfolioMediaProps) {
	const [request, setRequest] = useState<'initial' | 'waiting' | 'retry' | 'unavailable'>(
		'initial',
	);
	const imgRef = useRef<HTMLImageElement>(null);

	useEffect(() => {
		if (request === 'waiting') {
			const timer = window.setTimeout(() => setRequest('retry'), 1000);
			return () => window.clearTimeout(timer);
		}
		const img = imgRef.current;
		// SSR images may fail before React attaches an error listener.
		if (img?.complete && img.naturalWidth === 0) {
			setRequest(request === 'initial' ? 'waiting' : 'unavailable');
		}
	}, [request]);

	const size = intrinsicSize(media);
	// Issue #912: a frame ratio, when given, is the box decision — it
	// wins over the row's intrinsic ratio for BOTH branches below, so
	// the loaded image and the placeholder paint the same box.
	const aspectRatio = frameAspectRatio ?? (size ? `${size.width} / ${size.height}` : undefined);
	const caption =
		withCaption && media.caption ? (
			<figcaption className={captionStyle}>{media.caption}</figcaption>
		) : null;

	if (media.url === null || request === 'waiting' || request === 'unavailable') {
		// An empty alt is a DECORATIVE image (the mapper's contract: no
		// caption → decorative). A `role="img"` figure with an empty
		// `aria-label` is invalid HTML (`html.bad-value`), so a
		// placeholder for a decorative row is a presentational frame —
		// the visible "placeholder" text is its whole content.
		const named = media.alt.trim().length > 0;
		const unavailable = '画像を表示できません';
		const Frame = caption ? 'div' : 'figure';
		const placeholder = (
			<Frame
				role={named ? 'img' : undefined}
				aria-label={named ? `${media.alt}（${unavailable}）` : undefined}
				className={cx(mediaFrameStyle, caption ? undefined : className)}
				style={aspectRatio ? { aspectRatio } : undefined}
			>
				<span className={mediaFrameLabel}>{unavailable}</span>
			</Frame>
		);
		if (!caption) return placeholder;
		return (
			<Stack as="figure" gap="2" className={cx(css({ margin: '0' }), className)}>
				{placeholder}
				{caption}
			</Stack>
		);
	}

	return (
		<Stack as="figure" gap="2" className={cx(css({ margin: '0' }), className)}>
			<img
				ref={imgRef}
				src={media.url}
				alt={media.alt}
				width={size?.width}
				height={size?.height}
				loading={loading}
				decoding="async"
				onError={() => setRequest(request === 'initial' ? 'waiting' : 'unavailable')}
				className={imageStyle}
				style={aspectRatio ? { aspectRatio } : undefined}
			/>
			{caption}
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
	objectFit: 'contain',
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

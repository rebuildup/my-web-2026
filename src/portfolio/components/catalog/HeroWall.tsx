import { css, cx } from '../../../../styled-system/css';
import { focusRingMedia } from '../../../editorial/primitives/type/shared-styles.ts';
import type { PortfolioProject } from '../../data/schema.ts';
import { MediaPlaceholder } from '../MediaPlaceholder.tsx';
import { PortfolioMediaFigure } from '../lists/Media.tsx';

/**
 * PortfolioHeroWall — the `/portfolio` first-view protagonist
 * (Issue #1339, Epic #1266 wave 3,
 * `docs/visual/hero-protagonist-vocabulary.md` §3.4).
 *
 * The page's value is "the works themselves", so the hero-rhythm
 * section dedicates its right column to a MEDIA WALL, not to a
 * longer paragraph: the selection's lead work hangs as a cinematic
 * plate and the next works fill a strip beneath it. Every plate is
 * the work's own cover linked to its case study — the first view
 * answers "what does this person ship" before it answers "what is
 * this page".
 *
 * Composition (evidence-split, §3.2):
 *   - lead plate — full cell width at `16 / 9`, the same frame the
 *     exhibition band's feature media uses, so hero and band agree
 *     on what "exhibition scale" means,
 *   - plate grid — up to four `4 / 3` covers in a 2×2 block.
 *     Issue #1266 round-2 vision review: the earlier single row of
 *     three gave each plate ~127px, and the media caption's own
 *     `paddingInline` left ~79px of text column — "my-web-2026" and
 *     "rebuildup.dev" broke mid-word across lines. Two columns
 *     roughly double the caption measure (~166px), so every token
 *     the committed captions carry stays on one line.
 *
 * Data discipline is inherited, not re-decided: the cover is the
 * row's `isCover` media (first media row as fallback), a work with
 * no usable cover keeps its slot as a labelled `MediaPlaceholder`
 * (the same honest-frame posture `SelectedWorks` takes), and a work
 * whose `media.url` is null renders the placeholder branch of
 * `PortfolioMediaFigure`. No cover is ever fabricated.
 *
 * The wall reads the SAME resolved selection the `SelectedWorks`
 * band below it renders (`resolveSelectedWorks` in the list
 * component), so the hero can never exhibit a work the band does
 * not — it is a teaser of the exhibition, not a second selection.
 */
export interface PortfolioHeroWallProps {
	works: readonly PortfolioProject[];
}

/** Plates in the grid under the lead — bounded so the hero stays a hero. */
const STRIP_COUNT = 4;

function coverOf(project: PortfolioProject) {
	return project.media.find((m) => m.isCover) ?? project.media[0] ?? null;
}

/**
 * One plate — the cover (or its honest placeholder) inside the
 * case-study link. The link wraps the figure so the whole artifact
 * is the affordance; the figure's own alt text is the link's
 * accessible name.
 */
function HeroPlate({
	project,
	ratio,
	loading,
	className,
}: {
	project: PortfolioProject;
	ratio: string;
	loading: 'eager' | 'lazy';
	className?: string;
}) {
	const cover = coverOf(project);
	return (
		<a
			href={`/portfolio/${project.slug}`}
			data-testid="portfolio-hero-plate"
			data-slug={project.slug}
			className={cx(
				css({
					display: 'block',
					minWidth: '0',
					color: 'inherit',
					textDecoration: 'none',
					_focusVisible: focusRingMedia,
				}),
				className,
			)}
		>
			{/* The plate's accessible name comes from its CONTENTS, not
			    an `aria-label`: a cover with `alt=""` and no caption
			    (the mapper's decorative contract) leaves the link
			    nameless (`link-name`), while an `aria-label` that omits
			    the figure's visible caption trips
			    `label-content-name-mismatch`. The sr-only title plus
			    whatever the figure renders satisfies both. */}
			<span className={css({ srOnly: true })}>{project.title}</span>
			{cover ? (
				// Issue #1266 vision review — the covers are page
				// screenshots whose title band leads the bitmap; the
				// centred crop cut that band at the frame's top edge.
				// Anchoring the crop to the top keeps the work's own
				// heading inside the plate.
				<PortfolioMediaFigure
					media={cover}
					loading={loading}
					frameAspectRatio={ratio}
					frameObjectPosition="top"
					captionFlush
				/>
			) : (
				<MediaPlaceholder ratio={ratio} />
			)}
		</a>
	);
}

export function PortfolioHeroWall({ works }: PortfolioHeroWallProps) {
	const [lead, ...rest] = works.slice(0, STRIP_COUNT + 1);
	if (!lead) return null;
	const strip = rest.slice(0, STRIP_COUNT);
	return (
		<div className={css({ display: 'flex', flexDirection: 'column', gap: '4', minWidth: '0' })}>
			<HeroPlate project={lead} ratio="16 / 9" loading="eager" />
			{strip.length > 0 ? (
				<div
					className={css({
						display: 'grid',
						gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
						gap: '4',
					})}
				>
					{strip.map((project) => (
						<HeroPlate key={project.slug} project={project} ratio="4 / 3" loading="lazy" />
					))}
				</div>
			) : null}
		</div>
	);
}

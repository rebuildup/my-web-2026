import { css, cx } from '../../../styled-system/css';
import { Cluster } from '../../editorial/primitives/Flow';
import { focusRingMedia } from '../../editorial/primitives/shared-styles';
import type { PortfolioProject } from '../schema';
import { MediaPlaceholder } from './MediaPlaceholder';
import { PortfolioMediaFigure, portfolioMediaCaptionStyle } from './PortfolioMedia';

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
 *   - plate strip — up to three `4 / 3` covers in one wrapping row.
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

/** Plates in the strip under the lead — bounded so the hero stays a hero. */
const STRIP_COUNT = 3;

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
	// Vision-review fix (Issue #1266 v2 round 2): the three plates used
	// to caption themselves only when the media row happened to carry
	// a `caption`, so two plates showed a figure caption and the third
	// showed none. Every plate now falls back to the work's own title,
	// which gives the strip ONE caption structure — and the shared
	// `portfolioMediaCaptionStyle` (`text-wrap: pretty`) keeps a lone
	// glyph from orphaning on the last line at this narrow measure.
	const caption = cover?.caption?.trim() ? cover.caption : project.title;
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
			<span className={css({ srOnly: true })}>{project.title}</span>
			{cover ? (
				<PortfolioMediaFigure
					media={{ ...cover, caption }}
					loading={loading}
					frameAspectRatio={ratio}
				/>
			) : (
				<>
					<MediaPlaceholder ratio={ratio} />
					<p
						className={cx(portfolioMediaCaptionStyle, css({ margin: '0', marginBlockStart: '2' }))}
					>
						{caption}
					</p>
				</>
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
				<Cluster gap="4" className={css({ alignItems: 'stretch' })}>
					{strip.map((project) => (
						<HeroPlate
							key={project.slug}
							project={project}
							ratio="4 / 3"
							loading="lazy"
							// The caption column needs real measure: below
							// `10rem` a Japanese title wraps into one-word
							// lines, so the plate wraps to the next row of
							// the strip instead of crushing its caption.
							className={css({ flex: '1 1 0', minWidth: '10rem' })}
						/>
					))}
				</Cluster>
			) : null}
		</div>
	);
}

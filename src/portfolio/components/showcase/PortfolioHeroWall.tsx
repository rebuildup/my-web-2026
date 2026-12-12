import { css, cx } from '../../../../styled-system/css';
import { Cluster } from '../../../editorial/primitives/layout/Flow.tsx';
import { focusRingMedia } from '../../../editorial/primitives/type/shared-styles.ts';
import type { PortfolioProject } from '../../data/schema.ts';
import { MediaPlaceholder } from '../MediaPlaceholder.tsx';
import {
	PortfolioMediaFigure,
	isDeliverableMedia,
	portfolioMediaCaptionVoice,
} from '../lists/Media.tsx';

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
 * row's `isCover` media (first DELIVERABLE media row as fallback —
 * round-16 review, Issue #1266: a `url: null` row has no bytes, so
 * it cannot win the cover slot and turn the plate into an empty
 * grey frame), a work with no usable cover keeps its slot as a
 * labelled `MediaPlaceholder` (the same honest-frame posture
 * `SelectedWorks` takes). No cover is ever fabricated.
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
	const usable = project.media.filter(isDeliverableMedia);
	return usable.find((m) => m.isCover) ?? usable[0] ?? null;
}

/**
 * Vision-review fix (Issue #1266 v2 round 3): at the strip plate's
 * ~122 px caption measure the browser's per-glyph CJK breaking split
 * 「公開版トップページ」 across a line edge (「公開」/「版トップページ」).
 * A plate caption is a label, not prose, so each maximal run of CJK
 * letters is glued with WORD JOINER (U+2060): the run wraps onto the
 * next line whole or stays put — it can never be cut mid-word. Latin
 * words, digits and CJK punctuation keep their ordinary break
 * opportunities, so the caption still wraps naturally around them.
 */
const CJK_CAPTION_LETTER = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]/u;

function keepCjkCaptionRunTogether(text: string): string {
	let out = '';
	let prevWasCjk = false;
	for (const char of text) {
		const isCjk = CJK_CAPTION_LETTER.test(char);
		if (isCjk && prevWasCjk) out += '\u2060';
		out += char;
		prevWasCjk = isCjk;
	}
	return out;
}

/**
 * The plate caption's own box — the shared `portfolioMediaCaptionVoice`
 * plus the plate rhythm (`margin` reset + the `2` gap the figure
 * Stack used to supply) and a TIGHTER inline inset: at the strip's
 * ~170 px plate the figure caption's `6` (24 px) inset leaves a
 * 122 px measure, and the longest glued CJK run in the current
 * captions — 「公開版トップページ」 — measures 126 px, so
 * `overflow-wrap: break-word` was forced to cut it mid-word. `4`
 * (16 px) restores a 138 px measure: the run fits whole, and every
 * plate in the wall shares the same caption axis.
 */
const heroPlateCaptionStyle = css({
	...portfolioMediaCaptionVoice,
	margin: '0',
	marginBlockStart: '2',
	paddingInline: '4',
});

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
	// caption voice (`text-wrap: pretty`) keeps a lone glyph from
	// orphaning on the last line at this narrow measure.
	const caption = keepCjkCaptionRunTogether(cover?.caption?.trim() ? cover.caption : project.title);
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
					// The plate paints its OWN caption below (same
					// element for cover and placeholder), so the media
					// row's caption is withheld here — the wall's
					// caption is the WJ-glued label, not the raw
					// figcaption text.
					media={{ ...cover, caption: null }}
					loading={loading}
					frameAspectRatio={ratio}
				/>
			) : (
				<MediaPlaceholder ratio={ratio} />
			)}
			<p className={heroPlateCaptionStyle}>{caption}</p>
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

import { css } from '../../../../styled-system/css';
import { PublicLink } from '../../../editorial/menu/PublicLink.tsx';
import { Badge } from '../../../editorial/primitives/controls/Badge.tsx';
import { MEDIA_LINK_CHROME } from '../../../editorial/primitives/controls/compact-surfaces.ts';
import { Panel } from '../../../editorial/primitives/feedback/Panel.tsx';
import { StateMark } from '../../../editorial/primitives/feedback/StateMark.tsx';
import { vStackGap2Shrink } from '../../../editorial/primitives/layout/Flow.tsx';
import { cardTitleClassName } from '../../../editorial/primitives/type/card-title.ts';
import { focusRing, rowGap3 } from '../../../editorial/primitives/type/shared-styles.ts';
import type { PortfolioProject } from '../../data/schema.ts';
import { FACET_LABEL } from '../../data/vocabulary.ts';
import { MediaPlaceholder } from '../MediaPlaceholder.tsx';
import { PortfolioMediaFigure } from '../lists/Media.tsx';

/**
 * The work-title link posture (Issue #1556): the card is thumbnail-led,
 * so the title link must not read as default browser link chrome. It was
 * exported from the exhibition band until Issue #1632 retired that band;
 * this card is its only consumer, so the class lives here.
 */
const workTitleLinkClassName = css({
	color: 'inherit',
	textDecoration: 'none',
	_focusVisible: focusRing,
	_hover: {
		textDecoration: 'underline',
		textUnderlineOffset: '0.18em',
		textDecorationThickness: '2px',
	},
});

/**
 * ProjectCard — list item for `/portfolio`.
 *
 * Issue #1556 (owner review, full redesign): the card is rebuilt to
 * the Home `#works` tone — a THUMBNAIL-LED flat Panel card. The cover
 * dominates; the copy below is stripped to the two facts a scanning
 * visitor needs: the category word and the title. The excess meta the
 * previous plane carried — the summary paragraph, the Role / Period
 * `<dl>` rows and the facet-pill group — is gone from this surface;
 * the detail route stays the single owner of the full record.
 *
 * Reading order (per the editorial coordinate system):
 *   1. cover media (the card's body — a link to the detail route),
 *   2. category word (facet label, mono / muted) + `Pinned` badge,
 *   3. title.
 *
 * The card sits directly on the page canvas: `Panel variant="plain"`
 * adds no plane of its own, so the cover frame (the same hairline +
 * fill the media primitive paints) is what separates the card — the
 * same posture as Home's `[data-work-frame]` slides.
 *
 * Contract comments carried over unchanged:
 *
 * - Issue #794 (owner decision, 2026-11-01): the left category rule is
 *   gone and **no category hue is painted on this surface at all** —
 *   no left rule, no left border (a bordered box is what §1/§4
 *   forbid). The category is carried by the `StateMark` silhouette
 *   plus the upper-case category word.
 *
 * - Issue #411 — the category cue is never colour alone. The card
 *   pairs the category with a `StateMark` whose silhouette is unique
 *   per category (diamond / square / bars / chevron) and with the
 *   upper-case category word, so shape + text carry the category when
 *   hue is removed — WCAG 2.2 SC 1.4.1 (Level A). With the facet pills
 *   stripped in this rebuild, the eyebrow WORD is the text channel the
 *   accessibility tree reads: the `StateMark` keeps its own
 *   `aria-hidden`, but the word itself is no longer hidden.
 *   Facet → category mapping: develop → code, video → tool,
 *   design → design, other → writing.
 *
 * - `data-category` on the card root stays the stable hook for the
 *   regression tests and the monochrome verification fixture (the
 *   category is a published fact of the card, not a private styling
 *   detail).
 */
export interface ProjectCardProps {
	project: PortfolioProject;
}

const FACET_CATEGORY: Readonly<Record<string, 'design' | 'code' | 'writing' | 'tool'>> = {
	develop: 'code',
	video: 'tool',
	design: 'design',
	other: 'writing',
};

/**
 * Issue #912 — the list card renders every cover in one fixed frame.
 *
 * `16 / 9` is the frame `mediaFrameStyle` already uses for the
 * placeholder, so the loaded bitmap, the error placeholder and the
 * no-url placeholder all paint the same box. Before this, the box
 * followed the cover bitmap's natural ratio (measured on the shipped
 * catalogue: 1.0 / 1.415 / 1.778 …), so thumbnail heights — and with
 * them the card heights — varied row by row while the column axes
 * stayed put. The frame is server-rendered as an inline
 * `aspect-ratio`, so the box is reserved from the first paint and the
 * Issue #486 CLS contract holds (the `width` / `height` attributes
 * still travel from the row's intrinsic size).
 */
const COVER_FRAME_RATIO = '16 / 9';

/**
 * The word the empty frame paints. axe `label-content-name-mismatch`
 * (WCAG 2.5.3 Label in Name) requires the thumbnail link's accessible
 * name to contain the visible text inside it, so the coverless label
 * is built as `${title} — ${EMPTY_MEDIA_LABEL}` — the sighted word
 * stays speakable by voice control.
 */
const EMPTY_MEDIA_LABEL = 'no media';

/**
 * The whole thumbnail is the card's primary link, like Home's
 * `#works` slides: the frame is the affordance, so it carries the
 * focus ring and names itself with the project title (the bitmap is
 * decorative). No hover motion is added here — the title link's
 * underline step is the hover response, and this surface stays
 * outside the `data-motion` contract.
 */
const thumbLinkClassName = /*#__PURE__*/ css(MEDIA_LINK_CHROME, {
	_focusVisible: focusRing,
});

/**
 * The eyebrow row — category word beside its `StateMark`, with the
 * `Pinned` badge when the data layer pins the project. Same wrapping
 * flex row the previous card used (`rowGap3`, Issue #1523).
 */
const eyebrowStyle = css({
	display: 'inline-flex',
	alignItems: 'center',
	gap: '1',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.06em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

export function ProjectCard({ project }: ProjectCardProps) {
	const cover = project.media.find((m) => m.isCover) ?? project.media[0] ?? null;
	// A cover row whose object URL was never published (`url === null`,
	// e.g. the R2 custom domain is unset) would make the figure paint
	// its own "placeholder" frame — visible text inside this labelled
	// link, the same axe `label-content-name-mismatch` the empty frame
	// below avoids. A url-less cover takes the card's single honest
	// empty frame instead.
	const thumb = cover?.url ? cover : null;
	const type = project.facets[0] ? FACET_LABEL[project.facets[0]] : 'Project';
	const category = project.facets[0] ? (FACET_CATEGORY[project.facets[0]] ?? null) : null;
	return (
		<Panel
			as="article"
			variant="plain"
			padding="1"
			radius="md"
			// Issue #411: the category is a published fact of the card,
			// not a private styling detail, so it is exposed as a
			// stable hook for the regression tests and for the
			// monochrome verification fixture.
			data-category={category ?? undefined}
			className={css(vStackGap2Shrink)}
		>
			<PublicLink
				href={`/portfolio/${project.slug}`}
				aria-label={thumb ? project.title : `${project.title} — ${EMPTY_MEDIA_LABEL}`}
				className={thumbLinkClassName}
			>
				{thumb ? (
					<PortfolioMediaFigure
						media={thumb}
						loading="lazy"
						frameAspectRatio={COVER_FRAME_RATIO}
						withCaption={false}
					/>
				) : (
					/* Issue #1136 — a project with no published cover still
					   occupies the grid's media slot, painted as the same
					   labelled frame the exhibition views use. Before, the
					   card simply had no media block, and because the grid
					   stretches every row to its tallest card, the copy sat
					   in the top third of an empty plane — the L-C review
					   recorded it as a card-shaped void. The frame keeps
					   the grid's rhythm and states the fact (this project
					   has no published image) instead of leaving a hole. */
					<MediaPlaceholder ratio={COVER_FRAME_RATIO} label={EMPTY_MEDIA_LABEL} />
				)}
			</PublicLink>
			<div className={css(vStackGap2Shrink)}>
				<div className={css(rowGap3)}>
					{/* The category word is VISIBLE TEXT (the SC 1.4.1 text
					    channel now that the pills are gone); only the mark
					    is decorative — `StateMark` renders its own
					    `aria-hidden`. */}
					<span className={eyebrowStyle}>
						{category ? <StateMark kind={category} size="sm" /> : null}
						{type}
					</span>
					{project.pinned ? <Badge tone="accent">Pinned</Badge> : null}
				</div>
				<h3 className={cardTitleClassName}>
					<PublicLink href={`/portfolio/${project.slug}`} className={workTitleLinkClassName}>
						{project.title}
					</PublicLink>
				</h3>
			</div>
		</Panel>
	);
}

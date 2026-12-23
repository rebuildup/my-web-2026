import type { ReactNode } from 'react';
import { css, cx } from '../../../../../styled-system/css';
import type { ContainerVariant } from '../../layout/Container.tsx';
import { Grid, GridItem } from '../../layout/Grid.tsx';
import { ledeSansLg, pageTitleFlush } from '../../type/shared-styles.ts';
import { PageSection } from './PageSection.tsx';

/**
 * PageHero — the entry composition every public page opens with
 * (Issue #1163, ADR-0023 §3; refreshed onto the Home band basis in
 * Issue #1553).
 *
 * Why a primitive
 * ---------------
 * The L-C review (F-12) recorded the same defect on every public
 * page: the entry block sat in the left half of the measure and the
 * right half stayed empty from the masthead to the first section.
 * The home had already answered it with a 12-track asymmetric
 * composition (`src/home/hero.tsx`), but copying that composition
 * onto the other pages would have been a template, not a design:
 * each page's right-hand column has to carry THAT page's own
 * content — the inventory of a catalogue, the source status of a
 * timeline, the group index of a link directory.
 *
 * So the design system owns the STRUCTURE (the two columns, their
 * tracks, the alignment) and every page owns the CONTENT of the
 * right column. The composition is shared; the meaning is not.
 *
 * The band (Issue #1553 — the Home basis)
 * ---------------------------------------
 * Home opens with a FULL-BLEED header band: the band spans the whole
 * grid row, a decorative background layer bleeds to the viewport
 * edges (`insetInline: 0`, vertically masked, low opacity —
 * `src/routes/index.tsx`, `HeroFlow`), and the CONTENT re-applies the
 * 800px reading measure so text alignment stays identical to the
 * sections below (`src/routes/index.tsx:437-439`). Issue #1553 moves
 * PageHero onto the same composition:
 *
 *   - the BAND is the design system's own recessed plate
 *     (`tone="sunken"`, `tone-styles.ts`), spanning edge-to-edge —
 *     the `<section>` element is already full-width; the `Container`
 *     inside caps the content column, never the plate;
 *   - a decorative wash rides on the band's own background. Home's
 *     layer is its photo-column flow, which a shared primitive
 *     cannot own, so the wash is a token gradient instead, fading
 *     out toward the band's lower edge like Home's vertical mask
 *     (`src/routes/index.tsx:344-347`). It is painted as a
 *     `backgroundImage` layer, so it always sits BELOW the content —
 *     the same order Home keeps (background flow first, content
 *     above it) — with no stacking context and no z-index;
 *   - the CONTENT composes on the 800px reading measure: PageHero
 *     resolves `containerVariant` to `default` when the page does
 *     not pass one, mirroring Home's `width:
 *     min({sizes.measure}, …)` content column. Pages that already
 *     pass `containerVariant="default"` (about / now / activity /
 *     dotfiles) render unchanged; index- and utility-shaped pages
 *     move their hero CONTENT from the 1024px canvas onto the
 *     reading measure — the deliberate #1553 change. A page can
 *     still opt back onto the page canvas with
 *     `containerVariant="wide"`.
 *
 * The structure (unchanged contract, ADR-0023 §3)
 * -----------------------------------------------
 *   - the title block takes 7 of 12 tracks: the eyebrow, the h1,
 *     the optional second title line, the lead and any chips stay
 *     on one measure, so the reading column is unchanged from the
 *     pages that had no right column;
 *   - the aside takes 4 tracks starting at track 9 (one track of
 *     deliberate air between the columns), and is aligned to the
 *     BOTTOM of the title block, so the two columns read as one
 *     band rather than two floating boxes;
 *   - below `md` the columns stack (the grid's `base` behaviour), so
 *     a phone gets the title first and the aside under it.
 *
 * The aside is optional. A page with nothing worth putting in the
 * right column keeps the title-led hero — the whitespace is then a
 * deliberate title page, not a hole.
 */
export interface PageHeroProps {
	/**
	 * The `id` of the `<h1>`. The section wires `aria-labelledby` to
	 * it, so the hero is a labelled landmark.
	 */
	readonly labelledBy: string;
	/** The small mono line above the title (the page's path, usually). */
	readonly eyebrow?: ReactNode;
	/** The `<h1>` content. */
	readonly title: ReactNode;
	/** An optional second title line (the English half). */
	readonly titleEn?: ReactNode;
	/** The lead paragraph under the title. */
	readonly description?: ReactNode;
	/** A small label above the aside (the page's own vocabulary). */
	readonly asideLabel?: ReactNode;
	/** The page's own right-column content. */
	readonly aside?: ReactNode;
	/** Extra content under the title block (chips, a status line). */
	readonly children?: ReactNode;
	/**
	 * The semantic content width the hero composes on (Issue #1522),
	 * passed through to the underlying `PageSection`. Since #1553 the
	 * default is the 800px reading measure (`sizes.measure`) — the
	 * Home band's content re-applies the reading measure inside its
	 * full-bleed band (`src/routes/index.tsx:437-439`), and the page
	 * hero follows the same basis. A page may still pass `wide` to
	 * compose the hero on the 1024px page canvas.
	 */
	readonly containerVariant?: ContainerVariant;
}

/**
 * The full-bleed band's decorative wash (Issue #1553). Home's hero
 * band carries an edge-to-edge, vertically masked decorative layer at
 * low opacity (`src/routes/index.tsx:322-347`, `HeroFlow`). A shared
 * primitive owns no media, so the wash is a token gradient: the step
 * just below the sunken plate (`mono-surface-control`) fades to
 * transparent down the band, echoing Home's vertical mask without
 * copying its photo columns. As a `backgroundImage` layer it can
 * never paint above the content.
 */
const bandClassName = css({
	backgroundImage:
		'linear-gradient(to bottom, var(--colors-mono-surface-control), transparent 72%)',
});

const eyebrowClassName = css({
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'sm',
	letterSpacing: '0.04em',
	color: 'text.muted',
});

/**
 * The title is the shared page-title face (`pageTitleFlush`): since
 * Issue #1618 a normal page's `h1` sits at the Home basis — `xl`
 * (24px), 700, no display tracking — instead of the pre-#1618
 * `40px / 64px` display face. The hero band's framing (rhythm /
 * recessed plate) is unchanged; only the type moved.
 */
const titleClassName = css(pageTitleFlush);

const descriptionClassName = css({
	...ledeSansLg,
	marginBlockStart: '4',
	textWrap: 'pretty',
});

const asideLabelClassName = css({
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.08em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

export function PageHero({
	labelledBy,
	eyebrow,
	title,
	titleEn,
	description,
	asideLabel,
	aside,
	children,
	// #1553: the hero content defaults onto the 800px reading measure —
	// the Home band's content re-applies the reading measure inside the
	// full-bleed band (`src/routes/index.tsx:437-439`). Pages that
	// already pass `containerVariant="default"` are unchanged.
	containerVariant = 'default',
}: PageHeroProps) {
	return (
		<PageSection
			rhythm="hero"
			// The recessed plate is what makes the hero read as a BAND
			// rather than floating text on the page canvas: `sunken` is
			// the DS's own full-bleed band surface (`tone-styles.ts`),
			// and the `<section>` element already spans the viewport
			// edge-to-edge — only the Container inside it was capping
			// the content.
			tone="sunken"
			labelledBy={labelledBy}
			containerVariant={containerVariant}
			className={bandClassName}
		>
			<Grid template="12" gap="6">
				<GridItem span={{ base: 12, md: 12, lg: 7 }}>
					{eyebrow ? <p className={eyebrowClassName}>{eyebrow}</p> : null}
					<h1
						id={labelledBy}
						className={cx(titleClassName, css({ marginBlockStart: eyebrow ? '4' : '0' }))}
					>
						{title}
						{titleEn ? (
							// The English half is part of the TITLE, not a
							// paragraph after it: a screen reader must hear
							// the whole name when it reaches the `<h1>`, and a
							// block span keeps the two languages on their own
							// lines (the slash-break Issue #792 fixed for
							// SectionHeading applies here too). `lang="en"`
							// marks the language switch for assistive tech —
							// the document is `lang="ja"` (same precedent as
							// the privacy notice summary).
							<span
								lang="en"
								className={css({
									display: 'block',
									marginBlockStart: '2',
									fontFamily: 'heading',
									// Issue #1618 — the EN half is the sub half of
									// the h1: `lg` (18px) under the `xl` (24px)
									// JA title, the same step the pre-#1618
									// display pair kept (32 under 64), with the
									// Home-standard no tracking.
									fontSize: 'lg',
									fontWeight: '700',
									lineHeight: '1.3',
									color: 'text.default',
								})}
							>
								{titleEn}
							</span>
						) : null}
					</h1>
					{description ? (
						<p className={cx(descriptionClassName, css({ marginBlockStart: titleEn ? '4' : '6' }))}>
							{description}
						</p>
					) : null}
					{children}
				</GridItem>
				{aside ? (
					<GridItem
						span={{ base: 12, md: 12, lg: 4 }}
						start={{ base: 1, lg: 9 }}
						className={css({ alignSelf: 'end' })}
					>
						{asideLabel ? <p className={asideLabelClassName}>{asideLabel}</p> : null}
						{aside}
					</GridItem>
				) : null}
			</Grid>
		</PageSection>
	);
}

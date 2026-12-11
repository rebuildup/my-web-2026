import type { ReactNode } from 'react';
import { css } from '../../../../styled-system/css';
import { HeroCopy } from '../../hero/prose.tsx';
import { Grid, GridItem } from '../layout/Grid.tsx';
import { PageSection } from './PageSection.tsx';

/**
 * PageHero — the `statement` hero variant (Issue #1163, ADR-0023 §3;
 * re-vocabularied by Issue #1338 / ADR-0028).
 *
 * Why a primitive
 * --------------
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
 * Issue #1338 — `PageHero` is now ONE variant of the hero
 * protagonist vocabulary (`src/editorial/hero/vocabulary.ts`), not
 * the only entry syntax. It declares `data-hero="statement"`: valid
 * only for pages whose protagonist IS the copy (contact, links,
 * parked notices). Pages whose first view should be led by media,
 * data, display typography or a tone surface compose the matching
 * variant under `src/editorial/hero/` instead — the copy grammar
 * (`HeroCopy`) is shared, the composition is the page's choice.
 *
 * The structure
 * -------------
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
	 * Extra classes on the hero `PageSection` — e.g. a workshop
	 * material texture. The tone/ink contract is unchanged; the
	 * class only paints the surface.
	 */
	readonly className?: string;
}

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
	className,
}: PageHeroProps) {
	return (
		<PageSection rhythm="hero" hero="statement" labelledBy={labelledBy} className={className}>
			<Grid template="12" gap="6">
				<GridItem span={{ base: 12, md: 12, lg: 7 }}>
					<HeroCopy
						labelledBy={labelledBy}
						eyebrow={eyebrow}
						title={title}
						titleEn={titleEn}
						description={description}
					>
						{children}
					</HeroCopy>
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

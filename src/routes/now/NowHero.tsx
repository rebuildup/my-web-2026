import type { ReactNode } from 'react';
import { css } from '../../../styled-system/css';
import { Container } from '../../editorial/primitives/Container';
import { Grid, GridItem } from '../../editorial/primitives/Grid';
import { PageSection } from '../../editorial/primitives/PageSection';
import {
	eyebrowMonoXs,
	ledeSansLg,
	noteMonoSm,
	pageTitleFlush,
} from '../../editorial/primitives/shared-styles';
import { Corkboard, MeltyFigure, WorkshopInk } from '../../editorial/workshop';
import { workshopTextures } from '../../editorial/workshop/textures';
import { NowFocusGrid } from './NowFocus';
import type { NowFocusItem } from './focus';

/**
 * NowHero — the `/now` entry composition (Issue #1340, epic #1266
 * wave 3, `docs/visual/hero-protagonist-vocabulary.md` §3.4).
 *
 * The page's protagonist is the LIVE ROSTER — what is actually in
 * focus right now — so the first view is data-led with media: a
 * narrow title rail on the left (path, h1, lead, scale sentence)
 * and the focus selection itself on the right, rendered by
 * `NowFocusGrid` as a cover roster rather than the reading rows the
 * wave-2 band used below the fold.
 *
 * This is deliberately NOT `PageHero`: the shared primitive's
 * eyebrow → title → lede → text-aside syntax is the uniform entry
 * this wave removes. The hero keeps the same obligations — a
 * labelled `hero`-rhythm section, the 12-track grid, the page's
 * `<h1>` — while the right column carries the page's ANSWER
 * (the in-focus records with their covers) instead of a caption.
 *
 * Copy stays route-owned: `now.tsx` passes every sentence, so the
 * stale-content registry's path+expression records keep matching
 * (`src/routes/now.tsx` remains the file the sentences live in).
 */
export interface NowHeroProps {
	readonly title: string;
	readonly titleEn: string;
	readonly description: ReactNode;
	/** The scale sentence — rendered under the lead, as the old aside was. */
	readonly summary?: ReactNode;
	readonly focus: readonly NowFocusItem[];
	readonly today: string;
	readonly focusTitle: string;
	readonly focusTitleEn: string;
	readonly focusDescription: ReactNode;
}

/* The rail eyebrow and the roster's "In focus" label reuse the
   shared mono bases (`noteMonoSm`, `eyebrowMonoXs`) plus the margin
   and tracking each slot needs — the same computed styles
   `PageHero` keeps privately, without re-declaring the literals
   (C-7). */
const eyebrowClassName = css({
	...noteMonoSm,
	margin: '0',
	letterSpacing: '0.04em',
});

const titleEnClassName = css({
	display: 'block',
	margin: '0',
	marginBlockStart: '2',
	fontFamily: 'heading',
	fontSize: '2xl',
	fontWeight: '700',
	letterSpacing: '-0.02em',
	lineHeight: '1.2',
	color: 'text.default',
});

const descriptionClassName = css({
	...ledeSansLg,
	margin: '0',
	marginBlockStart: '6',
	textWrap: 'pretty',
});

const focusEyebrowClassName = css({
	...eyebrowMonoXs,
	margin: '0',
	letterSpacing: '0.08em',
});

const focusTitleClassName = css({
	margin: '0',
	marginBlockStart: '3',
	fontFamily: 'heading',
	fontSize: '2xl',
	fontWeight: '700',
	letterSpacing: '-0.02em',
	lineHeight: '1.15',
	color: 'text.default',
});

const focusTitleEnClassName = css({
	display: 'block',
	fontFamily: 'heading',
	fontSize: 'xl',
	fontWeight: '700',
	letterSpacing: '-0.01em',
	lineHeight: '1.2',
	color: 'text.muted',
});

const focusDescriptionClassName = css({
	margin: '0',
	marginBlockStart: '4',
	fontFamily: 'sans',
	fontSize: 'md',
	lineHeight: '1.6',
	color: 'text.muted',
	textWrap: 'pretty',
});

export function NowHero({
	title,
	titleEn,
	description,
	summary,
	focus,
	today,
	focusTitle,
	focusTitleEn,
	focusDescription,
}: NowHeroProps) {
	const hasFocus = focus.length > 0;
	// Issue #1266 (Proposal L) — the bench is the cutting mat: the
	// hero sits on the green work surface everything else on the
	// site is built on.
	return (
		<PageSection
			rhythm="hero"
			hero="statement"
			labelledBy="now-hero-title"
			className={css({
				backgroundColor: 'workshop.mat',
				backgroundImage: workshopTextures.mat,
				backgroundSize: '48px 48px',
			})}
		>
			<WorkshopInk>
				<Container>
					<Grid template="12" gap="6" columnGap={{ base: '4', lg: '6' }}>
						<GridItem span={{ base: 12, lg: hasFocus ? 4 : 8 }} className={css({ minWidth: '0' })}>
							<p className={eyebrowClassName}>/now</p>
							<h1 id="now-hero-title" className={css(pageTitleFlush, { marginBlockStart: '4' })}>
								{title} <span className={titleEnClassName}>{titleEn}</span>
							</h1>
							<p className={descriptionClassName}>{description}</p>
							{summary}
						</GridItem>
						{hasFocus ? (
							<GridItem span={{ base: 12, lg: 8 }} className={css({ minWidth: '0' })}>
								<p className={focusEyebrowClassName}>In focus</p>
								{/* The wave-2 band's `<h2>` moves into the entry:
							    the roster IS the first view now, so its
							    heading keeps its accessible name
							    (`いまの焦点 In focus`) one level under the
							    page `<h1>`. */}
								<h2 id="now-focus-heading" className={focusTitleClassName}>
									{focusTitle} <span className={focusTitleEnClassName}>{focusTitleEn}</span>
								</h2>
								<p className={focusDescriptionClassName}>{focusDescription}</p>
								{/* Issue #1266 — "in focus" is what is pinned
							    up right now: the roster hangs on the cork
							    wall, Melty patrolling the corner. */}
								<Corkboard className={css({ marginBlockStart: '8', position: 'relative' })}>
									<NowFocusGrid items={focus} today={today} />
									<div
										aria-hidden="true"
										className={css({
											position: 'absolute',
											bottom: '10px',
											right: '12px',
											display: { base: 'none', lg: 'block' },
										})}
									>
										<MeltyFigure pose="working" size={64} />
									</div>
								</Corkboard>
							</GridItem>
						) : null}
					</Grid>
				</Container>
			</WorkshopInk>
		</PageSection>
	);
}

import type { ReactNode } from 'react';
import { css } from '../../../styled-system/css';
import { Container } from '../../editorial/primitives/Container';
import { PageSection } from '../../editorial/primitives/PageSection';
import {
	eyebrowMonoXs,
	ledeSansLg,
	noteMonoSm,
	pageTitleFlush,
} from '../../editorial/primitives/shared-styles';
import { CueTag, LeaderCountdown } from '../../editorial/screening';
import { NowProtagonist } from './NowFocus';
import type { NowFocusItem } from './focus';

/**
 * NowHero — the `/now` entry composition (Issue #1340, epic #1266
 * wave 3; single-scene restructure Issue #1266 round-22, g04).
 *
 * The page's protagonist is the ONE project the owner marked 主軸:
 * its cover (or honest plate) at cinema scale across the full hero
 * measure, with its current-work sentence, measured progress facts
 * and detail links gathered as the caption underneath — the
 * strongest single scene on the page (round-25 g04 re-seat). The
 * round-22 review read the previous hero (a three-item
 * roster plus two pulse boards) as several readings competing in
 * one view, with the same cases re-appearing below at different
 * granularity; the hero now carries exactly ONE record in depth and
 * the enumerations below stay the complete record — nothing the
 * hero already said is repeated there.
 *
 * This is deliberately NOT `PageHero`: the shared primitive's
 * eyebrow → title → lede → text-aside syntax is the uniform entry
 * this wave removes. The hero keeps the same obligations — a
 * labelled `hero`-rhythm section, the page's `<h1>` — while the
 * right column carries the page's ANSWER.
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
	/**
	 * The single protagonist — the first 主軸 focus record (or the
	 * first in-focus record when none declares 主軸). `undefined`
	 * when the focus selection is empty; the protagonist row then
	 * does not render at all.
	 */
	readonly protagonist?: NowFocusItem;
	readonly today: string;
	readonly focusTitle: string;
	readonly focusTitleEn: string;
	readonly focusDescription: ReactNode;
}

/* The rail eyebrow and the focus label reuse the shared mono bases
   (`noteMonoSm`, `eyebrowMonoXs`) plus the margin and tracking each
   slot needs — the same computed styles `PageHero` keeps
   privately, without re-declaring the literals (C-7). */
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

const heroGridClassName = css({
	display: 'grid',
	gridTemplateColumns: { base: '1fr', lg: 'repeat(12, minmax(0, 1fr))' },
	columnGap: { base: '0', lg: '10' },
	rowGap: '10',
	alignItems: 'start',
});

const heroRailClassName = css({
	gridColumn: { base: '1 / -1', lg: '1 / 6' },
	maxWidth: '720px',
});

const heroSceneClassName = css({
	gridColumn: { base: '1 / -1', lg: '6 / -1' },
	minWidth: '0',
});

/* Issue #1266 round-25 (g04) — the protagonist leaves the narrow
   scene column and takes the FULL measure as its own grid row:
   the cover is the page's answer, so it is no longer a small
   screenshot inside a 7-track card. The scene head (cue + focus
   heading + description) stays in the right rail beside the page
   title; the protagonist band below spans all 12 tracks. */
const heroProtagonistClassName = css({
	gridColumn: { base: '1 / -1', lg: '1 / -1' },
	minWidth: '0',
});

export function NowHero({
	title,
	titleEn,
	description,
	summary,
	protagonist,
	today,
	focusTitle,
	focusTitleEn,
	focusDescription,
}: NowHeroProps) {
	return (
		<PageSection rhythm="hero" labelledBy="now-hero-title">
			<Container>
				{/* Round-22 (g04) — ONE scene: the title rail on the
				    left answers "where am I" and the focus head on the
				    right names what is on. Round-25 (g04) — the
				    protagonist itself leaves the narrow column for a
				    full-measure row below: the work's screen at cinema
				    scale is the page's strongest image, with its name,
				    sentence, facts and links gathered as the caption
				    underneath. */}
				<div className={heroGridClassName}>
					<div className={heroRailClassName}>
						<p className={eyebrowClassName}>/now</p>
						<h1 id="now-hero-title" className={css(pageTitleFlush, { marginBlockStart: '4' })}>
							{title} <span className={titleEnClassName}>{titleEn}</span>
						</h1>
						<p className={descriptionClassName}>{description}</p>
						{summary}
						{/* Issue #1266 design expansion — the programme's
						    leader mark: the reel "starts" here, before the
						    protagonist. Decorative (`aria-hidden` inside). */}
						<LeaderCountdown seed={22} className={css({ marginBlockStart: '8' })} />
					</div>
					{protagonist ? (
						<div className={heroSceneClassName}>
							{/* The scene's cue marker — the projectionist's
							    "this is what's on" tag above the programme
							    heading (Issue #1266 design expansion). */}
							<CueTag
								index={1}
								label="Now showing"
								timecodeSeed={21}
								className={css({ marginBlockEnd: '4' })}
							/>
							<p className={focusEyebrowClassName}>In focus</p>
							{/* The roster's `<h2>` keeps its accessible name
							    (`いまの焦点 In focus`) one level under the
							    page `<h1>`; the protagonist's own name is
							    the card's `<h3>`. */}
							<h2 id="now-focus-heading" className={focusTitleClassName}>
								{focusTitle} <span className={focusTitleEnClassName}>{focusTitleEn}</span>
							</h2>
							<p className={focusDescriptionClassName}>{focusDescription}</p>
						</div>
					) : null}
					{protagonist ? (
						<div className={heroProtagonistClassName}>
							<NowProtagonist item={protagonist} today={today} />
						</div>
					) : null}
				</div>
			</Container>
		</PageSection>
	);
}

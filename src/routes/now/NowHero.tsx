import type { ReactNode } from 'react';
import { css } from '../../../styled-system/css';
import { MarginNote, StampMark, Tape } from '../../editorial/field-notes';
import { Container } from '../../editorial/primitives/Container';
import { Grid, GridItem } from '../../editorial/primitives/Grid';
import { PageSection } from '../../editorial/primitives/PageSection';
import {
	eyebrowMonoXs,
	ledeSansLg,
	noteMonoSm,
	pageTitleFlush,
} from '../../editorial/primitives/shared-styles';
import { FocusStageIndex, NowFocusGrid } from './NowFocus';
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
 * wave-2 band used below the fold. Round-28 review (Issue #1266,
 * g04 — twentieth round) widens that roster to the FULL measure as
 * the hero's second row: the lead focus record's production screen
 * is the page's 主図版, its 状態 / 最終更新 / 直近の活動 facts
 * beside it, instead of a card small enough to miss in the first
 * view.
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

const rosterClassName = css({ marginBlockStart: '8' });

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
	return (
		<PageSection rhythm="hero" hero="statement" labelledBy="now-hero-title">
			<Container>
				{/* Issue #1266 wave 4 — the hero is the day's pinned
				    observation: tape on the sheet corner, the LIVE
				    stamp beside the chapter eyebrow, a margin note
				    under the scale sentence. */}
				<div className={css({ position: 'relative' })}>
					<Tape position="top-right" rotate={5} width="72px" />
					<Grid template="12" gap="6" columnGap={{ base: '4', lg: '6' }}>
						<GridItem span={{ base: 12, lg: hasFocus ? 4 : 8 }} className={css({ minWidth: '0' })}>
							<p className={eyebrowClassName}>
								FIELD LOG — CH.00 · /now · live observation <StampMark rotate={-3}>Live</StampMark>
							</p>
							<h1 id="now-hero-title" className={css(pageTitleFlush, { marginBlockStart: '4' })}>
								{title} <span className={titleEnClassName}>{titleEn}</span>
							</h1>
							<p className={descriptionClassName}>{description}</p>
							{summary}
							<p className={css({ margin: '0', marginBlockStart: '4' })}>
								<MarginNote flag="reference">
									観察は随時更新 — the roster below is the committed record, dated {today}
								</MarginNote>
							</p>
						</GridItem>
						{hasFocus ? (
							<>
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
									{/* Round-18 review (Issue #1266, g04):
								    「いまの焦点」 and 進行段階 are ONE
								    opening unit — the stage rail sits
								    directly under the heading, before the
								    roster, so the first view answers
								    "what" and "how far" in one sightline. */}
									<FocusStageIndex items={focus} today={today} />
								</GridItem>
								{/* Round-28 review (Issue #1266, g04 —
							    twentieth round): the roster leaves the
							    narrow right rail and takes the FULL
							    measure as the hero's second row, so the
							    lead focus record's production screen is
							    the page's 主図版 — 「いまの焦点」 is
							    answered at plate scale with 状態 /
							    最終更新 / 直近の活動 beside it, instead
							    of a card small enough to miss in the
							    first view. */}
								<GridItem span={12} className={css({ minWidth: '0' })}>
									<div className={rosterClassName}>
										<NowFocusGrid items={focus} today={today} />
									</div>
								</GridItem>
							</>
						) : null}
					</Grid>
				</div>
			</Container>
		</PageSection>
	);
}

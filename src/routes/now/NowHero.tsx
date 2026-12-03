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
import { CueTag, LeaderCountdown, PerforationRails } from '../../editorial/screening';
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
	/**
	 * Issue #1266 round-19 (g04) — the hero's second and third
	 * registers (進行中の案件 progress board + 直近の更新 ledger),
	 * composed by the route so every sentence stays in `now.tsx`.
	 * Rendered inside the same first screen, after the roster, so
	 * the page's three questions share one view at different
	 * scales. `undefined` when neither selection produced a record.
	 */
	readonly pulse?: ReactNode;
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
	pulse,
}: NowHeroProps) {
	const hasFocus = focus.length > 0;
	return (
		<PageSection rhythm="hero" labelledBy="now-hero-title">
			<Container>
				{/* Issue #1266 design-expansion round 2 (g04 review) — the
				    "いまの焦点" roster is the page's protagonist, so it
				    takes the FULL container width as the hero's second
				    act instead of sitting in a narrow right column: the
				    title rail reads first, then the roster opens at
				    viewport scale. The rail keeps its own measure so the
				    lede never stretches. */}
				<div className={css({ maxWidth: '720px' })}>
					<p className={eyebrowClassName}>/now</p>
					<h1 id="now-hero-title" className={css(pageTitleFlush, { marginBlockStart: '4' })}>
						{title} <span className={titleEnClassName}>{titleEn}</span>
					</h1>
					<p className={descriptionClassName}>{description}</p>
					{summary}
					{/* Issue #1266 design expansion — the programme's
					    leader mark: the reel "starts" here, before the
					    roster. Decorative (`aria-hidden` inside). */}
					<LeaderCountdown seed={22} className={css({ marginBlockStart: '8' })} />
				</div>
				{hasFocus ? (
					<div className={css({ marginBlockStart: '12' })}>
						{/* The roster's cue marker — the projectionist's
						    "this is what's on" tag above the programme
						    heading (Issue #1266 design expansion). */}
						<CueTag
							index={1}
							label="Now showing"
							timecodeSeed={21}
							className={css({ marginBlockEnd: '4' })}
						/>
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
						{/* The roster IS a strip of film: sprocket
						    rails above and below the frames (Issue #1266
						    design expansion). */}
						<PerforationRails className={rosterClassName}>
							<NowFocusGrid items={focus} today={today} />
						</PerforationRails>
					</div>
				) : null}
				{/* Round-19 (g04) — the progress board and the recent
				    ledger close the first screen: text registers,
				    deliberately smaller than the cover roster above,
				    so image size and position still carry the
				    priority order the review asked for. */}
				{pulse}
			</Container>
		</PageSection>
	);
}

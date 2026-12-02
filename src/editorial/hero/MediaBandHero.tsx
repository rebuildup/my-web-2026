import type { ReactNode } from 'react';
import { css } from '../../../styled-system/css';
import { Breakout } from '../primitives/Breakout';
import { Grid, GridItem } from '../primitives/Grid';
import { PageSection } from '../primitives/PageSection';
import { HeroCopy, HeroSlotLabel } from './copy';

/**
 * MediaBandHero — the `media-band` hero variant
 * (Issue #1338, ADR-0028, `docs/visual/hero-protagonist-vocabulary.md`).
 *
 * Protagonist: MEDIA, at band scale. The title block keeps the
 * canonical measure while a viewport-wide media band — declared
 * through `Breakout`, never a margin hack — runs underneath it, so
 * the first view pairs an editorial entry with a cinematic plate.
 * Use for the home surface, tools indexes and any page whose
 * protagonist is a strip of work rather than a single frame.
 *
 * Structure:
 *
 *   ```text
 *   Grid template="12"
 *     copy   span 8              — eyebrow → h1 → lede (HeroCopy)
 *   Breakout viewport
 *     band   aspect 4/3 → 21/9  — the protagonist, edge to edge
 *   ```
 *
 * The media slot is REQUIRED and must FILL the band box (pass an
 * `img`/`video`/figure styled `width/height: 100%` +
 * `object-fit: cover`, or an equivalent surface). `mediaLabel`
 * renders as the band's caption line under the plate.
 */
export interface MediaBandHeroProps {
	readonly labelledBy: string;
	readonly eyebrow?: ReactNode;
	readonly title: ReactNode;
	readonly titleEn?: ReactNode;
	readonly description?: ReactNode;
	readonly children?: ReactNode;
	/** The protagonist — required. Must fill the band's aspect box. */
	readonly media: ReactNode;
	/** Optional caption under the band (the media's name/kind). */
	readonly mediaLabel?: ReactNode;
}

export function MediaBandHero({
	labelledBy,
	eyebrow,
	title,
	titleEn,
	description,
	children,
	media,
	mediaLabel,
}: MediaBandHeroProps) {
	return (
		<PageSection rhythm="hero" hero="media-band" labelledBy={labelledBy}>
			<Grid template="12" gap="6">
				<GridItem
					span={{ base: 12, lg: 8 }}
					data-hero-part="copy"
					className={css({ alignSelf: 'end' })}
				>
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
			</Grid>
			<Breakout
				variant="viewport"
				data-hero-part="media-band"
				className={css({ marginBlockStart: '10' })}
			>
				<div
					className={css({
						aspectRatio: { base: '4 / 3', lg: '21 / 9' },
						overflow: 'hidden',
						backgroundColor: 'bg.subtle',
					})}
				>
					{media}
				</div>
			</Breakout>
			{mediaLabel ? (
				<div data-hero-part="media-label" className={css({ marginBlockStart: '2' })}>
					<HeroSlotLabel>{mediaLabel}</HeroSlotLabel>
				</div>
			) : null}
		</PageSection>
	);
}

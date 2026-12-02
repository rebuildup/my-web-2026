import type { ReactNode } from 'react';
import { css } from '../../../styled-system/css';
import { Grid, GridItem } from '../primitives/Grid';
import { PageSection } from '../primitives/PageSection';
import { ledeSansLg } from '../primitives/shared-styles';
import { HeroSlotLabel, HeroTitle } from './copy';

/**
 * PosterHero — the `poster` hero variant
 * (Issue #1338, ADR-0028, `docs/visual/hero-protagonist-vocabulary.md`).
 *
 * Protagonist: TYPOGRAPHY. The display title — JA and EN at the same
 * display tier — IS the page's image; the lede drops to a lower rail
 * and an optional aside sits in the margin. Use for `/about`,
 * `/design-system` and any page whose identity is carried by its
 * name set large, not by media or data.
 *
 * Structure (the deliberate break from `statement`):
 *
 *   ```text
 *   Grid template="12"
 *     title    span 12 — eyebrow + h1(title + titleEn@display)
 *     lede     span 7  — description + children, bottom-aligned rail
 *     aside    span 4 / start 9 — optional margin note
 *   ```
 *
 * `titleEn` renders through `HeroTitle titleEnTier="display"` — the
 * EN half is set at the SAME display size as the JA title, so the
 * bilingual pair reads as one typographic poster. Omit `titleEn`
 * for a single-language poster; the composition is unchanged.
 */
export interface PosterHeroProps {
	readonly labelledBy: string;
	readonly eyebrow?: ReactNode;
	readonly title: ReactNode;
	readonly titleEn?: ReactNode;
	readonly description?: ReactNode;
	readonly children?: ReactNode;
	/** A small label above the aside rail (the page's own vocabulary). */
	readonly asideLabel?: ReactNode;
	/** Optional margin content — a fact, a mark, a one-line note. */
	readonly aside?: ReactNode;
}

export function PosterHero({
	labelledBy,
	eyebrow,
	title,
	titleEn,
	description,
	children,
	asideLabel,
	aside,
}: PosterHeroProps) {
	return (
		<PageSection rhythm="hero" hero="poster" labelledBy={labelledBy}>
			<Grid template="12" gap="6">
				<GridItem span={12} data-hero-part="title">
					<HeroTitle
						labelledBy={labelledBy}
						eyebrow={eyebrow}
						title={title}
						titleEn={titleEn}
						titleEnTier="display"
					/>
				</GridItem>
				<GridItem
					span={{ base: 12, lg: aside ? 7 : 12 }}
					data-hero-part="lede"
					className={css({ alignSelf: 'end' })}
				>
					{description ? (
						<p
							className={css({
								...ledeSansLg,
								marginBlockStart: '10',
								textWrap: 'pretty',
							})}
						>
							{description}
						</p>
					) : null}
					{children}
				</GridItem>
				{aside ? (
					<GridItem
						span={{ base: 12, lg: 4 }}
						start={{ lg: 9 }}
						data-hero-part="aside"
						className={css({ alignSelf: 'end' })}
					>
						{asideLabel ? (
							<div className={css({ marginBlockEnd: '2' })}>
								<HeroSlotLabel>{asideLabel}</HeroSlotLabel>
							</div>
						) : null}
						{aside}
					</GridItem>
				) : null}
			</Grid>
		</PageSection>
	);
}

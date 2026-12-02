import type { ReactNode } from 'react';
import { css } from '../../../styled-system/css';
import { Grid, GridItem } from '../primitives/Grid';
import { PageSection } from '../primitives/PageSection';
import { HeroCopy, HeroSlotLabel } from './copy';

/**
 * EvidenceSplitHero — the `evidence-split` hero variant
 * (Issue #1338, ADR-0028, `docs/visual/hero-protagonist-vocabulary.md`).
 *
 * Protagonist: MEDIA / EVIDENCE. The page's representative work takes
 * the larger share of the 12-track grid (7/12) beside a minimal copy
 * column (5/12) — the first impression is the evidence itself, the
 * way `PortfolioDetail`'s media-led hero already reads. Use for
 * portfolio indexes and media-bearing project entries whose asset IS
 * the argument.
 *
 * Structure (desktop; `base` stacks copy → media):
 *
 *   ```text
 *   Grid template="12"
 *     copy      span 5 / start 1   — eyebrow → h1 → lede (HeroCopy)
 *     media     span 7 / start 6   — one track of air, bottom-aligned
 *   ```
 *
 * The media slot is REQUIRED — a variant that promises evidence and
 * renders none is exactly the defect CL-14 exists to catch. Pass a
 * `MediaFrame` (or an equivalent filling figure); `mediaLabel` names
 * the evidence in the shared mono voice.
 */
export interface EvidenceSplitHeroProps {
	/** The `id` of the `<h1>`; the section wires `aria-labelledby` to it. */
	readonly labelledBy: string;
	readonly eyebrow?: ReactNode;
	readonly title: ReactNode;
	readonly titleEn?: ReactNode;
	readonly description?: ReactNode;
	readonly children?: ReactNode;
	/** A small mono label above the media (the evidence's name/kind). */
	readonly mediaLabel?: ReactNode;
	/** The protagonist — required. A `MediaFrame` or filling figure. */
	readonly media: ReactNode;
}

export function EvidenceSplitHero({
	labelledBy,
	eyebrow,
	title,
	titleEn,
	description,
	children,
	mediaLabel,
	media,
}: EvidenceSplitHeroProps) {
	return (
		<PageSection rhythm="hero" hero="evidence-split" labelledBy={labelledBy}>
			<Grid template="12" gap="6">
				<GridItem span={{ base: 12, lg: 5 }} data-hero-part="copy">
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
				<GridItem
					span={{ base: 12, lg: 7 }}
					start={{ lg: 6 }}
					data-hero-part="media"
					className={css({ alignSelf: 'end', minWidth: '0' })}
				>
					{mediaLabel ? (
						<div data-hero-part="media-label" className={css({ marginBlockEnd: '2' })}>
							<HeroSlotLabel>{mediaLabel}</HeroSlotLabel>
						</div>
					) : null}
					{media}
				</GridItem>
			</Grid>
		</PageSection>
	);
}

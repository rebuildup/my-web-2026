import type { ReactNode } from 'react';
import { css } from '../../../styled-system/css';
import { Grid, GridItem } from '../primitives/Grid';
import { PageSection } from '../primitives/PageSection';
import type { SectionTone } from '../primitives/tone-styles';
import { HeroCopy, HeroSlotLabel } from './copy';

/**
 * FieldToneHero — the `field-tone` hero variant
 * (Issue #1338, ADR-0028, `docs/visual/hero-protagonist-vocabulary.md`).
 *
 * Protagonist: SURFACE. A classification or emphasis tone band IS
 * the page's first impression — the hero declares `tone` on its
 * `PageSection`, so the field colour, the ink rebinding and the
 * Panel×tone pairing contract (layout-system.md §4.2/§4.3) all
 * apply unchanged. Use for facet-bearing indexes, `/commission`-
 * class pages and any entry whose category should be felt before
 * it is read.
 *
 * `tone` is REQUIRED and must be non-`ground` — a field-tone hero
 * on the page ground is a `statement` wearing a costume, and CL-14
 * fails it. `sunken`/`raised`/`inverse` are valid tones too: the
 * variant names the ROLE (a surface-led entry), not only the
 * `field.*` classification steps.
 *
 * Structure:
 *
 *   ```text
 *   PageSection tone={tone}
 *     Grid template="12"
 *       copy         span 6 — eyebrow → h1 → lede (HeroCopy)
 *       protagonist  span 5 / start 8 — optional, bottom-aligned
 *   ```
 *
 * The protagonist slot is OPTIONAL: the tone band alone may carry
 * the first impression. When present it takes the same slot-label
 * voice as the media/data variants (`protagonistLabel`).
 */
export type FieldToneHeroTone = Exclude<SectionTone, 'ground'>;

export interface FieldToneHeroProps {
	readonly labelledBy: string;
	/** The surface the hero declares — required, never `ground`. */
	readonly tone: FieldToneHeroTone;
	readonly eyebrow?: ReactNode;
	readonly title: ReactNode;
	readonly titleEn?: ReactNode;
	readonly description?: ReactNode;
	readonly children?: ReactNode;
	/** A small mono label above the protagonist slot. */
	readonly protagonistLabel?: ReactNode;
	/** Optional supporting content on the tone (media, data, a mark). */
	readonly protagonist?: ReactNode;
}

export function FieldToneHero({
	labelledBy,
	tone,
	eyebrow,
	title,
	titleEn,
	description,
	children,
	protagonistLabel,
	protagonist,
}: FieldToneHeroProps) {
	return (
		<PageSection rhythm="hero" hero="field-tone" tone={tone} labelledBy={labelledBy}>
			<Grid template="12" gap="6">
				<GridItem span={{ base: 12, lg: 6 }} data-hero-part="copy">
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
				{protagonist ? (
					<GridItem
						span={{ base: 12, lg: 5 }}
						start={{ lg: 8 }}
						data-hero-part="protagonist"
						className={css({ alignSelf: 'end', minWidth: '0' })}
					>
						{protagonistLabel ? (
							<div data-hero-part="protagonist-label" className={css({ marginBlockEnd: '2' })}>
								<HeroSlotLabel>{protagonistLabel}</HeroSlotLabel>
							</div>
						) : null}
						{protagonist}
					</GridItem>
				) : null}
			</Grid>
		</PageSection>
	);
}

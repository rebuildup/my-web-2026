import type { ReactNode } from 'react';
import { css } from '../../../styled-system/css';
import { Grid, GridItem } from '../primitives/Grid';
import { PageSection } from '../primitives/PageSection';
import { HeroCopy, HeroSlotLabel } from './copy';

/**
 * DataLedHero — the `data-led` hero variant
 * (Issue #1338, ADR-0028, `docs/visual/hero-protagonist-vocabulary.md`).
 *
 * Protagonist: DATA / INDEX. The page's ledger — a roster, a stack
 * index, an activity highlight rail — IS the first view; the copy
 * collapses to a slim header above it. Use for `/stack`, `/now`,
 * `/activity` and any page whose answer to "what is here" is a
 * bounded list, not a paragraph.
 *
 * Structure (the deliberate break from `statement`):
 *
 *   ```text
 *   Grid template="12", gap 10
 *     header  span 8 / bottom-aligned — eyebrow → h1 → lede (HeroCopy)
 *     data    span 12 — full-width protagonist band under the header
 *   ```
 *
 * `data` is REQUIRED: pass a `RecordList`, a `Grid` of `Panel`s, an
 * `EditorialIndex` or the page's own bounded index — the same
 * C-8 rule applies (a hero index is representative, the full set
 * lives on the index route). `dataLabel` names the ledger in the
 * shared mono voice.
 */
export interface DataLedHeroProps {
	readonly labelledBy: string;
	readonly eyebrow?: ReactNode;
	readonly title: ReactNode;
	readonly titleEn?: ReactNode;
	readonly description?: ReactNode;
	readonly children?: ReactNode;
	/** A small mono label above the data band (the ledger's name). */
	readonly dataLabel?: ReactNode;
	/** The protagonist — required. The page's index/data ledger. */
	readonly data: ReactNode;
}

export function DataLedHero({
	labelledBy,
	eyebrow,
	title,
	titleEn,
	description,
	children,
	dataLabel,
	data,
}: DataLedHeroProps) {
	return (
		<PageSection rhythm="hero" hero="data-led" labelledBy={labelledBy}>
			<Grid template="12" gap="10">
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
				<GridItem span={12} data-hero-part="data" className={css({ minWidth: '0' })}>
					{dataLabel ? (
						<div data-hero-part="data-label" className={css({ marginBlockEnd: '4' })}>
							<HeroSlotLabel>{dataLabel}</HeroSlotLabel>
						</div>
					) : null}
					{data}
				</GridItem>
			</Grid>
		</PageSection>
	);
}

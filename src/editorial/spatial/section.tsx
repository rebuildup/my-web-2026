import type { ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { FieldRibbon, type FieldRibbonProps, StationMark, type StationMarkProps } from './station';

/**
 * SpatialSection — the wrapper every spatial-composition section
 * sits in (Issue #1384).
 *
 * It is a plain full-width `div` (never a landmark — the
 * `PageSection` inside keeps owning `<section>` semantics) that
 * carries three kinds of chrome:
 *
 *   - `data-spatial-section` — the progress anchor `MeltyActor` and
 *     scrub layers measure against,
 *   - `station` — the spine mark (`StationMark`),
 *   - `ribbon` — the field bleed (`FieldRibbon`) that lets the NEXT
 *     section's colour eat THIS section's bottom edge. Pass it on
 *     the section whose top boundary should be crossed — the band
 *     reaches upward out of this wrapper into the previous sibling.
 *
 * Everything inside stays in normal flow; the chrome is absolutely
 * positioned and `aria-hidden`, so the document's reading order and
 * landmark structure are untouched.
 */
export interface SpatialSectionProps {
	station?: Omit<StationMarkProps, 'tone'> & { tone?: StationMarkProps['tone'] };
	ribbon?: FieldRibbonProps;
	className?: string;
	children?: ReactNode;
}

export function SpatialSection({ station, ribbon, className, children }: SpatialSectionProps) {
	return (
		<div className={cx(css({ position: 'relative' }), className)} data-spatial-section="">
			{children}
			{station ? <StationMark {...station} /> : null}
			{ribbon ? <FieldRibbon {...ribbon} /> : null}
		</div>
	);
}

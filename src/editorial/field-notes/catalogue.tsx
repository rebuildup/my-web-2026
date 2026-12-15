import type { ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { FieldPaper } from './parts/paper.tsx';
import { StampMark } from './sheet';

/**
 * Catalogue cards (Issue #1266, proposal K — FIELD NOTES, wave 4).
 *
 * The reference-shelf grammar: an `IndexCard` is one catalogue card
 * of the notebook — a `FieldPaper` slip carrying its own `REF.n`
 * number, an optional host / source stamp and the link it indexes.
 * Used by `/links` (sources cited) and reusable wherever a page
 * lists external references as cards rather than table rows.
 */

export interface IndexCardProps {
	/** Catalogue number, e.g. `REF.03` — printed on the card head. */
	index: string;
	/** Optional stamp on the card head's trailing edge (a hostname, a date). */
	stamp?: string;
	/** Stamp hue; same flag vocabulary as `ObservationEntry`. */
	stampFlag?: 'important' | 'reference' | 'done';
	/** Card body — title, description, the link itself. */
	children?: ReactNode;
	className?: string;
}

export function IndexCard({ index, stamp, stampFlag, children, className }: IndexCardProps) {
	return (
		<FieldPaper
			as="li"
			className={cx(
				css({
					display: 'flex',
					flexDirection: 'column',
					gap: '2',
					padding: { base: '4', md: '5' },
				}),
				className,
			)}
		>
			<div
				className={css({
					display: 'flex',
					alignItems: 'baseline',
					justifyContent: 'space-between',
					gap: '3',
					flexWrap: 'wrap',
				})}
			>
				<span
					className={css({
						fontFamily: 'mono',
						fontSize: 'xs',
						fontWeight: '700',
						letterSpacing: '0.1em',
						color: 'text.default',
					})}
				>
					{index}
				</span>
				{stamp ? <StampMark flag={stampFlag}>{stamp}</StampMark> : null}
			</div>
			{children}
		</FieldPaper>
	);
}

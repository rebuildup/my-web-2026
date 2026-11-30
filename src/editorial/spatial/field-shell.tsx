import type { ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { MeltyActor } from './melty';
import { GrainOverlay } from './poster';
import { useSpatialRevealSections } from './reveal';
import { SpatialSection } from './section';
import { SpatialStage } from './stage';
import { SpatialRail, type StationMarkProps } from './station';
import { SpatialTicker } from './ticker';

/**
 * FieldShell — the shared page chrome of Proposal B (FIELD LEDGER,
 * Issue #1266).
 *
 * Secondary surfaces keep their own content components; the shell
 * supplies the proposal's spine grammar — the scroll bus, the left
 * rail, the grain field and ONE page station (`A.00 — ABOUT` style)
 * that anchors the surface on the spine. Deeper per-page
 * compositions live in the flagship surfaces (home, portfolio,
 * case study); this shell keeps the grammar consistent everywhere
 * else without forking every page's content contract.
 */
export interface FieldShellProps {
	/** Page station on the spine, e.g. `{ code: 'N.00', label: 'NOW' }`. */
	station: Omit<StationMarkProps, 'tone'>;
	children?: ReactNode;
}

/**
 * Field-ledger interior grammar, Issue #1266. Every `PageSection`
 * on a shell page is a ledger entry: it carries an `E-nn` survey
 * code stamped into its top-start corner, the same coding the
 * flagship stations and log cards use, so secondary surfaces read
 * as pages of the same field record.
 */
const ledgerInterior = css({
	counterReset: 'ledgerEntry',
	'& section[data-rhythm]': {
		counterIncrement: 'ledgerEntry',
		position: 'relative',
	},
	'& section[data-rhythm]::before': {
		content: '"E-" counter(ledgerEntry, decimal-leading-zero)',
		position: 'absolute',
		top: '0',
		insetInlineStart: '0',
		padding: '1',
		fontFamily: 'mono',
		fontSize: 'xs',
		fontWeight: '700',
		letterSpacing: '0.18em',
	},
});

export function FieldShell({ station, children }: FieldShellProps) {
	const sectionsRef = useSpatialRevealSections<HTMLDivElement>(70);
	return (
		<SpatialStage>
			<SpatialRail />
			<GrainOverlay />
			<SpatialSection
				station={station}
				className={cx(css({ position: 'relative' }), ledgerInterior)}
			>
				{/* The field record moves: each ledger entry rises in
				    staggered on entry, the survey sprite walks the
				    margin as the transect progresses, and the ledger
				    ticker closes the sheet. All three are scroll-bus
				    driven and reduced-motion safe by construction. */}
				<div ref={sectionsRef}>{children}</div>
				<MeltyActor
					schedule={[
						{ until: 0.3, strip: 'look' },
						{ until: 0.65, strip: 'run-right' },
						{ until: 1, strip: 'wave' },
					]}
					width={88}
					height={96}
					className={css({
						position: 'absolute',
						insetInlineEnd: { base: '0', lg: '6' },
						bottom: '12%',
						opacity: '0.85',
					})}
				/>
				<SpatialTicker
					items={[station.code, station.label.toUpperCase(), 'FIELD LEDGER', 'SURVEY LOG', 'E-nn']}
					label="field record"
				/>
			</SpatialSection>
		</SpatialStage>
	);
}

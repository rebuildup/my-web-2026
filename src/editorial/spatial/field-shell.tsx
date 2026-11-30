import type { ReactNode } from 'react';
import { css } from '../../../styled-system/css';
import { GrainOverlay } from './poster';
import { SpatialSection } from './section';
import { SpatialStage } from './stage';
import { SpatialRail, type StationMarkProps } from './station';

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

export function FieldShell({ station, children }: FieldShellProps) {
	return (
		<SpatialStage>
			<SpatialRail />
			<GrainOverlay />
			<SpatialSection station={station} className={css({ position: 'relative' })}>
				{children}
			</SpatialSection>
		</SpatialStage>
	);
}

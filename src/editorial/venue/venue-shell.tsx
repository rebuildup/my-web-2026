import type { ReactNode } from 'react';
import { css } from '../../../styled-system/css';
import { GrainOverlay } from '../spatial/poster';
import { SpatialStage } from '../spatial/stage';
import { VenuePlan, type VenueRoomRef } from './floor-plan';

/**
 * VenueShell — Proposal C's (THE VENUE) page chrome, Issue #1266.
 *
 * The building's directory: scroll bus + grain + the floor plan.
 * Secondary surfaces declare their rooms once and every page gets
 * the same "you are here" grammar; room sections inside mark
 * themselves with `data-venue-room` (VenueRoom) so the plan's spy
 * can find them.
 */
export function VenueShell({
	rooms,
	planLabel,
	children,
}: {
	rooms: readonly VenueRoomRef[];
	planLabel?: string;
	children?: ReactNode;
}) {
	return (
		<SpatialStage>
			<VenuePlan rooms={rooms} label={planLabel} />
			<GrainOverlay />
			<div className={css({ position: 'relative' })}>{children}</div>
		</SpatialStage>
	);
}

import type { ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { MeltyActor } from '../spatial/melty';
import { GrainOverlay } from '../spatial/poster';
import { useSpatialRevealSections } from '../spatial/reveal';
import { SpatialStage } from '../spatial/stage';
import { SpatialTicker } from '../spatial/ticker';
import { VenuePlan, type VenueRoomRef } from './floor-plan';

/**
 * The building's directory — the floor plan every venue page
 * publishes. Rooms are the site's disciplines as places; the plan
 * is real navigation (each row is a door), and the room that owns
 * the reading band lights up via `data-floor-room` markers.
 */
export const BUILDING_PLAN: readonly VenueRoomRef[] = [
	{ code: 'R.00', label: 'Lobby', href: '/' },
	{ code: 'R.01', label: 'Gallery', href: '/portfolio' },
	{ code: 'R.02', label: 'Workshop', href: '/tools' },
	{ code: 'R.03', label: 'Studio', href: '/now' },
	{ code: 'R.04', label: 'Records', href: '/activity' },
	{ code: 'R.05', label: 'Office', href: '/about' },
	{ code: 'R.06', label: 'Exit', href: '/contact' },
];

/**
 * VenueShell — Proposal C's (THE VENUE) page chrome, Issue #1266.
 *
 * The building's directory: scroll bus + grain + the floor plan.
 * `rooms` defaults to the whole-building plan; a page that is itself
 * a building section (the gallery floor, a case study) passes its
 * own room list instead.
 */
/**
 * Venue interior grammar, Issue #1266. Every `PageSection` on a
 * venue page is a hung piece: it carries a didactic label
 * (`PIECE nn`) in a small framed plate at its top-start corner —
 * the same wall-label convention the gallery floor uses, so
 * secondary surfaces read as rooms of the same building.
 */
const venueInterior = css({
	counterReset: 'venuePiece',
	'& section[data-rhythm]': {
		counterIncrement: 'venuePiece',
		position: 'relative',
	},
	'& section[data-rhythm]::before': {
		content: '"PIECE " counter(venuePiece, decimal-leading-zero)',
		position: 'absolute',
		top: '0',
		insetInlineStart: '0',
		padding: '1',
		fontFamily: 'mono',
		fontSize: 'xs',
		letterSpacing: '0.16em',
		textTransform: 'uppercase',
		borderWidth: '1px',
		borderStyle: 'solid',
		borderColor: 'border.subtle',
		background: 'bg.surface',
	},
});

export function VenueShell({
	rooms = BUILDING_PLAN,
	planLabel = 'Floor plan',
	children,
}: {
	rooms?: readonly VenueRoomRef[];
	planLabel?: string;
	children?: ReactNode;
}) {
	const sectionsRef = useSpatialRevealSections<HTMLDivElement>(70);
	return (
		<SpatialStage>
			<VenuePlan rooms={rooms} label={planLabel} />
			<GrainOverlay />
			<div className={cx(css({ position: 'relative' }), venueInterior)}>
				{/* The building breathes: each hung piece rises into
				    place staggered on entry, a visitor sprite walks the
				    gallery margin with the scroll, and the directory
				    ticker names the rooms this page belongs to.
				    Scroll-bus driven, reduced-motion safe by
				    construction. */}
				<div ref={sectionsRef}>{children}</div>
				<MeltyActor
					schedule={[
						{ until: 0.35, strip: 'look' },
						{ until: 0.7, strip: 'run-right' },
						{ until: 1, strip: 'wave' },
					]}
					width={88}
					height={96}
					className={css({
						position: 'absolute',
						insetInlineEnd: { base: '0', lg: '6' },
						bottom: '10%',
						opacity: '0.85',
					})}
				/>
				<SpatialTicker
					items={rooms.map((room) => `${room.code} ${room.label.toUpperCase()}`)}
					label="now exhibiting"
				/>
			</div>
		</SpatialStage>
	);
}

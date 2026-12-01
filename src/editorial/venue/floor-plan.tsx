import { type ReactNode, useEffect, useState } from 'react';
import { css, cx } from '../../../styled-system/css';
import { focusRing } from '../primitives/shared-styles';

/**
 * VenuePlan — Proposal C's (THE VENUE) navigation chrome, Issue #1266.
 *
 * Where Proposals A/B hang a station spine on the left edge, the
 * venue publishes a FLOOR PLAN: a fixed card listing the building's
 * rooms. The room that owns the reading band lights up — the same
 * `-30% / -55%` band the station marks use, so "where am I" means
 * the same thing across proposals while reading completely
 * differently: a directory, not a spine.
 *
 * Rooms are anchored by `data-floor-room="<code>"` on their section
 * wrappers (`VenueRoom`). Decorative chrome: `aria-hidden`,
 * `pointer-events: none` on the card body — the room links stay
 * reachable through each room's own heading links.
 */

export interface VenueRoomRef {
	/** Room code shown on the plan, e.g. `R.01`. */
	readonly code: string;
	/** Room name, e.g. `GALLERY`. */
	readonly label: string;
	/** Door target — the plan is the building's directory. */
	readonly href?: string;
}

const planStyle = /*#__PURE__*/ css({
	position: 'fixed',
	left: '16px',
	top: '50%',
	transform: 'translateY(-50%)',
	width: '148px',
	padding: '4',
	backgroundColor: 'bg.surface',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	zIndex: '20',
	display: { base: 'none', lg: 'block' },
});

const planTitleStyle = /*#__PURE__*/ css({
	fontFamily: 'mono',
	fontSize: '2xs',
	letterSpacing: '0.26em',
	textTransform: 'uppercase',
	color: 'text.muted',
	paddingInline: '2',
	paddingBlock: '1',
	borderBottomWidth: '1px',
	borderBottomStyle: 'solid',
	borderBottomColor: 'border.subtle',
	marginBlockEnd: '2',
});

const roomRowStyle = /*#__PURE__*/ css({
	display: 'flex',
	alignItems: 'baseline',
	gap: '2',
	paddingBlock: '1',
	paddingInline: '2',
});

const roomCodeStyle = /*#__PURE__*/ css({
	fontFamily: 'mono',
	fontSize: '2xs',
	letterSpacing: '0.12em',
	color: 'text.muted',
	minWidth: '2.5em',
});

const roomLabelStyle = /*#__PURE__*/ css({
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.14em',
	textTransform: 'uppercase',
	color: 'text.muted',
	'[data-active="true"] &': { color: 'text.default', fontWeight: '700' },
});

const roomDotStyle = /*#__PURE__*/ css({
	width: '6px',
	height: '6px',
	borderRadius: 'full',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.strong',
	flexShrink: '0',
	'[data-active="true"] &': {
		backgroundColor: 'accent.field.code',
		borderColor: 'accent.field.code',
	},
});

/**
 * The plan drawing itself: rooms as rectangles off a corridor spine,
 * widths cycling so the sheet reads like an architect's sketch rather
 * than a uniform list. The room under the reading band fills with the
 * code-field accent — the same signal the dot row carries.
 */
const PLAN_ROOM_HEIGHT = 13;
const PLAN_GAP = 3;
const PLAN_CORRIDOR = 7;
const PLAN_WIDTH = 96;
const PLAN_ROOM_WIDTHS = [72, 58, 80, 64, 76, 60, 70, 66] as const;

function VenuePlanDrawing({
	rooms,
	active,
}: { rooms: readonly VenueRoomRef[]; active: string | null }) {
	const height = rooms.length * (PLAN_ROOM_HEIGHT + PLAN_GAP) - PLAN_GAP + 8;
	return (
		<svg
			viewBox={`0 0 ${PLAN_WIDTH} ${height}`}
			className={css({ display: 'block', width: '100%', height: 'auto', marginBlockEnd: '2' })}
			aria-hidden="true"
		>
			{/* corridor spine */}
			<rect
				x="0"
				y="4"
				width={PLAN_CORRIDOR}
				height={height - 8}
				fill="none"
				stroke="var(--colors-border-strong)"
				strokeWidth="1"
			/>
			{rooms.map((room, index) => {
				const y = 4 + index * (PLAN_ROOM_HEIGHT + PLAN_GAP);
				const w = PLAN_ROOM_WIDTHS[index % PLAN_ROOM_WIDTHS.length];
				const isActive = active === room.code;
				return (
					<g key={room.code}>
						<rect
							x={PLAN_CORRIDOR}
							y={y}
							width={w}
							height={PLAN_ROOM_HEIGHT}
							fill={isActive ? 'var(--colors-accent-field-code)' : 'var(--colors-bg-surface)'}
							fillOpacity={isActive ? 0.28 : 1}
							stroke="var(--colors-border-strong)"
							strokeWidth="1"
						/>
						{/* door gap on the corridor side */}
						<line
							x1={PLAN_CORRIDOR}
							y1={y + PLAN_ROOM_HEIGHT / 2}
							x2={PLAN_CORRIDOR + 5}
							y2={y + PLAN_ROOM_HEIGHT / 2}
							stroke="var(--colors-border-strong)"
							strokeWidth="1"
						/>
						<text
							x={PLAN_CORRIDOR + 7}
							y={y + PLAN_ROOM_HEIGHT / 2 + 2.5}
							fontFamily="var(--fonts-mono)"
							fontSize="4.5"
							letterSpacing="0.8"
							fill={isActive ? 'var(--colors-text-default)' : 'var(--colors-text-muted)'}
						>
							{room.code}
						</text>
						<text
							x={PLAN_CORRIDOR + w - 4}
							y={y + PLAN_ROOM_HEIGHT / 2 + 2.5}
							fontFamily="var(--fonts-mono)"
							fontSize="3.5"
							textAnchor="end"
							fill="var(--colors-text-muted)"
						>
							{room.label.slice(0, 10)}
						</text>
					</g>
				);
			})}
		</svg>
	);
}

export function VenuePlan({
	rooms,
	label = 'Floor plan',
}: { rooms: readonly VenueRoomRef[]; label?: string }) {
	const [active, setActive] = useState<string | null>(null);
	const codes = rooms.map((r) => r.code).join('|');

	useEffect(() => {
		if (typeof IntersectionObserver === 'undefined') return;
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (entry.isIntersecting) {
						setActive((entry.target as HTMLElement).dataset.venueRoom ?? null);
						break;
					}
				}
			},
			{ rootMargin: '-30% 0px -55% 0px', threshold: 0 },
		);
		for (const code of codes.split('|')) {
			const el = document.querySelector(`[data-floor-room="${code}"]`);
			if (el) observer.observe(el);
		}
		return () => observer.disconnect();
	}, [codes]);

	return (
		<nav className={planStyle} aria-label={label} data-floor-plan="">
			<div className={planTitleStyle} aria-hidden="true">
				{label}
			</div>
			<VenuePlanDrawing rooms={rooms} active={active} />
			<ul className={css({ listStyle: 'none', margin: '0', padding: '0' })}>
				{rooms.map((room) => {
					const row = (
						<>
							<span className={roomDotStyle} aria-hidden="true" />
							<span className={roomCodeStyle} aria-hidden="true">
								{room.code}
							</span>
							<span className={roomLabelStyle} aria-hidden="true">
								{room.label}
							</span>
						</>
					);
					return (
						<li key={room.code} className={roomRowStyle} data-active={active === room.code}>
							{room.href ? (
								<a
									aria-label={`${room.code} — ${room.label}`}
									href={room.href}
									className={css({
										display: 'flex',
										alignItems: 'baseline',
										gap: '2',
										color: 'inherit',
										textDecoration: 'none',
										_focusVisible: focusRing,
									})}
								>
									{row}
								</a>
							) : (
								row
							)}
						</li>
					);
				})}
			</ul>
		</nav>
	);
}

/**
 * VenueRoom — one room of the building. Wraps a `PageSection`-level
 * block, marks it `data-floor-room` for the plan's scroll spy, and
 * draws the THRESHOLD: a door-plate strip across the room's top edge
 * where the floor and lighting change. The plate carries the room
 * code + name in the museum-label voice.
 */
export interface VenueRoomProps {
	readonly code: string;
	readonly label: string;
	/** Quiet sub-label, e.g. `/ 8 WORKS`. */
	readonly no?: string;
	readonly className?: string;
	readonly children?: ReactNode;
}

const roomWrapStyle = /*#__PURE__*/ css({
	position: 'relative',
});

const thresholdStyle = /*#__PURE__*/ css({
	position: 'absolute',
	top: '0',
	left: '0',
	right: '0',
	height: '10px',
	backgroundColor: 'border.strong',
	opacity: '0.5',
	pointerEvents: 'none',
	zIndex: '8',
});

const doorPlateStyle = /*#__PURE__*/ css({
	position: 'absolute',
	top: '18px',
	left: '50%',
	transform: 'translateX(-50%)',
	display: 'inline-flex',
	alignItems: 'baseline',
	gap: '3',
	paddingBlock: '1',
	paddingInline: '4',
	backgroundColor: 'bg.surface',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	fontFamily: 'mono',
	fontSize: '2xs',
	letterSpacing: '0.2em',
	textTransform: 'uppercase',
	color: 'text.muted',
	pointerEvents: 'none',
	zIndex: '9',
	_focusVisible: focusRing,
});

export function VenueRoom({ code, label, no, className, children }: VenueRoomProps) {
	return (
		<div className={cx(roomWrapStyle, className)} data-floor-room={code}>
			<span className={thresholdStyle} aria-hidden="true" />
			<span className={doorPlateStyle} aria-hidden="true">
				{code} — {label}
				{no ? <span className={css({ color: 'text.muted', opacity: 0.7 })}>{no}</span> : null}
			</span>
			{children}
		</div>
	);
}

/**
 * DidacticLabel — the museum label that accompanies every exhibited
 * work: title, material/tech, role — set in mono beside the piece
 * so an exhibit never reads as "just an image".
 */
export function DidacticLabel({
	title,
	meta,
	index,
}: {
	title: string;
	meta?: string | null | undefined;
	index?: string | undefined;
}) {
	return (
		<div
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '1',
				padding: '3',
				backgroundColor: 'bg.surface',
				borderLeftWidth: '2px',
				borderLeftStyle: 'solid',
				borderLeftColor: 'border.strong',
			})}
		>
			<div
				className={css({
					display: 'flex',
					justifyContent: 'space-between',
					gap: '3',
					fontFamily: 'mono',
					fontSize: '2xs',
					letterSpacing: '0.14em',
					color: 'text.muted',
					textTransform: 'uppercase',
				})}
			>
				<span>{title}</span>
				{index ? <span>{index}</span> : null}
			</div>
			{meta ? (
				<div className={css({ fontFamily: 'mono', fontSize: '2xs', color: 'text.muted' })}>
					{meta}
				</div>
			) : null}
		</div>
	);
}

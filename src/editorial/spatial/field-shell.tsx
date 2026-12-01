import { type ReactNode, useRef } from 'react';
import { css, cx } from '../../../styled-system/css';
import { MeltyActor } from './melty';
import { GrainOverlay } from './poster';
import { useSpatialRevealSections } from './reveal';
import { SpatialSection } from './section';
import { SpatialStage, useSpatialScrub } from './stage';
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

/**
 * The transect gauge — Proposal B's "you are here" instrument.
 * A hairline pinned to the viewport's top edge that fills
 * start→end as the survey progresses; the fill is a scroll-bus
 * scrub on the page wrapper, so it retraces exactly when the
 * reader scrolls back. Reduced motion keeps the resting empty
 * rule — the gauge is an instrument, not a requirement.
 */
export function TransectGauge({ pageRef }: { pageRef: React.RefObject<HTMLDivElement | null> }) {
	const fillRef = useRef<HTMLDivElement | null>(null);
	const readoutRef = useRef<HTMLSpanElement | null>(null);
	useSpatialScrub(pageRef, (progress) => {
		const el = fillRef.current;
		if (el) el.style.transform = `scaleX(${progress.toFixed(4)})`;
		const readout = readoutRef.current;
		if (readout) readout.textContent = `${Math.round(progress * 100)}%`;
	});
	return (
		<div
			aria-hidden="true"
			data-transect-gauge=""
			className={css({
				position: 'fixed',
				top: '0',
				left: '0',
				right: '0',
				height: '14px',
				zIndex: '40',
				pointerEvents: 'none',
			})}
		>
			{/* survey ticks: a hairline every 10% of the transect */}
			<div
				className={css({
					position: 'absolute',
					insetInline: '0',
					top: '0',
					height: '5px',
					backgroundImage:
						'repeating-linear-gradient(to right, var(--colors-border-subtle) 0 1px, transparent 1px 10%)',
					backgroundSize: '100% 5px',
				})}
			/>
			<div
				ref={fillRef}
				className={css({
					position: 'absolute',
					left: '0',
					right: '0',
					top: '6px',
					height: '2px',
					background: 'bg.inverse',
					transformOrigin: '0 50%',
					transform: 'scaleX(0)',
				})}
			/>
			<span
				ref={readoutRef}
				className={css({
					position: 'absolute',
					right: '10px',
					top: '1px',
					lineHeight: '12px',
					fontFamily: 'mono',
					fontSize: '2xs',
					letterSpacing: '0.14em',
					color: 'text.muted',
				})}
			>
				0%
			</span>
		</div>
	);
}

export function FieldShell({ station, children }: FieldShellProps) {
	const sectionsRef = useSpatialRevealSections<HTMLDivElement>(70);
	const pageRef = useRef<HTMLDivElement | null>(null);
	return (
		<SpatialStage>
			<SpatialRail />
			<GrainOverlay />
			<TransectGauge pageRef={pageRef} />
			<SpatialSection
				station={station}
				className={cx(css({ position: 'relative' }), ledgerInterior)}
			>
				{/* The field record moves: each ledger entry rises in
				    staggered on entry, the survey sprite walks the
				    margin as the transect progresses, and the ledger
				    ticker closes the sheet. All three are scroll-bus
				    driven and reduced-motion safe by construction. */}
				<div ref={pageRef} className={css({ position: 'relative' })}>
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
						items={[
							station.code,
							station.label.toUpperCase(),
							'FIELD LEDGER',
							'SURVEY LOG',
							'E-nn',
						]}
						label="field record"
					/>
				</div>
			</SpatialSection>
		</SpatialStage>
	);
}

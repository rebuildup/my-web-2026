import { useEffect, useRef, useState } from 'react';
import { css } from '../../../styled-system/css';
import { usePrefersReducedMotion } from '../reduced-motion';
import { FIELD_NOTE_ASSETS } from './assets';
import { FigStamp, Tape } from './marks';
import { FieldPaper } from './paper';

/**
 * MeltyResearcher — Melty, the platform's companion, stationed in the
 * notebook as the field researcher (Issue #1266, proposal K).
 *
 * The character is decoration (`aria-hidden`, `alt=""`), exactly like
 * the floating `PetCompanion` — this is the INLINE form for places a
 * page wants the researcher inside the composition (the hero's
 * specimen sheet, the tools "observation equipment" shelf) rather
 * than as a page-level overlay.
 *
 * Pose contract:
 *   - `pose` names the stationed activity: `observe` (head down over
 *     the notes), `record` (gaze on the specimen), `discover` (head
 *     up at the find). The shipped sprites are single-frame
 *     `look-*` stills, so each pose is one committed webp.
 *   - `gaze` lets scroll direction nudge the gaze while the figure
 *     is on screen — the same "the character watches what you do"
 *     rule the overlay follows, at notebook scale. Under
 *     `prefers-reduced-motion` the pose never changes.
 */
export type ResearcherPose = 'observe' | 'record' | 'discover';

const POSE_IMAGE: Record<ResearcherPose, string> = {
	observe: '/pets/melty/look-down.webp',
	record: '/pets/melty/look-right.webp',
	discover: '/pets/melty/look-up.webp',
};

/** Gaze cycle for `gaze` mode — the four committed look stills. */
const GAZE_IMAGES = [
	'/pets/melty/look-left.webp',
	'/pets/melty/look-right.webp',
	'/pets/melty/look-up.webp',
	'/pets/melty/look-down.webp',
] as const;

export interface MeltyResearcherProps {
	/** Stationed activity. Default `observe`. */
	pose?: ResearcherPose;
	/** Let scroll direction steer the gaze while visible. */
	gaze?: boolean;
	/** Plate label, e.g. `FIELD KIT`. */
	fig?: string;
	/** Caption under the kit card. */
	caption?: string;
	className?: string;
}

export function MeltyResearcher({
	pose = 'observe',
	gaze = false,
	fig = 'FIELD KIT',
	caption,
	className,
}: MeltyResearcherProps) {
	const reducedMotion = usePrefersReducedMotion();
	const ref = useRef<HTMLDivElement | null>(null);
	const [gazeIndex, setGazeIndex] = useState<number | null>(null);
	const [visible, setVisible] = useState(false);

	// Visibility gate — the gaze only answers scroll while the kit is
	// actually on screen.
	useEffect(() => {
		const el = ref.current;
		if (!el || typeof IntersectionObserver !== 'function') {
			setVisible(true);
			return;
		}
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) setVisible(entry.isIntersecting);
			},
			{ threshold: 0.2 },
		);
		observer.observe(el);
		return () => observer.disconnect();
	}, []);

	// Scroll-direction gaze. A frame callback keeps a fast scroll from
	// flooding renders; the answer is a still image swap, so there is
	// no animation to suppress — only the preference gate on the
	// behaviour itself.
	useEffect(() => {
		if (!gaze || reducedMotion || !visible) return;
		let last = window.scrollY;
		let frame: number | null = null;
		const onScroll = () => {
			if (frame !== null) return;
			frame = requestAnimationFrame(() => {
				frame = null;
				const current = window.scrollY;
				const delta = current - last;
				last = current;
				if (Math.abs(delta) < 24) return;
				setGazeIndex((index) => {
					const next = (index ?? 1) + (delta > 0 ? 1 : -1);
					return ((next % GAZE_IMAGES.length) + GAZE_IMAGES.length) % GAZE_IMAGES.length;
				});
			});
		};
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => {
			window.removeEventListener('scroll', onScroll);
			if (frame !== null) cancelAnimationFrame(frame);
		};
	}, [gaze, reducedMotion, visible]);

	const src = gazeIndex !== null ? GAZE_IMAGES[gazeIndex] : POSE_IMAGE[pose];

	return (
		<figure
			aria-hidden="true"
			className={css({
				margin: '0',
				minWidth: '0',
				display: 'flex',
				flexDirection: 'column',
				gap: '3',
			})}
		>
			<FieldPaper
				ref={ref}
				className={css({
					display: 'flex',
					alignItems: 'flex-end',
					gap: '3',
					padding: '4',
					transform: 'rotate(0.8deg)',
				})}
			>
				<Tape position="top-left" rotate={-8} width="56px" />
				<div
					className={css({
						position: 'relative',
						flexShrink: '0',
						width: '96px',
						height: '104px',
					})}
				>
					<img
						src={src}
						alt=""
						width={96}
						height={104}
						decoding="async"
						className={css({
							display: 'block',
							width: '100%',
							height: '100%',
							objectFit: 'contain',
							objectPosition: 'bottom',
						})}
					/>
					{/* The research kit — magnifier + memo, drawn, not
					    photographed: the SVG is the notebook's own
					    annotation grammar. */}
					<svg
						aria-hidden="true"
						viewBox="0 0 48 48"
						className={css({
							position: 'absolute',
							top: '-6px',
							right: '-10px',
							width: '40px',
							height: '40px',
							color: 'text.muted',
						})}
					>
						<g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
							<circle cx="20" cy="20" r="10" />
							<path d="M28 28 L40 40" />
						</g>
					</svg>
				</div>
				<div
					className={css({
						display: 'flex',
						flexDirection: 'column',
						gap: '2',
						minWidth: '0',
						flex: '1',
					})}
				>
					{/* Memo lines — ruled paper the researcher writes on. */}
					<div
						aria-hidden="true"
						className={css({ display: 'flex', flexDirection: 'column', gap: '3' })}
					>
						<div className={memoLineClassName} />
						<div className={memoLineClassName} />
						<div className={memoLineShortClassName} />
					</div>
					<FigStamp fig={fig} />
				</div>
			</FieldPaper>
			{caption ? (
				<span
					className={css({
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.06em',
						color: 'text.muted',
					})}
				>
					{caption}
				</span>
			) : null}
		</figure>
	);
}

const memoLineClassName = css({
	height: '1px',
	backgroundColor: 'note.grid',
});

const memoLineShortClassName = css({
	height: '1px',
	width: '60%',
	backgroundColor: 'note.grid',
});

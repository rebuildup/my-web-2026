import { type ReactNode, createContext, useContext, useEffect, useRef } from 'react';
import { css } from '../../../styled-system/css';
import { petSafeAreaStyle } from '../../editorial/pet';
import { useControlHoverMotion } from '../../editorial/primitives/actions/control-hover';
import { PageSection } from '../../editorial/primitives/layout/PageSection';
import { resolveReducedMotion } from '../../editorial/reduced-motion';

const cyan = 'var(--colors-accent-field-code)';
const pink = 'var(--colors-accent-field-design)';
const yellow = 'var(--colors-accent-field-writing)';
const ink = 'var(--colors-mono-ink-on-colour)';
const paper = 'var(--colors-mono-ink-on-colour-inverse)';
const scenes = {
	works: { title: 'Works', stroke: pink },
	profile: { title: 'Profile', stroke: yellow },
	activity: { title: 'Activity', stroke: cyan },
	guestbook: { title: 'Guestbook', stroke: pink },
} as const;

type SceneName = keyof typeof scenes;

export const SceneMotion = createContext(false);

function useBackdropMotion() {
	const ref = useRef<HTMLDivElement>(null);
	const enabled = useContext(SceneMotion);
	useEffect(() => {
		const root = ref.current;
		if (
			!enabled ||
			!root ||
			resolveReducedMotion() ||
			!window.IntersectionObserver ||
			!root.animate
		)
			return;
		const loops: Animation[] = [];
		const layers = root.querySelectorAll<HTMLElement>('[data-depth]');
		const loop = (target: Element, frames: Keyframe[], duration: number, delay = 0) => {
			const animation = target.animate(frames, {
				duration,
				delay,
				iterations: Number.POSITIVE_INFINITY,
			});
			animation.pause();
			loops.push(animation);
		};
		for (const dial of root.querySelectorAll('[data-dial]')) {
			loop(dial, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], 32000);
		}
		for (const star of root.querySelectorAll('[data-step]')) {
			loop(
				star,
				[{ transform: 'rotate(0deg)', easing: 'steps(12,end)' }, { transform: 'rotate(360deg)' }],
				3600,
			);
		}
		for (const image of root.querySelectorAll('[data-pan]')) {
			loop(
				image,
				[
					{ transform: 'scale(1.03)', easing: 'ease-in-out' },
					{ transform: 'scale(1.13) translateX(-2%)', easing: 'ease-in-out' },
					{ transform: 'scale(1.03)' },
				],
				15000,
			);
		}
		root.querySelectorAll('[data-drift]').forEach((piece, i) => {
			loop(
				piece,
				[
					{ transform: 'translate(0,0) rotate(0deg)', easing: 'ease-in-out' },
					{
						transform: `translate(${i % 2 ? -9 : 12}px, -16px) rotate(${i % 2 ? -14 : 9}deg)`,
						easing: 'ease-in-out',
					},
					{ transform: 'translate(0,0) rotate(0deg)' },
				],
				5200 + (i % 5) * 830,
				-i * 1300,
			);
		});

		let frame = 0;
		const update = () => {
			frame = 0;
			const { top, height } = root.getBoundingClientRect();
			const progress = (innerHeight - height - 2 * top) / (innerHeight + height);
			for (const layer of layers) {
				const distance = progress * Number(layer.dataset.depth);
				layer.style.transform = layer.hasAttribute('data-landscape')
					? `translate3d(${distance * 0.6}vw,${distance * -0.25}vh,0)`
					: `translateY(${distance}px)`;
			}
		};
		const schedule = () => {
			if (!frame) frame = requestAnimationFrame(update);
		};
		const stop = () => {
			window.removeEventListener('scroll', schedule);
			window.removeEventListener('resize', schedule);
			cancelAnimationFrame(frame);
			frame = 0;
		};
		const observer = new IntersectionObserver(([entry]) => {
			if (entry.isIntersecting) {
				schedule();
				window.addEventListener('scroll', schedule, { passive: true });
				window.addEventListener('resize', schedule);
				for (const loop of loops) loop.play();
			} else {
				stop();
				for (const loop of loops) loop.pause();
			}
		});
		observer.observe(root);
		return () => {
			observer.disconnect();
			stop();
			for (const loop of loops) loop.cancel();
			for (const layer of layers) layer.style.removeProperty('transform');
		};
	}, [enabled]);
	return ref;
}

const micro = css({
	fontFamily: 'mono',
	fontSize: 'clamp(9px, .8vw, 12px)',
	fontWeight: '600',
	letterSpacing: '.12em',
	lineHeight: '1.3',
	whiteSpace: 'nowrap',
});
const artwork = 'url(/github-profile/works/seishun.webp)';

export function MotionStage() {
	const ref = useBackdropMotion();
	return (
		<div
			ref={ref}
			className={css({ position: 'absolute', inset: '0', pointerEvents: 'none', zIndex: '-1' })}
		>
			<div
				aria-hidden="true"
				className={css({
					position: 'fixed',
					inset: '0',
					pointerEvents: 'none',
					zIndex: '-1',
					overflow: 'hidden',
				})}
			>
				<div
					data-depth="54"
					data-landscape=""
					className={css({
						position: 'absolute',
						inset: '-30%',
						opacity: 0.13,
						filter: 'grayscale(1)',
					})}
				>
					<div
						data-pan=""
						style={{ backgroundImage: artwork }}
						className={css({
							width: '100%',
							height: '100%',
							backgroundSize: 'cover',
							backgroundPosition: 'center',
						})}
					/>
				</div>
				<div
					className={css({
						position: 'absolute',
						inset: '0',
						opacity: 0.12,
						backgroundImage:
							'linear-gradient(to right, var(--colors-mono-ink-on-colour-inverse) 1px, transparent 1px)',
						backgroundSize: '25% 100%',
						backgroundPosition: 'center',
					})}
				/>
			</div>
		</div>
	);
}

function Orbit({ color }: { color: string }) {
	return (
		<svg
			data-dial=""
			aria-hidden="true"
			viewBox="0 0 300 300"
			fill="none"
			stroke={color}
			className={css({ width: '100%', height: '100%', display: 'block' })}
		>
			<circle cx="150" cy="150" r="145" strokeDasharray="3 6" strokeWidth=".65" />
			<circle cx="150" cy="150" r="136" strokeDasharray="102 752" strokeWidth="2" />
			<circle cx="150" cy="5" r="4" fill={color} />
			<path d="M5 142v16m-5-8h13M144 295h12m-6-6v11" />
		</svg>
	);
}

function Asterisk({ color }: { color: string }) {
	return (
		<svg
			data-step=""
			aria-hidden="true"
			viewBox="0 0 100 100"
			stroke={color}
			strokeWidth="13"
			className={css({ width: '100%', display: 'block' })}
		>
			<path d="M50 0v100M0 50h100M15 15l70 70M85 15L15 85" />
		</svg>
	);
}

export function TitleSequence() {
	const ref = useBackdropMotion();
	return (
		<div
			ref={ref}
			aria-hidden="true"
			className={css({
				position: 'relative',
				color: 'mono.ink.onColourInverse',
				width: 'min(90%, 1220px)',
				marginInline: 'auto',
				marginBlock: { base: '16', md: '24' },
				aspectRatio: { base: '1.08', md: '2.12' },
				perspective: '1100px',
			})}
		>
			<div
				className={css({
					position: 'absolute',
					inset: '6% 3%',
					border: '1px solid',
					borderColor: 'currentColor',
					opacity: 0.55,
				})}
			/>
			<div
				data-depth="46"
				className={css({
					position: 'absolute',
					width: '56%',
					left: '-14%',
					top: '-15%',
					opacity: 0.6,
				})}
			>
				<Orbit color={paper} />
			</div>
			<div
				className={css({
					position: 'absolute',
					inset: { base: '19% 1% 17% 2%', md: '3% 12% 5% 19%' },
					transform: 'rotateY(-6deg)',
					transformStyle: 'preserve-3d',
				})}
			>
				<div
					style={{ backgroundColor: pink }}
					className={css({
						position: 'absolute',
						inset: '-1% -3% 4% 8%',
						transform: 'translateZ(-24px)',
						maskImage: 'url(/paper-grain.webp), linear-gradient(black,black)',
						maskSize: '200% 15%,100% 86%',
						maskPosition: 'left top,left bottom',
						maskRepeat: 'no-repeat',
					})}
				/>
				<div
					className={css({
						position: 'absolute',
						inset: '0',
						overflow: 'hidden',
						border: '1px solid',
						borderColor: 'currentColor',
					})}
				>
					<div
						data-pan=""
						style={{ backgroundImage: artwork }}
						className={css({
							height: '100%',
							backgroundSize: 'cover',
							backgroundPosition: 'center',
						})}
					/>
				</div>
			</div>
			<div data-depth="-30" className={css({ position: 'absolute', left: '0', top: '-2%' })}>
				<div
					className={css({
						fontFamily: 'heading',
						fontWeight: '700',
						letterSpacing: '-.045em',
						fontSize: 'clamp(56px, 13vw, 180px)',
						lineHeight: '1',
						WebkitTextStroke: '.018em currentColor',
					})}
				>
					samuido
				</div>
				<span
					className={micro}
					style={{
						backgroundColor: pink,
						color: ink,
						padding: '3px 9px',
						display: 'inline-block',
					}}
				>
					[JP]　/　MOTION DESIGN
				</span>
			</div>
			<div className={css({ position: 'absolute', right: '0', top: '2%', width: '11%' })}>
				<Asterisk color={yellow} />
			</div>
			<div
				data-depth="-34"
				className={css({ position: 'absolute', right: { base: '1%', md: '6%' }, bottom: '1%' })}
			>
				<div
					className={css({
						fontWeight: '700',
						fontSize: 'clamp(56px, 11vw, 160px)',
						letterSpacing: '-.08em',
						lineHeight: '1',
					})}
				>
					映<span style={{ WebkitTextStroke: `.014em ${paper}`, color: ink }}>像</span>
					<span
						className={micro}
						style={{
							display: 'block',
							letterSpacing: '.21em',
							textAlign: 'right',
							marginTop: 8,
							color: cyan,
						}}
					>
						DESIGN + CODE　*
					</span>
				</div>
			</div>
			<div
				className={micro}
				style={{ position: 'absolute', right: '1%', top: '36%', writingMode: 'vertical-rl' }}
			>
				SAMUIDO　*　[ JAPAN ]
			</div>
		</div>
	);
}

function SceneTitle({ name }: { name: SceneName }) {
	const { title, stroke } = scenes[name];
	const line = useRef<SVGPathElement>(null);
	const impact = useRef<HTMLSpanElement>(null);
	const enabled = useContext(SceneMotion);
	const hover = useControlHoverMotion(!enabled, { displayType: true });
	const replay = useRef<(() => void) | null>(null);
	useEffect(() => {
		const path = line.current;
		if (!path || !enabled || resolveReducedMotion() || !path.animate) return;
		let drawing: Animation | undefined;
		let cut: Animation | undefined;
		const draw = (delay: number) => {
			drawing?.cancel();
			cut?.cancel();
			cut = impact.current?.animate(
				[
					{ clipPath: 'inset(0 100% 0 0)', easing: 'steps(2,end)' },
					{ clipPath: 'inset(0 0 0 0)', easing: 'steps(2,end)' },
					{ clipPath: 'inset(0 0 0 100%)' },
				],
				{ duration: 185 },
			);
			path.style.removeProperty('stroke-dashoffset');
			drawing = path.animate(
				[1, 0.68, 0.57, 0].map((strokeDashoffset, i) => ({
					strokeDashoffset,
					offset: [0, 0.31, 0.54, 1][i],
					easing: 'cubic-bezier(.35,.05,.38,1)',
				})),
				{ duration: 1120, delay, fill: 'backwards' },
			);
		};
		let observer: IntersectionObserver | undefined;
		if (window.IntersectionObserver) {
			path.style.strokeDashoffset = '1';
			observer = new IntersectionObserver(
				([entry], self) => {
					if (!entry.isIntersecting) return;
					self.disconnect();
					if (!drawing) draw(170);
				},
				{ rootMargin: '0px 0px -12% 0px' },
			);
			observer.observe(path);
		}
		replay.current = () => {
			observer?.disconnect();
			draw(0);
		};
		return () => {
			replay.current = null;
			observer?.disconnect();
			drawing?.cancel();
			cut?.cancel();
			path.style.removeProperty('stroke-dashoffset');
		};
	}, [enabled]);
	return (
		<div
			className={css({
				position: 'relative',
				display: 'flex',
				alignItems: 'center',
				gap: '3',
				color: 'mono.ink.onColourInverse',
				zIndex: '1',
			})}
		>
			<h2
				id={name}
				className={css({
					position: 'relative',
					margin: '0',
					fontFamily: 'heading',
					fontWeight: '900',
					fontSize: name === 'guestbook' ? 'clamp(36px, 12vw, 128px)' : 'clamp(44px, 15vw, 150px)',
					letterSpacing: '-0.065em',
					WebkitTextStroke: '.018em currentColor',
					lineHeight: '1.15',
					textTransform: 'uppercase',
				})}
			>
				{enabled ? (
					<button
						type="button"
						ref={hover.rootRef}
						aria-label={title}
						title="下線を描き直す"
						onPointerEnter={hover.onPointerEnter}
						onPointerLeave={hover.onPointerLeave}
						onClick={() => replay.current?.()}
						className={css({
							display: 'flex',
							overflow: 'hidden',
							cursor: 'pointer',
							font: 'inherit',
							letterSpacing: 'inherit',
							textTransform: 'inherit',
							color: 'inherit',
							background: 'transparent',
							border: 'none',
							padding: '0',
							margin: '0',
							_focusVisible: {
								outline: '2px solid',
								outlineColor: 'border.focus',
								outlineOffset: '4px',
							},
						})}
					>
						{Array.from(title, (char, index) => (
							<span key={`${index}-${char}`} aria-hidden="true" data-btn-char="">
								{char}
							</span>
						))}
					</button>
				) : (
					title
				)}
				<svg
					aria-hidden="true"
					viewBox="0 0 300 34"
					className={css({
						position: 'absolute',
						width: '95%',
						left: '5%',
						bottom: '-0.2em',
						height: '0.36em',
						pointerEvents: 'none',
						overflow: 'visible',
					})}
				>
					<path
						ref={line}
						pathLength="1"
						strokeDasharray="1"
						fill="none"
						stroke={stroke}
						strokeWidth="3.5"
						strokeLinecap="round"
						strokeLinejoin="round"
						d="M2 24Q81 4 123 10L85 23C153 8 246 0 298 13"
					/>
				</svg>
			</h2>
			<span aria-hidden="true" className={css({ width: 'clamp(22px, 5vw, 70px)' })}>
				<Asterisk color={stroke} />
			</span>
			<span
				ref={impact}
				aria-hidden="true"
				style={{ backgroundColor: stroke, color: ink }}
				className={css({
					position: 'absolute',
					inset: '12% 0 0',
					clipPath: 'inset(0 100% 0 0)',
					pointerEvents: 'none',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-around',
					fontFamily: 'mono',
					fontWeight: '700',
					fontSize: 'clamp(20px,4vw,60px)',
				})}
			>
				{title.toUpperCase()}
			</span>
		</div>
	);
}

export function Scene({ name, children }: { name: SceneName; children: ReactNode }) {
	const ref = useBackdropMotion();
	const { stroke } = scenes[name];
	const reverse = name === 'profile' || name === 'guestbook';
	return (
		<PageSection
			name={name}
			labelledBy={name}
			className={css({ position: 'relative', '&[data-tone]': { backgroundColor: 'transparent' } })}
		>
			<div ref={ref} className={petSafeAreaStyle}>
				<div
					aria-hidden="true"
					data-depth="80"
					style={{ [reverse ? 'right' : 'left']: '-8%' }}
					className={css({
						position: 'absolute',
						top: '4%',
						width: 'clamp(170px, 45vw, 780px)',
						opacity: 0.47,
						pointerEvents: 'none',
						zIndex: '-1',
					})}
				>
					<Orbit color={stroke} />
				</div>
				<div
					className={css({
						maxWidth: '800px',
						marginInline: 'auto',
						display: 'flex',
						flexDirection: 'column',
						gap: { base: '5', md: '10' },
						position: 'relative',
						'& picture, & picture img': { display: 'block', width: '100%' },
					})}
				>
					<SceneTitle name={name} />
					<div
						aria-hidden="true"
						style={{ borderColor: stroke }}
						className={css({
							position: 'absolute',
							inset: { base: '34px -8px -16px', lg: '72px -5% -40px' },
							border: '1px solid',
							pointerEvents: 'none',
							zIndex: '-1',
						})}
					>
						<span
							data-drift=""
							style={{
								position: 'absolute',
								left: '-1em',
								bottom: '10%',
								fontSize: '32px',
								color: stroke,
							}}
						>
							+
						</span>
					</div>
					{children}
				</div>
			</div>
		</PageSection>
	);
}

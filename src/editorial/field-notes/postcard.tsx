import type { ReactNode } from 'react';
import { css } from '../../../styled-system/css';
import { Tape } from './parts/marks.tsx';
import { FieldPaper } from './parts/paper.tsx';
import { Reveal } from './parts/reveal.tsx';

/**
 * Postcard — the letter / 葉書 surface (Issue #1266, proposal K).
 *
 * Used where the notebook grammar needs a personal, addressed beat —
 * the contact call to action is the shipped case. The stamp box and
 * the ruled message area are pure decoration (`aria-hidden`); the
 * heading and body are real content.
 */
export interface PostcardProps {
	/** Mono eyebrow, e.g. `POST CARD — OUTBOUND`. */
	eyebrow?: string;
	/** Card heading. */
	title?: string;
	/** Optional heading id for aria wiring. */
	headingId?: string;
	/** Stamp text in the corner box (e.g. a date or `AIR MAIL`). */
	stamp?: string;
	children?: ReactNode;
	className?: string;
}

export function Postcard({ eyebrow, title, headingId, stamp, children, className }: PostcardProps) {
	return (
		<Reveal>
			<FieldPaper className={className}>
				<Tape position="top-right" rotate={6} width="72px" />
				<div
					className={css({
						position: 'relative',
						display: 'flex',
						flexDirection: 'column',
						gap: '4',
						padding: { base: '6', md: '8' },
					})}
				>
					<div
						className={css({
							display: 'flex',
							alignItems: 'flex-start',
							justifyContent: 'space-between',
							gap: '4',
						})}
					>
						<div className={css({ display: 'flex', flexDirection: 'column', gap: '2' })}>
							{eyebrow ? (
								<p
									className={css({
										margin: '0',
										fontFamily: 'mono',
										fontSize: 'xs',
										letterSpacing: '0.1em',
										textTransform: 'uppercase',
										color: 'text.muted',
									})}
								>
									{eyebrow}
								</p>
							) : null}
							{title ? (
								<h2
									id={headingId}
									className={css({
										margin: '0',
										fontFamily: 'heading',
										fontSize: '2xl',
										fontWeight: '700',
										lineHeight: '1.15',
										letterSpacing: '-0.025em',
										color: 'text.default',
										textWrap: 'balance',
									})}
								>
									{title}
								</h2>
							) : null}
						</div>
						{stamp ? (
							<div
								aria-hidden="true"
								className={css({
									flexShrink: '0',
									width: '64px',
									height: '76px',
									borderWidth: '1px',
									borderStyle: 'dashed',
									borderColor: 'border.strong',
									borderRadius: '2px',
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
									padding: '2',
									transform: 'rotate(3deg)',
								})}
							>
								<span
									className={css({
										fontFamily: 'mono',
										fontSize: 'xs',
										letterSpacing: '0.08em',
										color: 'text.muted',
										textAlign: 'center',
										writingMode: 'vertical-rl',
									})}
								>
									{stamp}
								</span>
							</div>
						) : null}
					</div>
					<div
						className={css({
							fontFamily: 'sans',
							fontSize: 'md',
							lineHeight: '1.7',
							color: 'text.default',
							textWrap: 'pretty',
							'& p': { margin: '0' },
						})}
					>
						{children}
					</div>
				</div>
			</FieldPaper>
		</Reveal>
	);
}

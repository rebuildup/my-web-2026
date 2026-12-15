import type { ReactNode } from 'react';
import { css } from '../../../../styled-system/css';
import { focusRing } from '../../primitives/type/shared-styles.ts';
import { Tape } from './marks.tsx';
import { FieldPaper } from './paper.tsx';
import { Reveal } from './reveal.tsx';

/**
 * ObservationEntry — one dated entry of the field log
 * (Issue #1266, proposal K).
 *
 * The notebook's three-beat card: 採取 (the collect stamp: index +
 * date + place) → 観察 (what was observed) → 考察 (what it means).
 * The card is a `FieldPaper` sheet with a tape strip and a half-
 * degree of hand-placed tilt; `Reveal` settles it into the page as
 * the reader reaches it.
 *
 * `flag` paints one of the three observation colours — but the flag
 * always ships its WORD (重要 / 参照 / 完了) next to the hue, so the
 * colour is reinforcement and never the only carrier (WCAG 1.4.1).
 */
export type ObservationFlag = 'important' | 'reference' | 'done';

const FLAG_LABEL: Record<ObservationFlag, string> = {
	important: '重要',
	reference: '参照',
	done: '完了',
};

export interface ObservationEntryProps {
	/** Collect index, e.g. `OBS-001` — the entry's catalogue number. */
	index: string;
	/** Collection date, mono stamp (ISO `YYYY-MM-DD` or display text). */
	date: string;
	/** Where / under which category it was collected. */
	place?: string;
	/** Entry title — rendered as the card's heading. */
	title: string;
	/** Heading level; `h3` suits lists nested under a section h2. */
	headingLevel?: 'h2' | 'h3' | 'h4';
	/** Observation flag — hue + word together. */
	flag?: ObservationFlag;
	/** 観察 beat — what was observed. */
	observe?: ReactNode;
	/** 考察 beat — what it means. */
	consider?: ReactNode;
	/** Extra content after the beats (links, lists, figures). */
	children?: ReactNode;
	/** Optional call to action, e.g. 「標本シートを見る」. */
	href?: string;
	ctaLabel?: string;
	/** Hand-placed tilt in degrees (default −0.6). */
	rotate?: number;
	/** Stagger delay for the reveal, ms. */
	revealDelay?: number;
	className?: string;
}

export function ObservationEntry({
	index,
	date,
	place,
	title,
	headingLevel = 'h3',
	flag,
	observe,
	consider,
	children,
	href,
	ctaLabel,
	rotate = -0.6,
	revealDelay = 0,
	className,
}: ObservationEntryProps) {
	const Heading = headingLevel;
	const flagColor =
		flag === 'important'
			? ('note.flag.important' as const)
			: flag === 'reference'
				? ('note.flag.reference' as const)
				: flag === 'done'
					? ('note.flag.done' as const)
					: null;
	return (
		<Reveal delay={revealDelay} className={className}>
			<FieldPaper
				as="article"
				className={css({
					padding: { base: '6', md: '8' },
					transform: `rotate(${rotate}deg)`,
				})}
			>
				<Tape position="top-left" rotate={-7} width="64px" />
				{/* 採取 stamp — index / date / place in mono. */}
				<p
					className={css({
						margin: '0',
						marginBlockEnd: '4',
						display: 'flex',
						flexWrap: 'wrap',
						alignItems: 'baseline',
						gap: '2',
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.08em',
						textTransform: 'uppercase',
						color: 'text.muted',
					})}
				>
					<span className={css({ color: 'text.default', fontWeight: '600' })}>{index}</span>
					<span aria-hidden="true">·</span>
					{/* Vision-review fix (Issue #1266 v2): a bare
					    `YYYY-MM-DD` did not say WHAT was dated; the
					    collection stamp now names the date's role. */}
					<span className={css({ display: 'inline-flex', alignItems: 'baseline', gap: '1' })}>
						<span className={css({ color: 'text.default' })}>観察日</span>
						<time dateTime={/^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined}>{date}</time>
					</span>
					{place ? (
						<>
							<span aria-hidden="true">·</span>
							<span>{place}</span>
						</>
					) : null}
					{flag && flagColor ? (
						<span
							className={css({
								marginInlineStart: 'auto',
								fontFamily: 'mono',
								fontSize: 'xs',
								letterSpacing: '0.08em',
								color: flagColor,
								borderWidth: '1px',
								borderStyle: 'solid',
								borderColor: flagColor,
								borderRadius: '2px',
								paddingInline: '2',
								paddingBlock: '1',
								whiteSpace: 'nowrap',
							})}
						>
							{FLAG_LABEL[flag]}
						</span>
					) : null}
				</p>
				<Heading
					className={css({
						margin: '0',
						marginBlockEnd: '4',
						fontFamily: 'heading',
						fontSize: 'xl',
						fontWeight: '700',
						lineHeight: '1.35',
						color: 'text.default',
						textWrap: 'balance',
					})}
				>
					{title}
				</Heading>
				<EntryBeat label="観察" labelEn="Observation" body={observe} />
				<EntryBeat label="考察" labelEn="Note" body={consider} />
				{children}
				{href && ctaLabel ? (
					<p className={css({ margin: '0', marginBlockStart: '4' })}>
						<a
							href={href}
							className={css({
								fontFamily: 'mono',
								fontSize: 'sm',
								color: 'text.default',
								textDecoration: 'underline',
								textUnderlineOffset: '0.18em',
								textDecorationThickness: '1px',
								_focusVisible: focusRing,
							})}
						>
							{ctaLabel} →
						</a>
					</p>
				) : null}
			</FieldPaper>
		</Reveal>
	);
}

/**
 * One beat of the entry — a labelled block with the beat's name in
 * mono caps and its body below. Renders nothing when `body` is empty
 * so a caller can supply only the beats it has.
 */
function EntryBeat({
	label,
	labelEn,
	body,
}: {
	label: string;
	labelEn: string;
	body?: ReactNode;
}) {
	if (body === undefined || body === null || body === false || body === '') return null;
	return (
		<div
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '1',
				marginBlockStart: '4',
			})}
		>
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
				{label}
				<span className={css({ marginInlineStart: '2', opacity: '0.7' })}>{labelEn}</span>
			</p>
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
				{body}
			</div>
		</div>
	);
}

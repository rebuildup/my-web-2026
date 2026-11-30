import { css } from '../../../styled-system/css';
import { Badge } from '../../editorial/primitives/Badge';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/Flow';
import { TextLink } from '../../editorial/primitives/TextLink';
import {
	bodySansMd,
	noteMonoSm,
	noteSansMd,
	noteSansSm,
} from '../../editorial/primitives/shared-styles';
import { DidacticLabel } from '../../editorial/venue/floor-plan';
import type { CareerEntry, CareerEntryKind } from '../career';

/**
 * CareerTimeline — the standalone history-timeline component
 * (Issue #389; rebuilt for Issue #1266 round 3, Proposal C).
 *
 * Proposal C (the-venue): the chronicle is the building's HISTORY
 * CORRIDOR — each entry a vitrine piece hung on the wall: the date
 * lettered at display scale, the title under it, and a didactic
 * label carrying kind, verification state and room number. Entries
 * hang in sequence down the corridor like works in a survey wing.
 *
 * Presentation only: it renders whatever `entries` it is given and
 * owns no data. The fail-closed gate is `selectPublishableCareerEntries`
 * in `src/about/career.ts`.
 *
 * Empty state: when no entry is publishable the component renders an
 * honest empty message instead of fabricating a row.
 */

export interface CareerTimelineProps {
	readonly entries: readonly CareerEntry[];
}

const KIND_LABELS: Readonly<Record<CareerEntryKind, string>> = {
	event: '出来事',
	state: '現在の状態',
	planned: '予定',
};

const KIND_TONES: Readonly<Record<CareerEntryKind, 'accent' | 'neutral'>> = {
	event: 'neutral',
	state: 'accent',
	planned: 'neutral',
};

const VERIFICATION_STATUS_LABELS: Readonly<Record<string, string>> = {
	verified: '確認済み',
	'legacy-only': '旧サイトのみ・未確認',
	unverified: '未確認',
};

const rail = css({
	position: 'relative',
	paddingInlineStart: { base: '0', sm: '8' },
});

const railLine = css({
	position: 'absolute',
	insetInlineStart: { sm: '4' },
	top: '0',
	bottom: '0',
	width: '1px',
	background: 'border.subtle',
});

const piece = css({
	position: 'relative',
	display: 'grid',
	gridTemplateColumns: { base: '1fr', sm: '10rem 1fr' },
	gap: { base: '4', sm: '8' },
	paddingBlock: '8',
	borderBlockStartWidth: '1px',
	borderBlockStartColor: 'border.subtle',
	borderBlockStartStyle: 'solid',
});

const hanger = css({
	position: 'absolute',
	insetInlineStart: { sm: '-4' },
	top: '8',
	width: '6px',
	height: '6px',
	borderRadius: 'full',
	background: 'bg.accent',
});

const dateStyle = css({
	display: 'block',
	fontFamily: 'heading',
	fontSize: { base: '2xl', sm: '4xl' },
	fontWeight: '700',
	lineHeight: '1.05',
	letterSpacing: '-0.02em',
	color: 'text.default',
	fontVariantNumeric: 'tabular-nums',
});

const roomStyle = css({
	...noteMonoSm,
	display: 'block',
	marginBlockStart: '3',
	color: 'text.muted',
	letterSpacing: '0.14em',
});

const titleStyle = css({
	margin: '0',
	fontFamily: 'heading',
	fontSize: 'lg',
	fontWeight: '700',
	lineHeight: '1.3',
	color: 'text.default',
});

const summaryStyle = css({
	...noteSansMd,
	margin: '3 0 0',
	maxWidth: '65ch',
});

const emptyStyle = css({
	paddingBlock: '8',
	color: 'text.muted',
});

export function CareerTimeline({ entries }: CareerTimelineProps) {
	if (entries.length === 0) {
		return (
			<Stack as="output" gap="2" className={emptyStyle}>
				<p className={css(bodySansMd)}>公開が承認された経歴項目はまだありません。</p>
				<p className={css(noteSansSm)}>
					旧サイトの記録は確認待ちの項目として保持しています。確認が済み次第、ここに表示されます。
				</p>
			</Stack>
		);
	}
	return (
		<div className={rail}>
			<span className={railLine} aria-hidden="true" />
			<Stack as="ol" gap="0" className={listResetClassName}>
				{entries.map((entry, index) => {
					const roomNo = `H.${String(index + 1).padStart(2, '0')}`;
					const verified = entry.verification.status === 'verified';
					const statusLabel = verified
						? KIND_LABELS[entry.kind]
						: `${KIND_LABELS[entry.kind]} · ${VERIFICATION_STATUS_LABELS[entry.verification.status] ?? entry.verification.status}`;
					return (
						<li key={entry.id} className={piece}>
							<span className={hanger} aria-hidden="true" />
							<div>
								<span className={dateStyle}>{entry.dateLabel}</span>
								<span className={roomStyle}>{roomNo} / HISTORY CORRIDOR</span>
							</div>
							<div>
								<h3 className={titleStyle}>{entry.title}</h3>
								{entry.summary ? <p className={summaryStyle}>{entry.summary}</p> : null}
								<DidacticLabel
									title={entry.title}
									meta={statusLabel}
									index={`${roomNo} — ${entry.dateLabel}`}
								/>
								<Cluster gap="3" className={css({ marginBlockStart: '3' })}>
									<Badge tone={KIND_TONES[entry.kind]}>{KIND_LABELS[entry.kind]}</Badge>
									{!verified ? (
										<Badge tone="neutral">
											{VERIFICATION_STATUS_LABELS[entry.verification.status] ??
												entry.verification.status}
										</Badge>
									) : null}
								</Cluster>
								{entry.sources.length > 0 ? (
									<Cluster as="p" gap="4" className={css({ margin: '4 0 0' })}>
										{entry.sources.map((source) => (
											<TextLink
												key={source.url}
												href={source.url}
												rel={source.url.startsWith('http') ? 'noreferrer' : undefined}
											>
												{source.label ?? '出典'}
											</TextLink>
										))}
									</Cluster>
								) : null}
								{/* `verification.note` is an internal review record
							    (it names repo modules), so it is deliberately NOT
							    rendered — only the status badge above is public. */}
							</div>
						</li>
					);
				})}
			</Stack>
		</div>
	);
}

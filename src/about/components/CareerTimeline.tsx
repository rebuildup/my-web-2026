import { css, cx } from '../../../styled-system/css';
import { Badge } from '../../editorial/primitives/Badge';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/Flow';
import { TextLink } from '../../editorial/primitives/TextLink';
import {
	bodySansMd,
	noteMonoSm,
	noteSansMd,
	noteSansSm,
} from '../../editorial/primitives/shared-styles';
import type { CareerEntry, CareerEntryKind } from '../career';

/**
 * CareerTimeline — the standalone history-timeline component
 * (Issue #389; rebuilt for Issue #1266 round 3, Proposal B).
 *
 * Proposal B (field-ledger): the chronicle is a SURVEY LOG — each
 * entry a measured station with a mono date column, a squared
 * status flag, and the summary set as the field note. The list
 * closes on a heavy foot rule like the bottom edge of a sheet.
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

const itemStyle = css({
	display: 'grid',
	gridTemplateColumns: { base: '1fr', sm: '12rem 1fr' },
	gap: { base: '3', sm: '8' },
	paddingBlock: '6',
	borderBlockStartWidth: '1px',
	borderBlockStartColor: 'border.subtle',
	borderBlockStartStyle: 'solid',
});

// The date is the station's survey mark — set it as a typographic
// anchor, not a footnote, so each log entry has a scale contrast
// the eye can land on (field-ledger's answer to C's year wall).
const dateStyle = css({
	fontFamily: 'heading',
	fontSize: { base: 'xl', sm: '2xl' },
	fontWeight: '800',
	lineHeight: '1.05',
	letterSpacing: '-0.02em',
	fontVariantNumeric: 'tabular-nums',
	display: 'block',
	color: 'text.default',
});

const stationStyle = css({
	...noteMonoSm,
	display: 'block',
	marginBlockStart: '2',
	color: 'text.muted',
});

const titleStyle = css({
	margin: '0',
	fontFamily: 'heading',
	fontSize: 'lg',
	fontWeight: '700',
	lineHeight: '1.3',
	color: 'text.default',
	letterSpacing: '-0.01em',
});

const summaryStyle = css({
	...noteSansMd,
	margin: '3 0 0',
	maxWidth: '68ch',
});

const listFootRule = css({
	borderBlockEndWidth: '2px',
	borderBlockEndStyle: 'solid',
	borderBlockEndColor: 'border.strong',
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
		<Stack as="ol" gap="0" className={cx(listResetClassName, listFootRule)}>
			{entries.map((entry, index) => (
				<li key={entry.id} className={itemStyle}>
					<div>
						<span className={dateStyle}>{entry.dateLabel}</span>
						<span className={stationStyle}>STN.{String(index + 1).padStart(2, '0')}</span>
					</div>
					<div>
						<Cluster gap="3">
							<Badge tone={KIND_TONES[entry.kind]}>{KIND_LABELS[entry.kind]}</Badge>
							{entry.verification.status !== 'verified' ? (
								<Badge tone="neutral">
									{VERIFICATION_STATUS_LABELS[entry.verification.status] ??
										entry.verification.status}
								</Badge>
							) : null}
						</Cluster>
						<h3 className={titleStyle}>{entry.title}</h3>
						{entry.summary ? <p className={summaryStyle}>{entry.summary}</p> : null}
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
			))}
		</Stack>
	);
}

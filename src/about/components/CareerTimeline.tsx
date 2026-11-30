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
import type { CareerEntry, CareerEntryKind } from '../career';

/**
 * CareerTimeline — the standalone history-timeline component
 * (Issue #389; rebuilt for Issue #1266 round 3, Proposal A).
 *
 * Proposal A (poster-plate): the chronicle is printed as SPREADS —
 * each entry a ruled spread with the year set at display scale in
 * the margin, the kind stamped as a plate tag, and the summary
 * set as the spread's caption. History reads like an annual
 * report's plate sequence, not a bullet list.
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

/** Year-scale numeral extracted for the margin column — the entry's
 *  leading year token, falling back to the full label. */
function yearToken(dateLabel: string): string {
	const match = /^(\d{4})/.exec(dateLabel.trim());
	return match ? match[1] : dateLabel;
}

const itemStyle = css({
	display: 'grid',
	gridTemplateColumns: { base: '1fr', sm: '7rem 1fr' },
	gap: { base: '3', sm: '8' },
	paddingBlock: '8',
	borderBlockStartWidth: '1px',
	borderBlockStartStyle: 'double',
	borderBlockStartColor: 'border.strong',
});

const yearStyle = css({
	display: 'block',
	fontFamily: 'heading',
	fontSize: { base: '3xl', sm: '5xl' },
	fontWeight: '700',
	lineHeight: '1',
	letterSpacing: '-0.03em',
	color: 'text.default',
	fontVariantNumeric: 'tabular-nums',
});

const yearRestStyle = css({
	...noteMonoSm,
	display: 'block',
	marginBlockStart: '2',
	color: 'text.muted',
});

const titleStyle = css({
	margin: '0',
	fontFamily: 'heading',
	fontSize: 'xl',
	fontWeight: '700',
	lineHeight: '1.25',
	color: 'text.default',
	letterSpacing: '-0.01em',
});

const summaryStyle = css({
	...noteSansMd,
	margin: '3 0 0',
	maxWidth: '65ch',
	textWrap: 'pretty',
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
		<Stack as="ol" gap="0" className={listResetClassName}>
			{entries.map((entry, index) => {
				const year = yearToken(entry.dateLabel);
				const rest = entry.dateLabel.slice(year.length).trim();
				return (
					<li key={entry.id} className={itemStyle}>
						<div>
							<span className={yearStyle}>{year}</span>
							{rest ? <span className={yearRestStyle}>{rest}</span> : null}
							<span className={css({ ...noteMonoSm, display: 'block', marginBlockStart: '3' })}>
								PL.{String(index + 1).padStart(2, '0')}
							</span>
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
				);
			})}
		</Stack>
	);
}

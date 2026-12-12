import { css } from '../../../styled-system/css';
import { Badge } from '../../editorial/primitives/controls/Badge.tsx';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import {
	bodySansMd,
	noteSansMd,
	noteSansSm,
} from '../../editorial/primitives/type/shared-styles.ts';
import type { CareerEntry, CareerEntryKind } from '../profile/career.ts';

/**
 * CareerTimeline — the standalone history-timeline component
 * (Issue #389).
 *
 * Presentation only: it renders whatever `entries` it is given and
 * owns no data. The fail-closed gate is `selectPublishableCareerEntries`
 * in `src/about/profile/career.ts` — a route adapter is expected to pass the
 * filtered list, and this component additionally marks any entry whose
 * `verification.status` is not `verified` so a non-publishable entry
 * can never be shown as if it were confirmed.
 *
 * Empty state: when no entry is publishable the component renders an
 * honest empty message instead of fabricating a row — the Issue #389
 * acceptance criterion 「データが1件も公開承認されない場合の代替表示」.
 *
 * The component composes editorial primitives (`Badge`) and the Panda
 * style layer only; it imports no route, no binding and no peer
 * obligation, so its Storybook story stands alone.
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
	// Round-11 review (Issue #1266): the chapter reads as a DATE
	// AXIS, not another left-heading/right-text row — the date
	// column carries a continuous hairline rail the entries hang
	// from, so chronology is legible before any heading is read.
	gridTemplateColumns: { base: '1fr', sm: 'minmax(0, 9rem) minmax(0, 1fr)' },
	columnGap: '6',
	rowGap: { base: '3', sm: '0' },
	paddingBlock: '5',
	borderBlockStartWidth: '1px',
	borderBlockStartColor: 'border.subtle',
	borderBlockStartStyle: 'solid',
});

const axisCellStyle = css({
	display: 'flex',
	flexDirection: 'column',
	alignItems: 'flex-start',
	gap: '2',
	minWidth: '0',
	// The rail: contiguous per-row end borders read as one vertical
	// line the date labels sit on (the list's row gap is 0).
	borderInlineEndWidth: { base: '0', sm: '1px' },
	borderInlineEndStyle: 'solid',
	borderInlineEndColor: 'border.subtle',
	paddingInlineEnd: { base: '0', sm: '6' },
});

const bodyCellStyle = css({
	display: 'flex',
	flexDirection: 'column',
	gap: '2',
	minWidth: '0',
});

const dateStyle = css({
	fontFamily: 'mono',
	fontSize: 'sm',
	letterSpacing: '0.04em',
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

const summaryStyle = css(noteSansMd);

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
			{entries.map((entry) => (
				<li key={entry.id} className={itemStyle}>
					<div className={axisCellStyle}>
						<span className={dateStyle}>{entry.dateLabel}</span>
						<Cluster gap="2" className={css({ flexWrap: 'wrap' })}>
							<Badge tone={KIND_TONES[entry.kind]}>{KIND_LABELS[entry.kind]}</Badge>
							{entry.verification.status !== 'verified' ? (
								<Badge tone="neutral">
									{VERIFICATION_STATUS_LABELS[entry.verification.status] ??
										entry.verification.status}
								</Badge>
							) : null}
						</Cluster>
					</div>
					<div className={bodyCellStyle}>
						<h3 className={titleStyle}>{entry.title}</h3>
						{entry.summary ? <p className={summaryStyle}>{entry.summary}</p> : null}
						{entry.sources.length > 0 ? (
							<Cluster as="p" gap="4" className={css({ margin: '0' })}>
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
					</div>
					{/* `verification.note` is an internal review record
					    (it names repo modules), so it is deliberately NOT
					    rendered — only the status badge above is public. */}
				</li>
			))}
		</Stack>
	);
}

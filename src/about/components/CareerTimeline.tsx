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

/* Issue #1266 round-6 (g01) — the history reads as a TIMELINE,
   not a ruled list: every entry draws its own segment of one
   vertical rail (the stacked `borderInlineStart`s join into a
   continuous line), the date sits in a right-aligned mono gutter,
   and a node square marks each entry on the rail. */
const itemStyle = css({
	position: 'relative',
	display: 'grid',
	gridTemplateColumns: '7ch minmax(0, 1fr)',
	columnGap: '4',
	paddingBlock: '5',
	paddingInlineStart: '5',
	borderInlineStartWidth: '2px',
	borderInlineStartStyle: 'solid',
	borderInlineStartColor: 'border.subtle',
	// The node on the rail — half over the line, aligned with the
	// entry's title line.
	'&::before': {
		content: '""',
		position: 'absolute',
		insetInlineStart: '-6px',
		insetBlockStart: '1.9rem',
		width: '8px',
		height: '8px',
		backgroundColor: 'warning.600',
		borderRadius: '2px',
	},
});

const dateStyle = css({
	fontFamily: 'mono',
	fontSize: 'sm',
	letterSpacing: '0.04em',
	color: 'text.muted',
	textAlign: 'end',
	fontVariantNumeric: 'tabular-nums',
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
					<span className={dateStyle}>{entry.dateLabel}</span>
					<Stack gap="2" className={css({ minWidth: '0' })}>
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
					</Stack>
					{/* `verification.note` is an internal review record
					    (it names repo modules), so it is deliberately NOT
					    rendered — only the status badge above is public. */}
				</li>
			))}
		</Stack>
	);
}

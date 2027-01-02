import { Fragment, useEffect, useRef } from 'react';
import { css, cx } from '../../../styled-system/css';
import { Divider } from '../../editorial/primitives/blocks/Divider.tsx';
import { PageSection } from '../../editorial/primitives/blocks/scaffold/PageSection.tsx';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol.tsx';
import {
	ARROW_FORWARD_PATH,
	COMPUTER_PATH,
	PUBLIC_PATH,
} from '../../editorial/primitives/media/materialSymbolPaths.ts';
import {
	bodySansSmLoose,
	eyebrowMonoXs,
	focusRing,
} from '../../editorial/primitives/type/shared-styles.ts';
import type { PublicDataLifecycleEntry } from '../../privacy/data-lifecycle.ts';
import { inlineCode } from './inline-code.tsx';
import type { PrivacyNoticeData } from './load.ts';

/** The registry ids whose entry summary leads with a glyph. */
const LEAD_ITEM_GLYPH: Record<string, string> = {
	'actor-cookie': COMPUTER_PATH,
	'analytics-events': PUBLIC_PATH,
};

const summaryTitles: Readonly<Record<string, string>> = {
	'actor-cookie': '訪問者識別 Cookie',
	'visit-trail': 'サイト内案内の訪問先一覧',
	'management-shared-data': '開発活動共有データ',
	'portfolio-video-embed': '作品ページの YouTube 動画',
};

/**
 * Entries about the visitor's own data — the stores a visitor can
 * inspect or act on today (their reaction records, the identifier
 * cookie behind them, the counters and the analytics choice).
 *
 * Everything else — operator credentials and presence, and the
 * former home page's browser-side records — is a different reader's
 * question, so it renders in a second group instead of sharing the
 * first group's hierarchy (supervisor review, PR #1821). The list is
 * a presentation decision owned here; an id the registry adds later
 * falls into the second group rather than being promoted silently.
 */
const VISITOR_ENTRY_IDS: ReadonlySet<string> = new Set([
	'actor-cookie',
	'reaction-rows',
	'access',
	'analytics-events',
	'contact-surface',
	'portfolio-video-embed',
]);

/**
 * One send-scope group: its heading, then the per-item disclosures —
 * one native `<details>` per entry, on the ground, at the reading
 * measure.
 */
function GroupSection({
	entries,
	title,
}: {
	entries: readonly PublicDataLifecycleEntry[];
	title: string;
}) {
	return (
		<section aria-label={title} className={css({ minWidth: '0' })}>
			<h2 className={groupTitleClass}>{title}</h2>
			<div className={itemStackClass}>
				{entries.map((entry) => (
					<ItemDisclosure key={entry.id} entry={entry} />
				))}
			</div>
		</section>
	);
}

/**
 * One store's lifecycle as a per-item disclosure. `data-lifecycle-id`
 * is the contract hook the served-document assertions key on; the
 * `id` provides an in-page target.
 */
function ItemDisclosure({ entry }: { entry: PublicDataLifecycleEntry }) {
	const glyph = LEAD_ITEM_GLYPH[entry.id];
	return (
		<details
			id={`lifecycle-${entry.id}`}
			data-lifecycle-id={entry.id}
			className={itemDisclosureClass}
		>
			<summary className={itemSummaryClass}>
				{glyph ? (
					<span className={css({ display: 'inline-flex', color: 'text.muted', flexShrink: '0' })}>
						<MaterialSymbol d={glyph} size={20} />
					</span>
				) : null}
				<h3 className={itemTitleClass}>{summaryTitles[entry.id] ?? inlineCode(entry.label.ja)}</h3>
				<span
					data-item-marker=""
					aria-hidden="true"
					className={css({
						display: 'inline-flex',
						marginInlineStart: 'auto',
						color: 'text.muted',
					})}
				>
					<MaterialSymbol d={ARROW_FORWARD_PATH} size={20} />
				</span>
			</summary>
			<div className={itemBodyClass}>
				{summaryTitles[entry.id] ? <p>{inlineCode(entry.label.ja)}</p> : null}
				<LifecycleFields entry={entry} language="ja" />
				<SenderScopes entry={entry} language="ja" />
				{entry.id === 'actor-cookie' ? (
					<p>
						<a href="#lifecycle-reaction-rows">保存されるリアクションの詳細</a>
					</p>
				) : null}
				<details lang="en" data-lifecycle-language="en">
					<summary>English</summary>
					<h4>{inlineCode(entry.label.en)}</h4>
					<LifecycleFields entry={entry} language="en" />
					<SenderScopes entry={entry} language="en" />
				</details>
			</div>
		</details>
	);
}

const itemStackClass = css({
	marginBlockStart: '4',
	display: 'grid',
	gap: '6',
	minWidth: '0',
});

const itemDisclosureClass = css({
	minWidth: '0',
	'&[open] [data-item-marker]': { transform: 'rotate(90deg)' },
});

const itemSummaryClass = css({
	display: 'flex',
	alignItems: 'center',
	gap: '3',
	paddingBlock: '3',
	cursor: 'pointer',
	listStyle: 'none',
	_focusVisible: focusRing,
	'&::-webkit-details-marker': { display: 'none' },
	// The row hairline sits inside the item, never full-bleed.
	borderBlockEndWidth: '1px',
	borderBlockEndStyle: 'solid',
	borderBlockEndColor: 'border.subtle',
});

const itemTitleClass = css({
	margin: '0',
	fontFamily: 'heading',
	fontWeight: '700',
	fontSize: 'md',
	color: 'text.default',
	lineHeight: '1.4',
	textWrap: 'balance',
	minWidth: '0',
});

const itemBodyClass = css({
	marginBlockStart: '3',
	minWidth: '0',
});

const groupTitleClass = css({
	margin: '0',
	fontFamily: 'heading',
	fontWeight: '700',
	fontSize: 'md',
	color: 'text.default',
});

const fieldLabelClass = css(eyebrowMonoXs, { whiteSpace: 'nowrap' });

const fieldBodyClass = css({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'sm',
	lineHeight: '1.7',
	color: 'text.default',
	minWidth: '0',
});

const definitionListClass = css({
	margin: '0',
	display: 'grid',
	gridTemplateColumns: { base: '1fr', md: 'auto 1fr' },
	columnGap: '5',
	rowGap: '3',
	alignItems: 'baseline',
});

/** The five questions the registry answers, as one definition grid. */
function LifecycleFields({
	entry,
	language,
}: { entry: PublicDataLifecycleEntry; language: 'ja' | 'en' }) {
	const rows = [
		{ label: language === 'ja' ? '保存項目:' : 'Stored data:', text: entry.stores },
		{ label: language === 'ja' ? '保持期間:' : 'Retention:', text: entry.retention.statement },
		{ label: language === 'ja' ? '削除:' : 'Deletion:', text: entry.deletion.statement },
		{
			label: language === 'ja' ? '外部送信:' : 'External transfer:',
			text: entry.transfer.statement,
		},
		{ label: language === 'ja' ? '公開範囲:' : 'Visibility:', text: entry.visibility },
	] as const;
	return (
		<dl className={definitionListClass}>
			{rows.map((row) => (
				<Fragment key={row.label}>
					<dt className={fieldLabelClass}>{row.label}</dt>
					<dd className={fieldBodyClass}>{inlineCode(row.text[language])}</dd>
				</Fragment>
			))}
		</dl>
	);
}

/** The per-sender split (Issue #662), one lighter passage per sender. */
function SenderScopes({
	entry,
	language,
}: { entry: PublicDataLifecycleEntry; language: 'ja' | 'en' }) {
	if (entry.transfer.senders.length === 0) return null;
	return (
		<div
			className={css({
				marginBlockStart: '4',
				paddingBlockStart: '3',
				borderBlockStartWidth: '1px',
				borderBlockStartStyle: 'solid',
				borderBlockStartColor: 'border.subtle',
			})}
		>
			<p className={cx(fieldLabelClass, css({ margin: '0' }))}>
				{language === 'ja' ? '送信者:' : 'Senders:'}
			</p>
			<div className={css({ display: 'grid', gap: '3', marginBlockStart: '3', minWidth: '0' })}>
				{entry.transfer.senders.map((sender) => (
					<div key={sender.sender} className={css({ minWidth: '0' })}>
						<p className={css({ margin: '0' })}>
							<strong className={css({ fontWeight: '600', color: 'text.default' })}>
								{inlineCode(sender.label[language])}
							</strong>
						</p>
						<p className={cx(fieldBodyClass, css({ marginBlockStart: '2' }))}>
							{inlineCode(sender.statement[language])}
						</p>
					</div>
				))}
			</div>
		</div>
	);
}

/**
 * The /privacy page body, grouped by who the stored data is about.
 *
 * The first group is the visitor's own data — what a visitor can
 * inspect or act on today. The second is operator data and the former
 * home page's browser-side records: still published (the disclosure
 * obligation is unchanged), but a different reader's question, so it
 * sits one hierarchy down (supervisor review, PR #1821). The split is
 * `VISITOR_ENTRY_IDS`, a presentation list owned by this file; the
 * send-scope split (Issue #662) still renders inside each entry.
 */
export function PrivacyRegistry({ entries, deletionRequestChannel }: PrivacyNoticeData) {
	const registry = useRef<HTMLDivElement>(null);
	useEffect(() => {
		const openTarget = () => {
			const root = registry.current;
			if (!root) return;
			const details = Array.from(
				root.querySelectorAll<HTMLDetailsElement>('details[data-lifecycle-id]'),
			);
			const target = details.find(
				(item) =>
					item.id === window.location.hash.slice(1) &&
					entries.some((entry) => entry.id === item.dataset.lifecycleId),
			);
			if (!target) return;
			target.open = true;
			if (target.dataset.lifecycleId === 'actor-cookie') {
				const reactions = details.find((item) => item.dataset.lifecycleId === 'reaction-rows');
				if (reactions) reactions.open = true;
			}
			target.scrollIntoView?.();
		};
		openTarget();
		window.addEventListener('hashchange', openTarget);
		return () => window.removeEventListener('hashchange', openTarget);
	}, [entries]);
	const visitor = entries.filter((entry) => VISITOR_ENTRY_IDS.has(entry.id));
	const operatorAndLegacy = entries.filter((entry) => !VISITOR_ENTRY_IDS.has(entry.id));
	return (
		<div id="data-notice" ref={registry}>
			<PageSection labelledBy="privacy-hero-title" rhythm="body" containerVariant="default">
				{visitor.length > 0 ? <GroupSection entries={visitor} title="訪問者のデータ" /> : null}
				{operatorAndLegacy.length > 0 ? (
					<>
						<Divider decorative className={css({ marginBlock: '8' })} />
						<GroupSection entries={operatorAndLegacy} title="運営者と以前の保存記録" />
					</>
				) : null}
				<Divider decorative className={css({ marginBlock: '8' })} />
				<section aria-labelledby="privacy-deletion-title">
					<h2 id="privacy-deletion-title" className={groupTitleClass}>
						削除について
					</h2>
					<p className={css(bodySansSmLoose, { marginBlockStart: '3' })}>
						{inlineCode(deletionRequestChannel.statement.ja)}
					</p>
					<details lang="en">
						<summary>English</summary>
						<p>{inlineCode(deletionRequestChannel.statement.en)}</p>
					</details>
				</section>
			</PageSection>
		</div>
	);
}

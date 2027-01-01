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
import { BilingualPassage, inlineCode } from './inline-code.tsx';
import type { PrivacyNoticeData } from './load.ts';

/** The registry ids whose entry summary leads with a glyph. */
const LEAD_ITEM_GLYPH: Record<string, string> = {
	'actor-cookie': COMPUTER_PATH,
	'analytics-events': PUBLIC_PATH,
};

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
				<h3 className={itemTitleClass}>{inlineCode(entry.label.ja)}</h3>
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
 * The /privacy page body, grouped by whether data leaves the deployment.
 *
 * The grouping is derived, not authored: the registry's own send-scope
 * rule (Issue #662) makes `transfer.senders.length > 0` the exact
 * boundary of "something leaves this deployment", so the split can
 * never disagree with the entries it groups.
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
	const local = entries.filter((entry) => entry.transfer.senders.length === 0);
	const outbound = entries.filter((entry) => entry.transfer.senders.length > 0);
	return (
		<div id="data-notice" ref={registry}>
			<PageSection labelledBy="privacy-hero-title" rhythm="body" containerVariant="default">
				<GroupSection entries={outbound} title="このサイトの外へ出るもの" />
				<Divider decorative className={css({ marginBlock: '8' })} />
				<GroupSection entries={local} title="このサイトの中で完結するもの" />
				<Divider decorative className={css({ marginBlock: '8' })} />
				<section aria-labelledby="privacy-deletion-title">
					<h2 id="privacy-deletion-title" className={groupTitleClass}>
						削除について
					</h2>
					<p className={css(bodySansSmLoose, { marginBlockStart: '3' })}>
						<BilingualPassage
							ja={deletionRequestChannel.statement.ja}
							en={deletionRequestChannel.statement.en}
						/>
					</p>
				</section>
			</PageSection>
		</div>
	);
}

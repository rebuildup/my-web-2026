import { css } from '../../../styled-system/css';
import {
	emphasisDefault,
	flushBlockTop4,
	focusRing,
} from '../../editorial/primitives/type/shared-styles.ts';
import type { BilingualText, PublicDataLifecycleEntry } from '../../privacy/data-lifecycle.ts';
import { BilingualPassage } from './inline-code.tsx';

/**
 * The public data / retention notice (Issue #496).
 *
 * Where the copy lives
 * --------------------
 * The sentences are NOT written here. They come from
 * `src/privacy/data-lifecycle.ts` — the obligation that owns "what this
 * platform stores, for how long, and who may delete it". This component
 * only decides the shape: an initially open disclosure on the privacy
 * page, with one definition row per published entry. Compact pointers
 * link to its `data-notice` anchor.
 *
 * Fail-closed publication
 * -----------------------
 * Only entries with `publication.status === 'approved'` render
 * by the server projection. A `pending` entry is documented in the
 * registry and appears nowhere, so an unapproved fact cannot leak into
 * the document by being "harmless". The filter runs inside the
 * server function, before the component receives the entries.
 *
 * Language of parts
 * -----------------
 * The document language is `ja` (`<html lang="ja">`,
 * `src/routes/__root.tsx`), so Japanese passages carry no `lang` and
 * every English passage is wrapped in `lang="en"` — the contract
 * `src/i18n/locale/parts.ts` owns, applied the same way the
 * previous footer note applied it.
 */
export interface PrivacyNoticeProps {
	/**
	 * The entries to consider. Defaults to the registry's published set
	 * (`getPublishedDataLifecycle()`).
	 *
	 * Why the seam exists: "a `pending` entry renders nowhere" can
	 * only be proven against a set that actually contains one. The
	 * shipped registry publishes everything it declares, so the test
	 * passes a fixture with a `pending` entry and asserts it is
	 * absent from the markup.
	 */
	readonly entries: readonly PublicDataLifecycleEntry[];
	/** The deletion-request statement, projected with the entries (Issue #1009). */
	readonly deletionRequestChannel: { readonly statement: BilingualText };
}

export function PrivacyNotice({ entries, deletionRequestChannel }: PrivacyNoticeProps) {
	const published = entries;
	return (
		<details
			open
			id="data-notice"
			className={css({
				marginBlockStart: '10',
				paddingBlockStart: '6',
				borderBlockStartWidth: '1px',
				borderBlockStartColor: 'border.subtle',
				borderBlockStartStyle: 'solid',
				fontFamily: 'sans',
				fontSize: 'sm',
				lineHeight: '1.6',
				color: 'text.muted',
			})}
		>
			<summary
				className={css({
					cursor: 'pointer',
					fontWeight: '600',
					color: 'text.default',
					_focusVisible: focusRing,
				})}
			>
				データと保持期間 / <span lang="en">Data and retention</span>
			</summary>
			<p className={css(flushBlockTop4)}>
				<BilingualPassage
					ja={deletionRequestChannel.statement.ja}
					en={deletionRequestChannel.statement.en}
				/>
			</p>
			<dl
				className={css({
					display: 'grid',
					gap: '4',
					margin: '0',
					marginBlockStart: '4',
				})}
			>
				{published.map((entry) => (
					<div key={entry.id} data-lifecycle-id={entry.id}>
						<dt className={css(emphasisDefault)}>
							<BilingualPassage ja={entry.label.ja} en={entry.label.en} />
						</dt>
						<dd
							className={css({
								margin: '0',
								marginBlockStart: '1',
							})}
						>
							<p className={css({ margin: '0' })}>
								<strong>保存項目:</strong>{' '}
								<BilingualPassage ja={entry.stores.ja} en={entry.stores.en} />
							</p>
							<p className={css({ margin: '0' })}>
								<strong>保持期間:</strong>{' '}
								<BilingualPassage
									ja={entry.retention.statement.ja}
									en={entry.retention.statement.en}
								/>
							</p>
							<p className={css({ margin: '0' })}>
								<strong>削除:</strong>{' '}
								<BilingualPassage
									ja={entry.deletion.statement.ja}
									en={entry.deletion.statement.en}
								/>
							</p>
							<p className={css({ margin: '0' })}>
								<strong>外部送信:</strong>{' '}
								<BilingualPassage
									ja={entry.transfer.statement.ja}
									en={entry.transfer.statement.en}
								/>
							</p>
							{/* The sender split (Issue #662). The reader has to
							    be able to tell "what this platform's code
							    sends" from "what the third party collects on
							    its own" — the consent banner names the
							    second, so a notice that did not would
							    contradict it. An entry that sends nothing
							    outward has no sender and renders no
							    block. */}
							{entry.transfer.senders.length > 0 ? (
								<div>
									<strong>送信者:</strong>
									<ul
										className={css({
											margin: '0',
											paddingInlineStart: '5',
											listStyle: 'disc',
										})}
									>
										{entry.transfer.senders.map((sender) => (
											<li key={sender.sender}>
												<BilingualPassage ja={sender.label.ja} en={sender.label.en} />:{' '}
												<BilingualPassage ja={sender.statement.ja} en={sender.statement.en} />
											</li>
										))}
									</ul>
								</div>
							) : null}
							<p className={css({ margin: '0' })}>
								<strong>公開範囲:</strong>{' '}
								<BilingualPassage ja={entry.visibility.ja} en={entry.visibility.en} />
							</p>
						</dd>
					</div>
				))}
			</dl>
		</details>
	);
}

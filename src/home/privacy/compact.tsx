import { css } from '../../../styled-system/css';
import { linkAccent, noteSansSmBody } from '../../editorial/primitives/type/shared-styles.ts';
import { PUBLIC_COMPACT_DATA_NOTICE } from '../../privacy/compact-notice.ts';

/**
 * PageClosing supplies the measure and spacing. Keep the disclosure next
 * to the reaction controls and the storage details in the full notice.
 * Only the published note may be bundled. A failed extra request for that
 * fixed text previously replaced entire pages with the 503 fallback.
 */
export function PrivacyNoticeCompact() {
	const { statement, linkLabel } = PUBLIC_COMPACT_DATA_NOTICE;
	return (
		<div data-privacy-notice="compact" className={css(noteSansSmBody)}>
			<p>
				{statement.ja}{' '}
				<a href="/privacy#data-notice" className={css(linkAccent)}>
					{linkLabel.ja}
				</a>
			</p>
			<details lang="en" className={css({ marginBlockStart: '1' })}>
				<summary className={css({ cursor: 'pointer', width: 'fit-content', minHeight: '6' })}>
					English
				</summary>
				<p>
					{statement.en}{' '}
					<a href="/privacy#data-notice" className={css(linkAccent)}>
						{linkLabel.en}
					</a>
				</p>
			</details>
		</div>
	);
}

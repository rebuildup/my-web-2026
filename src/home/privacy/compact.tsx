import { css } from '../../../styled-system/css';
import { PublicLink } from '../../editorial/menu/PublicLink.tsx';
import { linkAccent, noteSansSmBody } from '../../editorial/primitives/type/shared-styles.ts';
import type { BilingualText } from '../../privacy/data-lifecycle.ts';

/**
 * PageClosing supplies the measure and spacing. Keep the disclosure next
 * to the reaction controls and the storage details in the full notice.
 * Only published wording from getCompactPrivacyNotice crosses this boundary.
 */
export interface PrivacyNoticeCompactProps {
	readonly statement: BilingualText;
	readonly linkLabel: BilingualText;
}

export function PrivacyNoticeCompact({ statement, linkLabel }: PrivacyNoticeCompactProps) {
	return (
		<div data-privacy-notice="compact" className={css(noteSansSmBody)}>
			<p>
				{statement.ja}{' '}
				<PublicLink href="/privacy#data-notice" className={css(linkAccent)}>
					{linkLabel.ja}
				</PublicLink>
			</p>
			<details lang="en" className={css({ marginBlockStart: '1' })}>
				<summary className={css({ cursor: 'pointer', width: 'fit-content', minHeight: '6' })}>
					English
				</summary>
				<p>
					{statement.en}{' '}
					<PublicLink href="/privacy#data-notice" className={css(linkAccent)}>
						{linkLabel.en}
					</PublicLink>
				</p>
			</details>
		</div>
	);
}

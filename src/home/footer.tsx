import { css, cx } from '../../styled-system/css';
import { Container } from '../editorial/primitives/Container';
import { Stack, listResetClassName } from '../editorial/primitives/Flow';
import { TextLink } from '../editorial/primitives/TextLink';
import { eyebrowMonoSm, noteMonoSm, spaceSection } from '../editorial/primitives/shared-styles';
import { PrivacyNotice } from './privacy-notice';
import type { PrivacyNoticeData } from './privacy/load';
import { PACKAGE_VERSION } from './version';

/**
 * Footer — the home page's END-OF-LOG closure (rebuilt for Issue #1266
 * round 3, Proposal B).
 *
 * Proposal B (field-ledger): the bookend is the bottom edge of the
 * survey sheet — a heavy foot rule, the log's closing readout
 * (stations surveyed / entries logged), the platform's spec block,
 * and the index set as the sheet's source column. The page ends
 * where a field record ends: signature line and all.
 *
 * Issue #496 — the privacy note renders from
 * `src/privacy/data-lifecycle.ts` through `<PrivacyNotice />`.
 */
export interface FooterProps {
	/**
	 * The projected lifecycle wording (Issue #1009). Optional so
	 * story fixtures stay small; the `/` route always supplies it.
	 * Absent means the notice renders nothing — an under-claim,
	 * never an over-claim.
	 */
	privacyNotice?: PrivacyNoticeData;
}

const footRule = css({
	borderBlockStartWidth: '2px',
	borderBlockStartStyle: 'solid',
	borderBlockStartColor: 'border.strong',
});

const sheetTag = css({
	...eyebrowMonoSm,
	margin: '0',
});

const readout = css({
	display: 'block',
	margin: '0',
	marginBlockStart: '3',
	fontFamily: 'mono',
	fontVariantNumeric: 'tabular-nums',
	fontSize: '2xl',
	fontWeight: '700',
	lineHeight: '1.1',
	letterSpacing: '-0.02em',
	color: 'text.default',
});

const readoutUnit = css({
	...noteMonoSm,
	display: 'block',
	marginBlockStart: '2',
	color: 'text.muted',
});

const specLabel = css({
	...eyebrowMonoSm,
	margin: '0',
});

const specName = css({
	margin: '0',
	marginBlockStart: '3',
	fontFamily: 'mono',
	fontSize: 'xl',
	fontWeight: '700',
	letterSpacing: '0.02em',
	color: 'text.default',
});

const specMeta = css({
	...noteMonoSm,
	margin: '0',
	marginBlockStart: '2',
	color: 'text.muted',
});

const indexList = cx(
	listResetClassName,
	css({
		margin: '0',
		marginBlockStart: '3',
		padding: '0',
		display: 'flex',
		flexDirection: 'column',
		gap: '2',
		fontFamily: 'sans',
		fontSize: 'md',
	}),
);

const closureLine = css({
	...noteMonoSm,
	display: 'flex',
	flexWrap: 'wrap',
	gap: '6',
	margin: '0',
	marginBlockStart: '10',
	paddingBlockStart: '4',
	borderBlockStartWidth: '1px',
	borderBlockStartStyle: 'solid',
	borderBlockStartColor: 'border.subtle',
	color: 'text.muted',
	letterSpacing: '0.1em',
});

export function Footer({ privacyNotice }: FooterProps) {
	return (
		<footer
			className={css({
				paddingBlock: spaceSection,
			})}
		>
			<Container>
				<div className={footRule} />
				<div
					className={css({
						display: 'grid',
						gridTemplateColumns: {
							base: '1fr',
							lg: 'minmax(0, 4fr) minmax(0, 4fr) minmax(0, 4fr)',
						},
						columnGap: { base: '0', lg: '10' },
						rowGap: { base: '10', lg: '0' },
						alignItems: 'start',
						paddingBlockStart: '8',
					})}
				>
					<div
						className={css({
							display: 'flex',
							flexDirection: 'column',
						})}
					>
						<p className={sheetTag}>SHT.99 / END OF LOG</p>
						<span aria-hidden="true" className={readout}>
							LOG CLOSED
						</span>
						<span className={readoutUnit}>survey complete · all stations accounted</span>
					</div>
					<div
						className={css({
							display: 'flex',
							flexDirection: 'column',
						})}
					>
						<span className={specLabel}>Instrument</span>
						<p className={specName}>my-web-2026</p>
						<p className={specMeta}>v{PACKAGE_VERSION} · MIT · calibrated to the web</p>
					</div>
					<div
						className={css({
							display: 'flex',
							flexDirection: 'column',
						})}
					>
						<span className={specLabel}>Sources</span>
						<Stack as="ul" gap="2" className={indexList}>
							<li>
								<TextLink
									href="https://github.com/rebuildup/my-web-2026"
									rel="noopener noreferrer"
									target="_blank"
								>
									Repository ↗
								</TextLink>
							</li>
							<li>
								<TextLink href="/portfolio">Portfolio</TextLink>
							</li>
						</Stack>
					</div>
				</div>
				<p className={closureLine}>
					<span>Field record No. {PACKAGE_VERSION}</span>
					<span>Verified against the live deployment</span>
				</p>
				{privacyNotice ? <PrivacyNotice {...privacyNotice} /> : null}
			</Container>
		</footer>
	);
}

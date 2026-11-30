import { css, cx } from '../../styled-system/css';
import { Container } from '../editorial/primitives/Container';
import { Stack, listResetClassName } from '../editorial/primitives/Flow';
import { TextLink } from '../editorial/primitives/TextLink';
import { eyebrowMonoSm, noteMonoSm, spaceSection } from '../editorial/primitives/shared-styles';
import { PrivacyNotice } from './privacy-notice';
import type { PrivacyNoticeData } from './privacy/load';
import { PACKAGE_VERSION } from './version';

/**
 * Footer — the home page's EXIT PLAQUE (rebuilt for Issue #1266 round
 * 3, Proposal C).
 *
 * Proposal C (the-venue): the bookend is the museum's exit wall —
 * a ceiling-height rail line, the building's credit plaque
 * (operated by / edition / licence), and the index set as the
 * visitor's onward directory. You leave the way the museum
 * expects: through the marked door, past the credits.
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

const railTop = css({
	borderBlockStartWidth: '8px',
	borderBlockStartStyle: 'solid',
	borderBlockStartColor: 'border.strong',
});

const plaqueTag = css({
	...eyebrowMonoSm,
	margin: '0',
});

const gallerySign = css({
	display: 'block',
	margin: '0',
	marginBlockStart: '3',
	fontFamily: 'heading',
	fontSize: '4xl',
	fontWeight: '700',
	color: 'text.default',
	lineHeight: '1',
	letterSpacing: '-0.04em',
});

const creditLabel = css({
	...eyebrowMonoSm,
	margin: '0',
});

const creditName = css({
	margin: '0',
	marginBlockStart: '3',
	fontFamily: 'heading',
	fontSize: '2xl',
	color: 'text.default',
	fontWeight: '600',
	letterSpacing: '-0.02em',
});

const creditMeta = css({
	...noteMonoSm,
	margin: '0',
	marginBlockStart: '2',
	color: 'text.muted',
});

const directoryLabel = css({
	...eyebrowMonoSm,
	margin: '0',
});

const directoryList = cx(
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

const exitLine = css({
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
	letterSpacing: '0.14em',
});

export function Footer({ privacyNotice }: FooterProps) {
	return (
		<footer
			className={css({
				paddingBlock: spaceSection,
			})}
		>
			<Container>
				<div className={railTop} />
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
						<p className={plaqueTag}>Exit · R.99</p>
						<span aria-hidden="true" className={gallerySign}>
							EXIT
						</span>
					</div>
					<div
						className={css({
							display: 'flex',
							flexDirection: 'column',
						})}
					>
						<span className={creditLabel}>Credits</span>
						<p className={creditName}>my-web-2026</p>
						<p className={creditMeta}>v{PACKAGE_VERSION} · MIT · on indefinite loan</p>
					</div>
					<div
						className={css({
							display: 'flex',
							flexDirection: 'column',
						})}
					>
						<span className={directoryLabel}>Continue</span>
						<Stack as="ul" gap="2" className={directoryList}>
							<li>
								<TextLink
									href="https://github.com/rebuildup/my-web-2026"
									rel="noopener noreferrer"
									target="_blank"
								>
									Source ↗
								</TextLink>
							</li>
							<li>
								<TextLink href="/portfolio">Portfolio</TextLink>
							</li>
						</Stack>
					</div>
				</div>
				<p className={exitLine}>
					<span>Admission free · No. {PACKAGE_VERSION}</span>
					<span>Please leave the galleries as you found them</span>
				</p>
				{privacyNotice ? <PrivacyNotice {...privacyNotice} /> : null}
			</Container>
		</footer>
	);
}

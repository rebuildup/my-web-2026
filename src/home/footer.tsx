import { css, cx } from '../../styled-system/css';
import { Container } from '../editorial/primitives/Container';
import { Stack, listResetClassName } from '../editorial/primitives/Flow';
import { TextLink } from '../editorial/primitives/TextLink';
import { eyebrowMonoSm, noteMonoSm, spaceSection } from '../editorial/primitives/shared-styles';
import { PrivacyNotice } from './privacy-notice';
import type { PrivacyNoticeData } from './privacy/load';
import { PACKAGE_VERSION } from './version';

/**
 * Footer — the home page's COLOPHON (rebuilt for Issue #1266 round 3,
 * Proposal A).
 *
 * Proposal A (poster-plate): the bookend is a printed colophon —
 * a double-rule plate carrying the edition statement, the platform
 * imprint, and the index entries set as catalog lines. The page
 * closes the way a bound volume does: imprint, sources, license.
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

const ruleDouble = css({
	borderBlockStartWidth: '3px',
	borderBlockStartStyle: 'double',
	borderBlockStartColor: 'border.strong',
});

const colophonNo = css({
	...eyebrowMonoSm,
	margin: '0',
});

const editionMark = css({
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

const imprintName = css({
	margin: '0',
	marginBlockStart: '4',
	fontFamily: 'heading',
	fontSize: '2xl',
	color: 'text.default',
	fontWeight: '600',
	letterSpacing: '-0.02em',
});

const imprintMeta = css({
	...noteMonoSm,
	margin: '0',
	marginBlockStart: '2',
	color: 'text.muted',
});

const indexLabel = css({
	...eyebrowMonoSm,
	margin: '0',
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

const finisLine = css({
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
				<div className={ruleDouble} />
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
						<p className={colophonNo}>Colophon · SP.99</p>
						<span aria-hidden="true" className={editionMark}>
							FINIS
						</span>
					</div>
					<div
						className={css({
							display: 'flex',
							flexDirection: 'column',
						})}
					>
						<span className={indexLabel}>Imprint</span>
						<p className={imprintName}>my-web-2026</p>
						<p className={imprintMeta}>v{PACKAGE_VERSION} · MIT · set in the editorial voice</p>
					</div>
					<div
						className={css({
							display: 'flex',
							flexDirection: 'column',
						})}
					>
						<span className={indexLabel}>Index</span>
						<Stack as="ul" gap="2" className={indexList}>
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
				<p className={finisLine}>
					<span>Printed on the web · No. {PACKAGE_VERSION}</span>
					<span>Bound in markdown &amp; semantic tokens</span>
				</p>
				{privacyNotice ? <PrivacyNotice {...privacyNotice} /> : null}
			</Container>
		</footer>
	);
}

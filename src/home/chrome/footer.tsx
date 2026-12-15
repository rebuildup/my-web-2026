import { css, cx } from '../../../styled-system/css';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Container } from '../../editorial/primitives/layout/Container.tsx';
import { Stack, listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { eyebrowMonoSm, spaceSection } from '../../editorial/primitives/type/shared-styles.ts';
import type { PrivacyNoticeData } from '../privacy/load.ts';
import { PrivacyNotice } from '../privacy/notice.tsx';
import { PACKAGE_VERSION } from '../version.ts';

/**
 * Footer — fourth section of the home page.
 *
 * Hosts the platform metadata (Issue #287 — the Identity column
 * identifies the platform, not a person), the canonical source
 * link, and the in-site index entry points.
 *
 * Issue #496 — the privacy note is no longer written here. This
 * component used to assert 「匿名の Cookie」 / 「個人を特定しません」,
 * which the code contradicts: the cookie value is written to
 * `reactions.actor_id` in D1 and public page loads send a page_view to
 * a Google Analytics 4 property. The wording now renders from
 * `src/privacy/data-lifecycle.ts` through `<PrivacyNotice />`, so the
 * public claim and the implementation have one source and a test that
 * fails when they diverge.
 *
 * The footer follows the same single-column reading order as Home:
 * edition, platform metadata, index, then the privacy notice. The
 * `04` decoration is the closing mark after the page's opening identity.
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

export function Footer({ privacyNotice }: FooterProps) {
	return (
		<footer
			className={css({
				paddingBlock: spaceSection,
			})}
		>
			<Container>
				<Stack gap="10">
					<div
						className={css({
							display: 'flex',
							flexDirection: 'column',
						})}
					>
						<span aria-hidden="true" className={css(eyebrowMonoSm)}>
							04 — Edition
						</span>
						<span
							aria-hidden="true"
							className={css({
								marginBlockStart: '2',
								fontFamily: 'heading',
								fontSize: '4xl',
								fontWeight: '700',
								color: 'text.default',
								lineHeight: '1',
								letterSpacing: '-0.04em',
							})}
						>
							04
						</span>
					</div>
					<div
						className={css({
							display: 'flex',
							flexDirection: 'column',
						})}
					>
						<span className={css(eyebrowMonoSm)}>Platform</span>
						<p
							className={css({
								margin: '0',
								marginBlockStart: '2',
								fontFamily: 'heading',
								fontSize: '2xl',
								color: 'text.default',
								fontWeight: '600',
								letterSpacing: '-0.02em',
							})}
						>
							my-web-2026
						</p>
						<p
							className={css({
								margin: '0',
								marginBlockStart: '1',
								fontFamily: 'mono',
								fontSize: 'sm',
								color: 'text.muted',
							})}
						>
							v{PACKAGE_VERSION} · MIT
						</p>
					</div>
					<div
						className={css({
							display: 'flex',
							flexDirection: 'column',
						})}
					>
						<span className={css(eyebrowMonoSm)}>Index</span>
						<Stack
							as="ul"
							gap="2"
							className={cx(
								listResetClassName,
								css({
									marginBlockStart: '2',
									fontFamily: 'sans',
									fontSize: 'md',
								}),
							)}
						>
							<li>
								<TextLink
									href="https://github.com/rebuildup/my-web-2026"
									rel="noopener noreferrer"
									target="_blank"
								>
									Source
								</TextLink>
							</li>
							<li>
								<TextLink href="/portfolio">Portfolio</TextLink>
							</li>
						</Stack>
					</div>
				</Stack>
				{privacyNotice ? <PrivacyNotice {...privacyNotice} /> : null}
			</Container>
		</footer>
	);
}

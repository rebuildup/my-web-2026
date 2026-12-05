import { css } from '../../../styled-system/css';
import { focusRing } from '../../editorial/primitives/shared-styles';
import { PinnedArtifact } from '../../editorial/workshop';
import type { CanonLeadRow } from '../../editorial/workshop/canon';

/**
 * WorkshopLeadWorks — the home's canon lead works as the bench's
 * pinned job tickets (Issue #1266, goal §15).
 *
 * The settled publication design gives the home exactly THREE lead
 * works (MultiSlicer → 宇部高専祭 → 青春コンプレックス), in the
 * canon's order. Each ticket carries the work's own resolved cover,
 * the person's 担当, the medium/year record and the one-line canon
 * description; the whole ticket is the link into the detail page.
 * The ten-work enumeration belongs to `/portfolio`.
 */
export function WorkshopLeadWorks({ works }: { works: readonly CanonLeadRow[] }) {
	if (works.length === 0) return null;
	return (
		<div
			className={css({
				display: 'grid',
				gridTemplateColumns: { base: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
				gap: { base: '6', md: '5' },
				alignItems: 'start',
			})}
		>
			{works.map((work, index) => (
				<a
					key={work.slug}
					href={`/portfolio/${work.slug}`}
					data-testid="home-lead-work"
					data-slug={work.slug}
					className={css({
						display: 'block',
						minWidth: '0',
						color: 'inherit',
						textDecoration: 'none',
						_focusVisible: focusRing,
					})}
				>
					<PinnedArtifact
						fastener={index === 0 ? 'clip' : 'pin'}
						tone="paper"
						tilt={index === 0 ? -0.8 : index === 1 ? 0.7 : -0.4}
					>
						<p
							className={css({
								margin: '0',
								marginBlockEnd: '3',
								fontFamily: 'mono',
								fontSize: 'xs',
								letterSpacing: '0.08em',
								textTransform: 'uppercase',
								color: 'text.muted',
							})}
						>
							{`${work.mediumJa} / ${work.year}`}
						</p>
						<img
							src={work.coverUrl}
							alt={work.coverAlt}
							width={work.coverWidth ?? undefined}
							height={work.coverHeight ?? undefined}
							loading={index === 0 ? 'eager' : 'lazy'}
							decoding="async"
							className={css({
								display: 'block',
								width: '100%',
								height: 'auto',
								maxHeight: '220px',
								objectFit: 'contain',
								backgroundColor: 'bg.subtle',
							})}
						/>
						<h3
							className={css({
								margin: '0',
								marginBlockStart: '4',
								fontSize: 'lg',
								fontWeight: '700',
								lineHeight: '1.3',
								color: 'text.default',
							})}
						>
							{work.title}
						</h3>
						<p
							className={css({
								margin: '0',
								marginBlockStart: '2',
								fontFamily: 'mono',
								fontSize: 'xs',
								color: 'text.muted',
							})}
						>
							{`担当 ${work.roleJa}`}
						</p>
						<p
							lang="ja"
							className={css({
								margin: '0',
								marginBlockStart: '3',
								fontSize: 'sm',
								lineHeight: '1.6',
								color: 'text.default',
							})}
						>
							{work.descriptionJa}
						</p>
						<p
							className={css({
								margin: '0',
								marginBlockStart: '3',
								fontFamily: 'mono',
								fontSize: 'xs',
								color: 'text.muted',
							})}
						>
							{work.materialCaption}
						</p>
					</PinnedArtifact>
				</a>
			))}
		</div>
	);
}

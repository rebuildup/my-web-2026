import { css } from '../../../styled-system/css';
import { FieldActionLink, FigStamp, SpecimenFigure } from '../../editorial/field-notes';
import type { CanonLeadRow } from '../../editorial/field-notes/canon';
import type { HomeProfileWork } from './readme-works.ts';

/**
 * FieldLogMoreWork — the home's third lead work, mounted as the
 * notebook's second collected sheet (Issue #1266, goal §15).
 *
 * The settled publication design gives the home exactly THREE lead
 * works (MultiSlicer → 宇部高専祭 → 青春コンプレックス): the hero
 * spread carries the first two, this band carries the third. It is
 * NOT the ten-work selection band the pre-§15 home rendered — that
 * enumeration belongs to `/portfolio`.
 *
 * Rendered INSIDE the composer's `selected-works-heading` field
 * section (the section frame and the "see all" exit stay the
 * composer's); this component contributes the plate and the record.
 *
 * The video work's caption keeps the credit boundary: the person's
 * part is MV制作 (the record's own role); singing / mix / edit /
 * illustration belong to their credited owners and are named on the
 * work's detail path.
 */
export function FieldLogMoreWork({
	work,
	readmeWorks,
}: {
	work?: CanonLeadRow;
	readmeWorks?: readonly HomeProfileWork[];
}) {
	if (!work) return null;
	const additionalWorks = readmeWorks?.filter((entry) => entry.slug !== work.slug) ?? [];
	return (
		<div
			className={css({
				display: 'grid',
				gridTemplateColumns: { base: '1fr', lg: '1fr 1fr' },
				gap: { base: '6', lg: '10' },
				alignItems: 'center',
			})}
		>
			<SpecimenFigure
				fig="FIG.03"
				src={work.coverUrl}
				alt={work.coverAlt}
				width={work.coverWidth ?? undefined}
				height={work.coverHeight ?? undefined}
				caption={work.title}
				meta={`${work.year} / 担当 ${work.roleJa}`}
				href={`/portfolio/${work.slug}`}
				loading="lazy"
				annotation={work.materialCaption}
				plateScale="square"
				compact
				linkTestId="home-hero-more-work"
				linkData={{ slug: work.slug }}
			/>
			<div>
				<p
					className={css({
						margin: '0',
						display: 'inline-flex',
						alignItems: 'baseline',
						gap: '2',
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.08em',
						textTransform: 'uppercase',
						color: 'text.muted',
					})}
				>
					<span>{`${work.mediumJa} / ${work.roleJa}`}</span>
					<FigStamp fig="LOG.02" />
				</p>
				<h3
					lang="ja"
					className={css({
						margin: '0',
						marginBlockStart: '3',
						fontFamily: 'heading',
						fontSize: { base: '1.5rem', lg: '2rem' },
						fontWeight: '700',
						lineHeight: '1.25',
						color: 'text.default',
						textWrap: 'balance',
					})}
				>
					歌詞を、
					<br />
					映像として組み立てる。
				</h3>
				<p
					lang="ja"
					className={css({
						margin: '0',
						marginBlockStart: '3',
						fontFamily: 'sans',
						fontSize: 'md',
						lineHeight: '1.8',
						color: 'text.muted',
						maxWidth: '40em',
					})}
				>
					{work.descriptionJa}
					<br />
					担当は{work.roleJa}。歌唱・イラスト等のクレジットは作品詳細へ。
				</p>
				<div className={css({ marginBlockStart: '5' })}>
					<FieldActionLink
						href={`/portfolio/${work.slug}`}
						variant="secondary"
						data-testid="home-hero-more-detail"
					>
						MV制作を見る
					</FieldActionLink>
				</div>
			</div>
			{additionalWorks.length ? (
				<ul
					aria-label="作品のカバー画像"
					data-testid="home-profile-work-images"
					className={css({
						display: 'grid',
						gridTemplateColumns: {
							base: 'repeat(2, minmax(0, 1fr))',
							lg: 'repeat(4, minmax(0, 1fr))',
						},
						gap: { base: '4', lg: '5' },
						alignItems: 'start',
						gridColumn: '1 / -1',
						listStyleType: 'none',
						marginBlockStart: '8',
						marginBlockEnd: '0',
						marginInline: '0',
						paddingBlockStart: '5',
						paddingBlockEnd: '0',
						paddingInline: '0',
						borderBlockStartWidth: '1px',
						borderBlockStartStyle: 'solid',
						borderBlockStartColor: 'border.subtle',
					})}
				>
					{additionalWorks.map((entry) => (
						<li key={entry.slug} className={css({ minWidth: '0' })}>
							<SpecimenFigure
								fig={entry.fig}
								src={entry.src}
								alt={entry.alt}
								width={entry.width}
								height={entry.height}
								caption={entry.title}
								href={`/portfolio/${entry.slug}`}
								loading="lazy"
								plateScale="supporting"
								compact
								tape={false}
								rotate={0}
								linkData={{ slug: entry.slug }}
							/>
						</li>
					))}
				</ul>
			) : null}
		</div>
	);
}

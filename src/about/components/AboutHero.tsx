import { css, cx } from '../../../styled-system/css';
import { Container } from '../../editorial/primitives/Container';
import { EditorialIndex } from '../../editorial/primitives/EditorialIndex';
import { Grid, GridItem } from '../../editorial/primitives/Grid';
import { PageSection } from '../../editorial/primitives/PageSection';
import { eyebrowMonoXs, ledeSansLg, noteMonoSm } from '../../editorial/primitives/shared-styles';
import type { AboutPageData } from '../types';

/**
 * AboutHero — the `/about` entry composition (Issue #1340, epic #1266
 * wave 3; rebuilt for Issue #1266 round 3, Proposal A).
 *
 * Proposal A (poster-plate): the first view is a PROFILE POSTER —
 * the person's name set at display scale as bare typography (no
 * plate), the role/lead filed as marginalia at the right, and a
 * colophon folio band closing the poster with the contents index.
 * The name IS the page, not a heading among headings.
 *
 * Same obligations as before: a labelled `hero`-rhythm section,
 * the 12-track grid, `h1#about-hero-title` carrying the whole name,
 * honest degradation when `nameJa` / latin parts are absent.
 */

const NARRATIVE_ORDER = [
	'identity',
	'interests',
	'skills',
	'experience',
	'career',
	'current',
	'future',
] as const;

function NarrativeIndex() {
	return (
		<EditorialIndex
			ariaLabel="Sections"
			items={NARRATIVE_ORDER.map((step, index) => ({
				href: `#about-section-${step}`,
				number: String(index + 1).padStart(2, '0'),
				label: step,
			}))}
		/>
	);
}

const eyebrowClassName = css({
	...noteMonoSm,
	margin: '0',
	letterSpacing: '0.04em',
});

const nameJaClassName = css({
	display: 'block',
	margin: '0',
	fontFamily: 'heading',
	fontSize: 'clamp(2.75rem, 9vw, 6.5rem)',
	fontWeight: '700',
	lineHeight: '1.08',
	letterSpacing: '-0.02em',
	color: 'text.default',
});

const nameEnClassName = css({
	display: 'block',
	margin: '0',
	marginBlockStart: '4',
	fontFamily: 'heading',
	fontSize: '2xl',
	fontWeight: '700',
	lineHeight: '1.2',
	letterSpacing: '-0.02em',
	color: 'text.default',
});

const plateTag = css({
	...noteMonoSm,
	position: 'absolute',
	top: '5',
	insetInlineEnd: '5',
	letterSpacing: '0.18em',
});

const captionClassName = css({
	...ledeSansLg,
	margin: '0',
	marginBlockStart: '8',
	paddingBlockStart: '6',
	borderTopWidth: '1px',
	borderTopStyle: 'solid',
	borderTopColor: 'border.subtle',
	textWrap: 'pretty',
});

const proseClassName = css({
	margin: '0',
	marginBlockStart: '4',
	fontFamily: 'sans',
	fontSize: 'md',
	lineHeight: '1.6',
	color: 'text.muted',
});

const asideLabelClassName = css({
	...eyebrowMonoXs,
	margin: '0',
	letterSpacing: '0.08em',
});

export function AboutHero({ identity }: { identity: AboutPageData['identity'] }) {
	const { firstName, lastName, nameJa } = identity;
	const enName = firstName && lastName ? `${firstName} ${lastName}` : null;
	return (
		<PageSection rhythm="hero" tone="raised" labelledBy="about-hero-title">
			<Container>
				<Grid template="12" gap="6" columnGap={{ base: '4', lg: '6' }}>
					<GridItem span={{ base: 12, lg: 8 }} className={css({ minWidth: '0' })}>
						<p className={eyebrowClassName}>/about · profile</p>
						{/* SP.00 — the profile poster: the name set as the
					    page's display typography, not inside a plate. The
					    identity fields hang as marginalia at the right. */}
						<h1 id="about-hero-title" className={css({ margin: '0', marginBlockStart: '6' })}>
							<span className={nameJaClassName} lang={nameJa ? 'ja' : undefined}>
								{nameJa ?? identity.name}
							</span>
							{enName ? (
								<span className={nameEnClassName} lang="en">
									{enName}
								</span>
							) : null}
						</h1>
					</GridItem>
					<GridItem
						span={{ base: 12, lg: 4 }}
						start={{ base: 1, lg: 9 }}
						className={css({ alignSelf: 'end', minWidth: '0' })}
					>
						<p className={captionClassName}>{identity.role}</p>
						<p lang="ja" className={proseClassName}>
							{identity.lead}
						</p>
						{identity.secondary ? (
							<p lang="ja" className={proseClassName}>
								{identity.secondary}
							</p>
						) : null}
					</GridItem>
				</Grid>
				{/* The colophon folio: plate tag and contents hung on one
			    ruled band closing the poster. */}
				<div
					className={css({
						display: 'flex',
						flexWrap: 'wrap',
						justifyContent: 'space-between',
						alignItems: 'baseline',
						gap: '4',
						marginBlockStart: '10',
						paddingBlockStart: '5',
						borderTopWidth: '3px',
						borderTopStyle: 'solid',
						borderTopColor: 'border.strong',
					})}
				>
					<span className={cx(plateTag, css({ position: 'static' }))}>SP.00 / PROFILE POSTER</span>
					<div>
						<p className={asideLabelClassName}>Contents</p>
						<div className={css({ marginBlockStart: '3' })}>
							<NarrativeIndex />
						</div>
					</div>
				</div>
			</Container>
		</PageSection>
	);
}

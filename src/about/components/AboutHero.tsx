import { css, cx } from '../../../styled-system/css';
import { Container } from '../../editorial/primitives/Container';
import { EditorialIndex } from '../../editorial/primitives/EditorialIndex';
import { Grid, GridItem } from '../../editorial/primitives/Grid';
import { PageSection } from '../../editorial/primitives/PageSection';
import { eyebrowMonoXs, ledeSansLg, noteMonoSm } from '../../editorial/primitives/shared-styles';
import { DidacticLabel } from '../../editorial/venue/floor-plan';
import type { AboutPageData } from '../types';

/**
 * AboutHero — the `/about` entry composition (Issue #1340, epic #1266
 * wave 3; rebuilt for Issue #1266 round 3, Proposal C).
 *
 * Proposal C (the-venue): the first view is the building's NAME WALL —
 * the person's name installed at display scale as the wall piece,
 * its didactic label carrying role/lead/material, and the narrative
 * index hung beside it as the floor's room directory. You enter the
 * building and the first thing on the wall is who runs it.
 *
 * Same obligations: labelled `hero`-rhythm section, the 12-track
 * grid, `h1#about-hero-title` carrying the whole name, honest
 * degradation when `nameJa` / latin parts are absent.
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
	fontFamily: 'mono',
	fontSize: 'xl',
	fontWeight: '400',
	letterSpacing: '0.14em',
	textTransform: 'uppercase',
	lineHeight: '1.3',
	color: 'text.muted',
});

const wall = css({
	borderTopWidth: '10px',
	borderTopStyle: 'solid',
	borderTopColor: 'border.strong',
	paddingBlockStart: '8',
});

const vitrine = css({
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	background: 'bg.surface',
});

const roleClassName = css({
	...ledeSansLg,
	margin: '0',
	textWrap: 'pretty',
});

const proseClassName = css({
	margin: '0',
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
					<GridItem span={{ base: 12, lg: 7 }} className={css({ minWidth: '0' })}>
						<p className={eyebrowClassName}>/about · THE NAME WALL</p>
						{/* W.00 — the wall piece: the name hung at display
						    scale under the picture rail, its didactic
						    label carrying the work's facts. */}
						<div className={wall}>
							<h1 id="about-hero-title" className={css({ margin: '0' })}>
								<span className={nameJaClassName} lang={nameJa ? 'ja' : undefined}>
									{nameJa ?? identity.name}
								</span>
								{enName ? (
									<span className={nameEnClassName} lang="en">
										{enName}
									</span>
								) : null}
							</h1>
							<div className={cx(vitrine, css({ marginBlockStart: '8' }))}>
								<DidacticLabel
									title={enName ?? identity.name}
									meta={identity.role}
									index="WALL PIECE — WHO RUNS THIS PLACE"
								/>
								<div className={css({ padding: '5' })}>
									<p className={roleClassName}>{identity.role}</p>
									<p lang="ja" className={cx(proseClassName, css({ marginBlockStart: '3' }))}>
										{identity.lead}
									</p>
									{identity.secondary ? (
										<p lang="ja" className={cx(proseClassName, css({ marginBlockStart: '3' }))}>
											{identity.secondary}
										</p>
									) : null}
								</div>
							</div>
						</div>
					</GridItem>
					<GridItem
						span={{ base: 12, lg: 4 }}
						start={{ base: 1, lg: 10 }}
						className={css({ alignSelf: 'end', minWidth: '0' })}
					>
						<p className={asideLabelClassName}>Floor directory</p>
						<div className={css({ marginBlockStart: '3' })}>
							<NarrativeIndex />
						</div>
					</GridItem>
				</Grid>
			</Container>
		</PageSection>
	);
}

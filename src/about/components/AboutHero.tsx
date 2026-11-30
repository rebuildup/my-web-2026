import { css } from '../../../styled-system/css';
import { Container } from '../../editorial/primitives/Container';
import { EditorialIndex } from '../../editorial/primitives/EditorialIndex';
import { Grid, GridItem } from '../../editorial/primitives/Grid';
import { PageSection } from '../../editorial/primitives/PageSection';
import {
	eyebrowMonoXs,
	ledeSansLg,
	noteMonoSm,
} from '../../editorial/primitives/shared-styles';
import type { AboutPageData } from '../types';

/**
 * AboutHero — the `/about` entry composition (Issue #1340, epic #1266
 * wave 3; rebuilt for Issue #1266 round 3, Proposal A).
 *
 * Proposal A (poster-plate): the first view is a SPECIMEN PLATE —
 * the person's name printed at display scale inside a bordered
 * plate with a colophon tag, the role/lead set as the plate's
 * caption, and the narrative index hung beside it as the contents
 * table. The name is the plate's subject, not a heading among
 * headings.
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

const plate = css({
	position: 'relative',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.strong',
	background: 'bg.surface',
	padding: { base: '8', lg: '12' },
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
					<GridItem span={{ base: 12, lg: 7 }} className={css({ minWidth: '0' })}>
						<p className={eyebrowClassName}>/about · profile</p>
						{/* SP.00 — the specimen plate: the name printed
						    inside a bordered plate with its colophon tag. */}
						<div className={plate}>
							<span className={plateTag}>SP.00 / PROFILE PLATE</span>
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
							<p className={captionClassName}>{identity.role}</p>
							<p lang="ja" className={proseClassName}>
								{identity.lead}
							</p>
							{identity.secondary ? (
								<p lang="ja" className={proseClassName}>
									{identity.secondary}
								</p>
							) : null}
						</div>
					</GridItem>
					<GridItem
						span={{ base: 12, lg: 4 }}
						start={{ base: 1, lg: 10 }}
						className={css({ alignSelf: 'end', minWidth: '0' })}
					>
						<p className={asideLabelClassName}>Contents</p>
						<div className={css({ marginBlockStart: '3' })}>
							<NarrativeIndex />
						</div>
					</GridItem>
				</Grid>
			</Container>
		</PageSection>
	);
}

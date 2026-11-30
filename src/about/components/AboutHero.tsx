import { css, cx } from '../../../styled-system/css';
import { Container } from '../../editorial/primitives/Container';
import { EditorialIndex } from '../../editorial/primitives/EditorialIndex';
import { Grid, GridItem } from '../../editorial/primitives/Grid';
import { PageSection } from '../../editorial/primitives/PageSection';
import { eyebrowMonoXs, ledeSansLg, noteMonoSm } from '../../editorial/primitives/shared-styles';
import type { AboutPageData } from '../types';

/**
 * AboutHero — the `/about` entry composition (Issue #1340, epic #1266
 * wave 3; rebuilt for Issue #1266 round 3, Proposal B).
 *
 * Proposal B (field-ledger): the first view is a FIELD DOSSIER —
 * the person's record card: name set as the log's subject line,
 * role/lead logged as spec rows on the instrument panel, and the
 * narrative index printed as the survey's station list. The page
 * reads as a measurement record of a person, not a poster.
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
	fontSize: 'clamp(2.5rem, 8vw, 5.5rem)',
	fontWeight: '700',
	lineHeight: '1.1',
	letterSpacing: '-0.02em',
	color: 'text.default',
});

const nameEnClassName = css({
	display: 'block',
	margin: '0',
	marginBlockStart: '3',
	fontFamily: 'mono',
	fontSize: 'lg',
	fontWeight: '700',
	letterSpacing: '0.04em',
	lineHeight: '1.3',
	color: 'text.muted',
});

const sheetTag = css({
	...noteMonoSm,
	position: 'absolute',
	top: '5',
	insetInlineEnd: '5',
	letterSpacing: '0.18em',
});

const dossier = css({
	position: 'relative',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.strong',
	background: 'bg.surface',
});

const specRow = css({
	display: 'grid',
	gridTemplateColumns: { base: '6rem 1fr', lg: '8rem 1fr' },
	gap: '4',
	paddingBlock: '3',
	borderTopWidth: '1px',
	borderTopStyle: 'solid',
	borderTopColor: 'border.subtle',
});

const specKey = css({
	...noteMonoSm,
	margin: '0',
	color: 'text.muted',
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

const readout = css({
	fontFamily: 'mono',
	fontVariantNumeric: 'tabular-nums',
	fontWeight: '700',
	lineHeight: '1',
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
						<p className={eyebrowClassName}>/about · FIELD RECORD</p>
						{/* SHT.00 — the dossier: name as the record's
						    subject line, role/lead as spec rows. */}
						<div className={dossier}>
							<span className={sheetTag}>SHT.00 / DOSSIER</span>
							<div className={css({ padding: { base: '8', lg: '10' } })}>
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
								<dl className={css({ margin: '8 0 0' })}>
									<div className={specRow}>
										<dt className={specKey}>ROLE</dt>
										<dd className={roleClassName}>{identity.role}</dd>
									</div>
									<div className={specRow}>
										<dt className={specKey}>LEAD</dt>
										<dd className={proseClassName} lang="ja">
											{identity.lead}
										</dd>
									</div>
									{identity.secondary ? (
										<div className={specRow}>
											<dt className={specKey}>NOTE</dt>
											<dd className={proseClassName} lang="ja">
												{identity.secondary}
											</dd>
										</div>
									) : null}
								</dl>
								<p
									className={cx(
										readout,
										css({ ...noteMonoSm, margin: '6 0 0', color: 'text.muted' }),
									)}
								>
									READOUT — {NARRATIVE_ORDER.length} STATIONS LOGGED
								</p>
							</div>
						</div>
					</GridItem>
					<GridItem
						span={{ base: 12, lg: 4 }}
						start={{ base: 1, lg: 10 }}
						className={css({ alignSelf: 'end', minWidth: '0' })}
					>
						<p className={asideLabelClassName}>Stations</p>
						<div className={css({ marginBlockStart: '3' })}>
							<NarrativeIndex />
						</div>
					</GridItem>
				</Grid>
			</Container>
		</PageSection>
	);
}

import { css, cx } from '../../../styled-system/css';
import { Container } from '../../editorial/primitives/Container';
import { EditorialIndex } from '../../editorial/primitives/EditorialIndex';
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
	'experience',
	'career',
	'skills',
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
				{/* SHT.00 runs full measure: the dossier is the record
				    sheet itself — subject line, spec table, station
				    index filed as the sheet's table of contents. */}
				<p className={eyebrowClassName}>/about · FIELD RECORD</p>
				<div className={css({ marginBlockStart: '4' })}>
					{/* SHT.00 — the dossier: name as the record's
						    subject line, role/lead as spec rows. */}
					<div className={dossier}>
						<div
							className={css({
								display: 'flex',
								justifyContent: 'space-between',
								alignItems: 'baseline',
								gap: '4',
								padding: '3 5',
								borderBottomWidth: '1px',
								borderBottomStyle: 'solid',
								borderBottomColor: 'border.subtle',
							})}
						>
							<span className={sheetTag}>SHT.00 / DOSSIER</span>
							<span className={css({ ...noteMonoSm, color: 'text.muted' })}>
								SUBJECT — PERSONNEL RECORD · PAGE 1/1
							</span>
						</div>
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
									css({
										...noteMonoSm,
										margin: '6 0 0',
										paddingBlockStart: '4',
										borderTopWidth: '1px',
										borderTopStyle: 'solid',
										borderTopColor: 'border.subtle',
										color: 'text.muted',
									}),
								)}
							>
								READOUT — {NARRATIVE_ORDER.length} STATIONS LOGGED
							</p>
						</div>
					</div>
				</div>
				<div className={css({ marginBlockStart: '8' })}>
					{/* The station index is filed as a register plate —
					    column heads and a heavy foot rule make it read as
					    the survey's table of contents, not a bare list. */}
					<div
						className={css({
							borderWidth: '1px',
							borderStyle: 'solid',
							borderColor: 'border.strong',
							background: 'bg.surface',
						})}
					>
						<div
							className={css({
								display: 'flex',
								justifyContent: 'space-between',
								alignItems: 'baseline',
								padding: '3 5',
								borderBottomWidth: '1px',
								borderBottomStyle: 'solid',
								borderBottomColor: 'border.strong',
							})}
						>
							<span className={asideLabelClassName}>Stations</span>
							<span className={css({ ...noteMonoSm, color: 'text.muted' })}>
								{NARRATIVE_ORDER.length} ENTRIES
							</span>
						</div>
						<div className={css({ paddingInline: '5' })}>
							<NarrativeIndex />
						</div>
						<div
							className={css({
								display: 'flex',
								justifyContent: 'space-between',
								alignItems: 'baseline',
								gap: '4',
								padding: '3 5',
								borderTopWidth: '1px',
								borderTopStyle: 'solid',
								borderTopColor: 'border.subtle',
							})}
						>
							<span className={css({ ...noteMonoSm, color: 'text.muted' })}>
								INDEX — SECTION REGISTRY
							</span>
							<span className={css({ ...noteMonoSm, color: 'text.muted' })}>
								SHT.01 / TABLE OF CONTENTS
							</span>
						</div>
					</div>
				</div>
			</Container>
		</PageSection>
	);
}

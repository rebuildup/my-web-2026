import { css, cx } from '../../../styled-system/css';
import { Container } from '../../editorial/primitives/Container';
import { EditorialIndex } from '../../editorial/primitives/EditorialIndex';
import { listResetClassName } from '../../editorial/primitives/Flow';
import { Grid, GridItem } from '../../editorial/primitives/Grid';
import { PageSection } from '../../editorial/primitives/PageSection';
import { eyebrowMonoXs, ledeSansLg, noteMonoSm } from '../../editorial/primitives/shared-styles';
import { PinnedArtifact } from '../../editorial/workshop';
import { PortfolioMediaFigure } from '../../portfolio/components/PortfolioMedia';
import type { PortfolioMedia, PortfolioProject } from '../../portfolio/schema';
import type { AboutPageData } from '../types';

/**
 * AboutHero — the `/about` entry composition (Issue #1340, epic #1266
 * wave 3, `docs/visual/hero-protagonist-vocabulary.md` §3.4).
 *
 * The page's protagonist is the PERSON, so the first view is a
 * poster, not a statement: the Japanese name is set at display scale
 * — larger than the shared `pageTitleFlush` step, via a `clamp()`
 * the token scale does not carry because a poster is allowed to
 * exceed the body measure's type ladder — with the latin name as
 * its smaller second line, the role as the lead, and the narrative
 * index kept as the right column it already was.
 *
 * Deliberately NOT `PageHero`: the shared primitive's
 * eyebrow → title → lede → aside syntax is exactly the uniform
 * entry this wave removes. This composition keeps the same
 * obligations (a labelled `hero`-rhythm section, the 12-track
 * grid, the page's own index in the right column) while the name
 * itself — not a description of the name — is the image.
 *
 * The `nameJa` field (`src/about/types.ts`) supplies the Japanese
 * half; `firstName`/`lastName` supply the latin line. Both are
 * optional in the snapshot, so every piece degrades honestly: no
 * `nameJa` → the bilingual `name` takes the display step; no latin
 * parts → the EN line is omitted rather than guessed.
 */

/**
 * The narrative order the hero rail names (Issue #823).
 *
 * The separators between the steps are DRAWN, not typed: the `→`
 * is a Material Symbols glyph, so the rail carries no `→`
 * character in the text layer any more (the rail itself is
 * `aria-hidden`, so the sequence stays a visual cue).
 */
const NARRATIVE_ORDER = [
	'identity',
	'interests',
	'experience',
	'skills',
	'career',
	'current',
	'future',
] as const;

/**
 * The narrative index — the page's own seven sections, in order.
 *
 * Issue #1163 — the index used to be one wrapped mono line in the
 * left column: unreadable, and the right half of the entry stayed
 * empty. It is now the hero's right column, one row per section, and
 * each row links to its section, so the index is a way into the page
 * rather than a caption.
 */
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

/* The page eyebrow / aside label reuse the shared mono bases
   (`noteMonoSm`, `eyebrowMonoXs`) plus the margin and tracking the
   hero rail needs — the same computed style `PageHero` keeps
   privately, without re-declaring the literal (C-7). */
const eyebrowClassName = css({
	...noteMonoSm,
	margin: '0',
	letterSpacing: '0.04em',
});

/**
 * The poster name. `clamp()` is deliberate: the display step is a
 * function of the viewport, not a fifth token — a poster sets type
 * against the measure it lives in. 9vw keeps four JA glyphs inside
 * the 7/12 column at every breakpoint above `base`; the floor keeps
 * the phone from shrinking into caption size.
 */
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

const roleClassName = css({
	...ledeSansLg,
	margin: '0',
	marginBlockStart: '6',
	textWrap: 'pretty',
});

const proseClassName = css({
	margin: '0',
	marginBlockStart: '4',
	fontFamily: 'sans',
	fontSize: 'md',
	lineHeight: '1.6',
	// Issue #1266 vision review — the self-introduction is the page's
	// own voice, not a caption; muted sank it into the raised plate
	// in the dark appearance. Body copy reads in default ink.
	color: 'text.default',
});

const asideLabelClassName = css({
	...eyebrowMonoXs,
	margin: '0',
	// Issue #1266 vision review — same legibility floor as the index
	// rows it introduces: `xs` read as dust beside the display name.
	fontSize: 'sm',
	letterSpacing: '0.08em',
});

/**
 * The poster's proof rail (Issue #1266 design-fix) — the person is
 * introduced, then the CONCRETE work is one glance away: the same
 * experience covers the body section exhibits, pinned as small
 * prints under the lead so the hero's person-image connects to
 * what they actually build instead of ending at prose. Covers
 * without a composed URL are skipped; a project with no usable
 * cover contributes no slot rather than an empty frame.
 */
function WorkRail({ works }: { works: readonly PortfolioProject[] }) {
	const rail: { project: PortfolioProject; cover: PortfolioMedia }[] = [];
	for (const project of works) {
		const cover = project.media.find((m) => m.isCover) ?? project.media[0] ?? null;
		if (cover !== null && cover.url !== null) rail.push({ project, cover });
		if (rail.length >= 4) break;
	}
	if (rail.length === 0) return null;
	return (
		<div className={css({ marginBlockStart: '8' })}>
			<p className={eyebrowClassName}>Selected work</p>
			<ul
				className={cx(
					listResetClassName,
					css({
						display: 'flex',
						flexWrap: 'wrap',
						gap: '4',
						marginBlockStart: '3',
					}),
				)}
			>
				{rail.map(({ project, cover }, index) => (
					<li key={project.id} className={css({ minWidth: '0' })}>
						<a
							href={`/portfolio/${project.slug}`}
							aria-label={`${project.title} — /portfolio/${project.slug}`}
							className={css({
								display: 'flex',
								flexDirection: 'column',
								gap: '2',
								width: { base: '7rem', sm: '8rem' },
								textDecoration: 'none',
								_focusVisible: {
									outline: '2px solid {colors.border.focus}',
									outlineOffset: '4px',
									borderRadius: '6px',
								},
							})}
						>
							<PortfolioMediaFigure
								media={cover}
								loading={index === 0 ? 'eager' : 'lazy'}
								frameAspectRatio="4 / 3"
							/>
							<span
								className={css({
									fontFamily: 'mono',
									fontSize: 'xs',
									letterSpacing: '0.04em',
									color: 'text.muted',
								})}
							>
								{project.title}
							</span>
						</a>
					</li>
				))}
			</ul>
		</div>
	);
}

export function AboutHero({
	identity,
	works = [],
}: {
	identity: AboutPageData['identity'];
	works?: readonly PortfolioProject[];
}) {
	const { firstName, lastName, nameJa } = identity;
	const enName = firstName && lastName ? `${firstName} ${lastName}` : null;
	return (
		/* `tone="raised"` — the poster sits on a lifted plate so the
		   first view reads as an object, not as more page ground. The
		   monochrome ladder keeps the section tones honest (no hue). */
		<PageSection
			rhythm="hero"
			hero="statement"
			tone="raised"
			labelledBy="about-hero-title"
			className={css({
				// The taped index card's `top-right` strip hangs ~36px
				// past the card's right edge; while the card sits in
				// the last grid column on narrow viewports that strip
				// lands outside the viewport and would widen the
				// document (SC 1.4.10). Clipping at the section edge —
				// the viewport edge — keeps the tape wherever it fits
				// and simply trims it where it does not, instead of
				// letting it push the page sideways.
				overflowX: 'clip',
			})}
		>
			<Container>
				<Grid template="12" gap="6" columnGap={{ base: '4', lg: '6' }}>
					<GridItem span={{ base: 12, lg: 7 }} className={css({ minWidth: '0' })}>
						<p className={eyebrowClassName}>/about · profile</p>
						{/* The `<h1>` carries the whole name — the JA display
						    line and the latin line — so a screen reader hears
						    the full identity at the page's title, same
						    contract the shared PageHero keeps. */}
						<h1 id="about-hero-title" className={css({ marginBlockStart: '4' })}>
							<span className={nameJaClassName} lang={nameJa ? 'ja' : undefined}>
								{nameJa ?? identity.name}
							</span>
							{enName ? (
								<span className={nameEnClassName} lang="en">
									{enName}
								</span>
							) : null}
						</h1>
						<p className={roleClassName}>{identity.role}</p>
						<p lang="ja" className={proseClassName}>
							{identity.lead}
						</p>
						{identity.secondary ? (
							<p lang="ja" className={proseClassName}>
								{identity.secondary}
							</p>
						) : null}
						{/* Issue #1266 design-fix — the poster's proof
						    rail: the person's concrete work, one glance
						    under the lead, so the hero connects to the
						    03 — Experience section below. */}
						<WorkRail works={works} />
					</GridItem>
					<GridItem
						span={{ base: 12, lg: 4 }}
						start={{ base: 1, lg: 10 }}
						className={css({ alignSelf: 'end', minWidth: '0' })}
					>
						<p className={asideLabelClassName}>Narrative</p>
						<div className={css({ marginBlockStart: '3' })}>
							{/* Issue #1266 vision review — the index is the
							    page's table of contents; pinning it as a
							    paper note carries the workshop vocabulary
							    into the profile page AND puts the muted ink
							    on paper, where `WORKSHOP_INK_REBINDS` keeps
							    it readable in both appearances.
							    Round-3 review: the default top-left tape
							    reaches ~31px above the card and covered
							    the "Narrative" label's first characters;
							    `top-right` keeps the strip on clear bench
							    (the label sits at the column's left). */}
							<PinnedArtifact fastener="tape" edge="top-right" tilt={-1.4}>
								<NarrativeIndex />
							</PinnedArtifact>
						</div>
					</GridItem>
				</Grid>
			</Container>
		</PageSection>
	);
}

import { createFileRoute } from '@tanstack/react-router';
import { css } from '../../styled-system/css';
import { PublicNav } from '../editorial/nav';
import { spatialActorTrail } from '../editorial/primitives/shared-styles';
import {
	GrainOverlay,
	MeltyActor,
	SpatialRail,
	SpatialReveal,
	SpatialSection,
	SpatialStage,
	SpatialTicker,
} from '../editorial/spatial';
import { DesignSystemPage } from './design-system/DesignSystemPage';
import { getDesignSystemTokenData } from './design-system/tokens';

/**
 * `/design-system` — editorial design-system showcase page (Issue #181, Issue #199).
 *
 * Sits at `src/routes/design-system.tsx` per the TanStack Start file-route
 * convention (the colocated `src/routes/design-system/` directory holds
 * the page composition + section components and does not collide with
 * the auto-router because only `*.tsx` files at the routes root become
 * routes — subdirectory files are inert).
 *
 * The route is a thin shell: it owns the head metadata and delegates
 * rendering to `DesignSystemPage`. The page consumes only the editorial
 * visual language — semantic tokens, `Container`, `SectionHeading`,
 * `Badge` — and never reaches into raw color literals or feature code.
 *
 * Section order is documented in `DesignSystemPage.tsx` and matches
 * `src/editorial/colors.md` §"accent.* token roles" so the page reads
 * as a verifiable companion to that guide.
 *
 * The route owns a loader (Issue #812): the colour section renders the
 * RESOLVED hex pairs of the semantic tokens, and resolving them in the
 * browser meant shipping the whole raw palette plus the whole semantic
 * layer in this route's chunk to display 24 pairs. The loader resolves
 * them on the server (`./design-system/tokens`) and hands the pairs to
 * the page as props; the rendered result is identical.
 *
 * Chrome convention (Issue #199). The `<PublicNav />` is rendered
 * here explicitly (rather than mounted at the `__root` level) so the
 * showcase page stays a self-contained surface — see
 * `src/routes/about.tsx` for the rationale. `<Breadcrumbs />` is
 * intentionally NOT rendered here: `/design-system` is in
 * `SUPPRESS_BREADCRUMB_LEAF_IDS` (it is a top-level storybook-style
 * entry, not part of the editorial IA), and `<Breadcrumbs />` would
 * return `null` for that leaf anyway.
 */
export const Route = createFileRoute('/design-system')({
	loader: () => getDesignSystemTokenData(),
	head: () => ({
		meta: [
			{ charSet: 'utf-8' },
			{ name: 'viewport', content: 'width=device-width, initial-scale=1' },
			{ title: 'Design System — rebuildup.dev' },
			{
				name: 'description',
				content:
					'Editorial visual language showcase — semantic tokens, typography scale, spacing scale, surface treatments, interactive states, status marks and category accents.',
			},
			{ property: 'og:type', content: 'website' },
			{ property: 'og:title', content: 'Design System — rebuildup.dev' },
			{
				property: 'og:description',
				content:
					'Editorial visual language showcase — semantic tokens, typography scale, spacing scale, surface treatments, interactive states, status marks and category accents.',
			},
			{ property: 'og:url', content: 'https://rebuildup.dev/design-system' },
		],
		links: [{ rel: 'canonical', href: 'https://rebuildup.dev/design-system' }],
	}),
	component: DesignSystemRoute,
});

function DesignSystemRoute() {
	const tokenData = Route.useLoaderData();
	// Issue #1392 — the wave-4 spatial frame wraps the showcase:
	// the token ledger stays the protagonist and the grammar adds
	// the Y.xx spine station, the token-path ticker, the Melty
	// traverse and the reveal entrance. Paths come from the same
	// server-resolved `tokenData` the page renders.
	const tickerItems = tokenData.ledger.map((pair) => pair.path).slice(0, 24);
	return (
		<>
			<PublicNav />
			<SpatialStage interior>
				<SpatialRail />
				<GrainOverlay />
				<SpatialSection
					station={{ code: 'Y.00', label: 'TOKENS', no: `/ ${tokenData.ledger.length}` }}
					className={css({ position: 'relative' })}
				>
					<SpatialReveal>
						<DesignSystemPage tokenData={tokenData} />
					</SpatialReveal>
					<MeltyActor
						schedule={[
							{ until: 0.5, strip: 'look' },
							{ until: 1, strip: 'wave' },
						]}
						width={100}
						height={109}
						className={css(spatialActorTrail)}
					/>
				</SpatialSection>
				{tickerItems.length > 0 ? (
					<SpatialTicker items={tickerItems} label="LEDGER — SEMANTIC TOKENS" />
				) : null}
			</SpatialStage>
		</>
	);
}

import { createFileRoute } from '@tanstack/react-router';
import { css } from '../../styled-system/css';
import { PublicNav } from '../editorial/nav';
import { BreadcrumbJsonLd, Breadcrumbs } from '../editorial/nav/Breadcrumbs';
import { breadcrumbsChrome } from '../editorial/nav/Breadcrumbs.styles';
import { Container } from '../editorial/primitives/Container';
import { spatialActorReference } from '../editorial/primitives/shared-styles';
import {
	GrainOverlay,
	MeltyActor,
	SpatialRail,
	SpatialReveal,
	SpatialSection,
	SpatialStage,
	SpatialTicker,
} from '../editorial/spatial';
import { PrivacyNoticeCompact } from '../home/privacy-notice-compact';
import { getCompactPrivacyNotice } from '../home/privacy/load';
import { getHomeReactions } from '../home/public';
import { ReactionsWidget } from '../home/reactions/widget';
import { DotfilesIntroductionPage, getDotfilesIntroduction } from '../projects';

/**
 * `/projects/dotfiles` — public introduction to `rebuildup/dotfiles`
 * (Issue #621).
 *
 * The loader runs on the Worker at request time but reads only a
 * committed JSON snapshot: no binding, no outbound request, no
 * server function. The sync that refreshes the snapshot is a
 * separate offline job, so the page's cost is the same as any
 * static route.
 *
 * `Date.now()` is evaluated here, once, so SSR and hydration agree
 * on the freshness state for the request.
 */
export const DOTFILES_REACTIONS_TARGET = 'projects-dotfiles';

export const Route = createFileRoute('/projects/dotfiles')({
	loader: async () => {
		const view = getDotfilesIntroduction(Date.now());
		const [reactions, privacyNotice] = await Promise.all([
			getHomeReactions({ data: { target: DOTFILES_REACTIONS_TARGET } }),
			// Issue #370 — compact data-notice pointer for the reaction
			// surface below (see `src/routes/about.tsx`).
			getCompactPrivacyNotice(),
		]);
		return { view, reactions, privacyNotice };
	},
	head: () => {
		const title = 'dotfiles — rebuildup.dev';
		const description =
			'開発マシンのユーザー設定、エージェント共通設定の固定、Infisical を介した実行時 secret 注入を担う rebuildup/dotfiles の公開紹介。OS とパッケージの provisioning を担う pc-setup との境界も説明します。';
		const url = 'https://rebuildup.dev/projects/dotfiles';
		return {
			meta: [
				{ charSet: 'utf-8' },
				{ name: 'viewport', content: 'width=device-width, initial-scale=1' },
				{ title },
				{ name: 'description', content: description },
				{ property: 'og:type', content: 'website' },
				{ property: 'og:title', content: title },
				{ property: 'og:description', content: description },
				{ property: 'og:url', content: url },
			],
			links: [{ rel: 'canonical', href: url }],
		};
	},
	component: ProjectsDotfilesRoute,
});

function ProjectsDotfilesRoute() {
	const { view, reactions, privacyNotice } = Route.useLoaderData();
	// Issue #1392 — the wave-4 spatial frame wraps the introduction:
	// the snapshot stays the protagonist and the grammar adds the
	// F.xx spine station, the section ticker, the Melty traverse
	// and the reveal entrance. Headings come from the same
	// validated snapshot the page renders.
	const tickerItems =
		view.snapshot?.availability === 'public'
			? view.snapshot.introduction.sections.map((section) => section.heading).slice(0, 24)
			: [];
	return (
		<>
			<PublicNav />
			<Breadcrumbs className={breadcrumbsChrome} />
			<BreadcrumbJsonLd />
			<SpatialStage interior>
				<SpatialRail />
				<GrainOverlay />
				<SpatialSection
					station={{ code: 'F.00', label: 'DOTFILES', no: '/ INTRODUCTION' }}
					className={css({ position: 'relative' })}
				>
					<SpatialReveal>
						<DotfilesIntroductionPage view={view} />
					</SpatialReveal>
					<MeltyActor
						schedule={[
							{ until: 0.5, strip: 'run-right' },
							{ until: 1, strip: 'idle' },
						]}
						width={100}
						height={109}
						className={css(spatialActorReference)}
					/>
				</SpatialSection>
				{tickerItems.length > 0 ? (
					<SpatialTicker items={tickerItems} label="SECTIONS — VERIFIED SNAPSHOT" />
				) : null}
			</SpatialStage>
			<ReactionsWidget data={reactions} />
			{/* Issue #1298 — same closing treatment as /contact and
			    /tools: the privacy pointer is one muted line, not a
			    padded legal band after the provenance section. */}
			<div className={css({ paddingBlock: '8' })}>
				<Container>
					<PrivacyNoticeCompact {...privacyNotice} bare />
				</Container>
			</div>
		</>
	);
}

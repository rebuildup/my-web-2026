import { createFileRoute } from '@tanstack/react-router';
import { css } from '../../styled-system/css';
import { FieldLog } from '../editorial/field-notes';
import { PublicNav } from '../editorial/menu';
import { breadcrumbsChrome } from '../editorial/menu/Breadcrumbs.styles.ts';
import { BreadcrumbJsonLd, Breadcrumbs } from '../editorial/menu/Breadcrumbs.tsx';
import { Container } from '../editorial/primitives/layout/Container.tsx';
import { PrivacyNoticeCompact } from '../home/privacy/compact.tsx';
import { getCompactPrivacyNotice } from '../home/privacy/load';
import { getHomeReactions } from '../home/public';
import { ReactionsWidget } from '../home/reactions/widget';
import { DotfilesIntroductionPage } from '../projects/DotfilesIntroductionPage.tsx';
import { getDotfilesIntroduction } from '../projects/snapshot.ts';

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
	return (
		<FieldLog>
			<PublicNav />
			<Breadcrumbs className={breadcrumbsChrome} />
			<BreadcrumbJsonLd />
			<DotfilesIntroductionPage view={view} />
			{/* Design-fix round (Issue #1266): same margin fix as
			    /tools — the widget aligns to the canonical measure
			    instead of sitting flush on the viewport edge. */}
			<div className={css({ paddingBlock: '8' })}>
				<Container>
					<ReactionsWidget data={reactions} />
				</Container>
			</div>
			{/* Issue #1298 — same closing treatment as /contact and
			    /tools: the privacy pointer is one muted line, not a
			    padded legal band after the provenance section. */}
			<div className={css({ paddingBlock: '8' })}>
				<Container>
					<PrivacyNoticeCompact {...privacyNotice} bare />
				</Container>
			</div>
		</FieldLog>
	);
}

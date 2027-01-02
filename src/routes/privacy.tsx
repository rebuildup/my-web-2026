import { createFileRoute } from '@tanstack/react-router';
import { css } from '../../styled-system/css';
import { PageSection } from '../editorial/primitives/blocks/scaffold/PageSection.tsx';
import { noteSansSm, pageTitle } from '../editorial/primitives/type/shared-styles.ts';
import { getPrivacyNoticeData } from '../home/privacy/load.ts';
import { PrivacyRegistry } from '../home/privacy/registry.tsx';

export const Route = createFileRoute('/privacy')({
	loader: () => getPrivacyNoticeData(),
	head: () => {
		const title = 'Data and retention — rebuildup.dev';
		const description = 'Data and retention information for rebuildup.dev.';
		return {
			meta: [
				{ title },
				{ name: 'description', content: description },
				{ property: 'og:type', content: 'website' },
				{ property: 'og:title', content: title },
				{ property: 'og:description', content: description },
				{ property: 'og:url', content: 'https://rebuildup.dev/privacy' },
			],
			links: [{ rel: 'canonical', href: 'https://rebuildup.dev/privacy' }],
		};
	},
	component: PrivacyRoute,
});

function PrivacyRoute() {
	const notice = Route.useLoaderData();
	return (
		<main id="main">
			<PageSection labelledBy="privacy-hero-title" rhythm="hero">
				<h1 id="privacy-hero-title" className={css(pageTitle)}>
					データと保持期間
				</h1>
				<p lang="en" className={css(noteSansSm)}>
					Data and retention
				</p>
			</PageSection>
			<PrivacyRegistry {...notice} />
		</main>
	);
}

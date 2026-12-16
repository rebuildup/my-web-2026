import { createFileRoute } from '@tanstack/react-router';
import { PublicNav } from '../editorial/menu';
import { Container } from '../editorial/primitives/layout/Container.tsx';
import { getPrivacyNoticeData } from '../home/privacy/load.ts';
import { PrivacyNotice } from '../home/privacy/notice.tsx';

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
		<>
			<PublicNav />
			<main>
				<Container>
					<PrivacyNotice {...notice} />
				</Container>
			</main>
		</>
	);
}

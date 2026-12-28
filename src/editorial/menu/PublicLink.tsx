import { Link, useRouter } from '@tanstack/react-router';
import type { ComponentPropsWithRef } from 'react';
import { isPublicShellPath } from './public-shell.ts';

/**
 * Only authored links to Home and the public reading shell opt in to
 * client navigation. Preserve the actual anchor for tool launches,
 * local fragments, downloads, other browsing contexts and previews
 * rendered outside the router. Link handles modified clicks itself.
 */
export function PublicLink({ href, ...props }: ComponentPropsWithRef<'a'>) {
	const router = useRouter({ warn: false });
	if (
		!router ||
		!href?.startsWith('/') ||
		href.startsWith('//') ||
		href.includes('\\') ||
		props.target ||
		(props.download !== undefined && props.download !== null && props.download !== false)
	) {
		return <a href={href} {...props} />;
	}
	const url = new URL(href, router.origin);
	if (url.origin !== router.origin || (url.pathname !== '/' && !isPublicShellPath(url.pathname))) {
		return <a href={href} {...props} />;
	}
	return (
		<Link
			{...props}
			to={url.pathname}
			search={url.search ? router.options.parseSearch(url.search) : undefined}
			hash={url.hash.slice(1)}
			activeOptions={{ exact: true }}
		/>
	);
}

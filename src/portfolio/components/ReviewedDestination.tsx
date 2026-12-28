import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import type { ReviewedDestination as Destination } from '../data/exhibit.ts';

export function ReviewedDestination({ destination }: { destination: Destination }) {
	const { url, label, notice } = destination;
	const external = url.startsWith('https://');
	return (
		<>
			{notice ? <span>{notice}</span> : null}
			{notice ? ' ' : null}
			<TextLink
				href={url}
				target={external ? '_blank' : undefined}
				rel={external ? 'noopener noreferrer' : undefined}
			>
				{label}
			</TextLink>
		</>
	);
}

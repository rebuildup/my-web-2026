import { useEffect, useState } from 'react';
import { Button } from '../../../editorial/primitives/controls/Button.tsx';
import { Stack } from '../../../editorial/primitives/layout/Flow.tsx';

import type { PortfolioMedia } from '../../data/schema.ts';
import { PortfolioMediaFigure } from '../lists/Media.tsx';

/** The still and the animation belong to one published work.
 * Starting or returning to the poster must work without moving focus. */
export function WorkCover({
	cover,
	media,
}: {
	cover: PortfolioMedia;
	media: readonly PortfolioMedia[];
}) {
	const animation = media.find(
		(m) => m.contentType === 'image/gif' && m.url && m.r2Key !== cover.r2Key,
	);
	if (!animation?.url || !cover.url || cover.contentType === 'image/gif') {
		return <PortfolioMediaFigure media={cover} loading="eager" />;
	}
	return (
		<AnimatedCover key={animation.url} still={cover} motion={animation} href={animation.url} />
	);
}

function AnimatedCover({
	still,
	motion,
	href,
}: { still: PortfolioMedia; motion: PortfolioMedia; href: string }) {
	const [mode, setMode] = useState<'link' | 'still' | 'motion'>('link');
	// Keep the real destination usable until the in-page control is live.
	useEffect(() => {
		setMode('still');
	}, []);
	const playing = mode === 'motion';
	return (
		<Stack gap="2">
			<PortfolioMediaFigure media={playing ? motion : still} loading="eager" />
			{mode === 'link' ? (
				<Button as="a" href={href} variant="secondary">
					アニメーションを開く（GIF）
				</Button>
			) : (
				<Button
					type="button"
					variant="secondary"
					onClick={() => setMode(playing ? 'still' : 'motion')}
				>
					{playing ? '静止画に戻す' : 'アニメーションを再生'}
				</Button>
			)}
		</Stack>
	);
}

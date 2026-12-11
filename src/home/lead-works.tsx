import { css } from '../../styled-system/css';
import { MaterialSymbol } from '../editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../editorial/primitives/media/materialSymbolPaths.ts';
import { focusRing } from '../editorial/primitives/type/shared-styles.ts';
import { PinnedArtifact } from '../editorial/workshop/artifact.tsx';
import { StencilTag } from '../editorial/workshop/devices.tsx';

/**
 * WorkshopLeadWorks — concise curated index cue on Home (`#works`),
 * guiding visitors from the Hero workbench's 3 featured plates into
 * the full `/portfolio` catalogue by field without duplicating the
 * exact same 3 work cards right below the Hero (Issue #1266, goal §15).
 */
export interface WorkshopArchiveCueProps {
	/** Total published works in `/portfolio`, when available. */
	readonly totalCount?: number;
}

const FIELD_DRAWERS = [
	{
		view: 'develop',
		tag: 'Develop',
		title: 'After Effects のツール・開発',
		description: 'プラグインやスクリプト、Web アプリの設計・実装と公開ソース。',
		href: '/portfolio?view=develop',
	},
	{
		view: 'design',
		tag: 'Design',
		title: 'Web・グラフィック制作',
		description: '高専祭サイトやチケット図版、UI と視覚構成の記録。',
		href: '/portfolio?view=design',
	},
	{
		view: 'video',
		tag: 'Video',
		title: '映像制作・MV',
		description: 'ミュージックビデオやモーショングラフィックスの公開作品。',
		href: '/portfolio?view=video',
	},
] as const;

export function WorkshopLeadWorks({ totalCount }: WorkshopArchiveCueProps) {
	return (
		<div className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
			{totalCount ? (
				<p
					className={css({
						margin: '0',
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.04em',
						color: 'text.muted',
					})}
				>
					{`公開中の制作物 — 全 ${totalCount} 件`}
				</p>
			) : null}
			<div
				className={css({
					display: 'grid',
					gridTemplateColumns: { base: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
					gap: { base: '4', md: '5' },
					alignItems: 'stretch',
				})}
			>
				{FIELD_DRAWERS.map((drawer, index) => (
					<a
						key={drawer.view}
						href={drawer.href}
						data-testid="home-works-drawer"
						data-view={drawer.view}
						className={css({
							display: 'block',
							minWidth: '0',
							color: 'inherit',
							textDecoration: 'none',
							_focusVisible: focusRing,
						})}
					>
						<PinnedArtifact
							fastener={index === 0 ? 'clip' : 'pin'}
							tone="paper"
							tilt={index === 0 ? -0.5 : index === 1 ? 0.5 : -0.4}
							className={css({
								height: '100%',
								display: 'flex',
								flexDirection: 'column',
								justifyContent: 'space-between',
								gap: '3',
							})}
						>
							<div>
								<StencilTag>{drawer.tag}</StencilTag>
								<h3
									lang="ja"
									className={css({
										margin: '0',
										marginBlockStart: '3',
										fontFamily: 'heading',
										fontSize: 'lg',
										fontWeight: '700',
										lineHeight: '1.35',
										color: 'text.default',
									})}
								>
									{drawer.title}
								</h3>
								<p
									lang="ja"
									className={css({
										margin: '0',
										marginBlockStart: '2',
										fontFamily: 'sans',
										fontSize: 'sm',
										lineHeight: '1.6',
										color: 'text.muted',
									})}
								>
									{drawer.description}
								</p>
							</div>
							<span
								className={css({
									display: 'inline-flex',
									alignItems: 'center',
									gap: '1',
									fontFamily: 'mono',
									fontSize: 'xs',
									fontWeight: '600',
									color: 'text.default',
								})}
							>
								<span>この分野の作品を見る</span>
								<MaterialSymbol d={ARROW_FORWARD_PATH} size={14} />
							</span>
						</PinnedArtifact>
					</a>
				))}
			</div>
		</div>
	);
}

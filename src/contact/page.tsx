import { css } from '../../styled-system/css';
import { SkipLink } from '../editorial/primitives/blocks/SkipLink.tsx';
import { ControlLink } from '../editorial/primitives/controls/ControlLink.tsx';
import { Panel } from '../editorial/primitives/feedback/Panel.tsx';
import { TextLink } from '../editorial/primitives/feedback/TextLink.tsx';
import { Container } from '../editorial/primitives/layout/Container.tsx';
import { Stack, listResetClassName, spaceRamp6to8 } from '../editorial/primitives/layout/Flow.tsx';
import { Grid } from '../editorial/primitives/layout/Grid.tsx';
import { BrandGlyph, X_PATH } from '../editorial/primitives/media/BrandGlyph.tsx';
import { MaterialSymbol } from '../editorial/primitives/media/Symbol.tsx';
import { OPEN_IN_NEW_PATH } from '../editorial/primitives/media/materialSymbolPaths.ts';
import {
	bodySansMd,
	noteMonoSm,
	noteSansMd,
	pageTitle,
} from '../editorial/primitives/type/shared-styles.ts';
import { PURPOSE_LABEL_JA, type PublicContactChannel } from './labels.ts';

export function ContactPage({ channels }: { channels: readonly PublicContactChannel[] }) {
	return (
		<>
			<SkipLink />
			<main id="main" className={css({ paddingBlock: spaceRamp6to8 })}>
				<Container>
					<div
						className={css({
							display: 'flex',
							flexDirection: 'column',
							gap: spaceRamp6to8,
						})}
					>
						<section aria-labelledby="contact-hero-title">
							<h1 id="contact-hero-title" className={css(pageTitle)}>
								お問い合わせ
							</h1>
						</section>
						<Stack as="section" aria-labelledby="contact-routes-heading" gap="4">
							<h2
								id="contact-routes-heading"
								className={css({ fontSize: 'lg', fontWeight: 'bold' })}
							>
								{channels.length ? 'samuido の X プロフィール' : 'お問い合わせ先'}
							</h2>
							{channels.length === 0 ? (
								<p data-testid="contact-empty" className={css(bodySansMd)}>
									公開しているお問い合わせ先はありません。
								</p>
							) : (
								<>
									<p className={css(noteSansMd, { textWrap: 'pretty' })}>
										非公開の相談窓口は掲載していません。公開の返信に個人情報や非公開の相談内容を書かないでください。
									</p>
									<Grid
										as="ul"
										columns={2}
										gap="3"
										equalRows
										className={listResetClassName}
										data-testid="contact-channels"
									>
										{channels.map((channel) => (
											<ChannelTile key={channel.id} channel={channel} />
										))}
									</Grid>
								</>
							)}
							<p className={css(noteSansMd)}>
								作品の配布先や他のアカウントは<TextLink href="/links">リンク集</TextLink>
								でご覧ください。
							</p>
						</Stack>
						<Stack as="section" aria-labelledby="contact-elsewhere-heading" gap="3">
							<h2
								id="contact-elsewhere-heading"
								className={css({ fontSize: 'lg', fontWeight: 'bold' })}
							>
								制作依頼
							</h2>
							<p className={css(bodySansMd)}>
								現在、受付を休止しています。<TextLink href="/commission">制作分野と作例</TextLink>
							</p>
						</Stack>
					</div>
				</Container>
			</main>
		</>
	);
}

function ChannelTile({ channel }: { channel: PublicContactChannel }) {
	return (
		<li data-channel-id={channel.id} className={css({ minWidth: '0' })}>
			<Panel variant="surface" radius="lg" padding="1" className={css({ height: '100%' })}>
				<ControlLink
					href={channel.url}
					rel="noopener noreferrer"
					target="_blank"
					data-testid="contact-channel-link"
					aria-label={`X、${PURPOSE_LABEL_JA[channel.purpose]}、${channel.handle}（新しいタブ）`}
					className={css({
						borderRadius: 'md',
						display: 'flex',
						alignItems: 'center',
						gap: '4',
						height: '100%',
						padding: '4',
						color: 'text.default',
						textDecoration: 'none',
					})}
				>
					<BrandGlyph d={X_PATH} size={24} />
					<span className={css({ display: 'grid', gap: '1', minWidth: '0', flexGrow: '1' })}>
						<span className={css({ fontSize: 'lg', fontWeight: 'bold', textWrap: 'balance' })}>
							{PURPOSE_LABEL_JA[channel.purpose]}
						</span>
						<span className={css(noteMonoSm, { overflowWrap: 'anywhere' })}>{channel.handle}</span>
					</span>
					<MaterialSymbol d={OPEN_IN_NEW_PATH} size={18} />
				</ControlLink>
			</Panel>
		</li>
	);
}

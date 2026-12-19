import type { Meta, StoryObj } from '@storybook/react';
import { css } from '../../../../styled-system/css';
import { RecordList, RecordRow } from '../feedback/RecordList.tsx';
import { TextLink } from '../feedback/TextLink.tsx';
import { MediaFrame } from '../media/Frame.tsx';
import { MaterialSymbol } from '../media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../media/materialSymbolPaths.ts';
import { Button } from './Button.tsx';
import { Disclosure } from './Disclosure.tsx';

const meta: Meta = { title: 'Editorial/Controls' };
export default meta;

type Story = StoryObj;

export const Buttons: Story = {
	render: () => (
		<div className={css({ display: 'flex', flexWrap: 'wrap', gap: '4', alignItems: 'center' })}>
			<Button variant="primary">Primary</Button>
			<Button variant="secondary">Secondary</Button>
			<Button variant="ghost">Ghost</Button>
			<Button variant="link">Link button</Button>
			<Button variant="primary" size="sm">
				Small primary
			</Button>
			<Button variant="secondary" size="sm">
				Small secondary
			</Button>
		</div>
	),
};

/**
 * The `secondary` frame weights side by side (Issue #1565): `subtle`
 * is the resting hairline the Home hero work links and the public-nav
 * trigger choose; `strong` is the opt-in 3:1 identifying rule.
 */
export const ButtonFrameWeights: Story = {
	render: () => (
		<div className={css({ display: 'flex', flexWrap: 'wrap', gap: '4', alignItems: 'center' })}>
			<Button variant="secondary">Secondary (subtle frame)</Button>
			<Button variant="secondary" frame="strong">
				Secondary (strong frame)
			</Button>
		</div>
	),
};

/**
 * The Home hero control row restated with the primitive's defaults:
 * ghost social controls, then the subtle-framed secondary work links
 * — after Issue #1565 this row needs no per-call-site `frame` prop.
 */
export const ButtonHomeBasisRow: Story = {
	render: () => (
		<nav aria-label="Home basis" className={css({ display: 'flex', flexWrap: 'wrap', gap: '2' })}>
			<Button variant="ghost" size="sm">
				リンク集
			</Button>
			<Button variant="ghost" size="sm">
				お問い合わせ
			</Button>
			<Button variant="secondary" size="sm">
				作品を見る
			</Button>
			<Button variant="secondary" size="sm">
				Webツールを使う
			</Button>
		</nav>
	),
};

export const ButtonWithIcon: Story = {
	render: () => (
		<div className={css({ display: 'flex', flexWrap: 'wrap', gap: '4', alignItems: 'center' })}>
			<Button variant="secondary" size="sm" icon={<MaterialSymbol d={ARROW_FORWARD_PATH} />}>
				作品を見る
			</Button>
			<Button variant="ghost" size="sm" icon={<MaterialSymbol d={ARROW_FORWARD_PATH} />}>
				リンク集
			</Button>
			<Button variant="primary" size="sm" icon={<MaterialSymbol d={ARROW_FORWARD_PATH} />}>
				Primary with icon
			</Button>
		</div>
	),
};

export const Links: Story = {
	render: () => (
		<p>
			An <TextLink href="#">inline link</TextLink> inside prose, and a standalone row:{' '}
			<TextLink variant="standalone" href="#">
				Standalone link →
			</TextLink>
		</p>
	),
};

export const RecordRows: Story = {
	render: () => (
		<RecordList>
			<RecordRow label="Status">Shipped</RecordRow>
			<RecordRow label="Stack">Cloudflare Workers</RecordRow>
			<RecordRow label="License">MIT</RecordRow>
		</RecordList>
	),
};

export const Disclosures: Story = {
	render: () => (
		<div>
			<Disclosure summary="Secondary detail — collapsed by default">
				<p className={css({ color: 'text.muted' })}>
					Expanded content stays inside the section's measure.
				</p>
			</Disclosure>
			<Disclosure summary="Another disclosure">
				<p className={css({ color: 'text.muted' })}>Second item.</p>
			</Disclosure>
		</div>
	),
};

export const Media: Story = {
	render: () => (
		<MediaFrame ratio="16/9" caption="MediaFrame owns ratio, well and caption measure.">
			<div
				className={css({
					width: '100%',
					height: '100%',
					display: 'grid',
					placeItems: 'center',
					color: 'text.muted',
				})}
			>
				media
			</div>
		</MediaFrame>
	),
};

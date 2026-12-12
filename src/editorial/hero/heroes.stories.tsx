import type { Meta, StoryObj } from '@storybook/react';
import { css } from '../../../styled-system/css';
import { EditorialIndex } from '../primitives/blocks/EditorialIndex.tsx';
import { PageHero } from '../primitives/blocks/PageHero.tsx';
import { Panel } from '../primitives/feedback/Panel.tsx';
import { MediaFrame } from '../primitives/media/Frame.tsx';
import { DataLedHero } from './DataLed.tsx';
import { EvidenceSplitHero } from './EvidenceSplit.tsx';
import { FieldToneHero } from './FieldTone.tsx';
import { MediaBandHero } from './MediaBand.tsx';
import { PosterHero } from './Poster.tsx';
import { HERO_PROTAGONISTS, HERO_VARIANTS } from './vocabulary';

/**
 * Hero protagonist vocabulary (Issue #1338, ADR-0028,
 * `docs/visual/hero-protagonist-vocabulary.md`).
 *
 * Each story is a structurally distinct first view: the copy grammar
 * (`HeroCopy`) is shared, the protagonist — media, data, typography,
 * surface — is what changes. `Statement` is the reference baseline
 * (`PageHero`); the other five are the variants a page may declare
 * through `data-hero` (CL-14 in `quality/composition-contract.json`).
 */

const meta = {
	title: 'Editorial/Hero',
	parameters: { layout: 'fullscreen' },
	tags: ['autodocs'],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** A placeholder media surface — stories carry no real assets. */
function FakeMedia({ label, ratio }: { label: string; ratio?: '16/9' | '4/3' }) {
	return (
		<div
			className={css({
				width: '100%',
				height: '100%',
				aspectRatio: ratio,
				backgroundColor: 'bg.subtle',
				display: 'grid',
				placeItems: 'center',
				color: 'text.muted',
				fontFamily: 'mono',
				fontSize: 'sm',
				letterSpacing: '0.04em',
			})}
		>
			{label}
		</div>
	);
}

const COPY = {
	labelledBy: 'hero-demo-title',
	eyebrow: '/example',
	title: 'ページの名前',
	titleEn: 'Page name',
	description:
		'このページの第一印象を担う主役の説明文。コピーの文法は全 variant で共有され、構図だけが変わる。',
} as const;

/** Baseline — the `statement` variant every pre-#1338 hero rendered. */
export const Statement: Story = {
	render: () => (
		<PageHero
			{...COPY}
			asideLabel="Index"
			aside={
				<EditorialIndex
					ariaLabel="Index"
					variant="plain"
					items={[
						{ number: '00', label: '第一セクション' },
						{ number: '01', label: '第二セクション' },
						{ number: '02', label: '第三セクション' },
					]}
				/>
			}
		/>
	),
};

/** `evidence-split` — media takes the larger 7/12 track beside minimal copy. */
export const EvidenceSplit: Story = {
	render: () => (
		<EvidenceSplitHero
			{...COPY}
			mediaLabel="cover — 4:3"
			media={
				<MediaFrame ratio="4/3">
					<FakeMedia label="representative work" ratio="4/3" />
				</MediaFrame>
			}
		/>
	),
};

/** `media-band` — a viewport-wide band under the title block. */
export const MediaBand: Story = {
	render: () => (
		<MediaBandHero
			{...COPY}
			mediaLabel="selected works — 21:9"
			media={<FakeMedia label="media band" />}
		/>
	),
};

/** `data-led` — the page's index is the protagonist; copy is a slim header. */
export const DataLed: Story = {
	render: () => (
		<DataLedHero
			{...COPY}
			dataLabel="roster"
			data={
				<EditorialIndex
					ariaLabel="Roster"
					items={[
						{ href: '#a', number: '00', label: '進行中の作品', meta: '3' },
						{ href: '#b', number: '01', label: '直近の公開', meta: '2026-11' },
						{ href: '#c', number: '02', label: '保留中の構想', meta: 'parked' },
						{ href: '#d', number: '03', label: '参考リンク集', meta: '12' },
					]}
				/>
			}
		/>
	),
};

/** `poster` — bilingual display typography IS the image. */
export const Poster: Story = {
	render: () => (
		<PosterHero
			{...COPY}
			asideLabel="note"
			aside={
				<span className={css({ fontFamily: 'mono', fontSize: 'sm', color: 'text.muted' })}>
					余白の注記
				</span>
			}
		/>
	),
};

/** `field-tone` — a classification surface carries the first impression. */
export const FieldTone: Story = {
	render: () => (
		<FieldToneHero
			{...COPY}
			tone="field.design"
			protagonistLabel="facet"
			protagonist={
				<Panel variant="field.design" padding="6">
					<span className={css({ fontFamily: 'mono', fontSize: 'sm' })}>
						design-classified entry
					</span>
				</Panel>
			}
		/>
	),
};

/** Vocabulary reference — the closed set CL-14 enforces. */
export const Vocabulary: Story = {
	render: () => (
		<div
			className={css({
				display: 'grid',
				gridTemplateColumns: { base: '1fr', md: 'repeat(2, minmax(0, 1fr))' },
				gap: '4',
				padding: '8',
			})}
		>
			{HERO_VARIANTS.map((variant) => (
				<Panel key={variant} variant="subtle" padding="4">
					<div className={css({ fontFamily: 'mono', fontSize: 'sm', color: 'text.muted' })}>
						{variant}
					</div>
					<div className={css({ fontFamily: 'sans', fontSize: 'md', color: 'text.default' })}>
						{HERO_PROTAGONISTS[variant]}
					</div>
				</Panel>
			))}
		</div>
	),
};

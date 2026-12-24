import { css } from '../../../../../../styled-system/css';

// C-3 positive fixture: a SURFACE that also spans the viewport and carries
// block rhythm is a section band — that is PageSection's decision.
const band = css({
	paddingBlock: '16',
	backgroundColor: 'bg.surface',
	width: '100%',
});

// C-1 positive fixture: a <section> that decides a section-level surface —
// block rhythm, the page ground, or a separator — is still a violation.
const sectionRhythm = css({ display: 'grid', gap: '2', paddingBlock: '10' });
const sectionGround = css({ backgroundColor: 'bg.canvas' });
const sectionSeparator = css({ borderTop: '1px solid {colors.border.subtle}' });

const raw = css({ color: '#ff0000', backgroundColor: 'rgb(1, 2, 3)' });

// C-4 positive fixture: restating the reading-measure formula is the #1657
// double-gutter defect. An ordinary bespoke grid is NOT a violation.
const coordinate = css({ maxWidth: 'min({sizes.measure}, 100% - var(--gutter) * 2)' });

const liBox = css({ border: '1px solid', borderRadius: 'md', padding: '4' });

const control = css({ padding: '4', borderRadius: 'md', backgroundColor: 'bg.accent' });

export function ViolatingPage({ items }: { items: string[] }) {
	return (
		<section className={band}>
			<div className={raw}>raw color</div>
			<div className={coordinate}>own coordinate</div>
			<ul>
				{items.map((item) => (
					<li key={item} className={liBox}>
						{item}
					</li>
				))}
			</ul>
			{/* biome-ignore lint/a11y/useValidAnchor: fixture intentionally violates the contract */}
			<a className={control}>hand styled link</a>
			<section className={sectionRhythm}>own block rhythm</section>
			<section className={sectionGround}>own page ground</section>
			<section className={sectionSeparator}>own separator</section>
		</section>
	);
}

import { css } from '../../../../../../styled-system/css';

const fine = css({ color: 'text.default', padding: '4', display: 'flex', gap: '2' });

// C-1 negative fixture: the approved Home composition (src/routes/index.tsx)
// is a page grid whose children are plain <section> elements carrying layout
// only. It composes no PageSection, and Issue #1632 forbids forcing that
// abstraction on the other pages.
const pageGrid = css({ display: 'grid', gap: '10' });
const sectionLayout = css({ display: 'grid', gap: '3', minWidth: '0' });
// C-4 negative fixture: a bespoke track list is a page decision, and the
// content coordinate is composed from the token, not restated.
const bespokeGrid = css({ display: 'grid', gridTemplateColumns: '1fr 1fr' });
const measureBox = css({ maxWidth: 'measure' });

export function CleanPage({ items }: { items: string[] }) {
	return (
		<div className={fine}>
			{items.slice(0, 3).map((item) => (
				<span key={item}>{item}</span>
			))}
			<a href="/bounded">bounded link</a>
			<ul>
				<li>plain item</li>
			</ul>
			<div className={pageGrid}>
				<section className={sectionLayout} aria-labelledby="clean-h2">
					<h2 id="clean-h2">layout-only section</h2>
					<div className={bespokeGrid}>
						<div className={measureBox}>measure</div>
					</div>
				</section>
			</div>
		</div>
	);
}

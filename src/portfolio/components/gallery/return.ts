import type { MouseEvent } from 'react';

// One temporary reference per open document. The history key distinguishes
// identical addresses reached on different visits. Do not save a catalogue,
// store searches or write a trail to the browser to implement retry.
interface WorkSelection {
	readonly entry: string;
	readonly view: string;
	readonly path: string;
	readonly heading: boolean;
	readonly top: number;
	readonly width: number;
}
const lastWork = new WeakMap<Document, WorkSelection>();

export function rememberWork(event: MouseEvent<HTMLElement>, entry?: string) {
	if (
		!entry ||
		event.button !== 0 ||
		event.ctrlKey ||
		event.altKey ||
		event.metaKey ||
		event.shiftKey
	)
		return;
	if (!(event.target instanceof Element)) return;
	const link = event.target.closest<HTMLAnchorElement>(
		'[data-portfolio-view] a[href^="/portfolio/"]',
	);
	const view = link?.closest<HTMLElement>('[data-portfolio-view]')?.dataset.portfolioView;
	if (!link || !view || link.target || link.origin !== location.origin) return;
	lastWork.set(document, {
		entry,
		view,
		path: link.pathname,
		heading: Boolean(link.closest('h2')),
		top: link.getBoundingClientRect().top,
		width: innerWidth,
	});
}

/** Only resume a link that is still present in the new public result. */
export function resumeWork(entry?: string) {
	const selected = lastWork.get(document);
	const links = document.querySelectorAll<HTMLAnchorElement>(
		'[data-portfolio-view] a[href^="/portfolio/"]',
	);
	const match =
		selected &&
		entry === selected.entry &&
		Array.from(links).find(
			(link) =>
				link.closest<HTMLElement>('[data-portfolio-view]')?.dataset.portfolioView ===
					selected.view &&
				link.pathname === selected.path &&
				Boolean(link.closest('h2')) === selected.heading,
		);
	if (!match || !selected) {
		document.getElementById('portfolio-heading')?.focus();
		return;
	}
	match.focus({ preventScroll: true });
	if (selected.width === innerWidth) {
		window.scrollBy({ top: match.getBoundingClientRect().top - selected.top, behavior: 'instant' });
	}
	const box = match.getBoundingClientRect();
	if (!match.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2))) {
		match.scrollIntoView({ block: 'center', behavior: 'instant' });
	}
}

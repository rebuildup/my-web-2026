import { useEffect, useRef, useState } from 'react';
import { css, cx } from '../../../styled-system/css';
import { ScrollRegion } from '../../editorial/blocks/table.tsx';
import { petSafeAreaStyle } from '../../editorial/mascot/behavior/safe-area.ts';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Container } from '../../editorial/primitives/layout/Container.tsx';
import { Cluster, listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { noteMonoSm } from '../../editorial/primitives/type/shared-styles.ts';

/** Hide the index at the introduction. Keep previous fragment URLs addressable in the page. */
const SPY_ITEMS = [
	{ id: 'about-section-experience', label: '作品' },
	{ id: 'about-section-interests', label: '制作姿勢' },
	{ id: 'about-section-skills', label: '技術' },
	{ id: 'about-section-career', label: '経歴' },
	{ id: 'about-section-current', label: '近況' },
	{ id: 'about-section-future', label: '予定' },
	{ id: 'about-footer-heading', label: '連絡先' },
];

/**
 * The custom property this overlay publishes for the document's scroll
 * compensation (`src/styles.css` `scroll-padding`). Declared HERE, not
 * imported, because `scripts/check-a11y/visible.mjs` closes the
 * chain only when the overlay's OWN file publishes the offset it
 * occupies (SC 2.4.11 — a focused element scrolled to the top edge
 * would sit under this strip).
 */
const FOCUS_OFFSET_PROPERTY = '--about-section-spy-offset';

export function AboutSectionSpy() {
	const [activeId, setActiveId] = useState<string | null>(null);
	const navRef = useRef<HTMLElement>(null);
	const stripRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const elements = SPY_ITEMS.map((item) => document.getElementById(item.id)).filter(
			(el): el is HTMLElement => el !== null,
		);
		if (elements.length === 0 || typeof IntersectionObserver === 'undefined') return;

		// A jump to the top can skip all the headings between here and
		// the hero. Observe the title and whole sections as well, then
		// derive the current heading from their final positions.
		const title = document.querySelector('#about-main h1');
		const latestFirst = elements.slice().reverse();
		const observer = new IntersectionObserver(
			(entries) => {
				const line = entries[0]?.rootBounds?.bottom ?? 0;
				const current =
					title &&
					title.getBoundingClientRect().bottom > (navRef.current?.getBoundingClientRect().top ?? 0)
						? null
						: latestFirst.find((heading) => heading.getBoundingClientRect().top <= line);
				setActiveId(current?.id ?? null);
			},
			{ rootMargin: '0px 0px -55% 0px' },
		);
		// On a chapter heading, return both the reading position and the
		// next Tab stop to the introduction. Leave controls and shortcuts alone.
		const toIntroduction = (event: KeyboardEvent) => {
			if (
				event.key !== 'Home' ||
				event.target !== event.currentTarget ||
				event.altKey ||
				event.metaKey ||
				event.ctrlKey ||
				event.shiftKey ||
				event.defaultPrevented
			)
				return;
			const main = document.getElementById('about-main');
			if (!main) return;
			event.preventDefault();
			main.focus({ preventScroll: true });
			window.scrollTo({ top: 0, behavior: 'instant' });
		};
		if (title) observer.observe(title);
		for (const el of elements) {
			observer.observe(el);
			el.addEventListener('keydown', toIntroduction);
			const section = el.closest('section');
			if (section) observer.observe(section);
		}
		return () => {
			observer.disconnect();
			for (const el of elements) el.removeEventListener('keydown', toIntroduction);
		};
	}, []);

	const visible = activeId !== null;

	// aria-current alone cannot identify a chapter outside a narrow
	// scrollport. Scroll only the strip, leaving the reader's position
	// and keyboard destination intact while the chapter changes.
	useEffect(() => {
		const strip = stripRef.current;
		if (!strip || !activeId) return;
		const reveal = () => {
			const target =
				strip.querySelector('a:focus-visible') ?? strip.querySelector('[aria-current="location"]');
			if (!target) return;
			const box = strip.getBoundingClientRect();
			const link = target.getBoundingClientRect();
			if (link.left < box.left || link.right > box.right) {
				strip.scrollLeft += (link.left + link.right - box.left - box.right) / 2;
			}
		};
		reveal();
		const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(reveal) : null;
		observer?.observe(strip);
		strip.addEventListener('focusin', reveal);
		return () => {
			observer?.disconnect();
			strip.removeEventListener('focusin', reveal);
		};
	}, [activeId]);

	// The browser jumps from the introduction (or an external URL)
	// before it knows the strip will appear. Clear the newly exposed
	// overlay once, without pulling a reader back to a past fragment.
	useEffect(() => {
		const nav = navRef.current;
		const root = document.documentElement;
		if (!nav || !visible) {
			root.style.removeProperty(FOCUS_OFFSET_PROPERTY);
			return;
		}
		const publish = () => {
			const { height } = nav.getBoundingClientRect();
			root.style.setProperty(FOCUS_OFFSET_PROPERTY, `${Math.ceil(height)}px`);
		};
		publish();
		const target = document.querySelector<HTMLElement>(':target');
		// Older links target the section or a wrapper around its heading.
		// Measure the requested heading itself, not the wrapper's padding.
		const heading =
			target &&
			SPY_ITEMS.map(({ id }) => document.getElementById(id)).find(
				(el) => el && target.contains(el),
			);
		if (heading && target.getBoundingClientRect().top >= -1) {
			const top = heading.getBoundingClientRect().top;
			if (top >= -1 && top < nav.getBoundingClientRect().bottom - 1) {
				heading.scrollIntoView({ block: 'start', behavior: 'instant' });
			}
		}
		if (typeof ResizeObserver === 'undefined') {
			return () => root.style.removeProperty(FOCUS_OFFSET_PROPERTY);
		}
		const observer = new ResizeObserver(publish);
		observer.observe(nav);
		return () => {
			observer.disconnect();
			root.style.removeProperty(FOCUS_OFFSET_PROPERTY);
		};
	}, [visible]);

	return (
		<nav
			ref={navRef}
			aria-label="Section index"
			data-section-spy={visible ? 'visible' : 'hidden'}
			className={cx(
				petSafeAreaStyle,
				css({
					position: 'fixed',
					top: 'var(--public-nav-offset, 0px)',
					insetInline: '0',
					zIndex: '20',
					backgroundColor: 'bg.surface',
					borderBottomWidth: '1px',
					borderBottomStyle: 'solid',
					borderBottomColor: 'border.subtle',
					visibility: visible ? 'visible' : 'hidden',
				}),
			)}
		>
			{/* Issue #1521 — the content axis follows the page's width
			    decision: the sections below compose on the 800 px
			    reading measure, so the pinned strip aligns to the same
			    Container default instead of the wide canvas. */}
			<Container>
				<ScrollRegion ref={stripRef} label="Sections" className={css({ scrollbarWidth: 'none' })}>
					<Cluster as="ul" gap="4" className={cx(listResetClassName, css({ flexWrap: 'nowrap' }))}>
						{SPY_ITEMS.map((item, index) => {
							const active = item.id === activeId;
							return (
								<li key={item.id} className={css({ flexShrink: '0' })}>
									{/* Emphasise the active section by weight and underline. */}
									<TextLink
										href={`#${item.id}`}
										aria-current={active ? 'location' : undefined}
										className={cx(
											css(noteMonoSm),
											active
												? css({
														'&&': { color: 'text.default' },
														fontWeight: '700',
														textDecorationThickness: '2px',
													})
												: css({ '&&': { color: 'text.muted', _hover: { color: 'text.default' } } }),
										)}
									>
										<span aria-hidden="true">{String(index + 1).padStart(2, '0')} </span>
										{item.label}
									</TextLink>
								</li>
							);
						})}
					</Cluster>
				</ScrollRegion>
			</Container>
		</nav>
	);
}

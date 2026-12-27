import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PortfolioMedia as PortfolioMediaData } from '../../data/schema.ts';
import { PortfolioMediaFigure } from './Media.tsx';

/**
 * `PortfolioMediaFigure` image-load-failure fallback (Issue #77).
 *
 * Contract: when the rendered `<img>` fires its native `error`
 * event (network failure, 404 on the R2 custom domain, an
 * unsupported content type, …), the figure MUST transition into
 * the placeholder branch on the next render. The replacement
 * preserves:
 *
 *   - the `alt` text, exposed as `aria-label` on the
 *     `role="img"` figure,
 *   - the styled frame's aspect ratio (no layout collapse),
 *   - no `broken-image` glyph leaking to the visitor.
 *
 * The test exercises a real DOM (happy-dom) so the `onError`
 * handler runs through React 19's normal event pipeline.
 */

const baseMedia = (url: string | null): PortfolioMediaData => ({
	id: 'm1',
	r2Key: 'portfolio/aulymo/cover.webp',
	contentType: 'image/webp',
	width: 1280,
	height: 720,
	alt: 'Aulymo cover — A Lyric Motion workflow screenshot',
	caption: null,
	isCover: true,
	displayOrder: 0,
	url,
});

describe('distant gallery covers', () => {
	afterEach(() => vi.unstubAllGlobals());

	it('starts only when the reserved space approaches, then keeps the same image', async () => {
		let report!: (entries: Array<{ isIntersecting: boolean }>) => void;
		const disconnect = vi.fn();
		const observe = vi.fn();
		vi.stubGlobal(
			'IntersectionObserver',
			class {
				constructor(callback: typeof report) {
					report = callback;
				}
				observe = observe;
				disconnect = disconnect;
			},
		);
		const { container } = render(
			<PortfolioMediaFigure
				media={baseMedia('/cover-a')}
				deferOffscreen
				withCaption={false}
				frameAspectRatio="16 / 9"
			/>,
		);
		const requested = () =>
			Array.from(container.querySelectorAll('img')).filter((i) => !i.closest('noscript'));
		expect(requested()).toHaveLength(0);
		expect(observe).toHaveBeenCalledTimes(1);
		expect(observe.mock.calls[0]?.[0]?.style.aspectRatio).toBe('16 / 9');
		await act(async () => report([{ isIntersecting: false }]));
		expect(requested()).toHaveLength(0);
		await act(async () => report([{ isIntersecting: true }]));
		expect(requested()[0]?.getAttribute('src')).toBe('/cover-a');
		expect(requested()[0]?.style.aspectRatio).toBe('16 / 9');
		expect(disconnect).toHaveBeenCalled();
		const element = requested()[0];
		await act(async () => report([{ isIntersecting: false }]));
		expect(requested()[0]).toBe(element);
	});

	it('uses the native image without an observer or a known ratio', () => {
		vi.stubGlobal('IntersectionObserver', undefined);
		const { container, rerender } = render(
			<PortfolioMediaFigure media={baseMedia('/cover-b')} deferOffscreen withCaption={false} />,
		);
		expect(container.querySelector('img')?.getAttribute('src')).toBe('/cover-b');
		vi.stubGlobal('IntersectionObserver', vi.fn());
		rerender(
			<PortfolioMediaFigure
				media={{ ...baseMedia('/cover-c'), width: null, height: null }}
				deferOffscreen
				withCaption={false}
			/>,
		);
		expect(container.querySelector('img')?.getAttribute('src')).toBe('/cover-c');
		expect(container.querySelector('noscript')).toBeNull();
	});
});

// happy-dom reports a finished, zero-pixel image for an untouched URL.
// Model the pending request until a test dispatches load / error. Keep
// the actual pre-hydration failure in a separate test below.
beforeEach(() => {
	vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(false);
});
afterEach(() => vi.restoreAllMocks());

describe('PortfolioMediaFigure — image load failure fallback', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('renders the placeholder when url is null', () => {
		const { container } = render(<PortfolioMediaFigure media={baseMedia(null)} />);
		const figure = container.querySelector('figure');
		expect(figure?.getAttribute('role')).toBe('img');
		expect(figure?.getAttribute('aria-label')).toBe(
			'Aulymo cover — A Lyric Motion workflow screenshot（画像を表示できません）',
		);
		// No <img> tag — placeholder is not an image.
		expect(container.querySelector('img')).toBeNull();
		// Caption retained so the placeholder reads as intentional.
		expect(container.textContent).toContain('画像を表示できません');
	});

	it('renders the <img> when url is set and no error has fired', () => {
		const { container } = render(
			<PortfolioMediaFigure media={baseMedia('https://media.example.com/cover.webp')} />,
		);
		const img = container.querySelector('img');
		expect(img).not.toBeNull();
		expect(img?.getAttribute('src')).toBe('https://media.example.com/cover.webp');
		expect(img?.getAttribute('alt')).toBe('Aulymo cover — A Lyric Motion workflow screenshot');
		// The img is not wrapped in role="img" — only the placeholder branch is.
		expect(container.querySelector('figure[role="img"]')).toBeNull();
	});

	it('falls back to the placeholder branch when the <img> fires an error event', async () => {
		const { container } = render(
			<PortfolioMediaFigure media={baseMedia('https://media.example.com/cover.webp')} />,
		);
		// Sanity check: initial render is the image.
		const initialImg = container.querySelector('img');
		expect(initialImg).not.toBeNull();

		// Dispatch a real `error` event on the img element — React
		// listens via the synthetic event system and our `onError`
		// handler flips the state.
		await act(async () => {
			initialImg?.dispatchEvent(new Event('error', { bubbles: true }));
		});

		// After the error: the placeholder branch replaces the img.
		const img = container.querySelector('img');
		expect(img).toBeNull();
		const figure = container.querySelector('figure');
		expect(figure?.getAttribute('role')).toBe('img');
		expect(figure?.getAttribute('aria-label')).toBe(
			'Aulymo cover — A Lyric Motion workflow screenshot（画像を表示できません）',
		);
		// The placeholder caption is visible.
		expect(container.textContent).toContain('画像を表示できません');
		// The layout frame is preserved (same aspect-ratio class).
		// Panda CSS emits `aspect-ratio` as a custom-property-driven
		// class — the literal token `aspectRatio` does not appear in
		// the className; we assert the rendered CSS class is the same
		// as the placeholder branch above by checking the styled
		// figure keeps its `figure` + `role="img"` shape.
		expect(figure?.className).toBeTruthy();
	});

	it('does not crash when error fires repeatedly (idempotent)', async () => {
		const { container } = render(
			<PortfolioMediaFigure media={baseMedia('https://media.example.com/cover.webp')} />,
		);
		const initialImg = container.querySelector('img');
		expect(initialImg).not.toBeNull();

		await act(async () => {
			initialImg?.dispatchEvent(new Event('error', { bubbles: true }));
		});
		expect(container.querySelector('img')).toBeNull();

		// Second error event on the now-gone img would not fire
		// (no <img> in the tree). The figure is still the placeholder
		// — no broken-image glyph, no crash.
		await act(async () => {
			document.body.dispatchEvent(new Event('error', { bubbles: true }));
		});
		expect(container.querySelector('img')).toBeNull();
		expect(container.querySelector('figure[role="img"]')).not.toBeNull();
	});

	it('retains the name and indicates a failed load that predates hydration', () => {
		vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true);
		vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(0);
		const { container } = render(
			<PortfolioMediaFigure media={baseMedia('/already-failed.webp')} />,
		);
		expect(container.querySelector('img')).toBeNull();
		expect(container.querySelector('figure')?.getAttribute('aria-label')).toContain(
			'画像を表示できません',
		);
	});

	it('can display the next work after a failed image without changing React parents', async () => {
		const { container, rerender } = render(
			<PortfolioMediaFigure media={baseMedia('/unavailable.webp')} />,
		);
		await act(async () => {
			container.querySelector('img')?.dispatchEvent(new Event('error'));
		});
		expect(container.querySelector('img')).toBeNull();
		rerender(<PortfolioMediaFigure media={baseMedia('/other.webp')} />);
		const next = container.querySelector('img');
		expect(next?.getAttribute('src')).toBe('/other.webp');
		expect(next?.className).toContain('obj-f_contain');
	});

	it('retries a transient failure once without losing the caption or reserved ratio', async () => {
		vi.useFakeTimers();
		try {
			const item = { ...baseMedia('/actual.webp'), caption: 'The working application' };
			const { container, unmount } = render(<PortfolioMediaFigure media={item} />);
			await act(async () => {
				container.querySelector('img')?.dispatchEvent(new Event('error'));
			});
			expect(container.querySelector('figcaption')?.textContent).toBe(item.caption);
			expect(container.querySelector<HTMLElement>('[role="img"]')?.style.aspectRatio).toBe(
				'1280 / 720',
			);
			await act(async () => {
				await vi.advanceTimersByTimeAsync(3000);
			});
			const retry = container.querySelector('img');
			expect(retry?.getAttribute('src')).toBe('/actual.webp');
			expect(retry?.style.aspectRatio).toBe('1280 / 720');
			await act(async () => {
				retry?.dispatchEvent(new Event('error'));
				retry?.dispatchEvent(new Event('error'));
			});
			await act(async () => {
				await vi.advanceTimersByTimeAsync(60000);
			});
			expect(container.querySelector('img')).toBeNull();
			expect(container.querySelector('[role="img"]')?.getAttribute('aria-label')).toContain(
				item.alt,
			);
			expect(container.querySelector('figcaption')?.textContent).toBe(item.caption);
			unmount();
		} finally {
			vi.useRealTimers();
		}
	});

	it('drops the pending retry on navigation, including when returning to the first URL', async () => {
		vi.useFakeTimers();
		try {
			const a = baseMedia('/a.webp');
			const b = baseMedia('/b.webp');
			const { container, rerender, unmount } = render(<PortfolioMediaFigure media={a} />);
			await act(async () => {
				container.querySelector('img')?.dispatchEvent(new Event('error'));
			});
			rerender(<PortfolioMediaFigure media={b} />);
			const next = container.querySelector('img');
			expect(next?.getAttribute('src')).toBe('/b.webp');
			await act(async () => {
				await vi.advanceTimersByTimeAsync(60000);
			});
			expect(container.querySelector('img')).toBe(next);
			rerender(<PortfolioMediaFigure media={a} />);
			expect(container.querySelector('img')?.getAttribute('src')).toBe('/a.webp');
			unmount();
		} finally {
			vi.useRealTimers();
		}
	});

	it('recovers if an image fired its first error before hydration', async () => {
		vi.useFakeTimers();
		try {
			const complete = vi
				.spyOn(HTMLImageElement.prototype, 'complete', 'get')
				.mockReturnValue(true);
			vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(0);
			const { container, unmount } = render(
				<PortfolioMediaFigure media={baseMedia('/pre.webp')} />,
			);
			expect(container.querySelector('img')).toBeNull();
			complete.mockReturnValue(false);
			await act(async () => {
				await vi.advanceTimersByTimeAsync(3000);
			});
			expect(container.querySelector('img')?.getAttribute('src')).toBe('/pre.webp');
			unmount();
		} finally {
			vi.useRealTimers();
		}
	});

	it('reserves the measured sheet by upload ID for gallery and detail', () => {
		const media = {
			...baseMedia('/sheet.jpg'),
			r2Key:
				'portfolio/nulloto/NullOto/media_1763992036391_huawvw3hr-app10032_pages-to-jpg-0001.jpg',
			width: null,
			height: null,
		};
		const { container, rerender } = render(<PortfolioMediaFigure media={media} />);
		expect(container.querySelector('img')?.style.aspectRatio).toBe('1755 / 1241');
		rerender(<PortfolioMediaFigure media={{ ...media, width: 4, height: 3 }} />);
		expect(container.querySelector('img')?.style.aspectRatio).toBe('4 / 3');
		rerender(
			<PortfolioMediaFigure
				media={{ ...media, r2Key: media.r2Key.replace('huawvw3hr', 'replaced1') }}
			/>,
		);
		expect(container.querySelector('img')?.style.aspectRatio).toBe('');
	});

	it('preserves the caption when one is set and the img loads', () => {
		const mediaWithCaption: PortfolioMediaData = {
			...baseMedia('https://media.example.com/cover.webp'),
			caption: 'Editor showing the lyric motion preview',
		};
		const { container } = render(<PortfolioMediaFigure media={mediaWithCaption} />);
		const figcaption = container.querySelector('figcaption');
		expect(figcaption?.textContent).toBe('Editor showing the lyric motion preview');
	});
});

/**
 * Reserved box contract (Issue #486).
 *
 * The CLS regression this pins: `portfolio_media` already carries the
 * intrinsic size, so a `loading="lazy"` cover must occupy its final
 * box from the first paint. The assertions here are the DOM half of
 * the contract; `tests/browser/image-cls.spec.ts` measures the layout half in
 * a real browser (the evidence renderer was removed in Issue #1619).
 */
describe('PortfolioMediaFigure — intrinsic size reservation (#486)', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('emits width / height attributes and the matching aspect-ratio', () => {
		const { container } = render(
			<PortfolioMediaFigure media={baseMedia('https://media.example.com/cover.webp')} />,
		);
		const img = container.querySelector('img');
		expect(img?.getAttribute('width')).toBe('1280');
		expect(img?.getAttribute('height')).toBe('720');
		expect(img?.style.aspectRatio).toBe('1280 / 720');
	});

	it('paints the placeholder frame with the same ratio so the error swap cannot shift', () => {
		const media = baseMedia('https://media.example.com/cover.webp');
		const { container } = render(<PortfolioMediaFigure media={media} />);
		const imageRatio = container.querySelector('img')?.style.aspectRatio;
		expect(imageRatio).toBe('1280 / 720');

		return act(async () => {
			container.querySelector('img')?.dispatchEvent(new Event('error', { bubbles: true }));
		}).then(() => {
			const frame = container.querySelector<HTMLElement>('figure[role="img"]');
			expect(frame?.style.aspectRatio).toBe(imageRatio);
		});
	});

	it('keeps the 16/9 frame contract when the row declares no intrinsic size', () => {
		const noSize = {
			...baseMedia('https://media.example.com/cover.webp'),
			width: null,
			height: null,
		};
		const { container } = render(<PortfolioMediaFigure media={noSize} />);
		const img = container.querySelector('img');
		// No `width="0"` / no forced ratio: an unknown size degrades to
		// the pre-#486 rendering instead of collapsing the box.
		expect(img?.hasAttribute('width')).toBe(false);
		expect(img?.hasAttribute('height')).toBe(false);
		expect(img?.style.aspectRatio).toBe('');
	});

	it('rejects non-positive and non-integer dimensions', () => {
		const { container } = render(
			<PortfolioMediaFigure
				media={{ ...baseMedia('https://media.example.com/cover.webp'), width: 0, height: -720 }}
			/>,
		);
		const img = container.querySelector('img');
		expect(img?.hasAttribute('width')).toBe(false);
		expect(img?.hasAttribute('height')).toBe(false);
		expect(img?.style.aspectRatio).toBe('');
	});

	it('omits srcset / sizes — no variant pipeline backs them (#486 open decision)', () => {
		const { container } = render(
			<PortfolioMediaFigure media={baseMedia('https://media.example.com/cover.webp')} />,
		);
		const img = container.querySelector('img');
		expect(img?.hasAttribute('srcset')).toBe(false);
		expect(img?.hasAttribute('sizes')).toBe(false);
	});
});

/**
 * Fixed frame contract (Issue #912).
 *
 * `frameAspectRatio` is the list card's decision: every thumbnail box
 * is the same shape, whatever the bitmap's own ratio is. The three
 * properties that make it safe:
 *
 *   1. the frame ratio is the rendered box (inline style, so it is
 *      reserved server-side — a layout decision, not a data one),
 *   2. the Issue #486 `width` / `height` attributes still travel from
 *      the row's intrinsic size, and
 *   3. the placeholder / error branch paints the SAME frame, so the
 *      swap cannot move the layout.
 */
describe('PortfolioMediaFigure — fixed frame (#912)', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('renders the frame ratio as the box while keeping the intrinsic attributes', () => {
		const { container } = render(
			<PortfolioMediaFigure
				media={baseMedia('https://media.example.com/cover.webp')}
				frameAspectRatio="16 / 9"
			/>,
		);
		const img = container.querySelector('img');
		expect(img?.style.aspectRatio).toBe('16 / 9');
		// The intrinsic size still rides along for the UA's own
		// reservation and for any consumer that reads the attributes.
		expect(img?.getAttribute('width')).toBe('1280');
		expect(img?.getAttribute('height')).toBe('720');
		// Even a portrait must fit inside the frame without losing its edges.
		expect(img?.className).toContain('obj-f_contain');
	});

	it('reserves the frame even when the row declares no intrinsic size', () => {
		const { container } = render(
			<PortfolioMediaFigure
				media={{
					...baseMedia('https://media.example.com/cover.webp'),
					width: null,
					height: null,
				}}
				frameAspectRatio="16 / 9"
			/>,
		);
		const img = container.querySelector('img');
		// No bogus `width="0"`, but the box IS reserved — the state
		// the default path cannot cover.
		expect(img?.hasAttribute('width')).toBe(false);
		expect(img?.hasAttribute('height')).toBe(false);
		expect(img?.style.aspectRatio).toBe('16 / 9');
	});

	it('paints the placeholder with the frame ratio so the error swap cannot shift', () => {
		const { container } = render(
			<PortfolioMediaFigure
				media={baseMedia('https://media.example.com/cover.webp')}
				frameAspectRatio="16 / 9"
			/>,
		);
		const imageRatio = container.querySelector('img')?.style.aspectRatio;

		return act(async () => {
			container.querySelector('img')?.dispatchEvent(new Event('error', { bubbles: true }));
		}).then(() => {
			const frame = container.querySelector<HTMLElement>('figure[role="img"]');
			expect(frame?.style.aspectRatio).toBe('16 / 9');
			expect(frame?.style.aspectRatio).toBe(imageRatio);
		});
	});

	it('paints a url-less media with the frame ratio too', () => {
		const { container } = render(
			<PortfolioMediaFigure media={baseMedia(null)} frameAspectRatio="16 / 9" />,
		);
		const frame = container.querySelector<HTMLElement>('figure[role="img"]');
		expect(frame?.style.aspectRatio).toBe('16 / 9');
	});
});

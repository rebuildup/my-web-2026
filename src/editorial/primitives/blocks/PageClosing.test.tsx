import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PageClosing } from './PageClosing.tsx';

/**
 * PageClosing contract (Issue #1657).
 *
 * The owner's production review found the same reaction widget rendered
 * at four widths: `/portfolio` nested it in a second `Container`
 * inside its own measure track (736px), `/contact` wrapped it in a
 * padded band, `/tools` and `/projects/dotfiles` rendered it bare at
 * the viewport edge, and `/about` reached it through a footer slot.
 *
 * These gates pin the two shapes that replace them:
 *
 *   - the default band establishes the reading measure itself (one
 *     `Container`, `default` variant) — the page-end coordinate every
 *     surface that is not already inside a measured column uses;
 *   - the `measuredByParent` band opens NO `Container`, because
 *     nesting one inside a measured column subtracts another gutter —
 *     the exact defect the primitive exists to remove.
 *
 * They also pin the two slots: the retention pointer renders one beat
 * under the widget, and an absent slot renders no empty wrapper.
 */

describe('PageClosing', () => {
	it('establishes the reading measure itself by default', () => {
		const markup = renderToStaticMarkup(
			<PageClosing reactions={<span data-probe="reactions" />} />,
		);
		expect(markup).toContain('data-page-closing=""');
		expect(markup).toContain('data-page-closing-measure="self"');
		// Exactly one measure owner, and it is the `default` variant.
		expect(markup.match(/data-container-variant=/g)?.length).toBe(1);
		expect(markup).toContain('data-container-variant="default"');
		expect(markup).toContain('data-probe="reactions"');
	});

	it('inherits the parent column when the page already measured it', () => {
		const markup = renderToStaticMarkup(
			<PageClosing measuredByParent reactions={<span data-probe="reactions" />} />,
		);
		expect(markup).toContain('data-page-closing-measure="parent"');
		// No second Container: that is the 736px regression.
		expect(markup).not.toContain('data-container-variant=');
		expect(markup).toContain('data-probe="reactions"');
	});

	it('renders the retention pointer as the band’s own footnote', () => {
		const markup = renderToStaticMarkup(
			<PageClosing
				reactions={<span data-probe="reactions" />}
				notice={<span data-probe="notice" />}
			/>,
		);
		const reactionsAt = markup.indexOf('data-probe="reactions"');
		const noticeAt = markup.indexOf('data-probe="notice"');
		expect(reactionsAt).toBeGreaterThan(-1);
		expect(noticeAt).toBeGreaterThan(reactionsAt);
	});

	it('emits no wrapper for a slot the page does not use', () => {
		expect(renderToStaticMarkup(<PageClosing />)).not.toContain('margin');
	});

	it('carries the caller’s test hook', () => {
		expect(renderToStaticMarkup(<PageClosing testId="page-closing" />)).toContain(
			'data-testid="page-closing"',
		);
	});
});

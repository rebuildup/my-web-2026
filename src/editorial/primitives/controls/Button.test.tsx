import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Button } from './Button';

describe('Button motion contract', () => {
	it('renders the decorative motion layers without changing the accessible name', () => {
		const html = renderToStaticMarkup(
			<Button variant="secondary" shape="pill" aria-label="Open">
				Go 🚀
			</Button>,
		);
		expect(html).toContain('aria-label="Open"');
		expect(html).toContain('data-btn-fill');
		expect(html).toContain('data-btn-frame');
		expect(html).toContain('data-btn-icon');
		expect(html.match(/data-btn-char/g)).toHaveLength(4);
	});

	it('preserves native disabled and link attributes', () => {
		expect(renderToStaticMarkup(<Button disabled>Save</Button>)).toContain('disabled=""');
		const link = renderToStaticMarkup(
			<Button as="a" href="/about" variant="link">
				About
			</Button>,
		);
		expect(link).toContain('href="/about"');
		expect(link).not.toContain('data-btn-fill');
	});

	it('defaults the secondary frame to subtle (Home basis, Issue #1565)', () => {
		// New contract: the resting secondary face is the hairline
		// (`border.subtle`) that every explicit call-site choice uses —
		// the Home hero work links (`src/routes/index.tsx:644-650`) and
		// the public-nav trigger (`PublicNav.tsx:334`). The default
		// frame class must therefore equal `frame="subtle"` and differ
		// from the opt-in `frame="strong"` standout rule.
		const frameClass = (html: string) =>
			html.match(/data-btn-frame[^>]*class="([^"]*)"/)?.[1] ?? '';
		const defaultHtml = renderToStaticMarkup(<Button variant="secondary">Go</Button>);
		const subtleHtml = renderToStaticMarkup(
			<Button variant="secondary" frame="subtle">
				Go
			</Button>,
		);
		const strongHtml = renderToStaticMarkup(
			<Button variant="secondary" frame="strong">
				Go
			</Button>,
		);
		expect(frameClass(defaultHtml)).toBe(frameClass(subtleHtml));
		expect(frameClass(defaultHtml)).not.toBe(frameClass(strongHtml));
	});
});

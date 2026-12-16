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
		expect(html).toContain('data-motion="button-pop"');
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
});

import { SELF } from 'cloudflare:test';
import { expect, it } from 'vitest';

it('withholds the keyboard document, including its key grid and provenance', async () => {
	const response = await SELF.fetch('https://example.com/keyboard', { redirect: 'manual' });
	expect(response.status).toBe(404);
	const html = await response.text();
	expect(html).toContain('data-error-state="not_found"');
	expect(html).not.toContain('href="https://rebuildup.dev/keyboard"');
	expect(html).not.toContain('content="https://rebuildup.dev/keyboard"');
	expect(html).not.toContain('data-keyboard-key=');
	expect(html).not.toContain('mac/kanata-us.kbd');
});

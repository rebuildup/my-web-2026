import { SELF } from 'cloudflare:test';
import { expect, it } from 'vitest';
import snapshot from '../../../src/projects/dotfiles.json';

it('withholds the dotfiles document, including its README and provenance', async () => {
	const response = await SELF.fetch('https://example.com/projects/dotfiles', {
		redirect: 'manual',
	});
	expect(response.status).toBe(404);
	expect(response.headers.get('content-type')).toContain('text/html');
	const html = await response.text();
	expect(html).toContain('data-error-state="not_found"');
	expect(html).not.toContain('href="https://rebuildup.dev/projects/dotfiles"');
	expect(html).not.toContain('README の抜粋を読む（5 節）');
	expect(html).not.toContain(snapshot.source.commitSha);
});

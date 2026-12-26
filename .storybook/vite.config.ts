import panda from '@pandacss/dev/postcss';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		// Compile server functions out of the browser module graph, as
		// required by the preview ownership check. Never serve the app here.
		tanstackStart({ vite: { installDevServerMiddleware: false } }),
		{
			name: 'storybook-preview-entry',
			enforce: 'post',
			config(config) {
				// Inherit the builder's iframe entry and output directory, not
				// the application entry installed by the Start compiler.
				const client = config.environments?.client?.build;
				if (client) {
					client.outDir = config.build?.outDir;
					if (client.rollupOptions) client.rollupOptions.input = config.build?.rollupOptions?.input;
				}
			},
		},
	],
	css: { postcss: { plugins: [panda({ configPath: '.storybook/panda.config.ts' })] } },
});

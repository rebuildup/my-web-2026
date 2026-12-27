import { createServerFn } from '@tanstack/react-start';
import type { ContactChoice } from './schema.ts';

// Return only active purposes. The route pairs them with the same
// public identities that Home, /links and /about render.
export const getContactChannels = createServerFn({ method: 'GET' }).handler(
	async (): Promise<{ channels: readonly ContactChoice[] }> => {
		const { getPublishedChannels } = await import('./public.ts');
		return { channels: getPublishedChannels() };
	},
);

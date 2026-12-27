import type { ContactChoice } from './schema.ts';

interface DirectoryEntry {
	readonly id: string;
	readonly external: boolean;
	readonly url: string;
	readonly description: string;
}

export const PURPOSE_LABEL_JA = {
	technical: '開発・技術',
	design: '映像・デザイン',
} as const satisfies Record<ContactChoice['purpose'], string>;

export interface PublicContactChannel extends ContactChoice {
	readonly handle: string;
	readonly url: string;
}

// The profile directory owns identity. Contact may restrict it but may
// never substitute a fallback address, an internal route or a message URL.
export function resolveContactProfiles(
	choices: readonly ContactChoice[],
	directory: readonly DirectoryEntry[],
): PublicContactChannel[] {
	const resolved = choices.flatMap((choice) => {
		const matches = directory.filter((entry) => entry.id === choice.id);
		const profile = matches[0];
		if (matches.length !== 1 || !profile?.external) return [];
		const handle = profile.description;
		const account = /^https:\/\/x\.com\/([a-zA-Z0-9_]{1,15})$/.exec(profile.url);
		if (!account || handle !== `@${account[1]}`) return [];
		return [{ id: choice.id, purpose: choice.purpose, url: profile.url, handle }];
	});
	// Handles are case insensitive. Two labels for a single account
	// cannot establish which of the two purposes the owner intended.
	const handles = resolved.map((entry) => entry.handle.toLowerCase());
	return resolved.filter(
		(_, index) => handles.indexOf(handles[index]) === handles.lastIndexOf(handles[index]),
	);
}

export function contactDescription(channels: readonly PublicContactChannel[]): string {
	const topics = channels.map((channel) => PURPOSE_LABEL_JA[channel.purpose]);
	const summary = topics.length
		? `samuido の${topics.join('と')}の X プロフィール。`
		: '公開しているお問い合わせ先はありません。';
	return `${summary}制作依頼は受付を休止しています。`;
}

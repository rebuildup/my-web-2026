import { describe, expect, it } from 'vitest';
import { SKILL_ICON_GROUPS } from './skills.ts';

/**
 * Cross-check for the /about skills plane (Issue #1555 round-3 audit):
 * the icon grouping is RESTATEMENT of the committed public assets —
 * every id must resolve to a real `public/github-profile/skills/*.svg`
 * file, and the two-row split must cover exactly the committed 48-icon
 * set (no invention, no omission). This is the same honest-restatement
 * pattern `src/privacy/data-lifecycle.test.ts` uses.
 *
 * The file check uses Vite's `import.meta.glob` (resolved at bundle
 * time), not the Node fs: the Worker test pool runs inside workerd,
 * where the fs does not exist.
 */
const ASSET_FILES = import.meta.glob('../../../public/github-profile/skills/*.svg');

const fileFor = (src: string) => `../../../public/github-profile/skills/${src.split('/').pop()}`;

describe('SKILL_ICON_GROUPS asset cross-check', () => {
	it('every icon id resolves to a committed svg file', () => {
		for (const group of SKILL_ICON_GROUPS) {
			for (const icon of group.icons) {
				const key = fileFor(icon.src);
				expect(
					Object.keys(ASSET_FILES).includes(key),
					`${group.label}: ${icon.id} -> ${key} must exist`,
				).toBe(true);
			}
		}
	});

	it('covers the committed 48-icon set with no duplicates', () => {
		const ids = SKILL_ICON_GROUPS.flatMap((group) => group.icons.map((i) => i.id));
		expect(ids.length).toBe(48);
		expect(new Set(ids).size).toBe(48);
	});

	it('keeps the two lanes the stack band grouping defines', () => {
		expect(SKILL_ICON_GROUPS.map((g) => g.label)).toEqual(['Design & media', 'Code & platform']);
	});
});

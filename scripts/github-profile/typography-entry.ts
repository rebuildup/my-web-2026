/**
 * github-profile-typography-entry — dev-only render driver for the
 * typography proof harness (`scripts/render/profile-typography.mjs`).
 *
 * Renders the same 16 surfaces as `scripts/github-profile/motion-entry.ts`
 * from the committed fixture data, with an optional stats override
 * (`GP_TYPO_STATS` JSON) so digit-count regressions can be compared
 * at an identical zoom. Also emits the resolved `TYPE` table so a
 * proof record can state exactly which scale produced an image.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { TYPE } from '../src/http/github-profile/render/design';
import { FULL_STATS, renderSurface } from './github-profile-motion-entry';

const outDir = process.argv[2];
if (!outDir) {
	console.error('usage: entry.js <output-dir>');
	process.exit(1);
}
mkdirSync(outDir, { recursive: true });

const overrides = process.env.GP_TYPO_STATS ? JSON.parse(process.env.GP_TYPO_STATS) : {};
const stats = { ...FULL_STATS, ...overrides };
writeFileSync(join(outDir, 'type-scale.json'), `${JSON.stringify(TYPE, null, '\t')}\n`);

for (const surface of ['identity', 'vitals', 'top-langs', 'activity-map']) {
	for (const theme of ['dark', 'light'] as const) {
		for (const { layout, mobile } of [
			{ layout: 'desktop', mobile: false },
			{ layout: 'mobile', mobile: true },
		]) {
			writeFileSync(
				join(outDir, `${surface}-${theme}-${layout}.svg`),
				renderSurface(surface, theme, mobile, stats),
			);
		}
	}
}
console.log(`wrote typography proof SVGs to ${outDir}`);

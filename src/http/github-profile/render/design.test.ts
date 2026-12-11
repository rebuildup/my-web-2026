import { describe, expect, it } from 'vitest';
import {
	TYPE,
	TYPE_SCALE,
	type TypeName,
	canvasSpec,
	resolveTypeTier,
	typeTable,
} from './design.ts';

/**
 * §29.21 type-ladder contract. The point is not "tokens exist" but
 * that every role is a projection of ONE ladder, and the old
 * out-of-scale 50px numeral cannot come back through a renderer
 * override (visual acceptance is still a human gate).
 */

describe('§29.21 shared type ladder', () => {
	it('tiers are strictly increasing and line boxes snap to the 4px baseline', () => {
		for (const canvas of ['desktop', 'mobile'] as const) {
			const scale = TYPE_SCALE[canvas];
			for (let i = 1; i < scale.length; i += 1) {
				expect(scale[i].size).toBeGreaterThan(scale[i - 1].size);
				expect(scale[i].track).toBeLessThanOrEqual(scale[i - 1].track);
			}
			for (const step of scale) expect(step.lh % canvasSpec(canvas === 'mobile').baseline).toBe(0);
		}
	});

	it('measured figures sit below the owner identity, not above it', () => {
		expect(TYPE.heroNum.size).toBeLessThan(TYPE.hero.size);
		expect(TYPE.heroNum.weight).toBeLessThan(TYPE.hero.weight);
		expect(TYPE.rankGrade.size).toBeLessThanOrEqual(TYPE.display.size);
		expect(TYPE.stat.size).toBeLessThan(TYPE.heroNum.size);
		expect(TYPE.unit.size).toBeLessThan(TYPE.heroNum.size);
	});

	it('mobile re-resolves the same tiers instead of patching per-role sizes', () => {
		const mobile = typeTable(canvasSpec(true));
		for (const name of Object.keys(TYPE) as TypeName[]) {
			expect(mobile[name].size).toBe(TYPE_SCALE.mobile[resolveTypeTier(name)].size);
		}
		expect(mobile.heroNum.size).toBeLessThan(mobile.hero.size);
	});

	it('positive tracking belongs only to uppercase kicker roles', () => {
		for (const [name, role] of Object.entries(TYPE)) {
			if (role.track > 0) expect(['kicker', 'title', 'display', 'surface']).toContain(name);
		}
	});
});

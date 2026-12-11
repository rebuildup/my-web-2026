/**
 * workshop/textures — the generated surfaces of the Workshop Floor
 * (Issue #1266, Proposal L).
 *
 * Every surface in the workshop world is a MATERIAL, and every
 * material is generated here as an inline SVG data URI: no binary
 * asset, no fetch, identical bytes on every render. The pairs are
 * appearance-aware — the light appearance is the day bench, the dark
 * appearance the same bench at night under the desk lamp.
 *
 * Consumers spread a pair into a Panda conditional value:
 *
 *   css({ backgroundImage: workshopTextures.wood })
 *
 * where each entry is `{ base, _dark }` — Panda resolves the pair
 * per appearance exactly like a semantic token would.
 */

function svgUri(svg: string): string {
	return `url("data:image/svg+xml,${svg
		.replace(/#/g, '%23')
		.replace(/</g, '%3C')
		.replace(/>/g, '%3E')
		.replace(/"/g, "'")
		.replace(/\s+/g, ' ')
		.trim()}")`;
}

/**
 * Wood planks — the workshop floor and bench top. Long horizontal
 * boards with grain streaks and a seam every board. The light
 * appearance is pale workshop pine; the dark one is the same bench
 * after lights-out, kept dark enough that `text.*` ink still reads.
 */
const woodSvg = (seam: string, grain: string, board: string) => `
<svg xmlns='http://www.w3.org/2000/svg' width='240' height='120' viewBox='0 0 240 120'>
  <rect width='240' height='120' fill='${board}'/>
  ${[8, 38, 68, 98].map((y) => `<rect x='0' y='${y}' width='240' height='2' fill='${seam}' opacity='0.55'/>`).join('')}
  ${[12, 22, 46, 55, 74, 83, 106].map((y) => `<path d='M0 ${y} Q 60 ${y + 3} 120 ${y} T 240 ${y - 2}' stroke='${grain}' stroke-width='1.2' fill='none' opacity='0.35'/>`).join('')}
  ${[30, 80, 112].map((y) => `<path d='M0 ${y} Q 80 ${y - 4} 160 ${y} T 240 ${y + 3}' stroke='${grain}' stroke-width='0.8' fill='none' opacity='0.22'/>`).join('')}
</svg>`;

/**
 * Cutting mat — the green gridded surface work is laid out on.
 * Fine 10-unit squares with a heavier 50-unit line, the way a real
 * self-healing mat is printed.
 */
const matSvg = (base: string, fine: string, heavy: string) => `
<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200' viewBox='0 0 200 200'>
  <rect width='200' height='200' fill='${base}'/>
  ${Array.from({ length: 20 }, (_, i) => `<path d='M${(i + 1) * 10} 0 V200 M0 ${(i + 1) * 10} H200' stroke='${fine}' stroke-width='0.6' opacity='0.5'/>`).join('')}
  ${[0, 50, 100, 150, 200].map((p) => `<path d='M${p} 0 V200 M0 ${p} H200' stroke='${heavy}' stroke-width='1.4' opacity='0.75'/>`).join('')}
</svg>`;

/**
 * Pegboard — the wall the tools hang on. A regular dot grid with
 * slightly larger holes at intersections, like a shop pegboard.
 */
const pegboardSvg = (base: string, hole: string) => `
<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96' viewBox='0 0 96 96'>
  <rect width='96' height='96' fill='${base}'/>
  ${Array.from({ length: 8 }, (_, r) =>
		Array.from(
			{ length: 8 },
			(_, c) =>
				`<circle cx='${c * 12 + 6}' cy='${r * 12 + 6}' r='1.6' fill='${hole}' opacity='0.8'/>`,
		).join(''),
	).join('')}
</svg>`;

/**
 * Cork — the wall the finished work is pinned to. A dense scatter of
 * tiny flecks over the board colour.
 */
const corkSvg = (base: string, fleck: string, dark: string) => `
<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140' viewBox='0 0 140 140'>
  <rect width='140' height='140' fill='${base}'/>
  ${Array.from({ length: 60 }, (_, i) => {
		const x = (i * 37) % 140;
		const y = (i * 53) % 140;
		const r = 0.8 + ((i * 7) % 3) * 0.5;
		return `<circle cx='${x}' cy='${y}' r='${r}' fill='${i % 3 === 0 ? dark : fleck}' opacity='0.55'/>`;
	}).join('')}
</svg>`;

/**
 * Brushed metal — the machined surface of tags, clips and faceplates.
 * Fine horizontal streaks over the stock colour, the way a brushed
 * aluminium offcut looks under the bench lamp.
 */
const metalBrushSvg = (base: string, streak: string, shine: string) => `
<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'>
  <rect width='120' height='120' fill='${base}'/>
  ${Array.from({ length: 14 }, (_, i) => {
		const y = i * 9 + 3;
		return `<path d='M0 ${y} H120' stroke='${streak}' stroke-width='0.7' opacity='0.4'/><path d='M0 ${y + 3} H120' stroke='${shine}' stroke-width='0.5' opacity='0.3'/>`;
	}).join('')}
</svg>`;

/**
 * Graph paper — the notebook grid for notes and memos.
 */
const graphSvg = (line: string, major: string) => `
<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'>
  <rect width='120' height='120' fill='none'/>
  ${Array.from({ length: 12 }, (_, i) => `<path d='M${(i + 1) * 10} 0 V120 M0 ${(i + 1) * 10} H120' stroke='${line}' stroke-width='0.5' opacity='0.5'/>`).join('')}
  ${[0, 60, 120].map((p) => `<path d='M${p} 0 V120 M0 ${p} H120' stroke='${major}' stroke-width='1' opacity='0.7'/>`).join('')}
</svg>`;

export interface WorkshopTexture {
	readonly base: string;
	readonly _dark: string;
}

export const workshopTextures = {
	/** Wood planks — floor / bench top. */
	wood: {
		base: svgUri(woodSvg('#6d4526', '#8a5a34', '#c49a6b')),
		_dark: svgUri(woodSvg('#241a12', '#33261a', '#3a2c22')),
	},
	/** Finer pale wood — shelf planks and the counter edge. */
	woodPale: {
		base: svgUri(woodSvg('#b98d5f', '#a97e52', '#dcbd93')),
		_dark: svgUri(woodSvg('#2e231a', '#3d2f22', '#4a3a28')),
	},
	/** Cutting mat — the gridded work surface. */
	mat: {
		base: svgUri(matSvg('#a9c2ae', '#8fb09a', '#6f9478')),
		_dark: svgUri(matSvg('#1f2c25', '#2b3d32', '#3f5a4a')),
	},
	/** Pegboard — the wall the tools hang on. */
	pegboard: {
		base: svgUri(pegboardSvg('#b7a684', '#6f5f42')),
		_dark: svgUri(pegboardSvg('#3a352a', '#0f0d08')),
	},
	/** Cork — the wall the work is pinned to. */
	cork: {
		base: svgUri(corkSvg('#d3ac7c', '#b98f5c', '#8a6a42')),
		_dark: svgUri(corkSvg('#4a3a28', '#3a2d1e', '#241a10')),
	},
	/** Graph paper — notes and memos. */
	graph: {
		base: svgUri(graphSvg('#d8cdb2', '#b7a988')),
		_dark: svgUri(graphSvg('#3d362a', '#554a38')),
	},
	/** Brushed metal — engraved tags, binder stock, faceplates. */
	metalBrush: {
		base: svgUri(metalBrushSvg('#a9b0b7', '#8b929a', '#c3c9cf')),
		_dark: svgUri(metalBrushSvg('#565c63', '#454b52', '#6e747c')),
	},
} as const satisfies Record<string, WorkshopTexture>;

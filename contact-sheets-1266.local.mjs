#!/usr/bin/env node
// contact-sheets-1266 — build the 4 contact sheets (viewport x scheme)
// per proposal from first-view webps. Issue #1266 evidence aid.
// usage: node contact-sheets-1266.local.mjs <proposalDir>
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const dir = process.argv[2];
const fvDir = join(dir, 'first-view');
const ROUTE_ORDER = [
	'index', 'about', 'portfolio', 'portfolio-aulymo-v03', 'tools',
	'tools-color-palette', 'stack', 'activity', 'contact', 'now',
	'links', 'keyboard', 'commission', 'design-system', 'projects-dotfiles',
];
const CELL_W = 360, CELL_H = 225, LABEL_H = 22, GAP = 8, PAD = 16;
const COLS = 4;

const files = readdirSync(fvDir).filter((f) => f.endsWith('.webp'));
for (const viewport of ['desktop', 'mobile']) {
	for (const scheme of ['light', 'dark']) {
		const picks = ROUTE_ORDER.map((r) =>
			files.find((f) => f.startsWith(`${r}--${viewport}-${scheme}`)),
		).filter(Boolean);
		if (picks.length === 0) continue;
		const rows = Math.ceil(picks.length / COLS);
		const W = PAD * 2 + COLS * CELL_W + (COLS - 1) * GAP;
		const H = PAD * 2 + rows * (CELL_H + LABEL_H) + (rows - 1) * GAP;
		const composites = [];
		for (let i = 0; i < picks.length; i++) {
			const f = picks[i];
			const route = f.split('--')[0];
			const col = i % COLS, row = Math.floor(i / COLS);
			const x = PAD + col * (CELL_W + GAP);
			const y = PAD + row * (CELL_H + LABEL_H + GAP);
			const img = await sharp(join(fvDir, f))
				.resize(CELL_W, CELL_H, { fit: 'contain', background: '#202024' })
				.png()
				.toBuffer();
			composites.push({ input: img, left: x, top: y });
			const label = Buffer.from(
				`<svg width="${CELL_W}" height="${LABEL_H}"><rect width="100%" height="100%" fill="#202024"/><text x="6" y="15" font-family="monospace" font-size="11" fill="#e8e6e3">${route}</text></svg>`,
			);
			composites.push({ input: label, left: x, top: y + CELL_H });
		}
		const bg = Buffer.from(
			`<svg width="${W}" height="${H}"><rect width="100%" height="100%" fill="#141316"/></svg>`,
		);
		await sharp(bg)
			.composite(composites)
			.webp({ quality: 84 })
			.toFile(join(dir, `contact-sheet-${viewport}-${scheme}.webp`));
		console.log('sheet', viewport, scheme, `${picks.length} routes`);
	}
}

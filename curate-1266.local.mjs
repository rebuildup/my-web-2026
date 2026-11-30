#!/usr/bin/env node
// curate-1266 — PNG capture parts -> webp evidence set under
// my-web-2026-1266caps/img/proposals/<proposal>/{shots,first-view}
// plus manifest.json and contact sheets. Issue #1266.
// usage: node curate-1266.local.mjs <stagingDir> <proposalName> <commit>
import { mkdirSync, readdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { resolve, join, basename } from 'node:path';
import sharp from 'sharp';

const [staging, proposal, commit] = process.argv.slice(2);
const OUT = '/Users/rebui/work/my-web-2026-1266caps/img/proposals';
const dest = join(OUT, proposal);
const shotsDir = join(dest, 'shots');
const fvDir = join(dest, 'first-view');
mkdirSync(shotsDir, { recursive: true });
mkdirSync(fvDir, { recursive: true });

const VIEW_H = 1800; // 900px @ deviceScaleFactor 2
const files = [];
const pngs = readdirSync(staging).filter((f) => f.endsWith('.png')).sort();

for (const png of pngs) {
	const stem = basename(png, '.png');
	const webpName = `${stem}.webp`;
	const src = join(staging, png);
	const meta = await sharp(src).metadata();
	// shots: full part
	await sharp(src).webp({ quality: 82 }).toFile(join(shotsDir, webpName));
	const route = stem.split('--')[0];
	files.push({
		file: `shots/${webpName}`,
		route,
		viewport: stem.includes('--desktop') ? 'desktop' : 'mobile',
		scheme: stem.includes('-dark') ? 'dark' : 'light',
		part: stem.includes('--part') ? Number(stem.split('--part')[1]) : null,
		px: [meta.width, meta.height],
	});
	// first-view: part1 (or the only part) cropped to the first viewport
	const isFirst = !stem.includes('--part') || stem.endsWith('--part1');
	if (isFirst) {
		const fvName = webpName;
		const cropH = Math.min(meta.height, VIEW_H);
		await sharp(src)
			.extract({ left: 0, top: 0, width: meta.width, height: cropH })
			.webp({ quality: 82 })
			.toFile(join(fvDir, fvName));
		files.push({
			file: `first-view/${fvName}`,
			route,
			viewport: stem.includes('--desktop') ? 'desktop' : 'mobile',
			scheme: stem.includes('-dark') ? 'dark' : 'light',
			kind: 'first-view',
			px: [meta.width, cropH],
		});
	}
}

const manifest = {
	proposal,
	commit,
	capturedAt: new Date().toISOString(),
	conditions: {
		viewports: { desktop: '1440x900', mobile: '390x844' },
		schemes: ['light', 'dark'],
		deviceScaleFactor: 2,
		reducedMotion: 'reduce',
		consent: 'denied (seeded)',
	},
	files,
};
writeFileSync(join(dest, 'manifest.json'), JSON.stringify(manifest, null, '\t') + '\n');
console.log(proposal, 'files:', files.length, 'pngs:', pngs.length);

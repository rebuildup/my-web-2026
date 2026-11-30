#!/usr/bin/env node

/**
 * audit-github-profile-motion-frames — Issue #1393 intermediate-state audit.
 *
 * What this does
 * ---------------
 * The static getBBox audit only sees the FINAL geometry: CSS
 * transforms and opacity are invisible to it, so an element sliding
 * outside the canvas or two labels crossing mid-entrance would pass
 * unnoticed. §29.5 makes 途中状態の崩れ an explicit review target.
 *
 * This script loads each committed evidence SVG
 * (`docs/verification/github-profile/v22-motion/svg/`) as a top-level
 * document, pauses every CSS animation at fixed fractions of the
 * longest animation duration, and measures TEXT bounding boxes via
 * `getBoundingClientRect()` — which DOES include the running
 * transforms — for:
 *
 *   - canvas overflow: a visible text box leaving the viewBox
 *   - text-text overlap: two boxes intersecting by more than 2 units
 *     while BOTH are at opacity > 0.4 (a fully transparent element
 *     cannot visually collide)
 *
 * Exit 0 when every variant is clean at every sampled fraction,
 * exit 1 with the offending frame/element list otherwise.
 *
 * Usage
 * -----
 *   node scripts/audit-github-profile-motion-frames.mjs [svg-dir]
 *
 * `svg-dir` defaults to the committed v22-motion evidence directory.
 *
 * Safety
 * ------
 *   - Read-only against the repo; writes nothing.
 *   - No network, no secrets, no deploy.
 */

import { chromium } from '@playwright/test';
import { readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_DIR = join(REPO_ROOT, 'docs', 'verification', 'github-profile', 'v22-motion', 'svg');
const dir = resolve(process.argv[2] ?? DEFAULT_DIR);
const files = readdirSync(dir)
	.filter((f) => f.endsWith('.svg'))
	.sort();
const FRACTIONS = [0, 0.15, 0.3, 0.5, 0.7, 0.85, 1];

if (files.length === 0) {
	console.error(`[audit-motion-frames] no SVG files under ${dir}`);
	process.exit(2);
}

const browser = await chromium.launch();
const page = await browser.newPage();
let totalIssues = 0;

for (const f of files) {
	await page.goto(pathToFileURL(join(dir, f)).href);
	const res = await page.evaluate((fractions) => {
		const svg = document.querySelector('svg');
		const anims = document.getAnimations();
		const W = +svg.getAttribute('width');
		const H = +svg.getAttribute('height');
		const svgRect = svg.getBoundingClientRect();
		const sx = svgRect.width / W;
		const sy = svgRect.height / H;
		const animEnd = (a) => {
			const t = a.effect.getComputedTiming();
			if (Number.isFinite(t.endTime)) return t.endTime;
			return (t.duration ?? 0) + Math.max(0, t.delay ?? 0);
		};
		const maxDur = Math.max(0, ...anims.map(animEnd));
		const issues = [];
		for (const frac of fractions) {
			for (const a of anims) a.currentTime = maxDur * frac;
			void svgRect.top; // force style flush
			const texts = [...svg.querySelectorAll('text')].map((t) => {
				const cs = getComputedStyle(t);
				const r = t.getBoundingClientRect();
				let opacity = Number.parseFloat(cs.opacity);
				for (let p = t.parentElement; p && p !== svg; p = p.parentElement)
					opacity *= Number.parseFloat(getComputedStyle(p).opacity);
				const notRendered = cs.visibility === 'hidden' || cs.visibility === 'collapse';
				return {
					txt: (t.textContent || '').slice(0, 24),
					opacity: notRendered ? 0 : opacity,
					x: (r.left - svgRect.left) / sx,
					y: (r.top - svgRect.top) / sy,
					w: r.width / sx,
					h: r.height / sy,
				};
			});
			const vis = texts.filter((t) => t.opacity > 0.4);
			for (const t of vis) {
				if (t.x < -1 || t.y < -1 || t.x + t.w > W + 1 || t.y + t.h > H + 1)
					issues.push(
						`t=${frac} overflow "${t.txt}" x=${t.x.toFixed(0)} y=${t.y.toFixed(0)} ${t.w.toFixed(0)}x${t.h.toFixed(0)} canvas=${W}x${H} op=${t.opacity.toFixed(2)}`,
					);
			}
			for (let i = 0; i < vis.length; i++) {
				for (let j = i + 1; j < vis.length; j++) {
					const a = vis[i];
					const b = vis[j];
					const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
					const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
					if (ox > 2 && oy > 2)
						issues.push(
							`t=${frac} overlap "${a.txt}" x "${b.txt}" ox=${ox.toFixed(1)} oy=${oy.toFixed(1)}`,
						);
				}
			}
		}
		return { W, H, issues: [...new Set(issues)] };
	}, FRACTIONS);
	console.log(`== ${f} ${res.W}x${res.H} issues=${res.issues.length}`);
	for (const i of res.issues.slice(0, 15)) console.log('  ', i);
	totalIssues += res.issues.length;
}
await browser.close();
console.log(`[audit-motion-frames] TOTAL issues=${totalIssues}`);
process.exit(totalIssues === 0 ? 0 : 1);

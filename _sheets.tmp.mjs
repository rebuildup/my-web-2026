import sharp from 'sharp';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
const jobs = [
  ['/Users/rebui/work/my-web-2026-1266d/img/proposals/d-screening-room/first-view', '/Users/rebui/work/my-web-2026-1266d/img/proposals/d-screening-room/contact-sheet'],
  ['/Users/rebui/work/my-web-2026-1266e/img/proposals/e-control-surface/first-view', '/Users/rebui/work/my-web-2026-1266e/img/proposals/e-control-surface/contact-sheet'],
  ['/Users/rebui/work/my-web-2026-1266f/img/proposals/f-festival-grounds/first-view', '/Users/rebui/work/my-web-2026-1266f/img/proposals/f-festival-grounds/contact-sheet'],
];
const routes = ['index','about','now','portfolio','portfolio-my-web-2026','stack','activity','tools','keyboard','contact'];
for (const [src, dest] of jobs) {
  for (const vp of ['desktop','mobile']) for (const sch of ['light','dark']) {
    const files = routes.map(r => join(src, `${r}--${vp}-${sch}-firstview.webp`));
    const tw = vp === 'desktop' ? 360 : 195, th = vp === 'desktop' ? 225 : 422;
    const cols = 5, rows = 2, gap = 8;
    const W = cols * tw + (cols - 1) * gap, H = rows * th + (rows - 1) * gap;
    const composites = [];
    for (let i = 0; i < files.length; i++) {
      const img = await sharp(files[i]).resize(tw, th, { fit: 'cover' }).toBuffer();
      composites.push({ input: img, left: (i % cols) * (tw + gap), top: Math.floor(i / cols) * (th + gap) });
    }
    await sharp({ create: { width: W, height: H, channels: 3, background: '#888' } }).composite(composites).webp({ quality: 82 }).toFile(`${dest}-${vp}-${sch}.webp`);
    console.log('sheet', dest, vp, sch);
  }
}

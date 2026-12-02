import sharp from 'sharp';
import { readdirSync, mkdirSync } from 'node:fs';
import { join, basename } from 'node:path';
const jobs = [
  ['/tmp/prop-captures-full/d', '/Users/rebui/work/my-web-2026-1266d/img/proposals/d-screening-room/full-page'],
  ['/tmp/prop-captures-full/e', '/Users/rebui/work/my-web-2026-1266e/img/proposals/e-control-surface/full-page'],
  ['/tmp/prop-captures-full/f', '/Users/rebui/work/my-web-2026-1266f/img/proposals/f-festival-grounds/full-page'],
];
for (const [src, dest] of jobs) {
  mkdirSync(dest, { recursive: true });
  let n = 0;
  for (const f of readdirSync(src).filter(f => f.endsWith('.png'))) {
    const img = sharp(join(src, f));
    const meta = await img.metadata();
    const name = basename(f, '.png');
    const MAXH = 12000;
    if (meta.height <= 16000) {
      await img.webp({ quality: 80 }).toFile(join(dest, `${name}-full.webp`));
      n++;
    } else {
      const parts = Math.ceil(meta.height / MAXH);
      for (let i = 0; i < parts; i++) {
        const top = i * MAXH;
        const h = Math.min(MAXH, meta.height - top);
        await sharp(join(src, f)).extract({ left: 0, top, width: meta.width, height: h }).webp({ quality: 80 }).toFile(join(dest, `${name}-full-part${i + 1}.webp`));
      }
      n += parts;
    }
  }
  console.log(dest, n);
}

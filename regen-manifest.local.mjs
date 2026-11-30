import { readdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
const dir = process.argv[2];
const proposal = dir.split('/').pop();
const old = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'));
const files = [];
for (const sub of ['shots', 'first-view']) {
  const d = join(dir, sub);
  for (const f of readdirSync(d).filter((x) => x.endsWith('.webp')).sort()) {
    const stem = f.replace(/\.webp$/, '');
    const meta = await sharp(join(d, f)).metadata();
    const entry = {
      file: `${sub}/${f}`,
      route: stem.split('--')[0],
      viewport: stem.includes('--desktop') ? 'desktop' : 'mobile',
      scheme: stem.includes('-dark') ? 'dark' : 'light',
      px: [meta.width, meta.height],
    };
    if (sub === 'shots') entry.part = stem.includes('--part') ? Number(stem.split('--part')[1]) : null;
    else entry.kind = 'first-view';
    files.push(entry);
  }
}
const manifest = { ...old, capturedAt: new Date().toISOString(), files };
writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest, null, '\t') + '\n');
console.log(proposal, files.length);

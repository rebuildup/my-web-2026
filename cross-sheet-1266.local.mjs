import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
const OUT = '/Users/rebui/work/my-web-2026-1266caps/img/proposals';
const PROPS = ['baseline-1266v3', 'poster-plate', 'field-ledger', 'the-venue'];
const LABELS = ['BASELINE', 'A · POSTER-PLATE', 'B · FIELD-LEDGER', 'C · THE-VENUE'];
const ROUTES = ['index','about','portfolio','portfolio-aulymo-v03','tools','tools-color-palette','stack','activity','contact','now','links','keyboard','commission','design-system','projects-dotfiles'];
const ROW_LABEL_W = 96, CELL_W = 288, CELL_H = 170, GAP = 8, PAD = 16, ROW_H = CELL_H + 26;
const W = PAD*2 + ROW_LABEL_W + PROPS.length*CELL_W + (PROPS.length-1)*GAP;
const H = PAD*2 + ROUTES.length*ROW_H + (ROUTES.length-1)*GAP;
const composites = [];
const bg = Buffer.from(`<svg width="${W}" height="${H}"><rect width="100%" height="100%" fill="#141316"/></svg>`);
for (let r = 0; r < ROUTES.length; r++) {
  const route = ROUTES[r];
  const y = PAD + r*(ROW_H+GAP);
  const rl = Buffer.from(`<svg width="${ROW_LABEL_W}" height="${ROW_H}"><text x="4" y="20" font-family="monospace" font-size="12" fill="#e8e6e3">${route}</text></svg>`);
  composites.push({ input: rl, left: PAD, top: y });
  for (let p = 0; p < PROPS.length; p++) {
    const f = join(OUT, PROPS[p], 'first-view', `${route}--desktop-light--part1.webp`);
    const exists = readdirSync(join(OUT, PROPS[p], 'first-view')).includes(`${route}--desktop-light--part1.webp`)
      || readdirSync(join(OUT, PROPS[p], 'first-view')).includes(`${route}--desktop-light.webp`);
    const name = exists ? (`${route}--desktop-light--part1.webp` ) : null;
    let file = null;
    try { readdirSync(join(OUT, PROPS[p], 'first-view')); } catch {}
    const dirFiles = readdirSync(join(OUT, PROPS[p], 'first-view'));
    file = dirFiles.find(f => f === `${route}--desktop-light--part1.webp`) || dirFiles.find(f => f === `${route}--desktop-light.webp`);
    const x = PAD + ROW_LABEL_W + p*(CELL_W+GAP);
    if (file) {
      const img = await sharp(join(OUT, PROPS[p], 'first-view', file))
        .resize(CELL_W, CELL_H-24, { fit: 'contain', background: '#202024' }).png().toBuffer();
      composites.push({ input: img, left: x, top: y });
    } else {
      const ph = Buffer.from(`<svg width="${CELL_W}" height="${CELL_H-24}"><rect width="100%" height="100%" fill="#202024"/><text x="8" y="80" font-family="monospace" font-size="12" fill="#888">missing</text></svg>`);
      composites.push({ input: ph, left: x, top: y });
    }
    const hl = Buffer.from(`<svg width="${CELL_W}" height="24"><rect width="100%" height="100%" fill="#202024"/><text x="6" y="16" font-family="monospace" font-size="10" fill="#9a978f">${LABELS[p]}</text></svg>`);
    composites.push({ input: hl, left: x, top: y + CELL_H - 24 });
  }
}
await sharp(bg).composite(composites).webp({ quality: 84 }).toFile(join(OUT, 'cross-proposal-firstview-desktop-light.webp'));
console.log('cross sheet', W, 'x', H);

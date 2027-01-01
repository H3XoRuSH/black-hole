import type { Run } from './starwake.js';

const ink = '#142d27';
const light = '#d4ed91';
const fighter = [
  '01111000000000000',
  '00122110000000000',
  '10012221111100000',
  '11111211222111000',
  '12222211111111111',
  '11111222222211100',
  '10012221111100000',
  '00122110000000000',
  '01111000000000000',
];
const drone = ['100000001', '111000111', '011111110', '112212211', '011111110', '111000111', '100000001'];
const armor = ['0111100111110', '0001111111100', '0111222222110', '1112111112111', '1222112212221', '1112111112111', '0111222222110', '0001111111100', '0111100111110'];
const dread = [
  '11111000000000000', '00111111000000110', '00011221110001110', '00001112211111100',
  '01111111222111110', '11122211112111211', '01121111121112111', '00111222112111210',
  '11112212212111111', '00111222112111210', '01121111121112111', '11122211112111211',
  '01111111222111110', '00001112211111100', '00011221110001110', '00111111000000110', '11111000000000000',
];
const shield = ['000010000', '000111000', '001121100', '011222110', '112222211', '011222110', '001121100', '000111000', '000010000'];
const spread = ['100100100', '110110110', '011011011', '110110110', '100100100'];

export function draw(c: CanvasRenderingContext2D, r: Run) {
  function box(x: number, y: number, w = 1, h = 1, color = ink) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function sprite(rows: string[], x: number, y: number, scale = 1, flash = false) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        if (row[i] !== '0') box(x + (i - (row.length >> 1)) * scale, y + (j - (rows.length >> 1)) * scale,
          scale, scale, (row[i] === '1') !== flash ? ink : light);
      }
    });
  }
  box(0, 0, 320, 144, light);
  for (let i = 0; i < 90; i++) {
    const x = 320 - (i * 137 + r.tick * (1 + i % 3) / 5) % 324;
    const y = i * i * 7 % 143;
    box(x, y, 1 + i % 2, 1, '#8bb571');
    if (i % 13 === 0) {
      box(x - 1, y, 3);
      box(x, y - 1, 1, 3);
    }
  }
  // A striped moon behind the nearer ridge.
  const moon = 370 - (130 + r.tick / 45) % 400;
  for (let y = -24; y <= 24; y++) {
    const w = Math.round(Math.sqrt(576 - y * y));
    if (y % 7 !== 2) box(moon - w, 40 + y, w * 2, 1, '#bcda83');
  }
  for (let x = 0; x < 320; x += 2) {
    const a = x + Math.floor(r.tick / 4);
    const height = Math.round(6 + 4 * Math.sin(a / 24) + 3 * Math.cos(a / 9) + Math.sin(a));
    box(x, 144 - height, 2, 15, '#9dc476');
    box(x, 143 - Math.round(2 * Math.sin((x + r.tick) / 11)), 2, 5, '#6d975f');
  }
  for (const f of r.foes) {
    const big = f.size === 17;
    sprite(big ? dread : f.size === 6 ? armor : drone, f.x, f.y, big ? 2 : 1, !!f.flash);
    if (big) box(f.x - 16, f.y - 20, f.hp, 2);
  }
  for (const s of r.shots) {
    if (s.hostile) {
      box(s.x - 2, s.y - 2, 5, 5);
      box(s.x - 1, s.y - 1, 3, 3, light);
    } else box(s.x, s.y, 6, 2);
  }
  for (const d of r.drops) {
    box(d.x - 7, d.y - 7, 15, 15);
    box(d.x - 6, d.y - 6, 13, 13, light);
    sprite(d.shield ? shield : spread, d.x, d.y);
  }
  if (r.lives) {
    sprite(fighter, r.x, r.y);
    box(r.x - 13 - r.tick % 4, r.y, 4 + r.tick % 4, 1);
    if (r.shield && (r.shield > 45 || r.tick % 8 < 4)) {
      for (let i = 0; i < 36; i++) box(r.x + 12 * Math.cos(i * Math.PI / 18), r.y + 10 * Math.sin(i * Math.PI / 18));
    }
  }
  for (const p of r.sparks) {
    for (let i = 0; i < 10; i++) box(p.x + p.age * Math.cos(i * 5), p.y + p.age * Math.sin(i * 5), 2, 2);
  }
}

import type { Flight } from '../types/shared.js';

const waveLength = 900;
export const waveAt = (tick: number) => 1 + Math.floor(tick / waveLength);
export const rank = (a: Flight, b: Flight) => b.score - a.score || b.lives - a.lives;

export type Point = { x: number; y: number };
type Shot = Point & { dy: number; hostile: boolean };
type Foe = Point & { base: number; born: number; hp: number; size: number; flash: number };

export function launch(seed: number) {
  return {
    seed, tick: 0, score: 0, lives: 3, wave: 1, x: 40, y: 72, shield: 0, spread: 0,
    foes: [] as Foe[], shots: [] as Shot[], drops: [] as (Point & { shield: boolean })[],
    sparks: [] as (Point & { age: number })[],
  };
}
export type Run = ReturnType<typeof launch>;

// Only the course clock consumes randomness. Collisions never advance the sequence.
function lane(run: Run) {
  run.seed = (Math.imul(1664525, run.seed) + 1013904223) >>> 0;
  return 24 + (run.seed >>> 16) % 96;
}

const near = (a: Point, b: Point, radius: number) =>
  Math.abs(a.x - b.x) <= radius && Math.abs(a.y - b.y) <= radius;

function hit(r: Run) {
  if (r.shield) return;
  r.lives--;
  r.shield = 120;
  r.sparks.push({ x: r.x, y: r.y, age: 0 });
}

export function step(r: Run, target?: Point) {
  if (!r.lives) return;
  const t = r.tick++;
  const phase = t % waveLength;
  r.wave = waveAt(r.tick);
  const boss = waveAt(t) % 3 === 0;
  // Cap difficulty, keeping the spawn and firing intervals playable indefinitely.
  const difficulty = Math.min(8, waveAt(t));
  const dx = target ? target.x - r.x : 0;
  const dy = target ? target.y - r.y : 0;
  const scale = Math.max(1, Math.hypot(dx, dy) / 2);
  r.x = Math.max(12, Math.min(238, r.x + dx / scale));
  r.y = Math.max(9, Math.min(135, r.y + dy / scale));
  if (r.shield) r.shield--;
  if (r.spread) r.spread--;
  if (t % 9 === 0) {
    for (const slope of r.spread ? [-0.65, 0, 0.65] : [0]) {
      r.shots.push({ x: r.x + 8, y: r.y, dy: slope, hostile: false });
    }
  }

  if (phase === 90 || phase === 510) {
    const y = lane(r);
    r.drops.push({ x: 326, y, shield: !!(r.seed & 0x100) });
  }
  if (boss ? phase === 0 : phase < 780 && phase % (68 - difficulty * 6) === 0) {
    const base = lane(r);
    const size = boss ? 17 : r.seed & 8 ? 6 : 4;
    r.foes.push({ x: 338, y: base, base, born: t, size, flash: 0,
      hp: boss ? difficulty * 4 + 8 : size === 6 ? 2 : 1 });
  }
  for (const d of r.drops) {
    d.x -= 1.25;
    if (near(d, r, 10)) {
      if (d.shield) r.shield = 360;
      else r.spread = 360;
      d.x = -20;
    }
  }
  r.drops = r.drops.filter((d) => d.x > -10);
  for (const f of r.foes) {
    const age = t - f.born;
    const big = f.size === 17;
    if (f.flash) f.flash--;
    if (big) {
      f.x = Math.max(274, f.x - 1);
      f.y = 72 + 46 * Math.sin(age / 68 + f.base);
      if (age % (102 - difficulty * 7) === 40) {
        for (const slope of [-0.55, 0, 0.55]) {
          r.shots.push({ x: f.x - 15, y: f.y, dy: slope, hostile: true });
        }
      }
      if (age === waveLength - 1) f.hp = 0;
    } else {
      f.x -= 1.1 + difficulty * 0.13;
      f.y = f.base + Math.sin(age / 26) * 15;
      if (f.size === 6 && age === 60) r.shots.push({ x: f.x, y: f.y, dy: 0, hostile: true });
    }
    if (near(f, r, f.size + 3)) {
      hit(r);
      if (!big) f.hp = 0;
    }
  }
  for (const s of r.shots) {
    s.x += s.hostile ? -1.9 : 4;
    s.y += s.dy;
    if (s.hostile) {
      if (near(s, r, 5)) {
        hit(r);
        s.x = -20;
      }
    } else {
      const f = r.foes.find((f) => f.hp && f.x < 320 && near(s, f, f.size + 1));
      if (!f) continue;
      s.x = -20;
      f.flash = 4;
      if (--f.hp === 0) {
        r.score += f.size === 17 ? 2000 : f.size === 6 ? 250 : 100;
        r.sparks.push({ x: f.x, y: f.y, age: 0 });
      }
    }
  }
  r.foes = r.foes.filter((f) => f.hp && f.x > -20);
  r.shots = r.shots.filter((s) => s.x > -5 && s.x < 324 && s.y > 0 && s.y < 144);
  r.sparks = r.sparks.filter((p) => ++p.age < 16);
}

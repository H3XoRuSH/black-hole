import type { DrawingPoint, DrawingSnapshot, DrawingStroke } from '../types/shared.js';

export const width = 600;
export const height = 400;

export function blankDrawing(roundId: string): DrawingSnapshot {
  return { roundId, sequence: 0, groups: [] };
}

function pixel({ x, y }: DrawingPoint) {
  return { x: Math.round(x * (width - 1)), y: Math.round(y * (height - 1)) };
}

// Use the same integer raster on both sides so fills and checkpoints agree exactly.
export function paint(pixels: Uint32Array, stroke: DrawingStroke) {
  if (stroke.action === 'undo') return;
  if (stroke.action === 'clear') {
    pixels.fill(0xffffffff);
    return;
  }
  const rgb = parseInt(stroke.color.slice(1), 16);
  const ink = (0xff000000 | (rgb & 255) << 16 | (rgb & 0xff00) | rgb >> 16) >>> 0;
  if (stroke.action === 'fill') {
    const { x, y } = pixel(stroke.point);
    const first = y * width + x;
    const target = pixels[first];
    if (target === ink) return;
    const queue = new Int32Array(pixels.length);
    let count = 0;
    function add(index: number) {
      if (pixels[index] !== target) return;
      pixels[index] = ink;
      queue[count++] = index;
    }
    add(first);
    for (let i = 0; i < count; i++) {
      const index = queue[i];
      if (index % width) add(index - 1);
      if (index % width !== width - 1) add(index + 1);
      add(index - width);
      add(index + width);
    }
    return;
  }

  const radius = stroke.width / 2;
  let prev = pixel(stroke.points[0]);
  for (const point of stroke.points) {
    const next = pixel(point);
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const steps = Math.max(1, Math.abs(dx), Math.abs(dy));
    for (let i = 1; i <= steps; i++) {
      const x = Math.round(prev.x + dx * i / steps);
      const y = Math.round(prev.y + dy * i / steps);
      for (let j = -Math.floor(radius); j <= radius; j++) {
        if (y + j < 0 || y + j >= height) continue;
        const span = Math.floor(Math.sqrt(radius * radius - j * j));
        const row = (y + j) * width;
        pixels.fill(ink, row + Math.max(0, x - span), row + Math.min(width, x + span + 1));
      }
    }
    prev = next;
  }
}

export function replay(drawing: DrawingSnapshot, pixels: Uint32Array) {
  if (drawing.checkpoint) pixels.set(new Uint32Array(drawing.checkpoint));
  else pixels.fill(0xffffffff);
  for (const group of drawing.groups) {
    for (const stroke of group) paint(pixels, stroke);
  }
}

export function record(drawing: DrawingSnapshot, stroke: DrawingStroke) {
  const groups = drawing.groups;
  if (stroke.action === 'undo') {
    if (!groups.pop()) return false;
  } else {
    const last = groups.at(-1);
    if (stroke.action === 'line' && !stroke.start && last?.[0].action === 'line') last.push(stroke);
    else groups.push([stroke]);

    // Retain 15 undo gestures. Bound even a continuous pointer drag.
    while (groups.length > 15 || groups.reduce((sum, group) => sum + group.length, 0) > 512) {
      if (!drawing.checkpoint) {
        const base = new Uint32Array(width * height);
        base.fill(0xffffffff);
        drawing.checkpoint = base.buffer;
      }
      const base = new Uint32Array(drawing.checkpoint);
      for (const item of groups.shift()!) paint(base, item);
    }
  }
  drawing.sequence++;
  return true;
}

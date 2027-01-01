import type { SnakesLaddersGameState } from '../types/shared.js';

export function describeRoll(state: SnakesLaddersGameState) {
  const { lastMove: move, lastRoll: roll, gridSize, positions } = state;
  if (!move || !roll) return null;
  const { from, to, finalTo, snakeOrLadder, player } = move;
  const finish = gridSize ** 2;
  const steps = Array.from({ length: roll }, (_, i) => finish - Math.abs(finish - (from + i + 1)));
  const destination = state.snakes[to] ?? state.ladders[to] ?? to;
  if (steps[steps.length - 1] !== to || destination !== finalTo || positions[player] !== finalTo) return null;
  const bounce = from + roll > finish ? ` → ${finish}` : '';
  const jump = snakeOrLadder ? ` · ${snakeOrLadder} → ${finalTo}` : '';
  const caption = `P${player} · ${from} + ${roll}${bounce} → ${to}${jump}`;
  return { steps, caption, move };
}

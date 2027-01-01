import { randomInt } from 'node:crypto';
import type { Socket } from 'socket.io';
import type { Flight, Player, Room, StarwakeState } from '../../src/types/shared.js';
import { waveAt, rank } from '../../src/utils/starwake.js';

export const noTurns = true;

export function createInitialState(id: string) {
  return { players: [{ id, player: 1, ready: false }], winner: '' };
}

export function resetState(players: Player[]): StarwakeState {
  const serverNow = Date.now();
  const flights: Record<number, Flight> = {};
  for (const p of players) {
    p.ready = false;
    flights[p.player] = { tick: 0, score: 0, lives: 3, wave: 1 };
  }
  return { players, flights, seed: randomInt(1, 2 ** 32), startsAt: null, serverNow, winner: '' };
}

export function onGameStart(room: Room) {
  room.gameState = resetState(room.gameState.players);
}

function finishRace(state: StarwakeState) {
  const best = Object.values(state.flights).sort(rank)[0];
  const leaders = state.players.filter((p) => !rank(best, state.flights[p.player]));
  state.winner = state.players.length === 1
    ? `Final score: ${best.score}`
    : leaders.length > 1 ? `${leaders.length}-way tie!` : `${leaders[0].name || 'Player ' + leaders[0].player} wins!`;
}

type Move = { seed: number } & ({ action: 'play' } | (Flight & { action?: 'surrender' }));

export function makeMove(room: Room, socket: Socket, data: Move) {
  const state: StarwakeState = room.gameState;
  const player = state.players.find((p) => p.id === socket.id);
  const now = Date.now();
  if (!room.gameStarted || !player || state.winner || data.seed !== state.seed) return false;
  if (data.action === 'play') {
    if (player.player !== 1 || state.startsAt !== null) return false;
    state.startsAt = now;
    return true;
  }
  if (state.startsAt === null || now < state.startsAt) return false;
  const last = state.flights[player.player];
  const { tick, lives, score } = data;
  const surrendered = data.action === 'surrender';
  if (last.surrendered || !last.lives || ![tick, lives, score].every(Number.isSafeInteger)
    || tick < last.tick || tick > (now - state.startsAt) * 0.06 + 6
    || lives < 0 || lives > last.lives || score < last.score || score % 50
    || score > waveAt(tick) * 10000
    || (tick === last.tick && (!surrendered || score !== last.score || lives !== last.lives))
    || (tick - last.tick < 12 && lives && !surrendered)) return false;
  state.flights[player.player] = { tick, lives, score, wave: waveAt(tick), surrendered };
  if (Object.values(state.flights).every((f) => !f.lives || f.surrendered)) finishRace(state);
  return true;
}

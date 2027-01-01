import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRoomManager } from '../../roomManager.js';
import * as bomb from '../word-bomb.js';
import type { Room, WordBombGameState } from '../../../src/types/shared.js';

const socket = (id: string) => ({ id, join: vi.fn(), emit: vi.fn() }) as any;

describe('Word Bomb', () => {
  afterEach(() => vi.useRealTimers());

  it('checks the turn, dictionary, prompt, duplicates and deadline before passing', () => {
    vi.useFakeTimers();
    const a = socket('a');
    const b = socket('b');
    const state = bomb.resetState([a, b].map(({ id }, i) => ({ id, player: i + 1, ready: false })));
    state.prompt = 'TRA';
    const room = { gameStarted: true, gameState: state } as Room;
    const deadline = state.fuseEndsAt;
    expect(bomb.makeMove(room, b, { word: 'train' })).toBe(false);
    for (const word of ['trazzzz', 'tree', 'extra', 42, 'tr ain']) {
      expect(bomb.makeMove(room, a, { word })).toBe(false);
    }
    vi.advanceTimersByTime(19999);
    expect(bomb.makeMove(room, a, { word: ' Train ' })).toBe(true);
    expect(state.currentPlayer).toBe(2);
    expect(state.prompt).toBe('TRA');
    expect(state.fuseEndsAt).toBe(deadline + 2000);
    expect(state.urgent).toBe(true);
    expect(bomb.makeMove(room, b, { word: 'TRAIN' })).toBe(false);
    expect(b.emit).toHaveBeenCalledWith('invalid-move', { message: 'That word was already played.' });
    expect(state.currentPlayer).toBe(2);
    expect(state.lives).toEqual({ 1: 3, 2: 3 });
    expect(state.fuseEndsAt).toBe(deadline + 2000);
    vi.setSystemTime(deadline);
    expect(bomb.makeMove(room, b, { word: 'track' })).toBe(true);
    expect(state.prompt).toBe('TRA');
    expect(state.fuseEndsAt).toBe(deadline + 4000);
    vi.setSystemTime(state.fuseEndsAt);
    expect(bomb.makeMove(room, a, { word: 'travel' })).toBe(false);
    bomb.explode(state);
    expect(state.lives).toEqual({ 1: 2, 2: 3 });
    expect(state.prompt).not.toBe('TRA');
    expect(state.urgent).toBe(false);
  });

  it('skips a player who has run out of lives', () => {
    vi.useFakeTimers();
    const state = bomb.resetState([1, 2, 3].map((player) => ({ player, id: String(player), ready: false })));
    state.lives[1] = 1;
    for (const next of [2, 3, 2]) {
      vi.setSystemTime(state.fuseEndsAt);
      bomb.explode(state);
      expect(state.currentPlayer).toBe(next);
    }
  });

  it('restarts after a win, reschedules the warning and explosion on pass, and cleans up', async () => {
    vi.useFakeTimers();
    const manager = createRoomManager({ 'word-bomb': bomb });
    let state: WordBombGameState;
    const emit = (event: string, payload: any) => {
      if (event === 'game-state') state = payload;
      if (event === 'room-started') state = payload.gameState;
    };
    const io = { to: () => ({ emit }), in: () => ({ emit }) } as any;
    const a = socket('a');
    const b = socket('b');
    const key = manager.createRoom('word-bomb', a);
    manager.joinRoom(key, 'word-bomb', b, io);
    for (const player of [a, b]) manager.toggleReady(key, player, io);
    manager.startGame(key, a, io);
    expect(state!.lives).toEqual({ 1: 3, 2: 3 });
    vi.advanceTimersByTime(5 * 20000);
    expect(state!.winner).toBe(2);
    expect(vi.getTimerCount()).toBe(0);
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    for (const player of [a, b]) await manager.newGame(key, player, io);
    random.mockRestore();
    expect(state!.winner).toBeNull();
    expect(state!.lives).toEqual({ 1: 3, 2: 3 });
    expect(state!).not.toHaveProperty('fuseEndsAt');
    expect(state!.urgent).toBe(false);
    vi.advanceTimersByTime(15000);
    expect(state!.urgent).toBe(true);
    const holder = state!.players.find((p) => p.player === state!.currentPlayer)!;
    await manager.makeMove({ roomKey: key, word: 'anchor' }, holder.id === a.id ? a : b, io);
    expect(state!.prompt).toBe('AN');
    expect(state!.urgent).toBe(false);
    vi.advanceTimersByTime(2000);
    expect(state!.urgent).toBe(true);
    vi.advanceTimersByTime(3000);
    expect(state!.lives).toEqual({ 1: 3, 2: 3 });
    vi.advanceTimersByTime(2000);
    expect(state!.lives[2]).toBe(2);
    manager.handleDisconnect(a.id, io);
    vi.advanceTimersByTime(20000);
    expect(state!.lives[1]).toBe(2);
    vi.advanceTimersByTime(10000);
    expect(vi.getTimerCount()).toBe(0);
  });
});

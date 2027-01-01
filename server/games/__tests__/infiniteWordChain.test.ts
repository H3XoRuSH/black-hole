import { describe, expect, it, vi, afterEach } from 'vitest';
import {
  createInitialState,
  resetState,
  onGameStart,
  makeMove,
} from '../infinite-word-chain.js';
import { generateCompoundPairs } from '../../services/wordChainService.js';
import { createRoom, createSocketMock } from './helpers.js';

vi.mock('../../services/deepseek.js', () => ({ callDeepSeek: vi.fn() }));

vi.mock('../../services/wordChainService.js', () => ({
  generateCompoundPairs: vi.fn(async () => [['coffee', 'cake'], ['cake', 'walk']]),
}));

const stateWithPlayers = () => ({
  ...createInitialState('p1'),
  phase: 'playing' as const,
  pendingPairs: [['coffee', 'cake'], ['cake', 'walk']] as [string, string][],
  currentWord: 'coffee',
  answerDisplay: 'c___',
});

afterEach(() => {
  vi.clearAllMocks();
});

describe('createInitialState / resetState / onGameStart', () => {
  it('creates an initial state', () => {
    const state = createInitialState('p1');
    expect(state.phase).toBe('loading');
    expect(state.pendingPairs).toEqual([]);
    expect(state.score).toBe(0);
  });

  it('resetState keeps players', () => {
    const state = resetState([{ id: 'p1', player: 1, ready: true }]);
    expect(state.players).toHaveLength(1);
    expect(state.mistakes).toBe(0);
  });

  it('onGameStart fetches pairs and sets up the first one', async () => {
    const state = stateWithPlayers();
    const room = createRoom('infinite-word-chain', state);
    await onGameStart(room);
    expect(state.pendingPairs).toEqual([['coffee', 'cake'], ['cake', 'walk']]);
    expect(state.currentWord).toBe('coffee');
    expect(state.pendingPairs[0][1]).toBe('cake');
  });
});

describe('makeMove - submit-guess', () => {
  it('advances to the next pair on a correct guess', async () => {
    const state = stateWithPlayers();
    const room = createRoom('infinite-word-chain', state);
    const socket = createSocketMock('p1');
    expect(await makeMove(room, socket, { action: 'submit-guess', guess: 'cake' })).toBe(true);
    expect(state.score).toBe(1);
    expect(state.solvedPairs).toEqual([['coffee', 'cake']]);
    expect(state.currentWord).toBe('cake');
  });

  it('reveals a letter on a wrong guess', async () => {
    const state = stateWithPlayers();
    const room = createRoom('infinite-word-chain', state);
    const socket = createSocketMock('p1');
    expect(await makeMove(room, socket, { action: 'submit-guess', guess: 'bake' })).toBe(true);
    expect(state.mistakes).toBe(1);
    expect(state.revealIndex).toBe(1);
    expect(state.answerDisplay).toBe('ca__');
  });

  it('rejects non-letter guesses', async () => {
    const state = stateWithPlayers();
    const room = createRoom('infinite-word-chain', state);
    const socket = createSocketMock('p1');
    expect(await makeMove(room, socket, { action: 'submit-guess', guess: 'c4ke' })).toBe(false);
    expect(socket.emitted).toContainEqual(expect.objectContaining({ event: 'invalid-move' }));
  });

  it('rejects moves after the game is over', async () => {
    const state = { ...stateWithPlayers(), phase: 'game-over' as const, winner: 'Final Score: 5' };
    const room = createRoom('infinite-word-chain', state);
    const socket = createSocketMock('p1');
    expect(await makeMove(room, socket, { action: 'submit-guess', guess: 'cake' })).toBe(false);
  });
});

describe('makeMove - finish', () => {
  it('ends the game with the current score', async () => {
    const state = { ...stateWithPlayers(), score: 3 };
    const room = createRoom('infinite-word-chain', state);
    const socket = createSocketMock('p1');
    expect(await makeMove(room, socket, { action: 'finish' })).toBe(true);
    expect(state.phase).toBe('game-over');
    expect(state.winner).toBe('Final Score: 3');
  });
});

describe('batch boundary', () => {
  const socket = createSocketMock();
  const guess = { action: 'submit-guess', guess: 'cake' };
  function finalLink() {
    const gameState = stateWithPlayers();
    gameState.pendingPairs.pop();
    return createRoom('infinite-word-chain', gameState);
  }

  it('commits once before awaiting the continuation', async () => {
    const room = finalLink();
    vi.mocked(generateCompoundPairs).mockResolvedValueOnce([['cake', 'walk']]);
    const first = makeMove(room, socket, guess);
    expect(room.gameState).toMatchObject({ phase: 'loading', score: 1, currentWord: '' });
    expect(await makeMove(room, socket, guess)).toBe(false);
    expect(await first).toBe(true);
    expect(generateCompoundPairs).toHaveBeenCalledExactlyOnceWith(30, 'cake');
    expect(room.gameState).toMatchObject({
      totalMoves: 1, mistakes: 0, score: 1, currentWord: 'cake', answerDisplay: 'w___',
    });
  });

  it('keeps the full recap through failure and a disconnected retry', async () => {
    const room = finalLink();
    vi.mocked(generateCompoundPairs).mockRejectedValueOnce(new Error()).mockResolvedValueOnce([['sun', 'rise']]);
    await makeMove(room, socket, guess);
    expect(room.gameState.phase).toBe('load-error');
    await makeMove(room, socket, { action: 'retry' });
    expect(room.gameState.phase).toBe('load-error');
    await makeMove(room, socket, { action: 'finish' });
    expect(room.gameState).toMatchObject({ winner: 'Final Score: 1', solvedPairs: [['coffee', 'cake']] });
  });

  it('retries an empty batch from the last solution without another point', async () => {
    const room = finalLink();
    vi.mocked(generateCompoundPairs).mockResolvedValueOnce([]).mockResolvedValueOnce([['cake', 'mix']]);
    await makeMove(room, socket, guess);
    await makeMove(room, socket, { action: 'retry' });
    expect(generateCompoundPairs).toHaveBeenLastCalledWith(30, 'cake');
    expect(room.gameState).toMatchObject({ score: 1, currentWord: 'cake', phase: 'playing' });
  });
});

describe('word generation', () => {
  it('follows connected offline links and stops when no continuation exists', async () => {
    const service = await vi.importActual<typeof import('../../services/wordChainService.js')>('../../services/wordChainService.js');
    const pairs = await service.generateCompoundPairs(60, 'coffee');
    expect(pairs).toHaveLength(60);
    expect(pairs[0][0]).toBe('coffee');
    for (let i = 1; i < pairs.length; i++) {
      expect(pairs[i][0]).toBe(pairs[i - 1][1]);
    }
    expect(await service.generateCompoundPairs(30, 'unknown')).toEqual([]);
  });
});

import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  createInitialState,
  resetState,
  makeMove,
  ConnectFourComputer,
  getAIMove,
} from '../connectFour.js';
import type { ConnectFourGameState } from '../connectFour.js';
import { createRoom, createSocketMock } from './helpers.js';

const emptyBoard = (): (number | null)[][] =>
  Array.from({ length: 6 }, () => Array(7).fill(null));

const stateWithPlayers = (overrides: Partial<ConnectFourGameState> = {}): ConnectFourGameState => ({
  board: emptyBoard(),
  currentPlayer: 1,
  totalMoves: 0,
  winner: '',
  winningLines: [],
  players: [
    { id: 'p1', player: 1, ready: false, name: 'Alice' },
    { id: 'p2', player: 2, ready: false, name: 'Bob', isAI: true, difficulty: 'hard' },
  ],
  ...overrides,
});

describe('winning lines', () => {
  // Zero-based column sequences, with expected cells encoded as row then column.
  it.each([
    ['horizontal', '0616263', ['50 51 52 53']],
    ['vertical', '0606060', ['20 30 40 50']],
    ['up-right', '01123223363', ['23 32 41 50']],
    ['down-right', '65543443303', ['23 34 45 56']],
    ['five-disc bridge', '061636452', ['50 51 52 53 54']],
    ['two lines', '2623235534432', ['22 32 42 52', '22 33 44 55']],
    ['win on move 42', '103045335534065566605342360410214114122226', ['06 15 24 33']],
    ['draw', '662232332366266155211334410401404050410555', []],
  ] as const)('%s', (_, moves, lines) => {
    const state = stateWithPlayers();
    const room = createRoom('connect-four', state);
    for (const col of moves) {
      expect(state.winner).toBe('');
      expect(state.winningLines).toEqual([]);
      const socket = createSocketMock(state.currentPlayer === 1 ? 'p1' : 'p2');
      expect(makeMove(room, socket, { col: Number(col) })).toBe(true);
    }
    const winner = moves.length % 2 ? 'Alice wins!' : 'Bob wins!';
    expect(state.winner).toBe(lines.length ? winner : 'Tie game!');
    expect(state.winningLines).toEqual(lines.map((line) => line.split(' ').map((cell) => ({
      row: Number(cell[0]), col: Number(cell[1]),
    }))));
    expect(resetState(state.players).winningLines).toEqual([]);
  });
});

describe('createInitialState / resetState', () => {
  it('creates an empty 6x7 board with player 1 to move', () => {
    const state = createInitialState('p1');
    expect(state.board).toHaveLength(6);
    expect(state.board[0]).toHaveLength(7);
    expect(state.currentPlayer).toBe(1);
    expect(state.winner).toBe('');
  });

  it('resets the board but keeps the players', () => {
    const state = resetState([
      { id: 'p1', player: 1, ready: false },
      { id: 'p2', player: 2, ready: true },
    ]);
    expect(state.players).toHaveLength(2);
    expect(state.players.every((p) => !p.ready)).toBe(true);
    expect(state.totalMoves).toBe(0);
  });
});

describe('makeMove', () => {
  it('places a disc and flips the current player', () => {
    const state = stateWithPlayers();
    const room = createRoom('connect-four', state);
    const socket = createSocketMock('p1');
    const ok = makeMove(room, socket, { col: 3 });
    expect(ok).toBe(true);
    expect(state.board[5][3]).toBe(1);
    expect(state.currentPlayer).toBe(2);
    expect(state.totalMoves).toBe(1);
    expect(state.lastMove).toEqual({ row: 5, col: 3 });
  });

  it.each([-1, 7, 1.5, NaN])('rejects invalid column %s', (col) => {
    const state = stateWithPlayers();
    const room = createRoom('connect-four', state);
    const socket = createSocketMock('p1');
    expect(makeMove(room, socket, { col })).toBe(false);
    expect(socket.emitted).toContainEqual(expect.objectContaining({ event: 'invalid-move' }));
  });

  it('rejects a move into a full column', () => {
    const board = emptyBoard();
    for (let r = 0; r < 6; r++) board[r][0] = 1;
    const state = stateWithPlayers({ board });
    const room = createRoom('connect-four', state);
    const socket = createSocketMock('p1');
    const before = structuredClone(state);
    expect(makeMove(room, socket, { col: 0 })).toBe(false);
    expect(state).toEqual(before);
  });

  it('rejects moves after the game is over', () => {
    const state = stateWithPlayers({ winner: 'Alice wins!' });
    const room = createRoom('connect-four', state);
    const socket = createSocketMock('p1');
    expect(makeMove(room, socket, { col: 3 })).toBe(false);
  });

  it('declares a winner when a player connects four', () => {
    const board = emptyBoard();
    for (let c = 0; c < 3; c++) board[5][c] = 1;
    const state = stateWithPlayers({ board, currentPlayer: 1 });
    const room = createRoom('connect-four', state);
    makeMove(room, createSocketMock('p1'), { col: 3 });
    expect(state.winner).toBe('Alice wins!');
  });
});

describe('ConnectFourComputer.getAIMove', () => {
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(0.9);
  });

  it('returns a valid column from an empty board (hard)', async () => {
    const state = stateWithPlayers();
    const move = await ConnectFourComputer.getAIMove(state);
    expect(move.col).toBeGreaterThanOrEqual(0);
    expect(move.col).toBeLessThanOrEqual(6);
  });

  it('takes a winning move when available (hard)', async () => {
    const board = emptyBoard();
    for (let c = 0; c < 3; c++) board[5][c] = 2;
    // AI is player 2; dropping in col 3 completes a horizontal four.
    const state = stateWithPlayers({ board, currentPlayer: 2 });
    const move = await ConnectFourComputer.getAIMove(state);
    expect(move.col).toBe(3);
    expect(state.winningLines).toEqual([]);
    expect(state.lastMove).toBeUndefined();
  });

  it('blocks the opponent from winning (hard)', async () => {
    const board = emptyBoard();
    for (let c = 0; c < 3; c++) board[5][c] = 1;
    // Human (player 1) can win on col 3; the AI must block it.
    const state = stateWithPlayers({ board, currentPlayer: 2 });
    const move = await ConnectFourComputer.getAIMove(state);
    expect(move.col).toBe(3);
  });

  it('prefers the center column from an empty board (hard)', async () => {
    const state = stateWithPlayers();
    const move = await ConnectFourComputer.getAIMove(state);
    expect(move.col).toBe(3);
  });

  it('medium difficulty uses minimax and returns a legal column', async () => {
    const state = stateWithPlayers();
    state.players[1].difficulty = 'medium';
    const move = await ConnectFourComputer.getAIMove(state);
    expect(move.col).toBeGreaterThanOrEqual(0);
    expect(move.col).toBeLessThanOrEqual(6);
  });

  it('easy difficulty returns a legal column', async () => {
    const state = stateWithPlayers();
    state.players[1].difficulty = 'easy';
    const move = await ConnectFourComputer.getAIMove(state);
    expect(move.col).toBeGreaterThanOrEqual(0);
    expect(move.col).toBeLessThanOrEqual(6);
  });

  it('easy difficulty blocks an immediate opponent win via the static heuristic', async () => {
    const board = emptyBoard();
    for (let c = 0; c < 3; c++) board[5][c] = 1;
    const state = stateWithPlayers({ board, currentPlayer: 2 });
    state.players[1].difficulty = 'easy';
    const move = await ConnectFourComputer.getAIMove(state);
    expect(move.col).toBe(3);
  });

  it('takes a win before blocking after the easy bot switches seats', async () => {
    const state = stateWithPlayers();
    state.players[1].player = 1;
    state.players[1].difficulty = 'easy';
    state.players[0].player = 2;
    state.board[5] = [2, 2, 2, null, null, null, 1];
    state.board[4][6] = 1;
    state.board[3][6] = 1;
    const before = structuredClone(state);
    expect(await getAIMove(state)).toEqual({ col: 6 });
    expect(state).toEqual(before);
  });

  it('falls back to a random column when a mistake is triggered', async () => {
    vi.mocked(Math.random).mockReturnValue(0.1); // below the easy mistake rate (0.7)
    const state = stateWithPlayers();
    state.players[1].difficulty = 'easy';
    const move = await ConnectFourComputer.getAIMove(state);
    expect(move.col).toBeGreaterThanOrEqual(0);
    expect(move.col).toBeLessThanOrEqual(6);
  });

  it('the exported getAIMove returns a valid move', async () => {
    const state = stateWithPlayers();
    const move = await getAIMove(state);
    expect(typeof move.col).toBe('number');
  });
});

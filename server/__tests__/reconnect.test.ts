import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Room } from '../../src/types/shared.js';
import { createRoomManager } from '../roomManager.js';
import * as blackHole from '../games/blackHole.js';
import * as connectFour from '../games/connectFour.js';
import * as dots from '../games/dotsAndBoxes.js';
import * as battleship from '../games/battleship.js';
import * as checkers from '../games/checkers.js';
import * as trivia from '../games/trivia.js';
import * as chain from '../games/infinite-word-chain.js';
import * as pictionary from '../games/pictionary.js';
import * as bingo from '../games/bingo.js';
import * as escape from '../games/escapeRoom.js';
import * as snakes from '../games/snakesLadders.js';
import * as spotIt from '../games/spotIt.js';
import * as blazing from '../games/blazingEights.js';
import * as bomb from '../games/word-bomb.js';
import * as starwake from '../games/starwake.js';
import { launch, step } from '../../src/utils/starwake.js';

const games = {
  starwake,
  'black-hole': blackHole,
  'connect-four': connectFour,
  'dots-and-boxes': dots,
  battleship,
  checkers,
  'trivia': {
    ...trivia,
    onGameStart(room: Room) {
      room.gameState.triviaOptions.aiQuestions = Array.from({ length: 10 }, (_, i) => ({
        category: 'Nature', difficulty: 'easy', question: i ? 'Future prompt' : 'Animal?',
        correctAnswer: i ? 'Secret' : 'Salamander', acceptableAnswers: ['Hidden alias'],
      }));
      return trivia.onGameStart(room);
    },
  },
  'infinite-word-chain': {
    ...chain,
    onGameStart(room: Room) {
      Object.assign(room.gameState, { pendingPairs: [['sun', 'flower'], ['flower', 'pot'], ['pot', 'luck']], currentWord: 'sun', answerDisplay: 'f_____', phase: 'playing' });
    },
  },
  pictionary,
  bingo,
  'escape-room': {
    ...escape,
    onGameStart(room: Room) {
      room.gameState.playerInventories.p1 = ['key'];
      room.gameState.playerNodePaths.p1 = ['desk'];
    },
  },
  'snakes-ladders': snakes,
  'spot-it': spotIt,
  'blazing-eights': blazing,
  'word-bomb': bomb,
};

function socket(id: string) {
  return { id, emit: vi.fn(), join: vi.fn(), leave: vi.fn(), to: () => ({ emit: vi.fn() }) } as any;
}

function start(gameId: keyof typeof games, count = ['escape-room', 'infinite-word-chain', 'trivia'].includes(gameId) ? 1 : 2) {
  const manager = createRoomManager(games as any);
  const seats = Array.from({ length: count }, (_, i) => socket('p' + (i + 1)));
  const emit = vi.fn();
  const io = { in: () => ({ emit }), to: () => ({ emit }) } as any;
  const roomKey = manager.createRoom(gameId, seats[0]);
  for (const seat of seats.slice(1)) manager.joinRoom(roomKey, gameId, seat, io);
  if (gameId === 'blazing-eights') manager.setBlazingEightsOptions(roomKey, seats[0], { turnTimerSeconds: 15 }, io);
  const tokens = seats.map((seat) => seat.emit.mock.calls[0][1].sessionToken);
  for (const seat of seats) manager.toggleReady(roomKey, seat, io);
  manager.startGame(roomKey, seats[0], io);

  function reconnect(index: number) {
    const next = socket(seats[index].id + '-back');
    manager.reconnectRoom(roomKey, index + 1, next, io, tokens[index]);
    seats[index] = next;
    expect(next.emit.mock.calls[0][0]).toBe('reconnect-success');
    return next.emit.mock.calls[0][1];
  }
  const drop = (index: number) => manager.handleDisconnect(seats[index].id, io);
  const leave = (index: number) => manager.leaveRoom(roomKey, seats[index], io);
  return { manager, roomKey, seats, emit, io, drop, leave, reconnect };
}

describe('started room reconnect window', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps Starwake spawns identical despite different steering and kills', () => {
    function course(y: number) {
      const r = launch(321);
      const events = [];
      for (let i = 0; i < 18 * 900; i++) {
        r.shield = 100;
        step(r, { x: 40, y });
        for (const f of r.foes) if (f.born === i) events.push([i, f.base, f.size]);
        for (const d of r.drops) if (d.x > 324) events.push([i, d.y, d.shield]);
      }
      expect(r.wave).toBe(19);
      return { events, score: r.score };
    }
    const a = course(72);
    const b = course(135);
    expect(a.events).toEqual(b.events);
    expect(a.events.filter(e => e[2] === 17)).toHaveLength(6);
    expect(a.score).not.toBe(b.score);
  });

  it('ranks eight flights by score then lives and restores the shared seed', async () => {
    const { manager, roomKey, seats, io, emit, drop, reconnect } = start('starwake', 8);
    const starts = emit.mock.calls.filter(([event]) => event === 'room-started');
    expect(starts).toHaveLength(8);
    const seed = starts[0][1].gameState.seed;
    expect(starts.every(([, payload]) => payload.gameState.seed === seed)).toBe(true);
    const play = { roomKey, seed, action: 'play' };
    emit.mockClear();
    await manager.makeMove(play, seats[1], io);
    await manager.makeMove({ roomKey, seed, tick: 24, lives: 3, score: 100 }, seats[0], io);
    vi.advanceTimersByTime(120000);
    expect(emit).not.toHaveBeenCalled();
    await manager.makeMove(play, seats[0], io);
    const startsAt = Date.now();
    expect(emit).toHaveBeenCalledWith('game-state', expect.objectContaining({ startsAt }));
    vi.advanceTimersByTime(500);
    await manager.makeMove(play, seats[0], io);
    expect(emit).toHaveBeenCalledTimes(1);
    drop(2);
    expect(reconnect(2).gameState).toMatchObject({ seed, startsAt });
    vi.advanceTimersByTime(120000);
    for (const [i, seat] of seats.entries()) {
      await manager.makeMove({ roomKey, seed, action: 'surrender', tick: 7200, lives: i === 7 ? 2 : 1,
        score: i >= 6 ? 500 : 100 }, seat, io);
    }
    expect(emit.mock.calls.at(-1)?.[1].winner).toBe('Player 8 wins!');
  });

  it('locks the latest score on surrender and lets other pilots continue', async () => {
    const { manager, roomKey, seats, io, emit, drop, reconnect } = start('starwake', 2);
    const seed = emit.mock.calls.find(([event]) => event === 'room-started')![1].gameState.seed;
    const race = { roomKey, seed };
    await manager.makeMove({ ...race, action: 'play' }, seats[0], io);
    vi.advanceTimersByTime(5000);
    await manager.makeMove({ ...race, tick: 120, lives: 3, score: 100 }, seats[0], io);
    const final = { ...race, action: 'surrender', tick: 121, lives: 3, score: 200 };
    await manager.makeMove(final, seats[0], io);
    expect(emit.mock.calls.at(-1)?.[1].winner).toBe('');
    emit.mockClear();
    await manager.makeMove(final, seats[0], io);
    await manager.makeMove({ ...race, tick: 240, lives: 2, score: 500 }, seats[0], io);
    expect(emit).not.toHaveBeenCalled();
    drop(0);
    expect(reconnect(0).gameState.flights[1]).toMatchObject({ surrendered: true, score: 200, tick: 121 });
    await manager.makeMove({ ...race, tick: 300, lives: 0, score: 250 }, seats[1], io);
    expect(emit.mock.calls.at(-1)?.[1].winner).toBe('Player 2 wins!');
  });

  it('resets solo flights and accepts surrender on a previously synced tick past the old limits', async () => {
    const { manager, roomKey, seats, io, emit } = start('starwake', 1);
    const seed = emit.mock.calls.find(([event]) => event === 'room-started')![1].gameState.seed;
    await manager.makeMove({ roomKey, seed, action: 'play' }, seats[0], io);
    vi.advanceTimersByTime(10000);
    await manager.makeMove({ roomKey, seed, tick: 360, lives: 0, score: 100 }, seats[0], io);
    expect(emit.mock.calls.at(-1)?.[1].winner).toBe('Final score: 100');
    await manager.newGame(roomKey, seats[0], io);
    expect(emit.mock.calls.at(-1)?.[1].flights[1].lives).toBe(3);
    const next = emit.mock.calls.at(-1)?.[1];
    expect(next.startsAt).toBeNull();
    await manager.makeMove({ roomKey, seed: next.seed, action: 'play' }, seats[0], io);
    vi.advanceTimersByTime(600000);
    const flight = { roomKey, seed: next.seed, tick: 36000, score: 40500, lives: 1 };
    await manager.makeMove(flight, seats[0], io);
    expect(emit.mock.calls.at(-1)?.[1].flights[1].wave).toBe(41);
    await manager.makeMove({ ...flight, action: 'surrender' }, seats[0], io);
    expect(emit.mock.calls.at(-1)?.[1].winner).toBe('Final score: 40500');
  });

  it('restores only the personal Pattern Hunt card and the remaining lockout before the first point', async () => {
    const { manager, roomKey, seats, io, emit, drop, reconnect } = start('spot-it');
    const starts = emit.mock.calls.filter(([event]) => event === 'room-started');
    expect(starts).toHaveLength(2);
    for (const [, { player, gameState }] of starts) {
      expect(Object.keys(gameState.activeCards)).toEqual([String(player)]);
      expect(gameState.drawPile).toBeUndefined();
    }
    const state = starts[0][1].gameState;
    const card = state.activeCards[1];
    const claim = (imageId: string) => manager.makeMove({
      roomKey, action: 'claim', imageId, activeCardId: card.id, centerCardId: state.centerCard.id,
    }, seats[0], io);
    const matches = (id: string) => state.centerCard.imageIds.includes(id);
    vi.advanceTimersByTime(4000);
    await claim(card.imageIds.find((id: string) => !matches(id)));
    const expiry = Date.now() + 3000;
    expect(seats[0].emit).toHaveBeenCalledWith('penalty-applied', { penaltyUntil: expiry, serverNow: Date.now() });
    drop(0);
    vi.advanceTimersByTime(1500);
    const restored = reconnect(0).gameState;
    expect(restored.penaltyUntil[1] - restored.serverNow).toBe(1500);
    expect(restored.activeCards).toEqual({ 1: card });
    expect(restored.drawPile).toBeUndefined();
    vi.advanceTimersByTime(1499);
    await claim(card.imageIds.find(matches));
    expect(seats[0].emit).toHaveBeenCalledWith('invalid-move', { message: 'Penalty active. Wait 1 second.' });
    vi.advanceTimersByTime(1);
    await claim(card.imageIds.find(matches));
    const broadcasts = emit.mock.calls.filter(([event]) => event === 'game-state').slice(-2);
    expect(broadcasts).toHaveLength(2);
    broadcasts.forEach(([, view], index) => {
      expect(view.totalMoves).toBe(1);
      expect(Object.keys(view.activeCards)).toEqual([String(index + 1)]);
      expect(view.drawPile).toBeUndefined();
    });
  });

  it('sends only masked clues and completed links through start, moves and reconnect', async () => {
    const { manager, roomKey, seats, io, emit, drop, reconnect, leave } = start('infinite-word-chain');
    const submit = (guess: string) => manager.makeMove({ roomKey, action: 'submit-guess', guess }, seats[0], io);
    const latest = () => emit.mock.calls.filter(([event]) => event === 'game-state').at(-1)![1];
    const initial = emit.mock.calls.find(([event]) => event === 'room-started')![1].gameState;
    expect(initial).toMatchObject({ solvedPairs: [], answerDisplay: 'f_____' });
    expect(JSON.stringify(initial)).not.toMatch(/flower|pot|luck|pendingPairs/);
    await submit('!');
    await submit('screen');
    expect(latest()).toMatchObject({ answerDisplay: 'fl____', mistakes: 1, totalMoves: 1, score: 0 });
    expect(JSON.stringify(latest())).not.toContain('flower');
    await submit('FLOWER');
    expect(latest()).toMatchObject({ currentWord: 'flower', score: 1, mistakes: 1, answerDisplay: 'p__' });
    drop(0);
    const restored = reconnect(0).gameState;
    expect(restored.solvedPairs).toEqual([['sun', 'flower']]);
    expect(JSON.stringify(restored)).not.toMatch(/pot|luck|pendingPairs/);
    leave(0);
  });

  it.each([29999, 30000])('closes Trivia once when two players guess at %i ms', async (elapsed) => {
    const { manager, roomKey, seats, io, emit, drop, reconnect } = start('trivia', 8);
    const latest = () => emit.mock.calls.filter(([event]) => event === 'game-state').at(-1)![1];
    for (const seat of seats) {
      expect(seat.emit.mock.calls[0][1].gameState).toMatchObject({ minPlayers: 1, maxPlayers: 8, currentQuestion: null });
    }
    const starts = emit.mock.calls.filter(([event]) => event === 'room-started');
    expect(starts).toHaveLength(8);
    for (const [, { gameState }] of starts) {
      expect(gameState).toMatchObject({ totalQuestions: 10, currentQuestion: { question: 'Animal?' } });
      expect(JSON.stringify(gameState)).not.toMatch(/questions|aiQuestions|Future prompt|Hidden alias|Secret|Salamander/);
    }
    await vi.advanceTimersByTimeAsync(27000);
    drop(7);
    const snapshot = reconnect(7).gameState;
    expect(snapshot.revealIndex).toBe(9);
    for (const state of [latest(), snapshot]) {
      expect(JSON.stringify(state)).not.toMatch(/questions|aiQuestions|Future prompt|Hidden alias|Secret|Salamander/);
    }
    await vi.advanceTimersByTimeAsync(elapsed - 27000);
    const guess = { roomKey, action: 'submit-answer', questionIndex: 0, answer: 'Salamander' };
    await Promise.all([seats[7], seats[0]].map((seat) => manager.makeMove(guess, seat, io)));
    const won = elapsed < 30000;
    expect(latest()).toMatchObject({ phase: 'solved', answerDisplay: 'Salamander', solvedBy: won ? 8 : null });
    expect(vi.getTimerCount()).toBe(1);
    await vi.advanceTimersByTimeAsync(won ? 3000 : 4000);
    expect(latest()).toMatchObject({ currentQuestionIndex: 1, phase: 'question-intro' });
    await manager.makeMove({ ...guess, answer: 'Secret' }, seats[0], io);
    await vi.advanceTimersByTimeAsync(3000);
    expect(latest()).toMatchObject({ currentQuestionIndex: 1, revealIndex: 1, phase: 'revealing' });
    expect(Object.values(latest().scores).filter(Boolean)).toEqual(won ? [1] : []);
  });

  it.each(Object.keys(games) as (keyof typeof games)[])('restores %s and releases all timers on departure', async (gameId) => {
    const { manager, roomKey, drop, reconnect, leave, seats } = start(gameId);
    drop(0);
    await vi.advanceTimersByTimeAsync(29999);
    const snapshot = reconnect(0);
    expect(snapshot).toMatchObject({ gameId, gameStarted: true, player: 1, waitingForPlayers: false });
    expect(snapshot.gameState.players[0].id).toBe(seats[0].id);
    expect(snapshot.gameState.players.every((p: any) => !p.sessionToken)).toBe(true);
    expect(manager.getSocketRoom('p1')).toBeUndefined();
    expect(manager.getSocketRoom(seats[0].id)?.roomKey).toBe(roomKey);
    const state = snapshot.gameState;
    if (gameId === 'bingo') {
      expect(state.drawnNumbers).toHaveLength(5);
      expect(Object.keys(state.cards)).toEqual(['1']);
    }
    if (gameId === 'word-bomb') {
      expect(state.lives[1]).toBe(2);
      expect(state.fuseEndsAt).toBeUndefined();
    }
    if (gameId === 'trivia') {
      expect(state.revealIndex).toBeGreaterThan(0);
      expect(JSON.stringify(state)).not.toContain('Salamander');
    }
    if (gameId === 'infinite-word-chain') expect(JSON.stringify(state)).not.toContain('flower');
    if (gameId === 'escape-room') {
      expect(state.playerInventories).toEqual({ 'p1-back': ['key'] });
      expect(state.playerNodePaths).toEqual({ 'p1-back': ['desk'] });
    }
    leave(0);
    expect(vi.getTimerCount()).toBe(0);
    for (const seat of seats) expect(manager.getSocketRoom(seat.id)).toBeUndefined();
  });

  it('returns a player to the new seat when a rematch starts while they are away', async () => {
    const { manager, seats, roomKey, io, drop, reconnect } = start('connect-four');
    for (const col of [0, 6, 1, 6, 2, 6, 3]) {
      await manager.makeMove({ roomKey, col }, seats[col === 6 ? 1 : 0], io);
    }
    await manager.newGame(roomKey, seats[0], io);
    drop(0);
    await manager.newGame(roomKey, seats[1], io);
    expect(manager.getSocketRoom('p1')).toBeUndefined();
    expect(reconnect(0)).toMatchObject({ player: 2, gameState: { currentPlayer: 1, totalMoves: 0 } });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('keeps one AI response in flight during a disconnect and cancels it on leave', async () => {
    const manager = createRoomManager({ 'connect-four': connectFour });
    const host = socket('host');
    const io = { to: () => ({ emit: vi.fn() }) } as any;
    const roomKey = manager.createRoom('connect-four', host);
    const token = host.emit.mock.calls[0][1].sessionToken;
    manager.addAI(roomKey, 'easy', host, io);
    manager.toggleReady(roomKey, host, io);
    manager.startGame(roomKey, host, io);
    await manager.makeMove({ roomKey, col: 3 }, host, io);
    manager.handleDisconnect(host.id, io);
    await vi.advanceTimersByTimeAsync(700);
    const next = socket('next');
    manager.reconnectRoom(roomKey, 1, next, io, token);
    expect(next.emit.mock.calls[0][1].gameState.totalMoves).toBe(2);
    await manager.makeMove({ roomKey, col: 3 }, next, io);
    manager.leaveRoom(roomKey, next, io);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('keeps separate deadlines and clears the room on the first missed deadline', () => {
    const { drop, reconnect, manager, roomKey, seats, io, emit } = start('bingo', 3);
    drop(0);
    vi.advanceTimersByTime(12000);
    drop(1);
    manager.reconnectRoom(roomKey, 2, socket('invalid'), io, 'invalid');
    vi.advanceTimersByTime(17000);
    expect(reconnect(0).waitingForPlayers).toBe(true);
    vi.advanceTimersByTime(12999);
    expect(manager.getSocketRoom(seats[2].id)).toBeDefined();
    vi.advanceTimersByTime(1);
    expect(emit).toHaveBeenLastCalledWith('player-disconnected', expect.objectContaining({ gameId: 'bingo' }));
    expect(manager.getSocketRoom(seats[2].id)).toBeUndefined();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('cancels pending disconnects immediately on explicit leave', () => {
    const { drop, leave, manager, seats } = start('word-bomb', 3);
    drop(0);
    drop(1);
    leave(2);
    expect(vi.getTimerCount()).toBe(0);
    expect(manager.getSocketRoom(seats[2].id)).toBeUndefined();
  });

  it('keeps a playable draw private across reconnect and expires it once without a second draw', async () => {
    // Leave the deck in order except for putting a Wild 8 at the first draw position.
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.999);
    for (let i = 55; i > 48; i--) random.mockReturnValueOnce(0.999);
    random.mockReturnValueOnce(41 / 49);
    const { manager, seats, roomKey, io, emit, drop, reconnect } = start('blazing-eights');
    random.mockRestore();
    const starts = emit.mock.calls.filter(([event]) => event === 'room-started');
    for (const [, { gameState }] of starts) {
      expect(gameState.myHand).toHaveLength(7);
      expect(gameState.hands).toBeUndefined();
      expect(gameState.drawPile).toBeUndefined();
    }
    vi.advanceTimersByTime(14999);
    emit.mockClear();
    await manager.makeMove({ roomKey, action: 'draw' }, seats[0], io);
    const views = emit.mock.calls.filter(([event]) => event === 'game-state').map(([, state]) => state);
    expect(views[0].pendingDrawnCardId).toBeTruthy();
    expect(views[1].pendingDrawnCardId).toBeNull();
    drop(0);
    const restored = reconnect(0).gameState;
    expect(restored.pendingDrawnCardId).toBe(views[0].pendingDrawnCardId);
    expect(restored.myHand).toEqual(views[0].myHand);
    expect(restored.turnDeadline).toBe(Date.now() + 1);
    emit.mockClear();
    vi.advanceTimersByTime(1);
    const updates = emit.mock.calls.filter(([event]) => event === 'game-state');
    expect(updates).toHaveLength(2);
    for (const [, state] of updates) {
      expect(state).toMatchObject({ currentPlayer: 2, totalMoves: 2, handCounts: { 1: 8, 2: 7 }, pendingDrawnCardId: null });
      expect(state.lastAction.penaltyDrawn).toBe(false);
    }
  });

  it('restores only the right hand and keeps the original turn deadline', () => {
    const { drop, reconnect } = start('blazing-eights');
    const deadline = Date.now() + 15000;
    drop(0);
    drop(1);
    vi.advanceTimersByTime(14999);
    const a = reconnect(0).gameState;
    const b = reconnect(1).gameState;
    expect(a.turnDeadline).toBe(deadline);
    expect(a.myHand.length).toBeGreaterThan(0);
    expect(a.myHand).not.toEqual(b.myHand);
    for (const state of [a, b]) {
      expect(state.hands).toBeUndefined();
      expect(state.drawPile).toBeUndefined();
    }
    vi.advanceTimersByTime(1);
    drop(0);
    const next = reconnect(0).gameState;
    expect(next.currentPlayer).toBe(2);
    expect(next.myHand).toHaveLength(a.myHand.length + 1);
  });

  it('keeps unrevealed ship coordinates private', async () => {
    const { manager, roomKey, seats, io, drop, reconnect } = start('battleship');
    const ships = ['Cruiser', 'Destroyer', 'Patrol Boat'].map((name, row) => ({
      name, size: row ? 2 : 3, coordinates: row ? [[row, 0], [row, 1]] : [[0, 0], [0, 1], [0, 2]],
    }));
    for (const seat of seats) await manager.makeMove({ roomKey, action: 'place-ships', ships }, seat, io);
    drop(0);
    drop(1);
    const a = reconnect(0).gameState;
    const b = reconnect(1).gameState;
    expect(a.p1Ships).toEqual(ships);
    expect(b.p2Ships).toEqual(ships);
    for (const ship of [...a.p2Ships, ...b.p1Ships]) expect(ship.coordinates).toEqual([]);
  });

  it.each([59999, 60000])('resolves Pictionary once at %i ms and rejects previous round events', async (elapsed) => {
    const { manager, roomKey, seats, io, emit, leave } = start('pictionary');
    const starts = emit.mock.calls.filter(([event]) => event === 'room-started');
    const { roundId, wordChoices } = starts[0][1].gameState;
    expect(starts[1][1].gameState.wordChoices).toEqual([]);
    const latest = () => emit.mock.calls.filter(([event]) => event === 'game-state').at(-1)![1];
    const move = (index: number, action: string) =>
      manager.makeMove({ roomKey, roundId, action, wordIndex: 0, guess: wordChoices[0] }, seats[index], io);
    await move(0, 'choose-word');
    expect(latest().currentWord).toMatch(/^[ _]+$/);
    expect(latest().revealPositions).toBeUndefined();
    vi.advanceTimersByTime(elapsed);
    await move(1, 'guess');
    vi.advanceTimersByTime(1);
    await move(1, 'guess');
    const score = elapsed < 60000 ? 1 : 0;
    expect(latest()).toMatchObject({ phase: 'reveal', wordChoices: [], nextDrawer: 2, solver: score ? 2 : null, scores: { 1: score, 2: score } });
    await move(0, 'next-round');
    await move(0, 'next-round');
    expect(latest()).toMatchObject({ roundNumber: 2, currentDrawer: 2 });
    const next = latest().roundId;
    await manager.makeMove({ roomKey, roundId: next, action: 'choose-word', wordIndex: 0 }, seats[1], io);
    manager.updateDrawing(roomKey, seats[1], roundId, { action: 'clear' });
    manager.restoreDrawing(roomKey, seats[0]);
    expect(seats[0].emit).toHaveBeenLastCalledWith('canvas-snapshot', { roundId: next, sequence: 0, groups: [] });
    leave(0);
  });

  it('restores drawing strokes and elapsed time, hiding the answer from guessers', async () => {
    const { manager, roomKey, seats, io, drop, reconnect, emit } = start('pictionary');
    const { roundId } = emit.mock.calls.find(([event]) => event === 'room-started')![1].gameState;
    await manager.makeMove({ roomKey, roundId, action: 'choose-word', wordIndex: 0 }, seats[0], io);
    const stroke = { action: 'line' as const, start: true, color: '#000000', width: 4, points: [{ x: 0, y: 0 }, { x: 1, y: 1 }] };
    manager.updateDrawing(roomKey, seats[1], roundId, stroke);
    manager.updateDrawing(roomKey, seats[0], roundId, { ...stroke, points: [{ x: 2, y: 1 }] });
    manager.updateDrawing(roomKey, seats[0], roundId, stroke);
    drop(0);
    drop(1);
    vi.advanceTimersByTime(2000);
    const drawer = reconnect(0).gameState;
    const guesser = reconnect(1).gameState;
    expect(drawer.currentWord).toBeTruthy();
    expect(guesser.currentWord).not.toBe(drawer.currentWord);
    expect(guesser.wordChoices).toEqual([]);
    expect(guesser.wordHistory).toBeUndefined();
    expect(drawer.timeRemaining).toBe(drawer.timerDuration - 2);
    manager.restoreDrawing(roomKey, seats[1]);
    expect(seats[1].emit).toHaveBeenCalledWith('canvas-snapshot', { roundId, sequence: 1, groups: [[stroke]] });
    manager.updateDrawing(roomKey, seats[0], roundId, { action: 'clear' });
    seats[1].emit.mockClear();
    manager.restoreDrawing(roomKey, seats[1]);
    expect(seats[1].emit).toHaveBeenCalledWith('canvas-snapshot', { roundId, sequence: 2, groups: [[stroke], [{ action: 'clear' }]] });
    manager.updateDrawing(roomKey, seats[0], roundId, { action: 'undo' });
    manager.restoreDrawing(roomKey, seats[1]);
    expect(seats[1].emit).toHaveBeenLastCalledWith('canvas-snapshot', { roundId, sequence: 3, groups: [[stroke]] });
    drop(0);
    vi.advanceTimersByTime(30000);
    expect(vi.getTimerCount()).toBe(0);
  });
});

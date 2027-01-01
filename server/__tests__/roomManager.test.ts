import * as snakesLadders from '../games/snakesLadders.js';
import * as bingo from '../games/bingo.js';
import { describe, expect, it, vi } from 'vitest';
import { createRoomManager } from '../roomManager.js';
import * as jigsaw from '../games/jigsaw.js';
import * as spotIt from '../games/spotIt.js';
import * as connectFour from '../games/connectFour.js';
import * as blackHole from '../games/blackHole.js';
import * as battleship from '../games/battleship.js';

describe('roomManager.makeMove turn checking', () => {
  const mockIo = {
    to: () => ({ emit: () => {} }),
    emit: () => {},
  } as any;

  const createMockSocket = (id: string) => {
    const fn = vi.fn();
    return {
      id,
      join: vi.fn(),
      emit: fn,
      to: vi.fn(() => ({ emit: vi.fn() })),
    } as any;
  };

  it('starts every seat on square one and retains random board settings on replay', async () => {
    const rm = createRoomManager({ 'snakes-ladders': snakesLadders });
    const a = createMockSocket('a');
    const b = createMockSocket('b');
    const emit = vi.fn();
    const io = { to: () => ({ emit }), emit } as any;
    const key = rm.createRoom('snakes-ladders', a)!;
    const options = { boardType: 'random', gridSize: 12, snakesCount: 2, laddersCount: 5 } as const;
    rm.setSnakesLaddersOptions(key, a, options, io);
    rm.joinRoom(key, 'snakes-ladders', b, io);
    rm.toggleReady(key, a, io);
    rm.toggleReady(key, b, io);
    rm.startGame(key, a, io);
    const expected = { ...options, positions: { 1: 1, 2: 1 }, totalMoves: 0, currentPlayer: 1 };
    expect(emit).toHaveBeenCalledWith('room-started', expect.objectContaining({ gameState: expect.objectContaining(expected) }));
    emit.mockClear();
    await rm.newGame(key, a, io);
    await rm.newGame(key, b, io);
    expect(emit).toHaveBeenCalledWith('game-state', expect.objectContaining(expected));
  });

  it('allows any player to make a move in noTurns games like Jigsaw', async () => {
    const rm = createRoomManager({
      jigsaw: jigsaw as any,
    });
    const socketP1 = createMockSocket('p1-socket-id');
    const socketP2 = createMockSocket('p2-socket-id');

    const roomKey = rm.createRoom('jigsaw', socketP1);
    rm.joinRoom(roomKey, 'jigsaw', socketP2, mockIo);
    rm.toggleReady(roomKey, socketP1, mockIo);
    rm.toggleReady(roomKey, socketP2, mockIo);
    rm.startGame(roomKey, socketP1, mockIo);

    // Clear previous mock calls
    socketP2.emit.mockClear();

    // Player 2 picks up a piece in Jigsaw (which has noTurns = true)
    await rm.makeMove(
      { roomKey, action: 'pickup', pieceId: 0 },
      socketP2,
      mockIo
    );

    // Player 2 should NOT receive 'invalid-move' with "Not your turn."
    const invalidMoveCalls = socketP2.emit.mock.calls.filter(
      (call: any[]) => call[0] === 'invalid-move'
    );
    expect(invalidMoveCalls).toHaveLength(0);
  });

  it('allows any player to make a move in noTurns games like Pattern Hunt (Spot-It)', async () => {
    const rm = createRoomManager({
      'spot-it': spotIt as any,
    });
    const socketP1 = createMockSocket('p1-socket-id');
    const socketP2 = createMockSocket('p2-socket-id');

    const roomKey = rm.createRoom('spot-it', socketP1);
    rm.joinRoom(roomKey, 'spot-it', socketP2, mockIo);
    rm.toggleReady(roomKey, socketP1, mockIo);
    rm.toggleReady(roomKey, socketP2, mockIo);
    rm.startGame(roomKey, socketP1, mockIo);

    // Clear previous mock calls
    socketP2.emit.mockClear();

    // Player 2 claims match in Pattern Hunt (using pieceId or invalid claim data to verify move reaches makeMove)
    await rm.makeMove(
      {
        roomKey,
        action: 'claim',
        imageId: 'dummy-image',
        activeCardId: 'dummy-card',
        centerCardId: 'dummy-center',
      },
      socketP2,
      mockIo
    );

    // Should NOT get "Not your turn." (might get invalid move for wrong image, but not turn failure)
    const turnErrorCalls = socketP2.emit.mock.calls.filter(
      (call: any[]) => call[0] === 'invalid-move' && call[1]?.message === 'Not your turn.'
    );
    expect(turnErrorCalls).toHaveLength(0);
  });

  it('blocks Player 2 in turn-based games like Black Hole when it is Player 1 turn', async () => {
    const rm = createRoomManager({
      'black-hole': blackHole as any,
    });
    const socketP1 = createMockSocket('p1-socket-id');
    const socketP2 = createMockSocket('p2-socket-id');

    const roomKey = rm.createRoom('black-hole', socketP1);
    rm.joinRoom(roomKey, 'black-hole', socketP2, mockIo);
    rm.toggleReady(roomKey, socketP1, mockIo);
    rm.toggleReady(roomKey, socketP2, mockIo);
    rm.startGame(roomKey, socketP1, mockIo);

    // Clear previous mock calls
    socketP2.emit.mockClear();

    // Player 2 attempts to move when currentPlayer is 1
    await rm.makeMove(
      { roomKey, index: 0 },
      socketP2,
      mockIo
    );

    expect(socketP2.emit).toHaveBeenCalledWith('invalid-move', {
      message: 'Not your turn.',
    });
  });

  it('issues sessionToken and prevents token leakage in gameState broadcasts', () => {
    const rm = createRoomManager({
      'black-hole': blackHole as any,
    });
    const socketP1 = createMockSocket('p1-socket-id');
    const socketP2 = createMockSocket('p2-socket-id');

    const roomKey = rm.createRoom('black-hole', socketP1);
    const p1Call = socketP1.emit.mock.calls.find((c: any[]) => c[0] === 'waiting-for-player');
    expect(p1Call).toBeDefined();
    const p1Token = p1Call[1].sessionToken;
    expect(p1Token).toBeDefined();
    expect(typeof p1Token).toBe('string');
    // Ensure gameState players list does not expose sessionToken
    expect(p1Call[1].gameState.players[0].sessionToken).toBeUndefined();

    rm.joinRoom(roomKey, 'black-hole', socketP2, mockIo);
    const p2Call = socketP2.emit.mock.calls.find((c: any[]) => c[0] === 'waiting-for-player');
    expect(p2Call).toBeDefined();
    const p2Token = p2Call[1].sessionToken;
    expect(p2Token).toBeDefined();
    expect(p2Token).not.toBe(p1Token);
  });

  it('rejects reconnection attempts with missing or invalid sessionToken', () => {
    const rm = createRoomManager({
      'black-hole': blackHole as any,
    });
    const socketP1 = createMockSocket('p1-socket-id');
    const roomKey = rm.createRoom('black-hole', socketP1);

    const reconnectorSocket = createMockSocket('p1-reconnect-id');
    // Attempt reconnect with bad token
    rm.reconnectRoom(roomKey, 1, reconnectorSocket, mockIo, 'invalid-token-123');

    expect(reconnectorSocket.emit).toHaveBeenCalledWith('reconnect-fail', {
      message: 'Authentication failed. Invalid session token.',
    });
  });

  it('allows reconnection with valid sessionToken', () => {
    const rm = createRoomManager({
      'black-hole': blackHole as any,
    });
    const socketP1 = createMockSocket('p1-socket-id');
    const roomKey = rm.createRoom('black-hole', socketP1);
    const p1Token = socketP1.emit.mock.calls.find((c: any[]) => c[0] === 'waiting-for-player')[1].sessionToken;

    const reconnectorSocket = createMockSocket('p1-reconnect-id');
    rm.reconnectRoom(roomKey, 1, reconnectorSocket, mockIo, p1Token);

    const successCall = reconnectorSocket.emit.mock.calls.find((c: any[]) => c[0] === 'reconnect-success');
    expect(successCall).toBeDefined();
    expect(successCall[1].player).toBe(1);
    expect(successCall[1].sessionToken).toBe(p1Token);
  });

  it('rejects reconnection attempts to AI player slots', () => {
    const rm = createRoomManager({
      'black-hole': blackHole as any,
    });
    const socketP1 = createMockSocket('p1-socket-id');
    const roomKey = rm.createRoom('black-hole', socketP1);
    rm.addAI(roomKey, 'medium', socketP1, mockIo);

    const reconnectorSocket = createMockSocket('ai-hijacker-id');
    // Attempt reconnect to player 2 (AI)
    rm.reconnectRoom(roomKey, 2, reconnectorSocket, mockIo, undefined);

    expect(reconnectorSocket.emit).toHaveBeenCalledWith('reconnect-fail', {
      message: 'Cannot reconnect to an AI player slot.',
    });
  });

  it('caps room.chatMessages at 100 entries', () => {
    const rm = createRoomManager({
      'black-hole': blackHole as any,
    });
    const socketP1 = createMockSocket('p1-socket-id');
    const roomKey = rm.createRoom('black-hole', socketP1);

    for (let i = 0; i < 110; i++) {
      rm.sendChat(roomKey, socketP1, { text: `Message ${i}` }, mockIo);
    }

    socketP1.emit.mockClear();
    rm.getChatMessages(roomKey, socketP1);
    const chatHistoryCall = socketP1.emit.mock.calls.find((c: any[]) => c[0] === 'chat-history');
    expect(chatHistoryCall).toBeDefined();
    expect(chatHistoryCall[1].length).toBe(100);
    expect(chatHistoryCall[1][0].text).toBe('Message 10');
    expect(chatHistoryCall[1][99].text).toBe('Message 109');
  });

  it('rejects joinRoom, validateRoom, and addAI when the game has already started', () => {
    const rm = createRoomManager({
      'black-hole': blackHole as any,
    });
    const socketP1 = createMockSocket('p1-socket-id');
    const socketP2 = createMockSocket('p2-socket-id');
    const socketP3 = createMockSocket('p3-socket-id');

    const roomKey = rm.createRoom('black-hole', socketP1);
    rm.joinRoom(roomKey, 'black-hole', socketP2, mockIo);
    rm.toggleReady(roomKey, socketP1, mockIo);
    rm.toggleReady(roomKey, socketP2, mockIo);
    rm.startGame(roomKey, socketP1, mockIo);

    // Attempt to validate room
    socketP3.emit.mockClear();
    rm.validateRoom(roomKey, socketP3);
    expect(socketP3.emit).toHaveBeenCalledWith('room-validation-error', {
      message: 'Game has already started.',
    });

    // Attempt to join room
    socketP3.emit.mockClear();
    rm.joinRoom(roomKey, 'black-hole', socketP3, mockIo);
    expect(socketP3.emit).toHaveBeenCalledWith('room-error', {
      message: 'Game has already started.',
    });

    // Attempt to add AI
    socketP1.emit.mockClear();
    rm.addAI(roomKey, 'hard', socketP1, mockIo);
    expect(socketP1.emit).toHaveBeenCalledWith('room-error', {
      message: 'Game has already started.',
    });
  });

  it('keeps Bingo private and on one clock through reconnect, exhaustion and replay', async (context) => {
    vi.useFakeTimers();
    context.onTestFinished(() => {
      vi.useRealTimers();
    });
    const rm = createRoomManager({ bingo: bingo as any });
    const host = createMockSocket('host');
    const guest = createMockSocket('guest');
    const views: Record<string, bingo.BingoGameState> = {};
    const io = {
      to: (id: string) => ({
        emit(event: string, payload: any) {
          if (event === 'room-started' || event === 'game-state') {
            views[id] = structuredClone(payload.gameState ?? payload);
          }
        },
      }),
    } as any;
    const roomKey = rm.createRoom('bingo', host);
    const token = host.emit.mock.calls[0][1].sessionToken;
    rm.joinRoom(roomKey, 'bingo', guest, io);
    rm.toggleReady(roomKey, host, io);
    rm.toggleReady(roomKey, guest, io);
    rm.startGame(roomKey, host, io);
    const privateView = (id: string, seat: number) => {
      expect(Object.keys(views[id].cards)).toEqual([String(seat)]);
      expect(Object.keys(views[id].daubed)).toEqual([String(seat)]);
      expect(views[id]).not.toHaveProperty('moveHistory');
    };
    privateView('host', 1);
    privateView('guest', 2);
    vi.advanceTimersByTime(7000);
    rm.handleDisconnect('host', io);
    vi.advanceTimersByTime(4000);
    const returned = createMockSocket('returned');
    rm.reconnectRoom(roomKey, 1, returned, io, token);
    expect(views.returned.cards).toEqual(views.host.cards);
    expect(views.returned.drawnNumbers).toHaveLength(2);
    expect(vi.getTimerCount()).toBe(1);
    vi.advanceTimersByTime(75 * 5000 - 11000);
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(10000);
    expect([...views.returned.drawnNumbers].sort((a, b) => a - b)).toEqual(Array.from({ length: 75 }, (_, i) => i + 1));
    expect(views.guest.drawnNumbers).toEqual(views.returned.drawnNumbers);
    for (const socket of [returned, guest]) {
      for (const col of [0, 1, 3, 4]) {
        await rm.makeMove({ roomKey, action: 'daub', row: 2, col }, socket, io);
      }
    }
    privateView('returned', 1);
    privateView('guest', 2);
    await Promise.all([returned, guest].map((socket) => rm.makeMove({ roomKey, action: 'call-bingo' }, socket, io)));
    expect(views.guest.winningPlayer).toBe(1);
    expect(guest.emit).toHaveBeenCalledWith('invalid-move', expect.anything());
    rm.handleDisconnect('returned', io);
    const winner = createMockSocket('winner');
    rm.reconnectRoom(roomKey, 1, winner, io, token);
    privateView('winner', 1);
    expect(winner.emit).toHaveBeenCalledWith('reconnect-success', expect.objectContaining({
      gameState: expect.objectContaining({
        cards: views.host.cards, daubed: views.returned.daubed, winningPlayer: 1,
        winningLine: ['2,0', '2,1', '2,2', '2,3', '2,4'],
      }),
    }));
    await rm.newGame(roomKey, winner, io);
    await rm.newGame(roomKey, guest, io);
    privateView('winner', 2);
    privateView('guest', 1);
    expect(views.winner.daubed).toEqual({ 2: ['2,2'] });
    expect(views.winner.winningLine).toBeUndefined();
    vi.advanceTimersByTime(4999);
    expect(views.winner.drawnNumbers).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(views.winner.drawnNumbers).toHaveLength(1);
    expect(views.guest.drawnNumbers).toEqual(views.winner.drawnNumbers);

    // With one call left, at most one row can still be missing a number.
    vi.advanceTimersByTime(73 * 5000);
    const { cards, drawnNumbers } = views.guest;
    const row = cards[1].findIndex((numbers) => numbers.every((n) => drawnNumbers.includes(n)));
    for (let col = 0; col < 5; col++) {
      await rm.makeMove({ roomKey, action: 'daub', row, col }, guest, io);
    }
    await rm.makeMove({ roomKey, action: 'call-bingo' }, guest, io);
    expect(views.winner.winningPlayer).toBe(1);
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(5000);
    expect(views.winner.drawnNumbers).toHaveLength(74);
  });

  it('restores the winning Connect Four line and cancels room expiry', async (context) => {
    vi.useFakeTimers();
    context.onTestFinished(() => {
      vi.useRealTimers();
    });
    const rm = createRoomManager({ 'connect-four': connectFour as any });
    const host = createMockSocket('host');
    const guest = createMockSocket('guest');
    const roomKey = rm.createRoom('connect-four', host);
    const token = host.emit.mock.calls[0][1].sessionToken;
    rm.joinRoom(roomKey, 'connect-four', guest, mockIo);
    rm.toggleReady(roomKey, host, mockIo);
    rm.toggleReady(roomKey, guest, mockIo);
    rm.startGame(roomKey, host, mockIo);
    for (const col of [0, 6, 1, 6, 2, 6, 3]) {
      await rm.makeMove({ roomKey, col }, col === 6 ? guest : host, mockIo);
    }
    rm.handleDisconnect('host', mockIo);
    vi.advanceTimersByTime(29_999);
    const returned = createMockSocket('returned');
    rm.reconnectRoom(roomKey, 1, returned, mockIo, token);
    expect(returned.emit).toHaveBeenCalledWith('reconnect-success', expect.objectContaining({
      gameState: expect.objectContaining({
        lastMove: { row: 5, col: 3 },
        winningLines: [[0, 1, 2, 3].map((col) => ({ row: 5, col }))],
      }),
    }));
    vi.advanceTimersByTime(30_000);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('restores Black Hole after disconnect and expires an abandoned room', async (context) => {
    vi.useFakeTimers();
    context.onTestFinished(() => {
      vi.useRealTimers();
    });
    const rm = createRoomManager({
      'black-hole': blackHole as any,
    });
    const socketP1 = createMockSocket('p1-socket-id');
    const socketP2 = createMockSocket('p2-socket-id');

    const roomKey = rm.createRoom('black-hole', socketP1);

    rm.joinRoom(roomKey, 'black-hole', socketP2, mockIo);
    rm.toggleReady(roomKey, socketP1, mockIo);
    rm.toggleReady(roomKey, socketP2, mockIo);
    rm.startGame(roomKey, socketP1, mockIo);

    await rm.makeMove({ roomKey, row: 1, col: 1 }, socketP1, mockIo);
    const token = socketP1.emit.mock.calls[0][1].sessionToken;
    const mockIoCustom = {
      to: mockIo.to,
      in: vi.fn((_room: string) => ({
        emit: vi.fn(),
      })),
      emit: vi.fn(),
    } as any;

    rm.handleDisconnect('p1-socket-id', mockIoCustom);
    vi.advanceTimersByTime(29_999);
    expect(mockIoCustom.in).not.toHaveBeenCalled();
    const returned = createMockSocket('returned');
    rm.reconnectRoom(roomKey, 1, returned, mockIo, token);
    expect(returned.emit).toHaveBeenCalledWith('reconnect-success', expect.objectContaining({
      gameState: expect.objectContaining({ circles: { '1-1': { player: 1, turn: 1 } }, currentPlayer: 2 }),
    }));
    vi.advanceTimersByTime(30_000);
    expect(mockIoCustom.in).not.toHaveBeenCalled();

    rm.handleDisconnect('returned', mockIoCustom);
    vi.advanceTimersByTime(30_000);
    expect(mockIoCustom.in).toHaveBeenCalledWith(roomKey);

    // Subsequent validate should fail because room is deleted
    const socketP3 = createMockSocket('p3-socket-id');
    rm.validateRoom(roomKey, socketP3);
    expect(socketP3.emit).toHaveBeenCalledWith('room-validation-error', {
      message: 'Room does not exist.',
    });
  });

  it('filters Battleship fleets across deployment, shots, reconnect, and rematch', async () => {
    const delivered: Record<string, Array<{ event: string; payload: any }>> = {};
    const trackingIo = {
      to: (target: string) => ({
        emit: (event: string, payload: any) => {
          delivered[target] = delivered[target] || [];
          delivered[target].push({ event, payload });
        },
      }),
      emit: vi.fn(),
    } as any;

    const rm = createRoomManager({ battleship: battleship as any });
    const p1 = createMockSocket('bs-p1');
    const p2 = createMockSocket('bs-p2');
    const roomKey = rm.createRoom('battleship', p1);
    const p1Token = p1.emit.mock.calls[0][1].sessionToken;
    rm.joinRoom(roomKey, 'battleship', p2, trackingIo);
    const p2Token = p2.emit.mock.calls[0][1].sessionToken;
    rm.toggleReady(roomKey, p1, trackingIo);
    rm.toggleReady(roomKey, p2, trackingIo);
    rm.startGame(roomKey, p1, trackingIo);

    const p1Fleet = [
      { name: 'Cruiser', size: 3, coordinates: [[0, 0], [0, 1], [0, 2]] },
      { name: 'Destroyer', size: 2, coordinates: [[2, 0], [2, 1]] },
      { name: 'Patrol Boat', size: 2, coordinates: [[4, 0], [4, 1]] },
    ];
    const p2Fleet = [
      { name: 'Cruiser', size: 3, coordinates: [[1, 0], [1, 1], [1, 2]] },
      { name: 'Destroyer', size: 2, coordinates: [[3, 0], [3, 1]] },
      { name: 'Patrol Boat', size: 2, coordinates: [[5, 0], [5, 1]] },
    ];

    // P1 deploys first; P2 must not see P1's ship coordinates.
    await rm.makeMove({ roomKey, action: 'place-ships', ships: p1Fleet }, p1, trackingIo);
    const p2AfterP1Deploy = delivered['bs-p2'].filter((e) => e.event === 'game-state').at(-1)?.payload;
    expect(p2AfterP1Deploy.p1Placed).toBe(true);
    expect(p2AfterP1Deploy.p1Ships.every((s: any) => s.coordinates.length === 0)).toBe(true);

    // Waiting player P1 cannot shoot before P2 deploys.
    await rm.makeMove({ roomKey, action: 'shoot', row: 1, col: 0 }, p1, trackingIo);
    expect(p1.emit).toHaveBeenCalledWith('invalid-move', expect.objectContaining({ message: expect.any(String) }));

    // P2 deploys; combat begins.
    await rm.makeMove({ roomKey, action: 'place-ships', ships: p2Fleet }, p2, trackingIo);
    const p1Combat = delivered['bs-p1'].filter((e) => e.event === 'game-state').at(-1)?.payload;
    expect(p1Combat.phase).toBe('playing');
    expect(p1Combat.p1Ships[0].coordinates).toHaveLength(3);
    expect(p1Combat.p2Ships.every((s: any) => s.coordinates.length === 0)).toBe(true);

    // P1 hits (1, 0); P1 sees only that hit on P2's cruiser.
    await rm.makeMove({ roomKey, action: 'shoot', row: 1, col: 0 }, p1, trackingIo);
    const p1AfterShot = delivered['bs-p1'].filter((e) => e.event === 'game-state').at(-1)?.payload;
    expect(p1AfterShot.p2Ships[0].coordinates).toEqual([[1, 0]]);
    expect(p1AfterShot.p2Ships[1].coordinates).toEqual([]);

    // Reconnect both players and verify viewer filtering on reconnect-success.
    const p1Reconnected = createMockSocket('bs-p1-re');
    rm.reconnectRoom(roomKey, 1, p1Reconnected, trackingIo, p1Token);
    const p1ReconnectState = p1Reconnected.emit.mock.calls.find((c: any[]) => c[0] === 'reconnect-success')?.[1].gameState;
    expect(p1ReconnectState.p1Ships[0].coordinates).toHaveLength(3);
    expect(p1ReconnectState.p2Ships[0].coordinates).toEqual([[1, 0]]);
    expect(p1ReconnectState.p2Ships[1].coordinates).toEqual([]);

    const p2Reconnected = createMockSocket('bs-p2-re');
    rm.reconnectRoom(roomKey, 2, p2Reconnected, trackingIo, p2Token);
    const p2ReconnectState = p2Reconnected.emit.mock.calls.find((c: any[]) => c[0] === 'reconnect-success')?.[1].gameState;
    expect(p2ReconnectState.p2Ships[0].coordinates).toHaveLength(3);
    expect(p2ReconnectState.p1Ships.every((s: any) => s.coordinates.length === 0)).toBe(true);

    // Rematch resets to placement and clears fleets/shots.
    await rm.newGame(roomKey, p1Reconnected, trackingIo);
    await rm.newGame(roomKey, p2Reconnected, trackingIo);
    const rematchState = delivered['bs-p1-re'].filter((e) => e.event === 'game-state').at(-1)?.payload;
    expect(rematchState.phase).toBe('placement');
    expect(rematchState.p1Placed).toBe(false);
    expect(rematchState.p2Placed).toBe(false);
    expect(rematchState.p1Ships).toEqual([]);
    expect(rematchState.p2Ships).toEqual([]);
    expect(rematchState.p1Shots).toEqual([]);
    expect(rematchState.p2Shots).toEqual([]);
    expect(rematchState.lastShotResult).toBeNull();
  });

  it('releases Jigsaw locks on disconnect, ignores stale drops, and shares completion time', async () => {
    vi.useFakeTimers();
    const rm = createRoomManager({ jigsaw: jigsaw as any });
    const broadcasts: any[] = [];
    const io: any = {
      to: vi.fn(() => ({
        emit: vi.fn((event: string, payload: any) => {
          if (event === 'game-state') broadcasts.push(structuredClone(payload));
        }),
      })),
      in: vi.fn(() => ({ emit: vi.fn() })),
    };

    const p1 = createMockSocket('jig-p1');
    const p2 = createMockSocket('jig-p2');
    const roomKey = rm.createRoom('jigsaw', p1);
    const p1Token = p1.emit.mock.calls.find((c: any[]) => c[0] === 'waiting-for-player')?.[1].sessionToken;
    rm.joinRoom(roomKey, 'jigsaw', p2, io);
    rm.setJigsawOptions(roomKey, p1, { gridSize: 6 }, io);
    rm.toggleReady(roomKey, p1, io);
    rm.toggleReady(roomKey, p2, io);
    rm.startGame(roomKey, p1, io);

    // Two clients pick up the same piece; only P1 succeeds
    await rm.makeMove({ roomKey, action: 'pickup', pieceId: 0 }, p1, io);
    await rm.makeMove({ roomKey, action: 'pickup', pieceId: 0 }, p2, io);
    let latest = broadcasts.at(-1);
    expect(latest.pieces[0].lockedBy).toBe('jig-p1');

    // P1 disconnects -> lock released and broadcast immediately
    rm.handleDisconnect('jig-p1', io);
    latest = broadcasts.at(-1);
    expect(latest.pieces[0].lockedBy).toBeNull();
    expect(latest.pieces[0].boardRow).toBeNull();

    // P2 reclaims piece 0
    await rm.makeMove({ roomKey, action: 'pickup', pieceId: 0 }, p2, io);
    latest = broadcasts.at(-1);
    expect(latest.pieces[0].lockedBy).toBe('jig-p2');

    // Stale delayed drop from disconnected P1 cannot move piece 0
    await rm.makeMove({ roomKey, action: 'drop', pieceId: 0, row: 0, col: 0 }, p1, io);
    latest = broadcasts.at(-1);
    expect(latest.pieces[0].lockedBy).toBe('jig-p2');
    expect(latest.pieces[0].placed).toBe(false);

    // P2 places piece 0 correctly, then drops piece 1 on occupied (0,0) -> returns to tray
    await rm.makeMove({ roomKey, action: 'drop', pieceId: 0, row: 0, col: 0 }, p2, io);
    await rm.makeMove({ roomKey, action: 'pickup', pieceId: 1 }, p2, io);
    await rm.makeMove({ roomKey, action: 'drop', pieceId: 1, row: 0, col: 0 }, p2, io);
    latest = broadcasts.at(-1);
    expect(latest.pieces[0].placed).toBe(true);
    expect(latest.pieces[1].boardRow).toBeNull();
    expect(latest.pieces[1].boardCol).toBeNull();
    expect(latest.pieces[1].lockedBy).toBeNull();

    // P1 reconnects cleanly
    const p1Re = createMockSocket('jig-p1-re');
    rm.reconnectRoom(roomKey, 1, p1Re, io, p1Token);
    const reconnectPayload = p1Re.emit.mock.calls.find((c: any[]) => c[0] === 'reconnect-success')?.[1];
    expect(reconnectPayload.gameState.gridSize).toBe(6);
    expect(reconnectPayload.gameState.pieces[0].placed).toBe(true);

    // Finish remaining pieces together (P2 places second-to-last, P1 places last)
    for (let i = 1; i < 34; i++) {
      const p = latest.pieces[i];
      await rm.makeMove({ roomKey, action: 'pickup', pieceId: p.id }, p2, io);
      await rm.makeMove({ roomKey, action: 'drop', pieceId: p.id, row: p.row, col: p.col }, p2, io);
    }
    const penult = latest.pieces[34];
    const last = latest.pieces[35];
    await rm.makeMove({ roomKey, action: 'pickup', pieceId: penult.id }, p2, io);
    await rm.makeMove({ roomKey, action: 'drop', pieceId: penult.id, row: penult.row, col: penult.col }, p2, io);
    await rm.makeMove({ roomKey, action: 'pickup', pieceId: last.id }, p1Re, io);
    await rm.makeMove({ roomKey, action: 'drop', pieceId: last.id, row: last.row, col: last.col }, p1Re, io);

    latest = broadcasts.at(-1);
    expect(latest.status).toBe('finished');
    expect(latest.winner).toBe('cooperative');
    expect(latest.startTime).not.toBeNull();
    expect(latest.endTime).not.toBeNull();

    // Rematch preserves 6x6 gridSize and resets cleanly
    await rm.newGame(roomKey, p1Re, io);
    await rm.newGame(roomKey, p2, io);
    latest = broadcasts.at(-1);
    expect(latest.status).toBe('playing');
    expect(latest.gridSize).toBe(6);
    expect(latest.totalMoves).toBe(0);
    expect(latest.pieces.every((p: any) => !p.placed && p.lockedBy === null)).toBe(true);

    vi.useRealTimers();
  });
});

import { describe, expect, it, vi } from 'vitest';
import {
  createInitialState,
  generateDeck,
  makeMove,
  onGameStart,
  resetState,
  SPOT_IT_CARD_COUNT,
  SPOT_IT_IMAGES_PER_CARD,
  WRONG_CLAIM_PENALTY_MS,
  CLAIM_GRACE_PERIOD_MS,
} from '../spotIt.js';
import type { SpotItGameState } from '../../../src/types/shared.js';
import { createRoom, createSocketMock } from './helpers.js';

const players = [
  { id: 'p1', player: 1, ready: false, name: 'Alice' },
  { id: 'p2', player: 2, ready: false, name: 'Bob' },
];

const claimState = (overrides: Partial<SpotItGameState> = {}): SpotItGameState => ({
  ...resetState(players),
  phase: 'playing',
  countdownUntil: 0,
  activeCards: {
    1: { id: 'active-1', imageIds: ['image-a', 'image-b'] },
    2: { id: 'active-2', imageIds: ['image-c', 'image-d'] },
  },
  centerCard: { id: 'center-1', imageIds: ['image-b', 'image-e'] },
  drawPile: [{ id: 'center-2', imageIds: ['image-f', 'image-g'] }],
  remainingCards: 1,
  scores: { 1: 0, 2: 0 },
  totalMoves: 0,
  winner: '',
  ...overrides,
});

describe('Spot It deck generation', () => {
  it('generates a complete deck with unique images on every card', () => {
    const deck = generateDeck();
    const ids = new Set(deck.map((card) => card.id));

    expect(deck).toHaveLength(SPOT_IT_CARD_COUNT);
    expect(ids.size).toBe(SPOT_IT_CARD_COUNT);
    deck.forEach((card) => {
      expect(card.imageIds).toHaveLength(SPOT_IT_IMAGES_PER_CARD);
      expect(new Set(card.imageIds).size).toBe(SPOT_IT_IMAGES_PER_CARD);
    });
  });

  it('gives every pair of cards exactly one shared image', () => {
    const deck = generateDeck();

    for (let first = 0; first < deck.length; first++) {
      for (let second = first + 1; second < deck.length; second++) {
        const shared = deck[first].imageIds.filter((imageId) => deck[second].imageIds.includes(imageId));
        expect(shared).toHaveLength(1);
      }
    }
  });
});

describe('Spot It state lifecycle', () => {
  it('waits for the game start before dealing cards', () => {
    const state = createInitialState('p1');
    expect(state.phase).toBe('lobby');
    expect(state.centerCard).toBeNull();

    state.players.push(players[1]);
    onGameStart(createRoom('spot-it', state));

    expect(state.phase).toBe('playing');
    expect(Object.keys(state.activeCards)).toHaveLength(2);
    expect(state.centerCard).not.toBeNull();
    expect(state.remainingCards).toBe(SPOT_IT_CARD_COUNT - 3);
  });

  it('creates a fresh dealt game on reset', () => {
    const state = resetState(players);
    expect(state.phase).toBe('playing');
    expect(state.totalMoves).toBe(0);
    expect(state.scores).toEqual({ 1: 0, 2: 0 });
    expect(state.remainingCards).toBe(SPOT_IT_CARD_COUNT - players.length - 1);
  });
});

describe('Spot It claims', () => {
  it('opens the first claim at the countdown deadline', () => {
    vi.useFakeTimers();
    try {
      const state = resetState(players);
      const room = createRoom('spot-it', state);
      const card = state.activeCards[1];
      const socket = createSocketMock('p1');
      const claim = {
        action: 'claim' as const,
        activeCardId: card.id,
        centerCardId: state.centerCard!.id,
        imageId: card.imageIds.find((id) => state.centerCard!.imageIds.includes(id)),
      };
      vi.advanceTimersByTime(2999);
      expect(makeMove(room, socket, claim)).toBe(false);
      vi.advanceTimersByTime(1);
      expect(makeMove(room, socket, claim)).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('accepts a valid claim and deals the next center card', () => {
    const state = claimState();
    const socket = createSocketMock('p1');
    const room = createRoom('spot-it', state);

    expect(makeMove(room, socket, {
      action: 'claim',
      imageId: 'image-b',
      activeCardId: 'active-1',
      centerCardId: 'center-1',
    })).toBe(true);

    expect(state.scores[1]).toBe(1);
    expect(state.activeCards[1].id).toBe('center-1');
    expect(state.centerCard?.id).toBe('center-2');
    expect(state.remainingCards).toBe(0);
    expect(state.totalMoves).toBe(1);
  });

  it('rejects a non-matching image without changing state', () => {
    const state = claimState();
    const socket = createSocketMock('p1');
    const room = createRoom('spot-it', state);

    expect(makeMove(room, socket, {
      action: 'claim',
      imageId: 'image-a',
      activeCardId: 'active-1',
      centerCardId: 'center-1',
    })).toBe(false);

    expect(state.scores[1]).toBe(0);
    expect(state.centerCard?.id).toBe('center-1');
    expect(socket.emitted).toContainEqual(expect.objectContaining({ event: 'invalid-move' }));
  });

  it('applies a three-second penalty after a wrong claim', () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);

    try {
      const state = claimState();
      const socket = createSocketMock('p1');
      const room = createRoom('spot-it', state);
      const validClaim = {
        action: 'claim' as const,
        imageId: 'image-b',
        activeCardId: 'active-1',
        centerCardId: 'center-1',
      };

      expect(makeMove(room, socket, {
        ...validClaim,
        imageId: 'image-a',
      })).toBe(false);
      expect(state.penaltyUntil[1]).toBe(WRONG_CLAIM_PENALTY_MS);
      expect(socket.emitted).toContainEqual(expect.objectContaining({ event: 'penalty-applied' }));

      expect(makeMove(room, socket, validClaim)).toBe(false);
      vi.advanceTimersByTime(WRONG_CLAIM_PENALTY_MS - 1);
      expect(makeMove(room, socket, validClaim)).toBe(false);
      vi.advanceTimersByTime(1);
      expect(makeMove(room, socket, validClaim)).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('awards only one of two valid claims and distinguishes an older card', () => {
    const state = claimState({ centerCard: { id: 'center-1', imageIds: ['image-b', 'image-c'] } });
    const firstSocket = createSocketMock('p1');
    const secondSocket = createSocketMock('p2');
    const room = createRoom('spot-it', state);

    expect(makeMove(room, firstSocket, {
      action: 'claim',
      imageId: 'image-b',
      activeCardId: 'active-1',
      centerCardId: 'center-1',
    })).toBe(true);
    expect(makeMove(room, secondSocket, {
      action: 'claim',
      imageId: 'image-c',
      activeCardId: 'active-2',
      centerCardId: 'center-1',
    })).toBe(false);

    expect(secondSocket.emitted.at(-1)?.payload).toEqual({ message: 'Another player just claimed that card.' });
    expect(makeMove(room, secondSocket, {
      action: 'claim', activeCardId: 'active-2', centerCardId: 'older', imageId: 'image-c',
    })).toBe(false);
    expect(secondSocket.emitted.at(-1)?.payload).toEqual({ message: 'Cards changed. Try the current pair.' });
    expect(state.penaltyUntil[2]).toBe(0);
    expect(state.totalMoves).toBe(1);
    expect(state.scores).toEqual({ 1: 1, 2: 0 });
    expect(state.centerCard?.id).toBe('center-2');
  });

  it('does not penalize a player who claims during the grace period after another player claims', () => {
    vi.useFakeTimers();
    vi.setSystemTime(1000);

    try {
      const state = claimState({ drawPile: [{ id: 'center-2', imageIds: ['image-f', 'image-g'] }] });
      const firstSocket = createSocketMock('p1');
      const secondSocket = createSocketMock('p2');
      const room = createRoom('spot-it', state);

      // Player 1 claims center-1 at t=1000
      expect(makeMove(room, firstSocket, {
        action: 'claim',
        imageId: 'image-b',
        activeCardId: 'active-1',
        centerCardId: 'center-1',
      })).toBe(true);

      // Player 2 clicks near-simultaneously (t=1200, within grace period) with wrong image
      vi.advanceTimersByTime(200);
      expect(makeMove(room, secondSocket, {
        action: 'claim',
        imageId: 'image-c',
        activeCardId: 'active-2',
        centerCardId: 'center-2',
      })).toBe(false);

      // No penalty applied to Player 2
      expect(state.penaltyUntil[2] || 0).toBe(0);
      expect(secondSocket.emitted).not.toContainEqual(expect.objectContaining({ event: 'penalty-applied' }));
      expect(secondSocket.emitted).toContainEqual(expect.objectContaining({
        event: 'invalid-move',
        payload: { message: 'Another player just claimed that card.' },
      }));

      // Later outside grace period (t=1000 + CLAIM_GRACE_PERIOD_MS + 100), wrong guess DOES penalize
      vi.advanceTimersByTime(CLAIM_GRACE_PERIOD_MS);
      expect(makeMove(room, secondSocket, {
        action: 'claim',
        imageId: 'image-c',
        activeCardId: 'active-2',
        centerCardId: 'center-2',
      })).toBe(false);

      expect(state.penaltyUntil[2]).toBe(1000 + 200 + CLAIM_GRACE_PERIOD_MS + WRONG_CLAIM_PENALTY_MS);
    } finally {
      vi.useRealTimers();
    }
  });

  it('finishes with a winner when the final center card is claimed', () => {
    const state = claimState({ drawPile: [], remainingCards: 0 });
    const room = createRoom('spot-it', state);
    const socket = createSocketMock('p1');

    expect(makeMove(room, socket, {
      action: 'claim',
      imageId: 'image-b',
      activeCardId: 'active-1',
      centerCardId: 'center-1',
    })).toBe(true);

    expect(state.phase).toBe('game-over');
    expect(state.centerCard).toBeNull();
    expect(state.winner).toContain('Alice');
  });

  it('reports a tie when the final claim equalizes scores', () => {
    const state = claimState({
      drawPile: [],
      remainingCards: 0,
      scores: { 1: 1, 2: 2 },
    });
    const room = createRoom('spot-it', state);
    const socket = createSocketMock('p1');

    expect(makeMove(room, socket, {
      action: 'claim',
      imageId: 'image-b',
      activeCardId: 'active-1',
      centerCardId: 'center-1',
    })).toBe(true);

    expect(state.winner).toContain('Tie');
    expect(state.winner).toContain('Alice');
    expect(state.winner).toContain('Bob');
  });
});

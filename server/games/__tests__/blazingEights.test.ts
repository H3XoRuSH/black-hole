import { describe, expect, it } from 'vitest';
import {
  createInitialState,
  onGameStart,
  resetState,
  makeMove,
  handleTurnTimeout,
  getFilteredState,
  setTurnTimer,
} from '../blazingEights.js';
import type { BlazingEightsCard, BlazingEightsGameState, Player } from '../../../src/types/shared.js';
import { createRoom, createSocketMock } from './helpers.js';

const makePlayers = (count: number): Player[] =>
  Array.from({ length: count }, (_, idx) => ({
    id: `p${idx + 1}`,
    player: idx + 1,
    ready: false,
    name: `Player ${idx + 1}`,
  }));

const makeCustomState = (
  playerCount: number,
  hands: Record<number, BlazingEightsCard[]>,
  topCard: BlazingEightsCard,
  drawPile: BlazingEightsCard[] = [],
  overrides: Partial<BlazingEightsGameState> = {}
): BlazingEightsGameState => {
  const players = makePlayers(playerCount);
  const handCounts: Record<number, number> = {};
  for (const p of players) {
    handCounts[p.player] = (hands[p.player] || []).length;
  }
  return {
    players,
    currentPlayer: 1,
    direction: 1,
    activeSuit: topCard.suit === 'wild' ? 'hearts' : topCard.suit,
    discardPile: [topCard],
    topCard,
    drawPile,
    drawPileCount: drawPile.length,
    hands,
    handCounts,
    pendingDrawnCardId: null,
    turnTimerSeconds: 0,
    turnDeadline: null,
    winner: '',
    winnerPlayer: null,
    totalMoves: 0,
    lastAction: null,
    ...overrides,
  };
};

describe('Blazing Eights setup and dealing', () => {
  it('defaults turnTimerSeconds to 0 (off)', () => {
    const state = createInitialState('p1');
    expect(state.turnTimerSeconds).toBe(0);
    expect(state.turnDeadline).toBeNull();
  });

  it('deals 7 cards each using 1 deck for 4 players and a non-wild starter', () => {
    const state = createInitialState('p1');
    state.players = makePlayers(4);
    const room = createRoom('blazing-eights', state);
    onGameStart(room);

    expect(state.topCard).not.toBeNull();
    expect(state.topCard?.suit).not.toBe('wild');
    expect(state.activeSuit).toBe(state.topCard?.suit);
    for (let i = 1; i <= 4; i++) {
      expect(state.hands?.[i]).toHaveLength(7);
      expect(state.handCounts[i]).toBe(7);
    }
    // 56 cards - 28 dealt - 1 starter = 27
    expect(state.drawPileCount).toBe(27);
  });

  it('auto-scales to 2 decks for 6 to 8 players', () => {
    const state = resetState(makePlayers(7));
    for (let i = 1; i <= 7; i++) {
      expect(state.hands?.[i]).toHaveLength(7);
    }
    // 112 cards - 49 dealt - 1 starter = 62
    expect(state.drawPileCount).toBe(62);
  });

  it('validates turn timer options via setTurnTimer', () => {
    const state = createInitialState('p1');
    setTurnTimer(state, 30);
    expect(state.turnTimerSeconds).toBe(30);
    setTurnTimer(state, 15);
    expect(state.turnTimerSeconds).toBe(15);
    setTurnTimer(state, 999);
    expect(state.turnTimerSeconds).toBe(0);
  });
});

describe('Blazing Eights card play and special actions', () => {
  it('allows matching by suit or rank and rejects non-matching cards', () => {
    const state = makeCustomState(
      3,
      {
        1: [
          { id: 'c1', suit: 'hearts', rank: '4' },
          { id: 'c2', suit: 'clubs', rank: '9' },
        ],
        2: [{ id: 'c3', suit: 'spades', rank: '4' }],
        3: [{ id: 'c4', suit: 'diamonds', rank: '5' }],
      },
      { id: 'top', suit: 'hearts', rank: '2' }
    );
    const room = createRoom('blazing-eights', state);

    // Reject non-match
    const s1 = createSocketMock('p1');
    expect(makeMove(room, s1, { action: 'play', cardId: 'c2' })).toBe(false);
    expect(s1.emitted).toContainEqual(expect.objectContaining({ event: 'invalid-move' }));

    // Suit match succeeds
    expect(makeMove(room, s1, { action: 'play', cardId: 'c1' })).toBe(true);
    expect(state.topCard?.id).toBe('c1');
    expect(state.currentPlayer).toBe(2);

    // Rank match (4 of spades onto 4 of hearts) succeeds and wins for P2
    const s2 = createSocketMock('p2');
    expect(makeMove(room, s2, { action: 'play', cardId: 'c3' })).toBe(true);
    expect(state.winner).toBe('Player 2');
    expect(state.winnerPlayer).toBe(2);
  });

  it('Wild 8 requires chosenSuit and updates activeSuit', () => {
    const state = makeCustomState(
      3,
      {
        1: [
          { id: 'w8', suit: 'wild', rank: '8' },
          { id: 'keep', suit: 'hearts', rank: '3' },
        ],
        2: [{ id: 'p2c', suit: 'diamonds', rank: '7' }],
        3: [{ id: 'p3c', suit: 'clubs', rank: '7' }],
      },
      { id: 'top', suit: 'spades', rank: '5' }
    );
    const room = createRoom('blazing-eights', state);
    const s1 = createSocketMock('p1');

    expect(makeMove(room, s1, { action: 'play', cardId: 'w8' })).toBe(false);
    expect(makeMove(room, s1, { action: 'play', cardId: 'w8', chosenSuit: 'diamonds' })).toBe(true);
    expect(state.activeSuit).toBe('diamonds');
    expect(state.currentPlayer).toBe(2);
    expect(state.lastAction?.chosenSuit).toBe('diamonds');
  });

  it('Giddy Up (J) skips the next player', () => {
    const state = makeCustomState(
      4,
      {
        1: [
          { id: 'j1', suit: 'hearts', rank: 'J' },
          { id: 'k1', suit: 'clubs', rank: '2' },
        ],
        2: [{ id: 'p2c', suit: 'hearts', rank: '3' }],
        3: [{ id: 'p3c', suit: 'hearts', rank: '4' }],
        4: [{ id: 'p4c', suit: 'hearts', rank: '5' }],
      },
      { id: 'top', suit: 'hearts', rank: '9' }
    );
    const room = createRoom('blazing-eights', state);
    expect(makeMove(room, createSocketMock('p1'), { action: 'play', cardId: 'j1' })).toBe(true);
    expect(state.currentPlayer).toBe(3);
    expect(state.lastAction?.skippedPlayer).toBe(2);
  });

  it('Wrong Way (Q) reverses direction in 3+ player games and skips in 2-player games', () => {
    // 3-player reverse
    const state3 = makeCustomState(
      3,
      {
        1: [
          { id: 'q1', suit: 'clubs', rank: 'Q' },
          { id: 'k1', suit: 'clubs', rank: '2' },
        ],
        2: [{ id: 'p2c', suit: 'clubs', rank: '3' }],
        3: [{ id: 'p3c', suit: 'clubs', rank: '4' }],
      },
      { id: 'top', suit: 'clubs', rank: '6' }
    );
    const room3 = createRoom('blazing-eights', state3);
    expect(makeMove(room3, createSocketMock('p1'), { action: 'play', cardId: 'q1' })).toBe(true);
    expect(state3.direction).toBe(-1);
    expect(state3.currentPlayer).toBe(3);

    // 2-player acts as Skip (currentPlayer stays 1)
    const state2 = makeCustomState(
      2,
      {
        1: [
          { id: 'q2', suit: 'clubs', rank: 'Q' },
          { id: 'k2', suit: 'clubs', rank: '2' },
        ],
        2: [{ id: 'p2c', suit: 'clubs', rank: '3' }],
      },
      { id: 'top', suit: 'clubs', rank: '6' }
    );
    const room2 = createRoom('blazing-eights', state2);
    expect(makeMove(room2, createSocketMock('p1'), { action: 'play', cardId: 'q2' })).toBe(true);
    expect(state2.direction).toBe(-1);
    expect(state2.currentPlayer).toBe(1);
    expect(state2.lastAction?.skippedPlayer).toBe(2);
  });

  it('Quick Draw (K) forces all opponents to draw 1 card', () => {
    const state = makeCustomState(
      3,
      {
        1: [
          { id: 'k1', suit: 'spades', rank: 'K' },
          { id: 'h1', suit: 'hearts', rank: '3' },
        ],
        2: [{ id: 'p2c', suit: 'clubs', rank: '4' }],
        3: [{ id: 'p3c', suit: 'diamonds', rank: '5' }],
      },
      { id: 'top', suit: 'spades', rank: '2' },
      [
        { id: 'draw1', suit: 'hearts', rank: '6' },
        { id: 'draw2', suit: 'hearts', rank: '7' },
      ]
    );
    const room = createRoom('blazing-eights', state);
    expect(makeMove(room, createSocketMock('p1'), { action: 'play', cardId: 'k1' })).toBe(true);
    expect(state.hands?.[1]).toHaveLength(1);
    expect(state.hands?.[2]).toHaveLength(2);
    expect(state.hands?.[3]).toHaveLength(2);
    expect(state.lastAction?.quickDrawCount).toBe(2);
    expect(state.currentPlayer).toBe(2);
  });

  it('Swap Hands trades remaining hand with next player, or wins immediately if last card', () => {
    const state = makeCustomState(
      3,
      {
        1: [
          { id: 'sw1', suit: 'wild', rank: 'swap' },
          { id: 'a1', suit: 'hearts', rank: 'A' },
        ],
        2: [
          { id: 'b1', suit: 'clubs', rank: '2' },
          { id: 'b2', suit: 'clubs', rank: '3' },
          { id: 'b3', suit: 'clubs', rank: '4' },
        ],
        3: [{ id: 'c1', suit: 'diamonds', rank: '5' }],
      },
      { id: 'top', suit: 'spades', rank: '9' }
    );
    const room = createRoom('blazing-eights', state);
    expect(makeMove(room, createSocketMock('p1'), { action: 'play', cardId: 'sw1' })).toBe(true);
    expect(state.hands?.[1].map((c) => c.id)).toEqual(['b1', 'b2', 'b3']);
    expect(state.hands?.[2].map((c) => c.id)).toEqual(['a1']);
    expect(state.activeSuit).toBe('spades');
    expect(state.lastAction?.affectedPlayer).toBe(2);

    // Swap as last card wins immediately without swapping
    const winState = makeCustomState(
      2,
      {
        1: [{ id: 'sw-last', suit: 'wild', rank: 'swap' }],
        2: [
          { id: 'b1', suit: 'clubs', rank: '2' },
          { id: 'b2', suit: 'clubs', rank: '3' },
        ],
      },
      { id: 'top', suit: 'hearts', rank: '5' }
    );
    const winRoom = createRoom('blazing-eights', winState);
    expect(makeMove(winRoom, createSocketMock('p1'), { action: 'play', cardId: 'sw-last' })).toBe(true);
    expect(winState.winner).toBe('Player 1');
    expect(winState.hands?.[1]).toHaveLength(0);
    expect(winState.hands?.[2]).toHaveLength(2);
  });
});

describe('Blazing Eights draw, pass, timeout, and filtering', () => {
  it('auto-passes when drawn card is unplayable, or allows play/pass when playable', () => {
    const state = makeCustomState(
      2,
      {
        1: [{ id: 'c1', suit: 'clubs', rank: '3' }],
        2: [{ id: 'c2', suit: 'diamonds', rank: '4' }],
      },
      { id: 'top', suit: 'hearts', rank: '9' },
      [
        { id: 'playable', suit: 'hearts', rank: '5' },
        { id: 'unplayable', suit: 'spades', rank: '2' },
      ]
    );
    const room = createRoom('blazing-eights', state);
    const s1 = createSocketMock('p1');
    const s2 = createSocketMock('p2');

    // Pops 'unplayable' -> auto-pass to P2
    expect(makeMove(room, s1, { action: 'draw' })).toBe(true);
    expect(state.lastAction?.type).toBe('draw-pass');
    expect(state.currentPlayer).toBe(2);
    expect(state.pendingDrawnCardId).toBeNull();

    // P2 draws 'playable' -> stays P2's turn with pendingDrawnCardId
    expect(makeMove(room, s2, { action: 'draw' })).toBe(true);
    expect(state.currentPlayer).toBe(2);
    expect(state.pendingDrawnCardId).toBe('playable');

    // Cannot play a different card while pendingDrawnCardId is active
    expect(makeMove(room, s2, { action: 'play', cardId: 'c2' })).toBe(false);

    // Can pass cleanly
    expect(makeMove(room, s2, { action: 'pass' })).toBe(true);
    expect(state.currentPlayer).toBe(1);
    expect(state.pendingDrawnCardId).toBeNull();
  });

  it('recycles discard pile when draw pile is empty', () => {
    const state = makeCustomState(
      2,
      {
        1: [{ id: 'c1', suit: 'clubs', rank: '3' }],
        2: [{ id: 'c2', suit: 'clubs', rank: '4' }],
      },
      { id: 'top', suit: 'hearts', rank: '9' },
      [],
      {
        discardPile: [
          { id: 'old1', suit: 'spades', rank: '2' },
          { id: 'top', suit: 'hearts', rank: '9' },
        ],
      }
    );
    const room = createRoom('blazing-eights', state);
    expect(makeMove(room, createSocketMock('p1'), { action: 'draw' })).toBe(true);
    expect(state.hands?.[1].some((c) => c.id === 'old1')).toBe(true);
    expect(state.discardPile).toHaveLength(1);
    expect(state.discardPile[0].id).toBe('top');
  });

  it('applies penalty draw and advances turn on handleTurnTimeout', () => {
    const state = makeCustomState(
      3,
      {
        1: [{ id: 'c1', suit: 'clubs', rank: '3' }],
        2: [{ id: 'c2', suit: 'clubs', rank: '4' }],
        3: [{ id: 'c3', suit: 'clubs', rank: '5' }],
      },
      { id: 'top', suit: 'hearts', rank: '9' },
      [{ id: 'pen', suit: 'diamonds', rank: '7' }],
      { turnTimerSeconds: 15 }
    );
    const room = createRoom('blazing-eights', state);
    expect(handleTurnTimeout(room)).toBe(true);
    expect(state.hands?.[1]).toHaveLength(2);
    expect(state.currentPlayer).toBe(2);
    expect(state.lastAction?.type).toBe('timeout-draw');
    expect(state.turnDeadline).not.toBeNull();
  });

  it('getFilteredState hides drawPile and other players hands', () => {
    const state = resetState(makePlayers(3));
    const filteredP1 = getFilteredState(state, 1);
    const filteredP2 = getFilteredState(state, 2);

    expect(filteredP1.hands).toBeUndefined();
    expect(filteredP1.drawPile).toBeUndefined();
    expect(filteredP1.myHand).toEqual(state.hands?.[1]);
    expect(filteredP2.myHand).toEqual(state.hands?.[2]);
    expect(filteredP1.myHand).not.toEqual(filteredP2.myHand);
    expect(filteredP1.handCounts).toEqual({ 1: 7, 2: 7, 3: 7 });
    expect(filteredP1.drawPileCount).toBe(state.drawPile?.length);
  });
});

describe('Blazing Eights turn boundaries', () => {
  const top: BlazingEightsCard = { id: 'top', suit: 'clubs', rank: '4' };
  const keep: BlazingEightsCard = { id: 'keep', suit: 'hearts', rank: '7' };
  const other: BlazingEightsCard = { id: 'other', suit: 'spades', rank: '2' };

  it('wraps a Jack from the last seat past seat one', () => {
    const state = makeCustomState(3, {
      1: [other], 2: [keep], 3: [{ id: 'jack', suit: 'clubs', rank: 'J' }, keep],
    }, top, [], { currentPlayer: 3 });
    expect(makeMove(createRoom('blazing-eights', state), createSocketMock('p3'), { action: 'play', cardId: 'jack' })).toBe(true);
    expect(state.lastAction?.skippedPlayerName).toBe('Player 1');
    expect(state.currentPlayer).toBe(2);
  });

  it('recycles the old discards mid-King and keeps the King on top', () => {
    const king: BlazingEightsCard = { id: 'king', suit: 'clubs', rank: 'K' };
    const state = makeCustomState(3, { 1: [king, keep], 2: [], 3: [] }, top, [other]);
    makeMove(createRoom('blazing-eights', state), createSocketMock('p1'), { action: 'play', cardId: 'king' });
    expect(state.hands).toEqual({ 1: [keep], 2: [other], 3: [top] });
    expect(state.discardPile).toEqual([king]);
    expect(state.lastAction?.quickDrawCount).toBe(2);
  });

  it('swaps backwards across seat one and only shows the new owner each hand', () => {
    const state = makeCustomState(3, {
      1: [{ id: 'swap', suit: 'wild', rank: 'swap' }, keep], 2: [], 3: [other],
    }, top, [], { direction: -1 });
    makeMove(createRoom('blazing-eights', state), createSocketMock('p1'), { action: 'play', cardId: 'swap' });
    expect(state.lastAction?.affectedPlayerName).toBe('Player 3');
    expect(state.currentPlayer).toBe(3);
    expect(getFilteredState(state, 1).myHand).toEqual([other]);
    expect(getFilteredState(state, 3).myHand).toEqual([keep]);
    expect(getFilteredState(state, 2).myHand).toEqual([]);
    expect(getFilteredState(state, 2).hands).toBeUndefined();
  });

  it('rejects an expired Wild 8 before the timer runs and again when the seat returns', () => {
    const state = makeCustomState(2, {
      1: [{ id: 'eight', suit: 'wild', rank: '8' }], 2: [other],
    }, top, [keep], { turnDeadline: Date.now(), turnTimerSeconds: 15 });
    const room = createRoom('blazing-eights', state);
    const move = { action: 'play', cardId: 'eight', chosenSuit: 'hearts', expectedMoves: 0 };
    expect(makeMove(room, createSocketMock('p1'), move)).toBe(false);
    handleTurnTimeout(room);
    expect(state.handCounts[1]).toBe(2);
    expect(state.lastAction?.penaltyDrawn).toBe(true);
    expect(state.currentPlayer).toBe(2);
    handleTurnTimeout(room);
    expect(makeMove(room, createSocketMock('p1'), move)).toBe(false);
    expect(state.activeSuit).toBe('clubs');
  });
});

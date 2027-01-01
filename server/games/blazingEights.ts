import type {
  BlazingEightsCard,
  BlazingEightsGameState,
  BlazingEightsRank,
  BlazingEightsSuit,
  Player,
  Room,
} from '../../src/types/shared.js';

export const BLAZING_SUITS: readonly BlazingEightsSuit[] = ['hearts', 'spades', 'clubs', 'diamonds'];
const SUITED_RANKS: readonly BlazingEightsRank[] = ['A', '2', '3', '4', '5', '6', '7', '9', '10', 'J', 'Q', 'K'];
const STARTING_HAND_SIZE = 7;

export const isValidSuit = (value: unknown): value is BlazingEightsSuit =>
  typeof value === 'string' && (BLAZING_SUITS as readonly string[]).includes(value);

export const shuffle = <T>(items: T[]): T[] => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

export const buildDeck = (deckCount: number): BlazingEightsCard[] => {
  const cards: BlazingEightsCard[] = [];
  for (let d = 1; d <= deckCount; d++) {
    for (const suit of BLAZING_SUITS) {
      for (const rank of SUITED_RANKS) {
        cards.push({ id: `d${d}-${suit}-${rank}`, suit, rank });
      }
    }
    for (let i = 1; i <= 4; i++) {
      cards.push({ id: `d${d}-wild-8-${i}`, suit: 'wild', rank: '8' });
    }
    for (let i = 1; i <= 4; i++) {
      cards.push({ id: `d${d}-wild-swap-${i}`, suit: 'wild', rank: 'swap' });
    }
  }
  return shuffle(cards);
};

export const canPlayCard = (
  card: BlazingEightsCard,
  topCard: BlazingEightsCard | null,
  activeSuit: BlazingEightsSuit
): boolean => {
  if (card.rank === '8' || card.rank === 'swap') return true;
  if (!topCard) return true;
  if (card.suit === activeSuit) return true;
  if (topCard.rank !== '8' && topCard.rank !== 'swap' && card.rank === topCard.rank) return true;
  return false;
};

const getSortedPlayerNumbers = (players: Player[]): number[] =>
  players.map((p) => p.player).sort((a, b) => a - b);

export const getNextPlayerNumber = (
  players: Player[],
  currentPlayer: number,
  direction: 1 | -1,
  steps = 1
): number => {
  const order = getSortedPlayerNumbers(players);
  if (order.length === 0) return currentPlayer;
  const idx = order.indexOf(currentPlayer);
  const startIdx = idx === -1 ? 0 : idx;
  const nextIdx = (startIdx + direction * steps + order.length * Math.abs(steps + 1)) % order.length;
  return order[nextIdx];
};

const getPlayerName = (players: Player[], playerNum: number): string => {
  const found = players.find((p) => p.player === playerNum);
  return found?.name || `Player ${playerNum}`;
};

const syncDerivedCounts = (state: BlazingEightsGameState) => {
  const counts: Record<number, number> = {};
  for (const p of state.players) {
    counts[p.player] = state.hands?.[p.player]?.length ?? 0;
  }
  state.handCounts = counts;
  state.drawPileCount = state.drawPile?.length ?? 0;
  state.topCard = state.discardPile.length > 0 ? state.discardPile[state.discardPile.length - 1] : null;
};

const drawOneFromPile = (state: BlazingEightsGameState): BlazingEightsCard | null => {
  if (!state.drawPile) state.drawPile = [];

  if (state.drawPile.length === 0 && state.discardPile.length > 1) {
    const top = state.discardPile[state.discardPile.length - 1];
    const recyclable = state.discardPile.slice(0, -1);
    state.drawPile = shuffle(recyclable);
    state.discardPile = [top];
  }

  const card = state.drawPile.pop() ?? null;
  state.drawPileCount = state.drawPile.length;
  return card;
};

export const dealGame = (state: BlazingEightsGameState) => {
  const playerCount = Math.max(1, state.players.length);
  const deckCount = playerCount >= 6 ? 2 : 1;
  const deck = buildDeck(deckCount);

  const hands: Record<number, BlazingEightsCard[]> = {};
  const sortedPlayers = getSortedPlayerNumbers(state.players);
  for (const pNum of sortedPlayers) {
    hands[pNum] = [];
  }

  for (let i = 0; i < STARTING_HAND_SIZE; i++) {
    for (const pNum of sortedPlayers) {
      const card = deck.pop();
      if (card) hands[pNum].push(card);
    }
  }

  // Pick a non-wild starting card so activeSuit is cleanly defined
  let starterIndex = deck.findIndex((c) => c.suit !== 'wild' && c.rank !== '8' && c.rank !== 'swap');
  if (starterIndex === -1) starterIndex = deck.length - 1;
  const [starter] = deck.splice(starterIndex, 1);

  state.hands = hands;
  state.drawPile = deck;
  state.discardPile = starter ? [starter] : [];
  state.topCard = starter ?? null;
  state.activeSuit = starter && starter.suit !== 'wild' ? starter.suit : 'hearts';
  state.currentPlayer = sortedPlayers[0] ?? 1;
  state.direction = 1;
  state.pendingDrawnCardId = null;
  state.winner = '';
  state.winnerPlayer = null;
  state.totalMoves = 0;
  state.lastAction = null;
  state.turnDeadline
    = state.turnTimerSeconds > 0 ? Date.now() + state.turnTimerSeconds * 1000 : null;

  syncDerivedCounts(state);
};

export const createInitialState = (playerId: string): BlazingEightsGameState => {
  const state: BlazingEightsGameState = {
    players: [{ id: playerId, player: 1, ready: false }],
    currentPlayer: 1,
    direction: 1,
    activeSuit: 'hearts',
    discardPile: [],
    topCard: null,
    drawPile: [],
    drawPileCount: 0,
    hands: { 1: [] },
    handCounts: { 1: 0 },
    pendingDrawnCardId: null,
    turnTimerSeconds: 0,
    turnDeadline: null,
    winner: '',
    winnerPlayer: null,
    totalMoves: 0,
    lastAction: null,
  };
  return state;
};

export const onGameStart = (room: Room) => {
  const state = room.gameState as BlazingEightsGameState;
  dealGame(state);
};

export const resetState = (
  players: Player[],
  turnTimerSeconds: 0 | 15 | 30 = 0
): BlazingEightsGameState => {
  const state: BlazingEightsGameState = {
    players: players.map((p) => ({ ...p, ready: false })),
    currentPlayer: 1,
    direction: 1,
    activeSuit: 'hearts',
    discardPile: [],
    topCard: null,
    drawPile: [],
    drawPileCount: 0,
    hands: {},
    handCounts: {},
    pendingDrawnCardId: null,
    turnTimerSeconds,
    turnDeadline: null,
    winner: '',
    winnerPlayer: null,
    totalMoves: 0,
    lastAction: null,
  };
  dealGame(state);
  return state;
};

export const setTurnTimer = (state: BlazingEightsGameState, seconds: number) => {
  if (seconds === 15 || seconds === 30) {
    state.turnTimerSeconds = seconds;
  } else {
    state.turnTimerSeconds = 0;
  }
};

export const handleTurnTimeout = (room: Room): boolean => {
  const state = room.gameState as BlazingEightsGameState;
  if (state.winner || state.players.length < 2) return false;

  const activePlayerNum = state.currentPlayer;
  const activeName = getPlayerName(state.players, activePlayerNum);

  if (!state.hands) state.hands = {};
  if (!state.hands[activePlayerNum]) state.hands[activePlayerNum] = [];

  let penaltyDrawn = false;
  // Penalty draw if they haven't already drawn on this turn
  if (!state.pendingDrawnCardId) {
    const drawn = drawOneFromPile(state);
    if (drawn) {
      state.hands[activePlayerNum].push(drawn);
      penaltyDrawn = true;
    }
  }

  state.pendingDrawnCardId = null;
  state.totalMoves++;
  state.lastAction = {
    player: activePlayerNum,
    playerName: activeName,
    type: 'timeout-draw',
    penaltyDrawn,
  };
  state.currentPlayer = getNextPlayerNumber(state.players, activePlayerNum, state.direction, 1);
  state.turnDeadline
    = state.turnTimerSeconds > 0 ? Date.now() + state.turnTimerSeconds * 1000 : null;

  syncDerivedCounts(state);
  return true;
};

export const makeMove = (room: Room, socket: any, data: any): boolean => {
  const state = room.gameState as BlazingEightsGameState;

  if (state.winner) {
    socket.emit('invalid-move', { message: 'Game is already over.' });
    return false;
  }

  const playerInfo = state.players.find((p) => p.id === socket.id);
  if (!playerInfo) {
    socket.emit('invalid-move', { message: 'You are not in this game.' });
    return false;
  }

  if (state.currentPlayer !== playerInfo.player) {
    socket.emit('invalid-move', { message: 'It is not your turn.' });
    return false;
  }

  const playerNum = playerInfo.player;
  const playerName = getPlayerName(state.players, playerNum);
  const hand = state.hands?.[playerNum];
  if (!hand) {
    socket.emit('invalid-move', { message: 'Your hand is not initialized.' });
    return false;
  }

  if ((state.turnDeadline !== null && Date.now() >= state.turnDeadline)
    || (data?.expectedMoves !== undefined && data.expectedMoves !== state.totalMoves)) {
    socket.emit('invalid-move', { message: 'That turn has ended.' });
    return false;
  }

  const action = data?.action;

  if (action === 'draw') {
    if (state.pendingDrawnCardId) {
      socket.emit('invalid-move', { message: 'You already drew a card this turn. Play it or pass.' });
      return false;
    }

    const drawn = drawOneFromPile(state);
    if (!drawn) {
      // Deck and discard completely exhausted: pass turn cleanly
      state.totalMoves++;
      state.lastAction = {
        player: playerNum,
        playerName,
        type: 'pass',
      };
      state.currentPlayer = getNextPlayerNumber(state.players, playerNum, state.direction, 1);
      state.turnDeadline
        = state.turnTimerSeconds > 0 ? Date.now() + state.turnTimerSeconds * 1000 : null;
      syncDerivedCounts(state);
      return true;
    }

    hand.push(drawn);
    state.totalMoves++;

    if (canPlayCard(drawn, state.topCard, state.activeSuit)) {
      state.pendingDrawnCardId = drawn.id;
      state.lastAction = {
        player: playerNum,
        playerName,
        type: 'draw',
      };
    } else {
      state.pendingDrawnCardId = null;
      state.lastAction = {
        player: playerNum,
        playerName,
        type: 'draw-pass',
      };
      state.currentPlayer = getNextPlayerNumber(state.players, playerNum, state.direction, 1);
      state.turnDeadline
        = state.turnTimerSeconds > 0 ? Date.now() + state.turnTimerSeconds * 1000 : null;
    }

    syncDerivedCounts(state);
    return true;
  }

  if (action === 'pass') {
    if (!state.pendingDrawnCardId) {
      socket.emit('invalid-move', { message: 'Draw a card before passing your turn.' });
      return false;
    }

    state.pendingDrawnCardId = null;
    state.totalMoves++;
    state.lastAction = {
      player: playerNum,
      playerName,
      type: 'pass',
    };
    state.currentPlayer = getNextPlayerNumber(state.players, playerNum, state.direction, 1);
    state.turnDeadline
      = state.turnTimerSeconds > 0 ? Date.now() + state.turnTimerSeconds * 1000 : null;
    syncDerivedCounts(state);
    return true;
  }

  if (action === 'play') {
    const cardId = data?.cardId;
    if (typeof cardId !== 'string') {
      socket.emit('invalid-move', { message: 'Missing card selection.' });
      return false;
    }

    if (state.pendingDrawnCardId && cardId !== state.pendingDrawnCardId) {
      socket.emit('invalid-move', { message: 'You can only play the card you just drew, or pass.' });
      return false;
    }

    const cardIndex = hand.findIndex((c) => c.id === cardId);
    if (cardIndex === -1) {
      socket.emit('invalid-move', { message: 'That card is not in your hand.' });
      return false;
    }

    const card = hand[cardIndex];
    if (!canPlayCard(card, state.topCard, state.activeSuit)) {
      socket.emit('invalid-move', { message: 'Card must match the active suit or rank.' });
      return false;
    }

    let chosenSuit: BlazingEightsSuit | undefined;
    if (card.rank === '8') {
      if (!isValidSuit(data?.chosenSuit)) {
        socket.emit('invalid-move', { message: 'Pick a suit for your Wild 8.' });
        return false;
      }
      chosenSuit = data.chosenSuit;
    }

    // Remove played card and push onto discard pile
    hand.splice(cardIndex, 1);
    state.discardPile.push(card);
    state.topCard = card;
    state.pendingDrawnCardId = null;
    state.totalMoves++;

    // Update active suit
    if (card.rank === '8' && chosenSuit) {
      state.activeSuit = chosenSuit;
    } else if (card.suit !== 'wild') {
      state.activeSuit = card.suit;
    }

    const lastAction: BlazingEightsGameState['lastAction'] = {
      player: playerNum,
      playerName,
      type: 'play',
      card,
      chosenSuit,
    };

    // Win check immediately after discarding last card (before Swap/Quick Draw)
    if (hand.length === 0) {
      state.winner = playerName;
      state.winnerPlayer = playerNum;
      state.turnDeadline = null;
      state.lastAction = lastAction;
      syncDerivedCounts(state);
      return true;
    }

    // Apply special card effects
    let stepAdvance = 1;

    if (card.rank === 'J') {
      // Giddy Up — skip next player
      const skipped = getNextPlayerNumber(state.players, playerNum, state.direction, 1);
      lastAction.skippedPlayer = skipped;
      lastAction.skippedPlayerName = getPlayerName(state.players, skipped);
      stepAdvance = 2;
    } else if (card.rank === 'Q') {
      // Wrong Way — reverse direction (acts as Skip in 2-player games)
      state.direction = state.direction === 1 ? -1 : 1;
      lastAction.directionReversed = true;
      if (state.players.length === 2) {
        const skipped = getNextPlayerNumber(state.players, playerNum, state.direction, 1);
        lastAction.skippedPlayer = skipped;
        lastAction.skippedPlayerName = getPlayerName(state.players, skipped);
        stepAdvance = 2;
      }
    } else if (card.rank === 'K') {
      // Quick Draw — all opponents draw 1 card
      let drawnForOpponents = 0;
      const order = getSortedPlayerNumbers(state.players);
      for (let i = 1; i < order.length; i++) {
        const targetNum = getNextPlayerNumber(state.players, playerNum, state.direction, i);
        const penaltyCard = drawOneFromPile(state);
        if (penaltyCard) {
          if (!state.hands![targetNum]) state.hands![targetNum] = [];
          state.hands![targetNum].push(penaltyCard);
          drawnForOpponents++;
        }
      }
      lastAction.quickDrawCount = drawnForOpponents;
    } else if (card.rank === 'swap') {
      // Swap Hands — swap remaining hand with next player
      const targetNum = getNextPlayerNumber(state.players, playerNum, state.direction, 1);
      if (targetNum !== playerNum && state.hands) {
        const myCards = state.hands[playerNum] || [];
        const theirCards = state.hands[targetNum] || [];
        state.hands[playerNum] = theirCards;
        state.hands[targetNum] = myCards;
        lastAction.affectedPlayer = targetNum;
        lastAction.affectedPlayerName = getPlayerName(state.players, targetNum);
      }
    }

    state.currentPlayer = getNextPlayerNumber(state.players, playerNum, state.direction, stepAdvance);
    state.turnDeadline
      = state.turnTimerSeconds > 0 ? Date.now() + state.turnTimerSeconds * 1000 : null;
    state.lastAction = lastAction;

    syncDerivedCounts(state);
    return true;
  }

  socket.emit('invalid-move', { message: 'Invalid action.' });
  return false;
};

export const getFilteredState = (
  gameState: BlazingEightsGameState,
  playerNum: number
): BlazingEightsGameState => {
  const { hands, drawPile, ...publicState } = gameState;
  // Only expose the top 5 discard cards to keep payloads compact
  const recentDiscards = (gameState.discardPile || []).slice(-5);

  return {
    ...publicState,
    serverNow: Date.now(),
    pendingDrawnCardId: playerNum === gameState.currentPlayer ? gameState.pendingDrawnCardId : null,
    discardPile: recentDiscards,
    myHand: hands?.[playerNum] ? [...hands[playerNum]] : [],
    drawPileCount: drawPile ? drawPile.length : gameState.drawPileCount,
  };
};

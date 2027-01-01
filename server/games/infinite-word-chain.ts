import type { Player, InfiniteWordChainGameState } from '../../src/types/shared.js';
import { generateCompoundPairs } from '../services/wordChainService.js';

export const noTurns = true;
const BATCH_SIZE = 30;

interface ChainState extends InfiniteWordChainGameState {
  pendingPairs: [string, string][];
}

export const resetState = (players: Player[]): ChainState => ({
  pendingPairs: [],
  solvedPairs: [],
  phase: 'loading',
  currentWord: '',
  answerDisplay: '',
  revealIndex: 0,
  winner: '',
  players: players.map((p) => ({ ...p, ready: false })),
  currentPlayer: 1,
  totalMoves: 0,
  score: 0,
  mistakes: 0,
});

export const createInitialState = (playerId: string) =>
  resetState([{ id: playerId, player: 1, ready: false }]);

function showClue(state: ChainState) {
  const [word, answer] = state.pendingPairs[0];
  state.phase = 'playing';
  state.currentWord = word;
  state.answerDisplay = answer[0] + '_'.repeat(answer.length - 1);
  state.revealIndex = 0;
}

async function refill(state: ChainState) {
  // Lock before yielding so a second submission cannot score the same link.
  state.phase = 'loading';
  state.currentWord = '';
  state.answerDisplay = '';
  state.revealIndex = 0;
  const last = state.solvedPairs.at(-1)?.[1];
  try {
    const pairs = await generateCompoundPairs(BATCH_SIZE, last);
    if (!pairs.length || (last && pairs[0][0] !== last)) {
      state.phase = 'load-error';
      return;
    }
    state.pendingPairs = pairs;
    showClue(state);
  } catch {
    state.phase = 'load-error';
  }
}

export const onGameStart = (room: { gameState: ChainState }) => refill(room.gameState);

export const makeMove = async (
  room: { gameState: ChainState },
  socket: { emit: (event: string, data: { message: string }) => unknown },
  data: { action: string; guess?: string }
): Promise<boolean> => {
  const state = room.gameState;
  function reject(message: string) {
    socket.emit('invalid-move', { message });
    return false;
  }

  if (state.phase === 'game-over') return reject('Game is over.');
  if (state.phase === 'loading') return reject('Please wait for the next clue.');
  if (data.action === 'finish') {
    state.phase = 'game-over';
    state.winner = 'Final Score: ' + state.score;
    return true;
  }
  if (state.phase === 'load-error') {
    if (data.action !== 'retry') return reject('Retry or finish your chain.');
    await refill(state);
    return true;
  }
  if (data.action !== 'submit-guess') return reject('Unknown action.');
  const guess = typeof data.guess === 'string' ? data.guess.trim().toLowerCase() : '';
  if (!/^[a-z]+$/.test(guess)) return reject('Enter one word using letters A-Z only.');

  state.totalMoves++;
  const pair = state.pendingPairs[0];
  const answer = pair[1];
  if (guess === answer) {
    state.solvedPairs.push(pair);
    state.pendingPairs.shift();
    state.score++;
    if (state.pendingPairs.length) showClue(state);
    else await refill(state);
  } else {
    state.mistakes++;
    if (state.answerDisplay.includes('_')) {
      state.revealIndex++;
      state.answerDisplay = state.answerDisplay.replace('_', answer[state.revealIndex]);
    }
  }
  return true;
};

import { readFileSync } from 'node:fs';
import type { Socket } from 'socket.io';
import wordListPath from 'word-list';
import type { Player, Room, WordBombGameState as PublicState } from '../../src/types/shared.js';

interface WordBombGameState extends PublicState {
  fuseEndsAt: number;
  usedWords: string[];
}

const fuseDuration = 20000;
const passBonus = 2000;
export const warningWindow = 5000;

const dictionary = new Set(readFileSync(wordListPath, 'utf8').split(/\r?\n/));
const prompts = 'AN AR BA BE BR CA CH CL CO CR DE DR FI FL FO FR GR HA IN MA MO PA PL PR RE RO SH SP ST TE TH TR WA TRA PRO CON PRE STR STA CHA PLA BRA'.split(' ');

function nextPrompt(previous = '') {
  const choices = prompts.filter((prompt) => prompt !== previous);
  return choices[Math.floor(Math.random() * choices.length)];
}

export function createInitialState(playerId: string): WordBombGameState {
  return {
    players: [{ id: playerId, player: 1, ready: false }],
    currentPlayer: 1,
    lives: {},
    prompt: '',
    fuseEndsAt: 0,
    urgent: false,
    usedWords: [],
    recentWords: [],
    lastHit: null,
    winner: null,
    totalMoves: 0,
  };
}

export function resetState(players: Player[]): WordBombGameState {
  const state = createInitialState(players[0].id);
  state.players = players.map((p) => ({ ...p, ready: false }));
  state.lives = Object.fromEntries(players.map((p) => [p.player, 3]));
  state.prompt = nextPrompt();
  state.fuseEndsAt = Date.now() + fuseDuration;
  return state;
}

export function onGameStart(room: Room) {
  Object.assign(room.gameState, resetState(room.gameState.players));
}

function pass(state: WordBombGameState) {
  do {
    state.currentPlayer = state.currentPlayer % state.players.length + 1;
  } while (!state.lives[state.currentPlayer]);
}

export function explode(state: WordBombGameState) {
  if (state.winner || !state.fuseEndsAt || Date.now() < state.fuseEndsAt) return;
  state.urgent = false;
  state.recentWords = [];
  state.lastHit = state.currentPlayer;
  state.lives[state.currentPlayer]--;
  pass(state);
  if (Object.values(state.lives).filter(Boolean).length === 1) {
    state.winner = state.currentPlayer;
    state.fuseEndsAt = 0;
  } else {
    state.prompt = nextPrompt(state.prompt);
    state.fuseEndsAt = Date.now() + fuseDuration;
  }
}

export function makeMove(room: Room, socket: Socket, data: { word?: unknown }) {
  const state: WordBombGameState = room.gameState;
  if (!room.gameStarted || state.winner || Date.now() >= state.fuseEndsAt) return false;
  if (!state.players.some((p) => p.id === socket.id && p.player === state.currentPlayer)) return false;

  const word = typeof data.word === 'string' ? data.word.trim().toLowerCase() : '';
  let message = '';
  if (!/^[a-z]{3,32}$/.test(word)) message = 'Use 3 to 32 letters.';
  else if (!word.startsWith(state.prompt.toLowerCase())) message = 'Start your word with ' + state.prompt + '.';
  else if (state.usedWords.includes(word)) message = 'That word was already played.';
  else if (!dictionary.has(word)) message = 'Word not found. Try again!';
  if (message) {
    socket.emit('invalid-move', { message });
    return false;
  }

  state.fuseEndsAt += passBonus;
  state.urgent = state.fuseEndsAt - Date.now() <= warningWindow;
  state.usedWords.push(word);
  state.recentWords = [word, ...state.recentWords.slice(0, 4)];
  state.totalMoves++;
  state.lastHit = null;
  pass(state);
  return true;
}

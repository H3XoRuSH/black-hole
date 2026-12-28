import { battleshipAnalyzer } from './analyzers/battleship.js';
import { blackHoleAnalyzer } from './analyzers/blackHole.js';
import { checkersAnalyzer } from './analyzers/checkers.js';
import { connectFourAnalyzer } from './analyzers/connectFour.js';
import { dotsAndBoxesAnalyzer } from './analyzers/dotsAndBoxes.js';
import type { GameRecapAnalyzer, MatchAnalysis, RecapGameId } from './types.js';

const ANALYZERS: Record<RecapGameId, GameRecapAnalyzer> = {
  'black-hole': blackHoleAnalyzer,
  'connect-four': connectFourAnalyzer,
  'dots-and-boxes': dotsAndBoxesAnalyzer,
  'battleship': battleshipAnalyzer,
  'checkers': checkersAnalyzer,
};

export const RECAP_SUPPORTED_GAMES: readonly RecapGameId[] = Object.keys(ANALYZERS) as RecapGameId[];

export function isRecapSupported(gameId: string): gameId is RecapGameId {
  return Object.prototype.hasOwnProperty.call(ANALYZERS, gameId);
}

export function analyzeMatch(gameId: string, gameState: any): MatchAnalysis | null {
  if (!isRecapSupported(gameId)) return null;
  return ANALYZERS[gameId].analyze(gameState);
}

export type { GameRecapAnalyzer, MatchAnalysis, RecapGameId } from './types.js';

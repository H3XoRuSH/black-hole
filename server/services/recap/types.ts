import type { RecapAward, RecapGameId, RecapReport, RecapStat } from '../../../src/types/shared.js';

export type { RecapGameId };

export interface MatchAnalysis {
  gameId: RecapGameId;
  gameName: string;
  primer: string;
  p1Name: string;
  p2Name: string;
  winner: string;
  winnerPlayer: 1 | 2 | 0;
  totalMoves: number;
  vibe: string;
  moveLog: string;
  stats: RecapStat[];
  tacticalNotes: string[];
  fallbackReport: RecapReport;
}

export interface GameRecapAnalyzer {
  gameId: RecapGameId;
  gameName: string;
  primer: string;
  analyze(gameState: any): MatchAnalysis;
}

export function getPlayerName(players: any[] | undefined, playerNum: 1 | 2): string {
  const entry = players?.find((p: any) => p.player === playerNum);
  return entry?.name || `Player ${playerNum}`;
}

export function resolveWinnerPlayer(gameState: any, p1Name: string, p2Name: string): 1 | 2 | 0 {
  const winnerStr = String(gameState?.winner || '').toLowerCase();
  if (!winnerStr || winnerStr.includes('tie') || winnerStr.includes('draw')) {
    return 0;
  }
  const p1Lower = p1Name.toLowerCase();
  const p2Lower = p2Name.toLowerCase();
  const matchesP1 = winnerStr.includes(p1Lower) || winnerStr.includes('player 1');
  const matchesP2 = winnerStr.includes(p2Lower) || winnerStr.includes('player 2');
  if (matchesP1 && !matchesP2) return 1;
  if (matchesP2 && !matchesP1) return 2;
  if (matchesP1) return 1;
  return 0;
}

export function buildDefaultAwards(
  winnerPlayer: 1 | 2 | 0,
  p1Name: string,
  p2Name: string,
  winnerAward: { emoji: string; title: string; reason: string },
  runnerUpAward: { emoji: string; title: string; reason: string },
  tieAwards?: [{ emoji: string; title: string; reason: string }, { emoji: string; title: string; reason: string }],
): RecapAward[] {
  if (winnerPlayer === 0) {
    const a1 = tieAwards?.[0] ?? { emoji: '🤝', title: 'Deadlock Duelist', reason: 'Matched their rival move for move to a draw.' };
    const a2 = tieAwards?.[1] ?? { emoji: '⚖️', title: 'Mirror Strategist', reason: 'Refused to yield an inch through the final turn.' };
    return [
      { player: 1, playerName: p1Name, ...a1 },
      { player: 2, playerName: p2Name, ...a2 },
    ];
  }
  const p1Won = winnerPlayer === 1;
  return [
    {
      player: 1,
      playerName: p1Name,
      ...(p1Won ? winnerAward : runnerUpAward),
    },
    {
      player: 2,
      playerName: p2Name,
      ...(p1Won ? runnerUpAward : winnerAward),
    },
  ];
}

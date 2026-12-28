import type { RecapStat } from '../../../../src/types/shared.js';
import {
  buildDefaultAwards,
  getPlayerName,
  resolveWinnerPlayer,
  type GameRecapAnalyzer,
  type MatchAnalysis,
} from '../types.js';

function detectWinningDirection(board: number[][] | undefined, lastMove?: { row: number; col: number }): string {
  if (!board || !lastMove) return 'Four in a Row';
  const { row, col } = lastMove;
  const player = board[row]?.[col];
  if (!player) return 'Four in a Row';

  const dirs: Array<{ dr: number; dc: number; label: string }> = [
    { dr: 0, dc: 1, label: 'Horizontal' },
    { dr: 1, dc: 0, label: 'Vertical' },
    { dr: 1, dc: 1, label: 'Diagonal' },
    { dr: 1, dc: -1, label: 'Diagonal' },
  ];

  for (const { dr, dc, label } of dirs) {
    let count = 1;
    for (const sign of [-1, 1]) {
      let r = row + dr * sign;
      let c = col + dc * sign;
      while (board[r]?.[c] === player) {
        count++;
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (count >= 4) return label;
  }
  return 'Four in a Row';
}

export const connectFourAnalyzer: GameRecapAnalyzer = {
  gameId: 'connect-four',
  gameName: 'Connect Four',
  primer: 'Connect Four is a 7x6 gravity grid duel. Controlling the center column (Column 4) and building simultaneous double-threat traps are the hallmarks of winning play.',

  analyze(gameState: any): MatchAnalysis {
    const p1Name = getPlayerName(gameState?.players, 1);
    const p2Name = getPlayerName(gameState?.players, 2);
    const winner = gameState?.winner || 'Tie game!';
    const winnerPlayer = resolveWinnerPlayer(gameState, p1Name, p2Name);
    const history: any[] = gameState?.moveHistory || [];
    const totalMoves = gameState?.totalMoves || history.length;

    const vibe = winnerPlayer === 0
      ? 'FULL-BOARD DEADLOCK'
      : totalMoves <= 12
        ? 'LIGHTNING KNOCKOUT'
        : totalMoves >= 28
          ? 'GRIDLOCK MARATHON'
          : 'TACTICAL SHOWDOWN';

    let p1Center = 0;
    let p2Center = 0;
    let centerEarly = 0;

    const moveLines = history.map((move, idx) => {
      const colNum = (move.col ?? 0) + 1;
      if (colNum === 4) {
        if (move.player === 1) p1Center++;
        else if (move.player === 2) p2Center++;
        if (idx < 8) centerEarly++;
      }
      const name = getPlayerName(gameState?.players, move.player);
      const rowStr = typeof move.row === 'number' ? ` (row ${move.row + 1})` : '';
      return `Move ${idx + 1}: ${name} (P${move.player}) dropped in column ${colNum}${rowStr}`;
    });
    moveLines.push(`Outcome: ${winner}`);

    const centerLeader = p1Center > p2Center ? p1Name : p2Center > p1Center ? p2Name : 'Split';
    const winDirection = winnerPlayer === 0 ? 'Board Full' : detectWinningDirection(gameState?.board, gameState?.lastMove);
    const lastMove = history[history.length - 1];
    const winningCol = typeof lastMove?.col === 'number'
      ? lastMove.col + 1
      : typeof gameState?.lastMove?.col === 'number'
        ? gameState.lastMove.col + 1
        : null;

    const tacticalNotes: string[] = [
      `Center column (Col 4) count: ${p1Name} ${p1Center}, ${p2Name} ${p2Center} (Leader: ${centerLeader}).`,
    ];
    if (history.length >= 8 && centerEarly === 0) {
      tacticalNotes.push('EARLY OPENING NOTE: Both players ignored the center column during the first 8 drops.');
    }
    if (winnerPlayer !== 0) {
      const wName = winnerPlayer === 1 ? p1Name : p2Name;
      tacticalNotes.push(`DECISIVE CLINCH (Move ${totalMoves}): ${wName} completed a ${winDirection.toLowerCase()} four-in-a-row${winningCol ? ` via column ${winningCol}` : ''}.`);
    }

    const stats: RecapStat[] = [
      { label: 'Total Discs', value: `${totalMoves} / 42` },
      { label: 'Center Col', value: `${p1Center} vs ${p2Center}` },
      { label: 'Finish', value: winDirection },
      { label: 'Center Edge', value: centerLeader },
    ];

    const winnerName = winnerPlayer === 1 ? p1Name : p2Name;
    const loserName = winnerPlayer === 1 ? p2Name : p1Name;

    const turningPoint = winnerPlayer === 0
      ? 'Every single threat was shut down in time until the final disc filled the 42nd slot.'
      : `${winnerName} sealed the deal with a sharp ${winDirection.toLowerCase()} connect-four that slipped right past ${loserName}'s block.`;

    const story = winnerPlayer === 0
      ? `${p1Name} and ${p2Name} went toe-to-toe until every single slot on the grid was packed tight. Neither player blinked across 42 drops, ending in a hard-fought stalemate.`
      : `Across ${totalMoves} rapid-fire drops, ${p1Name} and ${p2Name} battled for space and tempo across the grid. ${centerLeader !== 'Split' ? `${centerLeader} staked out the middle early, ` : 'With center control evenly contested, '}and ${winnerName} found the decisive ${winDirection.toLowerCase()} connection to close out the match.`;

    const awards = buildDefaultAwards(
      winnerPlayer,
      p1Name,
      p2Name,
      { emoji: '🧠', title: 'Four-Line Architect', reason: `Locked in the ${winDirection.toLowerCase()} clincher in ${totalMoves} turns.` },
      { emoji: '🛡️', title: 'One Block Short', reason: `Fought hard but couldn't stop the final setup.` },
      [
        { emoji: '🧱', title: 'Iron Wall', reason: 'Blocked every winning threat across all 42 drops.' },
        { emoji: '🧱', title: 'Grid Guardian', reason: 'Kept the board locked down through the last slot.' },
      ],
    );

    return {
      gameId: this.gameId,
      gameName: this.gameName,
      primer: this.primer,
      p1Name,
      p2Name,
      winner,
      winnerPlayer,
      totalMoves,
      vibe,
      moveLog: moveLines.join('\n'),
      stats,
      tacticalNotes: tacticalNotes.slice(0, 6),
      fallbackReport: {
        headline: winnerPlayer === 0 ? '42 Discs, Zero Openings' : `${winnerName} Strikes ${winDirection} Gold`,
        vibe,
        story,
        turningPoint,
        stats,
        awards,
        source: 'fallback',
      },
    };
  },
};

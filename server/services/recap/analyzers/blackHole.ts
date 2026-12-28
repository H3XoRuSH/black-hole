import type { RecapStat } from '../../../../src/types/shared.js';
import {
  buildDefaultAwards,
  getPlayerName,
  resolveWinnerPlayer,
  type GameRecapAnalyzer,
  type MatchAnalysis,
} from '../types.js';

const ALL_POSITIONS: string[] = [];
for (let r = 1; r <= 6; r++) {
  for (let c = 1; c <= r; c++) {
    ALL_POSITIONS.push(`${r}-${c}`);
  }
}

export function getTriangleNeighbors(row: number, col: number): string[] {
  const neighbors: string[] = [];
  if (col > 1) neighbors.push(`${row}-${col - 1}`);
  if (col < row) neighbors.push(`${row}-${col + 1}`);
  if (row > 1) {
    if (col <= row - 1) neighbors.push(`${row - 1}-${col}`);
    if (col > 1) neighbors.push(`${row - 1}-${col - 1}`);
  }
  if (row < 6) {
    neighbors.push(`${row + 1}-${col}`);
    if (col <= row) neighbors.push(`${row + 1}-${col + 1}`);
  }
  return neighbors.filter((pos) => ALL_POSITIONS.includes(pos));
}

export const blackHoleAnalyzer: GameRecapAnalyzer = {
  gameId: 'black-hole',
  gameName: 'Black Hole',
  primer: 'Black Hole is a numerical trap game on a 21-circle triangular pyramid. Players alternate placing tiles 1 through 10. The single unplayed circle becomes the Black Hole, swallowing all adjacent tiles. LOWEST sum of swallowed tiles wins.',

  analyze(gameState: any): MatchAnalysis {
    const p1Name = getPlayerName(gameState?.players, 1);
    const p2Name = getPlayerName(gameState?.players, 2);
    const winner = gameState?.winner || 'Tie game!';
    const winnerPlayer = resolveWinnerPlayer(gameState, p1Name, p2Name);
    const history: any[] = gameState?.moveHistory || [];
    const totalMoves = gameState?.totalMoves || history.length;

    const p1Score = gameState?.scores?.player1 ?? 0;
    const p2Score = gameState?.scores?.player2 ?? 0;
    const diff = Math.abs(p1Score - p2Score);
    const vibe = diff === 0 ? 'DEADLOCKED DRAW' : diff <= 3 ? 'NAIL-BITER FINISH' : 'GRAVITATIONAL BLOWOUT';

    const taken = Object.keys(gameState?.circles || {});
    const emptyCircle = ALL_POSITIONS.find((pos) => !taken.includes(pos));
    const neighborSet = new Set<string>();
    const p1Swallowed: number[] = [];
    const p2Swallowed: number[] = [];

    if (emptyCircle) {
      const [br, bc] = emptyCircle.split('-').map(Number);
      for (const pos of getTriangleNeighbors(br, bc)) {
        neighborSet.add(pos);
        const cell = gameState?.circles?.[pos];
        if (cell?.player === 1) p1Swallowed.push(cell.turn);
        else if (cell?.player === 2) p2Swallowed.push(cell.turn);
      }
    }

    p1Swallowed.sort((a, b) => a - b);
    p2Swallowed.sort((a, b) => a - b);
    const p1Max = p1Swallowed.length ? Math.max(...p1Swallowed) : 0;
    const p2Max = p2Swallowed.length ? Math.max(...p2Swallowed) : 0;

    const moveLines: string[] = history.map((move, idx) => {
      const tileVal = move.tileValue ?? Math.floor(idx / 2) + 1;
      const name = getPlayerName(gameState?.players, move.player);
      const posKey = `${move.row}-${move.col}`;
      const swallowedTag = neighborSet.has(posKey) ? ' [swallowed]' : '';
      return `Move ${idx + 1}: ${name} (P${move.player}) placed #${tileVal} at R${move.row}C${move.col}${swallowedTag}`;
    });
    moveLines.push(`Final Penalty Scores (lower wins): ${p1Name}: ${p1Score}, ${p2Name}: ${p2Score}`);
    moveLines.push(`Outcome: ${winner}`);

    const tacticalNotes: string[] = [];
    if (emptyCircle) {
      tacticalNotes.push(`Black Hole landed at ${emptyCircle}.`);
      tacticalNotes.push(`${p1Name} swallowed tiles: [${p1Swallowed.join(', ') || 'None'}] (${p1Score} pts).`);
      tacticalNotes.push(`${p2Name} swallowed tiles: [${p2Swallowed.join(', ') || 'None'}] (${p2Score} pts).`);

      history.forEach((move, idx) => {
        const tileVal = move.tileValue ?? Math.floor(idx / 2) + 1;
        const player = getPlayerName(gameState?.players, move.player);
        const posKey = `${move.row}-${move.col}`;
        const isNeighbor = neighborSet.has(posKey);
        const isEdge = move.row === 1 || move.row === 6 || move.col === 1 || move.col === move.row;

        if (isNeighbor && tileVal >= 8) {
          tacticalNotes.push(`CRITICAL BLUNDER (Move ${idx + 1}): ${player}'s high tile #${tileVal} got swallowed by the Black Hole.`);
        } else if (!isNeighbor && tileVal <= 2 && isEdge) {
          tacticalNotes.push(`WASTED LOW TILE (Move ${idx + 1}): ${player} parked low tile #${tileVal} on the outer perimeter away from the eventual hole.`);
        }
      });
    }

    const lastMove = history[history.length - 1];
    const clutchPlayer = lastMove ? getPlayerName(gameState?.players, lastMove.player) : p2Name;
    if (lastMove) {
      tacticalNotes.push(`Final #10 placement by ${clutchPlayer} sealed the Black Hole location.`);
    }

    const worstTileVal = Math.max(p1Max, p2Max);
    const worstTileOwner = p1Max === p2Max ? 'Both' : p1Max > p2Max ? p1Name : p2Name;

    const stats: RecapStat[] = [
      { label: 'Final Score', value: `${p1Score} - ${p2Score}` },
      { label: 'Swallowed', value: `${p1Swallowed.length} vs ${p2Swallowed.length} tiles` },
      { label: 'Worst Hit', value: worstTileVal > 0 ? `#${worstTileVal} (${worstTileOwner})` : 'None' },
      { label: 'Turns', value: `${totalMoves}` },
    ];

    const winnerName = winnerPlayer === 1 ? p1Name : winnerPlayer === 2 ? p2Name : 'Neither player';
    const loserName = winnerPlayer === 1 ? p2Name : p1Name;
    const loserScore = winnerPlayer === 1 ? p2Score : p1Score;
    const winnerScore = winnerPlayer === 1 ? p1Score : p2Score;

    const turningPoint = worstTileVal >= 7
      ? `Getting a heavy #${worstTileVal} tile dragged into the Black Hole swung the final penalty math beyond recovery.`
      : `${clutchPlayer}'s final tile drop locked the Black Hole in place and settled the ${p1Score}–${p2Score} scoreline.`;

    const story = winnerPlayer === 0
      ? `${p1Name} and ${p2Name} danced around the pyramid for ${totalMoves} tense turns, dodging every gravitational trap the other set. When the final circle collapsed into the Black Hole, both players were pulled in for an identical ${p1Score}-point penalty.`
      : `${p1Name} and ${p2Name} traded calculated placements across ${totalMoves} turns, trying to push toxic high numbers into the danger zone. ${winnerName} kept their damage down to just ${winnerScore} points while leaving ${loserName} stuck absorbing ${loserScore} points around the Black Hole.`;

    const awards = buildDefaultAwards(
      winnerPlayer,
      p1Name,
      p2Name,
      { emoji: '🏆', title: 'Gravity Architect', reason: `Kept penalty damage low at ${winnerScore} pts.` },
      { emoji: '💥', title: 'Event Horizon Victim', reason: `Absorbed ${loserScore} penalty points from the hole.` },
      [
        { emoji: '⚖️', title: 'Orbit Balancer', reason: `Matched the ${p1Score}-point penalty down to the wire.` },
        { emoji: '🌀', title: 'Zero-G Rival', reason: `Held steady at ${p2Score} points to force a draw.` },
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
        headline: winnerPlayer === 0 ? `${p1Name} & ${p2Name} Split the Void` : `${winnerName} Dodges the Black Hole`,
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

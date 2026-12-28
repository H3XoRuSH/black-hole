import type { RecapStat } from '../../../../src/types/shared.js';
import {
  buildDefaultAwards,
  getPlayerName,
  resolveWinnerPlayer,
  type GameRecapAnalyzer,
  type MatchAnalysis,
} from '../types.js';

export const dotsAndBoxesAnalyzer: GameRecapAnalyzer = {
  gameId: 'dots-and-boxes',
  gameName: 'Dots and Boxes',
  primer: 'Dots and Boxes is a spatial game of chicken on a 4x4 box grid (16 total boxes). Completing a box scores 1 point and forces an immediate extra turn, so drawing a box\'s 3rd wall hands the opponent a chain-reaction sweep.',

  analyze(gameState: any): MatchAnalysis {
    const p1Name = getPlayerName(gameState?.players, 1);
    const p2Name = getPlayerName(gameState?.players, 2);
    const winner = gameState?.winner || 'Tie game!';
    const winnerPlayer = resolveWinnerPlayer(gameState, p1Name, p2Name);
    const history: any[] = gameState?.moveHistory || [];
    const totalMoves = gameState?.totalMoves || history.length;

    const p1Boxes = gameState?.scores?.player1 ?? 0;
    const p2Boxes = gameState?.scores?.player2 ?? 0;
    const diff = Math.abs(p1Boxes - p2Boxes);
    const vibe = diff === 0 ? 'EVEN SPLIT' : diff <= 2 ? 'RAZOR-THIN THRILLER' : 'CHAIN-SWEEP DOMINATION';

    let p1MaxChain = 0;
    let p2MaxChain = 0;
    let activeChainPlayer = 0;
    let activeChainBoxes = 0;
    let activeChainStartMove = 0;
    let firstBoxMove = 0;
    let firstBoxPlayer = '';
    const chains: Array<{ player: number; boxes: number; startMove: number; openerPlayer: number | null }> = [];

    const flushChain = () => {
      if (activeChainPlayer && activeChainBoxes > 0) {
        if (activeChainPlayer === 1 && activeChainBoxes > p1MaxChain) p1MaxChain = activeChainBoxes;
        if (activeChainPlayer === 2 && activeChainBoxes > p2MaxChain) p2MaxChain = activeChainBoxes;
        const prevMove = activeChainStartMove >= 2 ? history[activeChainStartMove - 2] : null;
        const openerPlayer = prevMove && prevMove.player !== activeChainPlayer ? prevMove.player : null;
        chains.push({
          player: activeChainPlayer,
          boxes: activeChainBoxes,
          startMove: activeChainStartMove,
          openerPlayer,
        });
      }
      activeChainPlayer = 0;
      activeChainBoxes = 0;
      activeChainStartMove = 0;
    };

    const moveLines: string[] = [];
    history.forEach((move, idx) => {
      const parts = move.lineKey?.split('-');
      const name = getPlayerName(gameState?.players, move.player);
      const earned = typeof move.boxesEarned === 'number' ? move.boxesEarned : 0;

      if (parts && parts.length === 3) {
        const [type, r, c] = parts;
        const typeStr = type === 'h' ? 'horizontal' : 'vertical';
        const scoreTag = earned > 0 ? ` (+${earned} ${earned === 1 ? 'box' : 'boxes'})` : '';
        moveLines.push(`Move ${idx + 1}: ${name} (P${move.player}) drew ${typeStr} ${r},${c}${scoreTag}`);
      }

      if (earned > 0) {
        if (!firstBoxMove) {
          firstBoxMove = idx + 1;
          firstBoxPlayer = name;
        }
        if (move.player === activeChainPlayer) {
          activeChainBoxes += earned;
        } else {
          flushChain();
          activeChainPlayer = move.player;
          activeChainBoxes = earned;
          activeChainStartMove = idx + 1;
        }
      } else {
        flushChain();
      }
    });
    flushChain();

    moveLines.push(`Final Score: ${p1Name}: ${p1Boxes} boxes, ${p2Name}: ${p2Boxes} boxes`);
    moveLines.push(`Outcome: ${winner}`);

    const biggestChain = chains.reduce<typeof chains[number] | null>(
      (best, curr) => (!best || curr.boxes > best.boxes ? curr : best),
      null,
    );

    const tacticalNotes: string[] = [];
    if (firstBoxMove > 0) {
      tacticalNotes.push(`First box claimed on Move ${firstBoxMove} by ${firstBoxPlayer}.`);
    }
    tacticalNotes.push(`Longest single-turn chains: ${p1Name} (${p1MaxChain}), ${p2Name} (${p2MaxChain}).`);

    chains
      .filter((c) => c.boxes >= 3)
      .sort((a, b) => b.boxes - a.boxes)
      .slice(0, 3)
      .forEach((c) => {
        const sweeper = getPlayerName(gameState?.players, c.player as 1 | 2);
        const opener = c.openerPlayer ? getPlayerName(gameState?.players, c.openerPlayer as 1 | 2) : null;
        if (opener) {
          tacticalNotes.push(`FLOODGATE BLUNDER (Move ${c.startMove - 1}): ${opener} handed over a ${c.boxes}-box chain sweep to ${sweeper}.`);
        } else {
          tacticalNotes.push(`CHAIN SWEEP (Move ${c.startMove}): ${sweeper} strung together ${c.boxes} boxes in one relentless streak.`);
        }
      });

    const maxChainVal = Math.max(p1MaxChain, p2MaxChain);
    const maxChainOwner = p1MaxChain === p2MaxChain ? 'Tied' : p1MaxChain > p2MaxChain ? p1Name : p2Name;

    const stats: RecapStat[] = [
      { label: 'Final Score', value: `${p1Boxes} - ${p2Boxes}` },
      { label: 'Best Chain', value: maxChainVal > 0 ? `${maxChainVal} boxes` : '0' },
      { label: 'Chain Leader', value: maxChainVal > 0 ? maxChainOwner : 'None' },
      { label: 'First Box', value: firstBoxMove > 0 ? `Turn ${firstBoxMove}` : 'N/A' },
    ];

    const winnerName = winnerPlayer === 1 ? p1Name : p2Name;
    const loserName = winnerPlayer === 1 ? p2Name : p1Name;

    const turningPoint = biggestChain && biggestChain.boxes >= 3
      ? `${getPlayerName(gameState?.players, biggestChain.player as 1 | 2)} tore through a ${biggestChain.boxes}-box chain sweep after the grid cracked wide open.`
      : `Every single edge counted in a cagey territorial grind that settled at ${p1Boxes}–${p2Boxes}.`;

    const story = winnerPlayer === 0
      ? `${p1Name} and ${p2Name} fought a razor-sharp game of chicken across all 16 boxes, splitting the board right down the middle at ${p1Boxes} apiece.`
      : `After cautious maneuvering to avoid giving up the first free box, the board finally broke open. ${winnerName} capitalized on the big chains to finish ahead ${Math.max(p1Boxes, p2Boxes)}–${Math.min(p1Boxes, p2Boxes)} over ${loserName}.`;

    const awards = buildDefaultAwards(
      winnerPlayer,
      p1Name,
      p2Name,
      {
        emoji: '🏆',
        title: maxChainVal >= 4 ? 'Chain Reaction King' : 'Box Collector',
        reason: maxChainVal >= 4 ? `Ripped a ${maxChainVal}-box sweep to seize control.` : `Claimed ${Math.max(p1Boxes, p2Boxes)} of 16 boxes to win.`,
      },
      {
        emoji: '💥',
        title: biggestChain && biggestChain.boxes >= 3 ? 'Floodgate Opener' : 'Cornered Architect',
        reason: biggestChain && biggestChain.boxes >= 3 ? `Forced into opening the board's decisive chain.` : `Fell just short with ${Math.min(p1Boxes, p2Boxes)} boxes claimed.`,
      },
      [
        { emoji: '📐', title: 'Half-Board Master', reason: `Claimed ${p1Boxes} boxes to keep things dead even.` },
        { emoji: '✏️', title: 'Line Specialist', reason: `Matched with ${p2Boxes} boxes for an exact tie.` },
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
        headline: winnerPlayer === 0 ? `Deadlocked 8–8 on the Grid` : `${winnerName} Sweeps the Board`,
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

import type { RecapStat } from '../../../../src/types/shared.js';
import {
  buildDefaultAwards,
  getPlayerName,
  resolveWinnerPlayer,
  type GameRecapAnalyzer,
  type MatchAnalysis,
} from '../types.js';

export const battleshipAnalyzer: GameRecapAnalyzer = {
  gameId: 'battleship',
  gameName: 'Battleship',
  primer: 'Battleship is a 6x6 naval radar duel where each fleet has 3 ships (Cruiser 3, Destroyer 2, Patrol Boat 2 — 7 hits total). Finding a ship and systematically finishing it off before your fleet sinks wins the battle.',

  analyze(gameState: any): MatchAnalysis {
    const p1Name = getPlayerName(gameState?.players, 1);
    const p2Name = getPlayerName(gameState?.players, 2);
    const winner = gameState?.winner || 'Tie game!';
    const winnerPlayer = resolveWinnerPlayer(gameState, p1Name, p2Name);
    const history: any[] = gameState?.moveHistory || [];

    let p1Shots = 0;
    let p1Hits = 0;
    let p2Shots = 0;
    let p2Hits = 0;
    let firstHitPlayer = '';
    const sunkTimeline: string[] = [];
    const abandonments: string[] = [];

    // Track active wounded target independently per player so alternating turns never collide.
    const activeHitByPlayer: Record<number, { turn: number; row: number; col: number } | null> = { 1: null, 2: null };

    const moveLines: string[] = [];
    history.forEach((move, idx) => {
      const name = getPlayerName(gameState?.players, move.player);
      if (move.action === 'place-ships') {
        moveLines.push(`Move ${idx + 1}: ${name} (P${move.player}) deployed fleet.`);
        return;
      }
      if (move.action !== 'shoot') return;

      const hit = Boolean(move.hit);
      const sunk = move.sunkShipName ? ` (${move.sunkShipName} sunk!)` : '';
      moveLines.push(`Move ${idx + 1}: ${name} (P${move.player}) fired at R${move.row + 1}C${move.col + 1} -> ${hit ? 'Hit' : 'Miss'}${sunk}`);

      if (move.player === 1) {
        p1Shots++;
        if (hit) p1Hits++;
      } else if (move.player === 2) {
        p2Shots++;
        if (hit) p2Hits++;
      }

      if (hit && !firstHitPlayer) {
        firstHitPlayer = name;
      }
      if (move.sunkShipName) {
        sunkTimeline.push(`Move ${idx + 1}: ${name} sank opponent's ${move.sunkShipName}`);
      }

      const prevHit = activeHitByPlayer[move.player];
      if (prevHit && !hit) {
        const dist = Math.abs(move.row - prevHit.row) + Math.abs(move.col - prevHit.col);
        if (dist > 2) {
          abandonments.push(`TARGET ABANDONMENT (Move ${idx + 1}): ${name} wandered far away from their damaged target found on Move ${prevHit.turn}.`);
        }
      }

      if (move.sunkShipName) {
        activeHitByPlayer[move.player] = null;
      } else if (hit) {
        activeHitByPlayer[move.player] = { turn: idx + 1, row: move.row, col: move.col };
      }
    });

    moveLines.push(`Outcome: ${winner}`);

    const totalShots = p1Shots + p2Shots;
    const p1Acc = p1Shots > 0 ? Math.round((p1Hits / p1Shots) * 100) : 0;
    const p2Acc = p2Shots > 0 ? Math.round((p2Hits / p2Shots) * 100) : 0;
    const hitsRemainingLoser = winnerPlayer === 1 ? Math.max(0, 7 - p2Hits) : Math.max(0, 7 - p1Hits);

    const vibe = hitsRemainingLoser <= 1
      ? 'PHOTO-FINISH SALVO'
      : Math.max(p1Acc, p2Acc) >= 60
        ? 'RADAR PRECISION STRIKE'
        : 'HIGH-SEAS ATTRITION';

    const tacticalNotes: string[] = [
      `Accuracy: ${p1Name} ${p1Acc}% (${p1Hits}/${p1Shots}), ${p2Name} ${p2Acc}% (${p2Hits}/${p2Shots}).`,
    ];
    if (firstHitPlayer) tacticalNotes.push(`First Blood: ${firstHitPlayer} landed the opening hit.`);
    sunkTimeline.slice(0, 4).forEach((s) => tacticalNotes.push(s));
    abandonments.slice(0, 2).forEach((a) => tacticalNotes.push(a));

    const stats: RecapStat[] = [
      { label: `${p1Name} Acc`, value: `${p1Acc}% (${p1Hits}/${p1Shots})` },
      { label: `${p2Name} Acc`, value: `${p2Acc}% (${p2Hits}/${p2Shots})` },
      { label: 'First Blood', value: firstHitPlayer || 'N/A' },
      { label: 'Total Shots', value: `${totalShots}` },
    ];

    const winnerName = winnerPlayer === 1 ? p1Name : p2Name;
    const winnerAcc = winnerPlayer === 1 ? p1Acc : p2Acc;
    const loserAcc = winnerPlayer === 1 ? p2Acc : p1Acc;
    const lastSink = sunkTimeline[sunkTimeline.length - 1];

    const turningPoint = lastSink
      ? `${lastSink.replace(/^Move \d+:\s*/, '')}, sealing the naval victory.`
      : `${winnerName} locked onto the final enemy hull at ${winnerAcc}% accuracy to end the duel.`;

    const story = `Cannons echoed across ${totalShots} tense salvos as both admirals hunted blind through the fog. ${firstHitPlayer ? `${firstHitPlayer} drew first blood, ` : ''}but ${winnerName} finished with ${winnerAcc}% firing accuracy to send the entire rival fleet to the ocean floor.`;

    const awards = buildDefaultAwards(
      winnerPlayer,
      p1Name,
      p2Name,
      { emoji: '🎯', title: 'Sharpshooter Admiral', reason: `Landed ${winnerAcc}% accuracy to sink all 3 vessels.` },
      { emoji: '⚓', title: 'Sunken Captain', reason: `Fired at ${loserAcc}% accuracy before the flagship went down.` },
    );

    return {
      gameId: this.gameId,
      gameName: this.gameName,
      primer: this.primer,
      p1Name,
      p2Name,
      winner,
      winnerPlayer,
      totalMoves: totalShots,
      vibe,
      moveLog: moveLines.join('\n'),
      stats,
      tacticalNotes: tacticalNotes.slice(0, 6),
      fallbackReport: {
        headline: `${winnerName} Rules the High Seas`,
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

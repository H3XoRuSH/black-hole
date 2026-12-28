import type { RecapStat } from '../../../../src/types/shared.js';
import {
  buildDefaultAwards,
  getPlayerName,
  resolveWinnerPlayer,
  type GameRecapAnalyzer,
  type MatchAnalysis,
} from '../types.js';

export const checkersAnalyzer: GameRecapAnalyzer = {
  gameId: 'checkers',
  gameName: 'Checkers',
  primer: 'Checkers is an 8x8 diagonal capture duel with mandatory jumps and multi-jump chains. Reaching the opponent\'s back rank promotes a regular piece to a King that moves in all diagonal directions.',

  analyze(gameState: any): MatchAnalysis {
    const p1Name = getPlayerName(gameState?.players, 1);
    const p2Name = getPlayerName(gameState?.players, 2);
    const winner = gameState?.winner || 'Tie game!';
    const winnerPlayer = resolveWinnerPlayer(gameState, p1Name, p2Name);
    const history: any[] = gameState?.moveHistory || [];
    const totalMoves = gameState?.totalMoves || history.length;

    let capturesCount = 0;
    let p1Captures = 0;
    let p2Captures = 0;
    let bestMultiJump = 0;
    let bestMultiJumpPlayer = '';
    let currentJumpStreak = 0;
    let currentJumpPlayer = 0;
    const promotions: Array<{ moveNum: number; player: number; name: string }> = [];

    const moveLines: string[] = [];
    history.forEach((move, idx) => {
      const name = getPlayerName(gameState?.players, move.player);
      const isCapture = typeof move.isCapture === 'boolean'
        ? move.isCapture
        : Math.abs((move.toRow ?? 0) - (move.fromRow ?? 0)) === 2;
      // Prefer logged isPromotion so already-crowned Kings stepping onto row 0/7 aren't double-counted.
      const isPromotion = typeof move.isPromotion === 'boolean'
        ? move.isPromotion
        : !move.wasKing && ((move.player === 1 && move.toRow === 0) || (move.player === 2 && move.toRow === 7));

      const tags: string[] = [];
      if (isCapture) {
        capturesCount++;
        if (move.player === 1) p1Captures++;
        else if (move.player === 2) p2Captures++;
        tags.push('capture');

        if (move.player === currentJumpPlayer) {
          currentJumpStreak++;
        } else {
          currentJumpPlayer = move.player;
          currentJumpStreak = 1;
        }
        if (currentJumpStreak > bestMultiJump) {
          bestMultiJump = currentJumpStreak;
          bestMultiJumpPlayer = name;
        }
        if (!move.continuedJump) {
          currentJumpStreak = 0;
          currentJumpPlayer = 0;
        }
      } else {
        currentJumpStreak = 0;
        currentJumpPlayer = 0;
      }

      if (isPromotion) {
        promotions.push({ moveNum: idx + 1, player: move.player, name });
        tags.push('king promotion');
      }

      const tagStr = tags.length > 0 ? ` (${tags.join(', ')})` : '';
      moveLines.push(`Move ${idx + 1}: ${name} (P${move.player}) (${move.fromRow},${move.fromCol})->(${move.toRow},${move.toCol})${tagStr}`);
    });
    moveLines.push(`Outcome: ${winner}`);

    let p1Pieces = 0;
    let p1Kings = 0;
    let p2Pieces = 0;
    let p2Kings = 0;
    if (Array.isArray(gameState?.board)) {
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const v = gameState.board[r]?.[c];
          if (v === 1) {
            p1Pieces++;
          } else if (v === 3) {
            p1Pieces++;
            p1Kings++;
          } else if (v === 2) {
            p2Pieces++;
          } else if (v === 4) {
            p2Pieces++;
            p2Kings++;
          }
        }
      }
    }

    const vibe = bestMultiJump >= 2
      ? 'MULTI-JUMP CARNAGE'
      : promotions.length >= 2
        ? 'ROYAL ENDGAME DUEL'
        : 'TACTICAL BOARD BATTLE';

    const tacticalNotes: string[] = [
      `Captures: ${p1Name} took ${p1Captures}, ${p2Name} took ${p2Captures} (${capturesCount} total).`,
      `Endgame pieces remaining: ${p1Name} ${p1Pieces} (${p1Kings} Kings), ${p2Name} ${p2Pieces} (${p2Kings} Kings).`,
    ];
    if (bestMultiJump >= 2) {
      tacticalNotes.push(`COMBO JUMP: ${bestMultiJumpPlayer} pulled off a devastating ${bestMultiJump}-piece multi-jump chain.`);
    }
    promotions.slice(0, 3).forEach((pr) => {
      tacticalNotes.push(`KING CROWNED (Move ${pr.moveNum}): ${pr.name} broke through the back rank to promote a King.`);
    });

    const stats: RecapStat[] = [
      { label: 'Captures', value: `${p1Captures} vs ${p2Captures}` },
      { label: 'Best Combo', value: bestMultiJump >= 2 ? `${bestMultiJump}x Jump` : 'Single' },
      { label: 'Kings Crowned', value: `${promotions.length}` },
      { label: 'Pieces Left', value: `${p1Pieces} vs ${p2Pieces}` },
    ];

    const winnerName = winnerPlayer === 1 ? p1Name : p2Name;
    const winnerPieces = winnerPlayer === 1 ? p1Pieces : p2Pieces;
    const firstPromo = promotions[0];

    const turningPoint = bestMultiJump >= 2
      ? `${bestMultiJumpPlayer}'s ${bestMultiJump}-jump chain tore a hole straight through the middle of the board.`
      : firstPromo
        ? `${firstPromo.name} cracked the back rank for the first King promotion, shifting endgame mobility for good.`
        : `Relentless forced-capture pressure left no safe diagonals standing in the endgame.`;

    const story = `Forced jumps kept the board in constant motion across ${totalMoves} moves and ${capturesCount} total captures. ${winnerName} navigated the sacrifices cleanly and finished with ${winnerPieces} surviving ${winnerPieces === 1 ? 'piece' : 'pieces'} to claim the board.`;

    const awards = buildDefaultAwards(
      winnerPlayer,
      p1Name,
      p2Name,
      {
        emoji: '👑',
        title: promotions.some((p) => p.player === winnerPlayer) ? 'Board Sovereign' : 'Jump Tactician',
        reason: `Controlled the trades and finished with ${winnerPieces} pieces standing.`,
      },
      {
        emoji: '💥',
        title: 'Mandatory Sacrifice',
        reason: `Got baited into forced jumps that thinned out the ranks.`,
      },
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
        headline: `${winnerName} Sweeps the Diagonals`,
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

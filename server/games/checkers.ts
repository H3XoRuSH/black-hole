import type { CheckersGameState, Player, Room } from '../../src/types/shared.js';
import { getAllLegalMoves, isJump, type CheckersMove } from '../../src/utils/checkers.js';

export type { CheckersGameState } from '../../src/types/shared.js';

const ROWS = 8;
const COLS = 8;
const EMPTY = 0;
const P1 = 1;
const P2 = 2;
const K1 = 3;
const K2 = 4;

const createEmptyBoard = (): number[][] =>
  Array.from({ length: ROWS }, () => Array(COLS).fill(EMPTY));

const isDark = (r: number, c: number) => (r + c) % 2 === 1;

const opponent = (player: number) => (player === 1 ? 2 : 1);
const isOwn = (v: number, p: number) => v === p || v === p + 2;
const initBoard = (): number[][] => {
  const board = createEmptyBoard();
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < COLS; c++) {
      if (isDark(r, c)) board[r][c] = P2;
    }
  }
  for (let r = 5; r < 8; r++) {
    for (let c = 0; c < COLS; c++) {
      if (isDark(r, c)) board[r][c] = P1;
    }
  }
  return board;
};

const countPieces = (board: number[][], player: number): number => {
  let count = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (isOwn(board[r][c], player)) count++;
    }
  }
  return count;
};

export const createInitialState = (playerId: string): CheckersGameState => {
  return {
    board: initBoard(),
    currentPlayer: 1,
    winner: '',
    players: [{ id: playerId, player: 1, ready: false }],
    totalMoves: 0,
    mustCapturePos: null,
  };
};

export const resetState = (players: Player[]): CheckersGameState => {
  return {
    board: initBoard(),
    currentPlayer: 1,
    winner: '',
    players: players.map((p) => ({ ...p, ready: false })),
    totalMoves: 0,
    mustCapturePos: null,
  };
};

export const makeMove = (
  room: Room,
  socket: any,
  data: CheckersMove
): boolean => {
  const { fromRow, fromCol, toRow, toCol } = data;
  const gameState = room.gameState as CheckersGameState;
  if (gameState.winner) {
    socket.emit('invalid-move', { message: 'Game is over.' });
    return false;
  }

  const moves = getAllLegalMoves(gameState.board, gameState.currentPlayer, gameState.mustCapturePos);
  const move = moves.find((m) => m.fromRow === fromRow && m.fromCol === fromCol
    && m.toRow === toRow && m.toCol === toCol);
  if (!move) {
    const message = gameState.mustCapturePos
      ? 'Continue jumping with the same piece.'
      : moves.some(isJump) ? 'You must capture.' : 'Invalid move.';
    socket.emit('invalid-move', { message });
    return false;
  }

  const { nextBoard: board, nextPlayer, nextMustCapturePos } = simulateMove(gameState.board, gameState.currentPlayer, move);
  gameState.lastMovePromoted = board[toRow][toCol] !== gameState.board[fromRow][fromCol];
  gameState.board = board;
  gameState.lastMoveFrom = `${fromRow},${fromCol}`;
  gameState.lastMoveTo = `${toRow},${toCol}`;
  gameState.mustCapturePos = nextMustCapturePos;
  gameState.currentPlayer = nextPlayer;
  gameState.totalMoves++;
  gameState.players.forEach((p) => (p.ready = false));
  if (nextMustCapturePos) return true;

  const oppPieces = countPieces(board, gameState.currentPlayer);
  const oppPlayer = opponent(gameState.currentPlayer);
  const oppPlayerName = gameState.players.find((p) => p.player === oppPlayer)?.name || `Player ${oppPlayer}`;
  if (!getAllLegalMoves(board, nextPlayer, null).length) {
    gameState.endReason = oppPieces ? 'immobilization' : 'capture';
    gameState.winner = `${oppPlayerName} wins!`;
  } else {
    // Check if all remaining pieces on the board are kings
    let regularCount = 0;
    let p1Kings = 0;
    let p2Kings = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const val = board[r][c];
        if (val === P1 || val === P2) {
          regularCount++;
        } else if (val === K1) {
          p1Kings++;
        } else if (val === K2) {
          p2Kings++;
        }
      }
    }
    if (regularCount === 0 && (p1Kings > 0 || p2Kings > 0)) {
      gameState.endReason = 'kings';
      const p1Name = gameState.players.find((p) => p.player === 1)?.name || 'Player 1';
      const p2Name = gameState.players.find((p) => p.player === 2)?.name || 'Player 2';
      if (p1Kings > p2Kings) {
        gameState.winner = `${p1Name} wins!`;
      } else if (p2Kings > p1Kings) {
        gameState.winner = `${p2Name} wins!`;
      } else {
        gameState.winner = 'Draw!';
      }
    }
  }

  return true;
};

const evaluateBoard = (board: number[][]): number => {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const val = board[r][c];
      if (val === EMPTY) continue;

      let pieceValue = 0;
      let positionalBonus = 0;

      // Center control (rows 3, 4, columns 2-5)
      const isCenter = r >= 3 && r <= 4 && c >= 2 && c <= 5;
      // Edge safety (columns 0 or 7)
      const isEdge = c === 0 || c === 7;

      if (val === P1) {
        pieceValue = 100;
        // Advancement bonus (closer to row 0)
        positionalBonus += (7 - r) * 5;
        // Back rank protection
        if (r === 7) positionalBonus += 20;
        if (isCenter) positionalBonus += 15;
        if (isEdge) positionalBonus += 10;
        score += pieceValue + positionalBonus;
      } else if (val === K1) {
        pieceValue = 175;
        if (isCenter) positionalBonus += 15;
        if (isEdge) positionalBonus += 10;
        score += pieceValue + positionalBonus;
      } else if (val === P2) {
        pieceValue = 100;
        // Advancement bonus (closer to row 7)
        positionalBonus += r * 5;
        // Back rank protection
        if (r === 0) positionalBonus += 20;
        if (isCenter) positionalBonus += 15;
        if (isEdge) positionalBonus += 10;
        score -= (pieceValue + positionalBonus);
      } else if (val === K2) {
        pieceValue = 175;
        if (isCenter) positionalBonus += 15;
        if (isEdge) positionalBonus += 10;
        score -= (pieceValue + positionalBonus);
      }
    }
  }
  return score;
};

const simulateMove = (
  board: number[][],
  currentPlayer: number,
  move: CheckersMove
): { nextBoard: number[][]; nextPlayer: number; nextMustCapturePos: string | null } => {
  const nextBoard = board.map((row) => [...row]);
  const { fromRow, fromCol, toRow, toCol } = move;
  const piece = nextBoard[fromRow][fromCol];

  nextBoard[toRow][toCol] = piece;
  nextBoard[fromRow][fromCol] = EMPTY;

  if (isJump(move)) {
    nextBoard[(fromRow + toRow) / 2][(fromCol + toCol) / 2] = EMPTY;
  }
  const promoted = piece === currentPlayer && toRow === (currentPlayer === P1 ? 0 : 7);
  if (promoted) nextBoard[toRow][toCol] += 2;

  const landing = `${toRow},${toCol}`;
  const continues = isJump(move) && !promoted && getAllLegalMoves(nextBoard, currentPlayer, landing).length > 0;
  return {
    nextBoard,
    nextPlayer: continues ? currentPlayer : opponent(currentPlayer),
    nextMustCapturePos: continues ? landing : null,
  };
};

const minimax = (
  board: number[][],
  player: number,
  mustCapturePos: string | null,
  depth: number,
  alpha: number,
  beta: number,
  isMaximizing: boolean
): number => {
  const moves = getAllLegalMoves(board, player, mustCapturePos);
  if (!moves.length) {
    return isMaximizing ? -10000 - depth : 10000 + depth;
  }

  let regularCount = 0;
  let p1Kings = 0;
  let p2Kings = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const val = board[r][c];
      if (val === P1 || val === P2) regularCount++;
      else if (val === K1) p1Kings++;
      else if (val === K2) p2Kings++;
    }
  }
  if (regularCount === 0 && (p1Kings > 0 || p2Kings > 0)) {
    if (p1Kings > p2Kings) return 9000;
    if (p2Kings > p1Kings) return -9000;
    return 0;
  }

  if (depth === 0) {
    return evaluateBoard(board);
  }

  if (isMaximizing) {
    let maxEval = -Infinity;
    for (const move of moves) {
      const { nextBoard, nextPlayer, nextMustCapturePos } = simulateMove(board, player, move);
      const nextIsMaximizing = nextPlayer === 1;
      const evaluation = minimax(
        nextBoard,
        nextPlayer,
        nextMustCapturePos,
        depth - 1,
        alpha,
        beta,
        nextIsMaximizing
      );
      maxEval = Math.max(maxEval, evaluation);
      alpha = Math.max(alpha, evaluation);
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      const { nextBoard, nextPlayer, nextMustCapturePos } = simulateMove(board, player, move);
      const nextIsMaximizing = nextPlayer === 1;
      const evaluation = minimax(
        nextBoard,
        nextPlayer,
        nextMustCapturePos,
        depth - 1,
        alpha,
        beta,
        nextIsMaximizing
      );
      minEval = Math.min(minEval, evaluation);
      beta = Math.min(beta, evaluation);
      if (beta <= alpha) break;
    }
    return minEval;
  }
};

/**
 * CheckersComputer - AI Move Generator for Checkers.
 * Supports three difficulty levels:
 * - Easy: 70% mistake rate. Uses a basic 1-ply minimax look-ahead.
 * - Medium: 40% mistake rate. Uses a 3-ply alpha-beta minimax search.
 * - Hard: 0% mistake rate. Uses a 5-ply alpha-beta minimax search with dynamic depth
 *         scaling up to 7-ply in the late-game/endgame to optimize calculation speed.
 *
 * Board Evaluation logic:
 * - Piece values are scored based on standard checkers rules: normal piece is 100, king is 175.
 * - Positional factors are applied dynamically:
 *   - Center control: bonus for occupying center board (rows 3-4, columns 2-5) for higher mobility.
 *   - Edge safety: bonus for occupying safe edge squares (columns 0 or 7).
 *   - Back rank protection: bonus for keeping pieces on back rows to block promotions.
 *   - Promotion proximity: small advancement bonus for regular pieces based on distance from home row.
 */
export class CheckersComputer {
  static async getAIMove(gameState: CheckersGameState): Promise<CheckersMove> {
    const aiPlayer = gameState.players.find((p) => p.isAI);
    const difficulty = aiPlayer?.difficulty || 'hard';
    const aiPlayerNumber = aiPlayer?.player || 2;

    const moves = getAllLegalMoves(gameState.board, aiPlayerNumber, gameState.mustCapturePos);
    if (moves.length === 0) {
      return { fromRow: 0, fromCol: 0, toRow: 0, toCol: 0 };
    }

    let mistakeRate = 0;
    if (difficulty === 'easy') mistakeRate = 0.7;
    else if (difficulty === 'medium') mistakeRate = 0.4;

    if (Math.random() < mistakeRate) {
      return moves[Math.floor(Math.random() * moves.length)];
    }

    let depth = 5;
    if (difficulty === 'easy') {
      depth = 1;
    } else if (difficulty === 'medium') {
      depth = 3;
    } else {
      let totalPieces = 0;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          if (gameState.board[r][c] !== EMPTY) totalPieces++;
        }
      }
      if (totalPieces <= 6) {
        depth = 7;
      } else if (totalPieces <= 12) {
        depth = 6;
      } else {
        depth = 5;
      }
    }

    let bestMove = moves[0];
    const isMaximizing = aiPlayerNumber === 1;

    if (isMaximizing) {
      let maxEval = -Infinity;
      for (const move of moves) {
        const { nextBoard, nextPlayer, nextMustCapturePos } = simulateMove(gameState.board, aiPlayerNumber, move);
        const nextIsMaximizing = nextPlayer === 1;
        const evaluation = minimax(
          nextBoard,
          nextPlayer,
          nextMustCapturePos,
          depth - 1,
          -Infinity,
          Infinity,
          nextIsMaximizing
        );
        if (evaluation > maxEval) {
          maxEval = evaluation;
          bestMove = move;
        }
      }
    } else {
      let minEval = Infinity;
      for (const move of moves) {
        const { nextBoard, nextPlayer, nextMustCapturePos } = simulateMove(gameState.board, aiPlayerNumber, move);
        const nextIsMaximizing = nextPlayer === 1;
        const evaluation = minimax(
          nextBoard,
          nextPlayer,
          nextMustCapturePos,
          depth - 1,
          -Infinity,
          Infinity,
          nextIsMaximizing
        );
        if (evaluation < minEval) {
          minEval = evaluation;
          bestMove = move;
        }
      }
    }

    return bestMove;
  }
}

export const getAIMove = (gameState: CheckersGameState) => CheckersComputer.getAIMove(gameState);

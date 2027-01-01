export interface CheckersMove {
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
}

export const isJump = (move: CheckersMove) => Math.abs(move.toRow - move.fromRow) === 2;

// All coordinates stay in server orientation, including the continuation lock.
export function getAllLegalMoves(board: number[][], player: number, mustCapturePos: string | null): CheckersMove[] {
  const jumps: CheckersMove[] = [];
  const steps: CheckersMove[] = [];
  const opponent = 3 - player;
  const forward = player === 1 ? -1 : 1;
  for (let fromRow = 0; fromRow < 8; fromRow++) {
    for (let fromCol = 0; fromCol < 8; fromCol++) {
      const piece = board[fromRow][fromCol];
      if (piece !== player && piece !== player + 2) continue;
      if (mustCapturePos && mustCapturePos !== fromRow + ',' + fromCol) continue;
      for (const dr of piece > 2 ? [-1, 1] : [forward]) {
        for (const dc of [-1, 1]) {
          const row = fromRow + dr;
          const col = fromCol + dc;
          const adjacent = board[row]?.[col];
          if (adjacent === 0 && !mustCapturePos) {
            steps.push({ fromRow, fromCol, toRow: row, toCol: col });
          } else if ((adjacent === opponent || adjacent === opponent + 2) && board[row + dr]?.[col + dc] === 0) {
            jumps.push({ fromRow, fromCol, toRow: row + dr, toCol: col + dc });
          }
        }
      }
    }
  }
  return jumps.length ? jumps : steps;
}

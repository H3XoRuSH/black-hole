export const ALL_POSITIONS: readonly string[] = (() => {
  const positions: string[] = [];
  for (let row = 1; row <= 6; row++) {
    for (let col = 1; col <= row; col++) {
      positions.push(`${row}-${col}`);
    }
  }
  return positions;
})();

const NEIGHBORS_MAP: Record<string, string[]> = (() => {
  const map: Record<string, string[]> = {};
  const calculateNeighbors = (row: number, col: number): string[] => {
    const neighbors: string[] = [];
    if (col > 1) neighbors.push(`${row}-${col - 1}`);
    if (col < row) neighbors.push(`${row}-${col + 1}`);
    if (row > 1) {
      if (col <= row - 1) neighbors.push(`${row - 1}-${col}`);
      if (col > 1) neighbors.push(`${row - 1}-${col - 1}`);
    }
    if (row < 6) {
      neighbors.push(`${row + 1}-${col}`);
      neighbors.push(`${row + 1}-${col + 1}`);
    }
    return neighbors;
  };
  for (const pos of ALL_POSITIONS) {
    const [row, col] = pos.split('-').map(Number);
    map[pos] = calculateNeighbors(row, col);
  }
  return map;
})();

export function getTriangleNeighbors(position: string): readonly string[] {
  return NEIGHBORS_MAP[position] ?? [];
}

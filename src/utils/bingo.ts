const indices = [0, 1, 2, 3, 4];
const lines = [
  ...indices.map((row) => indices.map((col) => `${row},${col}`)),
  ...indices.map((col) => indices.map((row) => `${row},${col}`)),
  indices.map((i) => `${i},${i}`),
  indices.map((i) => `${i},${4 - i}`),
];

export function bingoLine(marks: string[]): string[] | undefined {
  return lines.find((line) => line.every((key) => key === '2,2' || marks.includes(key)));
}

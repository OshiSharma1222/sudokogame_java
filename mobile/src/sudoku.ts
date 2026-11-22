// Puzzle logic ported from SudokuGame.java (github.com/OshiSharma1222/sudokogame_java).
// Pure functions with no React Native imports, so it can be tested with plain Node.

export const SIZE = 9;
export const BOX = 3;

/** A board is 81 numbers in row-major order; 0 means empty. */
export type Board = number[];

export type Difficulty = 'easy' | 'medium' | 'hard';

/** How many cells we try to remove. Removal stops early if uniqueness would break. */
export const CELLS_TO_REMOVE: Record<Difficulty, number> = {
  easy: 36,
  medium: 46,
  hard: 54,
};

export const idx = (row: number, col: number) => row * SIZE + col;
export const rowOf = (i: number) => Math.floor(i / SIZE);
export const colOf = (i: number) => i % SIZE;
export const boxOf = (i: number) =>
  Math.floor(rowOf(i) / BOX) * BOX + Math.floor(colOf(i) / BOX);

function shuffle<T>(items: T[], rand: () => number): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/** True if placing num at cell i breaks no row, column or box rule. */
export function isValid(board: Board, i: number, num: number): boolean {
  const r = rowOf(i);
  const c = colOf(i);
  for (let k = 0; k < SIZE; k++) {
    if (board[idx(r, k)] === num) return false;
    if (board[idx(k, c)] === num) return false;
  }
  const br = r - (r % BOX);
  const bc = c - (c % BOX);
  for (let dr = 0; dr < BOX; dr++) {
    for (let dc = 0; dc < BOX; dc++) {
      if (board[idx(br + dr, bc + dc)] === num) return false;
    }
  }
  return true;
}

/** Backtracking solver. Fills board in place and returns true on success. */
export function solve(board: Board, rand: () => number = Math.random): boolean {
  const i = board.indexOf(0);
  if (i === -1) return true;
  for (const num of shuffle(DIGITS, rand)) {
    if (isValid(board, i, num)) {
      board[i] = num;
      if (solve(board, rand)) return true;
      board[i] = 0;
    }
  }
  return false;
}

/** Counts solutions, stopping at 2 (2 means "more than one"). */
export function countSolutions(board: Board, limit = 2): number {
  const i = board.indexOf(0);
  if (i === -1) return 1;
  let count = 0;
  for (let num = 1; num <= SIZE; num++) {
    if (isValid(board, i, num)) {
      board[i] = num;
      count += countSolutions(board, limit - count);
      board[i] = 0;
      if (count >= limit) return count;
    }
  }
  return count;
}

export interface Puzzle {
  puzzle: Board;
  solution: Board;
}

/** Same approach as the Java version: seed diagonal boxes, solve, then dig holes keeping one solution. */
export function generatePuzzle(
  difficulty: Difficulty,
  rand: () => number = Math.random,
): Puzzle {
  const board: Board = new Array(SIZE * SIZE).fill(0);

  // The three diagonal boxes never share a row or column, so they can be filled freely.
  for (let b = 0; b < SIZE; b += BOX) {
    const nums = shuffle(DIGITS, rand);
    let k = 0;
    for (let dr = 0; dr < BOX; dr++) {
      for (let dc = 0; dc < BOX; dc++) board[idx(b + dr, b + dc)] = nums[k++];
    }
  }
  solve(board, rand);
  const solution = board.slice();

  let removed = 0;
  const target = CELLS_TO_REMOVE[difficulty];
  for (const i of shuffle([...Array(SIZE * SIZE).keys()], rand)) {
    if (removed >= target) break;
    const backup = board[i];
    board[i] = 0;
    if (countSolutions(board.slice()) !== 1) {
      board[i] = backup;
    } else {
      removed++;
    }
  }

  return { puzzle: board, solution };
}

/** Indices of cells that share a row, column or box with cell i (excluding i). */
export function peersOf(i: number): number[] {
  const out: number[] = [];
  for (let j = 0; j < SIZE * SIZE; j++) {
    if (j === i) continue;
    if (rowOf(j) === rowOf(i) || colOf(j) === colOf(i) || boxOf(j) === boxOf(i)) {
      out.push(j);
    }
  }
  return out;
}

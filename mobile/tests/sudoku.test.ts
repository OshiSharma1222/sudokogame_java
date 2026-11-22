import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CELLS_TO_REMOVE, Difficulty, countSolutions, generatePuzzle, isValid } from '../src/sudoku';
import { digitCounts, newGame, reducer } from '../src/game';

function isCompleteSolution(b: number[]) {
  for (let i = 0; i < 81; i++) {
    const v = b[i];
    if (v < 1 || v > 9) return false;
    const copy = b.slice();
    copy[i] = 0;
    if (!isValid(copy, i, v)) return false;
  }
  return true;
}

for (const d of ['easy', 'medium', 'hard'] as Difficulty[]) {
  test(`${d} puzzle has a valid solution, matches it, and is unique`, () => {
    for (let run = 0; run < 5; run++) {
      const t = Date.now();
      const { puzzle, solution } = generatePuzzle(d);
      const ms = Date.now() - t;
      assert.ok(isCompleteSolution(solution), 'solution is a valid grid');
      puzzle.forEach((v, i) => assert.ok(v === 0 || v === solution[i], 'givens match solution'));
      assert.equal(countSolutions(puzzle.slice()), 1, 'exactly one solution');
      const holes = puzzle.filter((v) => v === 0).length;
      assert.ok(holes <= CELLS_TO_REMOVE[d] && holes >= CELLS_TO_REMOVE[d] - 10, `holes=${holes}`);
      assert.ok(ms < 3000, `generation took ${ms}ms`);
    }
  });
}

test('reducer: wrong digit counts a mistake, correct digit clears peer notes, solving finishes', () => {
  const { puzzle, solution } = generatePuzzle('easy');
  let s = newGame(puzzle, solution, 'easy');
  const empty = puzzle.indexOf(0);
  const right = solution[empty];
  const wrong = right === 9 ? 1 : right + 1;

  // Given cells cannot be edited.
  const givenIdx = puzzle.findIndex((v) => v !== 0);
  s = reducer(reducer(s, { type: 'select', index: givenIdx }), { type: 'input', digit: 5 });
  assert.equal(s.values[givenIdx], puzzle[givenIdx]);

  s = reducer(s, { type: 'select', index: empty });
  s = reducer(s, { type: 'input', digit: wrong });
  assert.equal(s.mistakes, 1);
  s = reducer(s, { type: 'undo' });
  assert.equal(s.values[empty], 0);

  // Put a note for `right` in a peer in the same row, then place the right digit.
  const row = Math.floor(empty / 9);
  const peer = [...Array(9).keys()].map((c) => row * 9 + c).find((k) => k !== empty && puzzle[k] === 0);
  if (peer !== undefined) {
    s = reducer(s, { type: 'select', index: peer });
    s = reducer(s, { type: 'toggleNotes' });
    s = reducer(s, { type: 'input', digit: right });
    assert.ok(s.notes[peer] & (1 << right));
    s = reducer(s, { type: 'toggleNotes' });
  }
  s = reducer(reducer(s, { type: 'select', index: empty }), { type: 'input', digit: right });
  assert.equal(s.values[empty], right);
  if (peer !== undefined) assert.equal(s.notes[peer] & (1 << right), 0);

  // Hints fill the rest and finish the game.
  for (let k = 0; k < 81 && s.status === 'playing'; k++) s = reducer(s, { type: 'hint' });
  assert.equal(s.status, 'solved');
  assert.deepEqual(s.values, solution);
  assert.deepEqual(digitCounts(s).slice(1), new Array(9).fill(9));

  // No input after the game ends.
  const before = s;
  assert.equal(reducer(s, { type: 'erase' }), before);
});

test('reset restores the original puzzle', () => {
  const { puzzle, solution } = generatePuzzle('medium');
  let s = newGame(puzzle, solution, 'medium');
  s = reducer(s, { type: 'hint' });
  s = reducer(s, { type: 'reset' });
  assert.deepEqual(s.values, puzzle);
  assert.equal(s.mistakes, 0);
});

import { Board, Difficulty, SIZE, peersOf } from './sudoku';

export type Status = 'playing' | 'solved' | 'revealed';

interface Snapshot {
  values: Board;
  notes: number[];
}

export interface GameState {
  difficulty: Difficulty;
  puzzle: Board;
  solution: Board;
  values: Board;
  /** Pencil marks per cell as a bitmask: bit n set means note n is shown. */
  notes: number[];
  selected: number | null;
  notesMode: boolean;
  mistakes: number;
  hints: number;
  elapsed: number;
  status: Status;
  message: string;
  history: Snapshot[];
}

export type Action =
  | { type: 'new'; puzzle: Board; solution: Board; difficulty: Difficulty }
  | { type: 'load'; state: GameState }
  | { type: 'select'; index: number }
  | { type: 'input'; digit: number }
  | { type: 'erase' }
  | { type: 'toggleNotes' }
  | { type: 'hint' }
  | { type: 'undo' }
  | { type: 'reset' }
  | { type: 'reveal' }
  | { type: 'check' }
  | { type: 'tick' };

const HISTORY_LIMIT = 100;

export function newGame(puzzle: Board, solution: Board, difficulty: Difficulty): GameState {
  return {
    difficulty,
    puzzle,
    solution,
    values: puzzle.slice(),
    notes: new Array(SIZE * SIZE).fill(0),
    selected: null,
    notesMode: false,
    mistakes: 0,
    hints: 0,
    elapsed: 0,
    status: 'playing',
    message: 'New puzzle. Good luck!',
    history: [],
  };
}

const isGiven = (s: GameState, i: number) => s.puzzle[i] !== 0;

function snapshot(s: GameState): Snapshot[] {
  const h = [...s.history, { values: s.values, notes: s.notes }];
  return h.length > HISTORY_LIMIT ? h.slice(h.length - HISTORY_LIMIT) : h;
}

function placeDigit(s: GameState, i: number, digit: number): GameState {
  const values = s.values.slice();
  const notes = s.notes.slice();
  values[i] = digit;
  notes[i] = 0;
  const correct = digit === s.solution[i];
  if (correct) {
    // A correct digit clears that pencil mark from every peer.
    for (const p of peersOf(i)) notes[p] &= ~(1 << digit);
  }
  const solved = values.every((v, k) => v === s.solution[k]);
  return {
    ...s,
    values,
    notes,
    history: snapshot(s),
    mistakes: correct ? s.mistakes : s.mistakes + 1,
    status: solved ? 'solved' : s.status,
    message: solved
      ? 'Puzzle solved!'
      : correct
        ? ''
        : `${digit} does not go there.`,
  };
}

export function reducer(s: GameState, a: Action): GameState {
  switch (a.type) {
    case 'new':
      return newGame(a.puzzle, a.solution, a.difficulty);

    case 'load':
      return a.state;

    case 'select':
      return { ...s, selected: a.index };

    case 'tick':
      return s.status === 'playing' ? { ...s, elapsed: s.elapsed + 1 } : s;

    case 'toggleNotes':
      return { ...s, notesMode: !s.notesMode };

    case 'input': {
      const i = s.selected;
      if (i === null || s.status !== 'playing' || isGiven(s, i)) return s;
      if (s.values[i] === s.solution[i]) return s; // already correct, nothing to change
      if (s.notesMode) {
        if (s.values[i] !== 0) return s;
        const notes = s.notes.slice();
        notes[i] ^= 1 << a.digit;
        return { ...s, notes, history: snapshot(s), message: '' };
      }
      if (s.values[i] === a.digit) return s;
      return placeDigit(s, i, a.digit);
    }

    case 'erase': {
      const i = s.selected;
      if (i === null || s.status !== 'playing' || isGiven(s, i)) return s;
      if (s.values[i] === 0 && s.notes[i] === 0) return s;
      if (s.values[i] === s.solution[i]) return s;
      const values = s.values.slice();
      const notes = s.notes.slice();
      values[i] = 0;
      notes[i] = 0;
      return { ...s, values, notes, history: snapshot(s), message: '' };
    }

    case 'hint': {
      if (s.status !== 'playing') return s;
      const wrongOrEmpty = (k: number) => s.values[k] !== s.solution[k];
      let target = s.selected !== null && wrongOrEmpty(s.selected) ? s.selected : -1;
      if (target === -1) {
        const open = s.values.map((_, k) => k).filter(wrongOrEmpty);
        if (open.length === 0) return s;
        target = open[Math.floor(Math.random() * open.length)];
      }
      const next = placeDigit(s, target, s.solution[target]);
      return {
        ...next,
        selected: target,
        hints: s.hints + 1,
        message: next.status === 'solved' ? next.message : 'Hint used.',
      };
    }

    case 'undo': {
      if (s.status !== 'playing' || s.history.length === 0) return s;
      const prev = s.history[s.history.length - 1];
      return {
        ...s,
        values: prev.values,
        notes: prev.notes,
        history: s.history.slice(0, -1),
        message: '',
      };
    }

    case 'reset':
      return {
        ...newGame(s.puzzle, s.solution, s.difficulty),
        message: 'Board reset. Try again!',
      };

    case 'reveal':
      return {
        ...s,
        values: s.solution.slice(),
        notes: new Array(SIZE * SIZE).fill(0),
        status: 'revealed',
        message: 'Solution shown.',
      };

    case 'check': {
      let errors = 0;
      let empty = 0;
      s.values.forEach((v, k) => {
        if (v === 0) empty++;
        else if (v !== s.solution[k]) errors++;
      });
      const message =
        errors > 0
          ? `${errors} incorrect cell${errors > 1 ? 's' : ''}. Keep trying!`
          : empty > 0
            ? `Looking good! ${empty} cells left.`
            : 'Puzzle solved!';
      return { ...s, message };
    }
  }
}

/** How many times each digit is correctly placed (index 1..9). */
export function digitCounts(s: GameState): number[] {
  const counts = new Array(SIZE + 1).fill(0);
  s.values.forEach((v, k) => {
    if (v !== 0 && v === s.solution[k]) counts[v]++;
  });
  return counts;
}

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const sec = seconds % 60;
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

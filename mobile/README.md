# Sudoku

A small, offline Sudoku app for Android and iOS, built with Expo and React Native.
The puzzle generator and solver are ported from the Java Swing version,
[SudokuGame.java](../SudokuGame.java), in the root of this repo.

## Features

- Easy, medium and hard puzzles, every one checked to have exactly one solution
- Tap a cell, tap a number. Wrong digits turn red and count as a mistake
- Notes (pencil marks), undo, erase and hints
- Highlights the row, column, box and matching digits of the selected cell
- Remaining count under each number key; a key fades out once all 9 are placed
- Timer that pauses when the app is in the background
- Game is saved automatically and restored when you reopen the app
- Light and dark mode follow the phone setting
- No login, no network, no backend

## Run it

```bash
npm install
npm start        # scan the QR code with Expo Go on your phone
npm run web      # or play in the browser
```

## Check it

```bash
npm test         # puzzle generator, solver and game logic
npm run typecheck
npx expo lint
```

## Build an APK

```bash
npx eas-cli@latest build -p android --profile preview
```

## Code layout

| File | What it does |
| --- | --- |
| `src/sudoku.ts` | Generator, solver and uniqueness check (ported from Java) |
| `src/game.ts` | Game state reducer: input, notes, undo, hints, check, reset |
| `src/Board.tsx` | The 9x9 grid |
| `src/theme.ts` | Light and dark colors |
| `App.tsx` | Screen layout, number pad, dialogs, timer and saving |
| `tests/` | Logic tests run with Node's built-in test runner |

# Sudoku Game (Java Swing)

A desktop Sudoku game built with Java Swing.

> **Mobile version:** an Android and iOS port built with Expo and React Native lives in
> [`mobile/`](mobile/). It reuses the same generator and solver, and adds notes, undo,
> hints, a timer and autosave. See [mobile/README.md](mobile/README.md) to run it.

## Overview

This project provides a complete playable Sudoku experience in a single Java source file:
- Generates a new Sudoku puzzle at startup
- Ensures generated puzzles have a unique solution
- Validates user input in real time
- Includes controls to check progress, reset, solve, or start a new puzzle

Main source file:
- `SudokuGame.java`

## Features

- 9x9 Sudoku board with 3x3 subgrid layout
- Menu actions:
  - `File -> New Puzzle`
  - `File -> Quit`
  - `Help -> Rules`
- Buttons:
  - `New Puzzle`
  - `Solve`
  - `Check`
  - `Reset`
  - `Quit`
- Input restriction to one digit (`1-9`) per editable cell
- Color-coded feedback:
  - Gray cells: given clues
  - Green text: correct value
  - Red text/background: incorrect value
- Status bar for live progress and completion message

## How It Works

1. Puzzle generation:
- Fills diagonal 3x3 boxes randomly
- Uses backtracking to complete a valid solution grid
- Removes cells while checking that puzzle still has exactly one solution

2. Gameplay validation:
- Every edit compares user input with the solution grid
- Status updates show filled cells and correct cells

3. Solver:
- Standard recursive backtracking solver

## Requirements

- Java Development Kit (JDK) 8 or higher
- Windows, Linux, or macOS with Java installed

## Compile and Run

From the project folder:

```bash
javac SudokuGame.java
java SudokuGame
```

## Project Files

- `SudokuGame.java`: application source code
- `SudokuGame.class` and inner class `.class` files: compiled output
- `.gitignore`: git ignore rules

## Notes

- The app uses system look and feel when available.
- Puzzle debug output is printed to the console when a new game starts.

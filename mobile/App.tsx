import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

import Board from './src/Board';
import { Difficulty, generatePuzzle } from './src/sudoku';
import { GameState, digitCounts, formatTime, newGame, reducer } from './src/game';
import { Theme, useTheme } from './src/theme';

const STORAGE_KEY = 'sudoku:game:v1';
const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

type Sheet = null | 'new' | 'reveal' | 'rules';

export default function App() {
  return (
    <SafeAreaProvider>
      <Game />
    </SafeAreaProvider>
  );
}

function Game() {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const [game, dispatch] = useReducer(reducer, null, () => {
    const p = generatePuzzle('medium');
    return newGame(p.puzzle, p.solution, 'medium');
  });
  const [ready, setReady] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [active, setActive] = useState(AppState.currentState === 'active');
  const gameRef = useRef(game);
  gameRef.current = game;

  // Restore the saved game once on launch.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw) as GameState;
        if (saved?.puzzle?.length === 81) dispatch({ type: 'load', state: { ...saved, history: [] } });
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const save = useCallback(() => {
    const { history, ...rest } = gameRef.current;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(rest)).catch(() => {});
  }, []);

  // Save after every move (not every timer tick), and when the app goes to the background.
  useEffect(() => {
    if (ready) save();
  }, [ready, save, game.values, game.notes, game.status, game.mistakes, game.puzzle]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      setActive(s === 'active');
      if (s !== 'active') save();
    });
    return () => sub.remove();
  }, [save]);

  // The timer only runs while the app is in front and no sheet is open.
  const timerRunning = ready && active && sheet === null && game.status === 'playing' && !generating;
  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => dispatch({ type: 'tick' }), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const startNew = (difficulty: Difficulty) => {
    setSheet(null);
    setGenerating(true);
    // Let the spinner paint before the (synchronous) generator runs.
    setTimeout(() => {
      const p = generatePuzzle(difficulty);
      dispatch({ type: 'new', ...p, difficulty });
      setGenerating(false);
    }, 30);
  };

  // Keyboard input for web and for phones with a hardware keyboard on web builds.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      const g = gameRef.current;
      if (/^[1-9]$/.test(e.key)) dispatch({ type: 'input', digit: Number(e.key) });
      else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') dispatch({ type: 'erase' });
      else if (e.key === 'n' || e.key === 'N') dispatch({ type: 'toggleNotes' });
      else if (e.key.startsWith('Arrow') && g.selected !== null) {
        const r = Math.floor(g.selected / 9);
        const c = g.selected % 9;
        const [nr, nc] =
          e.key === 'ArrowUp' ? [(r + 8) % 9, c]
          : e.key === 'ArrowDown' ? [(r + 1) % 9, c]
          : e.key === 'ArrowLeft' ? [r, (c + 8) % 9]
          : [r, (c + 1) % 9];
        dispatch({ type: 'select', index: nr * 9 + nc });
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const onSelect = useCallback((index: number) => dispatch({ type: 'select', index }), []);

  // Board fills the width on phones, capped so it stays sensible on tablets and web.
  const boardSize = Math.floor(Math.min(width - 32, height * 0.55, 520) / 9) * 9;
  const counts = digitCounts(game);
  const finished = game.status !== 'playing';
  const s = makeStyles(theme);

  return (
    <SafeAreaView style={s.screen} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="auto" />
      <View style={[s.column, { width: boardSize + 4 }]}>
        <View style={s.header}>
          <Text style={s.title}>Sudoku</Text>
          <View style={s.headerButtons}>
            <IconButton label="?" onPress={() => setSheet('rules')} theme={theme} a11y="Rules" />
            <Pressable style={s.newButton} onPress={() => setSheet('new')} accessibilityRole="button">
              <Text style={s.newButtonText}>New game</Text>
            </Pressable>
          </View>
        </View>

        <View style={s.stats}>
          <Text style={s.stat}>{cap(game.difficulty)}</Text>
          <Text style={s.stat}>Mistakes: {game.mistakes}</Text>
          <Text style={s.stat}>{formatTime(game.elapsed)}</Text>
        </View>

        <View>
          <Board game={game} size={boardSize} theme={theme} onSelect={onSelect} />
          {generating && (
            <View style={[s.overlay, { backgroundColor: theme.bg + 'CC' }]}>
              <ActivityIndicator color={theme.accent} size="large" />
              <Text style={[s.stat, { marginTop: 8 }]}>Generating puzzle…</Text>
            </View>
          )}
        </View>

        <Text style={[s.message, game.status === 'solved' && { color: '#1B9E4B', fontWeight: '700' }]}>
          {game.status === 'solved'
            ? `Solved in ${formatTime(game.elapsed)} with ${game.mistakes} mistake${game.mistakes === 1 ? '' : 's'}!`
            : game.message || (game.notesMode ? 'Notes mode is on.' : ' ')}
        </Text>

        {finished ? (
          <View style={s.finishedRow}>
            {DIFFICULTIES.map((d) => (
              <Pressable key={d} style={s.bigButton} onPress={() => startNew(d)}>
                <Text style={s.bigButtonText}>New {d}</Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <>
            <View style={s.tools}>
              <Tool label="Undo" glyph="↶" onPress={() => dispatch({ type: 'undo' })} theme={theme} />
              <Tool label="Erase" glyph="⌫" onPress={() => dispatch({ type: 'erase' })} theme={theme} />
              <Tool
                label={game.notesMode ? 'Notes on' : 'Notes'}
                glyph="✎"
                active={game.notesMode}
                onPress={() => dispatch({ type: 'toggleNotes' })}
                theme={theme}
              />
              <Tool label="Hint" glyph="💡" onPress={() => dispatch({ type: 'hint' })} theme={theme} />
            </View>

            <View style={s.pad}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
                const done = counts[n] >= 9;
                return (
                  <Pressable
                    key={n}
                    disabled={done}
                    onPress={() => dispatch({ type: 'input', digit: n })}
                    accessibilityLabel={`Enter ${n}`}
                    style={({ pressed }) => [
                      s.padKey,
                      { width: (boardSize + 4 - 8 * 4) / 9, opacity: done ? 0.25 : pressed ? 0.6 : 1 },
                    ]}
                  >
                    <Text style={[s.padDigit, game.notesMode && { color: theme.muted }]}>{n}</Text>
                    <Text style={s.padCount}>{done ? '' : 9 - counts[n]}</Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={s.secondary}>
              <TextButton label="Check" onPress={() => dispatch({ type: 'check' })} theme={theme} />
              <TextButton label="Reset" onPress={() => dispatch({ type: 'reset' })} theme={theme} />
              <TextButton label="Solve" onPress={() => setSheet('reveal')} theme={theme} />
            </View>
          </>
        )}
      </View>

      <BottomSheet visible={sheet === 'new'} onClose={() => setSheet(null)} theme={theme}>
        <Text style={s.sheetTitle}>New game</Text>
        <Text style={s.sheetBody}>Your current game will be replaced.</Text>
        {DIFFICULTIES.map((d) => (
          <Pressable key={d} style={s.sheetButton} onPress={() => startNew(d)}>
            <Text style={s.bigButtonText}>{cap(d)}</Text>
          </Pressable>
        ))}
      </BottomSheet>

      <BottomSheet visible={sheet === 'reveal'} onClose={() => setSheet(null)} theme={theme}>
        <Text style={s.sheetTitle}>Show the solution?</Text>
        <Text style={s.sheetBody}>This ends the current game.</Text>
        <Pressable
          style={s.sheetButton}
          onPress={() => {
            dispatch({ type: 'reveal' });
            setSheet(null);
          }}
        >
          <Text style={s.bigButtonText}>Show solution</Text>
        </Pressable>
      </BottomSheet>

      <BottomSheet visible={sheet === 'rules'} onClose={() => setSheet(null)} theme={theme}>
        <Text style={s.sheetTitle}>How to play</Text>
        <Text style={s.sheetBody}>
          Fill every row, column and 3×3 box with the digits 1 to 9. No digit may repeat in a row,
          column or box.{'\n\n'}
          Tap a cell, then tap a number. Gray cells are givens and cannot be changed. Wrong digits
          turn red and count as a mistake.{'\n\n'}
          Turn on Notes to pencil in candidates. Small numbers under each key show how many of that
          digit are still left to place.
        </Text>
      </BottomSheet>
    </SafeAreaView>
  );
}

function Tool(props: { label: string; glyph: string; onPress: () => void; theme: Theme; active?: boolean }) {
  const { theme, active } = props;
  return (
    <Pressable
      onPress={props.onPress}
      accessibilityRole="button"
      accessibilityLabel={props.label}
      style={({ pressed }) => ({
        flex: 1,
        alignItems: 'center',
        paddingVertical: 8,
        borderRadius: 12,
        backgroundColor: active ? theme.accent : 'transparent',
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Text style={{ fontSize: 22, color: active ? theme.accentText : theme.text }}>{props.glyph}</Text>
      <Text style={{ fontSize: 12, marginTop: 2, color: active ? theme.accentText : theme.muted }}>
        {props.label}
      </Text>
    </Pressable>
  );
}

function TextButton(props: { label: string; onPress: () => void; theme: Theme }) {
  return (
    <Pressable onPress={props.onPress} hitSlop={8} accessibilityRole="button">
      {({ pressed }) => (
        <Text style={{ color: props.theme.muted, fontSize: 14, fontWeight: '600', opacity: pressed ? 0.5 : 1 }}>
          {props.label}
        </Text>
      )}
    </Pressable>
  );
}

function IconButton(props: { label: string; onPress: () => void; theme: Theme; a11y: string }) {
  return (
    <Pressable
      onPress={props.onPress}
      accessibilityRole="button"
      accessibilityLabel={props.a11y}
      style={{
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: props.theme.chip,
      }}
    >
      <Text style={{ color: props.theme.text, fontSize: 16, fontWeight: '700' }}>{props.label}</Text>
    </Pressable>
  );
}

function BottomSheet(props: { visible: boolean; onClose: () => void; theme: Theme; children: React.ReactNode }) {
  const { theme } = props;
  return (
    <Modal visible={props.visible} transparent animationType="fade" onRequestClose={props.onClose}>
      <Pressable style={styles.backdrop} onPress={props.onClose}>
        <Pressable style={[styles.sheet, { backgroundColor: theme.surface }]} onPress={() => {}}>
          {props.children}
          <Pressable onPress={props.onClose} style={styles.cancel} accessibilityRole="button">
            <Text style={{ color: theme.muted, fontSize: 15, fontWeight: '600' }}>Cancel</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#00000066', justifyContent: 'flex-end', alignItems: 'center' },
  sheet: {
    width: '100%',
    maxWidth: 520,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 28,
  },
  cancel: { alignItems: 'center', paddingVertical: 12, marginTop: 4 },
});

function makeStyles(t: Theme) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: t.bg, alignItems: 'center' },
    column: { flex: 1, paddingTop: 8 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
    headerButtons: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    title: { fontSize: 28, fontWeight: '800', color: t.text },
    newButton: { backgroundColor: t.accent, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 18 },
    newButtonText: { color: t.accentText, fontWeight: '700', fontSize: 14 },
    stats: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
    stat: { color: t.muted, fontSize: 14, fontWeight: '600' },
    overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
    message: { color: t.muted, textAlign: 'center', fontSize: 14, marginVertical: 10, minHeight: 20 },
    tools: { flexDirection: 'row', marginBottom: 10 },
    pad: { flexDirection: 'row', justifyContent: 'space-between' },
    padKey: { alignItems: 'center', paddingVertical: 8, borderRadius: 10, backgroundColor: t.surface },
    padDigit: { fontSize: 28, fontWeight: '600', color: t.userText },
    padCount: { fontSize: 11, color: t.muted, minHeight: 14 },
    secondary: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 16 },
    finishedRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
    bigButton: { flex: 1, backgroundColor: t.accent, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
    bigButtonText: { color: t.accentText, fontWeight: '700', fontSize: 15 },
    sheetTitle: { fontSize: 20, fontWeight: '800', color: t.text, marginBottom: 6 },
    sheetBody: { fontSize: 15, lineHeight: 22, color: t.muted, marginBottom: 14 },
    sheetButton: { backgroundColor: t.accent, paddingVertical: 14, borderRadius: 12, alignItems: 'center', marginBottom: 8 },
  });
}

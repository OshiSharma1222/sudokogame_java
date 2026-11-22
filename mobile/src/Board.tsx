import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BOX, SIZE, boxOf, colOf, rowOf } from './sudoku';
import { GameState } from './game';
import { Theme } from './theme';

interface Props {
  game: GameState;
  size: number;
  theme: Theme;
  onSelect: (index: number) => void;
}

function Board({ game, size, theme, onSelect }: Props) {
  const cell = size / SIZE;
  const sel = game.selected;
  const selValue = sel !== null ? game.values[sel] : 0;
  const finished = game.status !== 'playing';

  return (
    <View
      style={[
        styles.board,
        { width: size, height: size, borderColor: theme.border, backgroundColor: theme.surface },
      ]}
      accessibilityRole="none"
    >
      {game.values.map((value, i) => {
        const r = rowOf(i);
        const c = colOf(i);
        const given = game.puzzle[i] !== 0;
        const wrong = value !== 0 && value !== game.solution[i];

        let bg = given ? theme.given : theme.surface;
        if (finished) bg = theme.solvedBg;
        else if (i === sel) bg = theme.selectedBg;
        else if (wrong) bg = theme.wrongBg;
        else if (selValue !== 0 && value === selValue) bg = theme.sameBg;
        else if (
          sel !== null &&
          (rowOf(sel) === r || colOf(sel) === c || boxOf(sel) === boxOf(i))
        )
          bg = theme.peerBg;

        const color = given ? theme.givenText : wrong ? theme.wrongText : theme.userText;
        const notes = game.notes[i];

        return (
          <Pressable
            key={i}
            onPress={() => onSelect(i)}
            accessibilityLabel={`Row ${r + 1}, column ${c + 1}, ${value === 0 ? 'empty' : value}`}
            style={{
              position: 'absolute',
              left: c * cell,
              top: r * cell,
              width: cell,
              height: cell,
              backgroundColor: bg,
              borderRightWidth: c === SIZE - 1 ? 0 : (c + 1) % BOX === 0 ? 2 : StyleSheet.hairlineWidth,
              borderBottomWidth: r === SIZE - 1 ? 0 : (r + 1) % BOX === 0 ? 2 : StyleSheet.hairlineWidth,
              borderRightColor: (c + 1) % BOX === 0 ? theme.border : theme.thinLine,
              borderBottomColor: (r + 1) % BOX === 0 ? theme.border : theme.thinLine,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {value !== 0 ? (
              <Text
                style={{
                  fontSize: cell * 0.55,
                  fontWeight: given ? '700' : '600',
                  color,
                }}
              >
                {value}
              </Text>
            ) : notes !== 0 ? (
              <View style={styles.notes}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                  <Text
                    key={n}
                    style={{
                      width: '33.33%',
                      height: '33.33%',
                      textAlign: 'center',
                      fontSize: cell * 0.22,
                      lineHeight: (cell - 2) / 3,
                      color: theme.muted,
                    }}
                  >
                    {notes & (1 << n) ? n : ''}
                  </Text>
                ))}
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    borderWidth: 2,
    boxSizing: 'content-box',
  },
  notes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: '100%',
    height: '100%',
  },
});

export default memo(Board);

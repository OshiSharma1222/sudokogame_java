import javax.swing.*;
import javax.swing.event.*;
import javax.swing.text.*;
import java.awt.*;
import java.awt.event.*;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;

public class SudokuGame extends JFrame {

    private static final int SIZE = 9;
    private static final int SUBGRID = 3;
    private static final int CELLS_TO_REMOVE = 45;

    private int[][] puzzle = new int[SIZE][SIZE];
    private int[][] solution = new int[SIZE][SIZE];
    private boolean[][] given = new boolean[SIZE][SIZE];
    private JTextField[][] cells = new JTextField[SIZE][SIZE];
    private JLabel statusLabel;
    private final Random random = new Random();

    // --- Color Palette ---
    private static final Color COLOR_GIVEN_BG    = new Color(230, 230, 240);
    private static final Color COLOR_EDITABLE_BG = Color.WHITE;
    private static final Color COLOR_GIVEN_FG    = new Color(50, 50, 80);
    private static final Color COLOR_CORRECT_FG  = new Color(0, 120, 60);
    private static final Color COLOR_INVALID_FG  = new Color(200, 30, 30);
    private static final Color COLOR_INVALID_BG  = new Color(255, 230, 230);
    private static final Color COLOR_SOLVED_BG   = new Color(220, 255, 220);
    private static final Color COLOR_BORDER      = new Color(40, 40, 60);
    private static final Color COLOR_INNER_LINE  = new Color(180, 180, 200);
    private static final Color COLOR_STATUS_BG   = new Color(245, 245, 250);

    public SudokuGame() {
        setTitle("Sudoku");
        setDefaultCloseOperation(EXIT_ON_CLOSE);
        setMinimumSize(new Dimension(540, 660));
        setPreferredSize(new Dimension(620, 720));
        setLayout(new BorderLayout(0, 0));
        getContentPane().setBackground(COLOR_STATUS_BG);

        buildMenuBar();
        add(buildGridPanel(), BorderLayout.CENTER);
        add(buildControlPanel(), BorderLayout.SOUTH);

        startNewGame();
        pack();
        setLocationRelativeTo(null);
    }

    // =================================================================
    //  MENU BAR
    // =================================================================

    private void buildMenuBar() {
        JMenuBar bar = new JMenuBar();
        bar.setBackground(Color.WHITE);

        JMenu fileMenu = new JMenu("File");
        fileMenu.setMnemonic('F');
        JMenuItem newItem = new JMenuItem("New Puzzle", 'N');
        newItem.setAccelerator(KeyStroke.getKeyStroke(KeyEvent.VK_N, InputEvent.CTRL_DOWN_MASK));
        newItem.addActionListener(e -> startNewGame());
        JMenuItem quitItem = new JMenuItem("Quit", 'Q');
        quitItem.setAccelerator(KeyStroke.getKeyStroke(KeyEvent.VK_Q, InputEvent.CTRL_DOWN_MASK));
        quitItem.addActionListener(e -> System.exit(0));
        fileMenu.add(newItem);
        fileMenu.addSeparator();
        fileMenu.add(quitItem);

        JMenu helpMenu = new JMenu("Help");
        helpMenu.setMnemonic('H');
        JMenuItem rulesItem = new JMenuItem("Rules");
        rulesItem.addActionListener(e -> showRules());
        helpMenu.add(rulesItem);

        bar.add(fileMenu);
        bar.add(helpMenu);
        setJMenuBar(bar);
    }

    private void showRules() {
        String rules =
            "Fill each row, column, and 3x3 box with digits 1-9.\n" +
            "No digit may repeat in any row, column, or box.\n\n" +
            "Gray cells are givens and cannot be changed.\n" +
            "Green text means the digit matches the solution.\n" +
            "Red text means the digit is invalid.";
        JOptionPane.showMessageDialog(this, rules, "Sudoku Rules", JOptionPane.INFORMATION_MESSAGE);
    }

    // =================================================================
    //  GRID PANEL  (9x9 cells grouped into 3x3 sub-panels)
    // =================================================================

    private JPanel buildGridPanel() {
        JPanel outer = new JPanel(new GridLayout(SUBGRID, SUBGRID, 0, 0));
        outer.setBorder(BorderFactory.createLineBorder(COLOR_BORDER, 3));
        outer.setBackground(COLOR_BORDER);

        for (int boxRow = 0; boxRow < SUBGRID; boxRow++) {
            for (int boxCol = 0; boxCol < SUBGRID; boxCol++) {
                JPanel box = new JPanel(new GridLayout(SUBGRID, SUBGRID, 0, 0));
                box.setBorder(BorderFactory.createLineBorder(COLOR_BORDER, 2));
                box.setBackground(COLOR_INNER_LINE);

                for (int r = 0; r < SUBGRID; r++) {
                    for (int c = 0; c < SUBGRID; c++) {
                        int row = boxRow * SUBGRID + r;
                        int col = boxCol * SUBGRID + c;
                        cells[row][col] = createCell(row, col);
                        box.add(cells[row][col]);
                    }
                }
                outer.add(box);
            }
        }

        JPanel wrapper = new JPanel(new BorderLayout());
        wrapper.setBorder(BorderFactory.createEmptyBorder(12, 12, 4, 12));
        wrapper.setBackground(COLOR_STATUS_BG);
        wrapper.add(outer, BorderLayout.CENTER);
        return wrapper;
    }

    private JTextField createCell(int row, int col) {
        JTextField tf = new JTextField();
        tf.setHorizontalAlignment(JTextField.CENTER);
        tf.setFont(new Font("SansSerif", Font.BOLD, 22));
        tf.setBorder(BorderFactory.createLineBorder(COLOR_INNER_LINE, 1));
        tf.setMargin(new Insets(0, 0, 0, 0));

        ((AbstractDocument) tf.getDocument()).setDocumentFilter(new DigitFilter());

        tf.getDocument().addDocumentListener(new DocumentListener() {
            public void insertUpdate(DocumentEvent e)  { onCellEdit(row, col); }
            public void removeUpdate(DocumentEvent e)  { onCellEdit(row, col); }
            public void changedUpdate(DocumentEvent e)  { onCellEdit(row, col); }
        });

        return tf;
    }

    /** Allows only a single digit 1-9 per cell. */
    private static class DigitFilter extends DocumentFilter {
        @Override
        public void insertString(FilterBypass fb, int offset, String string, AttributeSet attr)
                throws BadLocationException {
            replace(fb, 0, fb.getDocument().getLength(), string, attr);
        }

        @Override
        public void replace(FilterBypass fb, int offset, int length, String text, AttributeSet attrs)
                throws BadLocationException {
            if (text == null) { super.replace(fb, offset, length, text, attrs); return; }
            String filtered = text.replaceAll("[^1-9]", "");
            if (filtered.isEmpty()) {
                fb.replace(0, fb.getDocument().getLength(), "", attrs);
                return;
            }
            String digit = filtered.substring(filtered.length() - 1);
            fb.replace(0, fb.getDocument().getLength(), digit, attrs);
        }

        @Override
        public void remove(FilterBypass fb, int offset, int length) throws BadLocationException {
            super.remove(fb, offset, length);
        }
    }

    // =================================================================
    //  CONTROL PANEL  (buttons + status)
    // =================================================================

    private JPanel buildControlPanel() {
        JPanel panel = new JPanel(new BorderLayout(0, 6));
        panel.setBorder(BorderFactory.createEmptyBorder(4, 12, 10, 12));
        panel.setBackground(COLOR_STATUS_BG);

        JPanel buttons = new JPanel(new GridLayout(1, 5, 8, 0));
        buttons.setBackground(COLOR_STATUS_BG);

        buttons.add(styledButton("New Puzzle", e -> startNewGame()));
        buttons.add(styledButton("Solve",      e -> solveAndShow()));
        buttons.add(styledButton("Check",      e -> checkProgress()));
        buttons.add(styledButton("Reset",      e -> resetBoard()));
        buttons.add(styledButton("Quit",       e -> System.exit(0)));

        statusLabel = new JLabel("Welcome -- new puzzle generated!", SwingConstants.CENTER);
        statusLabel.setFont(new Font("SansSerif", Font.PLAIN, 14));
        statusLabel.setForeground(new Color(80, 80, 100));
        statusLabel.setBorder(BorderFactory.createEmptyBorder(4, 0, 2, 0));

        panel.add(buttons, BorderLayout.NORTH);
        panel.add(statusLabel, BorderLayout.SOUTH);
        return panel;
    }

    private JButton styledButton(String text, ActionListener action) {
        JButton btn = new JButton(text);
        btn.setFont(new Font("SansSerif", Font.BOLD, 13));
        btn.setFocusPainted(false);
        btn.setContentAreaFilled(false);
        btn.setOpaque(true);
        btn.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        btn.setBackground(new Color(70, 70, 110));
        btn.setForeground(Color.WHITE);
        btn.setBorder(BorderFactory.createCompoundBorder(
            BorderFactory.createLineBorder(new Color(50, 50, 90), 1),
            BorderFactory.createEmptyBorder(8, 6, 8, 6)
        ));
        btn.addActionListener(action);
        return btn;
    }

    // =================================================================
    //  GAME ACTIONS
    // =================================================================

    private void startNewGame() {
        generatePuzzle();
        loadPuzzleIntoGrid();
        setStatus("New puzzle generated -- good luck!");
        printGrid(puzzle);
    }

    private void loadPuzzleIntoGrid() {
        for (int r = 0; r < SIZE; r++) {
            for (int c = 0; c < SIZE; c++) {
                JTextField tf = cells[r][c];
                if (puzzle[r][c] != 0) {
                    tf.setText(String.valueOf(puzzle[r][c]));
                    tf.setEditable(false);
                    tf.setBackground(COLOR_GIVEN_BG);
                    tf.setForeground(COLOR_GIVEN_FG);
                    given[r][c] = true;
                } else {
                    tf.setText("");
                    tf.setEditable(true);
                    tf.setBackground(COLOR_EDITABLE_BG);
                    tf.setForeground(Color.BLACK);
                    given[r][c] = false;
                }
            }
        }
    }

    private void onCellEdit(int row, int col) {
        if (given[row][col]) return;
        JTextField tf = cells[row][col];
        String text = tf.getText().trim();

        if (text.isEmpty()) {
            tf.setBackground(COLOR_EDITABLE_BG);
            tf.setForeground(Color.BLACK);
            updateStatus();
            return;
        }

        int num;
        try { num = Integer.parseInt(text); } catch (NumberFormatException e) { return; }

        if (num == solution[row][col]) {
            tf.setForeground(COLOR_CORRECT_FG);
            tf.setBackground(COLOR_EDITABLE_BG);
        } else {
            tf.setForeground(COLOR_INVALID_FG);
            tf.setBackground(COLOR_INVALID_BG);
        }
        updateStatus();
    }

    private void updateStatus() {
        int filled = 0, correct = 0;
        for (int r = 0; r < SIZE; r++)
            for (int c = 0; c < SIZE; c++) {
                String t = cells[r][c].getText().trim();
                if (!t.isEmpty()) {
                    filled++;
                    try {
                        if (Integer.parseInt(t) == solution[r][c]) correct++;
                    } catch (NumberFormatException ignored) {}
                }
            }

        if (correct == SIZE * SIZE) {
            setStatus("Congratulations -- puzzle solved!");
            highlightSolved();
        } else {
            setStatus(filled + "/81 cells filled  |  " + correct + " correct");
        }
    }

    private void highlightSolved() {
        for (int r = 0; r < SIZE; r++)
            for (int c = 0; c < SIZE; c++)
                cells[r][c].setBackground(COLOR_SOLVED_BG);
    }

    private void solveAndShow() {
        int[][] board = copyBoard(puzzle);
        if (solve(board)) {
            for (int r = 0; r < SIZE; r++)
                for (int c = 0; c < SIZE; c++) {
                    cells[r][c].setText(String.valueOf(board[r][c]));
                    if (!given[r][c]) {
                        cells[r][c].setForeground(COLOR_CORRECT_FG);
                        cells[r][c].setEditable(false);
                    }
                }
            setStatus("Auto-solved!");
            highlightSolved();
        } else {
            setStatus("Error -- no solution found.");
        }
    }

    private void checkProgress() {
        int errors = 0, empty = 0;
        for (int r = 0; r < SIZE; r++)
            for (int c = 0; c < SIZE; c++) {
                String t = cells[r][c].getText().trim();
                if (t.isEmpty()) { empty++; continue; }
                try {
                    if (Integer.parseInt(t) != solution[r][c]) errors++;
                } catch (NumberFormatException e) { errors++; }
            }

        if (errors == 0 && empty == 0) {
            setStatus("Congratulations -- puzzle solved!");
            highlightSolved();
        } else if (errors == 0) {
            setStatus("Looking good! No errors so far. " + empty + " cells remaining.");
        } else {
            setStatus(errors + " incorrect cell(s) found. Keep trying!");
        }
    }

    private void resetBoard() {
        for (int r = 0; r < SIZE; r++)
            for (int c = 0; c < SIZE; c++) {
                if (!given[r][c]) {
                    cells[r][c].setText("");
                    cells[r][c].setEditable(true);
                    cells[r][c].setBackground(COLOR_EDITABLE_BG);
                    cells[r][c].setForeground(Color.BLACK);
                }
            }
        setStatus("Board reset -- try again!");
    }

    private void setStatus(String msg) {
        if (statusLabel != null) statusLabel.setText(msg);
    }

    // =================================================================
    //  PUZZLE GENERATOR
    // =================================================================

    private void generatePuzzle() {
        int[][] board = new int[SIZE][SIZE];

        fillDiagonalBoxes(board);
        solve(board);

        for (int r = 0; r < SIZE; r++)
            System.arraycopy(board[r], 0, solution[r] = new int[SIZE], 0, SIZE);

        removeCells(board);

        for (int r = 0; r < SIZE; r++)
            System.arraycopy(board[r], 0, puzzle[r] = new int[SIZE], 0, SIZE);
    }

    /** Seed the three diagonal 3x3 boxes independently (no row/col conflicts between them). */
    private void fillDiagonalBoxes(int[][] board) {
        for (int i = 0; i < SIZE; i += SUBGRID)
            fillBox(board, i, i);
    }

    private void fillBox(int[][] board, int startRow, int startCol) {
        List<Integer> nums = new ArrayList<>();
        for (int n = 1; n <= SIZE; n++) nums.add(n);
        Collections.shuffle(nums, random);
        int idx = 0;
        for (int r = 0; r < SUBGRID; r++)
            for (int c = 0; c < SUBGRID; c++)
                board[startRow + r][startCol + c] = nums.get(idx++);
    }

    /**
     * Remove cells while ensuring the puzzle retains a unique solution.
     * Attempts up to CELLS_TO_REMOVE removals; skips a cell if removing it
     * would create multiple solutions.
     */
    private void removeCells(int[][] board) {
        List<int[]> positions = new ArrayList<>();
        for (int r = 0; r < SIZE; r++)
            for (int c = 0; c < SIZE; c++)
                positions.add(new int[]{r, c});
        Collections.shuffle(positions, random);

        int removed = 0;
        for (int[] pos : positions) {
            if (removed >= CELLS_TO_REMOVE) break;
            int r = pos[0], c = pos[1];
            int backup = board[r][c];
            board[r][c] = 0;

            if (countSolutions(copyBoard(board), 0) != 1) {
                board[r][c] = backup;
            } else {
                removed++;
            }
        }
    }

    // =================================================================
    //  SOLVER & VALIDATOR
    // =================================================================

    /** Standard backtracking solver; returns true if a solution is found. */
    private boolean solve(int[][] board) {
        for (int r = 0; r < SIZE; r++)
            for (int c = 0; c < SIZE; c++)
                if (board[r][c] == 0) {
                    List<Integer> nums = shuffledDigits();
                    for (int num : nums) {
                        if (isValid(board, r, c, num)) {
                            board[r][c] = num;
                            if (solve(board)) return true;
                            board[r][c] = 0;
                        }
                    }
                    return false;
                }
        return true;
    }

    /**
     * Counts solutions up to a limit of 2.
     * Returns 0, 1, or 2 (meaning "more than one").
     */
    private int countSolutions(int[][] board, int count) {
        if (count > 1) return count;
        for (int r = 0; r < SIZE; r++)
            for (int c = 0; c < SIZE; c++)
                if (board[r][c] == 0) {
                    for (int num = 1; num <= SIZE; num++) {
                        if (isValid(board, r, c, num)) {
                            board[r][c] = num;
                            count = countSolutions(board, count);
                            board[r][c] = 0;
                            if (count > 1) return count;
                        }
                    }
                    return count;
                }
        return count + 1;
    }

    /** Checks that placing num at (row, col) violates no Sudoku constraint. */
    private boolean isValid(int[][] board, int row, int col, int num) {
        for (int i = 0; i < SIZE; i++) {
            if (board[row][i] == num) return false;
            if (board[i][col] == num) return false;
        }
        int boxR = row - row % SUBGRID, boxC = col - col % SUBGRID;
        for (int r = 0; r < SUBGRID; r++)
            for (int c = 0; c < SUBGRID; c++)
                if (board[boxR + r][boxC + c] == num) return false;
        return true;
    }

    // =================================================================
    //  UTILITIES
    // =================================================================

    private List<Integer> shuffledDigits() {
        List<Integer> nums = new ArrayList<>();
        for (int n = 1; n <= SIZE; n++) nums.add(n);
        Collections.shuffle(nums, random);
        return nums;
    }

    private int[][] copyBoard(int[][] src) {
        int[][] dst = new int[SIZE][SIZE];
        for (int r = 0; r < SIZE; r++)
            System.arraycopy(src[r], 0, dst[r], 0, SIZE);
        return dst;
    }

    /** Pretty-prints the board to the console for debugging. */
    private void printGrid(int[][] board) {
        System.out.println("+-------+-------+-------+");
        for (int r = 0; r < SIZE; r++) {
            if (r > 0 && r % SUBGRID == 0)
                System.out.println("+-------+-------+-------+");
            StringBuilder sb = new StringBuilder("|");
            for (int c = 0; c < SIZE; c++) {
                sb.append(board[r][c] == 0 ? " ." : " " + board[r][c]);
                if (c % SUBGRID == SUBGRID - 1) sb.append(" |");
            }
            System.out.println(sb);
        }
        System.out.println("+-------+-------+-------+");
    }

    // =================================================================
    //  ENTRY POINT
    // =================================================================

    public static void main(String[] args) {
        try { UIManager.setLookAndFeel(UIManager.getSystemLookAndFeelClassName()); }
        catch (Exception ignored) {}

        SwingUtilities.invokeLater(() -> new SudokuGame().setVisible(true));
    }
}

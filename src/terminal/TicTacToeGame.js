import { createGameShell } from './gameShell.js';

const WIN_LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
];

/**
 * Interactive Tic-Tac-Toe supporting mouse/touch clicks, keyboard/D-pad, and Minimax CPU or 2P mode.
 */
export class TicTacToeGame {
    constructor(terminalOutput, onGameOver) {
        this.output = terminalOutput;
        this.onGameOver = onGameOver;

        this.board = Array(9).fill(null);
        this.turn = 'X';
        this.cursor = 4;
        this.vsAi = true;
        this.aiPending = false;
        this.roundOver = false;
        this.winLine = [];
        this.scores = { X: 0, O: 0, T: 0 };

        this.shell = null;
        this.cells = [];
        this.statusEl = null;
        this.modeBtn = null;
        this.aiTimer = null;
    }

    start() {
        this.shell = createGameShell(this.output, {
            title: 'TICTACTOE.EXE',
            controlsHint: 'Click or Arrows+Enter / 1-9 to play  |  M: Mode  |  R: Reset  |  ESC: Exit'
        });

        const topBar = document.createElement('div');
        topBar.className = 'ttt-bar';

        this.statusEl = document.createElement('span');
        this.statusEl.className = 'ttt-status';

        const actions = document.createElement('div');
        actions.className = 'ttt-actions';

        this.modeBtn = document.createElement('button');
        this.modeBtn.type = 'button';
        this.modeBtn.className = 'term-chip';
        this.modeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleMode();
        });

        const resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.className = 'term-chip';
        resetBtn.textContent = 'New Round';
        resetBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.resetRound();
        });

        const exitBtn = document.createElement('button');
        exitBtn.type = 'button';
        exitBtn.className = 'term-chip';
        exitBtn.textContent = 'Exit';
        exitBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.stop();
            this.onGameOver();
        });

        actions.append(this.modeBtn, resetBtn, exitBtn);
        topBar.append(this.statusEl, actions);

        const grid = document.createElement('div');
        grid.className = 'ttt-grid';

        for (let i = 0; i < 9; i++) {
            const cell = document.createElement('button');
            cell.type = 'button';
            cell.className = 'ttt-cell';
            cell.dataset.index = String(i);
            cell.innerHTML = `<span class="ttt-idx">${i + 1}</span><span class="ttt-mark"></span>`;
            cell.addEventListener('click', (e) => {
                e.stopPropagation();
                this.cursor = i;
                this.playMove(i);
            });
            grid.appendChild(cell);
            this.cells.push(cell);
        }

        this.shell.stage.style.flexDirection = 'column';
        this.shell.stage.append(topBar, grid);
        this.render();
        this.output.scrollTop = this.output.scrollHeight;
    }

    toggleMode() {
        this.vsAi = !this.vsAi;
        this.scores = { X: 0, O: 0, T: 0 };
        this.resetRound();
    }

    resetRound() {
        clearTimeout(this.aiTimer);
        this.board = Array(9).fill(null);
        this.turn = 'X';
        this.aiPending = false;
        this.roundOver = false;
        this.winLine = [];
        this.render();
    }

    handleInput(key) {
        const k = key.toLowerCase();
        if (k === 'escape' || k === 'c') {
            this.stop();
            this.onGameOver();
            return;
        }
        if (k === 'r') {
            this.resetRound();
            return;
        }
        if (k === 'm') {
            this.toggleMode();
            return;
        }
        if (this.roundOver) {
            if (key === 'Enter' || key === ' ') {
                this.resetRound();
            }
            return;
        }

        if (key >= '1' && key <= '9') {
            const idx = Number(key) - 1;
            this.cursor = idx;
            this.playMove(idx);
            return;
        }

        const row = Math.floor(this.cursor / 3);
        const col = this.cursor % 3;

        if (key === 'ArrowUp' || k === 'w') {
            this.cursor = ((row + 2) % 3) * 3 + col;
        } else if (key === 'ArrowDown' || k === 's') {
            this.cursor = ((row + 1) % 3) * 3 + col;
        } else if (key === 'ArrowLeft' || k === 'a') {
            this.cursor = row * 3 + ((col + 2) % 3);
        } else if (key === 'ArrowRight' || k === 'd') {
            this.cursor = row * 3 + ((col + 1) % 3);
        } else if (key === 'Enter' || key === ' ') {
            this.playMove(this.cursor);
            return;
        }

        this.render();
    }

    playMove(index) {
        if (this.roundOver || this.aiPending || this.board[index] !== null) return;

        this.board[index] = this.turn;
        if (this.checkEndState()) {
            this.render();
            return;
        }

        this.turn = this.turn === 'X' ? 'O' : 'X';
        this.render();

        if (this.vsAi && this.turn === 'O') {
            this.aiPending = true;
            this.render();
            this.aiTimer = setTimeout(() => {
                this.aiPending = false;
                const move = this.pickAiMove();
                if (move !== -1) {
                    this.board[move] = 'O';
                    this.checkEndState();
                    if (!this.roundOver) this.turn = 'X';
                }
                this.render();
            }, 220);
        }
    }

    checkEndState() {
        for (const line of WIN_LINES) {
            const [a, b, c] = line;
            if (this.board[a] && this.board[a] === this.board[b] && this.board[a] === this.board[c]) {
                this.roundOver = true;
                this.winLine = line;
                this.scores[this.board[a]]++;
                return true;
            }
        }
        if (this.board.every(Boolean)) {
            this.roundOver = true;
            this.scores.T++;
            return true;
        }
        return false;
    }

    pickAiMove() {
        const empty = this.board
            .map((v, i) => (v === null ? i : -1))
            .filter((i) => i !== -1);
        if (empty.length === 0) return -1;
        // Take center immediately on empty/first response for instant feedback
        if (empty.length === 8 && this.board[4] === null) return 4;

        let bestScore = -Infinity;
        let bestMoves = [];
        for (const idx of empty) {
            this.board[idx] = 'O';
            const score = this.minimax(this.board, 0, false);
            this.board[idx] = null;
            if (score > bestScore) {
                bestScore = score;
                bestMoves = [idx];
            } else if (score === bestScore) {
                bestMoves.push(idx);
            }
        }
        return bestMoves[Math.floor(Math.random() * bestMoves.length)];
    }

    minimax(board, depth, isMaximizing) {
        for (const [a, b, c] of WIN_LINES) {
            if (board[a] && board[a] === board[b] && board[a] === board[c]) {
                return board[a] === 'O' ? 10 - depth : depth - 10;
            }
        }
        if (board.every(Boolean)) return 0;

        let best = isMaximizing ? -Infinity : Infinity;
        for (let i = 0; i < 9; i++) {
            if (board[i] !== null) continue;
            board[i] = isMaximizing ? 'O' : 'X';
            const score = this.minimax(board, depth + 1, !isMaximizing);
            board[i] = null;
            best = isMaximizing ? Math.max(best, score) : Math.min(best, score);
        }
        return best;
    }

    render() {
        const oLabel = this.vsAi ? 'CPU' : 'P2';
        this.shell.setScore(`X: ${this.scores.X}  |  TIE: ${this.scores.T}  |  ${oLabel} (O): ${this.scores.O}`);
        this.modeBtn.textContent = this.vsAi ? 'Mode: vs CPU' : 'Mode: 2P Local';

        if (this.roundOver) {
            if (this.winLine.length) {
                const winner = this.board[this.winLine[0]];
                const name = this.vsAi ? (winner === 'X' ? 'YOU WIN!' : 'CPU WINS!') : `PLAYER ${winner} WINS!`;
                this.statusEl.textContent = `${name} Press ENTER or New Round`;
            } else {
                this.statusEl.textContent = 'DRAW! Press ENTER or New Round';
            }
        } else if (this.aiPending) {
            this.statusEl.textContent = 'CPU (O) thinking...';
        } else {
            const label = this.vsAi ? (this.turn === 'X' ? 'Your turn (X)' : 'CPU turn (O)') : `Player ${this.turn}'s turn`;
            this.statusEl.textContent = label;
        }

        this.cells.forEach((cell, i) => {
            const val = this.board[i];
            const markEl = cell.querySelector('.ttt-mark');
            markEl.textContent = val || '';
            cell.classList.toggle('is-x', val === 'X');
            cell.classList.toggle('is-o', val === 'O');
            cell.classList.toggle('is-cursor', i === this.cursor && !this.roundOver);
            cell.classList.toggle('is-win', this.winLine.includes(i));
        });
    }

    stop() {
        clearTimeout(this.aiTimer);
        if (this.shell) this.shell.destroy();
    }
}

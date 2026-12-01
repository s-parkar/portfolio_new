import { createGameShell } from './gameShell.js';

const SHAPES = [
    [[1, 1, 1, 1]],
    [[1, 1], [1, 1]],
    [[0, 1, 0], [1, 1, 1]],
    [[1, 0, 0], [1, 1, 1]],
    [[0, 0, 1], [1, 1, 1]],
    [[0, 1, 1], [1, 1, 0]],
    [[1, 1, 0], [0, 1, 1]]
];

/**
 * TetrisGame.js - Nostalgic ASCII CRT Tetris with double-width [] blocks, ghost preview, and side HUD.
 */
export class TetrisGame {
    constructor(terminalOutput, onGameOver) {
        this.output = terminalOutput;
        this.onGameOver = onGameOver;

        this.cols = 10;
        this.rows = 18;

        this.shell = null;
        this.boardPre = null;
        this.sideEl = null;
        this.gameLoop = null;
        this.resetState();
    }

    resetState() {
        this.score = 0;
        this.lines = 0;
        this.level = 1;
        this.speed = 650;
        this.board = Array.from({ length: this.rows }, () => Array(this.cols).fill(0));
        this.nextShape = this.randomShape();
        this.currentPiece = null;
        this.isGameOver = false;
        this.spawnPiece();
    }

    randomShape() {
        const s = SHAPES[Math.floor(Math.random() * SHAPES.length)];
        return s.map((r) => [...r]);
    }

    spawnPiece() {
        const shape = this.nextShape || this.randomShape();
        this.nextShape = this.randomShape();
        this.currentPiece = {
            shape,
            x: Math.floor((this.cols - shape[0].length) / 2),
            y: 0
        };
        if (this.checkCollision(0, 0, this.currentPiece.shape)) {
            this.isGameOver = true;
        }
    }

    start() {
        this.shell = createGameShell(this.output, {
            title: 'TETRIS.EXE',
            controlsHint: 'LEFT/RIGHT: MOVE  |  UP: ROTATE  |  DOWN: SOFT  |  SPACE: DROP  |  ESC: EXIT'
        });

        const layout = document.createElement('div');
        layout.className = 'tetris-layout';

        this.boardPre = document.createElement('pre');
        this.boardPre.className = 'game-ascii tetris-board';

        this.sideEl = document.createElement('div');
        this.sideEl.className = 'tetris-side';

        layout.append(this.boardPre, this.sideEl);
        this.shell.screen.appendChild(layout);

        if (this.isGameOver) {
            this.gameOver();
            return;
        }
        this.startLoop();
        this.render();
    }

    startLoop() {
        clearInterval(this.gameLoop);
        this.gameLoop = setInterval(() => this.update(), this.speed);
    }

    handleInput(key) {
        const k = key.toLowerCase();
        if (k === 'escape' || k === 'c') {
            this.stop();
            this.onGameOver();
            return;
        }
        if (k === 'r' && this.isGameOver) {
            this.resetState();
            this.shell.hideOverlay();
            this.startLoop();
            this.render();
            return;
        }
        if (this.isGameOver) {
            if (key === 'Enter') {
                this.stop();
                this.onGameOver();
            }
            return;
        }

        if (key === 'ArrowLeft' || k === 'a') {
            if (!this.checkCollision(-1, 0)) this.currentPiece.x--;
        } else if (key === 'ArrowRight' || k === 'd') {
            if (!this.checkCollision(1, 0)) this.currentPiece.x++;
        } else if (key === 'ArrowDown' || k === 's') {
            if (!this.checkCollision(0, 1)) this.currentPiece.y++;
        } else if (key === 'ArrowUp' || k === 'w') {
            this.rotatePiece();
        } else if (key === ' ') {
            while (!this.checkCollision(0, 1)) {
                this.currentPiece.y++;
            }
            this.lockPiece();
        }
        this.render();
    }

    rotatePiece() {
        const shape = this.currentPiece.shape;
        const rotated = shape[0].map((_, i) => shape.map((row) => row[i]).reverse());
        for (const kick of [0, -1, 1, -2, 2]) {
            if (!this.checkCollision(kick, 0, rotated)) {
                this.currentPiece.x += kick;
                this.currentPiece.shape = rotated;
                return;
            }
        }
    }

    checkCollision(offsetX, offsetY, shape = this.currentPiece.shape) {
        for (let y = 0; y < shape.length; y++) {
            for (let x = 0; x < shape[y].length; x++) {
                if (!shape[y][x]) continue;
                const bx = this.currentPiece.x + x + offsetX;
                const by = this.currentPiece.y + y + offsetY;
                if (bx < 0 || bx >= this.cols || by >= this.rows) return true;
                if (by >= 0 && this.board[by][bx] !== 0) return true;
            }
        }
        return false;
    }

    update() {
        if (this.isGameOver) return;
        if (!this.checkCollision(0, 1)) {
            this.currentPiece.y++;
        } else {
            this.lockPiece();
        }
        this.render();
    }

    lockPiece() {
        const { shape, x: px, y: py } = this.currentPiece;
        for (let y = 0; y < shape.length; y++) {
            for (let x = 0; x < shape[y].length; x++) {
                if (shape[y][x] && py + y >= 0 && py + y < this.rows) {
                    this.board[py + y][px + x] = 1;
                }
            }
        }

        let cleared = 0;
        for (let y = this.rows - 1; y >= 0; y--) {
            if (this.board[y].every((cell) => cell !== 0)) {
                this.board.splice(y, 1);
                this.board.unshift(Array(this.cols).fill(0));
                cleared++;
                y++;
            }
        }

        if (cleared > 0) {
            const points = [0, 100, 300, 500, 800];
            this.score += (points[cleared] || cleared * 200) * this.level;
            this.lines += cleared;
            this.level = Math.floor(this.lines / 8) + 1;
            const nextSpeed = Math.max(150, 650 - (this.level - 1) * 55);
            if (nextSpeed !== this.speed) {
                this.speed = nextSpeed;
                this.startLoop();
            }
        }

        this.spawnPiece();
        if (this.isGameOver) {
            this.gameOver();
        }
    }

    render() {
        if (!this.boardPre) return;
        this.shell.setScore(`SCORE: ${this.score}  |  LINES: ${this.lines}  |  LVL: ${this.level}`);

        let ghostOffset = 0;
        if (this.currentPiece && !this.isGameOver) {
            while (!this.checkCollision(0, ghostOffset + 1)) {
                ghostOffset++;
            }
        }

        let html = '';
        for (let y = 0; y < this.rows; y++) {
            for (let x = 0; x < this.cols; x++) {
                let state = this.board[y][x] ? 2 : 0; // 2 = locked, 3 = active, 1 = ghost

                if (this.currentPiece && !this.isGameOver) {
                    const py = y - this.currentPiece.y;
                    const px = x - this.currentPiece.x;
                    if (py >= 0 && py < this.currentPiece.shape.length &&
                        px >= 0 && px < this.currentPiece.shape[0].length &&
                        this.currentPiece.shape[py][px]) {
                        state = 3;
                    } else if (ghostOffset > 0) {
                        const gy = y - (this.currentPiece.y + ghostOffset);
                        if (gy >= 0 && gy < this.currentPiece.shape.length &&
                            px >= 0 && px < this.currentPiece.shape[0].length &&
                            this.currentPiece.shape[gy][px]) {
                            state = 1;
                        }
                    }
                }

                if (state === 3) html += '<span class="g-bright">[]</span>';
                else if (state === 2) html += '[]';
                else if (state === 1) html += '<span class="g-dim">::</span>';
                else html += '<span class="g-dim"> .</span>';
            }
            if (y < this.rows - 1) html += '\n';
        }
        this.boardPre.innerHTML = html;

        // Render next piece & stats in side ASCII panel
        let nextAscii = '';
        if (this.nextShape) {
            for (let y = 0; y < 2; y++) {
                let rowStr = '';
                for (let x = 0; x < 4; x++) {
                    const filled = this.nextShape[y] && this.nextShape[y][x];
                    rowStr += filled ? '[]' : '  ';
                }
                nextAscii += rowStr + (y === 0 ? '\n' : '');
            }
        }

        this.sideEl.innerHTML = `
            <div class="tetris-stat-label">NEXT</div>
            <pre class="tetris-next">${nextAscii}</pre>
            <div class="tetris-stat-label">SCORE</div>
            <div class="tetris-stat-val">${this.score}</div>
            <div class="tetris-stat-label">LINES</div>
            <div class="tetris-stat-val">${this.lines}</div>
            <div class="tetris-stat-label">LEVEL</div>
            <div class="tetris-stat-val">${this.level}</div>
        `;

        this.output.scrollTop = this.output.scrollHeight;
    }

    gameOver() {
        this.isGameOver = true;
        clearInterval(this.gameLoop);
        this.render();
        this.shell.showOverlay('GAME OVER', `SCORE: ${this.score} | LINES: ${this.lines}  —  [R] RESTART  |  [ENTER / ESC] EXIT`);
    }

    stop() {
        clearInterval(this.gameLoop);
        if (this.shell) this.shell.destroy();
    }
}

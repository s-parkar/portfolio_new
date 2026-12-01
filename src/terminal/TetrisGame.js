import { createGameShell } from './gameShell.js';

const TETROMINOS = [
    { shape: [[1, 1, 1, 1]], color: '#00f0ff' },         // I
    { shape: [[1, 1], [1, 1]], color: '#ffd147' },       // O
    { shape: [[0, 1, 0], [1, 1, 1]], color: '#c76bff' }, // T
    { shape: [[1, 0, 0], [1, 1, 1]], color: '#ff9436' }, // L
    { shape: [[0, 0, 1], [1, 1, 1]], color: '#4d88ff' }, // J
    { shape: [[0, 1, 1], [1, 1, 0]], color: '#4dff6a' }, // S
    { shape: [[1, 1, 0], [0, 1, 1]], color: '#ff5252' }  // Z
];

/**
 * TetrisGame.js - Retro CRT Canvas Tetris with Ghost Piece & Next Preview
 */
export class TetrisGame {
    constructor(terminalOutput, onGameOver) {
        this.output = terminalOutput;
        this.onGameOver = onGameOver;

        this.cols = 10;
        this.rows = 20;
        this.cell = 17;
        this.sideWidth = 156;

        this.shell = null;
        this.gameLoop = null;
        this.resetState();
    }

    resetState() {
        this.score = 0;
        this.lines = 0;
        this.level = 1;
        this.speed = 650;
        this.board = Array.from({ length: this.rows }, () => Array(this.cols).fill(null));
        this.nextPiece = this.randomPiece();
        this.currentPiece = null;
        this.isGameOver = false;
        this.spawnPiece();
    }

    randomPiece() {
        const template = TETROMINOS[Math.floor(Math.random() * TETROMINOS.length)];
        return {
            shape: template.shape.map((r) => [...r]),
            color: template.color
        };
    }

    spawnPiece() {
        const piece = this.nextPiece || this.randomPiece();
        this.nextPiece = this.randomPiece();
        this.currentPiece = {
            shape: piece.shape,
            color: piece.color,
            x: Math.floor((this.cols - piece.shape[0].length) / 2),
            y: 0
        };
        if (this.checkCollision(0, 0, this.currentPiece.shape)) {
            this.isGameOver = true;
        }
    }

    start() {
        this.shell = createGameShell(this.output, {
            title: 'TETRIS.EXE',
            controlsHint: '←/→: Move  |  ↑: Rotate  |  ↓: Soft  |  SPACE: Drop  |  ESC: Exit',
            width: this.cols * this.cell + this.sideWidth,
            height: this.rows * this.cell
        });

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
        // Basic wall-kick offsets so edge rotations feel responsive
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
                if (by >= 0 && this.board[by][bx] !== null) return true;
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
        const { shape, color, x: px, y: py } = this.currentPiece;
        for (let y = 0; y < shape.length; y++) {
            for (let x = 0; x < shape[y].length; x++) {
                if (shape[y][x] && py + y >= 0 && py + y < this.rows) {
                    this.board[py + y][px + x] = color;
                }
            }
        }

        let cleared = 0;
        for (let y = this.rows - 1; y >= 0; y--) {
            if (this.board[y].every((cell) => cell !== null)) {
                this.board.splice(y, 1);
                this.board.unshift(Array(this.cols).fill(null));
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

    drawBlock(ctx, x, y, size, color, ghost = false) {
        if (ghost) {
            ctx.strokeStyle = color;
            ctx.globalAlpha = 0.35;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x + 1.5, y + 1.5, size - 3, size - 3);
            ctx.globalAlpha = 1;
            return;
        }
        ctx.fillStyle = color;
        ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(x + 1, y + 1, size - 2, 3);
        ctx.fillRect(x + 1, y + 1, 3, size - 2);
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(x + 1, y + size - 4, size - 2, 3);
    }

    render() {
        if (!this.shell) return;
        const { ctx, canvas } = this.shell;
        const c = this.cell;
        const boardW = this.cols * c;

        this.shell.setScore(`SCORE: ${this.score}  |  LINES: ${this.lines}  |  LVL: ${this.level}`);

        ctx.fillStyle = '#081016';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Playfield background & grid
        ctx.fillStyle = '#0b141c';
        ctx.fillRect(0, 0, boardW, canvas.height);
        ctx.strokeStyle = 'rgba(0, 255, 255, 0.08)';
        ctx.lineWidth = 1;
        for (let x = 0; x <= this.cols; x++) {
            ctx.beginPath();
            ctx.moveTo(x * c, 0);
            ctx.lineTo(x * c, canvas.height);
            ctx.stroke();
        }
        for (let y = 0; y <= this.rows; y++) {
            ctx.beginPath();
            ctx.moveTo(0, y * c);
            ctx.lineTo(boardW, y * c);
            ctx.stroke();
        }

        // Locked cells
        for (let y = 0; y < this.rows; y++) {
            for (let x = 0; x < this.cols; x++) {
                if (this.board[y][x]) {
                    this.drawBlock(ctx, x * c, y * c, c, this.board[y][x]);
                }
            }
        }

        // Ghost piece & active piece
        if (this.currentPiece && !this.isGameOver) {
            let ghostOffset = 0;
            while (!this.checkCollision(0, ghostOffset + 1)) {
                ghostOffset++;
            }
            const { shape, color, x: px, y: py } = this.currentPiece;
            for (let y = 0; y < shape.length; y++) {
                for (let x = 0; x < shape[y].length; x++) {
                    if (!shape[y][x]) continue;
                    if (ghostOffset > 0) {
                        this.drawBlock(ctx, (px + x) * c, (py + y + ghostOffset) * c, c, color, true);
                    }
                    this.drawBlock(ctx, (px + x) * c, (py + y) * c, c, color);
                }
            }
        }

        // Divider
        ctx.strokeStyle = 'rgba(0, 255, 255, 0.3)';
        ctx.beginPath();
        ctx.moveTo(boardW + 0.5, 0);
        ctx.lineTo(boardW + 0.5, canvas.height);
        ctx.stroke();

        // Side HUD panel
        const sx = boardW + 16;
        ctx.fillStyle = '#00e5ff';
        ctx.font = 'bold 12px monospace';
        ctx.fillText('NEXT PIECE', sx, 24);

        ctx.strokeStyle = 'rgba(0, 255, 255, 0.28)';
        ctx.strokeRect(sx, 32, 120, 74);

        if (this.nextPiece) {
            const ns = this.nextPiece.shape;
            const previewSize = 16;
            const ox = sx + (120 - ns[0].length * previewSize) / 2;
            const oy = 32 + (74 - ns.length * previewSize) / 2;
            for (let y = 0; y < ns.length; y++) {
                for (let x = 0; x < ns[y].length; x++) {
                    if (ns[y][x]) {
                        this.drawBlock(ctx, ox + x * previewSize, oy + y * previewSize, previewSize, this.nextPiece.color);
                    }
                }
            }
        }

        const stats = [
            ['SCORE', String(this.score)],
            ['LINES', String(this.lines)],
            ['LEVEL', String(this.level)]
        ];
        stats.forEach(([label, val], idx) => {
            const baseY = 140 + idx * 52;
            ctx.fillStyle = '#6ec6d9';
            ctx.font = '11px monospace';
            ctx.fillText(label, sx, baseY);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 18px monospace';
            ctx.fillText(val, sx, baseY + 20);
        });

        this.output.scrollTop = this.output.scrollHeight;
    }

    gameOver() {
        this.isGameOver = true;
        clearInterval(this.gameLoop);
        this.render();
        this.shell.showOverlay('GAME OVER', `Score: ${this.score} | Lines: ${this.lines} — Press R to Restart or ENTER to Exit`);
    }

    stop() {
        clearInterval(this.gameLoop);
        if (this.shell) this.shell.destroy();
    }
}

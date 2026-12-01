import { createGameShell } from './gameShell.js';

/**
 * SnakeGame.js - Retro CRT Canvas Snake for Terminal
 */
export class SnakeGame {
    constructor(terminalOutput, onGameOver) {
        this.output = terminalOutput;
        this.onGameOver = onGameOver;

        this.cols = 25;
        this.rows = 15;
        this.cell = 20;
        this.bestScore = 0;

        this.shell = null;
        this.gameLoop = null;
        this.resetState();
    }

    resetState() {
        this.score = 0;
        this.speed = 105;
        this.snake = [
            { x: 6, y: 7 },
            { x: 5, y: 7 },
            { x: 4, y: 7 }
        ];
        this.direction = { x: 1, y: 0 };
        this.nextDirection = { x: 1, y: 0 };
        this.food = this.spawnFood();
        this.isGameOver = false;
    }

    start() {
        this.shell = createGameShell(this.output, {
            title: 'SNAKE.EXE',
            controlsHint: 'Arrows / WASD: Move  |  R: Restart  |  ESC: Exit',
            width: this.cols * this.cell,
            height: this.rows * this.cell
        });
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

        if ((key === 'ArrowUp' || k === 'w') && this.direction.y === 0) {
            this.nextDirection = { x: 0, y: -1 };
        } else if ((key === 'ArrowDown' || k === 's') && this.direction.y === 0) {
            this.nextDirection = { x: 0, y: 1 };
        } else if ((key === 'ArrowLeft' || k === 'a') && this.direction.x === 0) {
            this.nextDirection = { x: -1, y: 0 };
        } else if ((key === 'ArrowRight' || k === 'd') && this.direction.x === 0) {
            this.nextDirection = { x: 1, y: 0 };
        }
    }

    update() {
        if (this.isGameOver) return;

        this.direction = this.nextDirection;
        const head = {
            x: this.snake[0].x + this.direction.x,
            y: this.snake[0].y + this.direction.y
        };

        if (head.x < 0 || head.x >= this.cols || head.y < 0 || head.y >= this.rows ||
            this.snake.some((s) => s.x === head.x && s.y === head.y)) {
            this.gameOver();
            return;
        }

        this.snake.unshift(head);

        if (head.x === this.food.x && head.y === this.food.y) {
            this.score += 10;
            this.bestScore = Math.max(this.bestScore, this.score);
            this.food = this.spawnFood();
            if (this.speed > 55) {
                this.speed -= 2;
                this.startLoop();
            }
        } else {
            this.snake.pop();
        }

        this.render();
    }

    spawnFood() {
        while (true) {
            const candidate = {
                x: Math.floor(Math.random() * this.cols),
                y: Math.floor(Math.random() * this.rows)
            };
            if (!this.snake.some((s) => s.x === candidate.x && s.y === candidate.y)) {
                return candidate;
            }
        }
    }

    render() {
        if (!this.shell) return;
        const { ctx, canvas } = this.shell;
        const c = this.cell;

        this.shell.setScore(`SCORE: ${this.score}  |  BEST: ${this.bestScore}`);

        ctx.fillStyle = '#09120b';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Subtle CRT grid
        ctx.strokeStyle = 'rgba(51, 255, 51, 0.08)';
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
            ctx.lineTo(canvas.width, y * c);
            ctx.stroke();
        }

        // Glowing food orb
        const fx = this.food.x * c + c / 2;
        const fy = this.food.y * c + c / 2;
        ctx.save();
        ctx.shadowColor = '#ff8c00';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#ff9f1a';
        ctx.beginPath();
        ctx.arc(fx, fy, c * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffe5b4';
        ctx.beginPath();
        ctx.arc(fx - 2, fy - 2, c * 0.11, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Snake segments
        this.snake.forEach((seg, idx) => {
            const pad = idx === 0 ? 1.5 : 2.5;
            const x = seg.x * c + pad;
            const y = seg.y * c + pad;
            const size = c - pad * 2;
            ctx.fillStyle = idx === 0 ? '#6bff6b' : (idx % 2 === 0 ? '#2ee62e' : '#22b822');
            ctx.fillRect(x, y, size, size);

            if (idx === 0) {
                ctx.fillStyle = '#09120b';
                const eyeSize = 3;
                const ex1 = this.direction.x >= 0 ? x + size - 5 : x + 2;
                const ey1 = this.direction.y >= 0 ? y + size - 5 : y + 2;
                const ex2 = this.direction.x === 0 ? x + 2 : ex1;
                const ey2 = this.direction.y === 0 ? y + 2 : ey1;
                ctx.fillRect(ex1, ey1, eyeSize, eyeSize);
                ctx.fillRect(ex2, ey2, eyeSize, eyeSize);
            }
        });

        this.output.scrollTop = this.output.scrollHeight;
    }

    gameOver() {
        this.isGameOver = true;
        clearInterval(this.gameLoop);
        this.render();
        this.shell.showOverlay('GAME OVER', `Final Score: ${this.score} — Press R to Restart or ENTER to Exit`);
    }

    stop() {
        clearInterval(this.gameLoop);
        if (this.shell) this.shell.destroy();
    }
}

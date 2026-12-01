import { createGameShell } from './gameShell.js';

/**
 * SnakeGame.js - Nostalgic ASCII CRT Snake inside a crisp terminal frame.
 */
export class SnakeGame {
    constructor(terminalOutput, onGameOver) {
        this.output = terminalOutput;
        this.onGameOver = onGameOver;

        this.width = 28;
        this.height = 14;
        this.bestScore = 0;

        this.shell = null;
        this.pre = null;
        this.gameLoop = null;
        this.resetState();
    }

    resetState() {
        this.score = 0;
        this.speed = 110;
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
            controlsHint: 'ARROWS / WASD: MOVE  |  R: RESTART  |  ESC: EXIT'
        });

        this.pre = document.createElement('pre');
        this.pre.className = 'game-ascii game-ascii-wide';
        this.shell.screen.appendChild(this.pre);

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

        if (head.x < 0 || head.x >= this.width || head.y < 0 || head.y >= this.height ||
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
                x: Math.floor(Math.random() * this.width),
                y: Math.floor(Math.random() * this.height)
            };
            if (!this.snake.some((s) => s.x === candidate.x && s.y === candidate.y)) {
                return candidate;
            }
        }
    }

    render() {
        if (!this.pre) return;
        this.shell.setScore(`SCORE: ${this.score}  |  BEST: ${this.bestScore}`);

        let html = '';
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                const segIdx = this.snake.findIndex((s) => s.x === x && s.y === y);
                if (segIdx === 0) {
                    html += '<span class="g-bright">O</span>';
                } else if (segIdx > 0) {
                    html += 'o';
                } else if (this.food.x === x && this.food.y === y) {
                    html += '<span class="g-bright">@</span>';
                } else {
                    html += '<span class="g-dim">.</span>';
                }
            }
            if (y < this.height - 1) html += '\n';
        }

        this.pre.innerHTML = html;
        this.output.scrollTop = this.output.scrollHeight;
    }

    gameOver() {
        this.isGameOver = true;
        clearInterval(this.gameLoop);
        this.render();
        this.shell.showOverlay('GAME OVER', `SCORE: ${this.score}  —  [R] RESTART  |  [ENTER / ESC] EXIT`);
    }

    stop() {
        clearInterval(this.gameLoop);
        if (this.shell) this.shell.destroy();
    }
}

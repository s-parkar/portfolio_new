import { createGameShell } from './gameShell.js';

/**
 * SpaceInvaders.js - Nostalgic ASCII Packet Defender inside a crisp terminal frame.
 */
export class SpaceInvaders {
    constructor(terminalOutput, onGameOver) {
        this.output = terminalOutput;
        this.onGameOver = onGameOver;

        this.width = 32;
        this.height = 14;

        this.shell = null;
        this.pre = null;
        this.gameLoop = null;
        this.resetState();
    }

    resetState() {
        this.score = 0;
        this.wave = 1;
        this.player = { x: Math.floor(this.width / 2) };
        this.bullets = [];
        this.flashes = [];
        this.enemies = [];
        this.enemyDirection = 1;
        this.enemyMoveTimer = 0;
        this.enemyMoveInterval = 5;
        this.animFrame = 0;
        this.isGameOver = false;
        this.spawnEnemies();
    }

    spawnEnemies() {
        this.enemies = [];
        for (let y = 0; y < 4; y++) {
            for (let x = 3; x < this.width - 3; x += 3) {
                this.enemies.push({ x, y, row: y });
            }
        }
    }

    start() {
        this.shell = createGameShell(this.output, {
            title: 'DEFENDER.EXE',
            controlsHint: 'LEFT/RIGHT or A/D: MOVE  |  SPACE: FIRE  |  R: RESTART  |  ESC: EXIT'
        });

        this.pre = document.createElement('pre');
        this.pre.className = 'game-ascii game-ascii-wide';
        this.shell.screen.appendChild(this.pre);

        this.gameLoop = setInterval(() => this.update(), 95);
        this.render();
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
            clearInterval(this.gameLoop);
            this.gameLoop = setInterval(() => this.update(), 95);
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

        if ((key === 'ArrowLeft' || k === 'a') && this.player.x > 0) {
            this.player.x--;
        } else if ((key === 'ArrowRight' || k === 'd') && this.player.x < this.width - 1) {
            this.player.x++;
        } else if (key === ' ' || key === 'ArrowUp' || k === 'w') {
            if (this.bullets.length < 5) {
                this.bullets.push({ x: this.player.x, y: this.height - 2 });
            }
        }
    }

    update() {
        if (this.isGameOver) return;

        // Age hit flashes
        for (let i = this.flashes.length - 1; i >= 0; i--) {
            this.flashes[i].ttl--;
            if (this.flashes[i].ttl <= 0) this.flashes.splice(i, 1);
        }

        // Move bullets
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            this.bullets[i].y--;
            if (this.bullets[i].y < 0) this.bullets.splice(i, 1);
        }

        // Move enemies
        this.enemyMoveTimer++;
        if (this.enemyMoveTimer >= this.enemyMoveInterval) {
            this.enemyMoveTimer = 0;
            this.animFrame = 1 - this.animFrame;
            let moveDown = false;

            if (this.enemies.length > 0) {
                const leftMost = Math.min(...this.enemies.map((e) => e.x));
                const rightMost = Math.max(...this.enemies.map((e) => e.x));
                if ((rightMost >= this.width - 2 && this.enemyDirection === 1) ||
                    (leftMost <= 1 && this.enemyDirection === -1)) {
                    this.enemyDirection *= -1;
                    moveDown = true;
                }
            }

            for (const e of this.enemies) {
                if (moveDown) e.y++;
                else e.x += this.enemyDirection;
            }

            if (this.enemies.some((e) => e.y >= this.height - 1)) {
                this.gameOver();
                return;
            }
        }

        // Collisions
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const b = this.bullets[i];
            const hit = this.enemies.findIndex((e) => e.x === b.x && e.y === b.y);
            if (hit !== -1) {
                this.flashes.push({ x: b.x, y: b.y, ttl: 2 });
                this.enemies.splice(hit, 1);
                this.bullets.splice(i, 1);
                this.score += 10;

                if (this.enemies.length === 0) {
                    this.wave++;
                    this.score += 100;
                    this.enemyMoveInterval = Math.max(1, this.enemyMoveInterval - 1);
                    this.spawnEnemies();
                }
            }
        }

        this.render();
    }

    render() {
        if (!this.pre) return;
        this.shell.setScore(`SCORE: ${this.score}  |  WAVE: ${this.wave}`);

        const glyphs = this.animFrame === 0 ? ['V', 'W', 'M', 'X'] : ['Y', 'M', 'W', '+'];
        let html = '';

        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                if (y === this.height - 1 && x === this.player.x) {
                    html += '<span class="g-bright">^</span>';
                } else if (this.flashes.some((f) => f.x === x && f.y === y)) {
                    html += '<span class="g-bright">*</span>';
                } else if (this.bullets.some((b) => b.x === x && b.y === y)) {
                    html += '<span class="g-bright">|</span>';
                } else {
                    const enemy = this.enemies.find((e) => e.x === x && e.y === y);
                    if (enemy) {
                        html += glyphs[enemy.row % glyphs.length];
                    } else if (y === this.height - 1) {
                        html += '<span class="g-dim">_</span>';
                    } else {
                        html += ' ';
                    }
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
        this.shell.showOverlay('BREACH DETECTED', `SCORE: ${this.score} (WAVE ${this.wave})  —  [R] RESTART  |  [ENTER / ESC] EXIT`);
    }

    stop() {
        clearInterval(this.gameLoop);
        if (this.shell) this.shell.destroy();
    }
}

import { createGameShell } from './gameShell.js';

// 7x5 arcade alien pixel masks for 3 invader tiers
const ALIEN_SPRITES = [
    ['0011100', '0111110', '1101011', '1111111', '0101010'],
    ['0100010', '0011100', '0111110', '1101011', '1010101'],
    ['0011100', '1111111', '1101011', '0111110', '1001001']
];
const ROW_COLORS = ['#ff5cf4', '#00f0ff', '#5cff5c', '#ffd147'];

/**
 * SpaceInvaders.js - Retro CRT Arcade Packet Defender
 */
export class SpaceInvaders {
    constructor(terminalOutput, onGameOver) {
        this.output = terminalOutput;
        this.onGameOver = onGameOver;

        this.width = 520;
        this.height = 300;
        this.stars = Array.from({ length: 42 }, (_, i) => ({
            x: (i * 97) % this.width,
            y: (i * 53) % (this.height - 40),
            r: (i % 3 === 0) ? 1.5 : 1
        }));

        this.shell = null;
        this.gameLoop = null;
        this.resetState();
    }

    resetState() {
        this.score = 0;
        this.wave = 1;
        this.player = { x: this.width / 2, w: 28, h: 14 };
        this.bullets = [];
        this.sparks = [];
        this.enemies = [];
        this.enemyDir = 1;
        this.tick = 0;
        this.moveInterval = 10;
        this.isGameOver = false;
        this.spawnEnemies();
    }

    spawnEnemies() {
        this.enemies = [];
        for (let row = 0; row < 4; row++) {
            for (let col = 0; col < 9; col++) {
                this.enemies.push({
                    x: 56 + col * 46,
                    y: 26 + row * 28,
                    w: 22,
                    h: 16,
                    row
                });
            }
        }
    }

    start() {
        this.shell = createGameShell(this.output, {
            title: 'DEFENDER.EXE',
            controlsHint: '←/→ or A/D: Move  |  SPACE / ↑: Shoot  |  R: Restart  |  ESC: Exit',
            width: this.width,
            height: this.height
        });
        this.gameLoop = setInterval(() => this.update(), 35);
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
            this.gameLoop = setInterval(() => this.update(), 35);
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

        const step = 18;
        if (key === 'ArrowLeft' || k === 'a') {
            this.player.x = Math.max(20, this.player.x - step);
        } else if (key === 'ArrowRight' || k === 'd') {
            this.player.x = Math.min(this.width - 20, this.player.x + step);
        } else if (key === ' ' || key === 'ArrowUp' || k === 'w') {
            if (this.bullets.length < 5) {
                this.bullets.push({ x: this.player.x, y: this.height - 32 });
            }
        }
    }

    update() {
        if (this.isGameOver) return;
        this.tick++;

        // Move bullets
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            this.bullets[i].y -= 7;
            if (this.bullets[i].y < 0) this.bullets.splice(i, 1);
        }

        // Update hit sparks
        for (let i = this.sparks.length - 1; i >= 0; i--) {
            const sp = this.sparks[i];
            sp.x += sp.vx;
            sp.y += sp.vy;
            sp.life--;
            if (sp.life <= 0) this.sparks.splice(i, 1);
        }

        // Move invaders
        if (this.tick % this.moveInterval === 0 && this.enemies.length > 0) {
            const minX = Math.min(...this.enemies.map((e) => e.x - e.w / 2));
            const maxX = Math.max(...this.enemies.map((e) => e.x + e.w / 2));
            let drop = false;

            if ((maxX >= this.width - 14 && this.enemyDir === 1) ||
                (minX <= 14 && this.enemyDir === -1)) {
                this.enemyDir *= -1;
                drop = true;
            }

            for (const e of this.enemies) {
                if (drop) e.y += 14;
                else e.x += this.enemyDir * 9;
            }

            if (this.enemies.some((e) => e.y + e.h / 2 >= this.height - 36)) {
                this.gameOver();
                return;
            }
        }

        // Bullet-enemy collisions
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const b = this.bullets[i];
            const hit = this.enemies.findIndex((e) =>
                Math.abs(b.x - e.x) <= e.w / 2 + 2 && Math.abs(b.y - e.y) <= e.h / 2 + 4
            );
            if (hit !== -1) {
                const target = this.enemies[hit];
                this.spawnSparks(target.x, target.y, ROW_COLORS[target.row % ROW_COLORS.length]);
                this.enemies.splice(hit, 1);
                this.bullets.splice(i, 1);
                this.score += 10;

                if (this.enemies.length === 0) {
                    this.wave++;
                    this.score += 100;
                    this.moveInterval = Math.max(3, this.moveInterval - 1);
                    this.spawnEnemies();
                }
            }
        }

        this.render();
    }

    spawnSparks(x, y, color) {
        for (let i = 0; i < 8; i++) {
            const angle = (Math.PI * 2 * i) / 8;
            this.sparks.push({
                x,
                y,
                vx: Math.cos(angle) * 2.2,
                vy: Math.sin(angle) * 2.2,
                life: 12,
                color
            });
        }
    }

    drawSprite(ctx, mask, cx, cy, scale, color) {
        ctx.fillStyle = color;
        const rows = mask.length;
        const cols = mask[0].length;
        const ox = cx - (cols * scale) / 2;
        const oy = cy - (rows * scale) / 2;
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                if (mask[r][c] === '1') {
                    ctx.fillRect(ox + c * scale, oy + r * scale, scale, scale);
                }
            }
        }
    }

    render() {
        if (!this.shell) return;
        const { ctx, canvas } = this.shell;

        this.shell.setScore(`SCORE: ${this.score}  |  WAVE: ${this.wave}`);

        ctx.fillStyle = '#070c12';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Starfield
        ctx.fillStyle = 'rgba(200, 230, 255, 0.35)';
        for (const st of this.stars) {
            ctx.fillRect(st.x, st.y, st.r, st.r);
        }

        // Enemies
        for (const e of this.enemies) {
            const mask = ALIEN_SPRITES[e.row % ALIEN_SPRITES.length];
            const color = ROW_COLORS[e.row % ROW_COLORS.length];
            this.drawSprite(ctx, mask, e.x, e.y, 3, color);
        }

        // Bullets
        ctx.save();
        ctx.shadowColor = '#00ffff';
        ctx.shadowBlur = 8;
        ctx.fillStyle = '#80ffff';
        for (const b of this.bullets) {
            ctx.fillRect(b.x - 1.5, b.y - 8, 3, 10);
        }
        ctx.restore();

        // Sparks
        for (const sp of this.sparks) {
            ctx.fillStyle = sp.color;
            ctx.globalAlpha = sp.life / 12;
            ctx.fillRect(sp.x, sp.y, 3, 3);
        }
        ctx.globalAlpha = 1;

        // Defense line
        ctx.strokeStyle = 'rgba(51, 255, 51, 0.25)';
        ctx.beginPath();
        ctx.moveTo(10, this.height - 34);
        ctx.lineTo(this.width - 10, this.height - 34);
        ctx.stroke();

        // Player ship
        const px = this.player.x;
        const py = this.height - 18;
        ctx.fillStyle = '#33ff33';
        ctx.beginPath();
        ctx.moveTo(px, py - 11);
        ctx.lineTo(px + 14, py + 6);
        ctx.lineTo(px + 5, py + 3);
        ctx.lineTo(px - 5, py + 3);
        ctx.lineTo(px - 14, py + 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#b8ffb8';
        ctx.fillRect(px - 2, py - 5, 4, 5);

        this.output.scrollTop = this.output.scrollHeight;
    }

    gameOver() {
        this.isGameOver = true;
        clearInterval(this.gameLoop);
        this.render();
        this.shell.showOverlay('BREACH DETECTED', `Score: ${this.score} (Wave ${this.wave}) — Press R to Restart or ENTER to Exit`);
    }

    stop() {
        clearInterval(this.gameLoop);
        if (this.shell) this.shell.destroy();
    }
}

import { SnakeGame } from './SnakeGame.js';
import { SpaceInvaders } from './SpaceInvaders.js';
import { TetrisGame } from './TetrisGame.js';
import { TicTacToeGame } from './TicTacToeGame.js';

export class TerminalPortfolio {
    constructor() {
        this.output = document.getElementById('terminal-output');
        this.input = document.getElementById('terminal-input');
        this.commandHistory = [];
        this.historyIndex = -1;

        this.gameMode = false;
        this.currentGame = null;

        this.init();
    }


    init() {
        // Avoid duplicate global listeners if power button is toggled off/on
        window.__terminalAbortController?.abort();
        const ac = new AbortController();
        window.__terminalAbortController = ac;

        // Set up event listeners
        this.input.addEventListener('keydown', (e) => this.handleKeyDown(e), { signal: ac.signal });

        // Sync input to display span
        this.input.addEventListener('input', () => this.syncInputDisplay(), { signal: ac.signal });

        // Focus input on click anywhere
        document.addEventListener('click', () => {
            if (this.isMobile) {
                if (!this.gameMode) this.input.focus();
            } else {
                this.input.focus({ preventScroll: true });
            }
        }, { signal: ac.signal });

        // Ensure keyboard works immediately on desktop without clicking first
        document.addEventListener('keydown', (e) => {
            if (this.isMobile || e.target === this.input) return;
            const terminalEl = document.getElementById('terminal');
            if (!terminalEl || terminalEl.style.display === 'none') return;

            if (this.gameMode && this.currentGame) {
                e.preventDefault();
                this.currentGame.handleInput(e.key);
                return;
            }

            if (!e.ctrlKey && !e.metaKey && !e.altKey) {
                this.input.focus({ preventScroll: true });
                if (e.key === 'Enter' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                    this.handleKeyDown(e);
                }
            }
        }, { signal: ac.signal });

        // Fix mouse wheel scrolling on desktop CSS3D terminal
        window.addEventListener('wheel', (e) => {
            if (this.isMobile) return;
            const terminalEl = document.getElementById('terminal');
            if (!terminalEl || terminalEl.style.display === 'none') return;

            e.preventDefault();
            let delta = e.deltaY;
            if (e.deltaMode === 1) delta *= 20;
            else if (e.deltaMode === 2) delta *= this.output.clientHeight;
            this.output.scrollTop += delta;
        }, { passive: false, signal: ac.signal });

        // Clickable command chips/items inside terminal output
        this.output.addEventListener('click', (e) => {
            const cmdTarget = e.target.closest('[data-cmd]');
            if (cmdTarget && !this.gameMode) {
                e.stopPropagation();
                this.executeCommand(cmdTarget.dataset.cmd);
                this.focusInput();
            }
        }, { signal: ac.signal });

        // Mobile Controls
        this.setupMobileControls();

        // Focus input immediately once terminal becomes visible
        this.focusInput();
        requestAnimationFrame(() => this.focusInput());

        // Run boot sequence
        this.bootSequence();
    }

    focusInput() {
        if (!this.isMobile && this.input) {
            this.input.focus({ preventScroll: true });
        }
    }

    syncInputDisplay() {
        const display = document.getElementById('typed-content');
        if (display) {
            display.textContent = this.input.value;
        }
    }

    setupMobileControls() {
        const controls = document.querySelectorAll('.control-btn');

        controls.forEach(btn => {
            const key = btn.dataset.key;
            if (!key) return;

            // Touch start - simulate keydown
            btn.addEventListener('touchstart', (e) => {
                e.preventDefault(); // Prevent scrolling/zooming
                btn.style.transform = 'scale(0.9)';

                // Simulate event for game loop
                if (this.gameMode && this.currentGame) {
                    this.currentGame.handleInput(key);
                }
            }, { passive: false });

            // Touch end - reset style
            btn.addEventListener('touchend', (e) => {
                e.preventDefault();
                btn.style.transform = 'scale(1)';
            });

            // Click (for testing on desktop with mouse)
            btn.addEventListener('mousedown', (e) => {
                e.preventDefault();
                if (this.gameMode && this.currentGame) {
                    this.currentGame.handleInput(key);
                }
            });
        });
    }

    handleKeyDown(e) {
        if (this.gameMode && this.currentGame) {
            e.preventDefault();
            this.currentGame.handleInput(e.key);
            return;
        }

        if (e.key === 'Enter') {
            const command = this.input.value.trim();
            if (command) {
                this.commandHistory.push(command);
                this.historyIndex = this.commandHistory.length;
                this.executeCommand(command);
            }
            this.input.value = '';
            this.syncInputDisplay();
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (this.historyIndex > 0) {
                this.historyIndex--;
                this.input.value = this.commandHistory[this.historyIndex];
                this.syncInputDisplay();
            }
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (this.historyIndex < this.commandHistory.length - 1) {
                this.historyIndex++;
                this.input.value = this.commandHistory[this.historyIndex];
                this.syncInputDisplay();
            } else {
                this.historyIndex = this.commandHistory.length;
                this.input.value = '';
                this.syncInputDisplay();
            }
        }
    }

    executeCommand(command) {
        // Show the command in output
        const cmdLine = this.addOutput(`guest@spandan:~$ ${command}`, 'command');

        const [cmd, ...args] = command.toLowerCase().split(' ');

        switch (cmd) {
            case 'help':
                this.cmdHelp();
                break;
            case 'about':
                this.cmdAbout();
                break;
            case 'skills':
                this.cmdSkills();
                break;
            case 'projects':
                this.cmdProjects();
                break;
            case 'experience':
                this.cmdExperience();
                break;
            case 'education':
                this.cmdEducation();
                break;
            case 'contact':
                this.cmdContact();
                break;
            case 'clear':
                this.cmdClear();
                break;
            case 'theme':
                this.cmdTheme(args[0]);
                break;
            case 'sudo':
                this.cmdSudo(args.join(' '));
                break;
            case 'game':
                this.cmdGame(args[0]);
                break;
            case 'whoami':
                this.addOutput("guest@spandan — viewing Spandan Parkar's portfolio.", 'highlight');
                break;
            case 'ls':
                this.addOutput('about.txt  skills.dat  projects/  experience.log  education.rec  contact.info  snake.exe  defender.exe  tetris.exe  tictactoe.exe', '');
                break;
            case 'cat':
                if (args[0]) {
                    this.addOutput(`Reading ${args[0]}... Use specific commands like 'about' or 'skills' instead.`, 'info');
                }
                break;
            default:
                this.addOutput(`Command not found: ${cmd}. Type 'help' for available commands.`, 'error');
        }

        if (cmd !== 'clear' && cmdLine) {
            const cmdTop = cmdLine.offsetTop - this.output.offsetTop;
            const overflowFromCmd = this.output.scrollHeight - cmdTop;
            if (overflowFromCmd > this.output.clientHeight - 12) {
                this.output.scrollTop = Math.max(0, cmdTop - 4);
            } else {
                this.scrollToBottom();
            }
        }
    }

    cmdGame(gameName) {
        const games = {
            snake: { cls: SnakeGame, msg: 'Starting Snake... (Arrows/WASD move, ESC exit)' },
            defender: { cls: SpaceInvaders, msg: 'Starting Packet Defender... (Arrows/WASD move, SPACE shoot, ESC exit)' },
            tetris: { cls: TetrisGame, msg: 'Starting Tetris... (Arrows/WASD move/rotate, SPACE drop, ESC exit)' },
            tictactoe: { cls: TicTacToeGame, msg: 'Starting Tic-Tac-Toe... (Click or Arrows+Enter / 1-9, ESC exit)' },
            'tic-tac-toe': { cls: TicTacToeGame, msg: 'Starting Tic-Tac-Toe... (Click or Arrows+Enter / 1-9, ESC exit)' },
            ttt: { cls: TicTacToeGame, msg: 'Starting Tic-Tac-Toe... (Click or Arrows+Enter / 1-9, ESC exit)' }
        };

        if (!gameName) {
            this.addHtmlOutput(`
                <div class="term-section">
                    <div class="term-section-title">Terminal Arcade</div>
                    <div class="term-cmd-grid">
                        <div class="term-cmd-row"><span class="term-cmd-name" data-cmd="game snake">game snake</span><span>Classic CRT Snake</span></div>
                        <div class="term-cmd-row"><span class="term-cmd-name" data-cmd="game defender">game defender</span><span>Packet Defender Arcade</span></div>
                        <div class="term-cmd-row"><span class="term-cmd-name" data-cmd="game tetris">game tetris</span><span>Block Stacking + Next</span></div>
                        <div class="term-cmd-row"><span class="term-cmd-name" data-cmd="game tictactoe">game tictactoe</span><span>Tic-Tac-Toe (vs CPU / 2P)</span></div>
                    </div>
                </div>
            `);
            return;
        }

        const entry = games[gameName];
        if (entry) {
            this.addOutput(entry.msg, 'highlight');
            this.launchGame(entry.cls);
        } else {
            this.addOutput(`Game '${gameName}' not found. Try 'snake', 'defender', 'tetris', or 'tictactoe'.`, 'error');
        }
    }

    launchGame(GameClass) {
        this.gameMode = true;
        document.body.classList.add('game-active');
        this.input.value = '';
        this.syncInputDisplay();

        // Only blur input on mobile to prevent virtual keyboard
        if (this.isMobile) {
            this.input.blur();
        } else {
            this.input.focus();
        }

        // On mobile, scroll to bottom to ensure game is visible
        if (this.isMobile) {
            setTimeout(() => window.scrollTo(0, document.body.scrollHeight), 100);
        }

        this.currentGame = new GameClass(this.output, () => {
            this.gameMode = false;
            document.body.classList.remove('game-active');
            this.currentGame = null;
            this.input.value = '';
            this.syncInputDisplay();
            this.input.focus();
            this.addOutput('Game terminated.', 'info');
            this.scrollToBottom();
        });

        this.currentGame.start();
        this.scrollToBottom();
    }

    async bootSequence() {
        await this.typeOutput('Initializing SPANDAN.SYS...', 'info', 8);
        await this.delay(50);
        await this.typeOutput('Loading portfolio modules...', 'info', 8);
        await this.delay(50);
        await this.typeOutput('System ready.', 'info', 8);
        await this.delay(80);

        this.printBanner();

        await this.delay(100);
        this.addOutput('Type a command below or select any [command] above to begin.', 'highlight');
        this.focusInput();
    }

    printBanner() {
        this.addHtmlOutput(`
            <div class="term-hero">
                <div class="term-hero-kicker">[ SPANDAN.SYS // PORTFOLIO WORKSTATION v1.4 ]</div>
                <div class="term-hero-title">SPANDAN PARKAR</div>
                <div class="term-hero-meta">Kalyan, Maharashtra, India  |  parkarspandan@gmail.com  |  github.com/s-parkar</div>
                <div class="term-hero-summary">
                    Final-year IT student who enjoys taking systems apart to understand how they work, solving hard problems from first principles, and shipping real projects — like Roam, Warehouse Vision, DenTrack, and WayLine.
                </div>
                <div class="term-cmd-chips">
                    <button type="button" class="term-chip" data-cmd="about">[about]</button>
                    <button type="button" class="term-chip" data-cmd="skills">[skills]</button>
                    <button type="button" class="term-chip" data-cmd="projects">[projects]</button>
                    <button type="button" class="term-chip" data-cmd="experience">[experience]</button>
                    <button type="button" class="term-chip" data-cmd="education">[education]</button>
                    <button type="button" class="term-chip" data-cmd="contact">[contact]</button>
                    <button type="button" class="term-chip" data-cmd="game">[game]</button>
                    <button type="button" class="term-chip" data-cmd="help">[help]</button>
                </div>
            </div>
        `);
    }

    get isMobile() {
        return window.innerWidth < 768;
    }

    cmdHelp() {
        this.addHtmlOutput(`
            <div class="term-section">
                <div class="term-section-title">Available Commands</div>
                <div class="term-cmd-grid">
                    <div class="term-cmd-row"><span class="term-cmd-name" data-cmd="about">about</span><span>Summary, profile &amp; mindset</span></div>
                    <div class="term-cmd-row"><span class="term-cmd-name" data-cmd="skills">skills</span><span>Languages, AI/ML &amp; stack</span></div>
                    <div class="term-cmd-row"><span class="term-cmd-name" data-cmd="projects">projects</span><span>Shipped projects &amp; live links</span></div>
                    <div class="term-cmd-row"><span class="term-cmd-name" data-cmd="experience">experience</span><span>Internships &amp; impact</span></div>
                    <div class="term-cmd-row"><span class="term-cmd-name" data-cmd="education">education</span><span>Degrees &amp; achievements</span></div>
                    <div class="term-cmd-row"><span class="term-cmd-name" data-cmd="contact">contact</span><span>Email, phone &amp; GitHub</span></div>
                    <div class="term-cmd-row"><span class="term-cmd-name" data-cmd="game">game</span><span>Snake / Defender / Tetris / TTT</span></div>
                    <div class="term-cmd-row"><span class="term-cmd-name" data-cmd="theme cyan">theme</span><span>amber / green / white / cyan</span></div>
                    <div class="term-cmd-row"><span class="term-cmd-name" data-cmd="clear">clear</span><span>Clear terminal screen</span></div>
                    <div class="term-cmd-row"><span class="term-cmd-name" data-cmd="help">help</span><span>Show this command menu</span></div>
                </div>
            </div>
        `);
    }

    cmdAbout() {
        this.addHtmlOutput(`
            <div class="term-section">
                <div class="term-section-title">Summary &amp; Profile</div>
                <div class="term-kv">
                    <span class="term-kv-label">Name</span><span>Spandan Parkar (@s-parkar)</span>
                    <span class="term-kv-label">Location</span><span>Kalyan, Maharashtra, India</span>
                    <span class="term-kv-label">Recognition</span><span>Winner, Ideathon 2026  •  Smart India Hackathon Core Team</span>
                </div>
                <p class="term-p">
                    Final-year IT student who likes solving problems and trying new things. I enjoy taking something apart to understand how it works, and I'm happiest when I'm stuck on a hard problem and slowly figuring it out.
                </p>
                <p class="term-p">
                    Most of what I know came from building projects, getting them wrong, and fixing them — like Roam, a trip planner you can talk to. I like thinking things through before I start, which is why I enjoy chess and strategy games. I work well in a team, I'm comfortable asking questions, and I keep learning something new every time I build.
                </p>
            </div>
        `);
    }

    cmdSkills() {
        this.addHtmlOutput(`
            <div class="term-section">
                <div class="term-section-title">Technical Skills</div>
                <div class="term-group">
                    <div class="term-group-title">Languages</div>
                    <div>Python, SQL, TypeScript, JavaScript, PHP, Rust</div>
                </div>
                <div class="term-group">
                    <div class="term-group-title">AI &amp; ML</div>
                    <div>LLM APIs (Llama 3.3 via Groq, Gemini), Prompt Engineering, Tool Calling, Whisper, TensorFlow, Scikit-Learn, Pandas, NumPy, YOLOv8, PyTorch, OpenCV</div>
                </div>
                <div class="term-group">
                    <div class="term-group-title">Backend &amp; Data</div>
                    <div>FastAPI, Node.js, Express, REST APIs, Async Pipelines, WebSockets, PostgreSQL, MySQL, SQLite, LibSQL, Supabase</div>
                </div>
                <div class="term-group">
                    <div class="term-group-title">Tools &amp; Frontend</div>
                    <div>React, Next.js, Tailwind CSS, Radix UI, Vite, Three.js, WebRTC, Web Audio API (FSK), Git, GitHub, Docker, Linux, Postman, Claude Code, Cursor</div>
                </div>
            </div>
        `);
    }

    cmdProjects() {
        this.addHtmlOutput(`
            <div class="term-section">
                <div class="term-section-title">Projects</div>

                <div class="term-card">
                    <div class="term-card-head">
                        <span class="term-card-title">01. Roam — Voice AI &amp; Open-Data Trip Planner</span>
                        <a class="term-link" href="https://roam-v2-beta.vercel.app" target="_blank" rel="noopener noreferrer">roam-v2-beta.vercel.app</a>
                    </div>
                    <div class="term-tech">Python, FastAPI, Whisper, Llama 3.3 (Groq), LibSQL, Next.js</div>
                    <ul class="term-list">
                        <li>Built a voice itinerary planner: Whisper converts speech to text and Llama 3.3 (via Groq) uses tool calling to plan the trip.</li>
                        <li>Built a FastAPI service syncing 13 keyless open-data APIs (OpenStreetMap Overpass, Wikidata, Wikipedia, Wikimedia Commons) into one normalized LibSQL store.</li>
                        <li>Wrote an async ingestion pipeline handling mismatched schemas and missing fields across sources.</li>
                    </ul>
                </div>

                <div class="term-card">
                    <div class="term-card-head">
                        <span class="term-card-title">02. Warehouse Vision — Defect Detection &amp; Audit Platform</span>
                    </div>
                    <div class="term-tech">Python, TensorFlow, FastAPI, SQLite, React</div>
                    <ul class="term-list">
                        <li>Built a FastAPI inference service for a TensorFlow defect-detection model with single and batch prediction endpoints.</li>
                        <li>Logged every request to SQLite for auditing and built a React dashboard for defect analytics on the logged results.</li>
                    </ul>
                </div>

                <div class="term-card">
                    <div class="term-card-head">
                        <span class="term-card-title">03. DenTrack — Clinic Management System</span>
                        <a class="term-link" href="https://dentrack-ten.vercel.app" target="_blank" rel="noopener noreferrer">dentrack-ten.vercel.app</a>
                    </div>
                    <div class="term-tech">Next.js, TypeScript, Express, Radix UI</div>
                    <ul class="term-list">
                        <li>Built a clinic management tool for patient records, treatment workflows, and appointment scheduling.</li>
                        <li>Designed modular Express REST endpoints with validated forms and client-side caching.</li>
                    </ul>
                </div>

                <div class="term-card">
                    <div class="term-card-head">
                        <span class="term-card-title">04. WayLine — Offline Acoustic &amp; Mesh PWA</span>
                    </div>
                    <div class="term-tech">React, TypeScript, WebRTC, Web Audio API, Node.js (ws)</div>
                    <ul class="term-list">
                        <li>Built an offline-first PWA for peer-to-peer messaging using WebRTC DataChannels, with an FSK acoustic modem on the Web Audio API to send data over speaker and microphone.</li>
                    </ul>
                </div>

                <div class="term-card">
                    <div class="term-card-head">
                        <span class="term-card-title">05. Ikigai — Autonomous Sports Broadcasting</span>
                        <span class="term-card-meta">s-parkar/ikigai</span>
                    </div>
                    <div class="term-tech">Rust (6 crates), Python 3.11, YOLOv8, PyTorch, OpenCV, FFmpeg</div>
                    <ul class="term-list">
                        <li>Stitches dual RTSP feeds into a 1080p panoramic stream (&lt;30ms) with homography, multi-band blending, and Kalman virtual PTZ tracking.</li>
                    </ul>
                </div>

                <div class="term-card">
                    <div class="term-card-head">
                        <span class="term-card-title">06. Attend-Ai &amp; SPANDAN.SYS</span>
                        <span class="term-card-meta">Additional Systems</span>
                    </div>
                    <ul class="term-list">
                        <li>Attend-Ai: Real-time attendance platform with WebSockets, SQLite audit trails, and Dockerized multi-container services.</li>
                        <li>SPANDAN.SYS: This 3D CRT terminal portfolio built with Three.js, CSS3DRenderer, and playable mini-games.</li>
                    </ul>
                </div>
            </div>
        `);
    }

    cmdExperience() {
        this.addHtmlOutput(`
            <div class="term-section">
                <div class="term-section-title">Work Experience</div>

                <div class="term-card">
                    <div class="term-card-head">
                        <span class="term-card-title">AI-ML Virtual Intern — Google (via EduSkills)</span>
                        <span class="term-card-meta">Dec 2025 – Jan 2026</span>
                    </div>
                    <ul class="term-list">
                        <li>Benchmarked model-serving pipelines and audited API response schemas under simulated load.</li>
                        <li>Preprocessed structured datasets with TensorFlow and Scikit-Learn for evaluation workflows; wrote test fixtures to catch regressions and documented data contracts.</li>
                    </ul>
                </div>

                <div class="term-card">
                    <div class="term-card-head">
                        <span class="term-card-title">Web Development Intern — V2V EdTech</span>
                        <span class="term-card-meta">Jun 2023 – Aug 2023</span>
                    </div>
                    <ul class="term-list">
                        <li>Built PHP and MySQL modules, improving data handling and query efficiency by 20%.</li>
                    </ul>
                </div>
            </div>
        `);
    }

    cmdEducation() {
        this.addHtmlOutput(`
            <div class="term-section">
                <div class="term-section-title">Education &amp; Achievements</div>

                <div class="term-card">
                    <div class="term-card-head">
                        <span class="term-card-title">Shah &amp; Anchor Kutchhi Engineering College</span>
                        <span class="term-card-meta">Mumbai, MH  |  2024 – 2027</span>
                    </div>
                    <div>B.Tech, Information Technology</div>
                </div>

                <div class="term-card">
                    <div class="term-card-head">
                        <span class="term-card-title">Government Polytechnic</span>
                        <span class="term-card-meta">Thane, MH  |  2021 – 2024</span>
                    </div>
                    <div>Diploma, Computer Engineering (90.00%)</div>
                </div>

                <div class="term-card">
                    <div class="term-card-head">
                        <span class="term-card-title">Achievements</span>
                    </div>
                    <ul class="term-list">
                        <li>Winner, Ideathon 2026.</li>
                        <li>Smart India Hackathon: core team member; built prototype and wrote project documentation.</li>
                    </ul>
                </div>
            </div>
        `);
    }

    cmdContact() {
        this.addHtmlOutput(`
            <div class="term-section">
                <div class="term-section-title">Contact Information</div>
                <div class="term-kv">
                    <span class="term-kv-label">Email</span>
                    <a class="term-link" href="mailto:parkarspandan@gmail.com">parkarspandan@gmail.com</a>
                    <span class="term-kv-label">Phone</span>
                    <span>+91 85915 63103</span>
                    <span class="term-kv-label">Location</span>
                    <span>Kalyan, Maharashtra, India</span>
                    <span class="term-kv-label">GitHub</span>
                    <a class="term-link" href="https://github.com/s-parkar" target="_blank" rel="noopener noreferrer">https://github.com/s-parkar</a>
                    <span class="term-kv-label">Portfolio</span>
                    <a class="term-link" href="https://portfolio-new-eight-smoky.vercel.app" target="_blank" rel="noopener noreferrer">https://portfolio-new-eight-smoky.vercel.app</a>
                </div>
            </div>
        `);
    }

    cmdClear() {
        this.output.innerHTML = '';
    }

    cmdTheme(theme) {
        const wrapper = document.getElementById('terminal-wrapper');
        wrapper.classList.remove('theme-green', 'theme-white', 'theme-cyan');

        if (theme === 'amber') {
            // Default amber, remove other classes
            this.addOutput('Theme changed to amber (default).', 'info');
        } else if (theme === 'white') {
            wrapper.classList.add('theme-white');
            this.addOutput('Theme changed to white.', 'info');
        } else if (theme === 'green') {
            wrapper.classList.add('theme-green');
            this.addOutput('Theme changed to green.', 'info');
        } else if (theme === 'cyan') {
            wrapper.classList.add('theme-cyan');
            this.addOutput('Theme changed to cyan.', 'info');
        } else {
            this.addOutput('Usage: theme [amber|green|white|cyan]', 'info');
        }
    }

    cmdSudo(args) {
        if (args === 'hire-me') {
            this.addHtmlOutput(`
                <div class="term-section">
                    <div class="term-section-title">Spandan Parkar — Contact</div>
                    <div class="term-kv">
                        <span class="term-kv-label">Email</span>
                        <a class="term-link" href="mailto:parkarspandan@gmail.com">parkarspandan@gmail.com</a>
                        <span class="term-kv-label">Phone</span>
                        <span>+91 85915 63103</span>
                        <span class="term-kv-label">GitHub</span>
                        <a class="term-link" href="https://github.com/s-parkar" target="_blank" rel="noopener noreferrer">https://github.com/s-parkar</a>
                    </div>
                </div>
            `);
        } else {
            this.addOutput('Nice try, but you need root privileges for that!', 'error');
        }
    }

    addOutput(text, className = '') {
        const line = document.createElement('div');
        line.className = `output-line ${className}`;
        line.textContent = text;
        this.output.appendChild(line);
        this.scrollToBottom();
        return line;
    }

    addHtmlOutput(html, className = '') {
        const block = document.createElement('div');
        block.className = `output-line term-rich ${className}`;
        block.innerHTML = html;
        this.output.appendChild(block);
        this.scrollToBottom();
        return block;
    }

    async typeOutput(text, className = '', speed = 30) {
        const line = document.createElement('div');
        line.className = `output-line ${className}`;
        this.output.appendChild(line);

        for (let char of text) {
            line.textContent += char;
            this.scrollToBottom();
            await this.delay(speed);
        }
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    scrollToBottom() {
        this.output.scrollTop = this.output.scrollHeight;
    }
}

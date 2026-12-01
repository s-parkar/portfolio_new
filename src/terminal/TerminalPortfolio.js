import { SnakeGame } from './SnakeGame.js';
import { SpaceInvaders } from './SpaceInvaders.js';
import { TetrisGame } from './TetrisGame.js';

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
        this.addOutput(`guest@spandan:~$ ${command}`, 'command');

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
                this.addOutput('guest@spandan — viewing Spandan Parkar (SWE / Full-Stack / AI-ML) portfolio.', 'highlight');
                break;
            case 'ls':
                this.addOutput('about.txt  skills.dat  projects/  experience.log  education.rec  contact.info  snake.exe  defender.exe  tetris.exe', '');
                break;
            case 'cat':
                if (args[0]) {
                    this.addOutput(`Reading ${args[0]}... Use specific commands like 'about' or 'skills' instead.`, 'info');
                }
                break;
            default:
                this.addOutput(`Command not found: ${cmd}. Type 'help' for available commands.`, 'error');
        }

        this.scrollToBottom();
    }

    cmdGame(gameName) {
        if (!gameName) {
            this.addOutput('Available Games:', 'highlight');
            this.addOutput('  game snake     (Classic Snake)', 'info');
            this.addOutput('  game defender  (Space Invaders)', 'info');
            this.addOutput('  game tetris    (Block Stacking)', 'info');
            this.addOutput('Usage: game [name]', 'highlight');
            return;
        }

        if (gameName === 'snake') {
            this.addOutput('Starting Snake Game... (Arrows to move, ESC to exit)', 'highlight');
            this.launchGame(SnakeGame);
        } else if (gameName === 'defender') {
            this.addOutput('Starting Packet Defender... (Arrows move, SPACE shoot, ESC exit)', 'highlight');
            this.launchGame(SpaceInvaders);
        } else if (gameName === 'tetris') {
            this.addOutput('Starting Tetris... (Arrows move/rotate, SPACE drop, ESC exit)', 'highlight');
            this.launchGame(TetrisGame);
        } else {
            this.addOutput(`Game '${gameName}' not found. Try 'game snake', 'defender', or 'tetris'.`, 'error');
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
        await this.delay(60);
        await this.typeOutput('Loading systems, full-stack & AI-ML modules...', 'info', 8);
        await this.delay(50);
        await this.typeOutput('System ready.\n', 'info', 8);
        await this.delay(80);

        // ASCII Banner
        this.printBanner();

        await this.delay(150);
        this.addOutput('\nWelcome! Commands: about | skills | projects | experience | education | contact | game | help\n', 'highlight');
        this.focusInput();
    }

    printBanner() {
        if (window.innerWidth < 768) {
            // Mobile Banner (Simplified)
            const mobileBanner = `
 █▀▀ █▀▀█ █▀▀█ █▀▀▄ █▀▀▄ █▀▀█ █▀▀▄
 ▀▀█ █░░█ █▄▄█ █░░█ █░░█ █▄▄█ █░░█
 ▀▀▀ █▀▀▀ ▀░░▀ ▀░░▀ ▀▀▀░ ▀░░▀ ▀░░▀

 ┌────────────────────────────────┐
 │ Spandan Parkar | SWE & AI-ML   │
 │ Portfolio Terminal v1.2        │
 └────────────────────────────────┘
`;
            this.addOutput(mobileBanner, 'ascii-art');
        } else {
            // Desktop Banner
            const banner = `
███████╗██████╗  █████╗ ███╗   ██╗██████╗  █████╗ ███╗   ██╗
██╔════╝██╔══██╗██╔══██╗████╗  ██║██╔══██╗██╔══██╗████╗  ██║
███████╗██████╔╝███████║██╔██╗ ██║██║  ██║███████║██╔██╗ ██║
╚════██║██╔═══╝ ██╔══██║██║╚██╗██║██║  ██║██╔══██║██║╚██╗██║
███████║██║     ██║  ██║██║ ╚████║██████╔╝██║  ██║██║ ╚████║
╚══════╝╚═╝     ╚═╝  ╚═╝╚═╝  ╚═══╝╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═══╝

     ┌────────────────────────────────────────────────┐
     │  SPANDAN PARKAR  —  PORTFOLIO TERMINAL v1.2    │
     │  SWE Intern | Full-Stack | AI-ML Systems       │
     │  Kalyan, India  •  github.com/s-parkar         │
     └────────────────────────────────────────────────┘
`;
            this.addOutput(banner, 'ascii-art');
        }
    }

    get isMobile() {
        return window.innerWidth < 768;
    }

    cmdHelp() {
        if (this.isMobile) {
            const help = `
 AVAILABLE COMMANDS
 ──────────────────
 about       - Profile & summary
 skills      - Technical skills
 projects    - Key engineering projects
 experience  - Internship history
 education   - Education & awards
 contact     - Contact details
 game        - Interactive mini-games
 clear       - Clear terminal
 theme       - Switch color theme
 help        - Show this menu
`;
            this.addOutput(help, '');
        } else {
            const help = `
╔══════════════════════════════════════════════════════════════╗
║                    AVAILABLE COMMANDS                        ║
╠══════════════════════════════════════════════════════════════╣
║  about       │  Profile, target roles & engineering focus    ║
║  skills      │  Languages, AI/CV, full-stack & tooling       ║
║  projects    │  Flagship engineering & shipped projects      ║
║  experience  │  Internship experience & impact               ║
║  education   │  Academic background & achievements           ║
║  contact     │  Email, phone, GitHub & live links            ║
║  game        │  Play Terminal Games (Snake/Defender/Tetris)  ║
║  clear       │  Clear the terminal screen                    ║
║  theme       │  Change color (amber/green/white/cyan)        ║
║  help        │  Show this help message                       ║
╚══════════════════════════════════════════════════════════════╝
`;
            this.addOutput(help, '');
        }
    }

    cmdAbout() {
        if (this.isMobile) {
            const about = `
 ABOUT ME
 ────────
 Name:     Spandan Parkar (@s-parkar)
 Target:   SWE Intern / Full-Stack / AI-ML
 Location: Kalyan, Maharashtra, India

 Builder with systems, full-stack &
 applied AI fundamentals:
 • Voice AI + 13-API pipeline (Roam)
 • TensorFlow defect audit (Warehouse)
 • Offline FSK + WebRTC PWA (WayLine)
 • 6-crate Rust RTSP stitching (ikigai)
 • Winner, Ideathon 2026 | SIH Core Team
`;
            this.addOutput(about, '');
        } else {
            const about = `
┌──────────────────────────────────────────────────────────────┐
│                        ABOUT ME                              │
└──────────────────────────────────────────────────────────────┘

  Name:     Spandan Parkar (@s-parkar)
  Target:   SWE Intern / Full-Stack / AI-ML Systems Engineer
  Location: Kalyan, Maharashtra, India

  ─────────────────────────────────────────────────────────────

  Builder with strong systems, full-stack, and applied AI
  fundamentals — shipping production code beyond notebooks:

  • AI & Data Systems: Voice itinerary agent (Roam, 13 keyless
    APIs + Whisper/Llama 3.3) & TensorFlow audit APIs.
  • Low-Level & Edge: 6-crate Rust RTSP stitching (ikigai) and
    ultrasonic Web Audio FSK + WebRTC offline PWA (WayLine).
  • Recognition: Winner, Ideathon 2026 & Smart India Hackathon
    core team member.

  ─────────────────────────────────────────────────────────────
`;
            this.addOutput(about, '');
        }
    }

    cmdSkills() {
        if (this.isMobile) {
            const skills = `
 TECHNICAL SKILLS
 ────────────────
 LANGUAGES
 • Python, SQL, TypeScript, JS, PHP, Rust

 AI & ML
 • Llama 3.3 (Groq), Gemini, Whisper
 • Prompt Engineering, Tool Calling
 • TensorFlow, Scikit-Learn, Pandas, NumPy
 • YOLOv8, PyTorch, OpenCV

 BACKEND & DATA
 • FastAPI, Node.js, Express, REST APIs
 • Async Pipelines, WebSockets
 • PostgreSQL, MySQL, SQLite, LibSQL
 • Supabase

 TOOLS & FRONTEND
 • React, Next.js, Vite, Tailwind, Radix
 • WebRTC, Web Audio (FSK), Three.js
 • Git, GitHub, Docker, Linux, Postman
 • Claude Code, Cursor
`;
            this.addOutput(skills, '');
        } else {
            const skills = `
┌──────────────────────────────────────────────────────────────┐
│                     TECHNICAL SKILLS                         │
└──────────────────────────────────────────────────────────────┘

  LANGUAGES
  ─────────
  Python | SQL | TypeScript | JavaScript | PHP | Rust

  AI & ML
  ───────
  • LLM APIs (Llama 3.3 via Groq, Gemini), Prompt Engineering,
    Tool Calling, Whisper
  • TensorFlow, Scikit-Learn, Pandas, NumPy, YOLOv8, PyTorch,
    OpenCV

  BACKEND & DATA
  ──────────────
  • FastAPI, Node.js, Express, REST APIs, Async Pipelines,
    WebSockets (ws)
  • PostgreSQL, MySQL, SQLite, LibSQL, Supabase

  TOOLS & FRONTEND
  ────────────────
  • React, Next.js, Tailwind CSS, Radix UI, Vite, Three.js,
    WebRTC, Web Audio API (FSK)
  • Git, GitHub, Docker, Linux, Postman, Claude Code, Cursor
`;
            this.addOutput(skills, '');
        }
    }

    cmdProjects() {
        if (this.isMobile) {
            const projects = `
 PROJECTS
 ────────
 [1] ROAM (roam-v2-beta.vercel.app)
  > Voice itinerary planner (Whisper +
    Llama 3.3 tool calling via Groq)
  > FastAPI syncing 13 keyless APIs into
    normalized LibSQL (async pipeline)

 [2] WAREHOUSE VISION
  > FastAPI inference service for
    TensorFlow defect-detection model
  > Single/batch APIs, SQLite audit log
    & React defect analytics dashboard

 [3] DENTRACK (dentrack-ten.vercel.app)
  > Clinic ops (Next.js, TS, Express,
    Radix UI) with validated REST APIs

 [4] WAYLINE (WayLine-MajorProject)
  > Offline P2P PWA: WebRTC DataChannels
    + FSK acoustic modem (Web Audio API)

 [5] IKIGAI (s-parkar/ikigai)
  > 6-crate Rust RTSP stitching (<30ms)
    + YOLOv8 Kalman virtual PTZ (1080p)

 [6] ATTEND-AI
  > WebSockets, SQLite audit trails &
    Docker multi-container services

 [7] SPANDAN.SYS (portfolio_new)
  > Three.js 3D CRT terminal + games
`;
            this.addOutput(projects, '');
        } else {
            const projects = `
┌──────────────────────────────────────────────────────────────┐
│                       PROJECTS                               │
└──────────────────────────────────────────────────────────────┘

  [01] ROAM — Voice AI & Open-Data Travel Engine
  ──────────────────────────────────────────────────────────────
  > Voice itinerary planner: Whisper STT + Llama 3.3 (via Groq)
    tool calling over a normalized LibSQL store
  > FastAPI async ingestion syncing 13 keyless open-data APIs
    (OSM Overpass, Wikidata, Wikipedia, Wikimedia Commons)
  > Tech: Python, FastAPI, Whisper, Llama 3.3, LibSQL, Next.js
  > Live: https://roam-v2-beta.vercel.app

  [02] WAREHOUSE VISION — Defect Detection & Audit Platform
  ──────────────────────────────────────────────────────────────
  > FastAPI inference service for a TensorFlow defect-detection
    model with single and batch prediction endpoints
  > Logged every request to SQLite for auditing + React defect
    analytics dashboard
  > Tech: Python, TensorFlow, FastAPI, SQLite, React

  [03] DENTRACK — Clinic Management System
  ──────────────────────────────────────────────────────────────
  > Patient records, treatment workflows & scheduling with modular
    Express REST endpoints, validated forms & client caching
  > Tech: Next.js, TypeScript, Express, Radix UI
  > Live: https://dentrack-ten.vercel.app

  [04] WAYLINE — Offline Emergency Acoustic & Mesh PWA
  ──────────────────────────────────────────────────────────────
  > Offline-first PWA for P2P messaging via WebRTC DataChannels
    & ultrasonic FSK acoustic modem (Web Audio API, speaker/mic)
  > Tech: React, TypeScript, WebRTC, Web Audio API, Node.js (ws)

  [05] IKIGAI — Autonomous Sports Broadcasting (s-parkar/ikigai)
  ──────────────────────────────────────────────────────────────
  > 6-crate Rust + Python engine stitching dual RTSP feeds into
    a 1080p panorama (<30ms) with homography & YOLOv8 Kalman PTZ
  > Tech: Rust (6 crates), Python 3.11, YOLOv8, PyTorch, OpenCV

  [06] ATTEND-AI & [07] SPANDAN.SYS (portfolio_new)
  ──────────────────────────────────────────────────────────────
  > Attend-Ai: WebSockets, SQLite audit trails, Docker services
  > SPANDAN.SYS: Three.js CRT terminal (this live portfolio)
`;
            this.addOutput(projects, '');
        }
    }

    cmdExperience() {
        if (this.isMobile) {
            const experience = `
 WORK EXPERIENCE
 ───────────────
 AI-ML VIRTUAL INTERN
 Google (via EduSkills)
 Dec 2025 - Jan 2026
 • Benchmarked model-serving pipelines
   & audited API schemas under load
 • Preprocessed datasets (TensorFlow &
   Scikit-Learn) + regression fixtures
   and documented data contracts

 WEB DEVELOPMENT INTERN
 V2V EdTech | Jun 2023 - Aug 2023
 • Built PHP & MySQL modules, lifting
   data & query efficiency by 20%
`;
            this.addOutput(experience, '');
        } else {
            const experience = `
┌──────────────────────────────────────────────────────────────┐
│                    WORK EXPERIENCE                           │
└──────────────────────────────────────────────────────────────┘

  ┌────────────────────────────────────────────────────────────┐
  │ AI-ML VIRTUAL INTERN                                       │
  │ Google (via EduSkills) | Dec 2025 – Jan 2026               │
  ├────────────────────────────────────────────────────────────┤
  │ • Benchmarked model-serving pipelines and audited API      │
  │   response schemas under simulated load                    │
  │ • Preprocessed structured datasets with TensorFlow and     │
  │   Scikit-Learn for evaluation workflows; wrote test        │
  │   fixtures and documented data contracts                   │
  └────────────────────────────────────────────────────────────┘

  ┌────────────────────────────────────────────────────────────┐
  │ WEB DEVELOPMENT INTERN                                     │
  │ V2V EdTech | Jun 2023 – Aug 2023                           │
  ├────────────────────────────────────────────────────────────┤
  │ • Built PHP and MySQL modules, improving data handling     │
  │   and query efficiency by 20%                              │
  └────────────────────────────────────────────────────────────┘
`;
            this.addOutput(experience, '');
        }
    }

    cmdEducation() {
        if (this.isMobile) {
            const education = `
 EDUCATION & ACHIEVEMENTS
 ────────────────────────
 B.TECH, INFORMATION TECHNOLOGY
 Shah & Anchor Kutchhi Engineering
 College, Mumbai | 2024 - 2027

 DIPLOMA, COMPUTER ENGINEERING
 Government Polytechnic, Thane
 2021 - 2024 | Score: 90.00%

 ACHIEVEMENTS
 • Winner, Ideathon 2026
 • Smart India Hackathon: core team
   member (prototype & documentation)
`;
            this.addOutput(education, '');
        } else {
            const education = `
┌──────────────────────────────────────────────────────────────┐
│                 EDUCATION & ACHIEVEMENTS                     │
└──────────────────────────────────────────────────────────────┘

  B.TECH, INFORMATION TECHNOLOGY
  ─────────────────────────────────────────────────────────────
  Shah & Anchor Kutchhi Engineering College | Mumbai, MH
  2024 – 2027

  DIPLOMA, COMPUTER ENGINEERING
  ─────────────────────────────────────────────────────────────
  Government Polytechnic | Thane, MH
  2021 – 2024 | Percentage: 90.00%

  ─────────────────────────────────────────────────────────────

  ACHIEVEMENTS
  ────────────
  • Winner, Ideathon 2026
  • Smart India Hackathon: core team member; built prototype
    and wrote project documentation
`;
            this.addOutput(education, '');
        }
    }

    cmdContact() {
        if (this.isMobile) {
            const contact = `
 CONTACT INFO
 ────────────
 EMAIL:    parkarspandan@gmail.com
 PHONE:    +91 85915 63103
 LOCATION: Kalyan, Maharashtra, India
 GITHUB:   github.com/s-parkar
 WEB:      portfolio-new-eight-smoky
           .vercel.app
`;
            this.addOutput(contact, '');
        } else {
            const contact = `
┌──────────────────────────────────────────────────────────────┐
│                    CONTACT INFO                              │
└──────────────────────────────────────────────────────────────┘

  EMAIL
     parkarspandan@gmail.com

  PHONE
     +91 85915 63103

  LOCATION
     Kalyan, Maharashtra, India

  GITHUB
     https://github.com/s-parkar

  LIVE PORTFOLIO
     https://portfolio-new-eight-smoky.vercel.app
`;
            this.addOutput(contact, '');
        }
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
            this.addOutput(`
╔══════════════════════════════════════════════════════════════╗
║  SPANDAN PARKAR — OPEN TO SWE / FULL-STACK / AI-ML ROLES     ║
╠══════════════════════════════════════════════════════════════╣
║  Email:   parkarspandan@gmail.com                            ║
║  Phone:   +91 85915 63103                                    ║
║  GitHub:  https://github.com/s-parkar                        ║
╚══════════════════════════════════════════════════════════════╝
`, 'highlight');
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

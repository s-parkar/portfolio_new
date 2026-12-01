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
        await this.typeOutput('Initializing SPANDAN.SYS...', 'info', 10);
        await this.delay(100);
        await this.typeOutput('Loading systems, full-stack & AI-ML modules...', 'info', 10);
        await this.delay(50);
        await this.typeOutput('Mounting portfolio & repository index...', 'info', 10);
        await this.delay(50);
        await this.typeOutput('System ready.\n', 'info', 10);
        await this.delay(100);

        // ASCII Banner
        this.printBanner();

        await this.delay(200);
        this.addOutput('\nWelcome! Type "help" to see available commands.\n', 'highlight');
        this.focusInput();
    }

    printBanner() {
        if (window.innerWidth < 768) {
            // Mobile Banner (Simplified)
            const mobileBanner = `
  █▀▀ █▀▀█ █▀▀█ █▀▀▄ █▀▀▄ █▀▀█ █▀▀▄
  ▀▀█ █░░█ █▄▄█ █░░█ █░░█ █▄▄█ █░░█
  ▀▀▀ █▀▀▀ ▀░░▀ ▀░░▀ ▀▀▀░ ▀░░▀ ▀░░▀
  
  ┌──────────────────────────────────┐
  │  Spandan Parkar | SWE & AI-ML    │
  │  Portfolio Terminal v1.2         │
  └──────────────────────────────────┘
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
                                                              
       ┌───────────────────────────────────────────────┐
       │  SPANDAN PARKAR — PORTFOLIO TERMINAL v1.2     │
       │  SWE Intern | Full-Stack | AI-ML Systems      │
       │  Type 'help' for available commands           │
       └───────────────────────────────────────────────┘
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
 • 6-crate Rust RTSP stitching & YOLOv8
 • Ultrasonic FSK & WebRTC offline PWA
 • FastAPI, Next.js, Docker & WebSockets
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

  • Systems & CV: 6-crate Rust RTSP panoramic stitching engine
    (ikigai) and ultrasonic Web Audio FSK modem (WayLine).
  • Full-Stack & Data: 14-API async FastAPI/LibSQL pipelines
    (Roam), TensorFlow audit services, Next.js & Docker apps.
  • Agent-First & Recognition: AGENTS.md/CLAUDE.md workflows,
    Winner Ideathon 2026, Smart India Hackathon core member.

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
 • Rust, Python, TypeScript, JS, SQL, PHP

 BACKEND & DATA
 • FastAPI, Node.js, Express, REST APIs
 • WebSockets, PostgreSQL, MySQL
 • SQLite, LibSQL, Supabase

 FRONTEND
 • Next.js, React, Tailwind, Radix UI
 • Vite, Three.js, PWA / IndexedDB

 AI / CV & SYSTEMS
 • YOLOv8, PyTorch, TensorFlow, OpenCV
 • FFmpeg/RTSP, WebRTC, Web Audio (FSK)
 • Whisper, Llama 3.3 (Groq)

 TOOLS & WORKFLOW
 • Git, GitHub, Docker, Linux, Postman
 • Claude Code, Cursor, AGENTS.md
`;
            this.addOutput(skills, '');
        } else {
            const skills = `
┌──────────────────────────────────────────────────────────────┐
│                     TECHNICAL SKILLS                         │
└──────────────────────────────────────────────────────────────┘

  LANGUAGES
  ─────────
  Rust | Python | TypeScript | JavaScript | SQL | PHP

  BACKEND & DATA
  ──────────────
  • FastAPI, Node.js, Express, REST APIs, WebSockets (ws)
  • PostgreSQL, MySQL, SQLite, LibSQL, Supabase

  FRONTEND
  ────────
  • Next.js, React (19), Tailwind CSS, Radix UI
  • Vite, Three.js, Service Workers (PWA), IndexedDB

  AI / CV & SYSTEMS
  ─────────────────
  • Ultralytics YOLOv8, PyTorch, TensorFlow, OpenCV, NumPy
  • FFmpeg/RTSP, Homography, Kalman Virtual PTZ, Whisper, Groq
  • Web Audio API (18-20kHz FSK Modem), WebRTC DataChannels

  TOOLS & WORKFLOW
  ────────────────
  • Git, GitHub, Docker (Multi-Container), Linux, Postman
  • Claude Code, Cursor, AGENTS.md, CLAUDE.md, Test Fixtures
`;
            this.addOutput(skills, '');
        }
    }

    cmdProjects() {
        if (this.isMobile) {
            const projects = `
 PROJECTS
 ────────
 [1] IKIGAI (s-parkar/ikigai)
  > 6-crate Rust RTSP stitching (<30ms)
    + YOLOv8 Kalman virtual PTZ (1080p)

 [2] WAYLINE (WayLine-MajorProject)
  > Offline disaster PWA: WebRTC mesh +
    18-20kHz FSK audio modem (React/TS)

 [3] ROAM
  > FastAPI syncing 14 open-data APIs
    to LibSQL + Whisper/Llama 3.3 voice

 [4] WAREHOUSE VISION
  > FastAPI + TensorFlow inference API
    + SQLite audit log + React dashboard

 [5] DENTRACK
  > Clinic ops (Next.js, TS, Express,
    Radix UI) with validated REST APIs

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

  [01] IKIGAI — Autonomous Sports Broadcasting (s-parkar/ikigai)
  ──────────────────────────────────────────────────────────────
  > 6-crate Rust + Python engine stitching dual RTSP phone feeds
    into a 1080p panoramic stream with sub-30ms latency
  > Homography, multi-band blending, YOLOv8 + Kalman virtual PTZ
  > Tech: Rust, Python 3.11, YOLOv8, PyTorch, OpenCV, FFmpeg

  [02] WAYLINE — Emergency Acoustic & Mesh PWA (WayLine-Major)
  ──────────────────────────────────────────────────────────────
  > Offline-first disaster PWA with zero internet or cellular
  > 18-20kHz FSK acoustic modem (Web Audio API), WebRTC mesh,
    QR handshake, IndexedDB & Node.js ws signaling relay
  > Tech: React 19, TypeScript 5.7, Vite, Tailwind, WebRTC

  [03] ROAM — Voice AI & Open-Data Pipeline
  ──────────────────────────────────────────────────────────────
  > Async FastAPI pipeline syncing 14 open-data APIs (Overpass,
    Wikidata, Wikipedia, Commons) into normalized LibSQL store
  > Voice itinerary planner via Whisper STT & Llama 3.3 tools
  > Tech: FastAPI, LibSQL, Next.js, TypeScript, Groq

  [04] WAREHOUSE VISION — Defect Analytics Platform
  ──────────────────────────────────────────────────────────────
  > FastAPI single & batch inference endpoints with SQLite audit
    logging per request + React analytics dashboard
  > Tech: FastAPI, TensorFlow, SQLite, React

  [05] DENTRACK — Clinic Management System
  ──────────────────────────────────────────────────────────────
  > Patient records, treatment workflows & scheduling with modular
    Express REST endpoints, validated forms & client caching
  > Tech: Next.js, TypeScript, Express, Radix UI

  [06] ATTEND-AI — Real-Time Attendance & Audit Services
  ──────────────────────────────────────────────────────────────
  > WebSockets, SQLite audit trails & Dockerized multi-container
    services

  [07] SPANDAN.SYS — Retro 3D CRT Portfolio (portfolio_new)
  ──────────────────────────────────────────────────────────────
  > Three.js + CSS3D monitor + Snake, Defender & Tetris
  > Live: https://portfolio-new-eight-smoky.vercel.app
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
 • Built regression test fixtures &
   documented service data contracts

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
  │ • Wrote test fixtures to catch regressions and documented  │
  │   data contracts between services                          │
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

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
        // Set up event listeners
        this.input.addEventListener('keydown', (e) => this.handleKeyDown(e));

        // Sync input to display span
        this.input.addEventListener('input', () => this.syncInputDisplay());

        // Focus input on click anywhere
        document.addEventListener('click', () => {
            if (this.isMobile) {
                if (!this.gameMode) this.input.focus();
            } else {
                this.input.focus();
            }
        });

        // Mobile Controls
        this.setupMobileControls();

        // Run boot sequence
        this.bootSequence();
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
                this.addOutput('guest - but you could be my next employer! ;)', 'highlight');
                break;
            case 'ls':
                this.addOutput('about.txt  skills.dat  projects/  experience.log  contact.info  snake.exe  defender.exe', '');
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
        await this.typeOutput('Loading personality modules...', 'info', 10);
        await this.delay(50);
        await this.typeOutput('Mounting portfolio data...', 'info', 10);
        await this.delay(50);
        await this.typeOutput('System ready.\n', 'info', 10);
        await this.delay(100);

        // ASCII Banner
        this.printBanner();

        await this.delay(200);
        this.addOutput('\nWelcome! Type "help" to see available commands.\n', 'highlight');
    }

    printBanner() {
        if (window.innerWidth < 768) {
            // Mobile Banner (Simplified)
            const mobileBanner = `
  █▀▀ █▀▀█ █▀▀█ █▀▀▄ █▀▀▄ █▀▀█ █▀▀▄
  ▀▀█ █░░█ █▄▄█ █░░█ █░░█ █▄▄█ █░░█
  ▀▀▀ █▀▀▀ ▀░░▀ ▀░░▀ ▀▀▀░ ▀░░▀ ▀░░▀
  
  ┌──────────────────────────────────┐
  │  Dev Portfolio Terminal v1.1     │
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
                                                              
          ┌─────────────────────────────────────┐
          │  DEVELOPER PORTFOLIO TERMINAL v1.1  │
          │  Type 'help' for available commands │
          └─────────────────────────────────────┘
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
 about       - Who am I?
 skills      - Technical skills
 projects    - Notable projects
 experience  - Work history
 education   - Academic background
 contact     - Contact info
 game        - Play games
 clear       - Clear screen
 theme       - Change color
 help        - Show this message
`;
            this.addOutput(help, '');
        } else {
            const help = `
╔══════════════════════════════════════════════════════════════╗
║                    AVAILABLE COMMANDS                        ║
╠══════════════════════════════════════════════════════════════╣
║  about       │  Who am I? Personal introduction              ║
║  skills      │  Technical skills & proficiency levels        ║
║  projects    │  Portfolio of notable projects                ║
║  experience  │  Professional work history                    ║
║  education   │  Academic background                          ║
║  contact     │  How to reach me                              ║
║  game        │  Play Terminal Games (Snake/Defender/Tetris)  ║
║  clear       │  Clear the terminal screen                    ║
║  theme       │  Change color (green/amber/white/cyan)        ║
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

 Builder focused on low-level systems
 (Rust, CV), distributed web apps
 (WebRTC, WebSockets, Docker), and
 agent-first engineering workflows.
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
  fundamentals — shipping real systems beyond notebooks:

  • Low-level systems & CV: 6-crate Rust RTSP stitching engine
    and ultrasonic acoustic transmission via Web Audio API.
  • Production web & distributed apps: 14-API data pipelines,
    WebRTC mesh, WebSockets, SQLite trails, Docker services.
  • Agent-first workflows: AGENTS.md specs & strict test suites.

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
 • Rust, Python 3.11, TypeScript, JS

 SYSTEMS & AI / CV
 • YOLOv8, PyTorch, OpenCV, FFmpeg
 • RTSP, Kalman Filter, Homography
 • Web Audio API (FSK), WebRTC

 WEB & INFRA
 • React 19, Vite, Tailwind, Three.js
 • Node.js, WebSockets (ws), PWA
 • Docker, SQLite, IndexedDB, Git
`;
            this.addOutput(skills, '');
        } else {
            const skills = `
┌──────────────────────────────────────────────────────────────┐
│                     TECHNICAL SKILLS                         │
└──────────────────────────────────────────────────────────────┘

  LANGUAGES
  ─────────
  Rust | Python 3.11 | TypeScript | JavaScript

  SYSTEMS, CV & PROTOCOLS
  ───────────────────────
  • Ultralytics YOLOv8, PyTorch, OpenCV, NumPy, FFmpeg/RTSP
  • Homography, Multi-Band Blending, Kalman Virtual PTZ
  • Web Audio API (18-20kHz FSK Modem), WebRTC DataChannels

  FRONTEND & BACKEND
  ──────────────────
  • React 19, Vite, Tailwind CSS, Three.js, CustomTkinter
  • Node.js, WebSockets (ws), Service Workers, IndexedDB

  INFRASTRUCTURE & WORKFLOW
  ─────────────────────────
  • Docker (Multi-Container), SQLite, Git
  • Agent Specs (AGENTS.md, CLAUDE.md) & Test Fixtures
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
  > Autonomous Sports Broadcasting
  > 6-crate Rust RTSP stitching (<30ms)
    + YOLOv8 Kalman virtual PTZ

 [2] WAYLINE (WayLine-MajorProject)
  > Offline Disaster Mesh PWA
  > Ultrasonic FSK (18-20kHz) + WebRTC
    + React 19, TS, Node ws relay

 [3] ROAM
  > 14 open-data APIs pipeline
    (zero commercial keys)

 [4] ATTEND-AI
  > WebSockets, SQLite audit trails,
    Docker multi-container services

 [5] SPANDAN.SYS (portfolio_new)
  > Three.js CRT terminal + games
`;
            this.addOutput(projects, '');
        } else {
            const projects = `
┌──────────────────────────────────────────────────────────────┐
│                       PROJECTS                               │
└──────────────────────────────────────────────────────────────┘

  [01] IKIGAI — Autonomous Sports Broadcasting (s-parkar/ikigai)
  ──────────────────────────────────────────────────────────────
  > Dual smartphone RTSP feeds stitched into 1080p panorama
    in a 6-crate Rust workspace with sub-30ms latency
  > YOLOv8 ball tracking + Kalman-filtered virtual PTZ
  > Stack: Rust (6 crates), Python 3.11, PyTorch, OpenCV, FFmpeg

  [02] WAYLINE — Emergency Acoustic & Mesh PWA (WayLine-Major)
  ──────────────────────────────────────────────────────────────
  > Offline-first disaster comms with zero internet/cellular
  > Ultrasonic FSK acoustic modem (18-20kHz Web Audio API),
    WebRTC DataChannels, QR handshake, IndexedDB & ws relay
  > Stack: React 19, TypeScript 5.7, Vite, Tailwind, Node.js

  [03] ROAM — Open-Data Ingestion Pipeline
  ──────────────────────────────────────────────────────────────
  > Cross-references 14 open-data APIs with zero commercial keys

  [04] ATTEND-AI — Distributed Attendance & Audit Platform
  ──────────────────────────────────────────────────────────────
  > Real-time WebSockets, SQLite audit trails, Dockerized
    multi-container services

  [05] SPANDAN.SYS — Retro 3D CRT Portfolio (portfolio_new)
  ──────────────────────────────────────────────────────────────
  > Three.js + CSS3D monitor + Snake, Defender & Tetris
  > Live: https://portfolio-new-eight-smoky.vercel.app

  ──────────────────────────────────────────────────────────────
  Use 'contact' to connect or visit github.com/s-parkar
`;
            this.addOutput(projects, '');
        }
    }

    cmdExperience() {
        if (this.isMobile) {
            const experience = `
 ENGINEERING EXPERIENCE
 ──────────────────────
 TARGET: SWE Intern / Full-Stack / AI-ML

 SYSTEMS & CV (ikigai)
 • 6-crate Rust RTSP stitching engine
 • Sub-30ms homography & blending
 • YOLOv8 + Kalman virtual PTZ

 DISTRIBUTED WEB (WayLine/Roam/Attend)
 • Web Audio FSK modem & WebRTC mesh
 • 14-API ingestion pipeline (Roam)
 • WebSockets + SQLite + Docker

 AGENT-FIRST WORKFLOWS
 • AGENTS.md / CLAUDE.md specs & tests
`;
            this.addOutput(experience, '');
        } else {
            const experience = `
┌──────────────────────────────────────────────────────────────┐
│                  ENGINEERING EXPERIENCE                      │
└──────────────────────────────────────────────────────────────┘

  Targeting: Software Engineering Intern / Full-Stack / AI-ML

  ┌────────────────────────────────────────────────────────────┐
  │ SYSTEMS & COMPUTER VISION  (ikigai)                        │
  ├────────────────────────────────────────────────────────────┤
  │ • Architected 6-crate Rust + Python broadcasting engine    │
  │ • Synced & stitched dual RTSP streams at 1080p (<30ms)     │
  │ • Implemented homography, multi-band blending & YOLOv8 PTZ │
  └────────────────────────────────────────────────────────────┘

  ┌────────────────────────────────────────────────────────────┐
  │ OFFLINE-FIRST & DISTRIBUTED WEB  (WayLine, Roam, Attend-Ai)│
  ├────────────────────────────────────────────────────────────┤
  │ • Built 18-20kHz FSK acoustic modem + WebRTC mesh PWA      │
  │ • Cross-referenced 14 open-data APIs without paid keys     │
  │ • Shipped WebSockets, SQLite audit logs & Docker services  │
  └────────────────────────────────────────────────────────────┘

  ┌────────────────────────────────────────────────────────────┐
  │ AGENT-FIRST ENGINEERING                                    │
  ├────────────────────────────────────────────────────────────┤
  │ • Structured AGENTS.md / CLAUDE.md specs & test fixtures   │
  └────────────────────────────────────────────────────────────┘
`;
            this.addOutput(experience, '');
        }
    }

    cmdEducation() {
        if (this.isMobile) {
            const education = `
 EDUCATION
 ─────────
 B.TECH IN INFORMATION TECHNOLOGY
 Shah & Anchor Kutchhi Engineering
 College | 2024 - 2027

 DIPLOMA IN COMPUTER ENGINEERING
 Government Polytechnic Thane
 2021 - 2024 | Score: 90.00%
`;
            this.addOutput(education, '');
        } else {
            const education = `
┌──────────────────────────────────────────────────────────────┐
│                      EDUCATION                               │
└──────────────────────────────────────────────────────────────┘

  B.TECH IN INFORMATION TECHNOLOGY
  ─────────────────────────────────────────────────────────────
  Shah & Anchor Kutchhi Engineering College
  2024 – 2027

  DIPLOMA IN COMPUTER ENGINEERING
  ─────────────────────────────────────────────────────────────
  Government Polytechnic Thane
  2021 – 2024 | Percentage: 90.00%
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
║                                                              ║
║   🎉 CONGRATULATIONS! You've unlocked the secret command!   ║
║                                                              ║
║   I'd love to work with you!                                 ║
║   Let's build something amazing together.                    ║
║                                                              ║
║   Email me: parkarspandan@gmail.com                          ║
║                                                              ║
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

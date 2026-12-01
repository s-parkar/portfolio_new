/**
 * Shared CRT game container with HUD bar, stage area, overlay, and controls footer.
 */
export function createGameShell(output, { title, controlsHint, width, height }) {
    const root = document.createElement('div');
    root.className = 'game-shell';

    const hud = document.createElement('div');
    hud.className = 'game-hud';

    const titleEl = document.createElement('span');
    titleEl.className = 'game-title';
    titleEl.textContent = title;

    const scoreEl = document.createElement('span');
    scoreEl.className = 'game-score';
    scoreEl.textContent = 'SCORE: 0';

    hud.append(titleEl, scoreEl);

    const stage = document.createElement('div');
    stage.className = 'game-stage';

    let canvas = null;
    let ctx = null;
    if (width && height) {
        canvas = document.createElement('canvas');
        canvas.className = 'game-canvas';
        canvas.width = width;
        canvas.height = height;
        ctx = canvas.getContext('2d');
        stage.appendChild(canvas);
    }

    const overlay = document.createElement('div');
    overlay.className = 'game-overlay';
    overlay.hidden = true;

    const overlayTitle = document.createElement('div');
    overlayTitle.className = 'game-overlay-title';

    const overlaySub = document.createElement('div');
    overlaySub.className = 'game-overlay-sub';

    overlay.append(overlayTitle, overlaySub);
    stage.appendChild(overlay);

    const footer = document.createElement('div');
    footer.className = 'game-footer';
    footer.textContent = controlsHint;

    root.append(hud, stage, footer);
    output.appendChild(root);
    output.scrollTop = output.scrollHeight;

    return {
        root,
        stage,
        canvas,
        ctx,
        setScore(text) {
            scoreEl.textContent = text;
        },
        showOverlay(heading, subtext) {
            overlayTitle.textContent = heading;
            overlaySub.textContent = subtext;
            overlay.hidden = false;
        },
        hideOverlay() {
            overlay.hidden = true;
        },
        destroy() {
            root.remove();
        }
    };
}

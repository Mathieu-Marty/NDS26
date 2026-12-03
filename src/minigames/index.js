import { ui } from '../ui.js';
import { audio } from '../audio.js';
import { GAMES as G1 } from './arcade1.js';
import { GAMES as G2 } from './arcade2.js';

const GAMES = { ...G1, ...G2 };
export const MINIGAME_TITLES = Object.fromEntries(Object.entries(GAMES).map(([k, g]) => [k, g.title]));

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'fire',
};

// Ouvre un mini-jeu en plein écran. cb(true) si gagné (ou passé après 2 échecs), cb(false) si on quitte.
export function openMinigame(id, cb) {
  const game = GAMES[id];
  const scr = ui.el('section', { id: 'minigame', class: 'screen', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'mgTitle' });
  scr.innerHTML = `<div class="mgbox"><h2 id="mgTitle">${ui.esc(game.title)}</h2>
    <p class="mgrules">${ui.esc(game.rules)}</p>
    <canvas width="480" height="480" aria-label="${ui.esc(game.title)}"></canvas>
    <p class="mgstatus" id="mgStatus" aria-live="polite"></p>
    <p class="mgkeys">Flèches ou ZQSD · Espace · Échap : quitter</p></div>`;
  ui.root.append(scr);
  const canvas = scr.querySelector('canvas'), g = canvas.getContext('2d'), status = scr.querySelector('#mgStatus');
  const input = { left: false, right: false, up: false, down: false, fire: false, pressed: new Set() };
  let state = 'play', fails = 0, inst = null, raf = 0, last = performance.now();

  function start() {
    state = 'play'; status.textContent = '';
    inst = game.create({ W: 480, H: 480, win, lose, sfx: (n) => audio.sfx(n) });
  }
  function win() { if (state !== 'play') return; state = 'won'; audio.sfx('win'); status.textContent = 'Gagné ! Entrée : récupérer la disquette.'; }
  function lose() {
    if (state !== 'play') return;
    state = 'lost'; fails++; audio.sfx('hit');
    status.textContent = 'Perdu. Entrée : réessayer · Échap : quitter' + (fails >= 2 ? ' · P : passer (M.A.R.I.A.N.N.E. vous juge conforme par pitié)' : '');
  }
  function close(result) {
    cancelAnimationFrame(raf);
    removeEventListener('keydown', onDown, true); removeEventListener('keyup', onUp, true);
    scr.remove(); cb(result);
  }
  function onDown(e) {
    e.preventDefault(); e.stopPropagation();
    if (e.key === 'Escape') { close(false); return; }
    if (state === 'won' && e.key === 'Enter') { close(true); return; }
    if (state === 'lost' && e.key === 'Enter') { start(); return; }
    if (state === 'lost' && fails >= 2 && e.code === 'KeyP') { close(true); return; }
    const k = KEYMAP[e.code]; if (!k) return;
    if (!input[k]) input.pressed.add(k);
    input[k] = true;
  }
  function onUp(e) { const k = KEYMAP[e.code]; if (k) input[k] = false; e.stopPropagation(); }
  addEventListener('keydown', onDown, true); addEventListener('keyup', onUp, true);

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    if (state === 'play') inst.update(dt, input);
    input.pressed.clear();
    g.fillStyle = '#06080f'; g.fillRect(0, 0, 480, 480);
    inst.draw(g);
    if (state !== 'play') {
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, 190, 480, 100);
      g.fillStyle = state === 'won' ? '#39ff6a' : '#ff5e5b'; g.font = 'bold 34px system-ui, sans-serif'; g.textAlign = 'center';
      g.fillText(state === 'won' ? 'GAGNÉ !' : 'PERDU', 240, 240);
      g.font = '16px system-ui, sans-serif'; g.fillStyle = '#fff';
      g.fillText(state === 'won' ? 'Entrée pour continuer' : 'Entrée pour réessayer', 240, 270);
      g.textAlign = 'left';
    }
    raf = requestAnimationFrame(frame);
  }
  start();
  if (import.meta.env.DEV) window.__mg = { win: () => win(), lose: () => lose() };
  raf = requestAnimationFrame(frame);
}

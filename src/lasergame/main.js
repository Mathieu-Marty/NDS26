import './style.css';
import { Game, DURATION } from './game.js';
import { createRenderer } from './render.js';
import { ITEMS } from './data/effects.js';
import { audio } from '../audio.js';
import { getLeaderboard, postScore, BOARDS } from '../shared/api.js';
import { dailySeed, randomSeed } from '../shared/rng.js';

const params = new URLSearchParams(location.search);
const EMBED = params.has('embed');
const MUSEUM = params.get('mode') === 'museum';
const ui = document.getElementById('lgui');
const renderer = createRenderer(document.getElementById('lg'));
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* bloqué */ } } };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let pseudo = params.get('pseudo') || store.get('lg-pseudo') || '';
let game = null, screen = 'menu', modeId = 'solo', board = 'score', boardMode = '';

const MODES = {
  solo: { label: 'Solo contre-la-montre', desc: '3 minutes pour sortir', opts: () => ({ seed: randomSeed() }) },
  daily: { label: 'Seed du jour', desc: 'même carte pour tous aujourd’hui', opts: () => ({ seed: dailySeed() }) },
  kafka: { label: 'Mode Kafka', desc: 'portes identiques, mutations / 10 s', opts: () => ({ seed: randomSeed(), kafka: true }) },
  bots: { label: 'Agents de conformité', desc: '3 bots te traquent', opts: () => ({ seed: randomSeed(), bots: 3 }) },
  duel: { label: 'Duel local', desc: 'ZQSD+Espace contre flèches+Entrée', opts: () => ({ seed: randomSeed(), players: 2 }) },
  museum: { label: 'Test de Conformité n°2031', desc: '', opts: () => ({ seed: randomSeed() }) },
};

// --- Entrées
const keys = new Set(), hits = new Set();
let mouse = null;
const P1 = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'Digit1', 'Digit2', 'Digit3'];
const P2 = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Digit8', 'Digit9', 'Digit0'];
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') { e.preventDefault(); start(modeId); } return; }
  audio.init();
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code) && screen === 'play') e.preventDefault();
  if (!e.repeat) hits.add(e.code);
  keys.add(e.code);
  if (screen === 'play' && game && !e.repeat) {
    const duel = game.players.length > 1;
    if (P1.includes(e.code) || (!duel && P2.slice(0, 4).includes(e.code))) game.players[0].inputs++;
    else if (duel && P2.includes(e.code)) game.players[1].inputs++;
  }
  if (e.key === 'Escape') { e.preventDefault(); if (screen === 'play') pause(); else if (screen === 'pause') resume(); }
  else if (e.key === 'Enter' && screen === 'menu' && document.activeElement === document.body) start(modeId);
  else if (e.key === 'Enter' && screen === 'end') endAction();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); if (screen === 'play') pause(); });
const lg = document.getElementById('lg');
lg.addEventListener('pointerdown', (e) => { if (screen !== 'play') return; mouse = renderer.toTile(e.clientX, e.clientY); game.players[0].inputs++; });

function controls() {
  const has = (c) => keys.has(c), hit = (c) => { const h = hits.has(c); hits.delete(c); return h; };
  const duel = game.players.length > 1;
  const ax = (pos, neg) => (pos.some(has) ? 1 : 0) - (neg.some(has) ? 1 : 0);
  const c1 = {
    mx: ax(['KeyD', ...(duel ? [] : ['ArrowRight'])], ['KeyA', ...(duel ? [] : ['ArrowLeft'])]),
    my: ax(['KeyS', ...(duel ? [] : ['ArrowDown'])], ['KeyW', ...(duel ? [] : ['ArrowUp'])]),
    shoot: has('Space') || hit('Space') || !!mouse, aim: mouse, use: [hit('Digit1'), hit('Digit2'), hit('Digit3')],
  };
  mouse = null;
  const c2 = duel ? { mx: ax(['ArrowRight'], ['ArrowLeft']), my: ax(['ArrowDown'], ['ArrowUp']), shoot: has('Enter') || hit('Enter'), use: [hit('Digit8'), hit('Digit9'), hit('Digit0')] } : null;
  return [c1, c2];
}

// --- Écrans
function panel(html) { ui.innerHTML = `<div class="panel">${html}</div>`; return ui.firstChild; }

function menu() {
  screen = 'menu';
  if (MUSEUM) {
    panel(`<div class="card"><h1>TEST DE CONFORMITÉ n°2031</h1>
      <p class="rules">Trouve la sortie. Les portes mentent. Tire sur les murs… ou pas.</p>
      <p>Déplacement <span class="kbd">ZQSD / WASD / flèches</span> · Tir <span class="kbd">Espace</span> ou clic · Accessoires <span class="kbd">1 2 3</span> · Pause <span class="kbd">Échap</span></p>
      <p>3 minutes. La sortie est le carré ambre. Les murs cachent parfois des raccourcis.</p>
      <button id="go" class="on">Commencer (Entrée)</button></div>`);
    ui.querySelector('#go').onclick = () => start('museum');
    ui.querySelector('#go').focus();
    modeId = 'museum';
    return;
  }
  panel(`<div class="card"><h1>LE LABYRINTHE DES PORTES</h1>
    <p>Test de Conformité n°2031 de M.A.R.I.A.N.N.E. · Lasergame Evolution · Nuit de l’Info 2026</p>
    <p class="rules">Trouve la sortie. Les portes mentent. Tire sur les murs… ou pas.</p>
    <label>Pseudo : <input id="pseudo" maxlength="16" value="${esc(pseudo)}" placeholder="3 à 16 caractères" /></label>
    <h2>Modes</h2><div class="modes">${Object.entries(MODES).filter(([k]) => k !== 'museum').map(([k, m]) =>
      `<button data-mode="${k}" class="${k === modeId ? 'on' : ''}">${m.label}<small>${m.desc}</small></button>`).join('')}</div>
    <p>Contrôles : <span class="kbd">ZQSD / WASD / flèches</span> · tir <span class="kbd">Espace</span> ou clic · accessoires <span class="kbd">1 2 3</span> · pause <span class="kbd">Échap</span></p>
    <h2>Classements</h2><div class="tabs" id="boards">${Object.entries(BOARDS).map(([k, b]) => `<button data-board="${k}" class="${k === board ? 'on' : ''}">${b.label}</button>`).join('')}</div>
    <div class="tabs" id="bmodes">${[['', 'Tous'], ['solo', 'Solo'], ['daily', 'Seed du jour'], ['kafka', 'Kafka'], ['bots', 'Bots'], ['duel', 'Duel'], ['museum', 'Musée']].map(([k, l]) => `<button data-bmode="${k}" class="${k === boardMode ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div id="table">Chargement…</div>
    <p><small>Bande-son générée par code (Web Audio). Classements locaux si aucun serveur n’est disponible.</small></p></div>`);
  ui.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => start(b.dataset.mode)));
  ui.querySelectorAll('[data-board]').forEach((b) => (b.onclick = () => { board = b.dataset.board; menu(); }));
  ui.querySelectorAll('[data-bmode]').forEach((b) => (b.onclick = () => { boardMode = b.dataset.bmode; menu(); }));
  ui.querySelector('#pseudo').oninput = (e) => { pseudo = e.target.value.trim(); store.set('lg-pseudo', pseudo); };
  drawTable();
  ui.querySelector(`[data-mode="${modeId}"]`).focus();
}

async function drawTable() {
  const seed = boardMode === 'daily' ? dailySeed() : '';
  const rows = await getLeaderboard(board, boardMode, seed, 10);
  const val = (s) => ({ score: s.score + ' pts', time: s.exited ? s.time + ' s' : '—', doors: s.doors, accuracy: (s.shots ? Math.round((s.hits / s.shots) * 100) : 0) + ' %', inputs: s.exited ? s.inputs : '—', shame: s.maluses + ' malus' }[board]);
  const el = ui.querySelector('#table'); if (!el) return;
  el.innerHTML = rows.length ? `<table><tr><th>#</th><th>Pseudo</th><th>${BOARDS[board].label}</th><th>Mode</th></tr>${rows.map((s, i) => `<tr><td>${i + 1}</td><td>${esc(s.pseudo)}</td><td>${val(s)}</td><td>${esc(s.mode)}</td></tr>`).join('')}</table>` : 'Aucune partie. Soyez le premier citoyen évalué.';
}

function start(id) {
  modeId = id;
  const name = (pseudo || '').trim();
  const pseudos = [name.length >= 3 ? name.slice(0, 16) : 'Anonyme', 'Joueur 2'];
  game = new Game({ mode: id, pseudos, ...MODES[id].opts(), hooks: { sfx: (n) => audio.sfx(n), message, end: finished } });
  screen = 'play';
  ui.innerHTML = '<div id="hud" role="status"></div><div id="mods"></div><div id="msg" aria-live="polite"></div><div id="items"></div>';
  audio.init(); audio.setStyle('darkwave');
  document.activeElement && document.activeElement.blur && document.activeElement.blur();
  message('Trouve la sortie. Les portes mentent.', '#ffb000');
}

function pause() {
  screen = 'pause';
  const p = panel(`<div class="card"><h1>PAUSE</h1><button id="res" class="on">Reprendre (Échap)</button> <button id="quit">Abandonner</button></div>`);
  p.querySelector('#res').onclick = resume; p.querySelector('#quit').onclick = () => { screen = 'play'; game.end(); };
  p.querySelector('#res').focus();
}
function resume() { screen = 'play'; ui.querySelector('.panel')?.remove(); }

let msgT = 0;
function message(text, color = '#39ff6a') {
  const el = document.getElementById('msg'); if (!el) return;
  el.textContent = text; el.style.color = color; msgT = 2.6;
}

let lastResults = null;
function finished(results) {
  lastResults = results;
  results.forEach((r) => { if (r.pseudo !== 'Joueur 2' || results.length > 1) postScore(r); });
  setTimeout(() => showEnd(results), 700);
}

function showEnd(results) {
  screen = 'end';
  const r = results[0];
  const winner = results.length > 1 ? (results.find((x) => x.exited) || [...results].sort((a, b) => b.score - a.score)[0]).pseudo : null;
  const stat = (label, v) => `<div>${label} : <b data-count="${v}">0</b></div>`;
  const p = panel(`<div class="card"><h1>${r.exited ? 'SORTIE TROUVÉE' : 'TEMPS ÉCOULÉ'}</h1>
    ${winner ? `<p class="rules">Vainqueur : ${esc(winner)}</p>` : `<p class="rules">${r.exited ? 'Prénom conservé. Pour l’instant.' : 'M.A.R.I.A.N.N.E. vous remercie de votre participation.'}</p>`}
    ${results.map((x) => `<h2>${esc(x.pseudo)}</h2><div class="stats">${stat('Score', x.score)}${stat('Temps (s)', x.time)}${stat('Portes', x.doors)}${stat('Tirs', x.shots)}${stat('Murs détruits', x.hits)}${stat('Inputs', x.inputs)}${stat('Malus', x.maluses)}${stat('Combos', x.combos)}${stat('Distance', x.distance)}</div>`).join('')}
    <button id="again" class="on">${EMBED ? 'Retour au musée (Entrée)' : 'Rejouer (Entrée)'}</button> ${EMBED ? '' : '<button id="menu">Menu</button>'}</div>`);
  p.querySelectorAll('[data-count]').forEach((el) => {
    const target = Number(el.dataset.count); let v = 0;
    const step = () => { v += Math.max(1, Math.ceil(Math.abs(target) / 30)); el.textContent = Math.min(v, Math.abs(target)) * Math.sign(target || 1); if (v < Math.abs(target)) requestAnimationFrame(step); };
    step();
  });
  p.querySelector('#again').onclick = endAction;
  p.querySelector('#menu')?.addEventListener('click', menu);
  p.querySelector('#again').focus();
}

function endAction() {
  if (EMBED) {
    const r = lastResults[0];
    parent.postMessage({ type: 'lasergame:end', exited: r.exited, score: r.score, time: r.time, doors: r.doors }, '*');
    return;
  }
  start(modeId);
}

// --- Boucle
let last = performance.now();
function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  if (game) {
    if (screen === 'play') game.update(dt, controls());
    renderer.draw(game);
    if (screen === 'play') hud(dt);
  }
  requestAnimationFrame(loop);
}

function hud(dt) {
  const g = game, el = document.getElementById('hud'); if (!el) return;
  audio.tempo = 1 + (1 - g.left / DURATION) * 0.45;
  audio.setMusicMute && audio.setMusicMute(!!g.globals.silence);
  el.innerHTML = g.players.map((p) => `<span>${esc(p.pseudo)} <b>${p.mods.nan ? 'NaN' : Math.round(p.score)}</b></span><span>Portes <b>${p.doors}</b></span>`).join('')
    + `<span>Temps <b>${Math.ceil(g.left)} s</b></span>${g.kafka ? '<span>KAFKA</span>' : ''}<span>CGU <b>${Math.ceil(g.cguT)} s</b></span>`;
  const p = g.players[0];
  document.getElementById('mods').innerHTML = Object.entries(p.mods).map(([k, v]) => `${k} ${Math.ceil(v)} s`).join('<br>') + (p.shield ? '<br>RGPD' : '') + (p.sudo ? '<br>sudo' : '');
  document.getElementById('items').innerHTML = p.items.map((id, i) => `<span>${i + 1} · ${ITEMS[id].name}</span>`).join('');
  msgT -= dt; if (msgT <= 0) { const m = document.getElementById('msg'); if (m) m.textContent = ''; }
}

menu();
requestAnimationFrame(loop);
if (import.meta.env.DEV) window.__lg = { get game() { return game; }, start };

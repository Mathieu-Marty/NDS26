import { ROOMS } from './data/rooms.js';
import { settings, setSetting, onSetting } from './settings.js';
import { ui } from './ui.js';

const { el, esc } = ui;

// Applique les réglages visuels globaux (classes body, taille du texte).
export function applyBodySettings() {
  document.body.classList.toggle('contrast', settings.contrast);
  document.body.classList.toggle('reduced', settings.reducedMotion);
  document.documentElement.style.setProperty('--scale', settings.textScale);
}
onSetting(applyBodySettings);
applyBodySettings();

const check = (key, label) => `<label><input type="checkbox" data-key="${key}" ${settings[key] ? 'checked' : ''}/> ${label}</label>`;
const range = (key, label) => `<label>${label} <input type="range" min="0" max="1" step="0.05" data-key="${key}" value="${settings[key]}"/></label>`;

export function openMenu({ onClose, onTextMode }) {
  const scr = el('section', { id: 'menu', class: 'screen', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'menuTitle' });
  scr.innerHTML = `<div class="box"><h2 id="menuTitle">Pause · Accessibilité ♿</h2>
    <fieldset><legend>Visite</legend>
      ${check('autoVisit', 'Mode visite automatique (Espace = étape suivante)')}
      ${check('colorLoss', 'Perte de couleur progressive (souvenirs qui s’effacent)')}
      ${check('calm', 'Mode moins pesant (pas de grésillement, pas de bourdonnement)')}
      <div class="row"><button class="btn ghost" id="textBtn">Ouvrir le mode texte (lecteur d’écran)</button></div>
    </fieldset>
    <fieldset><legend>Son et voix</legend>
      ${check('subtitles', 'Sous-titres')}
      ${check('voice', 'Voix de synthèse (fr-FR)')}
      ${check('mute', 'Couper tout le son')}
      ${range('music', 'Musique')}
      ${range('sfx', 'Effets')}
    </fieldset>
    <fieldset><legend>Affichage</legend>
      ${check('reducedMotion', 'Réduire les animations (pas de wizz, tremblement ni glitch)')}
      ${check('contrast', 'Contraste élevé')}
      <label>Taille du texte <select data-key="textScale">
        ${[1, 1.25, 1.5].map((v) => `<option value="${v}" ${settings.textScale == v ? 'selected' : ''}>${v * 100} %</option>`).join('')}
      </select></label>
      <label>Qualité graphique <select data-key="quality">
        <option value="high" ${settings.quality === 'high' ? 'selected' : ''}>Haute (ombres)</option>
        <option value="low" ${settings.quality === 'low' ? 'selected' : ''}>Basse (PC modestes)</option>
      </select></label>
    </fieldset>
    <p><b>Contrôles :</b> <kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> / <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / flèches · <kbd>Maj</kbd> courir ·
      <kbd>Espace</kbd> sauter · clic-glisser caméra · molette zoom · <kbd>E</kbd> interagir · <kbd>R</kbd> râler · <kbd>G</kbd> guide · <kbd>Tab</kbd> carnet</p>
    <div class="row"><button class="btn" id="resume">Reprendre la visite</button></div></div>`;
  ui.root.append(scr);
  scr.addEventListener('change', (e) => {
    const k = e.target.dataset.key; if (!k) return;
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'range' || k === 'textScale' ? Number(e.target.value) : e.target.value;
    setSetting(k, v);
  });
  scr.addEventListener('input', (e) => { if (e.target.type === 'range') setSetting(e.target.dataset.key, Number(e.target.value)); });
  const close = () => { scr.remove(); onClose(); };
  scr.querySelector('#resume').onclick = close;
  scr.querySelector('#textBtn').onclick = () => { scr.remove(); openTextMode(onClose); onTextMode && onTextMode(); };
  scr.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  scr.querySelector('#resume').focus();
  return close;
}

// Mode texte : tout le musée en HTML lisible au lecteur d'écran, généré depuis rooms.js.
export function openTextMode(onClose = () => {}) {
  const scr = el('section', { id: 'textmode', class: 'screen', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'tmTitle' });
  let html = `<div class="box"><h1 id="tmTitle">MÉMOIRE VIVE — le musée des réussites de l’Humanité (2006 → 2046)</h1>
    <p>Version texte intégrale du musée. Les salles d’après 2026 sont des souvenirs du futur (fiction).</p>
    <button class="btn" id="tmClose">Fermer le mode texte</button>`;
  for (const r of ROOMS) {
    html += `<section><h2>${esc(r.name)} · ${esc(r.years)}${r.fiction ? ' · 🔮 fiction' : ''}</h2>`;
    if (r.intro) html += `<p><i>PIXEL :</i> ${esc(r.intro)}</p>`;
    for (const ex of r.exhibits) {
      html += `<article><h3>${esc(ex.year)} — ${esc(ex.title)}</h3><p>${esc(ex.text)}</p><p><i>${esc(ex.fun)}</i></p>`;
      if (ex.source && ex.source.url) html += `<p>Source : <a href="${esc(ex.source.url)}" target="_blank" rel="noopener">${esc(ex.source.label)}</a></p>`;
      html += '</article>';
    }
    if (r.jukebox) html += `<p><b>${esc(r.jukebox.title)} :</b> ${r.jukebox.lines.map(esc).join(', ')}.</p>`;
    html += '</section>';
  }
  html += '<p><button class="btn" id="tmClose2">Fermer le mode texte</button></p></div>';
  scr.innerHTML = html;
  ui.root.append(scr);
  const close = () => { scr.remove(); onClose(); };
  scr.querySelector('#tmClose').onclick = close;
  scr.querySelector('#tmClose2').onclick = close;
  scr.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  scr.querySelector('#tmTitle').setAttribute('tabindex', '-1');
  scr.querySelector('#tmTitle').focus();
}

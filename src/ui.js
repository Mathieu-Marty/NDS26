import { ROOMS } from './data/rooms.js';
import { settings } from './settings.js';

const root = document.getElementById('ui');
const el = (tag, attrs = {}, html = '') => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.innerHTML = html;
  return e;
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const hud = el('section', { id: 'hud', class: 'box', 'aria-label': 'Carnet de visite' });
const meter = el('div', { id: 'meter', class: 'box', hidden: '' }, 'Indice de Conformité : <b id="meterVal">100</b> %<div class="bar"><div class="fill" style="width:100%"></div></div>');
const hint = el('div', { id: 'hint', class: 'box', hidden: '' });
const subtitle = el('div', { id: 'subtitle', class: 'box', 'aria-live': 'polite', hidden: '' });
const toast = el('div', { id: 'toast', class: 'box', role: 'status', hidden: '' });
const panel = el('div', { id: 'panel', class: 'box', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'panelTitle', hidden: '' });
root.append(hud, meter, hint, subtitle, toast, panel);

export const ui = {
  root, el, esc,
  notebookOpen: false,
  panelOpen: false,
  onPanelClose: null,

  hud({ room, objective, fragments, total, seen }) {
    const r = ROOMS[room];
    const frags = '◆'.repeat(fragments) + '◇'.repeat(total - fragments);
    let html = `<h1>MÉMOIRE VIVE</h1><div class="room">${esc(r.name)}</div><div class="years">${esc(r.years)}</div>`;
    if (r.fiction) html += '<div class="fiction">🔮 Souvenir du futur (fiction)</div>';
    html += `<div class="obj" aria-live="polite">${esc(objective)}</div><div class="frags" aria-label="Disquettes : ${fragments} sur ${total}">${frags}</div>`;
    html += '<div class="keys"><kbd>Tab</kbd> carnet · <kbd>Échap</kbd> menu ♿</div>';
    if (this.notebookOpen) {
      html += '<div id="notebook">';
      for (const rr of ROOMS) {
        if (!rr.exhibits.length) continue;
        html += `<h2>${esc(rr.name)}</h2><ul>`;
        for (const ex of rr.exhibits) html += `<li class="${seen.has(ex.id) ? 'seen' : ''}">${seen.has(ex.id) ? '✓' : '·'} ${esc(ex.year)} — ${esc(ex.title)}</li>`;
        html += '</ul>';
      }
      html += '</div>';
    }
    if (html !== this._hudHtml) { hud.innerHTML = html; this._hudHtml = html; }
  },

  meter(value) {
    if (value == null) { meter.hidden = true; return; }
    meter.hidden = false;
    meter.querySelector('#meterVal').textContent = Math.round(value);
    meter.querySelector('.fill').style.width = value + '%';
  },

  hint(text, key = 'E') {
    if (!text) { hint.hidden = true; return; }
    const html = `<kbd>${key}</kbd> ${esc(text)}`;
    if (hint.innerHTML !== html) hint.innerHTML = html;
    hint.hidden = false;
  },

  say(speaker, text, { pitch = 1.2, rate = 1.05 } = {}) {
    clearTimeout(this._subT);
    if (settings.subtitles) {
      subtitle.innerHTML = `<b>${esc(speaker)} :</b> ${esc(text)}`;
      subtitle.hidden = false;
      this._subT = setTimeout(() => (subtitle.hidden = true), Math.max(3000, text.length * 70));
    }
    speak(text, pitch, rate);
    return Math.max(2.5, text.length * 0.065);
  },

  toast(text, ms = 2200) {
    toast.textContent = text; toast.hidden = false;
    clearTimeout(this._toastT);
    this._toastT = setTimeout(() => (toast.hidden = true), ms);
  },

  showPanel(ex, room) {
    const r = ROOMS[room];
    const src = ex.source && ex.source.url
      ? `<p>Source : <a href="${esc(ex.source.url)}" target="_blank" rel="noopener">${esc(ex.source.label)}</a></p>`
      : '<p><span class="badge">🔮 Souvenir du futur (fiction)</span></p>';
    panel.innerHTML = `<div class="year">${esc(ex.year)}</div><h2 id="panelTitle">${esc(ex.title)}</h2>
      ${r.fiction ? '<span class="badge">🔮 Souvenir du futur (fiction)</span>' : ''}
      ${ex.names ? `<p class="names">Contributeurs restaurés : <b>${esc(ex.names)}</b></p>` : ''}
      <p>${esc(ex.text)}</p><p class="fun">${esc(ex.fun)}</p>${src}
      <div class="actions"><button class="btn" id="panelClose">Fermer (E)</button></div>`;
    panel.hidden = false;
    this.panelOpen = true;
    panel.querySelector('#panelClose').onclick = () => this.closePanel();
    panel.querySelector('#panelClose').focus();
  },

  showInfo(title, lines) {
    panel.innerHTML = `<h2 id="panelTitle">${esc(title)}</h2><ul>${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
      <div class="actions"><button class="btn" id="panelClose">Fermer (E)</button></div>`;
    panel.hidden = false;
    this.panelOpen = true;
    panel.querySelector('#panelClose').onclick = () => this.closePanel();
    panel.querySelector('#panelClose').focus();
  },

  closePanel() {
    if (!this.panelOpen) return;
    panel.hidden = true;
    this.panelOpen = false;
    document.getElementById('scene').focus?.();
    if (this.onPanelClose) this.onPanelClose();
  },

  effect(cls) {
    if (settings.reducedMotion) return;
    const c = document.getElementById('scene');
    c.classList.remove(cls); void c.offsetWidth; c.classList.add(cls);
  },
};

// --- Synthèse vocale fr-FR (sous-titres seuls si aucune voix française).
let frVoice = null;
function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const voices = speechSynthesis.getVoices();
  frVoice = voices.find((v) => v.lang === 'fr-FR') || voices.find((v) => v.lang && v.lang.startsWith('fr')) || null;
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

function speak(text, pitch, rate) {
  if (!settings.voice || settings.mute || !frVoice) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = frVoice; u.lang = frVoice.lang; u.pitch = pitch; u.rate = rate;
  speechSynthesis.speak(u);
}

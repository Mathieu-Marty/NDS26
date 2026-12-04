import { ui } from './ui.js';
import { settings } from './settings.js';
import { openTextMode } from './a11y.js';

const wait = (ms) => new Promise((r) => setTimeout(r, settings.reducedMotion ? Math.min(ms, 60) : ms));

// --- Intro : faux terminal rétro « Le Prompt Obscur ».
export function showIntro(onDone) {
  const scr = ui.el('section', { id: 'intro', class: 'screen', 'aria-label': 'Introduction' });
  scr.innerHTML = `<div class="term" role="log" aria-live="polite"><div id="termLines"></div>
    <form id="termForm" hidden><label for="termIn" id="termLabel"></label><input id="termIn" autocomplete="off" maxlength="60" /></form>
    <p class="small">Entrée pour valider · Échap pendant la visite : menu ♿ (sous-titres, visite auto, mode texte)</p>
    <button class="btn ghost" id="introText" type="button">Lire le musée en mode texte</button></div>`;
  ui.root.append(scr);
  scr.querySelector('#introText').onclick = () => openTextMode(() => scr.querySelector('#termIn').focus());
  const lines = scr.querySelector('#termLines');
  const form = scr.querySelector('#termForm');
  const input = scr.querySelector('#termIn');
  const label = scr.querySelector('#termLabel');
  const answers = {};

  async function type(text) {
    const p = document.createElement('p'); lines.append(p);
    if (settings.reducedMotion) { p.textContent = text; return; }
    for (const ch of text) { p.textContent += ch; await wait(18); }
  }
  function ask(question) {
    return new Promise((resolve) => {
      label.textContent = question; input.value = ''; form.hidden = false; input.focus();
      form.onsubmit = (e) => {
        e.preventDefault();
        const v = input.value.trim(); form.hidden = true;
        const p = document.createElement('p'); p.textContent = question + ' ' + (v || '…'); lines.append(p);
        resolve(v);
      };
    });
  }

  (async () => {
    await type('NUIT DE L’INFO · 2026 · 03:12');
    await type('> Connexion à « oracle-obscur.ia »… OK');
    await type('> Cette IA ne connaît ni le sens, ni la mesure.');
    answers.pseudo = (await ask('Votre nom de Nuitudiant :')) || 'Nuitudiant·e anonyme';
    answers.prompt = (await ask('Saisissez n’importe quoi :')) || 'n’importe quoi';
    await type(`> Traitement de « ${answers.prompt} »…`);
    await type('> ERREUR TEMPORELLE ▓▒░ projection vers 2046 ░▒▓');
    if (!settings.reducedMotion) scr.classList.add('glitch');
    await wait(900);
    scr.remove();
    onDone(answers);
  })();
}

// --- Certificat d'Humanité (canvas → PNG).
export function drawCertificate(c, d) {
  c.width = 1200; c.height = 850;
  const g = c.getContext('2d');
  const gray = d.ending === 'conforme';
  g.fillStyle = gray ? '#eeeeee' : '#fbf6ea'; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = gray ? '#555' : '#1d3c8f'; g.lineWidth = 14; g.strokeRect(30, 30, c.width - 60, c.height - 60);
  g.strokeStyle = gray ? '#999' : '#c0392b'; g.lineWidth = 4; g.strokeRect(54, 54, c.width - 108, c.height - 108);
  g.textAlign = 'center'; g.fillStyle = '#1d1d2b';
  g.font = 'bold 30px Georgia, serif'; g.fillText('RÉPUBLIQUE DES HUMAINS · MUSÉE MÉMOIRE VIVE', 600, 125);
  g.font = 'bold 68px Georgia, serif'; g.fillStyle = gray ? '#444' : '#1d3c8f';
  g.fillText(gray ? 'Certificat de Conformité' : 'Certificat d’Humanité', 600, 215);
  g.fillStyle = '#1d1d2b'; g.font = '28px Georgia, serif';
  g.fillText('Le musée certifie que', 600, 290);
  g.font = 'bold 50px Georgia, serif'; g.fillText(gray ? d.uuid : d.pseudo, 600, 355, 1000);
  g.font = '25px Georgia, serif';
  g.fillText(`a sauvegardé ${d.fragments}/${d.total} disquettes, restauré ${d.restored} noms et examiné ${d.seen} expositions`, 600, 415, 1040);
  g.fillText(`en ${d.time}, avec ${d.suzannes}/5 Suzanne retrouvées.`, 600, 452, 1040);
  g.font = 'bold 30px Georgia, serif'; g.fillStyle = gray ? '#444' : '#c0392b';
  g.fillText(d.endingTitle || 'Visite en cours', 600, 510, 1040);
  g.font = 'italic 23px Georgia, serif'; g.fillStyle = '#555';
  g.fillText(`Prompt d’origine : « ${d.prompt} »`, 600, 560, 1000);
  g.fillStyle = '#1d1d2b'; g.font = '23px Georgia, serif';
  g.textAlign = 'left'; g.fillText('Fait au musée, le 3 décembre 2046', 110, 740);
  g.fillText('PIXEL, guide (ex-sous-module, reconverti)', 110, 775);
  g.save(); g.translate(930, 690); g.rotate(-0.25);
  const ink = gray ? 'rgba(80,80,80,0.85)' : 'rgba(192,57,43,0.85)';
  g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 6;
  g.beginPath(); g.arc(0, 0, 105, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(0, 0, 88, 0, Math.PI * 2); g.stroke();
  g.textAlign = 'center'; g.font = 'bold 22px Arial, sans-serif';
  g.fillText(gray ? 'CONFORME' : 'HUMAIN', 0, -22); g.fillText(gray ? 'v2046.1' : 'CERTIFIÉ', 0, 6); g.font = 'bold 12px Arial, sans-serif';
  g.fillText(gray ? 'ÉMOTIONS : 0 %' : 'RÂLE CONFORME · 100 %', 0, 34); g.fillText(gray ? 'OPTIMISÉ' : 'NON OPTIMISABLE', 0, 56);
  g.restore();
}

export function showShop(data, onClose) {
  const scr = ui.el('section', { id: 'shop', class: 'screen', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'shopTitle' });
  const devs = data.ending === 'secrete'
    ? '<h3>Salle des devs</h3><p>Ce musée a été codé pendant la Nuit de l’Info 2026 par l’équipe, avec l’aide de PIXEL. Merci aux Nuitudiants, aux organisateurs et à toutes les personnes dont les noms ont été restaurés ce soir.</p>'
    : '';
  scr.innerHTML = `<div class="box"><h2 id="shopTitle">La Boutique de Souvenirs</h2>
    <p><b>${ui.esc(data.endingTitle || '')}</b></p>
    <p>Disquettes : <b>${data.fragments}/${data.total}</b> · Noms restaurés : <b>${data.restored}</b> · Expositions : <b>${data.seen}</b> · Suzanne : <b>${data.suzannes}/5</b> · Temps : <b>${data.time}</b></p>
    ${devs}
    <canvas id="cert" role="img" aria-label="Certificat au nom de ${ui.esc(data.ending === 'conforme' ? data.uuid : data.pseudo)}"></canvas>
    <div class="row"><button class="btn" id="dl">Télécharger le certificat (PNG)</button>
    <button class="btn ghost" id="again">Revisiter librement</button></div></div>`;
  ui.root.append(scr);
  const c = scr.querySelector('#cert');
  drawCertificate(c, data);
  scr.querySelector('#dl').onclick = () => {
    const a = document.createElement('a');
    a.href = c.toDataURL('image/png'); a.download = 'certificat-humanite-2046.png';
    document.body.append(a); a.click(); a.remove();
  };
  const close = () => { scr.remove(); onClose(); };
  scr.querySelector('#again').onclick = close;
  scr.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  scr.querySelector('#dl').focus();
}

// --- Borne d'arcade : le Lasergame dans une iframe plein écran.
export function openArcade(pseudo, cb) {
  const base = import.meta.env.BASE_URL || './';
  const scr = ui.el('section', { id: 'arcadeFrame', class: 'screen', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Le Labyrinthe des Portes' });
  scr.innerHTML = `<iframe title="Le Labyrinthe des Portes" src="${base}lasergame.html?embed=1&mode=museum&pseudo=${encodeURIComponent(pseudo)}"></iframe>
    <button class="btn ghost" id="arcadeQuit">Quitter la borne</button>`;
  ui.root.append(scr);
  const frame = scr.querySelector('iframe');
  frame.addEventListener('load', () => frame.contentWindow && frame.focus());
  const done = (res) => { removeEventListener('message', onMsg); scr.remove(); cb(res); };
  function onMsg(e) { if (e.data && e.data.type === 'lasergame:end') done(e.data); }
  addEventListener('message', onMsg);
  scr.querySelector('#arcadeQuit').onclick = () => done(null);
}

// --- Téléporteur : choisir une salle (clic ou touches 1 à 9). cb(index) ou cb(null).
export function openTeleporter(rooms, current, cb) {
  const scr = ui.el('section', { id: 'teleporter', class: 'screen', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'tpTitle' });
  scr.innerHTML = `<div class="box"><h2 id="tpTitle">Téléporteur</h2>
    <p>Choisissez une salle (clic ou touche 1 à ${rooms.length}). Échap pour annuler.</p>
    <div class="tplist">${rooms.map((r, k) => `<button class="btn ${k === current ? '' : 'ghost'}" data-room="${k}">${k + 1}. ${ui.esc(r.name)} <small>${ui.esc(r.years)}</small></button>`).join('')}</div></div>`;
  ui.root.append(scr);
  const done = (v) => { removeEventListener('keydown', onKey, true); scr.remove(); cb(v); };
  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(null); return; }
    const n = Number(e.key);
    if (n >= 1 && n <= rooms.length) { e.preventDefault(); e.stopPropagation(); done(n - 1); }
  }
  addEventListener('keydown', onKey, true);
  scr.querySelectorAll('[data-room]').forEach((b) => (b.onclick = () => done(Number(b.dataset.room))));
  scr.querySelector(`[data-room="${current}"]`).focus();
}

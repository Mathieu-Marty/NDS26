import * as THREE from 'three';
import { makeLabel, mat } from './props.js';
import { suzanne, duck } from './props2.js';

export const faceCenter = (x, z) => Math.atan2(-x, -z);

function group(p, rot) { const g = new THREE.Group(); g.position.copy(p); g.rotation.y = rot; return g; }

// Éléments spéciaux d'une salle (définis par des clés de rooms.js).
export function buildFeatures(data, { room, pal, collision, decor, interactables, updaters, box }) {
  const i = room.index;
  if (data.terminals) {
    room.terminals = data.terminals.map((tp, k) => {
      const p = room.toWorld(tp);
      const g = group(p, faceCenter(tp[0], tp[1]));
      box(1, 1.6, 0.6, '#5f6368', 0, 0.8, 0, g);
      const screen = makeLabel('Tout va bien.\nVeuillez sourire.', { w: 0.9, h: 0.6, title: 'M.A.R.I.A.N.N.E.', accent: '#9e9e9e', fg: '#cfd8dc' });
      screen.position.set(0, 1.25, 0.31); g.add(screen);
      collision.add(g);
      const it = { kind: 'terminal', pos: p, room: i, index: k, screen, raged: false, label: 'Râler devant le terminal' };
      interactables.push(it);
      return it;
    });
  }
  if (data.vim) {
    const p = room.toWorld(data.vim.pos);
    const g = group(p, faceCenter(data.vim.pos[0], data.vim.pos[1]));
    box(1.1, 1.7, 0.6, '#202124', 0, 0.85, 0, g);
    const scr = makeLabel('~\n~\n-- INSERTION --', { w: 0.95, h: 0.65, title: 'sortie.txt', accent: '#39ff6a', fg: '#39ff6a', bg: '#050805' });
    scr.position.set(0, 1.3, 0.31); g.add(scr);
    collision.add(g);
    room.vim = { kind: 'vim', pos: p, room: i, label: 'Utiliser le terminal de sortie' };
    interactables.push(room.vim);
  }
  if (data.counter) {
    const p = room.toWorld(data.counter.pos);
    box(4, 1.1, 1, '#6d4c41', p.x, 0.55, p.z, collision);
    const lab = makeLabel('Certificats d’Humanité\nici ↓', { w: 2.4, h: 0.8, title: 'Comptoir', accent: pal.accent });
    lab.position.set(p.x, 2.1, p.z); decor.add(lab);
    interactables.push({ kind: 'counter', pos: p, room: i, label: 'Recevoir le Certificat d’Humanité' });
  }
  if (data.arcade) {
    const p = room.toWorld(data.arcade.pos);
    const g = group(p, 0);
    box(1.2, 2.1, 0.9, '#111', 0, 1.05, 0, g);
    box(1.2, 0.25, 0.92, pal.accent, 0, 2.0, 0, g, 1);
    const scr = makeLabel('LE LABYRINTHE\nDES PORTES\nAppuyez sur E', { w: 0.9, h: 0.7, accent: pal.accent, fg: pal.accent, bg: '#020602' });
    scr.position.set(0, 1.45, 0.46); g.add(scr);
    collision.add(g);
    interactables.push({ kind: 'arcade', pos: p, room: i, label: 'Jouer au Labyrinthe des Portes' });
  }
  if (data.crtWall) {
    const p = room.toWorld(data.crtWall.pos);
    const g = group(p, Math.PI / 2);
    box(4.4, 3, 0.6, '#151515', 0, 1.8, 0, g);
    const scr = makeLabel('Aucune partie enregistrée', { w: 4, h: 2.6, title: 'CLASSEMENT · TEST n°2031', accent: pal.accent, fg: pal.accent, bg: '#020602' });
    scr.position.set(0, 1.8, 0.31); g.add(scr);
    collision.add(g);
    room.crt = {
      refresh(rows) {
        const text = rows.length ? rows.map((r, k) => `${k + 1}. ${r.pseudo} · ${r.score} pts · ${r.time}s`).join('\n') : 'Aucune partie enregistrée';
        scr.material = makeLabel(text, { w: 4, h: 2.6, title: 'CLASSEMENT · TEST n°2031', accent: pal.accent, fg: pal.accent, bg: '#020602' }).material;
      },
    };
  }
  if (data.anomalies) {
    const all = [{ ...data.anomalies.good, good: true }, ...data.anomalies.decoys];
    for (const a of all) {
      const p = room.toWorld(a.pos);
      const g = group(p, faceCenter(a.pos[0], a.pos[1]));
      box(0.12, 1.4, 0.12, '#444', 0, 0.7, 0, g);
      const lab = makeLabel(a.text, { w: 1.6, h: 0.5, accent: '#2ecc71', fg: '#2ecc71', bg: '#06140a' }); lab.position.y = 1.7; g.add(lab);
      collision.add(g);
      interactables.push({ kind: 'anomaly', pos: p, room: i, good: !!a.good, label: 'Signaler une anomalie' });
    }
  }
  if (data.cornell) {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.6, 24, 16), mat('#fff6e8', 3));
    orb.position.set(0, 5, room.center.z); decor.add(orb);
    room.orb = orb;
    updaters.push((t) => { orb.scale.setScalar(1 + Math.sin(t * 1.3) * 0.05); });
    const bp = room.toWorld(data.endings.button);
    box(0.8, 1, 0.8, '#dddddd', bp.x, 0.5, bp.z, collision);
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.28, 0.12, 20), mat('#2e86de', 0.8)); btn.position.set(bp.x, 1.06, bp.z); decor.add(btn);
    const lab = makeLabel('ACCEPTER LA\nMISE À JOUR', { w: 1.4, h: 0.5, accent: '#2e86de' }); lab.position.set(bp.x, 1.7, bp.z); decor.add(lab);
    interactables.push({ kind: 'update', pos: bp, room: i, label: 'Accepter la mise à jour' });
    const pp = room.toWorld(data.endings.plaque);
    const plaque = makeLabel('(cartel vide)', { w: 1.3, h: 0.5, accent: '#999' });
    const pg = group(pp, Math.PI / 4); box(0.9, 1, 0.9, '#cccccc', 0, 0.5, 0, pg); plaque.position.set(0, 1.4, 0); pg.add(plaque); collision.add(pg);
    const engrave = { kind: 'engrave', pos: pp, room: i, active: false, label: 'Graver votre nom sur le cartel',
      write(name) { plaque.material = makeLabel(name, { w: 1.3, h: 0.5, title: 'Contributeur', accent: '#ffd60a' }).material; } };
    interactables.push(engrave);
    room.engrave = engrave;
  }
}

// Easter eggs d'une salle.
export function buildEggs(data, { room, pal, collision, decor, interactables, updaters, box }) {
  const i = room.index;
  for (const egg of data.eggs || []) {
    const p = room.toWorld(egg.pos);
    const rot = faceCenter(egg.pos[0], egg.pos[1]);
    if (egg.type === 'sign') {
      const g = group(p, rot);
      box(0.12, 1.4, 0.12, '#444', 0, 0.7, 0, g);
      const lab = makeLabel(egg.text, { w: 2, h: 1, accent: pal.accent }); lab.position.y = 1.9; g.add(lab);
      collision.add(g);
    } else if (egg.type === 'postit') {
      const g = group(p, rot);
      box(0.08, 1.3, 0.08, '#777', 0, 0.65, 0, g);
      const draw = (sig) => makeLabel(egg.text + (sig ? `\n— ${sig}` : ''), { w: 0.8, h: 0.6, bg: '#ffe873', fg: '#222', accent: '#e6c200' });
      let lab = draw(''); lab.position.y = 1.55; g.add(lab);
      decor.add(g);
      interactables.push({ kind: 'postit', pos: p, room: i, data: egg, label: 'Lire le post-it',
        sign(sig) { const n = draw(sig); lab.material = n.material; } });
    } else if (egg.type === 'meme') {
      const g = group(p, rot);
      box(0.9, 0.9, 0.9, '#2b2b33', 0, 0.45, 0, g);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 0.9), new THREE.MeshStandardMaterial({ color: '#bfe9ff', transparent: true, opacity: 0.2, roughness: 0.05 }));
      glass.position.y = 1.3; g.add(glass);
      const lab = makeLabel(egg.title, { w: 0.8, h: 0.4, title: egg.code, accent: '#ffcc33' }); lab.position.set(0, 1.3, 0); g.add(lab);
      collision.add(g);
      interactables.push({ kind: 'meme', pos: p, room: i, data: egg, label: 'Examiner l’artefact : ' + egg.title });
    } else if (egg.type === 'suzanne' || egg.type === 'duck') {
      const obj = egg.type === 'suzanne' ? suzanne() : duck();
      obj.position.copy(p); obj.rotation.y = rot; decor.add(obj);
      const it = { kind: egg.type, pos: p, room: i, mesh: obj, step: 0, active: true, label: egg.type === 'duck' ? 'Parler au canard en caoutchouc' : 'Ramasser Suzanne' };
      interactables.push(it);
    } else if (egg.type === 'wizz') {
      box(0.8, 0.9, 0.8, '#ddd', p.x, 0.45, p.z, collision);
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.28, 0.15, 16), mat('#e74c3c', 0.5));
      btn.position.set(p.x, 0.97, p.z); decor.add(btn);
      const lab = makeLabel(egg.text, { w: 1.2, h: 0.5, accent: '#e74c3c' }); lab.position.set(p.x, 1.6, p.z); lab.rotation.y = rot; decor.add(lab);
      interactables.push({ kind: 'wizz', pos: p, room: i, label: 'Envoyer un WIZZ' });
    } else if (egg.type === 'dance') {
      const floor = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 0.04, 24), mat(pal.accent, 0.5));
      floor.position.set(p.x, 0.02, p.z); floor.receiveShadow = true; decor.add(floor);
      updaters.push((t) => { floor.material.emissiveIntensity = 0.3 + 0.3 * Math.abs(Math.sin(t * 2)); });
      interactables.push({ kind: 'dance', pos: p, room: i, radius: 2, passive: true });
    } else if (egg.type === 'pq') {
      const rolls = [];
      const geo = new THREE.CylinderGeometry(0.18, 0.18, 0.3, 10);
      for (let row = 0; row < 4; row++) for (let c = 0; c < 4 - row; c++) {
        const r = new THREE.Mesh(geo, mat('#fafafa'));
        r.position.set(p.x + (c - (3 - row) / 2) * 0.38, 0.15 + row * 0.31, p.z); r.castShadow = true;
        r.userData.v = new THREE.Vector3(); decor.add(r); rolls.push(r);
      }
      const lab = makeLabel(egg.text, { w: 1.6, h: 0.6, accent: pal.accent }); lab.position.set(p.x, 2, p.z); lab.rotation.y = rot; decor.add(lab);
      const it = { kind: 'pq', pos: p, room: i, rolls, fallen: false, radius: 1.6, passive: true };
      interactables.push(it);
      updaters.push((t, dt) => {
        if (!it.fallen) return;
        for (const r of rolls) {
          if (r.position.y <= 0.18 && r.userData.v.y <= 0) { r.position.y = 0.18; r.userData.v.multiplyScalar(0.9); continue; }
          r.userData.v.y -= 9.8 * dt; r.position.addScaledVector(r.userData.v, dt); r.rotation.x += dt * 3;
        }
      });
    } else if (egg.type === 'npc') {
      const g = group(p, rot);
      box(0.5, 0.9, 0.3, '#ff9f1c', 0, 1.0, 0, g);
      box(0.18, 0.55, 0.2, '#2b2d42', -0.12, 0.28, 0, g); box(0.18, 0.55, 0.2, '#2b2d42', 0.12, 0.28, 0, g);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), mat('#e0ac69')); head.position.y = 1.7; g.add(head);
      box(0.12, 0.25, 0.04, '#111', 0.2, 1.2, 0.2, g, 0.3);
      collision.add(g);
      interactables.push({ kind: 'npc', pos: p, room: i, data: egg, step: 0, label: 'Parler au visiteur' });
    }
  }
}

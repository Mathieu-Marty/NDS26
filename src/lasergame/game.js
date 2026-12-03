import { generateMaze } from './maze.js';
import { EFFECTS, FAMILIES, ITEMS, ARROWS, KONAMI, LABELS } from './data/effects.js';
import { shuffle } from '../shared/rng.js';
import { updateBots, spawnBot } from './bots.js';

export const DURATION = 180;
const SPEED = 4, R = 0.28;
const FAM = Object.keys(FAMILIES);

export class Game {
  constructor({ mode, seed, players = 1, bots = 0, kafka = false, pseudos = [], hooks = {} }) {
    Object.assign(this, { mode, seed, kafka, hooks });
    this.maze = generateMaze(seed);
    this.rnd = this.maze.rnd;
    this.N = this.maze.N;
    this.time = 0; this.left = DURATION; this.over = false;
    this.globals = {}; this.beams = []; this.bots = [];
    this.cguT = 45; this.kafkaT = 10; this.inverted = false; this.revealExit = 0;
    const rnd = this.rnd;
    this.doors = this.maze.doors.map((d, i) => ({
      ...d, i, arrow: ARROWS[(rnd() * 4) | 0], label: i < 2 ? LABELS[i] : rnd() < 0.35 ? LABELS[(rnd() * LABELS.length) | 0] : '',
      look: (rnd() * 5) | 0, period: 8 + rnd() * 12, phase: rnd() * 20, effects: [], lie: false, reveal: 0,
    }));
    this.shuffleDoors();
    this.players = Array.from({ length: players }, (_, k) => this.makePlayer(k, pseudos[k] || `Joueur ${k + 1}`));
    for (let b = 0; b < bots; b++) spawnBot(this);
  }

  makePlayer(k, pseudo) {
    const s = this.maze.start;
    return {
      k, pseudo, x: s.x + 0.5, y: s.y + 0.5, vx: 0, vy: 0, dir: { x: 1, y: 0 }, mods: {}, items: [], stun: 0,
      score: 0, doors: 0, shots: 0, hits: 0, inputs: 0, maluses: 0, dist: 0, combos: 0,
      cooldown: 0, history: [], inputQ: [], lastTile: -1, doorCd: {}, seq: [], lastRed: -10, race: false,
      save: null, shield: false, sudo: false, exited: false, time: 0,
    };
  }

  // --- Portes
  shuffleDoors() {
    for (const d of this.doors) {
      d.effects = shuffle([...EFFECTS], this.rnd).slice(0, 3);
      d.lie = this.rnd() < 0.3;
    }
  }
  effectOf(d) { return d.effects[Math.floor((this.time + d.phase) / d.period) % d.effects.length]; }
  doorColor(d) {
    if (this.kafka) return '#9e9e9e';
    let f = FAM.indexOf(this.effectOf(d).family);
    if (d.lie) f += 2;
    if (this.inverted) f += 3;
    return FAMILIES[FAM[f % FAM.length]].color;
  }
  doorAt(x, y) { return this.doors.find((d) => d.x === x && d.y === y); }

  // --- Outils pour les effets (appelés depuis data/effects.js)
  addScore(p, v) { if (p.mods.overclock) v *= 2; if (p.mods.twos) v = -v; p.score += v; }
  mod(p, name, s) { p.mods[name] = s; }
  globalMod(name, s) { this.globals[name] = s; if (name === 'tube') this.sfx('tube'); }
  sfx(name) { this.hooks.sfx && this.hooks.sfx(name); }
  say(text, color) { this.hooks.message && this.hooks.message(text, color); }
  solid(x, y) { const N = this.N; if (x < 0 || y < 0 || x >= N || y >= N) return true; return this.maze.grid[Math.floor(y) * N + Math.floor(x)] !== 0; }
  randomFloor(minDist = 0) {
    for (let t = 0; t < 500; t++) {
      const x = 1 + ((this.rnd() * (this.N - 2)) | 0), y = 1 + ((this.rnd() * (this.N - 2)) | 0);
      if (this.solid(x, y) || (x === this.maze.exit.x && y === this.maze.exit.y)) continue;
      if (this.players && this.players.some((p) => Math.hypot(p.x - x, p.y - y) < minDist)) continue;
      return { x: x + 0.5, y: y + 0.5 };
    }
    return { x: this.maze.start.x + 0.5, y: this.maze.start.y + 0.5 };
  }
  place(p, pos) { p.x = pos.x; p.y = pos.y; p.lastTile = Math.floor(p.y) * this.N + Math.floor(p.x); }
  teleportRandom(p) { this.place(p, this.randomFloor()); }
  offByOne(p) {
    for (const [dx, dy] of shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]], this.rnd)) {
      if (!this.solid(p.x + dx, p.y + dy)) { this.place(p, { x: Math.floor(p.x + dx) + 0.5, y: Math.floor(p.y + dy) + 0.5 }); return; }
    }
  }
  revert(p) { const h = p.history.find((e) => e.t >= this.time - 5) || p.history[0]; if (h) this.place(p, h); }
  tunnel(p, d) {
    const twin = this.doors[d.i ^ 1]; if (!twin) return;
    p.doorCd[twin.i] = this.time + 2;
    this.place(p, { x: twin.x + 0.5, y: twin.y + 0.5 });
  }
  spawnBots(n) { for (let k = 0; k < n; k++) spawnBot(this); }
  give(p, id) { if (p.items.length >= 3) p.items.shift(); p.items.push(id); this.say(`Accessoire : ${ITEMS[id].name} (${ITEMS[id].desc})`, '#ffe066'); }

  useItem(p, slot) {
    const id = p.items[slot]; if (!id) return;
    const consume = () => p.items.splice(slot, 1);
    if (id === 'duck') {
      const d = [...this.doors].sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
      d.reveal = 10; this.say(`Coin ! La porte la plus proche : ${this.effectOf(d).name}`, '#ffe066'); consume();
    } else if (id === 'rgpd') { p.shield = true; this.say('Bouclier RGPD actif.', '#ffe066'); consume(); }
    else if (id === 'xray') { p.mods.xray = 10; consume(); }
    else if (id === 'sudo') { p.sudo = true; this.say('sudo : la prochaine porte vous obéit.', '#ffe066'); consume(); }
    else if (id === 'floppy') {
      if (!p.save) { p.save = { x: p.x, y: p.y }; this.say('Position sauvegardée. Rappuyez pour la restaurer.', '#ffe066'); }
      else { this.place(p, p.save); p.save = null; consume(); }
    }
  }

  triggerDoor(p, d) {
    let eff = this.effectOf(d);
    if (p.sudo) { p.sudo = false; if (!eff.good) eff = d.effects.find((e) => e.good) || EFFECTS[0]; }
    p.doors++;
    const color = this.doorColor(d);
    if (!eff.good && p.shield) { p.shield = false; this.say('« Consentement refusé. » Malus bloqué.', '#ffe066'); }
    else {
      const times = p.race ? 2 : 1; p.race = false;
      for (let k = 0; k < times; k++) eff.run(this, p, d);
      if (!eff.good) p.maluses++;
      this.say(eff.name + (times > 1 ? ' (×2, race condition)' : ''), FAMILIES[eff.family].color);
      this.sfx(eff.good ? 'bonus' : 'hit');
    }
    this.combos(p, { color, label: d.label, arrow: d.arrow, t: this.time });
  }

  combos(p, entry) {
    const s = p.seq; s.push(entry); if (s.length > 8) s.shift();
    const last = (n) => s.slice(-n);
    if (!this.kafka && s.length >= 3 && last(3).every((e) => e.color === entry.color)) { this.addScore(p, 500); p.combos++; this.say('COMBO : 3 portes de la même couleur, +500', '#ffb000'); s.length = 0; return; }
    if (s.length >= 2 && last(2)[0].label === '0x04' && entry.label === '0x02') { this.revealExit = 5; p.combos++; this.say('0x04 · 0x02 → 42. La sortie est révélée 5 s.', '#ffb000'); }
    if (s.length >= 8 && last(8).map((e) => e.arrow).join('') === KONAMI.join('')) { p.mods.baguette = 60; this.left += 30; p.combos++; this.say('KONAMI ! Tirs-baguettes et +30 s 🥖', '#ffb000'); }
    if (entry.color === FAMILIES.controls.color) {
      if (this.time - p.lastRed < 3) { p.race = true; p.combos++; this.say('Race condition : l’effet suivant sera doublé.', '#ff3b30'); }
      p.lastRed = this.time;
    }
  }

  // --- Tirs
  shoot(p, aim) {
    p.shots++;
    p.cooldown = p.mods.slowshot ? 1.2 : 0.35;
    let d = aim ? { x: aim.x - p.x, y: aim.y - p.y } : { ...p.dir };
    const l = Math.hypot(d.x, d.y) || 1; d = { x: d.x / l, y: d.y / l };
    const angles = p.mods.triple ? [-0.25, 0, 0.25] : [0];
    let penalized = false;
    for (const a of angles) {
      const c = Math.cos(a), s = Math.sin(a);
      penalized = this.castBeam(p, { x: d.x * c - d.y * s, y: d.x * s + d.y * c }, penalized);
    }
    this.sfx('laser');
  }

  castBeam(p, d, penalized) {
    const N = this.N, grid = this.maze.grid, hp = this.maze.hp;
    let x = p.x, y = p.y, dx = d.x, dy = d.y, bounces = p.mods.ricochet ? 3 : 1, len = 0;
    const pts = [{ x, y }], step = 0.05;
    const tile = (a, b) => Math.floor(b) * N + Math.floor(a);
    while (len < 45) {
      const nx = x + dx * step, ny = y + dy * step; len += step;
      const target = this.players.find((q) => (q !== p || len > 1.2) && !q.exited && Math.hypot(q.x - nx, q.y - ny) < 0.32)
        || this.bots.find((b) => Math.hypot(b.x - nx, b.y - ny) < 0.4);
      if (target) {
        if (target.isBot) { target.stun = 2.5; this.addScore(p, 25); this.sfx('hit'); }
        else this.hitPlayer(target);
        x = nx; y = ny; break;
      }
      const ti = tile(nx, ny);
      if (grid[ti] !== 0) {
        const border = nx < 1 || ny < 1 || nx >= N - 1 || ny >= N - 1;
        if (hp[ti] > 0) {
          hp[ti]--;
          if (hp[ti] === 0) { grid[ti] = 0; p.hits++; this.addScore(p, 10); this.sfx('door'); }
          x = nx; y = ny; break;
        }
        if (p.mods.ghost && !border) { x = nx; y = ny; continue; }
        if (!penalized) { penalized = true; this.left -= 3; this.say('Mur indestructible : +3 s au chrono', '#ff3b30'); }
        if (bounces-- <= 0) break;
        const hx = grid[tile(x + dx * step, y)] !== 0, hy = grid[tile(x, y + dy * step)] !== 0;
        if (hx || !hy) dx = -dx;
        if (hy || !hx) dy = -dy;
        pts.push({ x, y });
        continue;
      }
      x = nx; y = ny;
    }
    pts.push({ x, y });
    this.beams.push({ pts, t: 0.25, color: p.mods.baguette ? '#d9a45b' : p.k ? '#ffb000' : '#39ff6a', width: p.mods.baguette ? 6 : 2 });
    return penalized;
  }

  hitPlayer(q) {
    if (q.stun > 0) return;
    q.stun = 1; this.addScore(q, -50); q.maluses++;
    this.sfx('hit');
  }

  // --- Boucle
  update(dt, controls) {
    if (this.over) return;
    this.time += dt; this.left -= dt;
    for (const k in this.globals) if ((this.globals[k] -= dt) <= 0) delete this.globals[k];
    this.revealExit = Math.max(0, this.revealExit - dt);
    for (const d of this.doors) d.reveal = Math.max(0, d.reveal - dt);
    if ((this.cguT -= dt) <= 0) {
      this.cguT = 45; this.inverted = !this.inverted; this.shuffleDoors(); this.sfx('glitch');
      this.say('Mise à jour des Conditions Générales d’Utilisation. Les couleurs ont changé de sens.', '#ff3b30');
    }
    if (this.kafka && (this.kafkaT -= dt) <= 0) { this.kafkaT = 10; this.shuffleDoors(); this.say('Mutation.', '#9e9e9e'); }
    this.players.forEach((p, k) => this.updatePlayer(p, controls[k] || {}, dt));
    updateBots(this, dt);
    this.beams = this.beams.filter((b) => (b.t -= dt) > 0);
    if (this.left <= 0) { this.left = 0; this.end(); }
  }

  updatePlayer(p, c, dt) {
    for (const k in p.mods) if ((p.mods[k] -= dt) <= 0) delete p.mods[k];
    p.stun = Math.max(0, p.stun - dt);
    p.cooldown -= dt;
    if (p.exited) return;
    p.history.push({ t: this.time, x: p.x, y: p.y });
    while (p.history.length && p.history[0].t < this.time - 6) p.history.shift();
    let mx = c.mx || 0, my = c.my || 0;
    if (p.mods.lag) {
      const q = p.inputQ;
      q.push({ t: this.time, mx, my });
      while (q.length > 1 && q[1].t <= this.time - 0.3) q.shift();
      if (q[0].t <= this.time - 0.3) ({ mx, my } = q[0]); else mx = my = 0;
    } else p.inputQ.length = 0;
    if (p.mods.reverse) { mx = -mx; my = -my; }
    if (p.stun > 0) mx = my = 0;
    const len = Math.hypot(mx, my);
    if (len) { mx /= len; my /= len; p.dir = { x: mx, y: my }; }
    let speed = SPEED;
    if (p.mods.caps) { speed *= 2; mx = p.dir.x; my = p.dir.y; }
    if (p.mods.panic) { p.vx *= 0.985; p.vy *= 0.985; } else { p.vx = mx * speed; p.vy = my * speed; }
    const ox = p.x, oy = p.y;
    const free = (x, y) => !this.solid(x - R, y - R) && !this.solid(x + R, y - R) && !this.solid(x - R, y + R) && !this.solid(x + R, y + R);
    if (free(p.x + p.vx * dt, p.y)) p.x += p.vx * dt; else p.vx = 0;
    if (free(p.x, p.y + p.vy * dt)) p.y += p.vy * dt; else p.vy = 0;
    p.dist += Math.hypot(p.x - ox, p.y - oy);
    const tx = Math.floor(p.x), ty = Math.floor(p.y), tile = ty * this.N + tx;
    if (tile !== p.lastTile) {
      p.lastTile = tile;
      if (tx === this.maze.exit.x && ty === this.maze.exit.y) { this.exit(p); return; }
      const d = this.doorAt(tx, ty);
      if (d && !(p.doorCd[d.i] > this.time)) { p.doorCd[d.i] = this.time + 1.5; this.triggerDoor(p, d); }
    }
    if (c.shoot && p.cooldown <= 0 && p.stun <= 0) this.shoot(p, c.aim);
    (c.use || []).forEach((u, i) => u && this.useItem(p, i));
  }

  exit(p) {
    p.exited = true; p.time = this.time;
    this.addScore(p, 1000 + Math.round(this.left) * 10);
    this.sfx('win');
    this.say(`${p.pseudo} a trouvé la sortie !`, '#39ff6a');
    if (this.players.every((q) => q.exited) || this.players.length > 1) this.end();
  }

  end() {
    if (this.over) return;
    this.over = true;
    const results = this.players.map((p) => ({
      pseudo: p.pseudo, mode: this.mode, seed: this.seed, exited: p.exited, score: Math.round(p.score),
      time: Math.round(p.exited ? p.time : this.time), doors: p.doors, shots: p.shots, hits: p.hits,
      inputs: p.inputs, maluses: p.maluses, distance: Math.round(p.dist), combos: p.combos,
    }));
    this.hooks.end && this.hooks.end(results);
  }
}

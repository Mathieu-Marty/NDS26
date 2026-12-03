import { bfs } from './maze.js';

// « Agents de conformité » : poursuite BFS vers le joueur le plus proche, tir en ligne de vue.
export function spawnBot(g) {
  const pos = g.randomFloor(6);
  g.bots.push({ isBot: true, x: pos.x, y: pos.y, tx: pos.x, ty: pos.y, stun: 0, think: 0, cd: 2, touch: 0 });
}

function lineClear(g, a, b) {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 0.2);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (g.solid(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return false;
  }
  return true;
}

export function updateBots(g, dt) {
  const N = g.N;
  const alive = g.players.filter((p) => !p.exited);
  if (!alive.length) return;
  for (const b of g.bots) {
    b.stun = Math.max(0, b.stun - dt);
    b.cd -= dt; b.touch -= dt;
    if (b.stun > 0) continue;
    const target = alive.reduce((a, p) => (Math.hypot(p.x - b.x, p.y - b.y) < Math.hypot(a.x - b.x, a.y - b.y) ? p : a));
    if ((b.think -= dt) <= 0) {
      b.think = 0.5;
      const dist = bfs(g.maze.grid, N, Math.floor(target.x), Math.floor(target.y));
      const bx = Math.floor(b.x), by = Math.floor(b.y);
      let best = null, bd = dist[by * N + bx];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const v = dist[(by + dy) * N + bx + dx];
        if (v >= 0 && (bd < 0 || v < bd)) { bd = v; best = { x: bx + dx + 0.5, y: by + dy + 0.5 }; }
      }
      if (best) { b.tx = best.x; b.ty = best.y; }
    }
    const dx = b.tx - b.x, dy = b.ty - b.y, l = Math.hypot(dx, dy);
    if (l > 0.05) { const s = Math.min(l, 2.4 * dt); b.x += (dx / l) * s; b.y += (dy / l) * s; }
    const d = Math.hypot(target.x - b.x, target.y - b.y);
    if (d < 0.55 && b.touch <= 0) { b.touch = 1.5; g.hitPlayer(target); }
    if (b.cd <= 0 && d < 7 && lineClear(g, b, target)) {
      b.cd = 2.5;
      g.beams.push({ pts: [{ x: b.x, y: b.y }, { x: target.x, y: target.y }], t: 0.25, color: '#ff3b30', width: 2 });
      if (Math.random() < 0.6) g.hitPlayer(target);
      g.sfx('laser');
    }
  }
}

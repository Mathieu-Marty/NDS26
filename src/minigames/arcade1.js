// Mini-jeux 1 : labyrinthe-glouton, blocs qui tombent, combat aérien. Faciles et courts.
const hud = (g, text, right = '') => {
  g.fillStyle = '#fff'; g.font = 'bold 16px system-ui, sans-serif'; g.textAlign = 'left'; g.fillText(text, 10, 22);
  g.textAlign = 'right'; g.fillText(right, 470, 22); g.textAlign = 'left';
};

// --- Le Glouton du 3615 : une disquette mange les bits, deux cookies traqueurs la poursuivent.
const MAZE = [
  '###############', '#......#......#', '#.##.#.#.#.##.#', '#.............#', '#.##.#####.##.#',
  '#....#...#....#', '####.#.#.#.####', '#.............#', '####.#.#.#.####', '#....#...#....#',
  '#.##.#####.##.#', '#.............#', '#.##.#.#.#.##.#', '#......#......#', '###############',
];
function glouton(api) {
  const T = 30, OX = 15, OY = 30;
  const dots = new Set();
  MAZE.forEach((row, y) => [...row].forEach((c, x) => { if (c === '.') dots.add(y * 15 + x); }));
  const free = (x, y) => MAZE[y] && MAZE[y][x] !== '#';
  const start = { x: 7, y: 7 };
  const me = { ...start, dir: [0, 0], want: [0, 0], t: 0 };
  const foes = [{ x: 1, y: 1, t: 0, home: [1, 1] }, { x: 13, y: 13, t: 0, home: [13, 13] }];
  let lives = 3, grace = 1.5;
  dots.delete(7 * 15 + 7);
  const total = dots.size, GOAL = 60;
  return {
    update(dt, k) {
      if (k.left) me.want = [-1, 0]; if (k.right) me.want = [1, 0]; if (k.up) me.want = [0, -1]; if (k.down) me.want = [0, 1];
      grace -= dt;
      if ((me.t += dt) >= 0.15) {
        me.t = 0;
        if (free(me.x + me.want[0], me.y + me.want[1])) me.dir = me.want;
        if (free(me.x + me.dir[0], me.y + me.dir[1])) { me.x += me.dir[0]; me.y += me.dir[1]; }
        if (dots.delete(me.y * 15 + me.x) && dots.size % 6 === 0) api.sfx('click');
        if (total - dots.size >= GOAL) api.win();
      }
      for (const f of foes) {
        if ((f.t += dt) < 0.34) continue;
        f.t = 0;
        const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => free(f.x + dx, f.y + dy));
        opts.sort((a, b) => Math.hypot(f.x + a[0] - me.x, f.y + a[1] - me.y) - Math.hypot(f.x + b[0] - me.x, f.y + b[1] - me.y));
        const [dx, dy] = Math.random() < 0.3 ? opts[(Math.random() * opts.length) | 0] : opts[0];
        f.x += dx; f.y += dy;
      }
      if (grace <= 0 && foes.some((f) => f.x === me.x && f.y === me.y)) {
        if (--lives <= 0) { api.lose(); return; }
        Object.assign(me, start, { dir: [0, 0] }); foes.forEach((f) => { [f.x, f.y] = f.home; }); grace = 1.5; api.sfx('hit');
      }
    },
    draw(g) {
      MAZE.forEach((row, y) => [...row].forEach((c, x) => {
        if (c === '#') { g.fillStyle = '#1d3c8f'; g.fillRect(OX + x * T + 2, OY + y * T + 2, T - 4, T - 4); }
      }));
      g.fillStyle = '#9fd3ff'; g.font = '12px monospace'; g.textAlign = 'center';
      for (const i of dots) g.fillText(i % 2 ? '1' : '0', OX + (i % 15) * T + T / 2, OY + ((i / 15) | 0) * T + T / 2 + 4);
      g.textAlign = 'left';
      g.fillStyle = grace > 0 && Math.floor(grace * 4) % 2 ? '#6b7fb0' : '#2a4fb5';
      g.fillRect(OX + me.x * T + 6, OY + me.y * T + 5, T - 12, T - 10);
      g.fillStyle = '#e8e8e8'; g.fillRect(OX + me.x * T + 10, OY + me.y * T + 5, T - 20, 7);
      for (const f of foes) {
        g.fillStyle = '#c58b4f'; g.beginPath(); g.arc(OX + f.x * T + T / 2, OY + f.y * T + T / 2, T / 2 - 4, 0, 7); g.fill();
        g.fillStyle = '#4a2c12'; for (const [a, b] of [[-4, -3], [4, 2], [-2, 5]]) g.fillRect(OX + f.x * T + T / 2 + a, OY + f.y * T + T / 2 + b, 3, 3);
      }
      hud(g, `Bits : ${total - dots.size}/${GOAL}`, `Vies : ${'♥'.repeat(lives)}`);
    },
  };
}

// --- Pluie de Wizz : blocs qui tombent, faire 3 lignes.
const SHAPES = [[[1, 1, 1, 1]], [[1, 1], [1, 1]], [[0, 1, 0], [1, 1, 1]], [[1, 0, 0], [1, 1, 1]], [[0, 0, 1], [1, 1, 1]], [[0, 1, 1], [1, 1, 0]], [[1, 1, 0], [0, 1, 1]]];
const COLORS = ['#7ec8ff', '#ffe066', '#ff4fd8', '#ff9f1c', '#3b6fd8', '#39ff6a', '#ff5e5b'];
function blocs(api) {
  const W = 10, H = 16, T = 26, OX = 110, OY = 40;
  const board = Array.from({ length: H }, () => Array(W).fill(0));
  let piece, lines = 0, fall = 0, repeat = 0;
  const rot = (m) => m[0].map((_, i) => m.map((r) => r[i]).reverse());
  const fits = (m, x, y) => m.every((r, j) => r.every((v, i) => !v || (x + i >= 0 && x + i < W && y + j < H && (y + j < 0 || !board[y + j][x + i]))));
  function spawn() {
    const n = (Math.random() * SHAPES.length) | 0;
    piece = { m: SHAPES[n], c: n + 1, x: 3, y: 0 };
    if (!fits(piece.m, piece.x, piece.y)) api.lose();
  }
  function lock() {
    piece.m.forEach((r, j) => r.forEach((v, i) => { if (v && piece.y + j >= 0) board[piece.y + j][piece.x + i] = piece.c; }));
    for (let y = H - 1; y >= 0; y--) if (board[y].every(Boolean)) { board.splice(y, 1); board.unshift(Array(W).fill(0)); lines++; y++; api.sfx('bonus'); }
    if (lines >= 3) api.win(); else spawn();
  }
  spawn();
  return {
    update(dt, k) {
      const tryMove = (dx) => { if (fits(piece.m, piece.x + dx, piece.y)) piece.x += dx; };
      if (k.pressed.has('left')) { tryMove(-1); repeat = -0.18; } else if (k.pressed.has('right')) { tryMove(1); repeat = -0.18; }
      else if (k.left || k.right) { repeat += dt; if (repeat > 0.07) { repeat = 0; tryMove(k.left ? -1 : 1); } }
      if (k.pressed.has('up')) { const r = rot(piece.m); for (const dx of [0, -1, 1, -2, 2]) if (fits(r, piece.x + dx, piece.y)) { piece.m = r; piece.x += dx; break; } }
      if (k.pressed.has('fire')) { while (fits(piece.m, piece.x, piece.y + 1)) piece.y++; lock(); return; }
      fall += dt * (k.down ? 12 : 1);
      if (fall >= 0.75) { fall = 0; if (fits(piece.m, piece.x, piece.y + 1)) piece.y++; else lock(); }
    },
    draw(g) {
      g.strokeStyle = '#3b6fd8'; g.strokeRect(OX - 2, OY - 2, W * T + 4, H * T + 4);
      const cell = (x, y, c) => { g.fillStyle = COLORS[c - 1]; g.fillRect(OX + x * T + 1, OY + y * T + 1, T - 2, T - 2); };
      board.forEach((r, y) => r.forEach((c, x) => c && cell(x, y, c)));
      piece.m.forEach((r, j) => r.forEach((v, i) => v && cell(piece.x + i, piece.y + j, piece.c)));
      hud(g, `Lignes : ${lines}/3`, '↑ tourner · Espace : poser');
    },
  };
}

// --- L'As du Ciel : biplan contre drones à notifications.
function ciel(api) {
  const me = { x: 70, y: 240, cd: 0 };
  let shots = [], foes = [], spawn = 0, down = 0, hits = 0, inv = 0, scroll = 0;
  const clouds = Array.from({ length: 6 }, (_, i) => ({ x: i * 90, y: 50 + ((i * 137) % 380), s: 20 + (i % 3) * 12 }));
  return {
    update(dt, k) {
      scroll += dt * 60; inv -= dt; me.cd -= dt;
      me.y = Math.max(40, Math.min(460, me.y + ((k.down ? 1 : 0) - (k.up ? 1 : 0)) * 230 * dt));
      me.x = Math.max(30, Math.min(200, me.x + ((k.right ? 1 : 0) - (k.left ? 1 : 0)) * 180 * dt));
      if (k.fire && me.cd <= 0) { me.cd = 0.22; shots.push({ x: me.x + 26, y: me.y }); api.sfx('laser'); }
      if ((spawn -= dt) <= 0) { spawn = 1.1; foes.push({ x: 500, y: 60 + Math.random() * 380, p: Math.random() * 6 }); }
      shots.forEach((s) => (s.x += 420 * dt));
      foes.forEach((f) => { f.x -= 110 * dt; f.p += dt * 2; f.y += Math.sin(f.p) * 40 * dt; });
      for (const f of foes) for (const s of shots) if (!f.dead && !s.dead && Math.abs(f.x - s.x) < 18 && Math.abs(f.y - s.y) < 16) { f.dead = s.dead = true; down++; api.sfx('hit'); }
      for (const f of foes) if (!f.dead && inv <= 0 && Math.abs(f.x - me.x) < 26 && Math.abs(f.y - me.y) < 18) { f.dead = true; hits++; inv = 1.2; api.sfx('door'); }
      shots = shots.filter((s) => !s.dead && s.x < 500); foes = foes.filter((f) => !f.dead && f.x > -30);
      if (hits >= 3) api.lose(); else if (down >= 12) api.win();
    },
    draw(g) {
      g.fillStyle = '#87b5e0'; g.fillRect(0, 30, 480, 450);
      g.fillStyle = 'rgba(255,255,255,0.85)';
      for (const c of clouds) { const x = ((c.x - scroll * (c.s / 30)) % 560 + 560) % 560 - 40; g.beginPath(); g.arc(x, c.y, c.s, 0, 7); g.arc(x + c.s, c.y + 4, c.s * 0.8, 0, 7); g.fill(); }
      if (inv <= 0 || Math.floor(inv * 4) % 2) {
        g.fillStyle = '#c0392b'; g.fillRect(me.x - 20, me.y - 4, 40, 9);
        g.fillStyle = '#8e2a20'; g.fillRect(me.x - 6, me.y - 16, 12, 32);
        g.fillStyle = '#5a3a1a'; g.fillRect(me.x + 20, me.y - 7, 4, 15); g.fillRect(me.x - 24, me.y - 9, 6, 8);
      }
      g.fillStyle = '#ffe066'; shots.forEach((s) => g.fillRect(s.x, s.y - 1, 10, 3));
      for (const f of foes) {
        g.fillStyle = '#333'; g.fillRect(f.x - 16, f.y - 3, 32, 6); g.fillRect(f.x - 3, f.y - 10, 6, 20);
        g.fillStyle = '#ff3b30'; g.beginPath(); g.arc(f.x, f.y - 12, 7, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.font = 'bold 9px sans-serif'; g.fillText('9+', f.x - 6, f.y - 9);
      }
      hud(g, `Drones abattus : ${down}/12`, `Avion : ${'✈'.repeat(3 - hits)}`);
    },
  };
}

export const GAMES = {
  glouton: { title: 'Le Glouton du 3615', rules: 'Mangez 60 bits dans le labyrinthe. Évitez les deux cookies traqueurs. 3 vies.', create: glouton },
  blocs: { title: 'Pluie de Wizz', rules: 'Les blocs tombent du ciel de MSN. Faites 3 lignes complètes. ↑ pour tourner, Espace pour poser.', create: blocs },
  ciel: { title: 'L’As du Ciel', rules: 'Pilotez le biplan et abattez 12 drones à notifications. Espace pour tirer. 3 collisions et c’est fini.', create: ciel },
};

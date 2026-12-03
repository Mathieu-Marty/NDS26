import { mulberry32, shuffle } from '../shared/rng.js';

// Labyrinthe seedé : backtracker récursif + 10 % de murs retirés (boucles), murs destructibles, portes, sortie.
export function generateMaze(seed, N = 21) {
  const rnd = mulberry32(seed);
  const grid = new Uint8Array(N * N).fill(1); // 1 = mur, 0 = sol
  const id = (x, y) => y * N + x;
  const stack = [[1, 1]];
  grid[id(1, 1)] = 0;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const dirs = shuffle([[2, 0], [-2, 0], [0, 2], [0, -2]], rnd).filter(([dx, dy]) => {
      const nx = x + dx, ny = y + dy;
      return nx > 0 && ny > 0 && nx < N - 1 && ny < N - 1 && grid[id(nx, ny)] === 1;
    });
    if (!dirs.length) { stack.pop(); continue; }
    const [dx, dy] = dirs[0];
    grid[id(x + dx / 2, y + dy / 2)] = 0; grid[id(x + dx, y + dy)] = 0;
    stack.push([x + dx, y + dy]);
  }
  const hp = new Uint8Array(N * N);
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
    if (grid[id(x, y)] !== 1) continue;
    const horiz = grid[id(x - 1, y)] === 0 && grid[id(x + 1, y)] === 0;
    const vert = grid[id(x, y - 1)] === 0 && grid[id(x, y + 1)] === 0;
    if ((horiz || vert) && rnd() < 0.1) { grid[id(x, y)] = 0; continue; }
    if (rnd() < 0.15) hp[id(x, y)] = 2; // destructible, identique aux autres à l'œil nu
  }
  const start = { x: 1, y: 1 };
  const dist = bfs(grid, N, start.x, start.y);
  let exit = start, best = -1;
  for (let i = 0; i < N * N; i++) if (dist[i] > best) { best = dist[i]; exit = { x: i % N, y: (i / N) | 0 }; }
  const near = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < 3;
  const candidates = [];
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
    if (grid[id(x, y)] !== 0 || near({ x, y }, start) || near({ x, y }, exit)) continue;
    const h = !grid[id(x - 1, y)] && !grid[id(x + 1, y)] && grid[id(x, y - 1)] && grid[id(x, y + 1)];
    const v = !grid[id(x, y - 1)] && !grid[id(x, y + 1)] && grid[id(x - 1, y)] && grid[id(x + 1, y)];
    if (h || v) candidates.push({ x, y });
  }
  const doors = shuffle(candidates, rnd).slice(0, 25);
  return { N, grid, hp, start, exit, doors, rnd };
}

// Distances en cases depuis (sx, sy) ; -1 = inaccessible.
export function bfs(grid, N, sx, sy) {
  const dist = new Int32Array(N * N).fill(-1);
  const q = [sy * N + sx]; dist[q[0]] = 0;
  for (let h = 0; h < q.length; h++) {
    const c = q[h], x = c % N, y = (c / N) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = (y + dy) * N + x + dx;
      if (grid[n] === 0 && dist[n] < 0) { dist[n] = dist[c] + 1; q.push(n); }
    }
  }
  return dist;
}

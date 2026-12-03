// Serveur optionnel : sert dist/ + API de classements. Lancer avec « npm run server ».
import express from 'express';
import { readFileSync, writeFileSync, renameSync, existsSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const FILE = resolve(root, 'data/scores.json');
const PORT = process.env.PORT || 3000;
mkdirSync(dirname(FILE), { recursive: true });
let scores = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : [];

const BOARDS = {
  score: (s) => -s.score,
  time: (s) => (s.exited ? s.time : 1e9),
  doors: (s) => -s.doors,
  accuracy: (s) => -(s.shots ? s.hits / s.shots : 0),
  inputs: (s) => (s.exited ? s.inputs : 1e9),
  shame: (s) => -s.maluses,
};
const MODES = ['solo', 'daily', 'kafka', 'bots', 'duel', 'museum'];
const BANNED = /(merde|connard|pute|encul|nazi|hitler)/i;

let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    writeFileSync(FILE + '.tmp', JSON.stringify(scores));
    renameSync(FILE + '.tmp', FILE); // écriture atomique
  }, 1000);
}

const app = express();
app.use(express.json({ limit: '4kb' }));
app.use((req, res, next) => { res.set('Access-Control-Allow-Origin', '*'); res.set('Access-Control-Allow-Headers', 'Content-Type'); next(); });

app.get('/api/leaderboard', (req, res) => {
  const { board = 'score', mode = '', seed = '' } = req.query;
  const limit = Math.min(50, Number(req.query.limit) || 20);
  const key = BOARDS[board] || BOARDS.score;
  const list = scores.filter((s) => (!mode || s.mode === mode) && (!seed || String(s.seed) === String(seed)));
  res.json(list.sort((a, b) => key(a) - key(b)).slice(0, limit));
});

const lastPost = new Map();
app.post('/api/scores', (req, res) => {
  const ip = req.ip;
  if (Date.now() - (lastPost.get(ip) || 0) < 5000) return res.status(429).json({ error: 'Un envoi toutes les 5 s.' });
  const b = req.body || {};
  const pseudo = String(b.pseudo || '').trim();
  const int = (v, max) => Number.isInteger(v) && v >= -100000 && v <= max;
  const ok = pseudo.length >= 3 && pseudo.length <= 16 && !BANNED.test(pseudo) && MODES.includes(b.mode)
    && int(b.score, 100000) && int(b.time, 3600) && int(b.doors, 1000) && int(b.shots, 10000)
    && int(b.hits, 1000) && int(b.inputs, 100000) && int(b.maluses, 1000) && b.hits <= Math.max(b.shots, 0) + 1;
  if (!ok) return res.status(400).json({ error: 'Score invalide.' });
  lastPost.set(ip, Date.now());
  const entry = { pseudo, mode: b.mode, seed: String(b.seed || ''), exited: !!b.exited, score: b.score, time: b.time, doors: b.doors, shots: b.shots, hits: b.hits, inputs: b.inputs, maluses: b.maluses, at: Date.now() };
  scores.push(entry);
  if (scores.length > 5000) scores = scores.slice(-5000);
  save();
  res.status(201).json(entry);
});

app.use(express.static(resolve(root, '../dist')));
app.listen(PORT, () => console.log(`MÉMOIRE VIVE : http://localhost:${PORT}`));

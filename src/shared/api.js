// Classements : serveur Node pour un build « npm run server » (VITE_API_URL défini), sinon localStorage.
const BASE = import.meta.env.VITE_API_URL;
const API = (BASE || '').replace(/\/$/, '') + '/api';
const KEY = 'memoire-vive-scores';
let serverDown = BASE === undefined;

async function tryFetch(url, opts) {
  if (serverDown) throw new Error('offline');
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 1500);
  try {
    const res = await fetch(url, { ...opts, signal: ctrl.signal });
    if (!res.ok || !(res.headers.get('content-type') || '').includes('json')) throw new Error('bad');
    return await res.json();
  } catch (e) { serverDown = true; throw e; } finally { clearTimeout(t); }
}

function local() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } }
function saveLocal(list) { try { localStorage.setItem(KEY, JSON.stringify(list.slice(-500))); } catch { /* plein ou bloqué */ } }

export const BOARDS = {
  score: { label: 'Score', key: (s) => -s.score },
  time: { label: 'Temps', key: (s) => (s.exited ? s.time : 1e9) },
  doors: { label: 'Portes', key: (s) => -s.doors },
  accuracy: { label: 'Précision', key: (s) => -(s.shots ? s.hits / s.shots : 0) },
  inputs: { label: 'Moins d’inputs', key: (s) => (s.exited ? s.inputs : 1e9) },
  shame: { label: 'Hall of Shame', key: (s) => -s.maluses },
};

export function sortBoard(list, board) {
  const k = BOARDS[board].key;
  return [...list].sort((a, b) => k(a) - k(b));
}

export async function getLeaderboard(board = 'score', mode = '', seed = '', limit = 20) {
  const q = new URLSearchParams({ board, mode, seed, limit });
  try { return await tryFetch(`${API}/leaderboard?${q}`); } catch { /* repli local */ }
  const list = local().filter((s) => (!mode || s.mode === mode) && (!seed || String(s.seed) === String(seed)));
  return sortBoard(list, board).slice(0, limit);
}

export async function postScore(entry) {
  const e = { ...entry, at: Date.now() };
  saveLocal([...local(), e]);
  try { await tryFetch(`${API}/scores`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(e) }); } catch { /* local seulement */ }
  return e;
}

// Pool d'effets des portes, accessoires et combos. Une ligne par effet.
export const FAMILIES = {
  points: { color: '#ffb000', label: 'Points' },
  controls: { color: '#ff3b30', label: 'Commandes' },
  shots: { color: '#00e5ff', label: 'Tirs' },
  space: { color: '#b388ff', label: 'Espace' },
  vision: { color: '#f0f0f0', label: 'Vision' },
  sound: { color: '#39ff6a', label: 'Sons' },
};

export const EFFECTS = [
  { id: 'plus128', name: '+128', family: 'points', good: true, run: (g, p) => g.addScore(p, 128) },
  { id: 'minus64', name: '−64', family: 'points', good: false, run: (g, p) => g.addScore(p, -64) },
  { id: 'overclock', name: 'Overclock ×2', family: 'points', good: true, run: (g, p) => g.mod(p, 'overclock', 15) },
  { id: 'twos', name: 'Points inversés (complément à deux)', family: 'points', good: false, run: (g, p) => g.mod(p, 'twos', 15) },
  { id: 'nan', name: 'NaN', family: 'points', good: false, run: (g, p) => g.mod(p, 'nan', 5) },
  { id: 'reverse', name: 'Commandes inversées', family: 'controls', good: false, run: (g, p) => g.mod(p, 'reverse', 10) },
  { id: 'lag', name: 'Lag 300 ms', family: 'controls', good: false, run: (g, p) => g.mod(p, 'lag', 10) },
  { id: 'panic', name: 'Kernel panic', family: 'controls', good: false, run: (g, p) => g.mod(p, 'panic', 3) },
  { id: 'offbyone', name: 'Off-by-one', family: 'controls', good: false, run: (g, p) => g.offByOne(p) },
  { id: 'caps', name: 'CAPS LOCK', family: 'controls', good: false, run: (g, p) => g.mod(p, 'caps', 5) },
  { id: 'fork', name: 'Fork bomb', family: 'controls', good: false, run: (g) => g.spawnBots(2) },
  { id: 'ricochet', name: 'Ricochet ×3', family: 'shots', good: true, run: (g, p) => g.mod(p, 'ricochet', 15) },
  { id: 'triple', name: 'Tir triple', family: 'shots', good: true, run: (g, p) => g.mod(p, 'triple', 15) },
  { id: 'slowshot', name: 'Tir lent', family: 'shots', good: false, run: (g, p) => g.mod(p, 'slowshot', 15) },
  { id: 'ghost', name: 'Tir fantôme', family: 'shots', good: true, run: (g, p) => g.mod(p, 'ghost', 10) },
  { id: 'teleport', name: 'Téléportation', family: 'space', good: true, run: (g, p) => g.teleportRandom(p) },
  { id: 'revert', name: 'git revert', family: 'space', good: false, run: (g, p) => g.revert(p) },
  { id: 'tunnel', name: 'Tunnel', family: 'space', good: true, run: (g, p, door) => g.tunnel(p, door) },
  { id: 'fog', name: 'Brouillard', family: 'vision', good: false, run: (g, p) => g.mod(p, 'fog', 10) },
  { id: 'light', name: 'Lumière', family: 'vision', good: true, run: (g, p) => g.mod(p, 'light', 3) },
  { id: 'cvd', name: 'Palette daltonienne', family: 'vision', good: false, run: (g) => g.globalMod('cvd', 15) },
  { id: 'modem', name: 'Modem 56k', family: 'sound', good: true, run: (g) => g.sfx('modem') },
  { id: 'minitel', name: 'Bip Minitel', family: 'sound', good: true, run: (g) => g.sfx('minitel') },
  { id: 'tube', name: 'Le Tube Moyen', family: 'sound', good: false, run: (g) => g.globalMod('tube', 10) },
  { id: 'silence', name: 'Silence total', family: 'sound', good: false, run: (g) => g.globalMod('silence', 8) },
  { id: 'duck', name: 'Canard en caoutchouc', family: 'space', good: true, item: true, run: (g, p) => g.give(p, 'duck') },
  { id: 'rgpd', name: 'Bouclier RGPD', family: 'shots', good: true, item: true, run: (g, p) => g.give(p, 'rgpd') },
  { id: 'xray', name: 'Lunettes rayons X', family: 'vision', good: true, item: true, run: (g, p) => g.give(p, 'xray') },
  { id: 'floppy', name: 'Disquette', family: 'space', good: true, item: true, run: (g, p) => g.give(p, 'floppy') },
  { id: 'sudo', name: 'Clé sudo', family: 'points', good: true, item: true, run: (g, p) => g.give(p, 'sudo') },
];

export const ITEMS = {
  duck: { name: 'Canard', desc: 'révèle l’effet de la porte la plus proche' },
  rgpd: { name: 'RGPD', desc: '« consentement refusé » : bloque le prochain malus' },
  xray: { name: 'Rayons X', desc: 'murs destructibles visibles 10 s' },
  floppy: { name: 'Disquette', desc: 'sauvegarde / restaure ta position' },
  sudo: { name: 'sudo', desc: 'prochaine porte forcée positive' },
};

export const ARROWS = ['↑', '↓', '←', '→'];
export const KONAMI = ['↑', '↑', '↓', '↓', '←', '→', '←', '→'];
export const LABELS = ['0x04', '0x02', '0x2A', '0xFF', '0x00', '0x13', '0x37'];

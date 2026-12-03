const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const DEFAULTS = {
  subtitles: true, voice: true, reducedMotion: reduce, contrast: false, textScale: 1,
  colorLoss: true, quality: 'high', music: 0.5, sfx: 0.7, mute: false, autoVisit: false, calm: false,
};

function load() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem('memoire-vive') || '{}') }; } catch { return { ...DEFAULTS }; }
}

export const settings = load();
const listeners = [];
export function onSetting(fn) { listeners.push(fn); }
export function setSetting(key, value) {
  settings[key] = value;
  try { localStorage.setItem('memoire-vive', JSON.stringify(settings)); } catch { /* stockage indisponible */ }
  listeners.forEach((fn) => fn(key, value));
}

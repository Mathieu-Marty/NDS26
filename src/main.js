import './style.css';
import * as THREE from 'three';
import { ROOMS } from './data/rooms.js';
import { SCRIPT, MARIANNE_VOICE } from './data/script.js';
import { buildWorld } from './world.js';
import { Input, Player, CameraRig } from './player.js';
import { Guide, PathLights } from './guide.js';
import { ui } from './ui.js';
import { settings, onSetting } from './settings.js';
import { audio } from './audio.js';
import { showIntro, showShop } from './screens.js';
import { openMenu } from './a11y.js';
import { createAutoVisit } from './autovisit.js';
import { createStory } from './story.js';
import { createAtmosphere } from './atmosphere.js';

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0c0c14');
scene.fog = new THREE.Fog('#0c0c14', 30, 70);
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 150);

scene.add(new THREE.HemisphereLight('#ffffff', '#3a3a4a', 1.2));
const sun = new THREE.DirectionalLight('#fff4e0', 1.6);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 40 });
scene.add(sun, sun.target);

const world = buildWorld(scene);
const input = new Input(canvas);
const player = new Player(scene);
const rig = new CameraRig(camera);
const guide = new Guide(scene, world, ui);
const path = new PathLights(scene);
const atmosphere = createAtmosphere(world);
guide.load();
function teleport(v) { player.teleport(v); rig.snap(v.clone().setY(v.y + 1.5)); }
teleport(new THREE.Vector3(0, 0, -4));

const game = {
  fragments: new Set(), seen: new Set(), restored: new Set(), flags: {},
  rages: 0, cornellRage: 0, arcadeTries: 0, suzannes: 0, certificate: false,
  room: 0, conformity: 100, pseudo: '', prompt: '', startTime: 0,
};
let state = 'intro';
const setState = (s) => { state = s; };
const story = createStory({ world, player, guide, ui, audio, game, setState, teleport });
const TOTAL = story.TOTAL;
const EXHIBITS = world.interactables.filter((it) => it.kind === 'exhibit').length;
if (import.meta.env.DEV) window.__mv = { world, player, rig, guide, game, story, THREE, teleport };

// --- Interactions
let near = null;
function findNear(p) {
  let best = null, bd = Infinity;
  for (const it of world.interactables) {
    if (it.passive || it.active === false || (it.kind === 'terminal' && it.raged)) continue;
    const d = Math.hypot(it.pos.x - p.x, it.pos.z - p.z);
    const r = ['exhibit', 'jukebox', 'counter', 'arcade'].includes(it.kind) ? 2.8 : 2.2;
    if (d < r && d < bd) { best = it; bd = d; }
  }
  return best;
}

// Easter eggs passifs (on marche dessus / on s'approche).
function passiveEggs(p) {
  let dancing = false;
  for (const it of world.interactables) {
    if (!it.passive) continue;
    const d = Math.hypot(it.pos.x - p.x, it.pos.z - p.z);
    if (it.kind === 'dance' && d < it.radius) dancing = true;
    if (it.kind === 'pq' && !it.fallen && d < it.radius) {
      it.fallen = true;
      for (const r of it.rolls) r.userData.v.set((Math.random() - 0.5) * 4, 2 + Math.random() * 3, (Math.random() - 0.5) * 4 - 1);
      audio.sfx('pq');
      ui.toast('La réserve stratégique de 2020 s’effondre !');
    }
  }
  if (dancing !== game.dancing) {
    game.dancing = dancing;
    guide.dance(dancing && guide.enabled);
    if (dancing) ui.say('PIXEL', 'La Tecktonik ! Je connais tous les pas. Enfin, presque.');
  }
}

const fmtTime = (s) => `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')} s`;
const uuid = () => ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, (c) => (c ^ (Math.random() * 16) >> (c / 4)).toString(16));

game.openShop = () => {
  game.certificate = true;
  state = 'pause';
  audio.sfx('win');
  const ending = game.flags.ending;
  showShop({
    pseudo: game.pseudo, prompt: game.prompt, fragments: game.fragments.size, total: TOTAL, seen: game.seen.size,
    restored: game.restored.size, suzannes: game.suzannes, ending, endingTitle: ending ? SCRIPT.endings[ending].title : '',
    time: fmtTime((performance.now() - game.startTime) / 1000), uuid: game.uuid || (game.uuid = uuid()),
  }, () => {
    state = 'museum';
    story.freeRoam();
    ui.say('PIXEL', 'Le musée reste ouvert, toutes portes ouvertes. Revisitez librement, et n’oubliez pas de râler un peu.');
  });
};

// --- Code Konami : Mode Baguette.
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let konami = 0;
addEventListener('keydown', (e) => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  konami = k === KONAMI[konami] ? konami + 1 : k === KONAMI[0] ? 1 : 0;
  if (konami === KONAMI.length) {
    konami = 0; game.baguette = !game.baguette;
    player.setBaguette(game.baguette);
    audio.sfx('ding');
    ui.toast(game.baguette ? 'Mode Baguette activé 🥖' : 'Mode Baguette désactivé');
  }
});

const auto = createAutoVisit({ world, player, rig, game, interact: story.interact, rage: story.rage });

// --- Pause / menu accessibilité (Échap), pause auto si l'onglet perd le focus.
function pause() {
  if (state !== 'museum') return;
  state = 'pause';
  openMenu({ onClose: () => { state = 'museum'; canvas.focus?.(); } });
}
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || state !== 'museum') return;
  if (ui.panelOpen) { ui.closePanel(); return; }
  pause();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

function applyQuality() {
  const high = settings.quality === 'high';
  renderer.setPixelRatio(high ? Math.min(devicePixelRatio, 1.5) : 1);
  sun.castShadow = high;
  resize();
}
onSetting((k) => { if (k === 'quality') applyQuality(); if (k === 'autoVisit' && settings.autoVisit) ui.toast('Visite automatique : appuyez sur Espace'); });

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
applyQuality();

const timer = new THREE.Timer();
let time = 0, routeT = 0, stepT = 0;
for (const ev of ['keydown', 'pointerdown']) addEventListener(ev, () => audio.init(), { once: true });
ui.hud({ room: 0, objective: '…', fragments: 0, total: TOTAL, seen: game.seen });
showIntro(({ pseudo, prompt }) => {
  game.pseudo = pseudo; game.prompt = prompt; game.startTime = performance.now();
  for (const it of world.interactables) if (it.kind === 'postit') it.sign(prompt);
  audio.init();
  state = 'museum';
  canvas.focus?.();
  setTimeout(() => ui.say('M.A.R.I.A.N.N.E.', SCRIPT.welcome, MARIANNE_VOICE), 4500);
});

renderer.setAnimationLoop((now) => {
  timer.update(now);
  const dt = Math.min(timer.getDelta(), 0.05);
  time += dt;

  if (state !== 'museum') {
    world.update(time, dt);
    renderer.render(scene, camera);
    input.endFrame();
    return;
  }
  input.enabled = !ui.panelOpen;
  if (input.hit('KeyE')) {
    if (ui.panelOpen) ui.closePanel();
    else if (near) story.interact(near);
  }
  if (input.hit('KeyR') && !ui.panelOpen) story.rage(near);
  if (input.hit('KeyG')) guide.toggle();
  if (input.hit('Tab')) ui.notebookOpen = !ui.notebookOpen;

  if (settings.autoVisit && input.hit('Space')) auto.next();
  if (!auto.update(dt)) player.update(dt, input, rig.yaw, world.octree);
  const p = player.position;
  rig.update(dt, input, p.clone().setY(p.y + 1.5), world.octree);
  sun.position.set(p.x + 6, p.y + 14, p.z + 4);
  sun.target.position.copy(p);
  const room = world.roomIndexAt(p.z);
  if (room !== game.room) { const prev = game.room; game.room = room; audio.setStyle(ROOMS[room].music); story.onRoomChange(prev, room); }
  if (player.jumped) audio.sfx('jump');
  stepT -= dt;
  if (player.onFloor && player.moving && stepT <= 0) { audio.sfx('step'); stepT = player.running ? 0.28 : 0.4; }
  passiveEggs(p);
  story.conformity(dt);
  story.doorWarnings(p);
  guide.update(dt, p, game);
  world.update(time, dt);
  const tension = game.restored.size / Math.max(1, EXHIBITS) * (game.flags.ending === 'humaine' ? 0 : 1);
  atmosphere.update(dt, p, game.room, tension);
  audio.setHum(ROOMS[game.room].fiction ? 0.6 + tension : 0.3 + tension);

  near = ui.panelOpen ? null : findNear(p);
  if (near) ui.hint(near.label, near.kind === 'terminal' ? 'R' : 'E');
  else ui.hint(settings.autoVisit && !auto.moving && !ui.panelOpen ? 'Étape suivante de la visite' : null, 'Espace');
  if (near && near.data && near.data.model === 'minitel' && !game.flags.minitelBip) { game.flags.minitelBip = true; audio.sfx('minitel'); }
  story.memory.update(dt, canvas);

  const obj = story.objective();
  routeT -= dt;
  if (routeT <= 0) { routeT = 0.3; path.setRoute(obj.target ? world.route(p, obj.target) : []); }
  path.update(time);
  ui.hud({ room: game.room, objective: obj.text, fragments: game.fragments.size, total: TOTAL, seen: game.seen });

  renderer.render(scene, camera);
  input.endFrame();
});

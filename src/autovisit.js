import * as THREE from 'three';
import { ROOMS } from './data/rooms.js';
import { ui } from './ui.js';

// Visite automatique : Espace = étape suivante, le joueur suit un rail
// vers chaque expo, terminal, Fragment, puis le comptoir.
export function createAutoVisit({ world, player, rig, game, interact, rage }) {
  const auto = { path: null, seg: 0, stop: null };
  const find = (r, kind, extra = () => true) => world.interactables.find((it) => it.room === r.index && it.kind === kind && extra(it));
  function nextStop() {
    for (const r of world.rooms.slice(game.room)) {
      if (r.index > game.room && world.doors[r.index - 1].locked) break;
      const d = ROOMS[r.index];
      const ex = find(r, 'exhibit', (it) => !game.seen.has(it.data.id));
      if (ex) return ex;
      if (d.anomalies && !game.flags.loop) return find(r, 'anomaly', (it) => it.good);
      const t = r.terminals && r.terminals.find((x) => !x.raged);
      if (t) return t;
      if (d.arcade && !game.flags.arcade) return find(r, 'arcade');
      if (r.fragment && r.fragment.active && !game.fragments.has(r.index)) return r.fragment;
      if (d.vim && !game.flags.vim) return r.vim;
      if (d.cornell && !game.flags.ending) return { kind: 'cornellRage', pos: r.toWorld([0, -1]), stand: r.toWorld([0, 1]), room: r.index };
      if (d.counter && !game.certificate) return find(r, 'counter');
    }
    return null;
  }
  function autoNext() {
    if (ui.panelOpen) ui.closePanel();
    if (auto.path) return;
    const stop = nextStop();
    if (!stop) { ui.toast('Visite terminée ! Le musée est à vous.'); return; }
    let dest = stop.stand;
    if (!dest) {
      const c = world.rooms[stop.room].center;
      dest = stop.pos.clone().setY(0).add(new THREE.Vector3(c.x - stop.pos.x, 0, c.z - stop.pos.z).normalize().multiplyScalar(1.6));
    }
    auto.path = world.route(player.position, dest); auto.seg = 0; auto.stop = stop;
  }
  function autoUpdate(dt) {
    if (!auto.path) return false;
    const p = player.position, b = auto.path[auto.seg + 1];
    if (!b) {
      const stop = auto.stop; auto.path = null;
      player.facing = Math.atan2(stop.pos.x - p.x, stop.pos.z - p.z);
      rig.yaw = player.facing + Math.PI;
      if (stop.kind === 'cornellRage') { rage(null); setTimeout(() => rage(null), 1500); setTimeout(() => rage(null), 3000); } else interact(stop);
      return true;
    }
    const to = new THREE.Vector3(b.x - p.x, 0, b.z - p.z), dist = to.length(), speed = 6;
    if (dist < speed * dt) { player.teleport(b); auto.seg++; return true; }
    to.normalize();
    player.teleport(p.addScaledVector(to, speed * dt));
    player.velocity.copy(to).multiplyScalar(speed);
    player.facing = Math.atan2(to.x, to.z);
    player.animate(dt);
    return true;
  }
  return { next: autoNext, update: autoUpdate, get moving() { return !!auto.path; } };
}

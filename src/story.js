import { ROOMS, RANTS } from './data/rooms.js';
import { SCRIPT, MARIANNE_VOICE as MV } from './data/script.js';
import { makeLabel } from './props.js';
import { settings } from './settings.js';
import { showVim, openArcade } from './screens.js';
import { getLeaderboard } from './shared/api.js';

const idOf = (id) => ROOMS.findIndex((r) => r.id === id);

// Toute la logique d'histoire : portes, noms restaurés, disquettes, fins.
export function createStory({ world, player, guide, ui, audio, game, setState, teleport }) {
  const TOTAL = world.rooms.filter((r) => r.fragment).length;
  const exhibitsOf = (i) => world.interactables.filter((it) => it.kind === 'exhibit' && it.room === i);
  const seenIn = (i) => exhibitsOf(i).filter((it) => game.seen.has(it.data.id)).length;
  const say = (text) => ui.say('M.A.R.I.A.N.N.E.', text, MV);
  const cool = {};
  const once = (key, ms) => { const now = performance.now(); if (cool[key] && now - cool[key] < ms) return false; cool[key] = now; return true; };

  game.check = (wait, room) => {
    if (wait === 'fragment') return game.fragments.has(room);
    if (wait === 'rages') return game.rages >= 3;
    if (wait === 'certificate') return game.certificate;
    return !!game.flags[wait];
  };

  function requirementsMet(i) {
    const r = world.rooms[i], d = r.data;
    if (seenIn(i) < exhibitsOf(i).length) return false;
    if (r.fragment && !game.fragments.has(i)) return false;
    if (d.vim && !game.flags.vim) return false;
    if (d.cornell && !game.flags.ending) return false;
    return true;
  }
  // Ce qui bloque encore la porte de la salle i, dans l'ordre où le faire.
  function missing(i) {
    const r = world.rooms[i], d = r.data, out = [];
    const left = exhibitsOf(i).length - seenIn(i);
    if (left > 0) out.push(`${left} exposition${left > 1 ? 's' : ''} à consulter`);
    if (d.anomalies && !game.flags.loop) out.push('l’anomalie du couloir à signaler (E)');
    if (r.terminals && game.rages < 3) { const n = 3 - game.rages; out.push(`râler (R) devant ${n} ${n > 1 ? 'terminaux' : 'terminal'} encore sans message d’erreur`); }
    if (d.arcade && !game.flags.arcade) out.push('le Labyrinthe des Portes à la borne d’arcade');
    if (r.fragment && !game.fragments.has(i)) out.push(r.fragment.active ? 'la disquette à ramasser' : 'la disquette (elle apparaîtra)');
    if (d.vim && !game.flags.vim) out.push('le terminal de sortie à quitter (Échap puis :q!)');
    if (d.cornell && !game.flags.ending) out.push('un choix à faire');
    return out;
  }
  const lockedMsg = (i) => `Sortie verrouillée. Il manque : ${missing(i).join(', ')}.`;

  function tryOpen(i) {
    if (!requirementsMet(i)) return false;
    if (world.openDoor(i)) { setTimeout(() => { audio.sfx('door'); ui.toast('Une porte s’ouvre…'); }, 900); return true; }
    return false;
  }

  function restore(it) {
    game.seen.add(it.data.id);
    if (it.data.names && !game.restored.has(it.data.id)) {
      game.restored.add(it.data.id);
      it.restore();
      audio.sfx('glitch');
      setTimeout(() => say(SCRIPT.restore[game.restored.size % SCRIPT.restore.length]), 600);
    }
    tryOpen(it.room);
  }

  function collect(i) {
    const f = world.rooms[i].fragment;
    if (!f || !f.active || game.fragments.has(i)) return;
    game.fragments.add(i);
    f.active = f.mesh.visible = f.light.visible = false;
    memory.value = memory.target();
    audio.sfx('fragment');
    ui.toast(SCRIPT.disk(game.fragments.size, TOTAL));
    if (!tryOpen(i)) setTimeout(() => say(lockedMsg(i)), 1500);
  }

  function rage(target) {
    player.rage = 0.8;
    audio.sfx('rage');
    const room = world.rooms[game.room];
    if (target && target.kind === 'terminal' && !target.raged) {
      target.raged = true;
      game.rages++;
      target.screen.material = makeLabel('RÂLE NON RECONNU\nVeuillez reformuler\nvotre mécontentement.', { w: 0.9, h: 0.6, title: 'ERREUR ' + (400 + game.rages), accent: '#e74c3c', fg: '#ffcdd2' }).material;
      audio.sfx('glitch'); ui.effect('glitch');
      const left = 3 - game.rages;
      if (left > 0) say(`Erreur ${400 + game.rages}. Râle non reconnu. ${left} ${left > 1 ? 'terminaux restants' : 'terminal restant'}.`);
      else {
        say('Je… ne… comprends… pas. Le second degré n’est pas dans mes données.');
        world.showFragment(target.room);
        setTimeout(() => { audio.sfx('glitch'); ui.effect('glitch'); ui.toast('M.A.R.I.A.N.N.E. a planté. Une disquette apparaît !'); }, 1200);
      }
      return;
    }
    if (room.data.cornell && !game.flags.ending) {
      const n = game.cornellRage++;
      audio.sfx('glitch'); ui.effect('glitch');
      if (n < 2) say(SCRIPT.cornell.rage[n]);
      else { say(SCRIPT.cornell.rage[2]); ending('humaine'); }
      return;
    }
    ui.say('Vous', RANTS[(Math.random() * RANTS.length) | 0], { pitch: 1, rate: 1.1 });
    if (room.data.conformity && game.rages < 3) game.conformity = Math.max(0, game.conformity - 8);
    if (room.data.id === 'r5') setTimeout(() => ui.toast('Le Râleur Quantique vous remercie : +3 kWh ⚡'), 900);
  }

  function ending(kind) {
    if (game.flags.ending) return;
    game.flags.ending = kind;
    const e = SCRIPT.endings[kind];
    const room = world.rooms[game.room];
    if (kind === 'conforme') { game.forceGray = true; audio.sfx('door'); }
    else { audio.sfx('win'); if (room.orb) room.orb.visible = kind !== 'humaine'; }
    setTimeout(() => ui.showInfo(e.title, [e.text]), 1200);
    tryOpen(room.index);
  }

  function interact(it) {
    switch (it.kind) {
      case 'exhibit': restore(it); ui.showPanel(it.data, it.room, game.restored.has(it.data.id)); break;
      case 'jukebox': ui.showInfo('♪ ' + it.data.title, it.data.lines); break;
      case 'fragment': collect(it.room); break;
      case 'terminal': rage(it); break;
      case 'meme': ui.showInfo(`${it.data.code} · ${it.data.title}`, [it.data.text]); break;
      case 'postit': ui.say('Post-it', `${it.data.text} — signé : « ${game.prompt} »`, { pitch: 1 }); break;
      case 'duck': ui.say('Canard', SCRIPT.duck[it.step++ % SCRIPT.duck.length], { pitch: 1.6 }); audio.sfx('ding'); break;
      case 'suzanne':
        it.active = false; it.mesh.visible = false; game.suzannes++;
        audio.sfx('ding'); ui.toast(SCRIPT.suzanne(game.suzannes)); break;
      case 'wizz': audio.sfx('wizz'); ui.effect('shake'); ui.toast('WIZZ !', 900); break;
      case 'npc': ui.say(it.data.text, it.data.lines[it.step++ % it.data.lines.length], { pitch: 0.9 }); break;
      case 'anomaly':
        if (game.flags.loop) break;
        if (it.good) { game.flags.loop = true; world.showFragment(it.room); audio.sfx('glitch'); say(SCRIPT.loopGood); }
        else { say(SCRIPT.loopWrong); ui.effect('glitch'); audio.sfx('glitch'); teleport(world.rooms[it.room].toWorld([0, world.rooms[it.room].d / 2 - 1.5])); }
        break;
      case 'vim':
        if (game.rages < 3) { say('Accès refusé. Vous êtes encore trop conforme. Râlez d’abord.'); break; }
        if (game.flags.vim) break;
        setState('pause');
        say(SCRIPT.vimHelp);
        showVim(SCRIPT.vimPostit, (ok) => {
          setState('museum');
          if (ok) { game.flags.vim = true; say(SCRIPT.vimDone); tryOpen(it.room); }
        });
        break;
      case 'arcade':
        setState('pause');
        openArcade(game.pseudo, (res) => {
          setState('museum');
          refreshCrt();
          if (game.flags.arcade) return;
          game.arcadeTries++;
          if (res && res.exited) { game.flags.arcade = true; say(SCRIPT.arcadeWin); }
          else if (game.arcadeTries >= 2) { game.flags.arcade = true; say(SCRIPT.arcadeFail); }
          else return;
          world.showFragment(it.room);
        });
        break;
      case 'update': ending('conforme'); break;
      case 'engrave':
        if (!it.active) break;
        it.write(game.pseudo); it.active = false; ending('secrete'); break;
      case 'counter': game.openShop(); break;
      default: break;
    }
  }

  async function refreshCrt() {
    const r = world.rooms.find((x) => x.crt);
    if (r) r.crt.refresh(await getLeaderboard('score', 'museum', '', 6));
  }

  function onRoomChange(prev, cur) {
    const d = ROOMS[cur];
    if (cur > prev && !game.freeRoam) {
      for (let k = 0; k < cur; k++) world.closeDoor(k);
    }
    if (d.cornell && !game.flags.cornellSeen) {
      game.flags.cornellSeen = true;
      setTimeout(() => say(SCRIPT.cornell.enter), 800);
      if (game.fragments.size >= TOTAL && game.suzannes >= 5) {
        setTimeout(() => { say(SCRIPT.cornell.secret); world.rooms[cur].engrave.active = true; ui.toast(SCRIPT.cornell.engrave, 5000); }, 9000);
      }
    }
    if (d.crtWall) refreshCrt();
  }

  // Avertissements près des portes verrouillées.
  function doorWarnings(p) {
    const r = world.rooms[game.room];
    const door = world.doors[game.room];
    if (door && door.locked && p.z < r.z1 + 1.8 && Math.abs(p.x) < 3 && once('lock' + r.index, 8000)) say(lockedMsg(r.index));
    const back = world.doors[game.room - 1];
    if (back && back.locked && !game.freeRoam && p.z > r.z0 - 1.8 && Math.abs(p.x) < 3 && once('back', 10000)) say(SCRIPT.noBack);
  }

  function conformity(dt) {
    if (!ROOMS[game.room].conformity) { ui.meter(null); return; }
    if (player.jumped) game.conformity -= 4;
    if (player.running) game.conformity -= dt * 3;
    if (game.dancing) game.conformity -= dt * 6;
    game.conformity = Math.min(100, Math.max(0, game.conformity + dt * 0.8));
    if (game.conformity < 30 && once('conf', 60000)) say('Indice de conformité critique. Vous êtes… très humain. Ce n’est pas un compliment.');
    ui.meter(game.conformity);
  }

  // Souvenirs qui s'effacent : grayscale CSS sur le canvas uniquement.
  const memory = {
    value: 0.1, applied: '',
    target: () => (game.forceGray ? 0 : 0.1 + 0.9 * (game.fragments.size / TOTAL)),
    update(dt, canvas) {
      const t = this.target();
      this.value = game.forceGray ? Math.max(0, this.value - dt * 0.3) : settings.colorLoss ? Math.max(Math.max(0.05, t - 0.15), this.value - dt * 0.002) : t;
      const g = (1 - this.value).toFixed(3);
      if (g !== this.applied) { canvas.style.filter = `grayscale(${g})`; this.applied = g; }
    },
  };

  function objective() {
    for (const r of world.rooms) {
      const d = r.data, i = r.index;
      if (d.counter) return game.certificate ? { text: 'Revisiter librement le musée', target: null } : { text: d.objective, target: r.toWorld(d.counter.pos) };
      if (i < game.room || requirementsMet(i)) continue;
      const count = exhibitsOf(i).length ? ` (expos ${seenIn(i)}/${exhibitsOf(i).length})` : '';
      let target = null;
      if (d.anomalies && !game.flags.loop) target = r.center.clone();
      else if (r.terminals && game.rages < 3) target = r.terminals.find((t) => !t.raged).pos;
      else if (r.fragment && r.fragment.active) target = r.fragment.pos;
      else if (d.arcade && !game.flags.arcade) target = r.toWorld(d.arcade.pos);
      else if (d.vim && !game.flags.vim && game.rages >= 3) target = r.vim.pos;
      else if (d.cornell && !game.flags.ending) target = r.toWorld(d.endings.button);
      else { const ex = exhibitsOf(i).find((it) => !game.seen.has(it.data.id)); if (ex) target = ex.stand; }
      return { text: d.objective + count, target };
    }
    return { text: '', target: null };
  }

  function freeRoam() {
    game.freeRoam = true;
    world.doors.forEach((d, k) => world.openDoor(k));
  }

  return { TOTAL, interact, rage, collect, conformity, memory, objective, onRoomChange, doorWarnings, freeRoam, tryOpen };
}
export const ROOM_INDEX = idOf;

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mat } from './props.js';

const MODEL_URL = (import.meta.env.BASE_URL || './') + 'models/RobotExpressive.glb';

// PIXEL : le guide. Marche en ligne droite de waypoint en waypoint, attend le joueur, commente.
export class Guide {
  constructor(scene, world, ui) {
    this.world = world; this.ui = ui;
    this.root = new THREE.Group();
    scene.add(this.root);
    this.actions = {}; this.current = null; this.mixer = null;
    this.idx = 0; this.state = 'walk'; this.timer = 0; this.enabled = true;
    this.steps = this.buildSteps();
    const s = this.steps[0].at;
    this.root.position.set(s.x, 0, s.z + 1);
  }

  async load() {
    try {
      const gltf = await new GLTFLoader().loadAsync(MODEL_URL);
      const model = gltf.scene;
      const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
      model.scale.setScalar(1.35 / size.y);
      model.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      this.root.add(model);
      this.mixer = new THREE.AnimationMixer(model);
      for (const clip of gltf.animations) this.actions[clip.name] = this.mixer.clipAction(clip);
      for (const n of ['Jump', 'Wave', 'ThumbsUp', 'Yes', 'No']) {
        const a = this.actions[n]; if (a) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; }
      }
      this.mixer.addEventListener('finished', () => this.play(this.base || 'Idle'));
    } catch {
      this.root.add(this.fallback());
    }
    this.play('Idle');
  }

  fallback() {
    const g = new THREE.Group();
    const add = (geo, c, y) => { const m = new THREE.Mesh(geo, mat(c, 0.2)); m.position.y = y; m.castShadow = true; g.add(m); };
    add(new THREE.BoxGeometry(0.5, 0.6, 0.35), '#ffcc33', 0.6);
    add(new THREE.BoxGeometry(0.45, 0.35, 0.35), '#ffcc33', 1.1);
    add(new THREE.SphereGeometry(0.06), '#4fd1ff', 1.35);
    return g;
  }

  play(name, once = false) {
    const a = this.actions[name];
    if (!once) this.base = name;
    if (!a || a === this.current) return;
    if (once) a.reset();
    a.play();
    if (this.current) this.current.crossFadeTo(a, 0.25, false);
    this.current = a;
  }

  buildSteps() {
    const steps = [];
    const { rooms, interactables } = this.world;
    for (const room of rooms) {
      const d = room.data, i = room.index;
      if (i > 0) {
        steps.push({ room: i, at: new THREE.Vector3(0, 0, rooms[i - 1].z1 + 1.5) });
        steps.push({ room: i, at: new THREE.Vector3(1.5, 0, room.z0 - 2), say: d.intro });
      } else {
        steps.push({ room: 0, at: new THREE.Vector3(1.5, 0, room.center.z - 1), say: d.intro });
        steps.push({ room: 0, at: new THREE.Vector3(-1.5, 0, room.center.z + 2), say: 'Chaque salle cache une disquette. Et chaque porte reste fermée tant que vous n’avez pas consulté toutes les expos. Ramassez, lisez, restaurez les noms.' });
      }
      for (const it of interactables) {
        if (it.room !== i || it.kind !== 'exhibit') continue;
        const side = new THREE.Vector3().subVectors(it.stand, it.pos).normalize();
        const at = it.stand.clone().add(new THREE.Vector3(-side.z, 0, side.x).multiplyScalar(1.3));
        steps.push({ room: i, at, say: it.data.pixel || `${it.data.year} : ${it.data.title}. Approchez-vous et appuyez sur E.` });
      }
      if (room.terminals) {
        steps.push({ room: i, at: room.toWorld([0, -8]), say: 'La sortie est verrouillée par M.A.R.I.A.N.N.E. Râlez devant ses trois terminaux avec la touche R. Elle déteste ça.', wait: 'rages' });
      }
      if (d.anomalies) steps.push({ room: i, at: room.toWorld([0, 2]), say: 'Ce couloir boucle. Un seul panneau est anormal. Signalez-le avec E. Si vous vous trompez, on recommence.', wait: 'loop' });
      if (d.arcade) steps.push({ room: i, at: room.toWorld([1.8, -3.5]), say: 'La borne d’arcade. Sortez du Labyrinthe des Portes pour gagner la disquette. Les portes mentent, méfiez-vous.', wait: 'arcade' });
      if (room.fragment) {
        const f = room.fragment.pos;
        steps.push({ room: i, at: new THREE.Vector3(f.x * 0.75, 0, f.z + 1.8), say: d.fragment.hint, wait: 'fragment' });
      }
      if (d.vim) steps.push({ room: i, at: room.toWorld([7, -9]), say: 'Le terminal de sortie. Un éditeur de texte. Personne n’a jamais réussi à en sortir. Bonne chance.', wait: 'vim' });
      if (d.cornell) steps.push({ room: i, at: room.toWorld([3, 2]), say: 'C’est à vous de décider. Moi, je reste neutre. Enfin, j’essaie.', wait: 'ending' });
      if (d.counter) steps.push({ room: i, at: room.toWorld([2.5, -1]), say: d.intro, wait: 'certificate' });
    }
    return steps;
  }

  toggle() {
    this.enabled = !this.enabled;
    if (!this.enabled) {
      const room = this.world.rooms[this.world.roomIndexAt(this.root.position.z)];
      this.sulk = new THREE.Vector3(room.w / 2 - 1.2, 0, room.z0 - 1.2);
      this.ui.say('PIXEL', 'Très bien. PIXEL boude dans un coin.');
    } else {
      this.state = 'walk';
      this.ui.say('PIXEL', 'Je reviens ! Suivez-moi.');
    }
    return this.enabled;
  }

  dance(on) {
    if (on && this.base !== 'Dance') this.play('Dance');
    else if (!on && this.base === 'Dance') this.play('Idle');
  }

  react(name) { this.play(name, true); }

  moveTo(target, dt, speed) {
    const p = this.root.position;
    const to = new THREE.Vector3(target.x - p.x, 0, target.z - p.z);
    const dist = to.length();
    if (dist < 0.15) return true;
    const step = Math.min(dist, speed * dt);
    p.addScaledVector(to.normalize(), step);
    const yaw = Math.atan2(to.x, to.z);
    let diff = yaw - this.root.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    this.root.rotation.y += diff * Math.min(1, dt * 8);
    return false;
  }

  faceTowards(target, dt) {
    const p = this.root.position;
    const yaw = Math.atan2(target.x - p.x, target.z - p.z);
    let diff = yaw - this.root.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    this.root.rotation.y += diff * Math.min(1, dt * 5);
  }

  // game : { rages, fragments:Set, certificate, playerRoom }
  update(dt, playerPos, game) {
    if (this.mixer) this.mixer.update(dt);
    if (this.base === 'Dance') { this.faceTowards(playerPos, dt); return; }
    if (!this.enabled) {
      if (this.sulk && !this.moveTo(this.sulk, dt, 3)) this.play('Walking'); else this.play('Idle');
      return;
    }
    // Le joueur a pris de l'avance : PIXEL saute à la salle courante.
    const playerRoom = this.world.roomIndexAt(playerPos.z);
    if (this.steps[this.idx] && this.steps[this.idx].room < playerRoom) {
      const first = this.steps.findIndex((s) => s.room === playerRoom);
      if (first > this.idx) { this.idx = first; this.root.position.copy(this.steps[first].at); this.state = 'walk'; }
    }
    const step = this.steps[this.idx];
    if (!step) { this.play('Idle'); this.faceTowards(playerPos, dt); return; }
    const distToPlayer = this.root.position.distanceTo(playerPos);

    if (this.state === 'walk') {
      if (distToPlayer > 9) { this.play('Idle'); this.faceTowards(playerPos, dt); return; }
      const run = distToPlayer < 3 ? 4.5 : 3;
      if (this.moveTo(step.at, dt, run)) { this.state = 'arrived'; this.play('Idle'); }
      else this.play(run > 3 ? 'Running' : 'Walking');
    } else if (this.state === 'arrived') {
      this.faceTowards(playerPos, dt);
      if (!step.say) { this.next(); return; }
      if (distToPlayer < 6.5) {
        this.timer = this.ui.say('PIXEL', step.say);
        this.state = 'talk';
        this.react('Wave');
      }
    } else if (this.state === 'talk') {
      this.faceTowards(playerPos, dt);
      this.timer -= dt;
      if (this.timer > 0) return;
      if (step.wait && !game.check(step.wait, step.room)) return;
      if (step.wait) this.react('ThumbsUp');
      this.next();
    }
  }

  next() { this.idx++; this.state = 'walk'; }

  // Pour la visite automatique : prochaine étape d'expo.
  skipTo(pos) { this.root.position.copy(pos); this.state = 'walk'; }
}

// Chemin de petites lumières au sol vers l'objectif.
export class PathLights {
  constructor(scene, count = 36) {
    this.count = count;
    this.mesh = new THREE.InstancedMesh(new THREE.CircleGeometry(0.12, 10), new THREE.MeshBasicMaterial({ color: '#ffe066', transparent: true, opacity: 0.85 }), count);
    this.mesh.frustumCulled = false;
    this.points = [];
    this.dummy = new THREE.Object3D();
    scene.add(this.mesh);
  }
  setRoute(points) { this.points = points || []; }
  update(t) {
    let k = 0;
    const gap = 1.1;
    let carry = 0.8;
    for (let s = 0; s < this.points.length - 1 && k < this.count; s++) {
      const a = this.points[s], b = this.points[s + 1];
      const len = a.distanceTo(b);
      let d = carry;
      while (d < len && k < this.count) {
        this.dummy.position.lerpVectors(a, b, d / len).setY(0.03);
        this.dummy.rotation.set(-Math.PI / 2, 0, 0);
        this.dummy.scale.setScalar(0.7 + 0.5 * Math.max(0, Math.sin(t * 4 - k * 0.5)));
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(k++, this.dummy.matrix);
        d += gap;
      }
      carry = d - len;
    }
    this.mesh.count = k;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
